import type { Request, Response } from 'express'
import { z } from 'zod'

export const uuidSchema = z.string().uuid()
export const idParam = (req: Request, name = 'id') => uuidSchema.parse(req.params[name])

export const ok = (res: Response, data: unknown, status = 200) => res.status(status).json({ data })
export const noContent = (res: Response) => res.status(204).end()
export const paged = (res: Response, data: unknown[], page: number, limit: number, total: number, extra: Record<string, unknown> = {}) =>
  res.json({ data, meta: { page, limit, total, ...extra } })

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
})
export const rangeOf = (page: number, limit: number) => ({ from: (page - 1) * limit, to: page * limit - 1 })
