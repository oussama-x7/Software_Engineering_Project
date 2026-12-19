import type { NextFunction, Request, RequestHandler, Response } from 'express'
import { db } from '../../infrastructure/supabase'
import { ForbiddenError, UnauthorizedError } from '../errors'
import { loadAccess, type Access, type Membership } from '../access'
import { can, type CompanyRole, type Permission } from '../policies/permissions'
import { ensureCandidateProfile } from '../../modules/candidates/candidates.service'

export interface AuthUser { id: string; email: string; token: string }
export interface Tenant { companyId: string; companyRole: CompanyRole; membership: Membership }

const bearer = (req: Request) => {
  const h = req.headers.authorization
  return h && /^Bearer\s+\S+$/i.test(h) ? h.split(/\s+/)[1] : null
}

async function verify(token: string): Promise<AuthUser> {
  const { data, error } = await db.auth.getUser(token)
  if (error || !data.user) throw new UnauthorizedError('Invalid or expired token', 'INVALID_TOKEN')
  const u = data.user
  if (u.banned_until && new Date(u.banned_until) > new Date()) throw new ForbiddenError('This account is suspended', 'ACCOUNT_SUSPENDED')
  if (!u.email_confirmed_at) throw new ForbiddenError('Please verify your email address first', 'EMAIL_NOT_VERIFIED')
  return { id: u.id, email: u.email ?? '', token }
}

export const authenticate: RequestHandler = async (req, _res, next) => {
  const token = bearer(req)
  if (!token) throw new UnauthorizedError()
  req.user = await verify(token)
  next()
}

/** Attaches req.user when a valid token is sent, but never rejects anonymous callers. */
export const optionalAuthenticate: RequestHandler = async (req, _res, next) => {
  const token = bearer(req)
  if (token) req.user = await verify(token)
  next()
}

export const authUser = (req: Request): AuthUser => {
  if (!req.user) throw new UnauthorizedError()
  return req.user
}
export const tenantOf = (req: Request): Tenant => {
  if (!req.tenant) throw new ForbiddenError('No active company', 'NO_COMPANY')
  return req.tenant
}
export async function getAccess(req: Request): Promise<Access> {
  if (!req.access) req.access = await loadAccess(authUser(req).id)
  return req.access
}

export const requireAdmin: RequestHandler = async (req, _res, next) => {
  const access = await getAccess(req)
  if (!access.isAdmin) throw new ForbiddenError('Platform administrators only', 'ADMIN_ONLY')
  next()
}

export const requireCandidate: RequestHandler = async (req, _res, next) => {
  const access = await getAccess(req)
  if (access.platformRole !== 'candidate') throw new ForbiddenError('Candidates only', 'CANDIDATE_ONLY')
  await ensureCandidateProfile(authUser(req).id)
  next()
}

/** Resolves the active company from X-Company-Id (or the user's first membership) and verifies membership. */
export const tenant: RequestHandler = async (req, _res, next) => {
  const access = await getAccess(req)
  if (!access.memberships.length) throw new ForbiddenError('You do not belong to a company', 'NO_COMPANY')
  const wanted = req.headers['x-company-id']
  const m = typeof wanted === 'string' ? access.memberships.find((x) => x.companyId === wanted) : access.memberships[0]
  if (!m) throw new ForbiddenError('You are not a member of this company', 'NOT_A_MEMBER')
  req.tenant = { companyId: m.companyId, companyRole: m.companyRole, membership: m }
  next()
}

export const requirePermission =
  (...perms: Permission[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    const t = tenantOf(req)
    if (!perms.some((p) => can(t.companyRole, p))) throw new ForbiddenError('Insufficient permissions for this action', 'INSUFFICIENT_PERMISSIONS')
    next()
  }

export const companyChain = [authenticate, tenant] as const
