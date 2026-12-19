import type { Row } from './db'

export type Lang = 'ar' | 'fr' | 'en'
export const parseLang = (v: unknown): Lang => (v === 'ar' || v === 'en' || v === 'fr' ? v : 'fr')

export const localName = (r: Row, lang: Lang) => ({
  name: r[`name_${lang}`] ?? r.name_fr,
  names: { ar: r.name_ar, fr: r.name_fr, en: r.name_en },
})
export const mapWilaya = (r: Row | null | undefined, lang: Lang) => (r ? { id: r.id, code: r.code, ...localName(r, lang) } : null)
export const mapCategory = (r: Row | null | undefined, lang: Lang) =>
  r ? { id: r.id, slug: r.slug, parentId: r.parent_id ?? null, ...localName(r, lang) } : null
export const mapContract = (r: Row | null | undefined, lang: Lang) => (r ? { id: r.id, code: r.code, ...localName(r, lang) } : null)
export const mapIndustry = (r: Row | null | undefined, lang: Lang) => (r ? { id: r.id, ...localName(r, lang) } : null)
export const mapSkill = (r: Row | null | undefined, lang: Lang) =>
  r ? { id: r.id, slug: r.slug, category: r.category ?? null, ...localName(r, lang) } : null
export const mapStatus = (r: Row | null | undefined, lang: Lang) =>
  r ? { code: r.code, isTerminal: r.is_terminal, sortOrder: r.sort_order, ...localName(r, lang) } : null
