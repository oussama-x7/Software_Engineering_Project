import { db } from '../../infrastructure/supabase'
import { byIds, countOf, maybe, rows, type Row } from '../../common/db'
import { NotFoundError } from '../../common/errors'
import { mapIndustry, mapWilaya, type Lang } from '../../common/localize'
import { publicUrlMap } from '../files/files.service'
import { companyLogos } from './branding'
import { countOpenJobs, getPublicJobBySlug, publicJobFilters, searchJobs, type JobQuery } from '../jobs/jobs.public.service'
import { cached } from '../../common/utils/cache'

const COMPANY_COLS = 'id, slug, legal_name, trade_name, website_url, public_email, public_phone, description, founded_year, size_range, wilaya_id, industry_id, verification_status, deleted_at'

async function resolve(slug: string) {
  let company = maybe(await db.from('companies').select(COMPANY_COLS).eq('slug', slug).is('deleted_at', null).maybeSingle())
  let redirectedFrom: string | null = null
  if (!company) {
    const h = maybe(await db.from('portal_slug_history').select('company_id').eq('old_slug', slug).maybeSingle())
    if (h) { company = maybe(await db.from('companies').select(COMPANY_COLS).eq('id', h.company_id).is('deleted_at', null).maybeSingle()); redirectedFrom = slug }
  }
  const portal = company ? maybe(await db.from('company_portals').select('*').eq('company_id', company.id).maybeSingle()) : null
  if (!company || company.verification_status !== 'verified' || !portal?.is_published) throw new NotFoundError('Portal not found', 'PORTAL_NOT_FOUND')
  return { company, portal, redirectedFrom }
}

export async function getPublicPortal(slug: string, lang: Lang) {
  const { company, portal, redirectedFrom } = await resolve(slug)
  const [wil, ind, urls, open] = await Promise.all([
    company.wilaya_id ? db.from('wilayas').select('*').eq('id', company.wilaya_id).maybeSingle() : null,
    company.industry_id ? db.from('industries').select('*').eq('id', company.industry_id).maybeSingle() : null,
    publicUrlMap([portal.logo_file_id, portal.cover_file_id]),
    searchJobs({ page: 1, limit: 1, sort: 'newest' } as JobQuery, lang, company.id),
  ])
  const { embedOrigins, ...cfg } = portal.sections_config ?? {}
  return {
    redirectedFrom,
    company: {
      slug: company.slug, name: company.trade_name || company.legal_name, verified: true,
      description: company.description, foundedYear: company.founded_year, sizeRange: company.size_range,
      websiteUrl: company.website_url, publicEmail: company.public_email, publicPhone: company.public_phone,
      wilaya: wil ? mapWilaya(maybe(wil), lang) : null, industry: ind ? mapIndustry(maybe(ind), lang) : null,
    },
    branding: {
      logoUrl: portal.logo_file_id ? urls.get(portal.logo_file_id) ?? null : null,
      coverUrl: portal.cover_file_id ? urls.get(portal.cover_file_id) ?? null : null,
      primaryColor: portal.primary_color, secondaryColor: portal.secondary_color, tagline: portal.tagline, introText: portal.intro_text,
      layoutVariant: portal.layout_variant, defaultLanguage: portal.default_language,
    },
    sections: cfg, embedAllowedOrigins: (embedOrigins as string[] | undefined) ?? [], socialLinks: portal.social_links ?? {}, openJobsCount: open.total,
  }
}

export async function getPortalJobs(slug: string, q: JobQuery, lang: Lang) {
  const { company } = await resolve(slug)
  return searchJobs(q, lang, company.id)
}
export async function getPortalJob(slug: string, jobSlug: string, lang: Lang) {
  const { company } = await resolve(slug)
  return getPublicJobBySlug(company.id, jobSlug, lang)
}

/** Companies with the most open jobs (homepage "Ils recrutent"). */
export function featuredCompanies(limit: number, lang: Lang) {
  return cached(`featured:${limit}:${lang}`, 60_000, async () => {
    const jobs = rows(await publicJobFilters(db.from('jobs').select('company_id, companies!inner(id)')).limit(1000))
    const counts = new Map<string, number>()
    for (const j of jobs) counts.set(j.company_id, (counts.get(j.company_id) ?? 0) + 1)
    const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit * 2)
    const [companies, portals] = await Promise.all([
      byIds('companies', top.map(([id]) => id), COMPANY_COLS),
      db.from('company_portals').select('company_id, is_published').in('company_id', top.map(([id]) => id)),
    ])
    const published = new Set(rows(portals).filter((p) => p.is_published).map((p) => p.company_id))
    const [wil, ind, logos] = await Promise.all([
      byIds('wilayas', [...companies.values()].map((c) => c.wilaya_id), '*'),
      byIds('industries', [...companies.values()].map((c) => c.industry_id), '*'),
      companyLogos(top.map(([id]) => id)),
    ])
    return top.filter(([id]) => published.has(id) && companies.has(id)).slice(0, limit).map(([id, n]) => {
      const c = companies.get(id) as Row
      return { slug: c.slug, name: c.trade_name || c.legal_name, logoUrl: logos.get(id) ?? null, openJobs: n, wilaya: mapWilaya(wil.get(c.wilaya_id), lang), industry: mapIndustry(ind.get(c.industry_id), lang) }
    })
  })
}

export function platformStats() {
  return cached('platform:stats', 60_000, async () => {
    const [companies, openJobs, hired, jobs] = await Promise.all([
      db.from('companies').select('id', { count: 'exact', head: true }).eq('verification_status', 'verified').is('deleted_at', null),
      countOpenJobs(),
      db.from('applications').select('id', { count: 'exact', head: true }).eq('status_code', 'accepted'),
      publicJobFilters(db.from('jobs').select('wilaya_id, companies!inner(id)')).not('wilaya_id', 'is', null).limit(1000),
    ])
    return {
      verifiedCompanies: countOf(companies), openJobs, hiredCandidates: countOf(hired),
      wilayasCovered: new Set(rows(jobs).map((j) => j.wilaya_id)).size,
    }
  })
}
