import { Header } from '../../components/shared/Header'
import { Icon } from '../../components/ui/Icon'
import { JobCard } from '../../components/jobs/JobCard'
import { Footer } from '../../components/ui/Footer'
import { featuredCompanies, jobs, popularCategories, platformMetrics, wilayas } from '../../data/mockData'
import type { ScreenKey } from '../../types'

export function Home({ go }: { go: (v: ScreenKey) => void }) {
  return <div><Header go={go}/>
    <main>
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow">L’emploi algérien, réinventé</div>
          <h1>Votre talent.<br/><em>Leur prochaine réussite.</em></h1>
          <p>Découvrez les opportunités des entreprises les plus ambitieuses d’Algérie, réunies sur une seule plateforme.</p>
          <div className="search-box">
            <label><Icon name="search"/><input placeholder="Métier, compétence ou entreprise"/></label>
            <label><Icon name="pin"/><select defaultValue=""><option value="" disabled>Wilaya</option>{wilayas.map(wilaya => <option key={wilaya}>{wilaya}</option>)}</select></label>
            <button className="btn" onClick={() => go('search')}>Rechercher</button>
          </div>
          <div className="chips"><span>Populaire</span>{popularCategories.map(x => <button key={x} onClick={() => go('search')}>{x}</button>)}</div>
        </div>
        <div className="hero-art">
          <img src="https://images.unsplash.com/photo-1605692024639-04377ef2fd90?auto=format&fit=crop&w=1000&q=85" alt="Architecture contemporaine en Algérie"/>
          <div className="floating-card"><span className="pulse"/><div><b>2 480 offres actives</b><small>Partout en Algérie</small></div></div>
          <div className="gold-orbit">H</div>
        </div>
      </section>
      <section className="trust-strip">{platformMetrics.map(metric => <div key={metric.label}><b>{metric.value}</b><span>{metric.label}</span></div>)}<p>Une candidature. <strong>Des possibilités infinies.</strong></p></section>
      <section className="section companies">
        <div className="section-head"><div><span className="kicker">ILS RECRUTENT</span><h2>Des entreprises qui avancent</h2></div><button className="text-btn" onClick={() => go('portal')}>Voir toutes <Icon name="arrow" size={18}/></button></div>
        <div className="company-grid">
          {featuredCompanies.map((company,i)=><button className="company-card" key={company.mark} onClick={() => go('portal')}><div className={`big-mark m${i}`}>{company.mark}</div><div><div className="verified"><Icon name="check" size={12}/> Entreprise vérifiée</div><h3>{company.name}</h3><p>{company.sector}</p><b>{company.openings} <Icon name="arrow" size={16}/></b></div></button>)}
        </div>
      </section>
      <section className="section jobs-section"><div className="section-head"><div><span className="kicker">NOUVELLES OPPORTUNITÉS</span><h2>Les dernières offres</h2></div><button className="text-btn" onClick={() => go('search')}>Explorer 2 480 offres <Icon name="arrow" size={18}/></button></div><div className="jobs-grid">{jobs.map(j=><JobCard key={j.title} job={j} go={go}/>)}</div></section>
    </main>
    <Footer/>
  </div>
}
