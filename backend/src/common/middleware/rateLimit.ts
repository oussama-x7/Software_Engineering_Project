import rateLimit from 'express-rate-limit'
import { env } from '../../config/env'

const handler = (code: string) => (req: any, res: any) =>
  res.status(429).json({ error: { code, message: 'Too many requests, please try again later', requestId: String(req.id ?? '') } })

export const globalLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_SECONDS * 1000,
  limit: env.RATE_LIMIT_MAX_REQUESTS,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: handler('RATE_LIMITED'),
})

/** Stricter limiter for login / register / password reset (15 minute window, per IP). */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.AUTH_RATE_LIMIT_MAX,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: handler('TOO_MANY_ATTEMPTS'),
})
