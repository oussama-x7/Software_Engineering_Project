import { Router, type Request } from 'express'
import { z } from 'zod'
import { db } from '../../infrastructure/supabase'
import { check, maybe, one, rows } from '../../common/db'
import { noContent, ok } from '../../common/http'
import { NotFoundError } from '../../common/errors'
import { invalidateCache } from '../../common/utils/cache'
import { audit } from '../audit/audit.service'

const names = { nameAr: z.string().trim().min(1).max(160), nameFr: z.string().trim().min(1).max(160), nameEn: z.string().trim().min(1).max(160), isActive: z.boolean().optional() }
const slug = z.string().trim().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'lowercase letters, digits and dashes').max(80)

interface Entity { table: string; schema: z.ZodObject<any>; cols: Record<string, string>; order: string }
const ENTITIES: Record<string, Entity> = {
  wilayas: { table: 'wilayas', order: 'code', schema: z.object({ code: z.string().trim().regex(/^\d{2}$/, 'two digits').max(2), ...names }), cols: { code: 'code', nameAr: 'name_ar', nameFr: 'name_fr', nameEn: 'name_en', isActive: 'is_active' } },
  industries: { table: 'industries', order: 'id', schema: z.object(names), cols: { nameAr: 'name_ar', nameFr: 'name_fr', nameEn: 'name_en', isActive: 'is_active' } },
  categories: { table: 'job_categories', order: 'id', schema: z.object({ slug, parentId: z.number().int().positive().nullable().optional(), ...names }), cols: { slug: 'slug', parentId: 'parent_id', nameAr: 'name_ar', nameFr: 'name_fr', nameEn: 'name_en', isActive: 'is_active' } },
  skills: { table: 'skills', order: 'id', schema: z.object({ slug, category: z.string().trim().max(60).nullable().optional(), ...names }), cols: { slug: 'slug', category: 'category', nameAr: 'name_ar', nameFr: 'name_fr', nameEn: 'name_en', isActive: 'is_active' } },
  'contract-types': { table: 'contract_types', order: 'id', schema: z.object({ code: z.string().trim().regex(/^[a-z0-9_]+$/, 'lowercase code').max(40), ...names }), cols: { code: 'code', nameAr: 'name_ar', nameFr: 'name_fr', nameEn: 'name_en', isActive: 'is_active' } },
}
const toRow = (e: Entity, input: Record<string, unknown>) => Object.fromEntries(Object.entries(e.cols).filter(([k]) => input[k] !== undefined).map(([k, col]) => [col, input[k]]))
const toDto = (e: Entity, r: Record<string, any>) => Object.fromEntries([['id', r.id], ...Object.entries(e.cols).map(([k, col]) => [k, r[col]])])
const entity = (req: Request) => { const e = ENTITIES[String(req.params.entity)]; if (!e) throw new NotFoundError('Unknown reference table'); return e }
const numId = (req: Request) => z.coerce.number().int().positive().parse(req.params.id)

/** Admin CRUD for reference data. DELETE deactivates (rows are referenced by jobs/profiles). */
export const referenceAdminRouter = Router()
referenceAdminRouter.get('/:entity', async (req, res) => { const e = entity(req); ok(res, rows(await db.from(e.table).select('*').order(e.order)).map((r) => toDto(e, r))) })
referenceAdminRouter.post('/:entity', async (req, res) => {
  const e = entity(req)
  const row = one(await db.from(e.table).insert(toRow(e, e.schema.parse(req.body))).select().single())
  invalidateCache('ref:'); await audit(req, { action: 'reference.created', entityType: e.table }); ok(res, toDto(e, row), 201)
})
referenceAdminRouter.patch('/:entity/:id', async (req, res) => {
  const e = entity(req); const id = numId(req)
  const row = maybe(await db.from(e.table).update(toRow(e, e.schema.partial().parse(req.body))).eq('id', id).select().maybeSingle())
  if (!row) throw new NotFoundError('Item not found')
  invalidateCache('ref:'); await audit(req, { action: 'reference.updated', entityType: e.table }); ok(res, toDto(e, row))
})
referenceAdminRouter.delete('/:entity/:id', async (req, res) => {
  const e = entity(req); const id = numId(req)
  check(await db.from(e.table).update({ is_active: false }).eq('id', id))
  invalidateCache('ref:'); await audit(req, { action: 'reference.deactivated', entityType: e.table }); noContent(res)
})
