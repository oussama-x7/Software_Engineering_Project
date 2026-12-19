import { db } from '../../infrastructure/supabase'
import { rows } from '../../common/db'
import { cached } from '../../common/utils/cache'
import { mapCategory, mapContract, mapIndustry, mapSkill, mapStatus, mapWilaya, type Lang } from '../../common/localize'
import { sanitizeSearch } from '../../common/utils/search'

const TTL = 5 * 60 * 1000

export const wilayas = (lang: Lang) =>
  cached('ref:wilayas', TTL, async () => rows(await db.from('wilayas').select('*').eq('is_active', true).order('code'))).then((r) => r.map((x) => mapWilaya(x, lang)))

export const categories = (lang: Lang) =>
  cached('ref:categories', TTL, async () => rows(await db.from('job_categories').select('*').eq('is_active', true).order('id'))).then((r) => r.map((x) => mapCategory(x, lang)))

export const contractTypes = (lang: Lang) =>
  cached('ref:contracts', TTL, async () => rows(await db.from('contract_types').select('*').eq('is_active', true).order('id'))).then((r) => r.map((x) => mapContract(x, lang)))

export const industries = (lang: Lang) =>
  cached('ref:industries', TTL, async () => rows(await db.from('industries').select('*').eq('is_active', true).order('id'))).then((r) => r.map((x) => mapIndustry(x, lang)))

export const applicationStatuses = (lang: Lang) =>
  cached('ref:statuses', TTL, async () => rows(await db.from('application_statuses').select('*').eq('is_active', true).order('sort_order'))).then((r) => r.map((x) => mapStatus(x, lang)))

export async function searchSkills(lang: Lang, q?: string, category?: string, limit = 50) {
  let query = db.from('skills').select('*').eq('is_active', true).order('name_fr').limit(limit)
  const s = q ? sanitizeSearch(q) : ''
  if (s) query = query.or(`name_fr.ilike.*${s}*,name_en.ilike.*${s}*,name_ar.ilike.*${s}*,slug.ilike.*${s}*`)
  if (category) query = query.eq('category', category)
  return rows(await query).map((x) => mapSkill(x, lang))
}
