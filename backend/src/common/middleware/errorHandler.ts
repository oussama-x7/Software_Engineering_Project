import type { ErrorRequestHandler, RequestHandler } from 'express'
import multer from 'multer'
import { ZodError } from 'zod'
import { AppError } from '../errors'
import { logger } from '../logger'

const envelope = (code: string, message: string, requestId: string, details?: unknown) => ({
  error: { code, message, ...(details !== undefined ? { details } : {}), requestId },
})

export const notFoundHandler: RequestHandler = (req, res) => {
  res.status(404).json(envelope('NOT_FOUND', 'Route not found', String(req.id ?? '')))
}

export const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err)
  const requestId = String(req.id ?? '')

  if (err instanceof ZodError) {
    const details = err.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
    return res.status(422).json(envelope('VALIDATION_ERROR', 'Request validation failed', requestId, details))
  }
  if (err instanceof AppError) {
    return res.status(err.status).json(envelope(err.code, err.message, requestId, err.details))
  }
  if (err instanceof multer.MulterError) {
    const code = err.code === 'LIMIT_FILE_SIZE' ? 'FILE_TOO_LARGE' : 'UPLOAD_ERROR'
    return res.status(422).json(envelope(code, err.message, requestId))
  }
  if (err?.type === 'entity.parse.failed') return res.status(400).json(envelope('INVALID_JSON', 'Malformed JSON body', requestId))
  if (err?.type === 'entity.too.large') return res.status(413).json(envelope('PAYLOAD_TOO_LARGE', 'Request body too large', requestId))

  ;(req.log ?? logger).error({ err, requestId }, 'unhandled error')
  return res.status(500).json(envelope('INTERNAL_ERROR', 'An unexpected error occurred', requestId))
}
