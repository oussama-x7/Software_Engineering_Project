import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Logo } from '../../components/ui/Logo'
import { Icon } from '../../components/ui/Icon'
import { JobCard } from '../../components/jobs/JobCard'
import { useLanguage } from '../../context/LanguageContext'
import { publicApi } from '../../lib/endpoints'
import { errorMessage } from '../../lib/errors'
import { initials, countLabel } from '../../lib/format'
import { useApi, useT } from '../../lib/hooks'
import { toCardJob } from '../../lib/mappers'
import type { ScreenKey } from '../../types'

export function Portal({ go }: { go: (v: ScreenKey) => void }) {
  const { slug = '' } = useParams()
  const { language } = useLanguage()
  const t = useT()
  const [search, setSearch] = useState('')
  const portal = useApi(() => publicApi.portal(slug, language), [slug, language])
  const jobs = useApi(() => publicApi.portalJobs(slug, language, 12), [slug, language])

  if (portal.loading && !portal.data) return <div className="page-loading" role="status">…</div>
  if (portal.error || !portal.data) return <div className="state-box" role="alert">{portal.error ? errorMessage(portal.error, language) : ''}<br/><button className="secondary small" onClick={() => go('home')}>← {t({ fr: 'Accueil', en: 'Home', ar: 'الرئيسية' })}</button></div>

  const { company, branding } = portal.data
  const color = branding.primaryColor
  const visible = (jobs.data?.items ?? []).filter((j) => j.title.toLowerCase().includes(search.trim().toLowerCase()))
  const tagline = branding.tagline ?? company.name

  return <div className="portal"><div className="portal-cover" style={{ background: color }}>{branding.coverUrl && <img src={branding.coverUrl} alt={company.name}/>}<div className="portal-nav"><Logo light/><div><button>À propos</button><button onClick={() => document.getElementById('portal-jobs')?.scrollIntoView({ behavior: 'smooth' })}>Nos offres</button><button className="portal-cta" style={{ background: color }} onClick={() => document.getElementById('portal-jobs')?.scrollIntoView({ behavior: 'smooth' })}>Voir les postes</button></div></div><div className="portal-title"><div className="big-mark portal-logo">{branding.logoUrl ? <img src={branding.logoUrl} alt=""/> : initials(company.name)}</div><span className="verified light-badge"><Icon name="check" size={12}/> Vérifiée par Hirina</span><h1>{tagline}</h1>{branding.introText && <p>{branding.introText}</p>}</div></div>
    {company.description && <section className="portal-about"><span className="kicker">NOTRE MISSION</span><div><h2>{company.name}</h2><p className="pre-line">{company.description}</p></div></section>}
    <section className="portal-jobs" id="portal-jobs"><div className="section-head"><div><span className="kicker">REJOIGNEZ-NOUS</span><h2>{countLabel(portal.data.openJobsCount, language, 'offers')}</h2></div><div className="mini-search"><Icon name="search"/><input placeholder="Rechercher un poste" value={search} onChange={(e) => setSearch(e.target.value)}/></div></div>
      <div className="jobs-grid">{visible.map((j) => <JobCard key={j.id} job={toCardJob(j, language)} go={go}/>)}</div>
      {jobs.data && visible.length === 0 && <div className="state-box">{t({ fr: 'Aucune offre ouverte pour le moment.', en: 'No open positions right now.', ar: 'لا توجد وظائف مفتوحة حالياً.' })}</div>}
    </section>
    <div className="powered">Propulsé par <Logo/></div>
  </div>
}
