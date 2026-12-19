import { Router } from 'express'
import { z } from 'zod'
import { ok } from '../../common/http'
import { parseLang } from '../../common/localize'
import * as ref from './reference.service'

export const referenceRouter = Router()
const lang = (q: unknown) => parseLang((q as any)?.lang)

referenceRouter.get('/wilayas', async (req, res) => ok(res, await ref.wilayas(lang(req.query))))
referenceRouter.get('/categories', async (req, res) => ok(res, await ref.categories(lang(req.query))))
referenceRouter.get('/contract-types', async (req, res) => ok(res, await ref.contractTypes(lang(req.query))))
referenceRouter.get('/industries', async (req, res) => ok(res, await ref.industries(lang(req.query))))
referenceRouter.get('/application-statuses', async (req, res) => ok(res, await ref.applicationStatuses(lang(req.query))))
referenceRouter.get('/skills', async (req, res) => {
  const q = z.object({ q: z.string().max(80).optional(), category: z.string().max(60).optional(), limit: z.coerce.number().int().min(1).max(100).default(50) }).parse(req.query)
  ok(res, await ref.searchSkills(lang(req.query), q.q, q.category, q.limit))
})
