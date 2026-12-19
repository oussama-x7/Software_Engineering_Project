import type { Request } from 'express'
import { db } from '../../infrastructure/supabase'
import { logger } from '../../common/logger'

interface AuditInput {
  action: string
  entityType: string
  entityId?: string | null
  companyId?: string | null
  before?: unknown
  after?: unknown
  actorUserId?: string | null
}

/** Best-effort: an audit failure is logged but never breaks the request. */
export async function audit(req: Request | null, p: AuditInput): Promise<void> {
  try {
    const { error } = await db.from('audit_logs').insert({
      actor_user_id: p.actorUserId ?? req?.user?.id ?? null,
      company_id: p.companyId ?? req?.tenant?.companyId ?? null,
      action: p.action,
      entity_type: p.entityType,
      entity_id: p.entityId ?? null,
      before_data: p.before ?? null,
      after_data: p.after ?? null,
      ip_address: req?.ip ?? null,
      user_agent: req?.headers['user-agent']?.slice(0, 300) ?? null,
    })
    if (error) logger.warn({ err: error, action: p.action }, 'audit insert failed')
  } catch (err) {
    logger.warn({ err, action: p.action }, 'audit insert failed')
  }
}
