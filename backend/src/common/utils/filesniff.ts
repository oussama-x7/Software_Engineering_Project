import path from 'node:path'
import { ValidationError } from '../errors'
import { env } from '../../config/env'

export const MIME = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  png: 'image/png',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
} as const
const EXT: Record<string, string> = { [MIME.pdf]: 'pdf', [MIME.docx]: 'docx', [MIME.png]: 'png', [MIME.jpeg]: 'jpg', [MIME.webp]: 'webp' }

/** Detects the real type from magic bytes (never trust the client-declared mime type). */
export function sniffMime(buf: Buffer): string | null {
  if (buf.length < 12) return null
  if (buf.subarray(0, 5).toString('latin1') === '%PDF-') return MIME.pdf
  if (buf[0] === 0x89 && buf.subarray(1, 4).toString('latin1') === 'PNG') return MIME.png
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return MIME.jpeg
  if (buf.subarray(0, 4).toString('latin1') === 'RIFF' && buf.subarray(8, 12).toString('latin1') === 'WEBP') return MIME.webp
  if (buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04) return 'application/zip'
  return null
}

export type UploadKind = 'cv' | 'verification' | 'image'
const ALLOWED: Record<UploadKind, string[]> = {
  cv: [MIME.pdf, MIME.docx],
  verification: [MIME.pdf, MIME.png, MIME.jpeg],
  image: [MIME.png, MIME.jpeg, MIME.webp],
}
export const maxBytes = (kind: UploadKind) =>
  (kind === 'image' ? env.MAX_IMAGE_SIZE_MB : kind === 'cv' ? env.MAX_CV_SIZE_MB : 10) * 1024 * 1024

export function cleanName(name: string): string {
  const base = path.basename(name).replace(/[\u0000-\u001f<>:"/\\|?*]/g, '_').trim()
  return (base || 'file').slice(0, 120)
}

export function validateUpload(
  file: { buffer: Buffer; mimetype: string; originalname: string; size: number } | undefined,
  kind: UploadKind,
) {
  if (!file) throw new ValidationError('A file is required', [{ field: 'file', message: 'Missing file' }], 'FILE_REQUIRED')
  if (file.size > maxBytes(kind)) throw new ValidationError('File is too large', undefined, 'FILE_TOO_LARGE')
  let mime = sniffMime(file.buffer)
  if (mime === 'application/zip') mime = file.mimetype === MIME.docx ? MIME.docx : null // only DOCX zips are accepted
  if (!mime || !ALLOWED[kind].includes(mime)) {
    throw new ValidationError(
      'Unsupported file type',
      [{ field: 'file', message: `Allowed: ${ALLOWED[kind].map((m) => EXT[m]).join(', ')}` }],
      'UNSUPPORTED_FILE_TYPE',
    )
  }
  return { mime, ext: EXT[mime], originalName: cleanName(file.originalname) }
}
