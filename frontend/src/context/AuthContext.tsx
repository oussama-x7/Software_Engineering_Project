import { createContext, useContext, useState, type ReactNode } from 'react'
import type { UserRole } from '../types'

interface AuthContextValue {
  role: UserRole | null
  setRole: (role: UserRole | null) => void
}

const AuthContext = createContext<AuthContextValue>({
  role: null,
  setRole: () => {},
})

export function AuthProvider({ children }: { children: ReactNode }) {
  const [role, setStoredRole] = useState<UserRole | null>(() => {
    const stored = localStorage.getItem('hirina-role')
    return stored === 'candidate' || stored === 'company' || stored === 'admin'
      ? stored
      : null
  })

  const setRole = (nextRole: UserRole | null) => {
    if (nextRole) localStorage.setItem('hirina-role', nextRole)
    else localStorage.removeItem('hirina-role')
    setStoredRole(nextRole)
  }

  return <AuthContext.Provider value={{ role, setRole }}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}
