import { Logo } from '../ui/Logo'
import { LanguageSwitcher } from '../ui/LanguageSwitcher'
import { Icon } from '../ui/Icon'
import type { ScreenKey } from '../../types'

export function Header({ go }: { go: (v: ScreenKey) => void }) {
  return <header className="header">
    <Logo />
    <nav><button onClick={() => go('search')}>Trouver un emploi</button><button onClick={() => go('portal')}>Entreprises</button><button>Conseils carrière</button></nav>
    <div className="header-actions">
      <LanguageSwitcher />
      <button className="link" onClick={() => go('auth')}>Connexion</button>
      <button className="btn small" onClick={() => go('company')}>Espace entreprise <Icon name="arrow" size={16}/></button>
    </div>
  </header>
}
