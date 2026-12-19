import { Router } from 'express'
import { authUser, companyChain, requirePermission, tenantOf } from '../../common/middleware/auth'
import { idParam, ok, paged, uuidSchema } from '../../common/http'
import { parseLang } from '../../common/localize'
import * as svc from './applications.company.service'
import { allowedNext } from './state-machine'

/** Company-side application management. Every query is scoped to the caller's active company. */
export const applicationsRouter = Router()
applicationsRouter.use(...companyChain, requirePermission('application:read'))
const lang = (req: any) => parseLang(req.query.lang)

applicationsRouter.get('/', async (req, res) => {
  const q = svc.appListQuery.parse(req.query)
  const r = await svc.listApplications(tenantOf(req).companyId, q, lang(req))
  paged(res, r.items, q.page, q.limit, r.total)
})
applicationsRouter.get('/pipeline', async (req, res) => {
  const jobId = typeof req.query.jobId === 'string' ? uuidSchema.parse(req.query.jobId) : undefined
  ok(res, await svc.pipeline(tenantOf(req).companyId, jobId, lang(req)))
})
applicationsRouter.get('/:id', async (req, res) => {
  const app = await svc.getApplication(tenantOf(req).companyId, idParam(req), lang(req))
  ok(res, { ...app, allowedTransitions: await allowedNext(app.status!.code, 'company') })
})
applicationsRouter.patch('/:id/status', requirePermission('application:update_status'), async (req, res) => {
  const t = tenantOf(req)
  ok(res, await svc.changeStatus(req, t.companyId, authUser(req).id, idParam(req), svc.statusChangeSchema.parse(req.body)))
})
applicationsRouter.post('/:id/notes', requirePermission('application:note'), async (req, res) => {
  ok(res, await svc.addNote(tenantOf(req).companyId, authUser(req).id, idParam(req), svc.noteSchema.parse(req.body).body), 201)
})
applicationsRouter.patch('/:id/rating', requirePermission('application:update_status'), async (req, res) => {
  ok(res, await svc.setRating(tenantOf(req).companyId, idParam(req), svc.ratingSchema.parse(req.body).rating))
})
applicationsRouter.post('/:id/interviews', requirePermission('interview:schedule'), async (req, res) => {
  ok(res, await svc.scheduleInterview(req, tenantOf(req).companyId, authUser(req).id, idParam(req), svc.interviewSchema.parse(req.body)), 201)
})
applicationsRouter.patch('/:id/interviews/:interviewId', requirePermission('interview:schedule'), async (req, res) => {
  ok(res, await svc.updateInterview(tenantOf(req).companyId, idParam(req), idParam(req, 'interviewId'), svc.interviewPatchSchema.parse(req.body)))
})
applicationsRouter.get('/:id/resume', async (req, res) => ok(res, await svc.resumeLink(req, tenantOf(req).companyId, idParam(req))))
