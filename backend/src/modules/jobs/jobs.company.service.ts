import { z } from 'zod'
import type { Request } from 'express'
import { db } from '../../infrastructure/supabase'
import { env } from '../../config/env'
import { byIds, check, countOf, counted, maybe, one, rows, type Row } from '../../common/db'
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../../common/errors'
import { paginationSchema, rangeOf } from '../../common/http'
import { jobSlug } from '../../common/utils/slug'
import { sanitizeSearch } from '../../common/utils/search'
import { langSchema, nullableText } from '../../common/validation/schemas'
import { audit } from '../audit/audit.service'

const questionSchema = z.object({
  question: z.string().trim().min(3).max(300),
  type: z.enum(['text', 'boolean', 'single_choice']).default('text'),
  options: z.array(z.string().trim().min(1).max(120)).max(10).default([]),
  isRequired: z.boolean().default(false),
}).refine((q) => q.type !== 'single_choice' || q.options.length >= 2, { message: 'single_choice questions need at least 2 options', path: ['options'] })

export const jobBodySchema = z.object({
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(1).max(20000),
  requirements: nullableText(10000),
  benefits: nullableText(5000),
  categoryId: z.number().int().positive().nullable().optional(),
  contractTypeId: z.number().int().positive().nullable().optional(),
  wilayaId: z.number().int().positive().nullable().optional(),
  workMode: z.enum(['onsite', 'remote', 'hybrid']).default('onsite'),
  experienceLevel: z.enum(['entry', 'junior', 'mid', 'senior', 'lead']).nullable().optional(),
  salaryMin: z.number().int().min(0).max(100_000_000).nullable().optional(),
  salaryMax: z.number().int().min(0).max(100_000_000).nullable().optional(),
  salaryVisible: z.boolean().default(false),
  positionsCount: z.number().int().min(1).max(500).default(1),
  language: langSchema.default('fr'),
  skills: z.array(z.object({ skillId: z.number().int().positive(), isRequired: z.boolean().default(true) })).max(30).optional(),
  screeningQuestions: z.array(questionSchema).max(10).optional(),
  expiresAt: z.string().datetime().nullable().optional(),
})
export const jobUpdateSchema = jobBodySchema.partial()

function toRow(i: Partial<z.infer<typeof jobBodySchema>>) {
  const m: Record<string, string> = {
    title: 'title', description: 'description', requirements: 'requirements', benefits: 'benefits', categoryId: 'category_id',
    contractTypeId: 'contract_type_id', wilayaId: 'wilaya_id', workMode: 'work_mode', experienceLevel: 'experience_level',
    salaryMin: 'salary_min_dzd', salaryMax: 'salary_max_dzd', salaryVisible: 'salary_visible', positionsCount: 'positions_count',
    language: 'language', expiresAt: 'expires_at',
  }
  const out: Record<string, unknown> = {}
  for (const [k, col] of Object.entries(m)) if ((i as any)[k] !== undefined) out[col] = (i as any)[k]
  return out
}

function checkSalary(min?: number | null, max?: number | null) {
  if (min != null && max != null && min > max) throw new ValidationError('salaryMin cannot exceed salaryMax', [{ field: 'salaryMin', message: 'Must be ≤ salaryMax' }])
}

async function syncSkills(companyId: string, jobId: string, skills: { skillId: number; isRequired: boolean }[]) {
  const uniq = [...new Map(skills.map((s) => [s.skillId, s])).values()]
  if (uniq.length) check(await db.from('job_skills').upsert(uniq.map((s) => ({ company_id: companyId, job_id: jobId, skill_id: s.skillId, is_required: s.isRequired })), { onConflict: 'job_id,skill_id' }))
  const q = db.from('job_skills').delete().eq('job_id', jobId).eq('company_id', companyId)
  check(uniq.length ? await q.not('skill_id', 'in', `(${uniq.map((s) => s.skillId).join(',')})`) : await q)
}

async function syncQuestions(companyId: string, jobId: string, qs: z.infer<typeof questionSchema>[]) {
  const answered = countOf(await db.from('applications').select('id', { count: 'exact', head: true }).eq('job_id', jobId).eq('company_id', companyId))
  if (answered > 0) throw new ConflictError('Screening questions cannot be changed once applications exist', 'QUESTIONS_LOCKED')
  check(await db.from('job_screening_questions').delete().eq('job_id', jobId).eq('company_id', companyId))
  if (qs.length) check(await db.from('job_screening_questions').insert(qs.map((q, i) => ({
    company_id: companyId, job_id: jobId, question: q.question, question_type: q.type, options: q.type === 'single_choice' ? q.options : [], is_required: q.isRequired, position: i + 1,
  }))))
}

export async function loadOwnJob(companyId: string, jobId: string): Promise<Row> {
  const j = maybe(await db.from('jobs').select('*').eq('id', jobId).eq('company_id', companyId).is('deleted_at', null).maybeSingle())
  if (!j) throw new NotFoundError('Job not found', 'JOB_NOT_FOUND')
  return j
}

export const mapOwnJob = (j: Row, extra: Row = {}) => ({
  id: j.id, slug: j.slug, title: j.title, description: j.description, requirements: j.requirements, benefits: j.benefits,
  categoryId: j.category_id, contractTypeId: j.contract_type_id, wilayaId: j.wilaya_id, workMode: j.work_mode,
  experienceLevel: j.experience_level, salaryMin: j.salary_min_dzd, salaryMax: j.salary_max_dzd, salaryVisible: j.salary_visible,
  positionsCount: j.positions_count, language: j.language, status: j.status, moderationStatus: j.moderation_status,
  publishedAt: j.published_at, expiresAt: j.expires_at, closedAt: j.closed_at, createdAt: j.created_at, updatedAt: j.updated_at, ...extra,
})

export async function createJob(req: Request, companyId: string, userId: string, input: z.infer<typeof jobBodySchema>) {
  checkSalary(input.salaryMin, input.salaryMax)
  const job = one(await db.from('jobs').insert({ ...toRow(input), company_id: companyId, created_by: userId, slug: jobSlug(input.title), status: 'draft' }).select().single())
  try {
    if (input.skills?.length) await syncSkills(companyId, job.id, input.skills)
    if (input.screeningQuestions?.length) await syncQuestions(companyId, job.id, input.screeningQuestions)
  } catch (err) {
    await db.from('job_skills').delete().eq('job_id', job.id)
    await db.from('job_screening_questions').delete().eq('job_id', job.id)
    await db.from('jobs').delete().eq('id', job.id)
    throw err
  }
  await audit(req, { action: 'job.created', entityType: 'job', entityId: job.id, companyId })
  return getOwnJob(companyId, job.id)
}

export async function updateJob(req: Request, companyId: string, jobId: string, input: z.infer<typeof jobUpdateSchema>) {
  const job = await loadOwnJob(companyId, jobId)
  if (job.status === 'removed_by_admin') throw new ForbiddenError('This job was removed by a moderator', 'JOB_REMOVED')
  checkSalary(input.salaryMin ?? job.salary_min_dzd, input.salaryMax ?? job.salary_max_dzd)
  const row = toRow(input)
  if (Object.keys(row).length) check(await db.from('jobs').update({ ...row, updated_at: new Date().toISOString() }).eq('id', jobId).eq('company_id', companyId))
  if (input.skills) await syncSkills(companyId, jobId, input.skills)
  if (input.screeningQuestions) await syncQuestions(companyId, jobId, input.screeningQuestions)
  await audit(req, { action: 'job.updated', entityType: 'job', entityId: jobId, companyId, before: { title: job.title, status: job.status }, after: Object.keys(input) })
  return getOwnJob(companyId, jobId)
}

export async function getOwnJob(companyId: string, jobId: string) {
  const job = await loadOwnJob(companyId, jobId)
  const [skills, questions, apps] = await Promise.all([
    db.from('job_skills').select('skill_id, is_required').eq('job_id', jobId),
    db.from('job_screening_questions').select('id, question, question_type, options, is_required, position').eq('job_id', jobId).order('position'),
    db.from('applications').select('id', { count: 'exact', head: true }).eq('job_id', jobId).eq('company_id', companyId),
  ])
  return mapOwnJob(job, {
    skills: rows(skills).map((s) => ({ skillId: s.skill_id, isRequired: s.is_required })),
    screeningQuestions: rows(questions).map((x) => ({ id: x.id, question: x.question, type: x.question_type, options: x.options, isRequired: x.is_required, position: x.position })),
    applicationsCount: countOf(apps),
  })
}

export const ownJobsQuerySchema = paginationSchema.extend({
  status: z.enum(['draft', 'published', 'closed', 'expired', 'archived', 'removed_by_admin']).optional(),
  q: z.string().max(100).optional(),
})
export async function listOwnJobs(companyId: string, q: z.infer<typeof ownJobsQuerySchema>) {
  let query = db.from('jobs').select('*', { count: 'exact' }).eq('company_id', companyId).is('deleted_at', null).order('created_at', { ascending: false })
  if (q.status) query = query.eq('status', q.status)
  const s = q.q ? sanitizeSearch(q.q) : ''
  if (s) query = query.ilike('title', `*${s}*`)
  const { from, to } = rangeOf(q.page, q.limit)
  const { rows: list, total } = counted(await query.range(from, to))
  const counts = await Promise.all(list.map(async (j) => countOf(await db.from('applications').select('id', { count: 'exact', head: true }).eq('job_id', j.id).eq('company_id', companyId))))
  const wil = await byIds('wilayas', list.map((j) => j.wilaya_id), 'id, name_fr')
  return { total, items: list.map((j, i) => mapOwnJob(j, { applicationsCount: counts[i], wilaya: wil.get(j.wilaya_id)?.name_fr ?? null })) }
}

export async function publishJob(req: Request, companyId: string, jobId: string) {
  const job = await loadOwnJob(companyId, jobId)
  if (job.status === 'removed_by_admin' || job.moderation_status === 'removed') throw new ForbiddenError('This job was removed by a moderator', 'JOB_REMOVED')
  if (job.status === 'published') throw new ConflictError('Job is already published', 'ALREADY_PUBLISHED')
  if (!['draft', 'closed', 'expired'].includes(job.status)) throw new ConflictError(`A ${job.status} job cannot be published`, 'INVALID_STATE')

  const company = one(await db.from('companies').select('verification_status').eq('id', companyId).maybeSingle(), 'Company')
  if (env.REQUIRE_COMPANY_VERIFICATION_TO_PUBLISH && company.verification_status !== 'verified') {
    throw new ForbiddenError('Your company must be verified before publishing jobs', 'COMPANY_NOT_VERIFIED')
  }

  const problems: { field: string; message: string }[] = []
  if (!job.title || job.title.length < 3) problems.push({ field: 'title', message: 'Title is too short' })
  if (!job.description || job.description.length < 30) problems.push({ field: 'description', message: 'Description must be at least 30 characters' })
  if (!job.category_id) problems.push({ field: 'categoryId', message: 'Category is required' })
  if (!job.contract_type_id) problems.push({ field: 'contractTypeId', message: 'Contract type is required' })
  if (!job.wilaya_id && job.work_mode !== 'remote') problems.push({ field: 'wilayaId', message: 'Wilaya is required for on-site and hybrid jobs' })
  if (job.salary_visible && job.salary_min_dzd == null && job.salary_max_dzd == null) problems.push({ field: 'salaryMin', message: 'Provide a salary range or hide the salary' })
  if (problems.length) throw new ValidationError('The job is incomplete', problems, 'JOB_INCOMPLETE')

  const active = countOf(await db.from('jobs').select('id', { count: 'exact', head: true }).eq('company_id', companyId).eq('status', 'published').is('deleted_at', null))
  if (active >= env.MAX_ACTIVE_JOBS_PER_COMPANY) throw new ConflictError(`You can have at most ${env.MAX_ACTIVE_JOBS_PER_COMPANY} active jobs`, 'ACTIVE_JOBS_LIMIT')

  const now = new Date()
  let expires = job.expires_at && new Date(job.expires_at) > now ? new Date(job.expires_at) : null
  if (!expires) expires = new Date(now.getTime() + env.JOB_DEFAULT_VALIDITY_DAYS * 86400_000)
  const max = new Date(now.getTime() + env.JOB_MAX_VALIDITY_DAYS * 86400_000)
  if (expires > max) throw new ValidationError(`Expiry date cannot be more than ${env.JOB_MAX_VALIDITY_DAYS} days away`, [{ field: 'expiresAt', message: 'Too far in the future' }])

  check(await db.from('jobs').update({ status: 'published', published_at: now.toISOString(), expires_at: expires.toISOString(), closed_at: null, updated_at: now.toISOString() }).eq('id', jobId).eq('company_id', companyId))
  await audit(req, { action: 'job.published', entityType: 'job', entityId: jobId, companyId, after: { expiresAt: expires.toISOString() } })
  return getOwnJob(companyId, jobId)
}

export async function closeJob(req: Request, companyId: string, jobId: string) {
  const job = await loadOwnJob(companyId, jobId)
  if (job.status !== 'published') throw new ConflictError('Only published jobs can be closed', 'INVALID_STATE')
  check(await db.from('jobs').update({ status: 'closed', closed_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq('id', jobId).eq('company_id', companyId))
  await audit(req, { action: 'job.closed', entityType: 'job', entityId: jobId, companyId })
  return getOwnJob(companyId, jobId)
}

export async function deleteJob(req: Request, companyId: string, jobId: string) {
  const job = await loadOwnJob(companyId, jobId)
  const now = new Date().toISOString()
  check(await db.from('jobs').update({ deleted_at: now, status: job.status === 'removed_by_admin' ? job.status : 'archived', updated_at: now }).eq('id', jobId).eq('company_id', companyId))
  await audit(req, { action: 'job.deleted', entityType: 'job', entityId: jobId, companyId, before: { status: job.status } })
}
