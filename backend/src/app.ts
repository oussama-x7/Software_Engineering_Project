import { randomUUID } from 'node:crypto'
import cookieParser from 'cookie-parser'
import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { pinoHttp } from 'pino-http'
import { env } from './config/env'
import { logger } from './common/logger'
import { db } from './infrastructure/supabase'
import { errorHandler, notFoundHandler } from './common/middleware/errorHandler'
import { globalLimiter } from './common/middleware/rateLimit'
import { routes } from './routes'

export function createApp() {
  const app = express()
  app.disable('x-powered-by')
  if (env.TRUST_PROXY) app.set('trust proxy', 1)

  app.use(
    pinoHttp({
      logger,
      genReqId: (req, res) => {
        const incoming = req.headers['x-request-id']
        const id = typeof incoming === 'string' && /^[\w-]{8,64}$/.test(incoming) ? incoming : randomUUID()
        res.setHeader('X-Request-Id', id)
        return id
      },
      autoLogging: { ignore: (req) => (req.url ?? '').startsWith('/health') },
    }),
  )
  app.use(helmet())
  app.use(
    cors({
      origin: (origin, cb) => cb(null, !origin || env.corsOrigins.includes(origin)),
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Company-Id', 'X-Request-Id'],
      exposedHeaders: ['X-Request-Id'],
      maxAge: 600,
    }),
  )
  app.use(express.json({ limit: '100kb' }))
  app.use(cookieParser())

  app.get('/health/live', (_req, res) => res.json({ status: 'ok' }))
  app.get('/health/ready', async (_req, res) => {
    const { error } = await db.from('wilayas').select('id').limit(1)
    res.status(error ? 503 : 200).json({ status: error ? 'degraded' : 'ok', database: error ? 'unreachable' : 'ok' })
  })

  app.use('/api', globalLimiter, routes)
  app.use(notFoundHandler)
  app.use(errorHandler)
  return app
}
