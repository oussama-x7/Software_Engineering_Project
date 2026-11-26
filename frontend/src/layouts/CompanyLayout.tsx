import { Outlet } from 'react-router-dom'
import { RoleSidebar } from './RoleSidebar'

export function CompanyLayout() {
  return <div className="app-shell"><RoleSidebar role="company" /><Outlet /></div>
}
