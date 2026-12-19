import { Router } from 'express'
import { authRouter } from './modules/auth/auth.routes'
import { referenceRouter } from './modules/reference/reference.routes'
import { jobsRouter } from './modules/jobs/jobs.routes'
import { publicRouter } from './modules/portals/public.routes'
import { candidateRouter } from './modules/candidates/candidates.routes'
import { companyRouter } from './modules/companies/companies.routes'
import { applicationsRouter } from './modules/applications/applications.routes'
import { notificationsRouter } from './modules/notifications/notifications.routes'
import { adminRouter } from './modules/admin/admin.routes'

export const routes = Router()
routes.use('/auth', authRouter)
routes.use('/reference', referenceRouter)
routes.use('/public', publicRouter)
routes.use('/jobs', jobsRouter)
routes.use('/candidate', candidateRouter)
routes.use('/company', companyRouter)
routes.use('/applications', applicationsRouter)
routes.use('/notifications', notificationsRouter)
routes.use('/admin', adminRouter)
