import { useNavigate } from 'react-router-dom'
import { Logo } from '../ui/Logo'
import { LanguageSwitcher } from '../ui/LanguageSwitcher'
import { Icon } from '../ui/Icon'
import { useAuth, homeOf } from '../../context/AuthContext'
import { useT } from '../../lib/hooks'
import type { ScreenKey } from '../../types'

export function Header({ go }: { go: (v: ScreenKey) => void }) {
  const navigate = useNavigate()
  const { user, role, logout } = useAuth()
  const t = useT()
  return <header className="header">
    <Logo />
    <nav><button onClick={() => go('search')}>Trouver un emploi</button><button onClick={() => navigate('/#companies')}>Entreprises</button><button>Conseils carrière</button></nav>
    <div className="header-actions">
      <LanguageSwitcher />
      {user && role ? <>
        <button className="link" onClick={async () => { await logout(); navigate('/') }}>{t({ fr: 'Déconnexion', en: 'Log out', ar: 'تسجيل الخروج' })}</button>
        <button className="btn small" onClick={() => navigate(homeOf(role))}>{t({ fr: 'Mon espace', en: 'My space', ar: 'مساحتي' })} <Icon name="arrow" size={16}/></button>
      </> : <>
        <button className="link" onClick={() => go('auth')}>Connexion</button>
        <button className="btn small" onClick={() => go('company')}>Espace entreprise <Icon name="arrow" size={16}/></button>
      </>}
    </div>
  </header>
}
