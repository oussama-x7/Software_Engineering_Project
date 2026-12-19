import { NavLink, useNavigate } from 'react-router-dom'
import { Icon } from '../components/ui/Icon'
import { Logo } from '../components/ui/Logo'
import { useAuth } from '../context/AuthContext'
import { initials } from '../lib/format'
import { useT } from '../lib/hooks'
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
    { label: 'Offres d’emploi', icon: 'brief', to: '/company-admin/jobs' },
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
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const t = useT()

  const person = [user?.profile?.firstName, user?.profile?.lastName].filter(Boolean).join(' ') || user?.email || ''
  const displayName = company ? user?.activeCompany?.name ?? '' : admin ? 'Hirina' : person
  const subtitle = company ? 'Entreprise vérifiée' : admin ? 'Administratrice' : 'Compte candidat'
  const verified = company && user?.activeCompany?.verificationStatus === 'verified'

  return (
    <aside className={`sidebar ${company ? 'company-side' : ''} ${admin ? 'dark' : ''}`}>
      <Logo light={company || admin} />
      <div className="side-company">
        <div className={`avatar ${company ? 'at' : ''}`}>{initials(displayName)}</div>
        <div>
          <b>{displayName}</b>
          <small>{company && !verified ? t({ fr: 'Vérification requise', en: 'Verification required', ar: 'التوثيق مطلوب' }) : subtitle}</small>
        </div>
      </div>
      <nav>
        {links[role].map(link => (
          <NavLink
            className={({ isActive }) => (isActive ? 'active' : '')}
            to={link.to}
            end={link.to === '/candidate' || link.to === '/company-admin' || link.to === '/admin'}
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
      <button className="side-help" onClick={async () => { await logout(); navigate('/') }}>
        {t({ fr: 'Déconnexion', en: 'Log out', ar: 'تسجيل الخروج' })}
      </button>
    </aside>
  )
}
