import { db } from '../infrastructure/supabase'
import { rows, maybe } from './db'
import type { CompanyRole } from './policies/permissions'

export interface Membership {
  memberId: string
  companyId: string
  companyRole: CompanyRole
  slug: string
  name: string
  verificationStatus: string
}
export type PlatformRole = 'candidate' | 'company_member' | 'platform_admin'
export interface Access {
  isAdmin: boolean
  platformRole: PlatformRole
  memberships: Membership[]
}

/** Resolves platform role + company memberships straight from the database (never from the token). */
export async function loadAccess(userId: string): Promise<Access> {
  const [adm, mem] = await Promise.all([
    db.from('platform_admins').select('user_id').eq('user_id', userId).maybeSingle(),
    db
      .from('company_members')
      .select('id, company_id, company_role, created_at, companies(id, slug, legal_name, trade_name, verification_status, deleted_at)')
      .eq('user_id', userId)
      .eq('status', 'active')
      .order('created_at'),
  ])
  const isAdmin = !!maybe(adm)
  const memberships: Membership[] = rows(mem)
    .filter((m) => m.companies && !m.companies.deleted_at)
    .map((m) => ({
      memberId: m.id,
      companyId: m.company_id,
      companyRole: m.company_role,
      slug: m.companies.slug,
      name: m.companies.trade_name || m.companies.legal_name,
      verificationStatus: m.companies.verification_status,
    }))
  const platformRole: PlatformRole = isAdmin ? 'platform_admin' : memberships.length ? 'company_member' : 'candidate'
  return { isAdmin, platformRole, memberships }
}
