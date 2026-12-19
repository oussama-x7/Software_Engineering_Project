import { z } from 'zod'
import { db } from '../../infrastructure/supabase'
import { byIds, check, counted, countOf, maybe, one, rows, type Row } from '../../common/db'
import { ConflictError, NotFoundError, ValidationError } from '../../common/errors'
import { mapStatus, mapWilaya, type Lang } from '../../common/localize'
import { paginationSchema, rangeOf } from '../../common/http'
import { cloneFile, removeFile } from '../files/files.service'
import { findOpenJob, mapJobSummary, publicJobFilters } from '../jobs/jobs.public.service'
import { companyLogos } from '../portals/branding'
import { notify, notifyCompanyMembers } from '../notifications/notifications.service'
import { assertTransition } from './state-machine'
import { audit } from '../audit/audit.service'
import type { Request } from 'express'

export const applySchema = z.object({
  resumeId: z.string().uuid(),
  coverLetter: z.string().trim().max(5000).optional(),
  answers: z.array(z.object({ questionId: z.string().uuid(), answer: z.union([z.string().max(2000), z.boolean()]) })).max(20).default([]),
})

const candidateName = async (userId: string) => {
  const p = maybe(await db.from('profiles').select('first_name, last_name').eq('id', userId).maybeSingle())
  return [p?.first_name, p?.last_name].filter(Boolean).join(' ') || 'A candidate'
}

export async function applyToJob(req: Request, userId: string, jobId: string, input: z.infer<typeof applySchema>) {
  const job = await findOpenJob(jobId)
  if (!job) throw new NotFoundError('This job is not open for applications', 'JOB_NOT_FOUND')
  if (maybe(await db.from('applications').select('id').eq('job_id', jobId).eq('candidate_id', userId).maybeSingle())) {
    throw new ConflictError('You have already applied to this job', 'ALREADY_APPLIED')
  }
  const resume = maybe(await db.from('resumes').select('id, label, file_asset_id').eq('id', input.resumeId).eq('candidate_id', userId).maybeSingle())
  if (!resume) throw new ValidationError('Invalid CV', [{ field: 'resumeId', message: 'CV not found' }], 'INVALID_RESUME')
  const source = one(await db.from('file_assets').select('*').eq('id', resume.file_asset_id).maybeSingle(), 'CV file')

  // Screening answers
  const questions = rows(await db.from('job_screening_questions').select('id, question, question_type, options, is_required').eq('job_id', jobId))
  const answers = new Map(input.answers.map((a) => [a.questionId, a.answer]))
  const problems: { field: string; message: string }[] = []
  for (const a of input.answers) if (!questions.some((q) => q.id === a.questionId)) problems.push({ field: 'answers', message: `Unknown question ${a.questionId}` })
  for (const q of questions) {
    const v = answers.get(q.id)
    const empty = v === undefined || (typeof v === 'string' && !v.trim())
    if (empty) { if (q.is_required) problems.push({ field: `answers.${q.id}`, message: 'This question is required' }); continue }
    if (q.question_type === 'boolean' && typeof v !== 'boolean') problems.push({ field: `answers.${q.id}`, message: 'Expected true or false' })
    if (q.question_type === 'text' && typeof v !== 'string') problems.push({ field: `answers.${q.id}`, message: 'Expected text' })
    if (q.question_type === 'single_choice' && !(typeof v === 'string' && (q.options as string[]).includes(v))) problems.push({ field: `answers.${q.id}`, message: 'Pick one of the listed options' })
  }
  if (problems.length) throw new ValidationError('Some answers are invalid', problems, 'INVALID_ANSWERS')

  // Immutable CV snapshot, so later edits/deletions of the CV never change what the company sees.
  const snapshot = await cloneFile(source, 'application_resume_snapshot', userId)
  let appId: string | null = null
  try {
    const app = one(await db.from('applications').insert({
      job_id: jobId, company_id: job.company_id, candidate_id: userId, resume_snapshot_file_id: snapshot.id,
      resume_label_snapshot: resume.label, cover_letter: input.coverLetter || null, status_code: 'applied',
    }).select().single())
    appId = app.id
    check(await db.from('application_status_history').insert({ application_id: app.id, company_id: job.company_id, from_status_code: null, to_status_code: 'applied', changed_by: userId }))
    const rowsToInsert = questions.filter((q) => answers.has(q.id) && answers.get(q.id) !== '').map((q) => ({ application_id: app.id, question_id: q.id, answer: answers.get(q.id) }))
    if (rowsToInsert.length) check(await db.from('application_answers').insert(rowsToInsert))

    const name = await candidateName(userId)
    void notifyCompanyMembers(job.company_id, ['owner', 'admin', 'recruiter'], 'application_received', { jobTitle: job.title, jobId, candidateName: name, applicationId: app.id }, { entityType: 'application', entityId: app.id })
    await audit(req, { action: 'application.submitted', entityType: 'application', entityId: app.id, companyId: job.company_id, actorUserId: userId })
    const c = job.companies
    void notify(userId, 'application_submitted', { jobTitle: job.title, companyName: c.trade_name || c.legal_name, applicationId: app.id }, { entityType: 'application', entityId: app.id })
    return { id: app.id, jobId, company: { name: c.trade_name || c.legal_name }, status: 'applied', submittedAt: app.submitted_at }
  } catch (err) {
    if (appId) {
      await db.from('application_answers').delete().eq('application_id', appId)
      await db.from('application_status_history').delete().eq('application_id', appId)
      await db.from('applications').delete().eq('id', appId)
    }
    await removeFile(snapshot.id)
    throw err
  }
}

export const myApplicationsQuery = paginationSchema.extend({ status: z.string().max(40).optional() })

async function enrich(apps: Row[], lang: Lang) {
  const [jobs, statuses] = await Promise.all([
    byIds('jobs', apps.map((a) => a.job_id), 'id, title, slug, wilaya_id'),
    byIds('application_statuses', apps.map((a) => a.status_code), '*', 'code'),
  ])
  const companies = await byIds('companies', apps.map((a) => a.company_id), 'id, slug, legal_name, trade_name')
  const wilayas = await byIds('wilayas', [...jobs.values()].map((j) => j.wilaya_id), '*')
  const logos = await companyLogos(apps.map((a) => a.company_id))
  return apps.map((a) => {
    const j = jobs.get(a.job_id), c = companies.get(a.company_id)
    return {
      id: a.id,
      job: j ? { id: j.id, title: j.title, slug: j.slug } : null,
      company: c ? { id: c.id, name: c.trade_name || c.legal_name, slug: c.slug, logoUrl: logos.get(c.id) ?? null } : null,
      wilaya: mapWilaya(wilayas.get(j?.wilaya_id), lang),
      status: mapStatus(statuses.get(a.status_code), lang),
      submittedAt: a.submitted_at, statusUpdatedAt: a.status_updated_at, withdrawnAt: a.withdrawn_at,
    }
  })
}

export async function listMyApplications(userId: string, q: z.infer<typeof myApplicationsQuery>, lang: Lang) {
  let query = db.from('applications').select('*', { count: 'exact' }).eq('candidate_id', userId).order('status_updated_at', { ascending: false })
  if (q.status) query = query.eq('status_code', q.status)
  const { from, to } = rangeOf(q.page, q.limit)
  const { rows: list, total } = counted(await query.range(from, to))
  return { total, items: await enrich(list, lang) }
}

export async function getMyApplication(userId: string, id: string, lang: Lang) {
  const app = maybe(await db.from('applications').select('*').eq('id', id).eq('candidate_id', userId).maybeSingle())
  if (!app) throw new NotFoundError('Application not found', 'APPLICATION_NOT_FOUND')
  const [[item], history, interviews] = await Promise.all([
    enrich([app], lang),
    db.from('application_status_history').select('from_status_code, to_status_code, reason, candidate_visible, created_at').eq('application_id', id).order('created_at'),
    db.from('interviews').select('id, scheduled_at, duration_min, mode, location_or_link, status').eq('application_id', id).order('scheduled_at'),
  ])
  const statuses = await byIds('application_statuses', rows(history).flatMap((h) => [h.from_status_code, h.to_status_code]), '*', 'code')
  return {
    ...item, coverLetter: app.cover_letter, resumeLabel: app.resume_label_snapshot,
    timeline: rows(history).map((h) => ({
      from: mapStatus(statuses.get(h.from_status_code), lang), to: mapStatus(statuses.get(h.to_status_code), lang),
      note: h.candidate_visible ? h.reason : null, at: h.created_at,
    })),
    interviews: rows(interviews).map(mapInterview),
  }
}

export async function withdrawApplication(req: Request, userId: string, id: string) {
  const app = maybe(await db.from('applications').select('*').eq('id', id).eq('candidate_id', userId).maybeSingle())
  if (!app) throw new NotFoundError('Application not found', 'APPLICATION_NOT_FOUND')
  await assertTransition(app.status_code, 'withdrawn', 'candidate')
  const now = new Date().toISOString()
  const updated = maybe(await db.from('applications').update({ status_code: 'withdrawn', status_updated_at: now, withdrawn_at: now, updated_at: now })
    .eq('id', id).eq('candidate_id', userId).eq('status_code', app.status_code).select('id').maybeSingle())
  if (!updated) throw new ConflictError('The application changed in the meantime, please refresh', 'CONCURRENT_UPDATE')
  check(await db.from('application_status_history').insert({ application_id: id, company_id: app.company_id, from_status_code: app.status_code, to_status_code: 'withdrawn', changed_by: userId, candidate_visible: true }))
  const job = maybe(await db.from('jobs').select('title').eq('id', app.job_id).maybeSingle())
  void notifyCompanyMembers(app.company_id, ['owner', 'admin', 'recruiter'], 'application_withdrawn', { jobTitle: job?.title ?? '', candidateName: await candidateName(userId), applicationId: id }, { entityType: 'application', entityId: id })
  await audit(req, { action: 'application.withdrawn', entityType: 'application', entityId: id, companyId: app.company_id, actorUserId: userId, before: { status: app.status_code } })
  return { id, previousStatus: app.status_code, status: 'withdrawn', updatedAt: now }
}

/* ---------- saved jobs ---------- */
export async function listSavedJobs(userId: string, lang: Lang) {
  const saved = rows(await db.from('saved_jobs').select('job_id, created_at').eq('candidate_id', userId).order('created_at', { ascending: false }).limit(200))
  if (!saved.length) return []
  const open = rows(await publicJobFilters(db.from('jobs').select(
    `id, slug, title, company_id, work_mode, experience_level, salary_min_dzd, salary_max_dzd, salary_visible, positions_count, published_at, expires_at,
     companies!inner(id, slug, legal_name, trade_name, verification_status, deleted_at), wilayas(id, code, name_ar, name_fr, name_en),
     contract_types(id, code, name_ar, name_fr, name_en), job_categories(id, slug, parent_id, name_ar, name_fr, name_en)`,
  )).in('id', saved.map((s) => s.job_id)))
  const logos = await companyLogos(open.map((j) => j.company_id))
  const map = new Map(open.map((j) => [j.id, mapJobSummary(j, lang, logos)]))
  return saved.map((s) => ({ jobId: s.job_id, savedAt: s.created_at, available: map.has(s.job_id), job: map.get(s.job_id) ?? null }))
}
export async function saveJob(userId: string, jobId: string) {
  if (!(await findOpenJob(jobId))) throw new NotFoundError('Job not found', 'JOB_NOT_FOUND')
  check(await db.from('saved_jobs').upsert({ candidate_id: userId, job_id: jobId }, { onConflict: 'candidate_id,job_id', ignoreDuplicates: true }))
}
export async function unsaveJob(userId: string, jobId: string) {
  check(await db.from('saved_jobs').delete().eq('candidate_id', userId).eq('job_id', jobId))
}

/* ---------- interviews ---------- */
export const mapInterview = (i: Row) => ({
  id: i.id, applicationId: i.application_id, scheduledAt: i.scheduled_at, durationMin: i.duration_min, mode: i.mode, locationOrLink: i.location_or_link, status: i.status,
})

export async function listMyInterviews(userId: string, upcomingOnly = true) {
  const apps = rows(await db.from('applications').select('id, job_id, company_id').eq('candidate_id', userId).limit(500))
  if (!apps.length) return []
  let q = db.from('interviews').select('*').in('application_id', apps.map((a) => a.id)).order('scheduled_at')
  if (upcomingOnly) q = q.gte('scheduled_at', new Date().toISOString()).in('status', ['proposed', 'confirmed'])
  const list = rows(await q.limit(50))
  const jobs = await byIds('jobs', apps.map((a) => a.job_id), 'id, title')
  const companies = await byIds('companies', apps.map((a) => a.company_id), 'id, legal_name, trade_name')
  const appById = new Map(apps.map((a) => [a.id, a]))
  return list.map((i) => {
    const a = appById.get(i.application_id)!
    const c = companies.get(a.company_id)
    return { ...mapInterview(i), job: { id: a.job_id, title: jobs.get(a.job_id)?.title ?? null }, company: { name: c ? c.trade_name || c.legal_name : null } }
  })
}

export async function respondToInterview(userId: string, interviewId: string, response: 'confirmed' | 'declined') {
  const i = maybe(await db.from('interviews').select('*').eq('id', interviewId).maybeSingle())
  const app = i ? maybe(await db.from('applications').select('id, job_id, candidate_id').eq('id', i.application_id).eq('candidate_id', userId).maybeSingle()) : null
  if (!i || !app) throw new NotFoundError('Interview not found')
  if (!['proposed', 'confirmed'].includes(i.status) || new Date(i.scheduled_at) < new Date()) throw new ConflictError('This interview can no longer be changed', 'INVALID_STATE')
  check(await db.from('interviews').update({ status: response, updated_at: new Date().toISOString() }).eq('id', interviewId))
  const job = maybe(await db.from('jobs').select('title').eq('id', app.job_id).maybeSingle())
  void notify(i.created_by, 'interview_response', { candidateName: await candidateName(userId), jobTitle: job?.title ?? '', response, applicationId: app.id }, { entityType: 'interview', entityId: interviewId })
  return { id: interviewId, status: response }
}

/* ---------- dashboard ---------- */
export async function candidateDashboard(userId: string, lang: Lang) {
  const base = () => db.from('applications').select('id', { count: 'exact', head: true }).eq('candidate_id', userId)
  const [total, inProgress, saved, interviews, recent] = await Promise.all([
    base(), base().in('status_code', ['applied', 'under_review', 'shortlisted', 'interview']),
    db.from('saved_jobs').select('job_id', { count: 'exact', head: true }).eq('candidate_id', userId),
    listMyInterviews(userId, true),
    listMyApplications(userId, { page: 1, limit: 5 }, lang),
  ])
  const monthAgo = new Date(Date.now() - 30 * 86400_000).toISOString()
  const lastMonth = countOf(await base().gte('submitted_at', monthAgo))
  return {
    stats: { applications: countOf(total), inProgress: countOf(inProgress), savedJobs: countOf(saved), applicationsLast30Days: lastMonth },
    nextInterview: interviews[0] ?? null,
    recentApplications: recent.items,
  }
}
