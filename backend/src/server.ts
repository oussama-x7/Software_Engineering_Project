import { createApp } from './app'
import { env } from './config/env'
import { logger } from './common/logger'
import { startJobExpiryWorker } from './modules/jobs/expiry.worker'

const app = createApp()
const server = app.listen(env.PORT, () => logger.info({ port: env.PORT, env: env.NODE_ENV }, 'Hirina API listening'))
if (env.ENABLE_JOB_EXPIRY_WORKER) startJobExpiryWorker()

const shutdown = (signal: string) => {
  logger.info({ signal }, 'shutting down')
  server.close(() => process.exit(0))
  setTimeout(() => process.exit(1), 10_000).unref()
}
process.on('SIGTERM', () => shutdown('SIGTERM'))
process.on('SIGINT', () => shutdown('SIGINT'))
process.on('unhandledRejection', (err) => logger.error({ err }, 'unhandled rejection'))
