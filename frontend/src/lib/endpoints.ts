import { api, apiPage } from './api'
import type {
  AdminCompanyDetail, AdminCompanyRow, AdminOverview, ApiInterview, ApiJobDetail, ApiJobSummary, ApiOwnJob, ApiResume, ApiStatus, ApplicationDetail,
  CandidateDashboard, CompanyDashboard, FeaturedCompany, PipelineColumn, PlatformStats, PortalConfig, PublicPortal, Ref, SessionPayload, SessionUser,
} from './api-types'
import type { Language } from '../types'

export interface JobSearch {
  q?: string; wilayaId?: number | string; categoryId?: number | string; contractTypeId?: number | string
  workMode?: string; experienceLevel?: string; salaryMin?: number | string; companySlug?: string; page?: number; limit?: number; lang?: Language
}

export const reference = {
  wilayas: (lang: Language) => api<Ref[]>('/reference/wilayas', { query: { lang } }),
  categories: (lang: Language) => api<Ref[]>('/reference/categories', { query: { lang } }),
  contractTypes: (lang: Language) => api<Ref[]>('/reference/contract-types', { query: { lang } }),
  industries: (lang: Language) => api<Ref[]>('/reference/industries', { query: { lang } }),
  applicationStatuses: (lang: Language) => api<ApiStatus[]>('/reference/application-statuses', { query: { lang } }),
}

export const publicApi = {
  stats: () => api<PlatformStats>('/public/stats'),
  featured: (lang: Language, limit = 3) => api<FeaturedCompany[]>('/public/featured-companies', { query: { lang, limit } }),
  portal: (slug: string, lang: Language) => api<PublicPortal>(`/public/portals/${slug}`, { query: { lang } }),
  portalJobs: (slug: string, lang: Language, limit = 6) => apiPage<ApiJobSummary>(`/public/portals/${slug}/jobs`, { query: { lang, limit } }),
}

export const jobsApi = {
  search: (q: JobSearch) => apiPage<ApiJobSummary>('/jobs', { query: { ...q } }),
  get: (id: string, lang: Language) => api<ApiJobDetail>(`/jobs/${id}`, { query: { lang } }),
  apply: (id: string, body: { resumeId: string; coverLetter?: string; answers: { questionId: string; answer: string | boolean }[] }) =>
    api<{ id: string }>(`/jobs/${id}/apply`, { method: 'POST', body }),
}

export const authApi = {
  login: (email: string, password: string) => api<SessionPayload>('/auth/login', { method: 'POST', body: { email, password } }),
  forgotPassword: (email: string) => api<{ message: string }>('/auth/forgot-password', { method: 'POST', body: { email }, auth: false }),
  resetPassword: (tokenHash: string, password: string) => api('/auth/reset-password', { method: 'POST', body: { tokenHash, password }, auth: false }),
  logout: () => api('/auth/logout', { method: 'POST' }),
  me: () => api<SessionUser>('/auth/me'),
  register: (b: { email: string; password: string; firstName: string; lastName: string; phone?: string; preferredLanguage?: string }) =>
    api<{ id: string; status: 'active' | 'pending' }>('/auth/register', { method: 'POST', body: b }),
  registerCompany: (b: {
    owner: { email: string; password: string; firstName: string; lastName: string; phone?: string; preferredLanguage?: string }
    company: { legalName: string; industryId?: number; sizeRange?: string; wilayaId: number; websiteUrl?: string }
  }) => api<{ companyId: string; slug: string; status: 'active' | 'pending' }>('/auth/register-company', { method: 'POST', body: b }),
}

export const candidateApi = {
  dashboard: (lang: Language) => api<CandidateDashboard>('/candidate/dashboard', { query: { lang } }),
  updateProfile: (b: Record<string, unknown>) => api('/candidate/profile', { method: 'PUT', body: b }),
  resumes: () => api<ApiResume[]>('/candidate/resumes'),
  uploadResume: (file: File, label?: string) => {
    const form = new FormData()
    form.append('file', file)
    if (label) form.append('label', label)
    return api<ApiResume>('/candidate/resumes', { method: 'POST', form })
  },
  saveJob: (jobId: string) => api('/candidate/saved-jobs', { method: 'POST', body: { jobId } }),
  respondInterview: (id: string, status: 'confirmed' | 'declined') => api<ApiInterview>(`/candidate/interviews/${id}`, { method: 'PATCH', body: { status } }),
}

export const companyApi = {
  uploadDocument: (documentType: string, file: File) => {
    const form = new FormData()
    form.append('documentType', documentType)
    form.append('file', file)
    return api('/company/verification-documents', { method: 'POST', form })
  },
  submitVerification: () => api('/company/verification/submit', { method: 'POST' }),
  dashboard: (days = 30) => api<CompanyDashboard>('/company/dashboard', { query: { days } }),
  jobs: (query: { status?: string; page?: number; limit?: number } = {}) => apiPage<ApiOwnJob>('/company/jobs', { query }),
  createJob: (body: Record<string, unknown>) => api<ApiOwnJob>('/jobs', { method: 'POST', body }),
  publishJob: (id: string) => api<ApiOwnJob>(`/jobs/${id}/publish`, { method: 'POST' }),
  closeJob: (id: string) => api<ApiOwnJob>(`/jobs/${id}/close`, { method: 'POST' }),
  portal: () => api<PortalConfig>('/company/portal'),
  setPortalPublished: (publish: boolean) => api<PortalConfig>(`/company/portal/${publish ? 'publish' : 'unpublish'}`, { method: 'POST' }),
}

export const applicationsApi = {
  pipeline: (jobId: string | undefined, lang: Language) => api<PipelineColumn[]>('/applications/pipeline', { query: { jobId, lang } }),
  get: (id: string, lang: Language) => api<ApplicationDetail>(`/applications/${id}`, { query: { lang } }),
  setStatus: (id: string, body: { status: string; note?: string; visibleToCandidate?: boolean }) =>
    api(`/applications/${id}/status`, { method: 'PATCH', body }),
  addNote: (id: string, body: string) => api(`/applications/${id}/notes`, { method: 'POST', body: { body } }),
  setRating: (id: string, rating: number | null) => api(`/applications/${id}/rating`, { method: 'PATCH', body: { rating } }),
  scheduleInterview: (id: string, body: { scheduledAt: string; mode: 'onsite' | 'phone' | 'video'; durationMin?: number; locationOrLink?: string }) =>
    api<ApiInterview>(`/applications/${id}/interviews`, { method: 'POST', body }),
  resume: (id: string) => api<{ url: string; fileName: string }>(`/applications/${id}/resume`),
}

export const adminApi = {
  overview: () => api<AdminOverview>('/admin/overview'),
  companies: (query: { status?: string; page?: number; limit?: number; lang?: Language }) => apiPage<AdminCompanyRow>('/admin/companies', { query }),
  company: (id: string, lang: Language) => api<AdminCompanyDetail>(`/admin/companies/${id}`, { query: { lang } }),
  decide: (id: string, decision: 'verify' | 'reject' | 'suspend', reason?: string) =>
    api(`/admin/companies/${id}/${decision}`, { method: 'POST', body: reason ? { reason } : {} }),
}
