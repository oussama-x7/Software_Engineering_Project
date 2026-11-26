import { Link, useLocation } from 'react-router-dom'
import { LanguageSwitcher } from '../ui/LanguageSwitcher'

export function PrototypeNavigation() {
  const { pathname } = useLocation()
  const showLanguageSwitcher =
    pathname !== '/' && pathname !== '/jobs' && !/^\/jobs\/[^/]+$/.test(pathname)

  return (
    <nav className="prototype-nav" aria-label="Demo navigation">
      <Link to="/">Public</Link>
      <Link to="/company/atlas-tech">Portails</Link>
      <Link to="/company-admin/portal/setup">Get your own job portal</Link>
      <Link to="/register">Register</Link>
      <Link to="/company-admin">Entreprise</Link>
      <Link to="/admin">Admin</Link>
      {showLanguageSwitcher && <LanguageSwitcher floating />}
    </nav>
  )
}
