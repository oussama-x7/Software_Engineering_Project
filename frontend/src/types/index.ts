export type Language = "fr" | "ar" | "en"
export type UserRole = "candidate" | "company" | "admin"
export type ScreenKey = "home" | "search" | "job" | "portal" | "candidate" | "company" | "pipeline" | "admin" | "import" | "proof" | "auth"
export type Brand = "atlas" | "tassili" | "bank"
export interface CompanyBrand {
  name: string
  logo: string
  tag: string
  copy: string
  cta: string
  image: string
}
export interface Job {
  id?: string
  logoUrl?: string | null
  title: string
  company: string
  place: string
  type: string
  salary: string
  age: string
  mark: string
}
export interface CandidateApplication extends Job {
  statusCode?: string
  status: string
  updated: string
}
export interface PipelineStage {
  name: string
  candidates: string[]
}
export interface DashboardStat {
  value: string
  label: string
  note: string
}
export interface FeaturedCompany {
  mark: string
  name: string
  sector: string
  openings: string
}
