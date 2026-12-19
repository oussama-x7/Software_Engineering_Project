import { Router } from 'express'
import { z } from 'zod'
import { authenticate, authUser, requireAdmin } from '../../common/middleware/auth'
import { idParam, ok, paged } from '../../common/http'
import { parseLang } from '../../common/localize'
import * as svc from './admin.service'
import { referenceAdminRouter } from './reference.admin'

export const adminRouter = Router()
adminRouter.use(authenticate, requireAdmin)

adminRouter.get(['/overview', '/stats/overview'], async (_req, res) => ok(res, await svc.overview()))

adminRouter.get('/companies', async (req, res) => {
  const q = svc.adminCompaniesQuery.parse(req.query)
  const r = await svc.listCompanies(q, parseLang(req.query.lang))
  paged(res, r.items, q.page, q.limit, r.total)
})
adminRouter.get('/companies/:id', async (req, res) => ok(res, await svc.getCompany(idParam(req), parseLang(req.query.lang))))
for (const d of ['verify', 'reject', 'suspend'] as const) {
  adminRouter.post(`/companies/:id/${d}`, async (req, res) => {
    const { reason } = svc.decisionSchema.parse(req.body ?? {})
    ok(res, await svc.decideCompany(req, authUser(req).id, idParam(req), d, reason))
  })
}

adminRouter.get('/users', async (req, res) => {
  const q = svc.adminUsersQuery.parse(req.query)
  const r = await svc.listUsers(q)
  paged(res, r.items, q.page, q.limit, r.total)
})
adminRouter.post('/users/:id/suspend', async (req, res) => {
  const { reason } = svc.decisionSchema.parse(req.body ?? {})
  ok(res, await svc.setUserSuspended(req, authUser(req).id, idParam(req), true, reason))
})
adminRouter.post('/users/:id/reactivate', async (req, res) => ok(res, await svc.setUserSuspended(req, authUser(req).id, idParam(req), false)))

adminRouter.get('/jobs', async (req, res) => {
  const q = svc.adminJobsQuery.parse(req.query)
  const r = await svc.listJobs(q)
  paged(res, r.items, q.page, q.limit, r.total)
})
adminRouter.post('/jobs/:id/moderate', async (req, res) => ok(res, await svc.moderateJob(req, authUser(req).id, idParam(req), svc.jobModerationSchema.parse(req.body))))

adminRouter.get('/reports', async (req, res) => {
  const q = svc.reportsQuery.parse(req.query)
  const r = await svc.listReports(q)
  paged(res, r.items, q.page, q.limit, r.total)
})
adminRouter.patch('/reports/:id', async (req, res) => {
  await svc.reviewReport(req, authUser(req).id, idParam(req), svc.reportPatchSchema.parse(req.body).reviewStatus)
  res.status(204).end()
})

adminRouter.get('/audit-logs', async (req, res) => {
  const q = svc.auditQuery.parse(req.query)
  const r = await svc.listAudit(q)
  paged(res, r.items, q.page, q.limit, r.total)
})

adminRouter.patch('/users/:id/status', async (req, res) => {
  const b = z.object({ status: z.enum(['active', 'suspended']), reason: z.string().trim().min(3).max(1000).optional() }).parse(req.body)
  ok(res, await svc.setUserSuspended(req, authUser(req).id, idParam(req), b.status === 'suspended', b.reason))
})
adminRouter.post('/jobs/:id/unpublish', async (req, res) => {
  const { reason } = z.object({ reason: z.string().trim().min(3).max(1000) }).parse(req.body)
  ok(res, await svc.moderateJob(req, authUser(req).id, idParam(req), { action: 'remove', reason }))
})

adminRouter.use('/reference', referenceAdminRouter)
