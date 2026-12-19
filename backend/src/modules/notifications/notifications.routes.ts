import { Router } from 'express'
import { z } from 'zod'
import { authenticate, authUser } from '../../common/middleware/auth'
import { idParam, noContent, ok, paged, paginationSchema } from '../../common/http'
import * as svc from './notifications.service'

export const notificationsRouter = Router()
notificationsRouter.use(authenticate)

notificationsRouter.get('/', async (req, res) => {
  const q = paginationSchema.extend({ unread: z.enum(['true', 'false']).optional() }).parse(req.query)
  const r = await svc.listNotifications(authUser(req).id, { unread: q.unread === 'true', page: q.page, limit: q.limit })
  paged(res, r.items, q.page, q.limit, r.total, { unread: r.unread })
})
notificationsRouter.post('/read-all', async (req, res) => { await svc.markAllRead(authUser(req).id); noContent(res) })

notificationsRouter.get('/preferences', async (req, res) => ok(res, await svc.getPreferences(authUser(req).id)))
notificationsRouter.put('/preferences', async (req, res) => {
  const body = z.object({
    preferences: z.array(z.object({
      type: z.string().refine((t) => svc.knownNotificationTypes().includes(t), 'Unknown notification type'),
      inApp: z.boolean(), email: z.boolean(),
    })).max(30),
  }).parse(req.body)
  ok(res, await svc.setPreferences(authUser(req).id, body.preferences))
})

notificationsRouter.patch('/:id/read', async (req, res) => { await svc.markRead(authUser(req).id, idParam(req)); noContent(res) })
