import { NavLink } from 'react-router-dom'
import { Icon } from '../components/ui/Icon'
import { Logo } from '../components/ui/Logo'
import type { UserRole } from '../types'

const links: Record<UserRole, { label: string; icon: string; to: string }[]> = {
  candidate: [
    { label: 'Vue d’ensemble', icon: 'grid', to: '/candidate' },
    { label: 'Mes candidatures', icon: 'brief', to: '/candidate/applications' },
    { label: 'Mon profil', icon: 'user', to: '/candidate/profile' },
    { label: 'Notifications', icon: 'bell', to: '/candidate/notifications' },
  ],
  company: [
    { label: 'Vue d’ensemble', icon: 'grid', to: '/company-admin' },
    { label: 'Candidats', icon: 'user', to: '/company-admin/pipeline' },
    { label: 'Offres d’emploi', icon: 'brief', to: '/company-admin' },
    { label: 'Portail carrière', icon: 'chart', to: '/company-admin/portal/setup' },
  ],
  admin: [
    { label: 'Vue d’ensemble', icon: 'grid', to: '/admin' },
    { label: 'Mes candidatures', icon: 'brief', to: '/admin' },
    { label: 'Mon profil', icon: 'user', to: '/admin' },
    { label: 'Notifications', icon: 'bell', to: '/admin' },
  ],
}

export function RoleSidebar({ role }: { role: UserRole }) {
  const company = role === 'company'
  const admin = role === 'admin'

  return (
    <aside className={`sidebar ${company ? 'company-side' : ''} ${admin ? 'dark' : ''}`}>
      <Logo light={company || admin} />
      <div className="side-company">
        <div className={`avatar ${company ? 'at' : ''}`}>{company ? 'AT' : 'NB'}</div>
        <div>
          <b>{company ? 'Atlas Tech' : admin ? 'Hirina' : 'Nadia Benali'}</b>
          <small>{company ? 'Entreprise vérifiée' : admin ? 'Administratrice' : 'Compte candidat'}</small>
        </div>
      </div>
      <nav>
        {links[role].map(link => (
          <NavLink
            className={({ isActive }) => (isActive ? 'active' : '')}
            to={link.to}
            key={link.label}
          >
            <Icon name={link.icon} />
            {link.label}
          </NavLink>
        ))}
      </nav>
      {!company && (
        <button className="side-help">
          Besoin d’aide ?<small>Centre d’assistance →</small>
        </button>
      )}
    </aside>
  )
}
