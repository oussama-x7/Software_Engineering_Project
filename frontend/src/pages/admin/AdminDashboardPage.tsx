import { useState } from 'react'
import { Icon } from '../../components/ui/Icon'
import { Stat } from '../../components/shared/Stat'
import { CompanyReviewModal } from '../../components/admin/CompanyReviewModal'
import { useLanguage } from '../../context/LanguageContext'
import { adminApi } from '../../lib/endpoints'
import { errorMessage } from '../../lib/errors'
import { initials, number, relativeFr } from '../../lib/format'
import { useApi, useT } from '../../lib/hooks'
import type { ScreenKey } from '../../types'

const FILTERS = ['pending', 'verified', 'suspended', 'rejected', 'unverified'] as const

export function Admin({ go }: { go: (v: ScreenKey) => void }) {
  void go
  const { language } = useLanguage()
  const t = useT()
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('pending')
  const [reviewing, setReviewing] = useState<string | null>(null)

  const overview = useApi(() => adminApi.overview(), [])
  const queue = useApi(() => adminApi.companies({ status: filter, limit: 20, lang: language }), [filter, language])

  const label: Record<(typeof FILTERS)[number], string> = {
    pending: t({ fr: 'En attente', en: 'Pending', ar: 'قيد الانتظار' }),
    verified: t({ fr: 'Vérifiées', en: 'Verified', ar: 'موثّقة' }),
    suspended: t({ fr: 'Suspendues', en: 'Suspended', ar: 'موقوفة' }),
    rejected: t({ fr: 'Refusées', en: 'Rejected', ar: 'مرفوضة' }),
    unverified: t({ fr: 'Non vérifiées', en: 'Unverified', ar: 'غير موثّقة' }),
  }

  const o = overview.data
  const stats = o ? [
    { value: number(o.candidates), label: t({ fr: 'Candidats actifs', en: 'Active candidates', ar: 'المرشحون النشطون' }),
      note: t({ fr: `${o.applicationsLast30Days} candidatures (30 j)`, en: `${o.applicationsLast30Days} applications (30 d)`, ar: `${o.applicationsLast30Days} طلب (30 يوماً)` }) },
    { value: number(o.companies.total), label: t({ fr: 'Entreprises', en: 'Companies', ar: 'الشركات' }),
      note: t({ fr: `${o.companies.pending} à vérifier`, en: `${o.companies.pending} to review`, ar: `${o.companies.pending} بانتظار المراجعة` }) },
    { value: number(o.jobs.published), label: t({ fr: 'Offres publiées', en: 'Published jobs', ar: 'الوظائف المنشورة' }),
      note: t({ fr: `${o.jobs.flagged} signalées`, en: `${o.jobs.flagged} flagged`, ar: `${o.jobs.flagged} مُبلَّغ عنها` }) },
  ] : []

  const refresh = () => { overview.reload(); queue.reload() }

  return <main className="dash admin">
    <div className="dash-head">
      <div>
        <span className="kicker">ADMINISTRATION</span>
        <h1>{t({ fr: 'Pilotage de la plateforme', en: 'Platform overview', ar: 'إدارة المنصة' })}</h1>
        <p>{t({ fr: 'Surveillez la qualité et accompagnez les entreprises.', en: 'Monitor quality and support companies.', ar: 'راقب الجودة وادعم الشركات.' })}</p>
      </div>
      <button className="secondary" onClick={refresh}><Icon name="bell" /> {t({ fr: 'Actualiser', en: 'Refresh', ar: 'تحديث' })}</button>
    </div>

    {overview.error && <div className="form-error">{errorMessage(overview.error, language)}</div>}
    <div className="stats">{stats.map((s) => <Stat key={s.label} {...s} />)}</div>

    <section className="panel">
      <div className="section-head">
        <div>
          <span className="kicker">{t({ fr: 'ACTION REQUISE', en: 'ACTION REQUIRED', ar: 'إجراء مطلوب' })}</span>
          <h2>{t({ fr: 'File de vérification', en: 'Verification queue', ar: 'قائمة التوثيق' })}</h2>
        </div>
        <select value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} aria-label="filter">
          {FILTERS.map((f) => <option key={f} value={f}>{label[f]}</option>)}
        </select>
        <span className="queue">{queue.data ? `${queue.data.meta.total} · ${label[filter]}` : '…'}</span>
      </div>

      {queue.loading && <div className="page-loading" role="status">…</div>}
      {queue.error && <div className="state-box"><p>{errorMessage(queue.error, language)}</p><button className="secondary" onClick={queue.reload}>{t({ fr: 'Réessayer', en: 'Retry', ar: 'إعادة المحاولة' })}</button></div>}
      {queue.data && queue.data.items.length === 0 && <div className="state-box">{t({ fr: 'Aucune entreprise dans cette liste.', en: 'No companies in this list.', ar: 'لا توجد شركات في هذه القائمة.' })}</div>}

      <div className="table">
        {queue.data?.items.map((c) => <div className="table-row" key={c.id}>
          <div className="company-mark">{initials(c.name)}</div>
          <div className="cell-main"><b>{c.name}</b><small>{c.wilaya?.name ?? '—'} · {c.slug}</small></div>
          <small>{c.submittedAt ? t({ fr: `Dossier reçu ${relativeFr(c.submittedAt).toLowerCase()}`, en: `File received ${relativeFr(c.submittedAt).toLowerCase()}`, ar: `استُلم الملف ${relativeFr(c.submittedAt).toLowerCase()}` }) : '—'}</small>
          <span className={`status ${c.verificationStatus === 'verified' ? 'ok' : c.verificationStatus === 'pending' ? 'pending' : 'bad'}`}>{label[c.verificationStatus]}</span>
          <button className={c.verificationStatus === 'pending' ? 'btn small' : 'secondary small'} onClick={() => setReviewing(c.id)}>{t({ fr: 'Examiner', en: 'Review', ar: 'مراجعة' })}</button>
        </div>)}
      </div>
    </section>

    {reviewing && <CompanyReviewModal id={reviewing} onClose={() => setReviewing(null)} onDecided={() => { setReviewing(null); refresh() }} />}
  </main>
}
