import { Router } from 'express'
import { z } from 'zod'
import { authenticate, authUser, getAccess, optionalAuthenticate } from '../../common/middleware/auth'
import { authLimiter } from '../../common/middleware/rateLimit'
import { requireTrustedOrigin } from '../../common/middleware/origin'
import { noContent, ok } from '../../common/http'
import { emailSchema, langSchema, nameSchema, passwordSchema, phoneSchema, httpUrl } from '../../common/validation/schemas'
import * as svc from './auth.service'

export const authRouter = Router()

const person = z.object({
  email: emailSchema, password: passwordSchema, firstName: nameSchema, lastName: nameSchema,
  phone: phoneSchema.optional(), preferredLanguage: langSchema.optional(),
})

authRouter.post('/register', authLimiter, async (req, res) => {
  ok(res, await svc.registerCandidate(person.parse(req.body)), 201)
})

authRouter.post('/register-company', authLimiter, async (req, res) => {
  const body = z.object({
    owner: person,
    company: z.object({
      legalName: z.string().trim().min(2).max(160),
      tradeName: z.string().trim().min(2).max(160).optional(),
      industryId: z.number().int().positive().optional(),
      sizeRange: z.enum(['1-10', '11-50', '51-200', '201-500', '500+']).optional(),
      wilayaId: z.number().int().positive(),
      websiteUrl: httpUrl.optional(),
    }),
  }).parse(req.body)
  ok(res, await svc.registerCompany(body), 201)
})

authRouter.post('/login', authLimiter, async (req, res) => {
  const { email, password } = z.object({ email: emailSchema, password: z.string().min(1).max(128) }).parse(req.body)
  ok(res, await svc.login(email, password, res))
})

authRouter.post('/refresh', requireTrustedOrigin, async (req, res) => {
  ok(res, await svc.refresh(req.cookies?.[svc.REFRESH_COOKIE], res))
})

authRouter.post('/logout', requireTrustedOrigin, authenticate, async (req, res) => {
  await svc.logout(authUser(req).token, res)
  noContent(res)
})

authRouter.post('/verify-email', authLimiter, async (req, res) => {
  const b = z.object({ tokenHash: z.string().min(10).max(500), type: z.enum(['signup', 'email', 'email_change']).default('email') }).parse(req.body)
  ok(res, await svc.verifyEmail(b.tokenHash, b.type))
})

authRouter.post('/forgot-password', authLimiter, async (req, res) => {
  await svc.forgotPassword(z.object({ email: emailSchema }).parse(req.body).email)
  ok(res, { message: 'If an account exists for this email, a reset link has been sent.' })
})

authRouter.post('/reset-password', authLimiter, async (req, res) => {
  const b = z.object({ tokenHash: z.string().min(10).max(500), password: passwordSchema }).parse(req.body)
  await svc.resetPassword(b.tokenHash, b.password)
  noContent(res)
})

authRouter.get('/me', authenticate, async (req, res) => {
  const u = authUser(req)
  ok(res, await svc.buildSessionUser(u.id, u.email, await getAccess(req)))
})

authRouter.post('/invitations/accept', authLimiter, optionalAuthenticate, async (req, res) => {
  const b = z.object({
    token: z.string().min(10).max(200), password: passwordSchema.optional(),
    firstName: nameSchema.optional(), lastName: nameSchema.optional(), phone: phoneSchema.optional(),
  }).parse(req.body)
  const { token, ...rest } = b
  ok(res, await svc.acceptInvitation(token, rest, req.user ? { id: req.user.id, email: req.user.email } : undefined), 201)
})
