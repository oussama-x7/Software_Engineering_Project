import { env } from '../../config/env'

export type CompanyRole = 'owner' | 'admin' | 'recruiter'
export type Permission =
  | 'job:create' | 'job:update' | 'job:publish' | 'job:close' | 'job:delete'
  | 'application:read' | 'application:update_status' | 'application:note' | 'interview:schedule'
  | 'portal:update' | 'company:update' | 'company:verification'
  | 'member:read' | 'member:invite' | 'member:update_role' | 'member:remove'
  | 'company:transfer_ownership' | 'analytics:read' | 'analytics:read_limited'

const recruiter: Permission[] = [
  'job:create', 'job:update', 'job:close',
  'application:read', 'application:update_status', 'application:note', 'interview:schedule',
  'analytics:read_limited',
]
if (env.RECRUITER_CAN_PUBLISH) recruiter.push('job:publish')

const admin: Permission[] = [
  ...recruiter, 'job:publish', 'job:delete', 'portal:update', 'company:update', 'company:verification',
  'member:read', 'member:invite', 'member:update_role', 'member:remove', 'analytics:read',
]
const owner: Permission[] = [...admin, 'company:transfer_ownership']

const MATRIX: Record<CompanyRole, ReadonlySet<Permission>> = {
  recruiter: new Set(recruiter),
  admin: new Set(admin),
  owner: new Set(owner),
}
export const can = (role: CompanyRole, perm: Permission) => MATRIX[role].has(perm)
