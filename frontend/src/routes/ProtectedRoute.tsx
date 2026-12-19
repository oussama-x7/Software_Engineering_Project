import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import type { UserRole } from '../types'

export function ProtectedRoute({ role }: { role: UserRole }) {
  const { role: currentRole, loading } = useAuth()
  const location = useLocation()

  if (loading) return <div className="page-loading" role="status" aria-live="polite">…</div>
  if (currentRole !== role) return <Navigate to="/login" replace state={{ from: location }} />
  return <Outlet />
}
