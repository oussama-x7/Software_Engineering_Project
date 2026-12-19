import { Router } from 'express'
import { z } from 'zod'
import { ok, paged } from '../../common/http'
import { parseLang } from '../../common/localize'
import { jobQuerySchema } from '../jobs/jobs.public.service'
import * as svc from './public.service'

/** Unauthenticated, cache-friendly endpoints for the public site and white-label portals. */
export const publicRouter = Router()
const lang = (req: any) => parseLang(req.query.lang)

publicRouter.get('/stats', async (_req, res) => ok(res, await svc.platformStats()))
publicRouter.get('/featured-companies', async (req, res) => {
  const limit = z.coerce.number().int().min(1).max(12).default(6).parse(req.query.limit)
  ok(res, await svc.featuredCompanies(limit, lang(req)))
})
publicRouter.get('/portals/:slug', async (req, res) => ok(res, await svc.getPublicPortal(String(req.params.slug).toLowerCase(), lang(req))))
publicRouter.get('/portals/:slug/jobs', async (req, res) => {
  const q = jobQuerySchema.parse(req.query)
  const r = await svc.getPortalJobs(String(req.params.slug).toLowerCase(), q, lang(req))
  paged(res, r.items, q.page, q.limit, r.total)
})
publicRouter.get('/portals/:slug/jobs/:jobSlug', async (req, res) => ok(res, await svc.getPortalJob(String(req.params.slug).toLowerCase(), String(req.params.jobSlug).toLowerCase(), lang(req))))
