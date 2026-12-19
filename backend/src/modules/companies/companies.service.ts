import { z } from 'zod'
import type { Request } from 'express'
import { db } from '../../infrastructure/supabase'
import { byIds, check, maybe, one, rows } from '../../common/db'
import { ConflictError, NotFoundError, ValidationError } from '../../common/errors'
import { emailSchema, httpUrl, nullableText, phoneSchema } from '../../common/validation/schemas'
import { can, type CompanyRole } from '../../common/policies/permissions'
import { mapIndustry, mapWilaya, type Lang } from '../../common/localize'
import { storeFile, removeFile } from '../files/files.service'
import { audit } from '../audit/audit.service'
import { notify } from '../notifications/notifications.service'


export const companyUpdateSchema = z.object({
  legalName: z.string().trim().min(2).max(160).optional(),
  tradeName: nullableText(160),
  industryId: z.number().int().positive().nullable().optional(),
  sizeRange: z.enum(['1-10', '11-50', '51-200', '201-500', '500+']).nullable().optional(),
  wilayaId: z.number().int().positive().nullable().optional(),
  addressLine: nullableText(300),
  commune: nullableText(120),
  websiteUrl: httpUrl.nullable().optional(),
  publicEmail: emailSchema.nullable().optional(),
  publicPhone: phoneSchema.nullable().optional(),
  description: nullableText(5000),
  foundedYear: z.number().int().min(1800).max(2100).nullable().optional(),
  privateContactEmail: emailSchema.nullable().optional(),
  registrationIdentifiers: z.record(z.string().trim().max(100)).refine((o) => Object.keys(o).length <= 10, 'At most 10 identifiers').optional(),
})

const DOC_TYPES = ['commercial_register', 'tax_id', 'statistical_id', 'other'] as const
export const docTypeSchema = z.enum(DOC_TYPES)

export async function getCompany(companyId: string, role: CompanyRole, lang: Lang) {
  const c = one(await db.from('companies').select('*').eq('id', companyId).is('deleted_at', null).maybeSingle(), 'Company')
  const [wil, ind, priv, docs] = await Promise.all([
    c.wilaya_id ? db.from('wilayas').select('*').eq('id', c.wilaya_id).maybeSingle() : null,
    c.industry_id ? db.from('industries').select('*').eq('id', c.industry_id).maybeSingle() : null,
    can(role, 'company:update') ? db.from('company_private_details').select('*').eq('company_id', companyId).maybeSingle() : null,
    db.from('company_verification_documents').select('review_status').eq('company_id', companyId),
  ])
  const p = priv ? maybe(priv) : null
  const d = rows(docs)
  return {
    id: c.id, slug: c.slug, legalName: c.legal_name, tradeName: c.trade_name, name: c.trade_name || c.legal_name,
    industry: ind ? mapIndustry(maybe(ind), lang) : null, sizeRange: c.size_range, wilaya: wil ? mapWilaya(maybe(wil), lang) : null,
    addressLine: c.address_line, commune: c.commune, websiteUrl: c.website_url, publicEmail: c.public_email, publicPhone: c.public_phone,
    description: c.description, foundedYear: c.founded_year,
    verification: { status: c.verification_status, verifiedAt: c.verified_at, documents: { pending: d.filter((x) => x.review_status === 'pending').length, approved: d.filter((x) => x.review_status === 'approved').length, rejected: d.filter((x) => x.review_status === 'rejected').length } },
    ...(p ? { privateContactEmail: p.private_contact_email, registrationIdentifiers: p.registration_identifiers } : {}),
    myRole: role, createdAt: c.created_at,
  }
}

export async function updateCompany(req: Request, companyId: string, input: z.infer<typeof companyUpdateSchema>) {
  const before = one(await db.from('companies').select('*').eq('id', companyId).maybeSingle(), 'Company')
  const map: Record<string, string> = {
    legalName: 'legal_name', tradeName: 'trade_name', industryId: 'industry_id', sizeRange: 'size_range', wilayaId: 'wilaya_id',
    addressLine: 'address_line', commune: 'commune', websiteUrl: 'website_url', publicEmail: 'public_email', publicPhone: 'public_phone',
    description: 'description', foundedYear: 'founded_year',
  }
  const row: Record<string, unknown> = {}
  for (const [k, col] of Object.entries(map)) if ((input as any)[k] !== undefined) row[col] = (input as any)[k]
  if (Object.keys(row).length) check(await db.from('companies').update({ ...row, updated_at: new Date().toISOString() }).eq('id', companyId))

  const priv: Record<string, unknown> = {}
  if (input.privateContactEmail !== undefined) priv.private_contact_email = input.privateContactEmail
  if (input.registrationIdentifiers !== undefined) priv.registration_identifiers = input.registrationIdentifiers
  if (Object.keys(priv).length) check(await db.from('company_private_details').upsert({ company_id: companyId, ...priv, updated_at: new Date().toISOString() }, { onConflict: 'company_id' }))

  await audit(req, { action: 'company.updated', entityType: 'company', entityId: companyId, companyId, before: { legalName: before.legal_name, websiteUrl: before.website_url }, after: Object.keys(input) })
}

/* ---------- verification ---------- */
export async function listVerificationDocs(companyId: string) {
  const docs = rows(await db.from('company_verification_documents').select('*').eq('company_id', companyId).order('created_at', { ascending: false }))
  const files = await byIds('file_assets', docs.map((d) => d.file_asset_id), 'id, original_name, mime_type, size_bytes')
  return docs.map((d) => ({
    id: d.id, documentType: d.document_type, reviewStatus: d.review_status, reviewNote: d.review_note, createdAt: d.created_at, reviewedAt: d.reviewed_at,
    file: files.get(d.file_asset_id) ? { name: files.get(d.file_asset_id)!.original_name, mimeType: files.get(d.file_asset_id)!.mime_type, sizeBytes: files.get(d.file_asset_id)!.size_bytes } : null,
  }))
}

export async function uploadVerificationDoc(req: Request, companyId: string, userId: string, documentType: z.infer<typeof docTypeSchema>, file: any) {
  const status = one(await db.from('companies').select('verification_status').eq('id', companyId).maybeSingle(), 'Company').verification_status
  if (status === 'verified') throw new ConflictError('Your company is already verified', 'ALREADY_VERIFIED')
  if (status === 'suspended') throw new ConflictError('Your company is suspended, contact support', 'COMPANY_SUSPENDED')
  const asset = await storeFile({ ownerUserId: userId, companyId, purpose: 'verification_doc', kind: 'verification', file })
  try {
    const d = one(await db.from('company_verification_documents').insert({ company_id: companyId, file_asset_id: asset.id, document_type: documentType, uploaded_by: userId }).select().single())
    await audit(req, { action: 'verification.document_uploaded', entityType: 'company_verification_document', entityId: d.id, companyId, after: { documentType } })
    return { id: d.id, documentType, reviewStatus: d.review_status, createdAt: d.created_at }
  } catch (err) {
    await removeFile(asset.id)
    throw err
  }
}

export async function deleteVerificationDoc(req: Request, companyId: string, docId: string) {
  const d = maybe(await db.from('company_verification_documents').select('*').eq('id', docId).eq('company_id', companyId).maybeSingle())
  if (!d) throw new NotFoundError('Document not found')
  if (d.review_status !== 'pending') throw new ConflictError('Only pending documents can be removed', 'INVALID_STATE')
  check(await db.from('company_verification_documents').delete().eq('id', docId))
  await removeFile(d.file_asset_id)
  await audit(req, { action: 'verification.document_deleted', entityType: 'company_verification_document', entityId: docId, companyId })
}

export async function submitVerification(req: Request, companyId: string) {
  const c = one(await db.from('companies').select('verification_status, legal_name, trade_name').eq('id', companyId).maybeSingle(), 'Company')
  if (!['unverified', 'rejected'].includes(c.verification_status)) throw new ConflictError(`A ${c.verification_status} company cannot submit a verification request`, 'INVALID_STATE')
  const docs = rows(await db.from('company_verification_documents').select('id').eq('company_id', companyId).eq('review_status', 'pending'))
  if (!docs.length) throw new ValidationError('Upload at least one verification document first', [{ field: 'documents', message: 'No pending document' }], 'DOCUMENTS_REQUIRED')
  check(await db.from('companies').update({ verification_status: 'pending', updated_at: new Date().toISOString() }).eq('id', companyId))
  await audit(req, { action: 'verification.submitted', entityType: 'company', entityId: companyId, companyId, before: { status: c.verification_status }, after: { status: 'pending' } })
  for (const a of rows(await db.from('platform_admins').select('user_id'))) {
    void notify(a.user_id, 'company_verification_submitted', { companyName: c.trade_name || c.legal_name, companyId }, { entityType: 'company', entityId: companyId })
  }
  return { verificationStatus: 'pending' }
}
