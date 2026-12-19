import { z } from 'zod'
import { db } from '../../infrastructure/supabase'
import { check, maybe, one, rows } from '../../common/db'
import { NotFoundError, ValidationError } from '../../common/errors'
import { httpUrl, isoDate, langSchema, nameSchema, nullableText, phoneSchema } from '../../common/validation/schemas'
import { mapCategory, mapSkill, mapWilaya, type Lang } from '../../common/localize'

const known = new Set<string>()

/** Lazily creates profiles + candidate_profiles rows (e.g. for users created directly in Supabase). */
export async function ensureCandidateProfile(userId: string) {
  if (known.has(userId)) return
  check(await db.from('profiles').upsert({ id: userId }, { onConflict: 'id', ignoreDuplicates: true }))
  check(await db.from('candidate_profiles').upsert({ user_id: userId }, { onConflict: 'user_id', ignoreDuplicates: true }))
  known.add(userId)
}

export const profileUpdateSchema = z.object({
  firstName: nameSchema.optional(),
  lastName: nameSchema.optional(),
  phone: phoneSchema.nullable().optional(),
  preferredLanguage: langSchema.optional(),
  headline: nullableText(160),
  summary: nullableText(3000),
  wilayaId: z.number().int().positive().nullable().optional(),
  yearsExperience: z.number().int().min(0).max(70).nullable().optional(),
  desiredJobCategoryId: z.number().int().positive().nullable().optional(),
  expectedSalaryDzd: z.number().int().min(0).max(100_000_000).nullable().optional(),
  profileVisibility: z.enum(['private', 'public']).optional(),
  links: z.record(httpUrl).refine((o) => Object.keys(o).length <= 8, 'At most 8 links').optional(),
})

export async function getProfile(userId: string, email: string, lang: Lang) {
  const [p, cp, edu, exp, skills, langs] = await Promise.all([
    db.from('profiles').select('*').eq('id', userId).maybeSingle(),
    db.from('candidate_profiles').select('*').eq('user_id', userId).maybeSingle(),
    db.from('candidate_education').select('*').eq('candidate_id', userId).order('start_date', { ascending: false, nullsFirst: false }),
    db.from('candidate_experiences').select('*').eq('candidate_id', userId).order('start_date', { ascending: false, nullsFirst: false }),
    db.from('candidate_skills').select('level, skills(*)').eq('candidate_id', userId),
    db.from('candidate_languages').select('*').eq('candidate_id', userId),
  ])
  const prof = one(p, 'Profile')
  const cand = one(cp, 'Candidate profile')
  const [wil, cat] = await Promise.all([
    cand.wilaya_id ? db.from('wilayas').select('*').eq('id', cand.wilaya_id).maybeSingle() : null,
    cand.desired_job_category_id ? db.from('job_categories').select('*').eq('id', cand.desired_job_category_id).maybeSingle() : null,
  ])
  return {
    id: userId, email,
    firstName: prof.first_name, lastName: prof.last_name, phone: prof.phone, preferredLanguage: prof.preferred_language,
    headline: cand.headline, summary: cand.summary, yearsExperience: cand.years_experience,
    expectedSalaryDzd: cand.expected_salary_dzd, profileVisibility: cand.profile_visibility, links: cand.links,
    wilaya: wil ? mapWilaya(maybe(wil), lang) : null,
    desiredJobCategory: cat ? mapCategory(maybe(cat), lang) : null,
    education: rows(edu).map(mapEducation),
    experiences: rows(exp).map(mapExperience),
    skills: rows(skills).map((s) => ({ ...mapSkill(s.skills, lang), level: s.level })),
    languages: rows(langs).map((l) => ({ code: l.language_code, name: l.language_name, level: l.proficiency_level })),
  }
}

export async function updateProfile(userId: string, input: z.infer<typeof profileUpdateSchema>) {
  const profile: Record<string, unknown> = {}
  if (input.firstName !== undefined) profile.first_name = input.firstName
  if (input.lastName !== undefined) profile.last_name = input.lastName
  if (input.phone !== undefined) profile.phone = input.phone
  if (input.preferredLanguage !== undefined) profile.preferred_language = input.preferredLanguage

  const cand: Record<string, unknown> = {}
  const map: Record<string, string> = {
    headline: 'headline', summary: 'summary', wilayaId: 'wilaya_id', yearsExperience: 'years_experience',
    desiredJobCategoryId: 'desired_job_category_id', expectedSalaryDzd: 'expected_salary_dzd',
    profileVisibility: 'profile_visibility', links: 'links',
  }
  for (const [k, col] of Object.entries(map)) if ((input as any)[k] !== undefined) cand[col] = (input as any)[k]

  const now = new Date().toISOString()
  if (Object.keys(profile).length) check(await db.from('profiles').update({ ...profile, updated_at: now }).eq('id', userId))
  if (Object.keys(cand).length) check(await db.from('candidate_profiles').update({ ...cand, updated_at: now }).eq('user_id', userId))
}

/* ---------- education / experience ---------- */
const range = (v: { startDate?: string | null; endDate?: string | null }) => {
  if (v.startDate && v.endDate && v.endDate < v.startDate) throw new ValidationError('End date cannot be before start date', [{ field: 'endDate', message: 'Must be after startDate' }])
}
export const educationSchema = z.object({
  institution: z.string().trim().min(1).max(160),
  degree: nullableText(160), fieldOfStudy: nullableText(160),
  startDate: isoDate.nullable().optional(), endDate: isoDate.nullable().optional(), description: nullableText(2000),
})
export const experienceSchema = z.object({
  companyName: z.string().trim().min(1).max(160), jobTitle: z.string().trim().min(1).max(160),
  location: nullableText(160), startDate: isoDate.nullable().optional(), endDate: isoDate.nullable().optional(), description: nullableText(3000),
})
const mapEducation = (r: any) => ({ id: r.id, institution: r.institution, degree: r.degree, fieldOfStudy: r.field_of_study, startDate: r.start_date, endDate: r.end_date, description: r.description })
const mapExperience = (r: any) => ({ id: r.id, companyName: r.company_name, jobTitle: r.job_title, location: r.location, startDate: r.start_date, endDate: r.end_date, description: r.description })
const eduRow = (i: Partial<z.infer<typeof educationSchema>>) => ({
  ...(i.institution !== undefined && { institution: i.institution }), ...(i.degree !== undefined && { degree: i.degree }),
  ...(i.fieldOfStudy !== undefined && { field_of_study: i.fieldOfStudy }), ...(i.startDate !== undefined && { start_date: i.startDate }),
  ...(i.endDate !== undefined && { end_date: i.endDate }), ...(i.description !== undefined && { description: i.description }),
})
const expRow = (i: Partial<z.infer<typeof experienceSchema>>) => ({
  ...(i.companyName !== undefined && { company_name: i.companyName }), ...(i.jobTitle !== undefined && { job_title: i.jobTitle }),
  ...(i.location !== undefined && { location: i.location }), ...(i.startDate !== undefined && { start_date: i.startDate }),
  ...(i.endDate !== undefined && { end_date: i.endDate }), ...(i.description !== undefined && { description: i.description }),
})

export async function addEducation(userId: string, i: z.infer<typeof educationSchema>) {
  range(i)
  return mapEducation(one(await db.from('candidate_education').insert({ candidate_id: userId, ...eduRow(i) }).select().single()))
}
export async function updateEducation(userId: string, id: string, i: Partial<z.infer<typeof educationSchema>>) {
  range(i)
  const r = maybe(await db.from('candidate_education').update(eduRow(i)).eq('id', id).eq('candidate_id', userId).select().maybeSingle())
  if (!r) throw new NotFoundError('Education entry not found')
  return mapEducation(r)
}
export async function deleteEducation(userId: string, id: string) {
  const r = maybe(await db.from('candidate_education').delete().eq('id', id).eq('candidate_id', userId).select('id').maybeSingle())
  if (!r) throw new NotFoundError('Education entry not found')
}
export async function addExperience(userId: string, i: z.infer<typeof experienceSchema>) {
  range(i)
  return mapExperience(one(await db.from('candidate_experiences').insert({ candidate_id: userId, ...expRow(i) }).select().single()))
}
export async function updateExperience(userId: string, id: string, i: Partial<z.infer<typeof experienceSchema>>) {
  range(i)
  const r = maybe(await db.from('candidate_experiences').update(expRow(i)).eq('id', id).eq('candidate_id', userId).select().maybeSingle())
  if (!r) throw new NotFoundError('Experience entry not found')
  return mapExperience(r)
}
export async function deleteExperience(userId: string, id: string) {
  const r = maybe(await db.from('candidate_experiences').delete().eq('id', id).eq('candidate_id', userId).select('id').maybeSingle())
  if (!r) throw new NotFoundError('Experience entry not found')
}

/* ---------- skills / languages (upsert, then prune: never leaves the list empty on failure) ---------- */
export const skillsSchema = z.object({
  skills: z.array(z.object({ skillId: z.number().int().positive(), level: z.enum(['beginner', 'intermediate', 'advanced', 'expert']).nullable().optional() })).max(60),
})
export async function replaceSkills(userId: string, skills: z.infer<typeof skillsSchema>['skills']) {
  const uniq = [...new Map(skills.map((s) => [s.skillId, s])).values()]
  if (uniq.length) check(await db.from('candidate_skills').upsert(uniq.map((s) => ({ candidate_id: userId, skill_id: s.skillId, level: s.level ?? null })), { onConflict: 'candidate_id,skill_id' }))
  const q = db.from('candidate_skills').delete().eq('candidate_id', userId)
  check(uniq.length ? await q.not('skill_id', 'in', `(${uniq.map((s) => s.skillId).join(',')})`) : await q)
}

export const languagesSchema = z.object({
  languages: z.array(z.object({
    code: z.enum(['ar', 'fr', 'en', 'other']), name: nullableText(60),
    level: z.enum(['native', 'fluent', 'advanced', 'intermediate', 'basic']),
  })).max(8),
})
export async function replaceLanguages(userId: string, langs: z.infer<typeof languagesSchema>['languages']) {
  const uniq = [...new Map(langs.map((l) => [l.code, l])).values()]
  if (uniq.length) check(await db.from('candidate_languages').upsert(uniq.map((l) => ({ candidate_id: userId, language_code: l.code, language_name: l.name ?? null, proficiency_level: l.level })), { onConflict: 'candidate_id,language_code' }))
  const q = db.from('candidate_languages').delete().eq('candidate_id', userId)
  check(uniq.length ? await q.not('language_code', 'in', `(${uniq.map((l) => l.code).join(',')})`) : await q)
}
