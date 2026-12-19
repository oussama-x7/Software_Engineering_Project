import { db } from '../../infrastructure/supabase'
import { logger } from '../../common/logger'

/** Marks published jobs past their expiry date as 'expired' (public queries already ignore them instantly). */
export function startJobExpiryWorker(intervalMs = 60 * 60 * 1000) {
  const run = async () => {
    try {
      const { error, count } = await db
        .from('jobs').update({ status: 'expired' }, { count: 'exact' })
        .eq('status', 'published').lt('expires_at', new Date().toISOString())
      if (error) logger.warn({ err: error }, 'job expiry sweep failed')
      else if (count) logger.info({ count }, 'expired jobs')
    } catch (err) {
      logger.warn({ err }, 'job expiry sweep failed')
    }
  }
  void run()
  const t = setInterval(run, intervalMs)
  t.unref()
  return t
}
