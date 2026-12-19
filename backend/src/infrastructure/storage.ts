import { db } from './supabase'
import { env } from '../config/env'
import { AppError } from '../common/errors'
import { logger } from '../common/logger'

export type Bucket = 'candidate-private' | 'company-private' | 'company-public'

export async function putObject(bucket: Bucket, path: string, body: Buffer, contentType: string) {
  const { error } = await db.storage.from(bucket).upload(path, body, { contentType, upsert: false })
  if (error) {
    logger.error({ err: error, bucket }, 'storage upload failed')
    throw new AppError(502, 'STORAGE_ERROR', 'File storage is unavailable')
  }
}
export async function copyObject(bucket: Bucket, from: string, to: string) {
  const { error } = await db.storage.from(bucket).copy(from, to)
  if (error) {
    logger.error({ err: error, bucket }, 'storage copy failed')
    throw new AppError(502, 'STORAGE_ERROR', 'File storage is unavailable')
  }
}
export async function deleteObject(bucket: Bucket, path: string) {
  const { error } = await db.storage.from(bucket).remove([path])
  if (error) logger.warn({ err: error, bucket, path }, 'storage delete failed')
}
export async function signedUrl(bucket: Bucket, path: string, downloadName?: string) {
  const { data, error } = await db.storage
    .from(bucket)
    .createSignedUrl(path, env.SIGNED_URL_TTL_SECONDS, downloadName ? { download: downloadName } : undefined)
  if (error || !data) throw new AppError(502, 'STORAGE_ERROR', 'Could not create a download link')
  return data.signedUrl
}
export const publicUrl = (bucket: Bucket, path: string) => db.storage.from(bucket).getPublicUrl(path).data.publicUrl
