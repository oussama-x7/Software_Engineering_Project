import { Link } from 'react-router-dom'

export function Logo({ light = false }: { light?: boolean }) {
  return <Link to="/" className={`logo ${light ? 'light' : ''}`} aria-label="Hirina — accueil"><span className="logo-mark" aria-hidden="true"><svg viewBox="0 0 40 40"><rect className="logo-field" width="40" height="40" rx="11"/><path className="logo-letter" d="M9 10h7v7h8v-7h7v20h-7v-7h-8v7H9z"/><circle className="logo-accent" cx="31" cy="9" r="4.5"/></svg></span><b>Hirina</b></Link>
}
