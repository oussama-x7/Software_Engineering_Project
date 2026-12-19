import { Router } from 'express'
import { z } from 'zod'
import { authenticate, authUser, requireCandidate } from '../../common/middleware/auth'
import { uploadSingle } from '../../common/middleware/upload'
import { env } from '../../config/env'
import { idParam, noContent, ok, paged } from '../../common/http'
import { parseLang } from '../../common/localize'
import * as cand from './candidates.service'
import * as resumes from './resumes.service'
import * as act from '../applications/candidate.activity.service'

export const candidateRouter = Router()
candidateRouter.use(authenticate, requireCandidate)
const lang = (req: any) => parseLang(req.query.lang)

candidateRouter.get('/dashboard', async (req, res) => ok(res, await act.candidateDashboard(authUser(req).id, lang(req))))

/* profile */
candidateRouter.get('/profile', async (req, res) => { const u = authUser(req); ok(res, await cand.getProfile(u.id, u.email, lang(req))) })
candidateRouter.put('/profile', async (req, res) => {
  const u = authUser(req)
  await cand.updateProfile(u.id, cand.profileUpdateSchema.parse(req.body))
  ok(res, await cand.getProfile(u.id, u.email, lang(req)))
})
candidateRouter.post('/education', async (req, res) => ok(res, await cand.addEducation(authUser(req).id, cand.educationSchema.parse(req.body)), 201))
candidateRouter.put('/education/:id', async (req, res) => ok(res, await cand.updateEducation(authUser(req).id, idParam(req), cand.educationSchema.partial().parse(req.body))))
candidateRouter.delete('/education/:id', async (req, res) => { await cand.deleteEducation(authUser(req).id, idParam(req)); noContent(res) })
candidateRouter.post('/experiences', async (req, res) => ok(res, await cand.addExperience(authUser(req).id, cand.experienceSchema.parse(req.body)), 201))
candidateRouter.put('/experiences/:id', async (req, res) => ok(res, await cand.updateExperience(authUser(req).id, idParam(req), cand.experienceSchema.partial().parse(req.body))))
candidateRouter.delete('/experiences/:id', async (req, res) => { await cand.deleteExperience(authUser(req).id, idParam(req)); noContent(res) })
candidateRouter.put('/skills', async (req, res) => { await cand.replaceSkills(authUser(req).id, cand.skillsSchema.parse(req.body).skills); noContent(res) })
candidateRouter.put('/languages', async (req, res) => { await cand.replaceLanguages(authUser(req).id, cand.languagesSchema.parse(req.body).languages); noContent(res) })

/* resumes */
candidateRouter.get('/resumes', async (req, res) => ok(res, await resumes.listResumes(authUser(req).id)))
candidateRouter.post('/resumes', uploadSingle(env.MAX_CV_SIZE_MB), async (req, res) => {
  const b = z.object({ label: z.string().max(120).optional(), isDefault: z.enum(['true', 'false']).optional() }).parse(req.body ?? {})
  ok(res, await resumes.uploadResume(authUser(req).id, req.file, b.label, b.isDefault === 'true'), 201)
})
candidateRouter.patch('/resumes/:id', async (req, res) => ok(res, await resumes.patchResume(authUser(req).id, idParam(req), resumes.resumePatchSchema.parse(req.body))))
candidateRouter.delete('/resumes/:id', async (req, res) => { await resumes.deleteResume(authUser(req).id, idParam(req)); noContent(res) })
candidateRouter.get('/resumes/:id/download', async (req, res) => ok(res, await resumes.resumeDownload(authUser(req).id, idParam(req))))

/* applications */
candidateRouter.get('/applications', async (req, res) => {
  const q = act.myApplicationsQuery.parse(req.query)
  const r = await act.listMyApplications(authUser(req).id, q, lang(req))
  paged(res, r.items, q.page, q.limit, r.total)
})
candidateRouter.get('/applications/:id', async (req, res) => ok(res, await act.getMyApplication(authUser(req).id, idParam(req), lang(req))))
candidateRouter.post('/applications/:id/withdraw', async (req, res) => ok(res, await act.withdrawApplication(req, authUser(req).id, idParam(req))))

/* saved jobs */
candidateRouter.get('/saved-jobs', async (req, res) => ok(res, await act.listSavedJobs(authUser(req).id, lang(req))))
candidateRouter.post('/saved-jobs', async (req, res) => { await act.saveJob(authUser(req).id, z.object({ jobId: z.string().uuid() }).parse(req.body).jobId); noContent(res) })
candidateRouter.delete('/saved-jobs/:jobId', async (req, res) => { await act.unsaveJob(authUser(req).id, idParam(req, 'jobId')); noContent(res) })

/* interviews */
candidateRouter.get('/interviews', async (req, res) => ok(res, await act.listMyInterviews(authUser(req).id, req.query.all !== 'true')))
candidateRouter.patch('/interviews/:id', async (req, res) => {
  const { status } = z.object({ status: z.enum(['confirmed', 'declined']) }).parse(req.body)
  ok(res, await act.respondToInterview(authUser(req).id, idParam(req), status))
})
