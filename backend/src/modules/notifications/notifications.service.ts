import { db } from '../../infrastructure/supabase'
import { sendMail, mailEnabled } from '../../infrastructure/mail'
import { logger } from '../../common/logger'
import { maybe, rows, check, counted, countOf, type Row } from '../../common/db'
import { parseLang, type Lang } from '../../common/localize'
import { NotFoundError } from '../../common/errors'
import { TEMPLATES, fmtDate } from './templates'

interface Entity { entityType?: string; entityId?: string }

async function contactOf(userId: string): Promise<{ email: string | null; lang: Lang }> {
  const [u, p] = await Promise.all([
    db.auth.admin.getUserById(userId),
    db.from('profiles').select('preferred_language').eq('id', userId).maybeSingle(),
  ])
  return { email: u.data.user?.email ?? null, lang: parseLang(maybe(p)?.preferred_language) }
}

/** Creates the in-app notification (and email) for one user, honouring their preferences. Never throws. */
export async function notify(userId: string, type: string, params: Row, entity: Entity = {}): Promise<void> {
  try {
    const pref = maybe(await db.from('notification_preferences').select('in_app_enabled, email_enabled').eq('user_id', userId).eq('type', type).maybeSingle())
    const inApp = pref?.in_app_enabled ?? true
    const email = pref?.email_enabled ?? true
    const base = {
      user_id: userId, type, title_key: `notifications.${type}.title`, body_key: `notifications.${type}.body`,
      params, entity_type: entity.entityType ?? null, entity_id: entity.entityId ?? null,
    }
    if (inApp) check(await db.from('notifications').insert({ ...base, channel: 'in_app' }))

    const tpl = TEMPLATES[type]
    if (email && tpl && mailEnabled) {
      const { email: to, lang } = await contactOf(userId)
      if (!to) return
      const p = { ...params, when_fr: params.scheduledAt ? fmtDate(params.scheduledAt, 'fr') : '', when_en: params.scheduledAt ? fmtDate(params.scheduledAt, 'en') : '', when_ar: params.scheduledAt ? fmtDate(params.scheduledAt, 'ar') : '' }
      const [subject, text] = tpl[lang](p)
      let sent = false
      try { sent = await sendMail({ to, subject, text }) } catch (err) { logger.warn({ err, type }, 'email send failed') }
      await db.from('notifications').insert({ ...base, channel: 'email', sent_at: sent ? new Date().toISOString() : null, failed_at: sent ? null : new Date().toISOString() })
    }
  } catch (err) {
    logger.warn({ err, type, userId }, 'notify failed')
  }
}

export async function notifyCompanyMembers(companyId: string, roles: string[], type: string, params: Row, entity: Entity = {}): Promise<void> {
  try {
    const members = rows(await db.from('company_members').select('user_id').eq('company_id', companyId).eq('status', 'active').in('company_role', roles))
    await Promise.all(members.map((m) => notify(m.user_id, type, params, entity)))
  } catch (err) {
    logger.warn({ err, type, companyId }, 'notifyCompanyMembers failed')
  }
}

export async function listNotifications(userId: string, q: { unread?: boolean; page: number; limit: number }) {
  let query = db.from('notifications').select('*', { count: 'exact' }).eq('user_id', userId).eq('channel', 'in_app').order('created_at', { ascending: false })
  if (q.unread) query = query.is('read_at', null)
  const from = (q.page - 1) * q.limit
  const { rows: list, total } = counted(await query.range(from, from + q.limit - 1))
  const unread = countOf(await db.from('notifications').select('id', { count: 'exact', head: true }).eq('user_id', userId).eq('channel', 'in_app').is('read_at', null))
  return {
    total, unread,
    items: list.map((n) => ({
      id: n.id, type: n.type, titleKey: n.title_key, bodyKey: n.body_key, params: n.params,
      entityType: n.entity_type, entityId: n.entity_id, read: !!n.read_at, readAt: n.read_at, createdAt: n.created_at,
    })),
  }
}

export async function markRead(userId: string, id: string) {
  const n = maybe(await db.from('notifications').update({ read_at: new Date().toISOString() }).eq('id', id).eq('user_id', userId).is('read_at', null).select('id').maybeSingle())
  if (!n) {
    const exists = maybe(await db.from('notifications').select('id').eq('id', id).eq('user_id', userId).maybeSingle())
    if (!exists) throw new NotFoundError('Notification not found')
  }
}
export async function markAllRead(userId: string) {
  check(await db.from('notifications').update({ read_at: new Date().toISOString() }).eq('user_id', userId).eq('channel', 'in_app').is('read_at', null))
}

export async function getPreferences(userId: string) {
  const list = rows(await db.from('notification_preferences').select('type, in_app_enabled, email_enabled').eq('user_id', userId))
  return list.map((p) => ({ type: p.type, inApp: p.in_app_enabled, email: p.email_enabled }))
}
export async function setPreferences(userId: string, prefs: { type: string; inApp: boolean; email: boolean }[]) {
  if (!prefs.length) return getPreferences(userId)
  check(await db.from('notification_preferences').upsert(
    prefs.map((p) => ({ user_id: userId, type: p.type, in_app_enabled: p.inApp, email_enabled: p.email })),
    { onConflict: 'user_id,type' },
  ))
  return getPreferences(userId)
}
export const knownNotificationTypes = () => Object.keys(TEMPLATES)
