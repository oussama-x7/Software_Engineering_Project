import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Header } from '../../components/shared/Header'
import { Icon } from '../../components/ui/Icon'
import { JobCard } from '../../components/jobs/JobCard'
import { useLanguage } from '../../context/LanguageContext'
import { jobsApi, reference } from '../../lib/endpoints'
import { errorMessage } from '../../lib/errors'
import { countLabel, EXPERIENCE, number, WORK_MODE } from '../../lib/format'
import { useApi, useT } from '../../lib/hooks'
import { toCardJob } from '../../lib/mappers'
import type { ScreenKey } from '../../types'

const PAGE_SIZE = 10
const SALARY_STEPS = [50000, 100000, 150000, 200000]

export function Search({ go }: { go: (v: ScreenKey) => void }) {
  const { language } = useLanguage()
  const t = useT()
  const [params, setParams] = useSearchParams()
  const [filterOpen, setFilterOpen] = useState(false)
  const q = params.get('q') ?? ''
  const [draft, setDraft] = useState(q)
  useEffect(() => setDraft(q), [q])

  const page = Math.max(1, Number(params.get('page') ?? 1) || 1)
  const get = (k: string) => params.get(k) ?? ''
  const setParam = (k: string, v: string) => {
    const p = new URLSearchParams(params)
    if (v) p.set(k, v); else p.delete(k)
    p.delete('page')
    setParams(p)
  }

  const wilayas = useApi(() => reference.wilayas(language), [language])
  const categories = useApi(() => reference.categories(language), [language])
  const contracts = useApi(() => reference.contractTypes(language), [language])
  const jobs = useApi(
    () => jobsApi.search({ q, wilayaId: get('wilayaId'), categoryId: get('categoryId'), contractTypeId: get('contractTypeId'), workMode: get('workMode'), experienceLevel: get('experienceLevel'), salaryMin: get('salaryMin'), page, limit: PAGE_SIZE, lang: language }),
    [params.toString(), language],
  )
  const total = jobs.data?.meta.total ?? 0
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const goPage = (n: number) => { const p = new URLSearchParams(params); p.set('page', String(n)); setParams(p); window.scrollTo(0, 0) }

  const all = <option value="">{t({ fr: 'Tous', en: 'All', ar: 'الكل' })}</option>

  return <><Header go={go}/><main className="page"><div className="search-title"><div><span className="kicker">{t({ fr: `${number(total)} OPPORTUNITÉS`, en: `${number(total)} OPPORTUNITIES`, ar: `${number(total)} فرصة` })}</span><h1>Trouvez votre prochain défi</h1></div><div className="inline-search"><Icon name="search"/><input value={draft} placeholder="Métier, compétence ou entreprise" onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && setParam('q', draft.trim())}/><button className="btn" onClick={() => setParam('q', draft.trim())}>Rechercher</button></div></div>
    <button className="mobile-filter" onClick={() => setFilterOpen(!filterOpen)}><Icon name="filter"/> Afficher les filtres</button>
    <div className="results-layout"><aside className={filterOpen ? 'filters open' : 'filters'}>
      <div className="filter-head"><b>Filtres</b><button onClick={() => { setParams(new URLSearchParams()); setDraft('') }}>Réinitialiser</button></div>
      <div className="filter-group"><label>Wilaya</label><select value={get('wilayaId')} onChange={(e) => setParam('wilayaId', e.target.value)}>{all}{wilayas.data?.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select></div>
      <div className="filter-group"><label>Catégorie</label><select value={get('categoryId')} onChange={(e) => setParam('categoryId', e.target.value)}>{all}{categories.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
      <div className="filter-group"><label>Type de contrat</label>{contracts.data?.map((c) => <span key={c.id}><input type="checkbox" checked={get('contractTypeId') === String(c.id)} onChange={(e) => setParam('contractTypeId', e.target.checked ? String(c.id) : '')}/>{c.name}</span>)}</div>
      <div className="filter-group"><label>Mode de travail</label><select value={get('workMode')} onChange={(e) => setParam('workMode', e.target.value)}>{all}{Object.entries(WORK_MODE).map(([k, v]) => <option key={k} value={k}>{v[language]}</option>)}</select></div>
      <div className="filter-group"><label>Expérience</label><select value={get('experienceLevel')} onChange={(e) => setParam('experienceLevel', e.target.value)}>{all}{Object.entries(EXPERIENCE).map(([k, v]) => <option key={k} value={k}>{v[language]}</option>)}</select></div>
      <div className="filter-group"><label>Salaire mensuel</label><select value={get('salaryMin')} onChange={(e) => setParam('salaryMin', e.target.value)}>{all}{SALARY_STEPS.map((n) => <option key={n} value={n}>{number(n)} DA +</option>)}</select></div>
    </aside>
      <section className="results">
        <div className="results-head"><p><b>{countLabel(total, language, 'offers')}</b> {t({ fr: 'correspondent à votre recherche', en: 'match your search', ar: 'تطابق بحثك' })}</p></div>
        {jobs.loading && !jobs.data && <div className="page-loading" role="status">…</div>}
        {jobs.error && <div className="state-box" role="alert">{errorMessage(jobs.error, language)}<br/><button className="secondary small" onClick={jobs.reload}>{t({ fr: 'Réessayer', en: 'Retry', ar: 'إعادة المحاولة' })}</button></div>}
        {jobs.data?.items.map((j) => <JobCard key={j.id} job={toCardJob(j, language)} go={go} compact/>)}
        {jobs.data && jobs.data.items.length === 0 && <div className="state-box">{t({ fr: 'Aucune offre ne correspond. Essayez d’élargir vos filtres.', en: 'No jobs match. Try widening your filters.', ar: 'لا توجد وظائف مطابقة. جرّب توسيع المرشحات.' })}</div>}
        {pages > 1 && <div className="pager"><button className="secondary small" disabled={page <= 1} onClick={() => goPage(page - 1)}>← {t({ fr: 'Précédent', en: 'Previous', ar: 'السابق' })}</button><span>{page} / {pages}</span><button className="secondary small" disabled={page >= pages} onClick={() => goPage(page + 1)}>{t({ fr: 'Suivant', en: 'Next', ar: 'التالي' })} →</button></div>}
      </section>
    </div></main></>
}
