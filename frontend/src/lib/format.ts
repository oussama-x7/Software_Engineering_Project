import type { Language } from '../types'
import type { ApiSalary } from './api-types'

export type Tri = { fr: string; en: string; ar: string }
export const LOCALES: Record<Language, string> = { fr: 'fr-DZ', en: 'en-GB', ar: 'ar-DZ' }

export const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('') || '·'

const thousands = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
export const compact = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, '')}k` : String(n))
export const number = (n: number) => thousands(n)

export function salaryText(s: ApiSalary | null, lang: Language): string {
  if (!s) return ({ fr: 'Salaire non communiqué', en: 'Salary not disclosed', ar: 'الراتب غير معلن' } as Tri)[lang]
  if (s.min != null && s.max != null) return `${thousands(s.min)} – ${thousands(s.max)} DA`
  return `${thousands((s.min ?? s.max) as number)} DA`
}

/** French phrases on purpose: src/i18n.ts already translates "Il y a N jours", "Hier"... into Arabic/English. */
export function relativeFr(iso: string | null | undefined, prefix = ''): string {
  if (!iso) return ''
  const mins = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000))
  const days = Math.floor(mins / 1440)
  let s: string
  if (days >= 30) s = `Il y a ${Math.floor(days / 30)} mois`
  else if (days >= 2) s = `Il y a ${days} jours`
  else if (days === 1) s = 'Hier'
  else s = `Il y a ${Math.max(1, Math.floor(mins / 60))} h`
  return prefix ? `${prefix} ${s.charAt(0).toLowerCase()}${s.slice(1)}` : s
}

export const WORK_MODE: Record<string, Tri> = {
  onsite: { fr: 'Sur site', en: 'On-site', ar: 'في المقر' },
  remote: { fr: 'Télétravail', en: 'Remote', ar: 'عن بُعد' },
  hybrid: { fr: 'Hybride', en: 'Hybrid', ar: 'هجين' },
}
export const EXPERIENCE: Record<string, Tri> = {
  entry: { fr: 'Débutant', en: 'Entry level', ar: 'مبتدئ' },
  junior: { fr: 'Junior', en: 'Junior', ar: 'مبتدئ متقدم' },
  mid: { fr: 'Confirmé', en: 'Mid-level', ar: 'متوسط الخبرة' },
  senior: { fr: 'Senior', en: 'Senior', ar: 'خبير' },
  lead: { fr: 'Responsable', en: 'Lead', ar: 'قيادي' },
}
export const countLabel = (n: number, lang: Language, kind: 'offers' | 'active'): string => {
  if (kind === 'active') return ({ fr: `${thousands(n)} offres actives`, en: `${thousands(n)} active jobs`, ar: `${thousands(n)} فرصة عمل متاحة` } as Tri)[lang]
  return ({ fr: `${thousands(n)} ${n > 1 ? 'offres' : 'offre'}`, en: `${thousands(n)} ${n === 1 ? 'job' : 'jobs'}`, ar: `${thousands(n)} وظيفة` } as Tri)[lang]
}
