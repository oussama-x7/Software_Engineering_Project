import { Router } from 'express'
import { z } from 'zod'
import { authUser, companyChain, requirePermission, tenantOf } from '../../common/middleware/auth'
import { uploadSingle } from '../../common/middleware/upload'
import { env } from '../../config/env'
import { idParam, noContent, ok, paged } from '../../common/http'
import { parseLang } from '../../common/localize'
import * as svc from './companies.service'
import * as members from './members.service'
import { dashboard } from './dashboard.service'
import * as portal from '../portals/portals.service'
import { listOwnJobs, ownJobsQuerySchema, getOwnJob } from '../jobs/jobs.company.service'

export const companyRouter = Router()
companyRouter.use(...companyChain)
const lang = (req: any) => parseLang(req.query.lang)

companyRouter.get('/', async (req, res) => { const t = tenantOf(req); ok(res, await svc.getCompany(t.companyId, t.companyRole, lang(req))) })
companyRouter.put('/', requirePermission('company:update'), async (req, res) => {
  const t = tenantOf(req)
  await svc.updateCompany(req, t.companyId, svc.companyUpdateSchema.parse(req.body))
  ok(res, await svc.getCompany(t.companyId, t.companyRole, lang(req)))
})

companyRouter.get('/dashboard', requirePermission('analytics:read', 'analytics:read_limited'), async (req, res) => {
  const t = tenantOf(req)
  const days = z.coerce.number().int().refine((d) => [7, 30, 90].includes(d), 'days must be 7, 30 or 90').default(30).parse(req.query.days)
  ok(res, await dashboard(t.companyId, t.companyRole, days))
})

/* jobs (list/detail for the company back-office; create/update live on /api/jobs) */
companyRouter.get('/jobs', async (req, res) => {
  const q = ownJobsQuerySchema.parse(req.query)
  const r = await listOwnJobs(tenantOf(req).companyId, q)
  paged(res, r.items, q.page, q.limit, r.total)
})
companyRouter.get('/jobs/:id', async (req, res) => ok(res, await getOwnJob(tenantOf(req).companyId, idParam(req))))

/* verification */
companyRouter.get(['/verification/documents', '/verification-documents'], requirePermission('company:verification'), async (req, res) => ok(res, await svc.listVerificationDocs(tenantOf(req).companyId)))
companyRouter.post(['/verification/documents', '/verification-documents'], requirePermission('company:verification'), uploadSingle(10), async (req, res) => {
  const { documentType } = z.object({ documentType: svc.docTypeSchema }).parse(req.body ?? {})
  ok(res, await svc.uploadVerificationDoc(req, tenantOf(req).companyId, authUser(req).id, documentType, req.file), 201)
})
companyRouter.delete(['/verification/documents/:id', '/verification-documents/:id'], requirePermission('company:verification'), async (req, res) => {
  await svc.deleteVerificationDoc(req, tenantOf(req).companyId, idParam(req)); noContent(res)
})
companyRouter.post('/verification/submit', requirePermission('company:verification'), async (req, res) => ok(res, await svc.submitVerification(req, tenantOf(req).companyId)))

/* team */
companyRouter.get('/members', requirePermission('member:read'), async (req, res) => ok(res, await members.listMembers(tenantOf(req).companyId)))
companyRouter.post(['/members/invitations', '/members/invite'], requirePermission('member:invite'), async (req, res) => {
  ok(res, await members.invite(req, tenantOf(req).companyId, authUser(req).id, members.inviteSchema.parse(req.body)), 201)
})
companyRouter.delete(['/members/invitations/:id', '/invitations/:id'], requirePermission('member:invite'), async (req, res) => {
  await members.revokeInvitation(req, tenantOf(req).companyId, idParam(req)); noContent(res)
})
companyRouter.patch('/members/:id', requirePermission('member:update_role'), async (req, res) => {
  const t = tenantOf(req)
  ok(res, await members.updateMember(req, { companyId: t.companyId, userId: authUser(req).id, role: t.companyRole }, idParam(req), members.memberPatchSchema.parse(req.body)))
})

/* career portal (branding & publication; website-import is handled elsewhere) */
companyRouter.get('/portal', requirePermission('portal:update'), async (req, res) => ok(res, await portal.getPortalConfig(tenantOf(req).companyId)))
companyRouter.put('/portal', requirePermission('portal:update'), async (req, res) => ok(res, await portal.updatePortal(req, tenantOf(req).companyId, portal.portalUpdateSchema.parse(req.body))))
for (const kind of ['logo', 'cover'] as const) {
  companyRouter.post(`/portal/${kind}`, requirePermission('portal:update'), uploadSingle(env.MAX_IMAGE_SIZE_MB), async (req, res) => {
    ok(res, await portal.uploadPortalImage(req, tenantOf(req).companyId, authUser(req).id, kind, req.file))
  })
  companyRouter.delete(`/portal/${kind}`, requirePermission('portal:update'), async (req, res) => { await portal.removePortalImage(tenantOf(req).companyId, kind); noContent(res) })
}
companyRouter.post('/portal/publish', requirePermission('portal:update'), async (req, res) => ok(res, await portal.setPublished(req, tenantOf(req).companyId, true)))
companyRouter.post('/portal/unpublish', requirePermission('portal:update'), async (req, res) => ok(res, await portal.setPublished(req, tenantOf(req).companyId, false)))
companyRouter.get('/portal/slug-availability', requirePermission('portal:update'), async (req, res) => {
  const slug = z.string().trim().toLowerCase().max(60).parse(req.query.slug)
  ok(res, await portal.checkSlug(tenantOf(req).companyId, slug))
})
companyRouter.put('/portal/slug', requirePermission('portal:update'), async (req, res) => {
  const { slug } = z.object({ slug: z.string().trim().toLowerCase().max(40) }).parse(req.body)
  ok(res, await portal.changeSlug(req, tenantOf(req).companyId, slug))
})

companyRouter.get('/portal/embed', requirePermission('portal:update'), async (req, res) => ok(res, await portal.getEmbed(tenantOf(req).companyId)))
companyRouter.put('/portal/embed-origins', requirePermission('portal:update'), async (req, res) => {
  ok(res, await portal.setEmbedOrigins(req, tenantOf(req).companyId, portal.embedOriginsSchema.parse(req.body).origins))
})
