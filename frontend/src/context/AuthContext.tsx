import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { UserRole } from '../types'
import type { SessionUser } from '../lib/api-types'
import { authApi } from '../lib/endpoints'
import { onSessionLost, refreshSession, setAccessToken, setActiveCompanyId } from '../lib/api'

interface AuthContextValue {
  user: SessionUser | null
  role: UserRole | null
  /** true until the first attempt to restore the session (refresh cookie) has finished */
  loading: boolean
  login: (email: string, password: string) => Promise<SessionUser>
  logout: () => Promise<void>
  reload: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue>({
  user: null, role: null, loading: true,
  login: async () => { throw new Error('AuthProvider missing') }, logout: async () => {}, reload: async () => {},
})

export const homeOf = (role: UserRole) => (role === 'admin' ? '/admin' : role === 'company' ? '/company-admin' : '/candidate')

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null)
  const [loading, setLoading] = useState(true)

  const apply = useCallback((u: SessionUser | null) => {
    setUser(u)
    setActiveCompanyId(u?.activeCompany?.companyId ?? null)
  }, [])

  // Restore the session from the HttpOnly refresh cookie on page load; log out locally if the API says the session is gone.
  useEffect(() => {
    let alive = true
    onSessionLost(() => { setAccessToken(null); apply(null) })
    refreshSession().then((s) => { if (alive) { apply(s?.user ?? null); setLoading(false) } })
    return () => { alive = false; onSessionLost(null) }
  }, [apply])

  const login = useCallback(async (email: string, password: string) => {
    const s = await authApi.login(email, password)
    setAccessToken(s.accessToken)
    apply(s.user)
    return s.user
  }, [apply])

  const logout = useCallback(async () => {
    try { await authApi.logout() } catch { /* the local session is cleared regardless */ }
    setAccessToken(null)
    apply(null)
  }, [apply])

  const reload = useCallback(async () => { apply(await authApi.me()) }, [apply])

  const value = useMemo(() => ({ user, role: user?.role ?? null, loading, login, logout, reload }), [user, loading, login, logout, reload])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
