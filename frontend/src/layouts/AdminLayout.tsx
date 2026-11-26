import { Outlet } from 'react-router-dom'
import { RoleSidebar } from './RoleSidebar'

export function AdminLayout() {
  return <div className="app-shell"><RoleSidebar role="admin" /><Outlet /></div>
}
