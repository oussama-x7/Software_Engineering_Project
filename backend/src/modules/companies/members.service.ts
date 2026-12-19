import { z } from 'zod'
import type { Request } from 'express'
import { db } from '../../infrastructure/supabase'
import { env } from '../../config/env'
import { sendMail } from '../../infrastructure/mail'
import { byIds, check, maybe, one, rows } from '../../common/db'
import { ConflictError, ForbiddenError, NotFoundError } from '../../common/errors'
import { emailSchema, langSchema } from '../../common/validation/schemas'
import { randomToken, sha256Hex } from '../../common/utils/tokens'
import { logger } from '../../common/logger'
import type { CompanyRole } from '../../common/policies/permissions'
import { INVITATION_TEMPLATE, fmtDate } from '../notifications/templates'
import { audit } from '../audit/audit.service'

export const inviteSchema = z.object({ email: emailSchema, companyRole: z.enum(['admin', 'recruiter']), language: langSchema.default('fr') })
export const memberPatchSchema = z.object({
  companyRole: z.enum(['owner', 'admin', 'recruiter']).optional(),
  status: z.enum(['active', 'deactivated']).optional(),
  jobTitle: z.string().trim().max(100).nullable().optional(),
})

export async function listMembers(companyId: string) {
  const members = rows(await db.from('company_members').select('*').eq('company_id', companyId).order('created_at'))
  const [profiles, emails, invites] = await Promise.all([
    byIds('profiles', members.map((m) => m.user_id), 'id, first_name, last_name'),
    Promise.all(members.map(async (m) => [m.user_id, (await db.auth.admin.getUserById(m.user_id)).data.user?.email ?? null] as const)),
    db.from('company_invitations').select('id, email, company_role, expires_at, created_at').eq('company_id', companyId).is('accepted_at', null).gt('expires_at', new Date().toISOString()),
  ])
  const emailMap = new Map(emails)
  return {
    members: members.map((m) => ({
      id: m.id, userId: m.user_id, email: emailMap.get(m.user_id), name: [profiles.get(m.user_id)?.first_name, profiles.get(m.user_id)?.last_name].filter(Boolean).join(' ') || null,
      companyRole: m.company_role, jobTitle: m.job_title, status: m.status, joinedAt: m.joined_at,
    })),
    invitations: rows(invites).map((i) => ({ id: i.id, email: i.email, companyRole: i.company_role, expiresAt: i.expires_at, createdAt: i.created_at })),
  }
}

export async function invite(req: Request, companyId: string, inviterId: string, input: z.infer<typeof inviteSchema>) {
  const dup = maybe(await db.from('company_invitations').select('id').eq('company_id', companyId).eq('email', input.email).is('accepted_at', null).gt('expires_at', new Date().toISOString()).maybeSingle())
  if (dup) throw new ConflictError('A pending invitation already exists for this email', 'INVITATION_EXISTS')
  const token = randomToken()
  const expires = new Date(Date.now() + env.INVITATION_TTL_HOURS * 3600_000)
  const inv = one(await db.from('company_invitations').insert({
    company_id: companyId, email: input.email, company_role: input.companyRole, token_hash: sha256Hex(token), invited_by: inviterId, expires_at: expires.toISOString(),
  }).select().single())
  const [company, inviter] = await Promise.all([
    db.from('companies').select('legal_name, trade_name').eq('id', companyId).maybeSingle(),
    db.from('profiles').select('first_name, last_name').eq('id', inviterId).maybeSingle(),
  ])
  const co = maybe(company), ip = maybe(inviter)
  const [subject, text] = INVITATION_TEMPLATE[input.language]({
    companyName: co?.trade_name || co?.legal_name, inviter: [ip?.first_name, ip?.last_name].filter(Boolean).join(' ') || 'A teammate',
    role: input.companyRole, link: `${env.FRONTEND_URL}/invitations/accept?token=${token}`, expires: fmtDate(expires.toISOString(), input.language),
  })
  try { await sendMail({ to: input.email, subject, text }) } catch (err) { logger.warn({ err }, 'invitation email failed') }
  await audit(req, { action: 'member.invited', entityType: 'company_invitation', entityId: inv.id, companyId, after: { email: input.email, role: input.companyRole } })
  return { id: inv.id, email: input.email, companyRole: input.companyRole, expiresAt: inv.expires_at }
}

export async function revokeInvitation(req: Request, companyId: string, invitationId: string) {
  const r = maybe(await db.from('company_invitations').delete().eq('id', invitationId).eq('company_id', companyId).is('accepted_at', null).select('id').maybeSingle())
  if (!r) throw new NotFoundError('Invitation not found')
  await audit(req, { action: 'member.invitation_revoked', entityType: 'company_invitation', entityId: invitationId, companyId })
}

export async function updateMember(req: Request, ctx: { companyId: string; userId: string; role: CompanyRole }, memberId: string, p: z.infer<typeof memberPatchSchema>) {
  const m = maybe(await db.from('company_members').select('*').eq('id', memberId).eq('company_id', ctx.companyId).maybeSingle())
  if (!m) throw new NotFoundError('Member not found')
  const self = m.user_id === ctx.userId
  const row: Record<string, unknown> = {}

  if (p.jobTitle !== undefined) row.job_title = p.jobTitle
  if (m.company_role === 'owner' && ctx.role !== 'owner') throw new ForbiddenError('Only the owner can modify the owner', 'OWNER_PROTECTED')

  if (p.status && p.status !== m.status) {
    if (m.company_role === 'owner') throw new ConflictError('The owner cannot be deactivated', 'OWNER_PROTECTED')
    if (self) throw new ConflictError('You cannot deactivate yourself', 'SELF_ACTION')
    row.status = p.status
  }
  let transfer = false
  if (p.companyRole && p.companyRole !== m.company_role) {
    if (p.companyRole === 'owner') {
      if (ctx.role !== 'owner') throw new ForbiddenError('Only the owner can transfer ownership', 'OWNER_ONLY')
      if (self) throw new ConflictError('You are already the owner', 'SELF_ACTION')
      transfer = true
    } else if (m.company_role === 'owner') {
      throw new ConflictError('Transfer ownership to another member instead', 'OWNER_PROTECTED')
    } else if (self) {
      throw new ConflictError('You cannot change your own role', 'SELF_ACTION')
    }
    row.company_role = p.companyRole
  }
  if (!Object.keys(row).length) return { id: memberId }
  check(await db.from('company_members').update(row).eq('id', memberId).eq('company_id', ctx.companyId))
  if (transfer) check(await db.from('company_members').update({ company_role: 'admin' }).eq('company_id', ctx.companyId).eq('user_id', ctx.userId))
  await audit(req, { action: transfer ? 'member.ownership_transferred' : 'member.updated', entityType: 'company_member', entityId: memberId, companyId: ctx.companyId, before: { role: m.company_role, status: m.status }, after: row })
  return { id: memberId, ...row }
}
