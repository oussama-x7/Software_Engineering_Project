import { z } from 'zod'
import type { Request } from 'express'
import { db } from '../../infrastructure/supabase'
import { byIds, check, counted, maybe, one, rows, type Row } from '../../common/db'
import { ConflictError, NotFoundError, ValidationError } from '../../common/errors'
import { mapSkill, mapStatus, mapWilaya, type Lang } from '../../common/localize'
import { paginationSchema, rangeOf } from '../../common/http'
import { terms } from '../../common/utils/search'
import { downloadUrl } from '../files/files.service'
import { notify } from '../notifications/notifications.service'
import { audit } from '../audit/audit.service'
import { assertTransition, isKnownStatus } from './state-machine'
import { mapInterview } from './candidate.activity.service'

const fullName = (p?: Row) => [p?.first_name, p?.last_name].filter(Boolean).join(' ') || null

async function loadApp(companyId: string, id: string): Promise<Row> {
  const a = maybe(await db.from('applications').select('*').eq('id', id).eq('company_id', companyId).maybeSingle())
  if (!a) throw new NotFoundError('Application not found', 'APPLICATION_NOT_FOUND') // 404 also hides other tenants' ids
  return a
}

export const appListQuery = paginationSchema.extend({
  jobId: z.string().uuid().optional(),
  status: z.string().max(40).optional(),
  q: z.string().max(100).optional(),
  sort: z.enum(['newest', 'oldest', 'rating']).default('newest'),
})

async function summaries(apps: Row[], lang: Lang) {
  const [profiles, cands, jobs, statuses] = await Promise.all([
    byIds('profiles', apps.map((a) => a.candidate_id), 'id, first_name, last_name'),
    byIds('candidate_profiles', apps.map((a) => a.candidate_id), 'user_id, headline, wilaya_id, years_experience', 'user_id'),
    byIds('jobs', apps.map((a) => a.job_id), 'id, title'),
    byIds('application_statuses', apps.map((a) => a.status_code), '*', 'code'),
  ])
  return apps.map((a) => ({
    id: a.id,
    candidate: { id: a.candidate_id, name: fullName(profiles.get(a.candidate_id)), headline: cands.get(a.candidate_id)?.headline ?? null, yearsExperience: cands.get(a.candidate_id)?.years_experience ?? null },
    job: { id: a.job_id, title: jobs.get(a.job_id)?.title ?? null },
    status: mapStatus(statuses.get(a.status_code), lang),
    submittedAt: a.submitted_at, statusUpdatedAt: a.status_updated_at, rating: a.rating,
  }))
}

export async function listApplications(companyId: string, q: z.infer<typeof appListQuery>, lang: Lang) {
  let query = db.from('applications').select('*', { count: 'exact' }).eq('company_id', companyId)
  if (q.jobId) query = query.eq('job_id', q.jobId)
  if (q.status) query = query.eq('status_code', q.status)
  if (q.q) {
    const t = terms(q.q)
    if (t.length) {
      let pq = db.from('profiles').select('id')
      for (const w of t) pq = pq.or(`first_name.ilike.*${w}*,last_name.ilike.*${w}*`)
      const ids = rows(await pq.limit(200)).map((p) => p.id)
      if (!ids.length) return { total: 0, items: [] }
      query = query.in('candidate_id', ids)
    }
  }
  query = q.sort === 'oldest' ? query.order('submitted_at') : q.sort === 'rating' ? query.order('rating', { ascending: false, nullsFirst: false }).order('submitted_at', { ascending: false }) : query.order('submitted_at', { ascending: false })
  const { from, to } = rangeOf(q.page, q.limit)
  const { rows: list, total } = counted(await query.range(from, to))
  return { total, items: await summaries(list, lang) }
}

/** Kanban view: every active status as a column, applications grouped inside. */
export async function pipeline(companyId: string, jobId: string | undefined, lang: Lang) {
  let query = db.from('applications').select('*').eq('company_id', companyId).order('submitted_at', { ascending: false }).limit(500)
  if (jobId) query = query.eq('job_id', jobId)
  const [apps, statuses] = await Promise.all([query, db.from('application_statuses').select('*').eq('is_active', true).order('sort_order')])
  const items = await summaries(rows(apps), lang)
  return rows(statuses).filter((s) => s.code !== 'withdrawn').map((s) => ({
    status: mapStatus(s, lang),
    applications: items.filter((i) => i.status?.code === s.code),
  }))
}

export async function getApplication(companyId: string, id: string, lang: Lang) {
  const a = await loadApp(companyId, id)
  const [prof, cand, edu, exp, skills, langs, job, answers, notes, history, interviews, statuses, authUser] = await Promise.all([
    db.from('profiles').select('first_name, last_name, phone').eq('id', a.candidate_id).maybeSingle(),
    db.from('candidate_profiles').select('*').eq('user_id', a.candidate_id).maybeSingle(),
    db.from('candidate_education').select('*').eq('candidate_id', a.candidate_id).order('start_date', { ascending: false, nullsFirst: false }),
    db.from('candidate_experiences').select('*').eq('candidate_id', a.candidate_id).order('start_date', { ascending: false, nullsFirst: false }),
    db.from('candidate_skills').select('level, skills(*)').eq('candidate_id', a.candidate_id),
    db.from('candidate_languages').select('*').eq('candidate_id', a.candidate_id),
    db.from('jobs').select('id, title, slug').eq('id', a.job_id).maybeSingle(),
    db.from('application_answers').select('answer, job_screening_questions(question, question_type)').eq('application_id', id),
    db.from('application_notes').select('id, body, author_id, created_at').eq('application_id', id).eq('company_id', companyId).order('created_at', { ascending: false }),
    db.from('application_status_history').select('from_status_code, to_status_code, changed_by, reason, candidate_visible, created_at').eq('application_id', id).eq('company_id', companyId).order('created_at'),
    db.from('interviews').select('*').eq('application_id', id).eq('company_id', companyId).order('scheduled_at'),
    db.from('application_statuses').select('*'),
    db.auth.admin.getUserById(a.candidate_id),
  ])
  const p = maybe(prof), c = maybe(cand)
  const wil = c?.wilaya_id ? maybe(await db.from('wilayas').select('*').eq('id', c.wilaya_id).maybeSingle()) : null
  const st = new Map(rows(statuses).map((s) => [s.code, s]))
  const noteAuthors = await byIds('profiles', rows(notes).map((n) => n.author_id), 'id, first_name, last_name')
  const changers = await byIds('profiles', rows(history).map((h) => h.changed_by), 'id, first_name, last_name')
  return {
    id: a.id, status: mapStatus(st.get(a.status_code), lang), submittedAt: a.submitted_at, statusUpdatedAt: a.status_updated_at,
    rating: a.rating, coverLetter: a.cover_letter, resumeLabel: a.resume_label_snapshot, job: maybe(job),
    candidate: {
      id: a.candidate_id, name: fullName(p ?? undefined), email: authUser.data.user?.email ?? null, phone: p?.phone ?? null,
      headline: c?.headline ?? null, summary: c?.summary ?? null, yearsExperience: c?.years_experience ?? null, links: c?.links ?? {},
      wilaya: mapWilaya(wil, lang),
      education: rows(edu).map((e) => ({ id: e.id, institution: e.institution, degree: e.degree, fieldOfStudy: e.field_of_study, startDate: e.start_date, endDate: e.end_date })),
      experiences: rows(exp).map((e) => ({ id: e.id, companyName: e.company_name, jobTitle: e.job_title, location: e.location, startDate: e.start_date, endDate: e.end_date, description: e.description })),
      skills: rows(skills).map((s) => ({ ...mapSkill(s.skills, lang), level: s.level })),
      languages: rows(langs).map((l) => ({ code: l.language_code, name: l.language_name, level: l.proficiency_level })),
    },
    answers: rows(answers).map((x) => ({ question: x.job_screening_questions?.question, type: x.job_screening_questions?.question_type, answer: x.answer })),
    notes: rows(notes).map((n) => ({ id: n.id, body: n.body, author: fullName(noteAuthors.get(n.author_id)), createdAt: n.created_at })),
    history: rows(history).map((h) => ({ from: mapStatus(st.get(h.from_status_code), lang), to: mapStatus(st.get(h.to_status_code), lang), by: fullName(changers.get(h.changed_by)), reason: h.reason, candidateVisible: h.candidate_visible, at: h.created_at })),
    interviews: rows(interviews).map(mapInterview),
  }
}

export const statusChangeSchema = z.object({
  status: z.string().min(1).max(40),
  note: z.string().trim().max(2000).optional(),
  visibleToCandidate: z.boolean().default(false),
})

export async function changeStatus(req: Request, companyId: string, userId: string, id: string, input: z.infer<typeof statusChangeSchema>) {
  if (!(await isKnownStatus(input.status))) throw new ValidationError('Unknown status', [{ field: 'status', message: `"${input.status}" is not a valid status` }], 'UNKNOWN_STATUS')
  const a = await loadApp(companyId, id)
  await assertTransition(a.status_code, input.status, 'company')
  const now = new Date().toISOString()
  // Compare-and-set: two recruiters racing cannot both apply a transition from the same state.
  const updated = maybe(await db.from('applications').update({ status_code: input.status, status_updated_at: now, updated_at: now })
    .eq('id', id).eq('company_id', companyId).eq('status_code', a.status_code).select('id').maybeSingle())
  if (!updated) throw new ConflictError('The application was modified by someone else, please refresh', 'CONCURRENT_UPDATE')
  const h = await db.from('application_status_history').insert({
    application_id: id, company_id: companyId, from_status_code: a.status_code, to_status_code: input.status, changed_by: userId,
    reason: input.note ?? null, candidate_visible: input.visibleToCandidate && !!input.note,
  })
  if (h.error) { // keep state and history consistent
    await db.from('applications').update({ status_code: a.status_code, status_updated_at: a.status_updated_at }).eq('id', id).eq('company_id', companyId)
    check(h)
  }
  const [job, company, status] = await Promise.all([
    db.from('jobs').select('title').eq('id', a.job_id).maybeSingle(),
    db.from('companies').select('legal_name, trade_name').eq('id', companyId).maybeSingle(),
    db.from('application_statuses').select('*').eq('code', input.status).maybeSingle(),
  ])
  const s = maybe(status), co = maybe(company)
  void notify(a.candidate_id, 'application_status_changed', {
    jobTitle: maybe(job)?.title ?? '', companyName: co?.trade_name || co?.legal_name || '', applicationId: id, statusCode: input.status,
    statusNameFr: s?.name_fr, statusNameEn: s?.name_en, statusNameAr: s?.name_ar,
    note: input.visibleToCandidate ? input.note ?? null : null,
  }, { entityType: 'application', entityId: id })
  await audit(req, { action: 'application.status_changed', entityType: 'application', entityId: id, companyId, before: { status: a.status_code }, after: { status: input.status } })
  return { id, previousStatus: a.status_code, status: input.status, updatedAt: now }
}

export const noteSchema = z.object({ body: z.string().trim().min(1).max(5000) })
export async function addNote(companyId: string, userId: string, id: string, body: string) {
  await loadApp(companyId, id)
  const n = one(await db.from('application_notes').insert({ application_id: id, company_id: companyId, author_id: userId, body }).select().single())
  return { id: n.id, body: n.body, createdAt: n.created_at }
}

export const ratingSchema = z.object({ rating: z.number().int().min(1).max(5).nullable() })
export async function setRating(companyId: string, id: string, rating: number | null) {
  await loadApp(companyId, id)
  check(await db.from('applications').update({ rating, updated_at: new Date().toISOString() }).eq('id', id).eq('company_id', companyId))
  return { id, rating }
}

export const interviewSchema = z.object({
  scheduledAt: z.string().datetime(),
  durationMin: z.number().int().min(10).max(480).optional(),
  mode: z.enum(['onsite', 'phone', 'video']),
  locationOrLink: z.string().trim().max(500).optional(),
})
export async function scheduleInterview(req: Request, companyId: string, userId: string, id: string, input: z.infer<typeof interviewSchema>) {
  const a = await loadApp(companyId, id)
  if (['accepted', 'rejected', 'withdrawn'].includes(a.status_code)) throw new ConflictError('Cannot schedule an interview for a closed application', 'INVALID_STATE')
  if (new Date(input.scheduledAt) <= new Date()) throw new ValidationError('The interview must be in the future', [{ field: 'scheduledAt', message: 'Must be in the future' }])
  const i = one(await db.from('interviews').insert({
    application_id: id, company_id: companyId, scheduled_at: input.scheduledAt, duration_min: input.durationMin ?? null,
    mode: input.mode, location_or_link: input.locationOrLink ?? null, status: 'proposed', created_by: userId,
  }).select().single())
  const [job, company] = await Promise.all([
    db.from('jobs').select('title').eq('id', a.job_id).maybeSingle(),
    db.from('companies').select('legal_name, trade_name').eq('id', companyId).maybeSingle(),
  ])
  const co = maybe(company)
  void notify(a.candidate_id, 'interview_scheduled', { jobTitle: maybe(job)?.title ?? '', companyName: co?.trade_name || co?.legal_name || '', scheduledAt: input.scheduledAt, mode: input.mode, applicationId: id }, { entityType: 'interview', entityId: i.id })
  await audit(req, { action: 'interview.scheduled', entityType: 'interview', entityId: i.id, companyId, after: { applicationId: id, scheduledAt: input.scheduledAt } })
  return mapInterview(i)
}

export const interviewPatchSchema = z.object({
  scheduledAt: z.string().datetime().optional(),
  durationMin: z.number().int().min(10).max(480).optional(),
  locationOrLink: z.string().trim().max(500).optional(),
  status: z.enum(['cancelled', 'completed']).optional(),
})
export async function updateInterview(companyId: string, id: string, interviewId: string, p: z.infer<typeof interviewPatchSchema>) {
  const a = await loadApp(companyId, id)
  const i = maybe(await db.from('interviews').select('*').eq('id', interviewId).eq('application_id', id).eq('company_id', companyId).maybeSingle())
  if (!i) throw new NotFoundError('Interview not found')
  if (['cancelled', 'completed'].includes(i.status)) throw new ConflictError('This interview is closed', 'INVALID_STATE')
  const patch: Row = { updated_at: new Date().toISOString() }
  if (p.scheduledAt) { patch.scheduled_at = p.scheduledAt; patch.status = 'proposed' } // a new time needs the candidate's confirmation again
  if (p.durationMin) patch.duration_min = p.durationMin
  if (p.locationOrLink !== undefined) patch.location_or_link = p.locationOrLink
  if (p.status) patch.status = p.status
  const updated = one(await db.from('interviews').update(patch).eq('id', interviewId).eq('company_id', companyId).select().single())
  if (p.status === 'cancelled' || p.scheduledAt) {
    const [job, company] = await Promise.all([
      db.from('jobs').select('title').eq('id', a.job_id).maybeSingle(),
      db.from('companies').select('legal_name, trade_name').eq('id', companyId).maybeSingle(),
    ])
    const co = maybe(company)
    void notify(a.candidate_id, p.status === 'cancelled' ? 'interview_cancelled' : 'interview_updated',
      { jobTitle: maybe(job)?.title ?? '', companyName: co?.trade_name || co?.legal_name || '', scheduledAt: updated.scheduled_at, applicationId: id },
      { entityType: 'interview', entityId: interviewId })
  }
  return mapInterview(updated)
}

export async function resumeLink(req: Request, companyId: string, id: string) {
  const a = await loadApp(companyId, id)
  const link = await downloadUrl(a.resume_snapshot_file_id)
  await audit(req, { action: 'application.resume_viewed', entityType: 'application', entityId: id, companyId })
  return { ...link, expiresInSeconds: Number(process.env.SIGNED_URL_TTL_SECONDS ?? 300) }
}
