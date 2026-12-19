import { db } from '../../infrastructure/supabase'
import { rows } from '../../common/db'
import { publicUrlMap } from '../files/files.service'

/** company id -> logo URL (or null). */
export async function companyLogos(companyIds: string[]): Promise<Map<string, string | null>> {
  const out = new Map<string, string | null>()
  const ids = [...new Set(companyIds)]
  ids.forEach((id) => out.set(id, null))
  if (!ids.length) return out
  const portals = rows(await db.from('company_portals').select('company_id, logo_file_id').in('company_id', ids).not('logo_file_id', 'is', null))
  const urls = await publicUrlMap(portals.map((p) => p.logo_file_id))
  for (const p of portals) out.set(p.company_id, urls.get(p.logo_file_id) ?? null)
  return out
}
