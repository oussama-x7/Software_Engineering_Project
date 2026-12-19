import type { RequestHandler } from 'express'
import { env } from '../../config/env'
import { ForbiddenError } from '../errors'

/** CSRF defence for cookie-authenticated endpoints: if an Origin header is present it must be allow-listed. */
export const requireTrustedOrigin: RequestHandler = (req, _res, next) => {
  const origin = req.headers.origin
  if (origin && !env.corsOrigins.includes(origin)) throw new ForbiddenError('Untrusted origin', 'UNTRUSTED_ORIGIN')
  next()
}
