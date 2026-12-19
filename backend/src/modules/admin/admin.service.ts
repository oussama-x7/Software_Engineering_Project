import { z } from 'zod'
import type { Request } from 'express'
import { db } from '../../infrastructure/supabase'
import { signedUrl } from '../../infrastructure/storage'
import { byIds, check, counted, countOf, maybe, one, rows, type Row } from '../../common/db'
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../../common/errors'
import { paginationSchema, rangeOf } from '../../common/http'
import { sanitizeSearch, terms } from '../../common/utils/search'
import { mapWilaya, type Lang } from '../../common/localize'
import { audit } from '../audit/audit.service'
import { notifyCompanyMembers } from '../notifications/notifications.service'

const head = (table: string) => db.from(table).select('id', { count: 'exact', head: true })
const nameOf = (c: Row) => c.trade_name || c.legal_name

/* ---------- companies & verification ---------- */
export const adminCompaniesQuery = paginationSchema.extend({
  status: z.enum(['unverified', 'pending', 'verified', 'rejected', 'suspended']).optional(),
  wilayaId: z.coerce.number().int().positive().optional(),
  q: z.string().max(100).optional(),
})

export async function listCompanies(q: z.infer<typeof adminCompaniesQuery>, lang: Lang) {
  let query = db.from('companies').select('*', { count: 'exact' }).is('deleted_at', null).order('created_at', { ascending: q.status === 'pending' })
  if (q.status) query = query.eq('verification_status', q.status)
  if (q.wilayaId) query = query.eq('wilaya_id', q.wilayaId)
  const s = q.q ? sanitizeSearch(q.q) : ''
  if (s) query = query.or(`legal_name.ilike.*${s}*,trade_name.ilike.*${s}*,slug.ilike.*${s}*`)
  const { from, to } = rangeOf(q.page, q.limit)
  const { rows: list, total } = counted(await query.range(from, to))
  const ids = list.map((c) => c.id)
  const [wil, docs, jobs] = await Promise.all([
    byIds('wilayas', list.map((c) => c.wilaya_id), '*'),
    ids.length ? db.from('company_verification_documents').select('company_id, created_at').in('company_id', ids) : null,
    ids.length ? db.from('jobs').select('company_id').in('company_id', ids).eq('status', 'published').is('deleted_at', null) : null,
  ])
  const submitted = new Map<string, string>()
  for (const d of docs ? rows(docs) : []) if (!submitted.get(d.company_id) || d.created_at > submitted.get(d.company_id)!) submitted.set(d.company_id, d.created_at)
  const open = new Map<string, number>()
  for (const j of jobs ? rows(jobs) : []) open.set(j.company_id, (open.get(j.company_id) ?? 0) + 1)
  return {
    total,
    items: list.map((c) => ({
      id: c.id, slug: c.slug, name: nameOf(c), legalName: c.legal_name, verificationStatus: c.verification_status, wilaya: mapWilaya(wil.get(c.wilaya_id), lang),
      submittedAt: submitted.get(c.id) ?? null, openJobs: open.get(c.id) ?? 0, createdAt: c.created_at,
    })),
  }
}

export async function getCompany(companyId: string, lang: Lang) {
  const c = one(await db.from('companies').select('*').eq('id', companyId).is('deleted_at', null).maybeSingle(), 'Company')
  const [priv, docs, members, wil] = await Promise.all([
    db.from('company_private_details').select('*').eq('company_id', companyId).maybeSingle(),
    db.from('company_verification_documents').select('*').eq('company_id', companyId).order('created_at', { ascending: false }),
    db.from('company_members').select('user_id, company_role, status').eq('company_id', companyId),
    c.wilaya_id ? db.from('wilayas').select('*').eq('id', c.wilaya_id).maybeSingle() : null,
  ])
  const docRows = rows(docs)
  const files = await byIds('file_assets', docRows.map((d) => d.file_asset_id), 'id, bucket_id, storage_path, original_name, mime_type, size_bytes')
  const documents = await Promise.all(docRows.map(async (d) => {
    const f = files.get(d.file_asset_id)
    return {
      id: d.id, documentType: d.document_type, reviewStatus: d.review_status, reviewNote: d.review_note, createdAt: d.created_at, reviewedAt: d.reviewed_at,
      file: f ? { name: f.original_name, mimeType: f.mime_type, sizeBytes: f.size_bytes, url: await signedUrl(f.bucket_id, f.storage_path, f.original_name) } : null,
    }
  }))
  const p = maybe(priv)
  return {
    id: c.id, slug: c.slug, legalName: c.legal_name, tradeName: c.trade_name, verificationStatus: c.verification_status, verifiedAt: c.verified_at,
    websiteUrl: c.website_url, publicEmail: c.public_email, publicPhone: c.public_phone, description: c.description, sizeRange: c.size_range,
    wilaya: wil ? mapWilaya(maybe(wil), lang) : null, createdAt: c.created_at,
    privateContactEmail: p?.private_contact_email ?? null, registrationIdentifiers: p?.registration_identifiers ?? {},
    members: rows(members).map((m) => ({ userId: m.user_id, companyRole: m.company_role, status: m.status })), documents,
  }
}

type Decision = 'verify' | 'reject' | 'suspend'
const RULES: Record<Decision, { from: string[]; to: string }> = {
  verify: { from: ['pending', 'suspended'], to: 'verified' },
  reject: { from: ['pending'], to: 'rejected' },
  suspend: { from: ['verified', 'pending'], to: 'suspended' },
}
export const decisionSchema = z.object({ reason: z.string().trim().min(3).max(1000).optional() })

export async function decideCompany(req: Request, adminId: string, companyId: string, decision: Decision, reason?: string) {
  if (decision !== 'verify' && !reason) throw new ValidationError('A reason is required', [{ field: 'reason', message: 'Required' }], 'REASON_REQUIRED')
  const c = one(await db.from('companies').select('*').eq('id', companyId).is('deleted_at', null).maybeSingle(), 'Company')
  const rule = RULES[decision]
  if (!rule.from.includes(c.verification_status)) throw new ConflictError(`A ${c.verification_status} company cannot be ${decision === 'verify' ? 'verified' : decision === 'reject' ? 'rejected' : 'suspended'}`, 'INVALID_STATE')
  const now = new Date().toISOString()
  const patch: Row = { verification_status: rule.to, updated_at: now }
  if (decision === 'verify') { patch.verified_at = now; patch.verified_by = adminId }
  check(await db.from('companies').update(patch).eq('id', companyId).eq('verification_status', c.verification_status))

  if (decision === 'verify' || decision === 'reject') {
    check(await db.from('company_verification_documents').update({
      review_status: decision === 'verify' ? 'approved' : 'rejected', reviewed_by: adminId, reviewed_at: now, review_note: reason ?? null,
    }).eq('company_id', companyId).eq('review_status', 'pending'))
  }
  if (decision === 'suspend') await db.from('company_portals').update({ is_published: false }).eq('company_id', companyId)

  const type = decision === 'verify' ? 'company_verified' : decision === 'reject' ? 'company_rejected' : 'company_suspended'
  void notifyCompanyMembers(companyId, ['owner', 'admin'], type, { companyName: nameOf(c), reason: reason ?? '' }, { entityType: 'company', entityId: companyId })
  await audit(req, { action: `company.${decision}`, entityType: 'company', entityId: companyId, companyId, before: { status: c.verification_status }, after: { status: rule.to, reason } })
  return { id: companyId, verificationStatus: rule.to }
}

/* ---------- users ---------- */
export const adminUsersQuery = paginationSchema.extend({ q: z.string().max(100).optional() })

export async function listUsers(q: z.infer<typeof adminUsersQuery>) {
  let query = db.from('profiles').select('*', { count: 'exact' }).order('created_at', { ascending: false })
  for (const w of q.q ? terms(q.q) : []) query = query.or(`first_name.ilike.*${w}*,last_name.ilike.*${w}*,phone.ilike.*${w}*`)
  const { from, to } = rangeOf(q.page, q.limit)
  const { rows: list, total } = counted(await query.range(from, to))
  const ids = list.map((p) => p.id)
  const [auth, admins, members] = await Promise.all([
    Promise.all(ids.map(async (id) => (await db.auth.admin.getUserById(id)).data.user)),
    ids.length ? db.from('platform_admins').select('user_id').in('user_id', ids) : null,
    ids.length ? db.from('company_members').select('user_id, company_id').in('user_id', ids).eq('status', 'active') : null,
  ])
  const adminSet = new Set((admins ? rows(admins) : []).map((a) => a.user_id))
  const memberSet = new Set((members ? rows(members) : []).map((m) => m.user_id))
  return {
    total,
    items: list.map((p, i) => {
      const u = auth[i]
      return {
        id: p.id, email: u?.email ?? null, firstName: p.first_name, lastName: p.last_name, phone: p.phone, createdAt: p.created_at,
        role: adminSet.has(p.id) ? 'admin' : memberSet.has(p.id) ? 'company' : 'candidate',
        emailVerified: !!u?.email_confirmed_at, suspended: !!(u?.banned_until && new Date(u.banned_until) > new Date()), lastSignInAt: u?.last_sign_in_at ?? null,
      }
    }),
  }
}

export async function setUserSuspended(req: Request, adminId: string, userId: string, suspended: boolean, reason?: string) {
  if (userId === adminId) throw new ConflictError('You cannot suspend yourself', 'SELF_ACTION')
  if (maybe(await db.from('platform_admins').select('user_id').eq('user_id', userId).maybeSingle())) throw new ForbiddenError('Platform administrators cannot be suspended here', 'ADMIN_PROTECTED')
  const { error } = await db.auth.admin.updateUserById(userId, { ban_duration: suspended ? '876000h' : 'none' })
  if (error) throw new NotFoundError('User not found')
  await audit(req, { action: suspended ? 'user.suspended' : 'user.reactivated', entityType: 'user', entityId: userId, after: { reason } })
  return { id: userId, suspended }
}

/* ---------- jobs & reports ---------- */
export const adminJobsQuery = paginationSchema.extend({
  moderation: z.enum(['ok', 'flagged', 'removed']).optional(),
  status: z.enum(['draft', 'published', 'closed', 'expired', 'archived', 'removed_by_admin']).optional(),
  q: z.string().max(100).optional(),
})

export async function listJobs(q: z.infer<typeof adminJobsQuery>) {
  let query = db.from('jobs').select('id, title, status, moderation_status, company_id, published_at, created_at', { count: 'exact' }).is('deleted_at', null)
    .order('moderation_status').order('created_at', { ascending: false }) // 'flagged' sorts first
  if (q.moderation) query = query.eq('moderation_status', q.moderation)
  if (q.status) query = query.eq('status', q.status)
  const s = q.q ? sanitizeSearch(q.q) : ''
  if (s) query = query.ilike('title', `*${s}*`)
  const { from, to } = rangeOf(q.page, q.limit)
  const { rows: list, total } = counted(await query.range(from, to))
  const [companies, reports] = await Promise.all([
    byIds('companies', list.map((j) => j.company_id), 'id, legal_name, trade_name'),
    list.length ? db.from('job_reports').select('job_id').in('job_id', list.map((j) => j.id)).eq('review_status', 'pending') : null,
  ])
  const rc = new Map<string, number>()
  for (const r of reports ? rows(reports) : []) rc.set(r.job_id, (rc.get(r.job_id) ?? 0) + 1)
  return {
    total,
    items: list.map((j) => ({ id: j.id, title: j.title, status: j.status, moderationStatus: j.moderation_status, company: companies.get(j.company_id) ? { id: j.company_id, name: nameOf(companies.get(j.company_id)!) } : null, publishedAt: j.published_at, pendingReports: rc.get(j.id) ?? 0 })),
  }
}

export const jobModerationSchema = z.object({ action: z.enum(['flag', 'remove', 'restore']), reason: z.string().trim().min(3).max(1000).optional() })

export async function moderateJob(req: Request, adminId: string, jobId: string, p: z.infer<typeof jobModerationSchema>) {
  if (p.action !== 'restore' && !p.reason) throw new ValidationError('A reason is required', [{ field: 'reason', message: 'Required' }], 'REASON_REQUIRED')
  const j = one(await db.from('jobs').select('*').eq('id', jobId).is('deleted_at', null).maybeSingle(), 'Job')
  const patch: Row = { updated_at: new Date().toISOString() }
  if (p.action === 'flag') patch.moderation_status = 'flagged'
  if (p.action === 'remove') { patch.moderation_status = 'removed'; patch.status = 'removed_by_admin' }
  if (p.action === 'restore') { patch.moderation_status = 'ok'; if (j.status === 'removed_by_admin') patch.status = 'closed' } // company must republish
  check(await db.from('jobs').update(patch).eq('id', jobId))
  if (p.action === 'remove') void notifyCompanyMembers(j.company_id, ['owner', 'admin'], 'job_removed', { jobTitle: j.title, reason: p.reason }, { entityType: 'job', entityId: jobId })
  await audit(req, { action: `job.moderation_${p.action}`, entityType: 'job', entityId: jobId, companyId: j.company_id, before: { status: j.status, moderation: j.moderation_status }, after: { ...patch, reason: p.reason } })
  return { id: jobId, status: patch.status ?? j.status, moderationStatus: patch.moderation_status }
}

export const reportsQuery = paginationSchema.extend({ status: z.enum(['pending', 'reviewed', 'dismissed', 'action_taken']).default('pending') })
export async function listReports(q: z.infer<typeof reportsQuery>) {
  const { from, to } = rangeOf(q.page, q.limit)
  const { rows: list, total } = counted(await db.from('job_reports').select('*', { count: 'exact' }).eq('review_status', q.status).order('created_at', { ascending: false }).range(from, to))
  const jobs = await byIds('jobs', list.map((r) => r.job_id), 'id, title, status')
  return { total, items: list.map((r) => ({ id: r.id, reason: r.reason, details: r.details, reviewStatus: r.review_status, createdAt: r.created_at, job: jobs.get(r.job_id) ?? null })) }
}
export const reportPatchSchema = z.object({ reviewStatus: z.enum(['reviewed', 'dismissed', 'action_taken']) })
export async function reviewReport(req: Request, adminId: string, id: string, reviewStatus: string) {
  const r = maybe(await db.from('job_reports').update({ review_status: reviewStatus, reviewed_by: adminId }).eq('id', id).select('id').maybeSingle())
  if (!r) throw new NotFoundError('Report not found')
  await audit(req, { action: 'job_report.reviewed', entityType: 'job_report', entityId: id, after: { reviewStatus } })
}

/* ---------- stats & audit ---------- */
export async function overview() {
  const day30 = new Date(Date.now() - 30 * 86400_000).toISOString()
  const c = (s: string) => head('companies').eq('verification_status', s).is('deleted_at', null)
  const [cands, unv, pend, ver, rej, sus, pub, flagged, apps, reports] = await Promise.all([
    db.from('candidate_profiles').select('user_id', { count: 'exact', head: true }), c('unverified'), c('pending'), c('verified'), c('rejected'), c('suspended'),
    head('jobs').eq('status', 'published').is('deleted_at', null), head('jobs').eq('moderation_status', 'flagged').is('deleted_at', null),
    head('applications').gte('submitted_at', day30), head('job_reports').eq('review_status', 'pending'),
  ])
  return {
    candidates: countOf(cands),
    companies: { unverified: countOf(unv), pending: countOf(pend), verified: countOf(ver), rejected: countOf(rej), suspended: countOf(sus), total: [unv, pend, ver, rej, sus].reduce((n, r) => n + countOf(r), 0) },
    jobs: { published: countOf(pub), flagged: countOf(flagged) }, applicationsLast30Days: countOf(apps), pendingReports: countOf(reports),
  }
}

export const auditQuery = paginationSchema.extend({
  action: z.string().max(80).optional(), entityType: z.string().max(60).optional(), actorUserId: z.string().uuid().optional(),
  companyId: z.string().uuid().optional(), from: z.string().datetime().optional(), to: z.string().datetime().optional(),
})
export async function listAudit(q: z.infer<typeof auditQuery>) {
  let query = db.from('audit_logs').select('*', { count: 'exact' }).order('created_at', { ascending: false })
  if (q.action) query = query.eq('action', q.action)
  if (q.entityType) query = query.eq('entity_type', q.entityType)
  if (q.actorUserId) query = query.eq('actor_user_id', q.actorUserId)
  if (q.companyId) query = query.eq('company_id', q.companyId)
  if (q.from) query = query.gte('created_at', q.from)
  if (q.to) query = query.lte('created_at', q.to)
  const { from, to } = rangeOf(q.page, q.limit)
  const { rows: list, total } = counted(await query.range(from, to))
  return { total, items: list.map((a) => ({ id: a.id, actorUserId: a.actor_user_id, companyId: a.company_id, action: a.action, entityType: a.entity_type, entityId: a.entity_id, before: a.before_data, after: a.after_data, ip: a.ip_address, createdAt: a.created_at })) }
}
