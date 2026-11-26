import { Logo } from '../../components/ui/Logo'
import { Icon } from '../../components/ui/Icon'
import { JobCard } from '../../components/jobs/JobCard'
import { jobs } from '../../data/mockData'
import type { ScreenKey } from '../../types'

export function Portal({ go }: { go: (v: ScreenKey) => void }) {
  return <div className="portal"><div className="portal-cover"><img src="https://images.unsplash.com/photo-1605692024639-04377ef2fd90?auto=format&fit=crop&w=1800&q=85" alt="Atlas Tech Alger"/><div className="portal-nav"><Logo light/><div><button>À propos</button><button>Nos offres</button><button>Culture</button><button className="portal-cta" onClick={()=>go('search')}>Voir les postes</button></div></div><div className="portal-title"><div className="big-mark portal-logo">AT</div><span className="verified light-badge"><Icon name="check" size={12}/> Vérifiée par Hirina</span><h1>La technologie,<br/>à l’échelle de l’Algérie.</h1><p>Nous construisons des produits numériques ambitieux, depuis Alger.</p></div></div>
    <section className="portal-about"><span className="kicker">NOTRE MISSION</span><div><h2>Créer ici.<br/>Rayonner partout.</h2><p>Atlas Tech réunit ingénieurs, designers et entrepreneurs autour d’une conviction : les meilleurs produits peuvent être imaginés en Algérie. Rejoignez une équipe exigeante, bienveillante et résolument tournée vers l’avenir.</p></div></section>
    <section className="portal-jobs"><div className="section-head"><div><span className="kicker">REJOIGNEZ-NOUS</span><h2>12 postes ouverts</h2></div><div className="mini-search"><Icon name="search"/><input placeholder="Rechercher un poste"/></div></div><div className="jobs-grid">{jobs.slice(0,3).map(j=><JobCard key={j.title} job={j} go={go}/>)}</div></section>
    <div className="powered">Propulsé par <Logo/></div>
  </div>
}
