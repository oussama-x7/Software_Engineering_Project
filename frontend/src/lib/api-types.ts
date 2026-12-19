import type { UserRole } from '../types'

export interface Ref { id: number; code?: string; slug?: string; name: string; names: { ar: string; fr: string; en: string } }
export interface ApiSalary { min: number | null; max: number | null; currency: string }
export interface ApiJobSummary {
  id: string; slug: string; title: string
  company: { id: string; name: string; slug: string; logoUrl: string | null; verified: boolean }
  wilaya: Ref | null; contractType: Ref | null; category: Ref | null
  workMode: 'onsite' | 'remote' | 'hybrid'; experienceLevel: 'entry' | 'junior' | 'mid' | 'senior' | 'lead' | null
  salary: ApiSalary | null; positions: number; publishedAt: string | null; expiresAt: string | null
}
export interface ApiQuestion { id: string; question: string; type: 'text' | 'boolean' | 'single_choice'; options: string[]; isRequired: boolean; position: number }
export interface ApiJobDetail extends ApiJobSummary {
  description: string; requirements: string | null; benefits: string | null; language: string
  skills: (Ref & { isRequired: boolean })[]; screeningQuestions: ApiQuestion[]
}
export interface Page<T> { items: T[]; meta: { page: number; limit: number; total: number; [k: string]: unknown } }

export interface Membership { companyId: string; slug: string; name: string; companyRole: 'owner' | 'admin' | 'recruiter'; verificationStatus: string }
export interface SessionUser {
  id: string; email: string; emailVerified: boolean; role: UserRole; platformRole: string
  profile: { firstName: string | null; lastName: string | null; phone: string | null; preferredLanguage: string } | null
  memberships: Membership[]; activeCompany: Membership | null
}
export interface SessionPayload { accessToken: string; expiresIn: number; user: SessionUser }

export interface ApiStatus { code: string; name: string; isTerminal: boolean; sortOrder: number }
export interface ApiApplication {
  id: string; job: { id: string; title: string; slug: string } | null
  company: { id: string; name: string; slug: string; logoUrl: string | null } | null
  wilaya: Ref | null; status: ApiStatus | null; submittedAt: string; statusUpdatedAt: string; withdrawnAt: string | null
}
export interface ApiInterview {
  id: string; applicationId: string; scheduledAt: string; durationMin: number | null; mode: 'onsite' | 'phone' | 'video'
  locationOrLink: string | null; status: string; job?: { id: string; title: string | null }; company?: { name: string | null }
}
export interface CandidateDashboard {
  stats: { applications: number; inProgress: number; savedJobs: number; applicationsLast30Days: number }
  nextInterview: ApiInterview | null; recentApplications: ApiApplication[]
}
export interface ApiResume { id: string; label: string; isDefault: boolean; createdAt: string; file: { name: string; mimeType: string; sizeBytes: number } | null }
export interface PlatformStats { verifiedCompanies: number; openJobs: number; hiredCandidates: number; wilayasCovered: number }
export interface FeaturedCompany { slug: string; name: string; logoUrl: string | null; openJobs: number; wilaya: Ref | null; industry: Ref | null }
export interface PublicPortal {
  redirectedFrom: string | null
  company: { slug: string; name: string; description: string | null; websiteUrl: string | null; wilaya: Ref | null; industry: Ref | null; publicEmail: string | null; publicPhone: string | null; foundedYear: number | null }
  branding: { logoUrl: string | null; coverUrl: string | null; primaryColor: string; secondaryColor: string; tagline: string | null; introText: string | null }
  openJobsCount: number
}

/* ---------- company back-office ---------- */
export interface ApiOwnJob {
  id: string; slug: string; title: string; description: string; requirements: string | null; benefits: string | null
  categoryId: number | null; contractTypeId: number | null; wilayaId: number | null
  workMode: 'onsite' | 'remote' | 'hybrid'; experienceLevel: string | null
  salaryMin: number | null; salaryMax: number | null; salaryVisible: boolean; positionsCount: number; language: string
  status: 'draft' | 'published' | 'closed' | 'expired' | 'archived' | 'removed_by_admin'; moderationStatus: string
  publishedAt: string | null; expiresAt: string | null; closedAt: string | null; createdAt: string; updatedAt: string
  applicationsCount?: number; wilaya?: string | null
}
export interface CompanyDashboard {
  stats: { activeJobs: number; newJobsLast30Days: number; newApplicationsThisWeek: number; applicationsWeekChangePct: number | null; interviewsThisWeek: number }
  funnel?: { days: number; steps: { status: string; count: number }[] }
  activity?: { type: 'application_received' | 'status_changed'; toStatus: string; applicationId: string; candidateName: string | null; jobTitle: string | null; at: string }[]
}
export interface PortalConfig {
  isPublished: boolean; slug: string; verificationStatus: string; url: string; embedUrl: string; iframe: string
  logoUrl: string | null; coverUrl: string | null; primaryColor: string; secondaryColor: string; tagline: string | null; introText: string | null
}
export interface PipelineCard {
  id: string; candidate: { id: string; name: string | null; headline: string | null; yearsExperience: number | null }
  job: { id: string; title: string | null }; status: ApiStatus | null; submittedAt: string; statusUpdatedAt: string; rating: number | null
}
export interface PipelineColumn { status: ApiStatus; applications: PipelineCard[] }
export interface ApplicationDetail {
  id: string; status: ApiStatus | null; submittedAt: string; statusUpdatedAt: string; rating: number | null
  coverLetter: string | null; resumeLabel: string | null; job: { id: string; title: string; slug: string } | null
  candidate: {
    id: string; name: string | null; email: string | null; phone: string | null; headline: string | null; summary: string | null
    yearsExperience: number | null; links: Record<string, string>; wilaya: Ref | null
    education: { id: string; institution: string; degree: string | null; fieldOfStudy: string | null; startDate: string | null; endDate: string | null }[]
    experiences: { id: string; companyName: string; jobTitle: string; location: string | null; startDate: string | null; endDate: string | null; description: string | null }[]
    skills: (Ref & { level: string | null })[]; languages: { code: string; name: string | null; level: string }[]
  }
  answers: { question: string; type: string; answer: string | boolean }[]
  notes: { id: string; body: string; author: string | null; createdAt: string }[]
  history: { from: ApiStatus | null; to: ApiStatus | null; by: string | null; reason: string | null; candidateVisible: boolean; at: string }[]
  interviews: ApiInterview[]
  allowedTransitions: string[]
}

/* ---------- admin ---------- */
export interface AdminOverview {
  candidates: number
  companies: { unverified: number; pending: number; verified: number; rejected: number; suspended: number; total: number }
  jobs: { published: number; flagged: number }
  applicationsLast30Days: number; pendingReports: number
}
export type VerificationStatus = 'unverified' | 'pending' | 'verified' | 'rejected' | 'suspended'
export interface AdminCompanyRow {
  id: string; slug: string; name: string; legalName: string; verificationStatus: VerificationStatus
  wilaya: Ref | null; submittedAt: string | null; openJobs: number; createdAt: string
}
export interface AdminCompanyDetail {
  id: string; slug: string; legalName: string; tradeName: string | null; verificationStatus: VerificationStatus; verifiedAt: string | null
  websiteUrl: string | null; publicEmail: string | null; publicPhone: string | null; description: string | null; sizeRange: string | null
  wilaya: Ref | null; createdAt: string; privateContactEmail: string | null; registrationIdentifiers: Record<string, string>
  members: { userId: string; companyRole: string; status: string }[]
  documents: { id: string; documentType: string; reviewStatus: string; reviewNote: string | null; createdAt: string; reviewedAt: string | null
    file: { name: string; mimeType: string; sizeBytes: number; url: string } | null }[]
}
