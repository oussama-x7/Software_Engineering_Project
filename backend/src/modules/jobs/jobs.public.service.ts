import { z } from 'zod'
import { db } from '../../infrastructure/supabase'
import { counted, countOf, maybe, rows, type Row } from '../../common/db'
import { NotFoundError } from '../../common/errors'
import { mapCategory, mapContract, mapSkill, mapWilaya, type Lang } from '../../common/localize'
import { paginationSchema, rangeOf } from '../../common/http'
import { sanitizeSearch } from '../../common/utils/search'
import { companyLogos } from '../portals/branding'

export const jobQuerySchema = paginationSchema.extend({
  q: z.string().max(100).optional(),
  wilayaId: z.coerce.number().int().positive().optional(),
  categoryId: z.coerce.number().int().positive().optional(),
  contractTypeId: z.coerce.number().int().positive().optional(),
  workMode: z.enum(['onsite', 'remote', 'hybrid']).optional(),
  experienceLevel: z.enum(['entry', 'junior', 'mid', 'senior', 'lead']).optional(),
  salaryMin: z.coerce.number().int().min(0).optional(),
  salaryMax: z.coerce.number().int().min(0).optional(),
  companySlug: z.string().max(60).optional(),
  postedWithin: z.coerce.number().int().min(1).max(365).optional(),
  sort: z.enum(['newest', 'relevance']).default('newest'),
})
export type JobQuery = z.infer<typeof jobQuerySchema>

const LIST_SELECT = `id, slug, title, company_id, work_mode, experience_level, salary_min_dzd, salary_max_dzd, salary_visible,
  positions_count, published_at, expires_at,
  companies!inner(id, slug, legal_name, trade_name, verification_status, deleted_at),
  wilayas(id, code, name_ar, name_fr, name_en),
  contract_types(id, code, name_ar, name_fr, name_en),
  job_categories(id, slug, parent_id, name_ar, name_fr, name_en)`

/** Only published, moderated, non-expired jobs of verified companies are ever public. */
export function publicJobFilters(q: any) {
  return q
    .eq('status', 'published').eq('moderation_status', 'ok').is('deleted_at', null)
    .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`)
    .eq('companies.verification_status', 'verified').is('companies.deleted_at', null)
}

export const mapSalary = (j: Row) =>
  j.salary_visible && (j.salary_min_dzd != null || j.salary_max_dzd != null)
    ? { min: j.salary_min_dzd, max: j.salary_max_dzd, currency: 'DZD' }
    : null

export function mapJobSummary(j: Row, lang: Lang, logos: Map<string, string | null>) {
  const c = j.companies
  return {
    id: j.id, slug: j.slug, title: j.title,
    company: { id: c.id, name: c.trade_name || c.legal_name, slug: c.slug, logoUrl: logos.get(c.id) ?? null, verified: true },
    wilaya: mapWilaya(j.wilayas, lang),
    contractType: mapContract(j.contract_types, lang),
    category: mapCategory(j.job_categories, lang),
    workMode: j.work_mode, experienceLevel: j.experience_level, salary: mapSalary(j),
    positions: j.positions_count, publishedAt: j.published_at, expiresAt: j.expires_at,
  }
}

export async function searchJobs(q: JobQuery, lang: Lang, forCompanyId?: string) {
  let query: any = publicJobFilters(db.from('jobs').select(LIST_SELECT, { count: 'exact' }))
  if (forCompanyId) query = query.eq('company_id', forCompanyId)
  if (q.companySlug) query = query.eq('companies.slug', q.companySlug)
  if (q.wilayaId) query = query.eq('wilaya_id', q.wilayaId)
  if (q.categoryId) query = query.eq('category_id', q.categoryId)
  if (q.contractTypeId) query = query.eq('contract_type_id', q.contractTypeId)
  if (q.workMode) query = query.eq('work_mode', q.workMode)
  if (q.experienceLevel) query = query.eq('experience_level', q.experienceLevel)
  if (q.postedWithin) query = query.gte('published_at', new Date(Date.now() - q.postedWithin * 86400_000).toISOString())
  // Salary filters only consider jobs whose salary is public, so hidden salaries cannot be inferred.
  if (q.salaryMin != null || q.salaryMax != null) {
    query = query.eq('salary_visible', true)
    if (q.salaryMin != null) query = query.gte('salary_max_dzd', q.salaryMin)
    if (q.salaryMax != null) query = query.lte('salary_min_dzd', q.salaryMax)
  }
  const s = q.q ? sanitizeSearch(q.q) : ''
  if (s) {
    const matches = rows(await db.from('companies').select('id').eq('verification_status', 'verified').is('deleted_at', null)
      .or(`trade_name.ilike.*${s}*,legal_name.ilike.*${s}*`).limit(50)).map((c) => c.id)
    const parts = [`title.ilike.*${s}*`, `description.ilike.*${s}*`]
    if (matches.length) parts.push(`company_id.in.(${matches.join(',')})`)
    query = query.or(parts.join(','))
  }
  const { from, to } = rangeOf(q.page, q.limit)
  const { rows: list, total } = counted(await query.order('published_at', { ascending: false }).range(from, to))
  const logos = await companyLogos(list.map((j) => j.company_id))
  return { items: list.map((j) => mapJobSummary(j, lang, logos)), total }
}

async function detail(j: Row, lang: Lang) {
  const [skills, questions, logos] = await Promise.all([
    db.from('job_skills').select('is_required, skills(*)').eq('job_id', j.id),
    db.from('job_screening_questions').select('id, question, question_type, options, is_required, position').eq('job_id', j.id).order('position'),
    companyLogos([j.company_id]),
  ])
  return {
    ...mapJobSummary(j, lang, logos),
    description: j.description, requirements: j.requirements, benefits: j.benefits, language: j.language,
    skills: rows(skills).map((s) => ({ ...mapSkill(s.skills, lang), isRequired: s.is_required })),
    screeningQuestions: rows(questions).map((x) => ({ id: x.id, question: x.question, type: x.question_type, options: x.options, isRequired: x.is_required, position: x.position })),
  }
}

const DETAIL_SELECT = LIST_SELECT.replace('positions_count,', 'positions_count, description, requirements, benefits, language,')

export async function getPublicJob(id: string, lang: Lang) {
  const j = maybe(await publicJobFilters(db.from('jobs').select(DETAIL_SELECT)).eq('id', id).maybeSingle())
  if (!j) throw new NotFoundError('Job not found', 'JOB_NOT_FOUND')
  return detail(j, lang)
}

export async function getPublicJobBySlug(companyId: string, jobSlug: string, lang: Lang) {
  const j = maybe(await publicJobFilters(db.from('jobs').select(DETAIL_SELECT)).eq('company_id', companyId).eq('slug', jobSlug).maybeSingle())
  if (!j) throw new NotFoundError('Job not found', 'JOB_NOT_FOUND')
  return detail(j, lang)
}

/** Lightweight public lookup used by apply / save-job flows. */
export async function findOpenJob(id: string): Promise<Row | null> {
  return maybe(await publicJobFilters(db.from('jobs').select('id, title, company_id, companies!inner(id, legal_name, trade_name, verification_status, deleted_at)')).eq('id', id).maybeSingle())
}

export const countOpenJobs = async () => countOf(await publicJobFilters(db.from('jobs').select('id, companies!inner(id)', { count: 'exact', head: true })))
