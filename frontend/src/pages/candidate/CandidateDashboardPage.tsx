import { Icon } from '../../components/ui/Icon'
import { Stat } from '../../components/shared/Stat'
import { ApplicationRow } from '../../components/applications/ApplicationRow'
import { candidateApplications, candidateDashboardStats, upcomingInterview } from '../../data/mockData'
import type { ScreenKey } from '../../types'

export function Candidate({ go }: { go: (v:ScreenKey)=>void }) {
  return <main className="dash"><div className="dash-head"><div><span className="kicker">MARDI 24 JUIN</span><h1>Bonjour Nadia,</h1><p>Vous avez 2 candidatures qui avancent.</p></div><button className="btn" onClick={()=>go('search')}>Découvrir des offres</button></div>
    <div className="stats">{candidateDashboardStats.map(stat => <Stat key={stat.label} {...stat} />)}</div>
    <section className="panel"><div className="section-head"><div><span className="kicker">SUIVI</span><h2>Mes candidatures</h2></div><button className="text-btn">Tout afficher <Icon name="arrow" size={17}/></button></div>
      <div className="table">{candidateApplications.map(application => <ApplicationRow key={application.title} application={application} />)}</div>
    </section><section className="interview"><div className="date-card"><b>{upcomingInterview.day}</b><span>{upcomingInterview.month}</span></div><div><span className="kicker">PROCHAIN ENTRETIEN</span><h3>{upcomingInterview.title}</h3><p>{upcomingInterview.details}</p></div><button className="secondary">Proposer un autre horaire</button><button className="btn">Confirmer</button></section>
  </main>
}
