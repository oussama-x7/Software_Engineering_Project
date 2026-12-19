import { AppError, ConflictError, NotFoundError } from './errors'
import { logger } from './logger'
import { db } from '../infrastructure/supabase'

export type Row = Record<string, any>
interface Res { data: any; error: any; count?: number | null }

export function fromDb(error: { code?: string; message?: string }): AppError {
  switch (error.code) {
    case '23505': return new ConflictError('Resource already exists', 'CONFLICT')
    case '23503': return new AppError(422, 'REFERENCE_ERROR', 'A referenced resource does not exist or is still in use')
    case '23502': case '23514': case '22P02': case '22007': case '22003':
      return new AppError(422, 'CONSTRAINT_VIOLATION', 'A submitted value is invalid')
    case 'PGRST116': return new NotFoundError()
    case '42501':
      logger.error({ err: error }, 'database permission denied')
      return new AppError(500, 'DATABASE_PERMISSION', 'Database permission denied. Check that SUPABASE_SERVICE_ROLE_KEY is the service_role key (not the anon key)')
    default:
      logger.error({ err: error }, 'database error')
      // supabase-js reports network failures as an error without a Postgres code
      if (!error.code && /fetch failed|ECONNREFUSED|ENOTFOUND|ETIMEDOUT|network|timeout/i.test(error.message ?? '')) {
        return new AppError(503, 'DATABASE_UNAVAILABLE', 'Cannot reach the database. Check SUPABASE_URL and the keys in backend/.env')
      }
      return new AppError(500, 'DATABASE_ERROR', 'Unexpected database error')
  }
}

export function rows<T = Row>(res: Res): T[] {
  if (res.error) throw fromDb(res.error)
  return (res.data ?? []) as T[]
}
export function maybe<T = Row>(res: Res): T | null {
  if (res.error) throw fromDb(res.error)
  return (res.data ?? null) as T | null
}
export function one<T = Row>(res: Res, what = 'Resource', code = 'NOT_FOUND'): T {
  const d = maybe<T>(res)
  if (!d) throw new NotFoundError(`${what} not found`, code)
  return d
}
export function counted<T = Row>(res: Res): { rows: T[]; total: number } {
  if (res.error) throw fromDb(res.error)
  return { rows: (res.data ?? []) as T[], total: res.count ?? 0 }
}
export function countOf(res: Res): number {
  if (res.error) throw fromDb(res.error)
  return res.count ?? 0
}
export function check(res: Res): void {
  if (res.error) throw fromDb(res.error)
}

/** Fetch rows by key into a Map (used instead of fragile multi-FK embeds). */
export async function byIds<T extends Row = Row>(
  table: string,
  ids: (string | number | null | undefined)[],
  select: string,
  key = 'id',
): Promise<Map<any, T>> {
  const out = new Map<any, T>()
  const unique = [...new Set(ids.filter((v): v is string | number => v !== null && v !== undefined))]
  if (!unique.length) return out
  for (const r of rows<T>(await db.from(table).select(select).in(key, unique))) out.set(r[key], r)
  return out
}
