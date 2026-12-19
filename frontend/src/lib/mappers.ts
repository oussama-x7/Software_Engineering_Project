import type { ApiApplication, ApiJobSummary } from './api-types'
import { initials, relativeFr, salaryText, WORK_MODE } from './format'
import type { CandidateApplication, Job, Language } from '../types'

/** Adapts an API job to the shape the existing JobCard / ApplicationRow components already render. */
export function toCardJob(j: ApiJobSummary, lang: Language): Job {
  return {
    id: j.id,
    logoUrl: j.company.logoUrl,
    title: j.title,
    company: j.company.name,
    place: j.wilaya?.name ?? WORK_MODE.remote[lang],
    type: j.contractType?.name ?? '',
    salary: salaryText(j.salary, lang),
    age: relativeFr(j.publishedAt),
    mark: initials(j.company.name),
  }
}

export function toApplicationRow(a: ApiApplication): CandidateApplication {
  const name = a.company?.name ?? ''
  return {
    id: a.job?.id,
    logoUrl: a.company?.logoUrl,
    title: a.job?.title ?? '',
    company: name,
    place: a.wilaya?.name ?? '',
    type: '',
    salary: '',
    age: '',
    mark: initials(name),
    statusCode: a.status?.code,
    status: a.status?.name ?? '',
    updated: relativeFr(a.statusUpdatedAt, 'Mise à jour'),
  }
}
