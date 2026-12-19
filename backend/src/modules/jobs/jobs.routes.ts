import { Router } from 'express'
import { authenticate, authUser, companyChain, requireCandidate, requirePermission, tenantOf } from '../../common/middleware/auth'
import { idParam, noContent, ok, paged } from '../../common/http'
import { parseLang } from '../../common/localize'
import { applySchema, applyToJob } from '../applications/candidate.activity.service'
import * as pub from './jobs.public.service'
import * as co from './jobs.company.service'

export const jobsRouter = Router()

/* ---- public ---- */
jobsRouter.get('/', async (req, res) => {
  const q = pub.jobQuerySchema.parse(req.query)
  const r = await pub.searchJobs(q, parseLang(req.query.lang))
  paged(res, r.items, q.page, q.limit, r.total)
})
jobsRouter.get('/:id', async (req, res) => ok(res, await pub.getPublicJob(idParam(req), parseLang(req.query.lang))))

/* ---- candidate ---- */
jobsRouter.post('/:id/apply', authenticate, requireCandidate, async (req, res) => {
  ok(res, await applyToJob(req, authUser(req).id, idParam(req), applySchema.parse(req.body)), 201)
})

/* ---- company (tenant-scoped) ---- */
jobsRouter.post('/', ...companyChain, requirePermission('job:create'), async (req, res) => {
  ok(res, await co.createJob(req, tenantOf(req).companyId, authUser(req).id, co.jobBodySchema.parse(req.body)), 201)
})
jobsRouter.put('/:id', ...companyChain, requirePermission('job:update'), async (req, res) => {
  ok(res, await co.updateJob(req, tenantOf(req).companyId, idParam(req), co.jobUpdateSchema.parse(req.body)))
})
jobsRouter.post('/:id/publish', ...companyChain, requirePermission('job:publish'), async (req, res) => {
  ok(res, await co.publishJob(req, tenantOf(req).companyId, idParam(req)))
})
jobsRouter.post('/:id/close', ...companyChain, requirePermission('job:close'), async (req, res) => {
  ok(res, await co.closeJob(req, tenantOf(req).companyId, idParam(req)))
})
jobsRouter.delete('/:id', ...companyChain, requirePermission('job:delete'), async (req, res) => {
  await co.deleteJob(req, tenantOf(req).companyId, idParam(req))
  noContent(res)
})
