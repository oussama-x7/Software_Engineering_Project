import { randomUUID } from 'node:crypto'
import { db } from '../../infrastructure/supabase'
import { copyObject, deleteObject, publicUrl, putObject, signedUrl, type Bucket } from '../../infrastructure/storage'
import { validateUpload, type UploadKind } from '../../common/utils/filesniff'
import { sha256Hex } from '../../common/utils/tokens'
import { byIds, check, maybe, one, type Row } from '../../common/db'

type Purpose = 'resume' | 'application_resume_snapshot' | 'company_logo' | 'company_cover' | 'verification_doc' | 'other'
type UploadedFile = { buffer: Buffer; mimetype: string; originalname: string; size: number }

const BUCKET_FOR: Record<Purpose, Bucket> = {
  resume: 'candidate-private',
  application_resume_snapshot: 'candidate-private',
  verification_doc: 'company-private',
  company_logo: 'company-public',
  company_cover: 'company-public',
  other: 'company-private',
}

export async function storeFile(opts: {
  ownerUserId: string
  companyId?: string | null
  purpose: Purpose
  kind: UploadKind
  file: UploadedFile | undefined
}): Promise<Row> {
  const { mime, ext, originalName } = validateUpload(opts.file, opts.kind)
  const bucket = BUCKET_FOR[opts.purpose]
  const scope = opts.companyId ? `companies/${opts.companyId}` : `users/${opts.ownerUserId}`
  const path = `${scope}/${opts.purpose}/${randomUUID()}.${ext}`
  const buffer = opts.file!.buffer
  await putObject(bucket, path, buffer, mime)
  const res = await db
    .from('file_assets')
    .insert({
      owner_user_id: opts.ownerUserId,
      company_id: opts.companyId ?? null,
      purpose: opts.purpose,
      bucket_id: bucket,
      storage_path: path,
      original_name: originalName,
      mime_type: mime,
      size_bytes: buffer.length,
      checksum_sha256: sha256Hex(buffer),
      scan_status: 'skipped', // no antivirus integration yet
      is_public: bucket === 'company-public',
    })
    .select()
    .single()
  if (res.error) {
    await deleteObject(bucket, path)
    check(res)
  }
  return res.data as Row
}

/** Copies a stored file to a new immutable file_assets row (used for application CV snapshots). */
export async function cloneFile(source: Row, purpose: Purpose, ownerUserId: string): Promise<Row> {
  const ext = source.storage_path.split('.').pop()
  const bucket = source.bucket_id as Bucket
  const path = `users/${ownerUserId}/${purpose}/${randomUUID()}.${ext}`
  await copyObject(bucket, source.storage_path, path)
  const res = await db
    .from('file_assets')
    .insert({
      owner_user_id: ownerUserId,
      company_id: null,
      purpose,
      bucket_id: bucket,
      storage_path: path,
      original_name: source.original_name,
      mime_type: source.mime_type,
      size_bytes: source.size_bytes,
      checksum_sha256: source.checksum_sha256,
      scan_status: source.scan_status,
      is_public: false,
    })
    .select()
    .single()
  if (res.error) {
    await deleteObject(bucket, path)
    check(res)
  }
  return res.data as Row
}

export async function removeFile(fileId: string) {
  const f = maybe(await db.from('file_assets').select('id, bucket_id, storage_path').eq('id', fileId).maybeSingle())
  if (!f) return
  check(await db.from('file_assets').delete().eq('id', fileId))
  await deleteObject(f.bucket_id, f.storage_path)
}

export async function downloadUrl(fileId: string): Promise<{ url: string; fileName: string; mimeType: string }> {
  const f = one(await db.from('file_assets').select('*').eq('id', fileId).maybeSingle(), 'File')
  return { url: await signedUrl(f.bucket_id, f.storage_path, f.original_name), fileName: f.original_name, mimeType: f.mime_type }
}

/** file id -> public URL (public bucket files only). */
export async function publicUrlMap(fileIds: (string | null | undefined)[]): Promise<Map<string, string>> {
  const files = await byIds('file_assets', fileIds, 'id, bucket_id, storage_path, is_public')
  const out = new Map<string, string>()
  for (const f of files.values()) if (f.is_public) out.set(f.id, publicUrl(f.bucket_id, f.storage_path))
  return out
}
