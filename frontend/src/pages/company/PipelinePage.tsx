import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Logo } from '../../components/ui/Logo'
import { ApplicationDrawer } from '../../components/applications/ApplicationDrawer'
import { useLanguage } from '../../context/LanguageContext'
import { applicationsApi, companyApi } from '../../lib/endpoints'
import { errorMessage } from '../../lib/errors'
import { initials, relativeFr } from '../../lib/format'
import { useApi, useT } from '../../lib/hooks'
import type { ScreenKey } from '../../types'

export function Pipeline({ go }: { go: (v: ScreenKey) => void }) {
  const { language } = useLanguage()
  const t = useT()
  const [params, setParams] = useSearchParams()
  const jobId = params.get('jobId') ?? ''
  const [selected, setSelected] = useState<string | null>(null)

  const jobs = useApi(() => companyApi.jobs({ limit: 100 }), [])
  const board = useApi(() => applicationsApi.pipeline(jobId || undefined, language), [jobId, language])

  const columns = board.data ?? []
  const total = columns.reduce((n, c) => n + c.applications.length, 0)
  const statusNames = Object.fromEntries(columns.map((c) => [c.status.code, c.status.name]))
  const jobTitle = jobs.data?.items.find((j) => j.id === jobId)?.title

  const pickJob = (id: string) => setParams(id ? { jobId: id } : {})

  return <div className="pipeline-page">
    <div className="pipe-top">
      <Logo />
      <div>
        <h1>Pipeline · {jobTitle ?? t({ fr: 'Toutes les offres', en: 'All jobs', ar: 'كل الوظائف' })}</h1>
        <p>{t({ fr: `${total} candidats`, en: `${total} candidates`, ar: `${total} مرشح` })}</p>
      </div>
      <select value={jobId} onChange={(e) => pickJob(e.target.value)} aria-label="job">
        <option value="">{t({ fr: 'Toutes les offres', en: 'All jobs', ar: 'كل الوظائف' })}</option>
        {jobs.data?.items.map((j) => <option key={j.id} value={j.id}>{j.title}</option>)}
      </select>
      <button className="secondary" onClick={() => go('company')}>← {t({ fr: 'Tableau de bord', en: 'Dashboard', ar: 'لوحة التحكم' })}</button>
    </div>

    {board.loading && <div className="page-loading" role="status">…</div>}
    {board.error && <div className="state-box"><p>{errorMessage(board.error, language)}</p><button className="secondary" onClick={board.reload}>{t({ fr: 'Réessayer', en: 'Retry', ar: 'إعادة المحاولة' })}</button></div>}

    {board.data && <div className="kanban" style={{ ['--cols' as string]: columns.length }}>
      {columns.map((col) => <section className="kan-col" key={col.status.code}>
        <header><b>{col.status.name}</b><span>{col.applications.length}</span></header>
        {col.applications.map((a) => <button className="candidate-card" key={a.id} onClick={() => setSelected(a.id)}>
          <div className="person">
            <div className="avatar">{initials(a.candidate.name ?? '')}</div>
            <div><b>{a.candidate.name ?? '—'}</b><small>{a.job.title}</small></div>
          </div>
          <div className="rating">{a.rating ? '★'.repeat(a.rating) : '☆'}<span> {relativeFr(a.submittedAt)}</span></div>
        </button>)}
      </section>)}
    </div>}

    {board.data && total === 0 && <div className="state-box">{t({ fr: 'Aucune candidature pour le moment.', en: 'No applications yet.', ar: 'لا توجد طلبات بعد.' })}</div>}

    {selected && <ApplicationDrawer id={selected} statusNames={statusNames} onClose={() => setSelected(null)} onChanged={board.reload} />}
  </div>
}
