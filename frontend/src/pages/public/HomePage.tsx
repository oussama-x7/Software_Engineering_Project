import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Header } from '../../components/shared/Header'
import { Icon } from '../../components/ui/Icon'
import { JobCard } from '../../components/jobs/JobCard'
import { Footer } from '../../components/ui/Footer'
import { useLanguage } from '../../context/LanguageContext'
import { jobsApi, publicApi, reference } from '../../lib/endpoints'
import { errorMessage } from '../../lib/errors'
import { compact, countLabel, initials, number } from '../../lib/format'
import { useApi, useT } from '../../lib/hooks'
import { toCardJob } from '../../lib/mappers'
import type { ScreenKey } from '../../types'

export function Home({ go }: { go: (v: ScreenKey) => void }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { language } = useLanguage()
  const t = useT()
  const [q, setQ] = useState('')
  const [wilayaId, setWilayaId] = useState('')

  const stats = useApi(() => publicApi.stats(), [])
  const featured = useApi(() => publicApi.featured(language, 3), [language])
  const latest = useApi(() => jobsApi.search({ limit: 4, lang: language }), [language])
  const wilayas = useApi(() => reference.wilayas(language), [language])
  const categories = useApi(() => reference.categories(language), [language])

  const firstError = [stats, featured, latest].find((s) => s.error)?.error
  const s = stats.data
  const metrics = [
    { value: s ? number(s.verifiedCompanies) : '—', label: 'Entreprises vérifiées' },
    { value: s ? number(s.wilayasCovered) : '—', label: 'Wilayas couvertes' },
    { value: s ? compact(s.hiredCandidates) : '—', label: 'Candidats recrutés' },
  ]

  useEffect(() => {
    if (location.hash === '#companies') document.getElementById('companies')?.scrollIntoView({ behavior: 'smooth' })
  }, [location.hash, featured.data])

  const search = (extra: Record<string, string> = {}) => {
    const p = new URLSearchParams()
    if (q.trim()) p.set('q', q.trim())
    if (wilayaId) p.set('wilayaId', wilayaId)
    for (const [k, v] of Object.entries(extra)) p.set(k, v)
    navigate(`/jobs${p.toString() ? `?${p}` : ''}`)
  }

  return <div><Header go={go}/>
    <main>
      {firstError && <div className="form-error" role="alert" style={{ margin: '16px auto', maxWidth: 900 }}>{errorMessage(firstError, language)}</div>}
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow">L’emploi algérien, réinventé</div>
          <h1>Votre talent.<br/><em>Leur prochaine réussite.</em></h1>
          <p>Découvrez les opportunités des entreprises les plus ambitieuses d’Algérie, réunies sur une seule plateforme.</p>
          <div className="search-box">
            <label><Icon name="search"/><input placeholder="Métier, compétence ou entreprise" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && search()}/></label>
            <label><Icon name="pin"/><select value={wilayaId} onChange={(e) => setWilayaId(e.target.value)}><option value="">Wilaya</option>{wilayas.data?.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select></label>
            <button className="btn" onClick={() => search()}>Rechercher</button>
          </div>
          <div className="chips"><span>Populaire</span>{categories.data?.slice(0, 4).map((c) => <button key={c.id} onClick={() => search({ categoryId: String(c.id) })}>{c.name}</button>)}</div>
        </div>
        <div className="hero-art">
          <img src="https://images.unsplash.com/photo-1605692024639-04377ef2fd90?auto=format&fit=crop&w=1000&q=85" alt="Architecture contemporaine en Algérie"/>
          <div className="floating-card"><span className="pulse"/><div><b>{s ? countLabel(s.openJobs, language, 'active') : '…'}</b><small>Partout en Algérie</small></div></div>
          <div className="gold-orbit">H</div>
        </div>
      </section>
      <section className="trust-strip">{metrics.map((m) => <div key={m.label}><b>{m.value}</b><span>{m.label}</span></div>)}<p>Une candidature. <strong>Des possibilités infinies.</strong></p></section>

      <section className="section companies" id="companies">
        <div className="section-head"><div><span className="kicker">ILS RECRUTENT</span><h2>Des entreprises qui avancent</h2></div></div>
        <div className="company-grid">
          {featured.data?.map((c, i) => <button className="company-card" key={c.slug} onClick={() => navigate(`/company/${c.slug}`)}><div className={`big-mark m${i % 3}`}>{c.logoUrl ? <img src={c.logoUrl} alt=""/> : initials(c.name)}</div><div><div className="verified"><Icon name="check" size={12}/> Entreprise vérifiée</div><h3>{c.name}</h3><p>{[c.industry?.name, c.wilaya?.name].filter(Boolean).join(' · ')}</p><b>{countLabel(c.openJobs, language, 'offers')} <Icon name="arrow" size={16}/></b></div></button>)}
        </div>
        {featured.data?.length === 0 && <div className="state-box">{t({ fr: 'Aucune entreprise à afficher pour le moment.', en: 'No companies to show yet.', ar: 'لا توجد شركات لعرضها حالياً.' })}</div>}
      </section>

      <section className="section jobs-section"><div className="section-head"><div><span className="kicker">NOUVELLES OPPORTUNITÉS</span><h2>Les dernières offres</h2></div><button className="text-btn" onClick={() => go('search')}>{s ? t({ fr: `Explorer ${number(s.openJobs)} offres`, en: `Explore ${number(s.openJobs)} jobs`, ar: `استكشف ${number(s.openJobs)} وظيفة` }) : t({ fr: 'Explorer les offres', en: 'Explore jobs', ar: 'استكشف الوظائف' })} <Icon name="arrow" size={18}/></button></div>
        <div className="jobs-grid">{latest.data?.items.map((j) => <JobCard key={j.id} job={toCardJob(j, language)} go={go}/>)}</div>
        {latest.data?.items.length === 0 && <div className="state-box">{t({ fr: 'Aucune offre publiée pour le moment.', en: 'No jobs published yet.', ar: 'لا توجد وظائف منشورة حالياً.' })}</div>}
      </section>
    </main>
    <Footer/>
  </div>
}
