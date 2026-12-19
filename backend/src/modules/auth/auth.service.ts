import type { Response } from 'express'
import type { AuthError } from '@supabase/supabase-js'
import { anonClient, db } from '../../infrastructure/supabase'
import { env } from '../../config/env'
import { AppError, ConflictError, ForbiddenError, NotFoundError, UnauthorizedError, ValidationError } from '../../common/errors'
import { check, maybe, one } from '../../common/db'
import { loadAccess, type Access } from '../../common/access'
import { companySlugBase, randomSuffix, SLUG_RE } from '../../common/utils/slug'
import { sha256Hex } from '../../common/utils/tokens'
import { logger } from '../../common/logger'
import { audit } from '../audit/audit.service'
import { ensureCandidateProfile } from '../candidates/candidates.service'

export const REFRESH_COOKIE = 'hirina_rt'

function mapAuthError(e: AuthError): never {
  const code = (e as any).code as string | undefined
  switch (code) {
    case 'invalid_credentials': throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS')
    case 'email_not_confirmed': throw new ForbiddenError('Please verify your email address first', 'EMAIL_NOT_VERIFIED')
    case 'user_banned': throw new ForbiddenError('This account is suspended', 'ACCOUNT_SUSPENDED')
    case 'user_already_exists': case 'email_exists': throw new ConflictError('This email is already in use', 'EMAIL_IN_USE')
    case 'weak_password': throw new ValidationError('Password is too weak', [{ field: 'password', message: 'Password is too weak' }])
    case 'over_request_rate_limit': case 'over_email_send_rate_limit':
      throw new AppError(429, 'RATE_LIMITED', 'Too many attempts, please try again later')
    case 'otp_expired': case 'bad_jwt': case 'validation_failed': case 'invalid_token':
      throw new AppError(400, 'INVALID_TOKEN', 'This link is invalid or has expired')
    case 'email_address_invalid':
      throw new ValidationError('This email address is not accepted', [{ field: 'email', message: 'Use a real email address (test domains like example.com are rejected)' }], 'EMAIL_ADDRESS_INVALID')
    case 'signup_disabled': case 'email_provider_disabled':
      throw new AppError(503, 'SIGNUP_DISABLED', 'Email sign-ups are disabled in the Supabase project (Authentication > Providers > Email)')
    default:
      logger.warn({ err: e, providerCode: code, providerStatus: e.status, providerMessage: e.message }, 'auth provider error')
      if (!e.status || e.status >= 500) throw new AppError(502, 'AUTH_PROVIDER_ERROR', 'Authentication service unavailable')
      // Outside production, surface the provider's reason so misconfiguration is easy to diagnose.
      throw new AppError(400, 'AUTH_ERROR', 'Authentication request failed', env.isProd ? undefined : { providerCode: code ?? null, providerMessage: e.message })
  }
}

export function setRefreshCookie(res: Response, token: string) {
  res.cookie(REFRESH_COOKIE, token, {
    httpOnly: true, secure: env.COOKIE_SECURE, sameSite: env.COOKIE_SAMESITE, domain: env.COOKIE_DOMAIN,
    path: '/api/auth', maxAge: env.REFRESH_COOKIE_TTL_DAYS * 86400_000,
  })
}
export const clearRefreshCookie = (res: Response) =>
  res.clearCookie(REFRESH_COOKIE, { httpOnly: true, secure: env.COOKIE_SECURE, sameSite: env.COOKIE_SAMESITE, domain: env.COOKIE_DOMAIN, path: '/api/auth' })

async function upsertProfile(id: string, p: { firstName?: string; lastName?: string; phone?: string | null; preferredLanguage?: string }) {
  check(await db.from('profiles').upsert({
    id, first_name: p.firstName ?? null, last_name: p.lastName ?? null, phone: p.phone ?? null,
    preferred_language: p.preferredLanguage ?? 'fr',
  }, { onConflict: 'id' }))
}

/** Creates the auth user through Supabase Auth (sends the confirmation email). */
async function signUp(email: string, password: string, meta: Record<string, unknown>) {
  const { data, error } = await anonClient().auth.signUp({ email, password, options: { emailRedirectTo: `${env.FRONTEND_URL}/login`, data: meta } })
  if (error) mapAuthError(error)
  // Supabase returns an obfuscated user with no identities when the email already exists.
  if (!data.user || data.user.identities?.length === 0) throw new ConflictError('This email is already in use', 'EMAIL_IN_USE')
  return data
}

const rollbackUser = async (userId: string) => {
  const { error } = await db.auth.admin.deleteUser(userId)
  if (error) logger.error({ err: error, userId }, 'could not roll back auth user')
}

export async function registerCandidate(input: { email: string; password: string; firstName: string; lastName: string; phone?: string; preferredLanguage?: string }) {
  const { user, session } = await signUp(input.email, input.password, { first_name: input.firstName, last_name: input.lastName })
  try {
    await upsertProfile(user!.id, input)
    await ensureCandidateProfile(user!.id)
  } catch (err) {
    await rollbackUser(user!.id)
    throw err
  }
  return { id: user!.id, email: input.email, status: session ? 'active' : 'pending' }
}

async function uniqueCompanySlug(base: string): Promise<string> {
  for (let i = 0; i < 6; i++) {
    const candidate = i === 0 ? base : `${base.slice(0, 33)}-${randomSuffix(4)}`
    const [c, h] = await Promise.all([
      db.from('companies').select('id').eq('slug', candidate).maybeSingle(),
      db.from('portal_slug_history').select('id').eq('old_slug', candidate).maybeSingle(),
    ])
    if (!maybe(c) && !maybe(h) && SLUG_RE.test(candidate)) return candidate
  }
  throw new ConflictError('Could not generate a unique company URL, please try again', 'SLUG_UNAVAILABLE')
}

export async function registerCompany(input: {
  owner: { email: string; password: string; firstName: string; lastName: string; phone?: string; preferredLanguage?: string }
  company: { legalName: string; tradeName?: string; industryId?: number; sizeRange?: string; wilayaId: number; websiteUrl?: string }
}) {
  const { owner, company } = input
  const { user, session } = await signUp(owner.email, owner.password, { first_name: owner.firstName, last_name: owner.lastName })
  const userId = user!.id
  // Registering again with an email whose account is still unconfirmed returns the SAME auth user:
  // never create a second company for an account that already owns one (and never roll that account back).
  if (maybe(await db.from('company_members').select('id').eq('user_id', userId).limit(1).maybeSingle())) {
    throw new ConflictError('This email is already in use', 'EMAIL_IN_USE')
  }
  let companyId: string | null = null
  try {
    await upsertProfile(userId, owner)
    const slug = await uniqueCompanySlug(companySlugBase(company.tradeName || company.legalName))
    const c = one(await db.from('companies').insert({
      legal_name: company.legalName, trade_name: company.tradeName ?? null, slug,
      industry_id: company.industryId ?? null, size_range: company.sizeRange ?? null,
      wilaya_id: company.wilayaId, website_url: company.websiteUrl ?? null,
      verification_status: 'unverified', created_by: userId,
    }).select('id, slug').single())
    companyId = c.id
    check(await db.from('company_members').insert({ company_id: companyId, user_id: userId, company_role: 'owner', status: 'active', joined_at: new Date().toISOString() }))
    check(await db.from('company_portals').insert({ company_id: companyId }))
    check(await db.from('company_private_details').insert({ company_id: companyId }))
    await audit(null, { action: 'company.registered', entityType: 'company', entityId: companyId, companyId, actorUserId: userId, after: { slug } })
    return { userId, companyId, slug, status: session ? 'active' : 'pending', verificationStatus: 'unverified' }
  } catch (err) {
    // No multi-statement transactions over PostgREST: undo what was created.
    if (companyId) {
      await db.from('company_portals').delete().eq('company_id', companyId)
      await db.from('company_private_details').delete().eq('company_id', companyId)
      await db.from('company_members').delete().eq('company_id', companyId)
      await db.from('companies').delete().eq('id', companyId)
    }
    await rollbackUser(userId)
    throw err
  }
}

export async function buildSessionUser(userId: string, email: string, access?: Access) {
  const [a, p] = await Promise.all([
    access ? Promise.resolve(access) : loadAccess(userId),
    db.from('profiles').select('first_name, last_name, phone, preferred_language').eq('id', userId).maybeSingle(),
  ])
  const prof = maybe(p)
  return {
    id: userId, email, emailVerified: true,
    platformRole: a.platformRole,
    role: a.isAdmin ? 'admin' : a.memberships.length ? 'company' : 'candidate', // matches the frontend's UserRole
    profile: prof ? { firstName: prof.first_name, lastName: prof.last_name, phone: prof.phone, preferredLanguage: prof.preferred_language } : null,
    memberships: a.memberships.map((m) => ({ companyId: m.companyId, slug: m.slug, name: m.name, companyRole: m.companyRole, verificationStatus: m.verificationStatus })),
    activeCompany: a.memberships[0] ? { companyId: a.memberships[0].companyId, slug: a.memberships[0].slug, name: a.memberships[0].name, companyRole: a.memberships[0].companyRole, verificationStatus: a.memberships[0].verificationStatus } : null,
  }
}

export async function login(email: string, password: string, res: Response) {
  const { data, error } = await anonClient().auth.signInWithPassword({ email, password })
  if (error) mapAuthError(error)
  const { session, user } = data
  setRefreshCookie(res, session.refresh_token)
  return { accessToken: session.access_token, expiresIn: session.expires_in, expiresAt: session.expires_at, user: await buildSessionUser(user.id, user.email ?? email) }
}

export async function refresh(refreshToken: string | undefined, res: Response) {
  if (!refreshToken) throw new UnauthorizedError('No refresh token', 'NO_REFRESH_TOKEN')
  const { data, error } = await anonClient().auth.refreshSession({ refresh_token: refreshToken })
  if (error || !data.session || !data.user) {
    clearRefreshCookie(res)
    throw new UnauthorizedError('Session expired, please log in again', 'SESSION_EXPIRED')
  }
  setRefreshCookie(res, data.session.refresh_token)
  return { accessToken: data.session.access_token, expiresIn: data.session.expires_in, expiresAt: data.session.expires_at, user: await buildSessionUser(data.user.id, data.user.email ?? '') }
}

export async function logout(accessToken: string, res: Response) {
  const { error } = await db.auth.admin.signOut(accessToken, 'local')
  if (error) logger.warn({ err: error }, 'sign out failed')
  clearRefreshCookie(res)
}

export async function verifyEmail(tokenHash: string, type: 'signup' | 'email' | 'email_change') {
  const { error } = await anonClient().auth.verifyOtp({ token_hash: tokenHash, type })
  if (error) mapAuthError(error)
  return { verified: true }
}

export async function forgotPassword(email: string) {
  const { error } = await anonClient().auth.resetPasswordForEmail(email, { redirectTo: `${env.FRONTEND_URL}/reset-password` })
  if (error) logger.warn({ err: error }, 'password reset email failed') // never reveal whether the email exists
}

export async function resetPassword(tokenHash: string, password: string) {
  const { data, error } = await anonClient().auth.verifyOtp({ token_hash: tokenHash, type: 'recovery' })
  if (error || !data.user) mapAuthError((error ?? { code: 'otp_expired', status: 400 }) as AuthError)
  const upd = await db.auth.admin.updateUserById(data.user!.id, { password })
  if (upd.error) mapAuthError(upd.error)
  if (data.session) await db.auth.admin.signOut(data.session.access_token, 'global') // revoke every existing session
}

export async function acceptInvitation(
  token: string,
  body: { password?: string; firstName?: string; lastName?: string; phone?: string },
  current: { id: string; email: string } | undefined,
) {
  const inv = maybe(await db.from('company_invitations').select('*').eq('token_hash', sha256Hex(token)).maybeSingle())
  if (!inv || inv.accepted_at || new Date(inv.expires_at) < new Date()) throw new NotFoundError('Invitation is invalid or has expired', 'INVITATION_INVALID')

  let userId: string
  if (current) {
    if (current.email.toLowerCase() !== String(inv.email).toLowerCase()) throw new ForbiddenError('This invitation was sent to a different email address', 'INVITATION_EMAIL_MISMATCH')
    userId = current.id
  } else {
    if (!body.password || !body.firstName || !body.lastName) {
      throw new ValidationError('Password, first name and last name are required to create your account', [
        { field: 'password', message: 'Required' }, { field: 'firstName', message: 'Required' }, { field: 'lastName', message: 'Required' },
      ])
    }
    // The invitation proves ownership of the email, so the account is created already confirmed.
    const { data, error } = await db.auth.admin.createUser({ email: inv.email, password: body.password, email_confirm: true, user_metadata: { first_name: body.firstName, last_name: body.lastName } })
    if (error) {
      if ((error as any).code === 'email_exists') throw new ConflictError('An account already exists for this email. Log in, then accept the invitation.', 'ACCOUNT_EXISTS_LOGIN_FIRST')
      mapAuthError(error)
    }
    userId = data.user!.id
    await upsertProfile(userId, { firstName: body.firstName, lastName: body.lastName, phone: body.phone })
  }

  const existing = maybe(await db.from('company_members').select('id').eq('company_id', inv.company_id).eq('user_id', userId).maybeSingle())
  const now = new Date().toISOString()
  if (existing) check(await db.from('company_members').update({ company_role: inv.company_role, status: 'active', joined_at: now }).eq('id', existing.id))
  else check(await db.from('company_members').insert({ company_id: inv.company_id, user_id: userId, company_role: inv.company_role, status: 'active', invited_by: inv.invited_by, joined_at: now }))
  check(await db.from('company_invitations').update({ accepted_at: now }).eq('id', inv.id))
  await audit(null, { action: 'member.invitation_accepted', entityType: 'company_member', entityId: userId, companyId: inv.company_id, actorUserId: userId, after: { role: inv.company_role } })
  return { companyId: inv.company_id, companyRole: inv.company_role, userId }
}

