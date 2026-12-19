import { randomBytes } from 'node:crypto'

/** Superset of the reserved list enforced by the DB CHECK constraint. */
export const RESERVED_SLUGS = new Set([
  'admin', 'api', 'www', 'login', 'register', 'support', 'jobs', 'companies',
  'candidate', 'company', 'company-admin', 'hirina', 'static', 'assets', 'health', 'embed', 'c', 'e',
])
export const SLUG_RE = /^[a-z0-9]([a-z0-9-]{1,38}[a-z0-9])$/
export const isReservedSlug = (s: string) => RESERVED_SLUGS.has(s)
export const randomSuffix = (n = 5) => randomBytes(8).toString('hex').slice(0, n)

export function slugify(input: string, max = 32): string {
  return input
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, max)
    .replace(/-+$/g, '')
}

/** Base slug valid for companies.slug (3-40 chars). Arabic-only names fall back to a random slug. */
export function companySlugBase(name: string): string {
  let s = slugify(name)
  if (s.length < 3) s = `company-${randomSuffix(5)}`
  if (isReservedSlug(s)) s = `${s}-dz`
  return s
}

export function jobSlug(title: string): string {
  const base = slugify(title, 60) || 'job'
  return `${base}-${randomSuffix(6)}`
}
