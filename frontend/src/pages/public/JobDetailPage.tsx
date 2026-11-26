import { useState } from 'react'
import { Header } from '../../components/shared/Header'
import { Icon } from '../../components/ui/Icon'
import { ApplicationModal } from '../../components/applications/ApplicationModal'
import { useAuth } from '../../context/AuthContext'
import type { ScreenKey } from '../../types'

export function JobDetail({ go }: { go: (v: ScreenKey) => void }) {
  const [showApplication, setShowApplication] = useState(false)
  const [showToast, setShowToast] = useState(false)
  const { setRole } = useAuth()
  const confirmApplication = () => {
    setRole('candidate')
    setShowApplication(false)
    setShowToast(true)
    window.setTimeout(() => {
      setShowToast(false)
      go('candidate')
    }, 1400)
  }
  const apply = () => setShowApplication(true)

  return <><Header go={go}/><main className="page detail-page"><button className="back" onClick={()=>go('search')}>← Retour aux offres</button>
    <section className="job-hero"><div className="big-mark m0">AT</div><div><div className="verified"><Icon name="check" size={12}/> Entreprise vérifiée</div><h1>Développeur Full-Stack</h1><button className="company-link" onClick={()=>go('portal')}>Atlas Tech Alger · Voir le portail de l’entreprise →</button></div><button className="btn apply-top" onClick={apply}>Postuler maintenant</button></section>
    <div className="facts"><span><Icon name="pin"/>Alger, Hydra</span><span><Icon name="brief"/>CDI · Hybride</span><span>↗ 3–5 ans</span><span>120 000 – 160 000 DA / mois</span></div>
    <div className="detail-grid"><article className="prose"><h2>Construisez les produits numériques de demain</h2><p>Atlas Tech recherche un développeur Full-Stack pour rejoindre son équipe produit à Alger. Vous concevrez des expériences rapides, accessibles et utiles à des milliers d’utilisateurs.</p><h3>Votre mission</h3><ul><li>Concevoir des interfaces React robustes et élégantes</li><li>Développer et documenter des API performantes</li><li>Collaborer avec les équipes produit et design</li></ul><h3>Ce que nous recherchons</h3><div className="skill-list"><span>React</span><span>TypeScript</span><span>Node.js</span><span>PostgreSQL</span></div><h3>Avantages</h3><p>Assurance santé, budget formation, horaires flexibles et deux jours de télétravail par semaine.</p></article>
    <aside className="apply-card"><span className="kicker">CANDIDATURE RAPIDE</span><h3>Ce poste vous ressemble ?</h3><p>Votre profil Atlas sera transmis avec le CV de votre choix.</p><button className="btn wide" onClick={apply}>Postuler</button><button className="secondary wide">Sauvegarder l’offre</button><small>Publiée le 18 juin 2025</small></aside></div>
  </main>{showApplication&&<ApplicationModal onClose={()=>setShowApplication(false)} onSubmit={confirmApplication}/ >}{showToast&&<div className="toast"><span><Icon name="check"/></span><div><b>Candidature envoyée</b><small>Bonne chance, Nadia !</small></div></div>}</>
}
