import { Outlet } from 'react-router-dom'
import { RoleSidebar } from './RoleSidebar'

export function CandidateLayout() {
  return <div className="app-shell"><RoleSidebar role="candidate" /><Outlet /></div>
}
