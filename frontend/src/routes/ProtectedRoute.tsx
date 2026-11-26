import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import type { UserRole } from '../types'

export function ProtectedRoute({ role }: { role: UserRole }) {
  const { role: currentRole } = useAuth()
  const location = useLocation()

  if (currentRole !== role) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }
  return <Outlet />
}
