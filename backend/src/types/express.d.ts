import type { Access } from '../common/access'
import type { Tenant, AuthUser } from '../common/middleware/auth'

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser
      access?: Access
      tenant?: Tenant
    }
  }
}
export {}
