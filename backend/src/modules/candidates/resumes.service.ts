import { z } from 'zod'
import { db } from '../../infrastructure/supabase'
import { env } from '../../config/env'
import { byIds, check, countOf, maybe, one, rows } from '../../common/db'
import { ConflictError, NotFoundError, ValidationError } from '../../common/errors'
import { downloadUrl, removeFile, storeFile } from '../files/files.service'

const map = (r: any, f: any) => ({
  id: r.id, label: r.label, isDefault: r.is_default, createdAt: r.created_at,
  file: f ? { name: f.original_name, mimeType: f.mime_type, sizeBytes: f.size_bytes } : null,
})

export async function listResumes(userId: string) {
  const list = rows(await db.from('resumes').select('*').eq('candidate_id', userId).order('created_at', { ascending: false }))
  const files = await byIds('file_assets', list.map((r) => r.file_asset_id), 'id, original_name, mime_type, size_bytes')
  return list.map((r) => map(r, files.get(r.file_asset_id)))
}

export async function uploadResume(userId: string, file: any, label?: string, makeDefault?: boolean) {
  const count = countOf(await db.from('resumes').select('id', { count: 'exact', head: true }).eq('candidate_id', userId))
  if (count >= env.MAX_RESUMES_PER_CANDIDATE) throw new ConflictError(`You can store at most ${env.MAX_RESUMES_PER_CANDIDATE} CVs`, 'RESUME_LIMIT_REACHED')
  const asset = await storeFile({ ownerUserId: userId, purpose: 'resume', kind: 'cv', file })
  const isDefault = makeDefault || count === 0
  try {
    if (isDefault) check(await db.from('resumes').update({ is_default: false }).eq('candidate_id', userId))
    const r = one(await db.from('resumes').insert({
      candidate_id: userId, file_asset_id: asset.id, is_default: isDefault,
      label: (label?.trim() || asset.original_name.replace(/\.[^.]+$/, '')).slice(0, 120),
    }).select().single())
    return map(r, asset)
  } catch (err) {
    await removeFile(asset.id)
    throw err
  }
}

export const resumePatchSchema = z.object({ label: z.string().trim().min(1).max(120).optional(), isDefault: z.literal(true).optional() })

export async function patchResume(userId: string, id: string, p: z.infer<typeof resumePatchSchema>) {
  const r = maybe(await db.from('resumes').select('*').eq('id', id).eq('candidate_id', userId).maybeSingle())
  if (!r) throw new NotFoundError('CV not found')
  if (!p.label && !p.isDefault) throw new ValidationError('Nothing to update')
  if (p.isDefault) {
    check(await db.from('resumes').update({ is_default: false }).eq('candidate_id', userId).neq('id', id))
    check(await db.from('resumes').update({ is_default: true }).eq('id', id).eq('candidate_id', userId))
  }
  if (p.label) check(await db.from('resumes').update({ label: p.label }).eq('id', id).eq('candidate_id', userId))
  const fresh = one(await db.from('resumes').select('*').eq('id', id).single())
  const f = maybe(await db.from('file_assets').select('original_name, mime_type, size_bytes').eq('id', fresh.file_asset_id).maybeSingle())
  return map(fresh, f)
}

export async function deleteResume(userId: string, id: string) {
  const r = maybe(await db.from('resumes').select('*').eq('id', id).eq('candidate_id', userId).maybeSingle())
  if (!r) throw new NotFoundError('CV not found')
  check(await db.from('resumes').delete().eq('id', id).eq('candidate_id', userId))
  await removeFile(r.file_asset_id)
  if (r.is_default) {
    const next = maybe(await db.from('resumes').select('id').eq('candidate_id', userId).order('created_at', { ascending: false }).limit(1).maybeSingle())
    if (next) check(await db.from('resumes').update({ is_default: true }).eq('id', next.id))
  }
}

export async function resumeDownload(userId: string, id: string) {
  const r = maybe(await db.from('resumes').select('file_asset_id').eq('id', id).eq('candidate_id', userId).maybeSingle())
  if (!r) throw new NotFoundError('CV not found')
  return downloadUrl(r.file_asset_id)
}
