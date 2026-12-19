import { z } from 'zod'
import QRCode from 'qrcode'
import type { Request } from 'express'
import { db } from '../../infrastructure/supabase'
import { env } from '../../config/env'
import { check, maybe, one } from '../../common/db'
import { ConflictError, ForbiddenError, ValidationError } from '../../common/errors'
import { contrastRatio } from '../../common/utils/contrast'
import { isReservedSlug, SLUG_RE } from '../../common/utils/slug'
import { hexColor, httpUrl, langSchema, nullableText } from '../../common/validation/schemas'
import { publicUrlMap, removeFile, storeFile } from '../files/files.service'
import { audit } from '../audit/audit.service'

const MIN_CONTRAST = 3 // WCAG AA for UI components / large text, against white button text

const SOCIAL_KEYS = ['linkedin', 'facebook', 'instagram', 'twitter', 'youtube', 'tiktok'] as const

export const portalUpdateSchema = z.object({
  primaryColor: hexColor.optional(),
  secondaryColor: hexColor.optional(),
  tagline: nullableText(140),
  introText: nullableText(2000),
  layoutVariant: z.enum(['classic', 'compact', 'cards']).optional(),
  defaultLanguage: langSchema.optional(),
  sectionsConfig: z.object({
    about: z.boolean().optional(), benefits: z.boolean().optional(), contact: z.boolean().optional(), jobs: z.boolean().optional(),
    showSiteMenu: z.boolean().optional(), buttonStyle: z.enum(['soft', 'rounded', 'square']).optional(),
  }).optional(),
  socialLinks: z.record(httpUrl.nullable()).refine((o) => Object.keys(o).every((k) => (SOCIAL_KEYS as readonly string[]).includes(k)), `Allowed keys: ${SOCIAL_KEYS.join(', ')}`).optional(),
})

async function ensurePortal(companyId: string) {
  const p = maybe(await db.from('company_portals').select('*').eq('company_id', companyId).maybeSingle())
  if (p) return p
  return one(await db.from('company_portals').upsert({ company_id: companyId }, { onConflict: 'company_id' }).select().single())
}

export const portalUrls = (slug: string) => ({
  url: `${env.FRONTEND_URL}/company/${slug}`,
  embedUrl: `${env.FRONTEND_URL}/e/${slug}`,
  iframe: `<iframe src="${env.FRONTEND_URL}/e/${slug}" style="width:100%;height:800px;border:0" loading="lazy" title="Careers"></iframe>`,
})

export async function getPortalConfig(companyId: string) {
  const [p, c] = await Promise.all([ensurePortal(companyId), db.from('companies').select('slug, verification_status').eq('id', companyId).single()])
  const company = one(c, 'Company')
  const urls = await publicUrlMap([p.logo_file_id, p.cover_file_id])
  return {
    isPublished: p.is_published, slug: company.slug, verificationStatus: company.verification_status,
    primaryColor: p.primary_color, secondaryColor: p.secondary_color, tagline: p.tagline, introText: p.intro_text,
    layoutVariant: p.layout_variant, defaultLanguage: p.default_language, sectionsConfig: p.sections_config, socialLinks: p.social_links,
    logoUrl: p.logo_file_id ? urls.get(p.logo_file_id) ?? null : null, coverUrl: p.cover_file_id ? urls.get(p.cover_file_id) ?? null : null,
    ...portalUrls(company.slug),
  }
}

export async function updatePortal(req: Request, companyId: string, input: z.infer<typeof portalUpdateSchema>) {
  const existing = await ensurePortal(companyId)
  const primary = input.primaryColor ?? existing.primary_color
  const ratio = contrastRatio(primary, '#FFFFFF')
  if (ratio < MIN_CONTRAST) {
    throw new ValidationError(`Primary color is too light for white text (contrast ${ratio.toFixed(2)}:1, minimum ${MIN_CONTRAST}:1)`, [{ field: 'primaryColor', message: 'Insufficient contrast' }], 'INSUFFICIENT_CONTRAST')
  }
  const row: Record<string, unknown> = {}
  if (input.primaryColor) row.primary_color = input.primaryColor
  if (input.secondaryColor) row.secondary_color = input.secondaryColor
  if (input.tagline !== undefined) row.tagline = input.tagline
  if (input.introText !== undefined) row.intro_text = input.introText
  if (input.layoutVariant) row.layout_variant = input.layoutVariant
  if (input.defaultLanguage) row.default_language = input.defaultLanguage
  if (input.sectionsConfig) row.sections_config = { ...(existing.sections_config ?? {}), ...input.sectionsConfig }
  if (input.socialLinks) {
    const merged: Record<string, unknown> = { ...(existing.social_links ?? {}), ...input.socialLinks }
    for (const k of Object.keys(merged)) if (merged[k] === null) delete merged[k]
    row.social_links = merged
  }
  if (Object.keys(row).length) check(await db.from('company_portals').update({ ...row, updated_at: new Date().toISOString() }).eq('company_id', companyId))
  await audit(req, { action: 'portal.updated', entityType: 'company_portal', entityId: existing.id, companyId, after: Object.keys(row) })
  return getPortalConfig(companyId)
}

export async function uploadPortalImage(req: Request, companyId: string, userId: string, kind: 'logo' | 'cover', file: any) {
  const portal = await ensurePortal(companyId)
  const asset = await storeFile({ ownerUserId: userId, companyId, purpose: kind === 'logo' ? 'company_logo' : 'company_cover', kind: 'image', file })
  const col = kind === 'logo' ? 'logo_file_id' : 'cover_file_id'
  try {
    check(await db.from('company_portals').update({ [col]: asset.id, updated_at: new Date().toISOString() }).eq('company_id', companyId))
  } catch (err) {
    await removeFile(asset.id)
    throw err
  }
  const old = portal[col]
  if (old) await removeFile(old)
  await audit(req, { action: `portal.${kind}_uploaded`, entityType: 'company_portal', entityId: portal.id, companyId })
  return getPortalConfig(companyId)
}

export async function removePortalImage(companyId: string, kind: 'logo' | 'cover') {
  const portal = await ensurePortal(companyId)
  const col = kind === 'logo' ? 'logo_file_id' : 'cover_file_id'
  if (!portal[col]) return
  check(await db.from('company_portals').update({ [col]: null, updated_at: new Date().toISOString() }).eq('company_id', companyId))
  await removeFile(portal[col])
}

export async function setPublished(req: Request, companyId: string, publish: boolean) {
  const c = one(await db.from('companies').select('verification_status').eq('id', companyId).single(), 'Company')
  if (publish && c.verification_status !== 'verified') throw new ForbiddenError('Your company must be verified before publishing your portal', 'COMPANY_NOT_VERIFIED')
  const p = await ensurePortal(companyId)
  check(await db.from('company_portals').update({ is_published: publish, updated_at: new Date().toISOString() }).eq('company_id', companyId))
  await audit(req, { action: publish ? 'portal.published' : 'portal.unpublished', entityType: 'company_portal', entityId: p.id, companyId })
  return getPortalConfig(companyId)
}

export async function checkSlug(companyId: string, slug: string): Promise<{ available: boolean; reason?: string; current?: boolean }> {
  if (!SLUG_RE.test(slug)) return { available: false, reason: 'INVALID_FORMAT' }
  if (isReservedSlug(slug)) return { available: false, reason: 'RESERVED' }
  const [c, h] = await Promise.all([
    db.from('companies').select('id').eq('slug', slug).maybeSingle(),
    db.from('portal_slug_history').select('company_id').eq('old_slug', slug).maybeSingle(),
  ])
  const company = maybe(c), hist = maybe(h)
  if (company) return company.id === companyId ? { available: true, current: true } : { available: false, reason: 'TAKEN' }
  if (hist && hist.company_id !== companyId) return { available: false, reason: 'TAKEN' }
  return { available: true }
}

export async function changeSlug(req: Request, companyId: string, slug: string) {
  const r = await checkSlug(companyId, slug)
  if (!r.available) throw new ConflictError(`This URL cannot be used (${r.reason})`, `SLUG_${r.reason}`)
  if (r.current) return getPortalConfig(companyId)
  const current = one(await db.from('companies').select('slug').eq('id', companyId).single(), 'Company').slug
  await db.from('portal_slug_history').delete().eq('company_id', companyId).eq('old_slug', slug) // re-claiming an old slug of ours
  check(await db.from('portal_slug_history').insert({ company_id: companyId, old_slug: current }))
  const upd = await db.from('companies').update({ slug, updated_at: new Date().toISOString() }).eq('id', companyId)
  if (upd.error) {
    await db.from('portal_slug_history').delete().eq('company_id', companyId).eq('old_slug', current)
    check(upd)
  }
  await audit(req, { action: 'portal.slug_changed', entityType: 'company', entityId: companyId, companyId, before: { slug: current }, after: { slug } })
  return getPortalConfig(companyId)
}

/* ---------- embedding (link, QR, iframe snippet, allowed origins) ---------- */
const isOrigin = (v: string) => {
  try { const u = new URL(v); return (u.protocol === 'https:' || u.protocol === 'http:') && u.origin === v } catch { return false }
}
export const embedOriginsSchema = z.object({
  origins: z.array(z.string().trim().max(200).refine(isOrigin, 'Expected an origin such as https://www.example.dz')).max(10),
})

export async function getEmbed(companyId: string) {
  const [cfg, portal] = await Promise.all([getPortalConfig(companyId), ensurePortal(companyId)])
  return {
    url: cfg.url, embedUrl: cfg.embedUrl, iframe: cfg.iframe,
    qrCodeDataUrl: await QRCode.toDataURL(cfg.url, { margin: 1, width: 320 }),
    allowedOrigins: (portal.sections_config?.embedOrigins as string[] | undefined) ?? [],
  }
}

/** Stored in company_portals.sections_config.embedOrigins (no dedicated column in the schema yet). */
export async function setEmbedOrigins(req: Request, companyId: string, origins: string[]) {
  const portal = await ensurePortal(companyId)
  const merged = { ...(portal.sections_config ?? {}), embedOrigins: [...new Set(origins)] }
  check(await db.from('company_portals').update({ sections_config: merged, updated_at: new Date().toISOString() }).eq('company_id', companyId))
  await audit(req, { action: 'portal.embed_origins_updated', entityType: 'company_portal', entityId: portal.id, companyId, after: { origins: merged.embedOrigins } })
  return getEmbed(companyId)
}
