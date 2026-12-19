import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLanguage } from '../../context/LanguageContext'
import { companyApi, reference } from '../../lib/endpoints'
import { errorMessage } from '../../lib/errors'
import { EXPERIENCE, initials, WORK_MODE, type Tri } from '../../lib/format'
import { useApi, useT } from '../../lib/hooks'
import type { ApiOwnJob } from '../../lib/api-types'

const STATUS: Record<ApiOwnJob['status'], { label: Tri; cls: string }> = {
  draft: { label: { fr: 'Brouillon', en: 'Draft', ar: 'مسودة' }, cls: 'muted' },
  published: { label: { fr: 'Publiée', en: 'Published', ar: 'منشورة' }, cls: 'ok' },
  closed: { label: { fr: 'Clôturée', en: 'Closed', ar: 'مغلقة' }, cls: 'muted' },
  expired: { label: { fr: 'Expirée', en: 'Expired', ar: 'منتهية' }, cls: 'muted' },
  archived: { label: { fr: 'Archivée', en: 'Archived', ar: 'مؤرشفة' }, cls: 'muted' },
  removed_by_admin: { label: { fr: 'Retirée', en: 'Removed', ar: 'محذوفة' }, cls: 'bad' },
}

const EMPTY = {
  title: '', description: '', categoryId: '', contractTypeId: '', wilayaId: '', workMode: 'onsite', experienceLevel: '',
  salaryMin: '', salaryMax: '', salaryVisible: false,
}

function JobForm({ onClose, onSaved }: { onClose: () => void; onSaved: (warning?: string) => void }) {
  const { language } = useLanguage()
  const t = useT()
  const categories = useApi(() => reference.categories(language), [language])
  const contracts = useApi(() => reference.contractTypes(language), [language])
  const wilayas = useApi(() => reference.wilayas(language), [language])
  const [f, setF] = useState(EMPTY)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const set = (k: keyof typeof EMPTY) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }))
  const num = (v: string) => (v === '' ? null : Number(v))

  const save = async (publish: boolean) => {
    setBusy(true); setError(null)
    let created: ApiOwnJob
    try {
      created = await companyApi.createJob({
        title: f.title.trim(), description: f.description.trim(),
        categoryId: num(f.categoryId), contractTypeId: num(f.contractTypeId), wilayaId: num(f.wilayaId),
        workMode: f.workMode, experienceLevel: f.experienceLevel || null,
        salaryMin: num(f.salaryMin), salaryMax: num(f.salaryMax), salaryVisible: f.salaryVisible, language,
      })
    } catch (e) { setBusy(false); return setError(errorMessage(e, language)) }
    // The draft exists now. If publishing fails (e.g. company not verified yet) keep the draft and tell the user why.
    if (publish) {
      try { await companyApi.publishJob(created.id) }
      catch (e) { setBusy(false); return onSaved(t({ fr: 'Brouillon enregistré, mais non publié : ', en: 'Draft saved, but not published: ', ar: 'تم حفظ المسودة لكن لم تُنشر: ' }) + errorMessage(e, language)) }
    }
    setBusy(false)
    onSaved()
  }

  return <div className="modal-wrap" onMouseDown={onClose}>
    <div className="modal wide-modal" onMouseDown={(e) => e.stopPropagation()}>
      <button className="close" onClick={onClose} aria-label="Close">×</button>
      <span className="kicker">{t({ fr: 'NOUVELLE OFFRE', en: 'NEW JOB', ar: 'وظيفة جديدة' })}</span>
      <h2>{t({ fr: 'Créer une offre d’emploi', en: 'Create a job', ar: 'إنشاء وظيفة' })}</h2>
      <label className="block">{t({ fr: 'Intitulé du poste', en: 'Job title', ar: 'المسمى الوظيفي' })}
        <input value={f.title} onChange={set('title')} maxLength={160} />
      </label>
      <label className="block">{t({ fr: 'Description (30 caractères minimum pour publier)', en: 'Description (at least 30 characters to publish)', ar: 'الوصف (30 حرفاً على الأقل للنشر)' })}
        <textarea value={f.description} onChange={set('description')} maxLength={20000} style={{ height: 130 }} />
      </label>
      <div className="form-grid">
        <label className="block">{t({ fr: 'Catégorie', en: 'Category', ar: 'الفئة' })}
          <select value={f.categoryId} onChange={set('categoryId')}><option value="">—</option>{categories.data?.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
        </label>
        <label className="block">{t({ fr: 'Type de contrat', en: 'Contract type', ar: 'نوع العقد' })}
          <select value={f.contractTypeId} onChange={set('contractTypeId')}><option value="">—</option>{contracts.data?.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
        </label>
        <label className="block">{t({ fr: 'Wilaya', en: 'Wilaya', ar: 'الولاية' })}
          <select value={f.wilayaId} onChange={set('wilayaId')}><option value="">—</option>{wilayas.data?.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
        </label>
        <label className="block">{t({ fr: 'Mode de travail', en: 'Work mode', ar: 'نمط العمل' })}
          <select value={f.workMode} onChange={set('workMode')}>{Object.entries(WORK_MODE).map(([k, v]) => <option key={k} value={k}>{v[language]}</option>)}</select>
        </label>
        <label className="block">{t({ fr: 'Expérience', en: 'Experience', ar: 'الخبرة' })}
          <select value={f.experienceLevel} onChange={set('experienceLevel')}><option value="">—</option>{Object.entries(EXPERIENCE).map(([k, v]) => <option key={k} value={k}>{v[language]}</option>)}</select>
        </label>
        <span />
        <label className="block">{t({ fr: 'Salaire min. (DA / mois)', en: 'Min. salary (DZD / month)', ar: 'الحد الأدنى للراتب (دج/شهر)' })}
          <input type="number" min={0} value={f.salaryMin} onChange={set('salaryMin')} />
        </label>
        <label className="block">{t({ fr: 'Salaire max. (DA / mois)', en: 'Max. salary (DZD / month)', ar: 'الحد الأقصى للراتب (دج/شهر)' })}
          <input type="number" min={0} value={f.salaryMax} onChange={set('salaryMax')} />
        </label>
      </div>
      <label className="check-line"><input type="checkbox" checked={f.salaryVisible} onChange={(e) => setF((x) => ({ ...x, salaryVisible: e.target.checked }))} /> {t({ fr: 'Afficher le salaire sur l’offre', en: 'Show the salary on the job', ar: 'إظهار الراتب في الإعلان' })}</label>
      {error && <div className="form-error">{error}</div>}
      <div className="modal-actions">
        <button className="secondary" disabled={busy || f.title.trim().length < 3 || !f.description.trim()} onClick={() => save(false)}>{t({ fr: 'Enregistrer en brouillon', en: 'Save as draft', ar: 'حفظ كمسودة' })}</button>
        <button className="btn" disabled={busy || f.title.trim().length < 3 || !f.description.trim()} onClick={() => save(true)}>{t({ fr: 'Enregistrer et publier', en: 'Save and publish', ar: 'حفظ ونشر' })}</button>
      </div>
    </div>
  </div>
}

export function CompanyJobs() {
  const navigate = useNavigate()
  const { language } = useLanguage()
  const t = useT()
  const jobs = useApi(() => companyApi.jobs({ limit: 50 }), [])
  const [creating, setCreating] = useState(false)
  const [message, setMessage] = useState<{ kind: 'error' | 'info'; text: string } | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const act = async (job: ApiOwnJob, action: 'publish' | 'close') => {
    setBusyId(job.id); setMessage(null)
    try { await (action === 'publish' ? companyApi.publishJob(job.id) : companyApi.closeJob(job.id)); jobs.reload() }
    catch (e) { setMessage({ kind: 'error', text: errorMessage(e, language) }) }
    finally { setBusyId(null) }
  }

  return <main className="dash">
    <div className="dash-head">
      <div>
        <span className="kicker">{t({ fr: 'RECRUTEMENT', en: 'RECRUITMENT', ar: 'التوظيف' })}</span>
        <h1>{t({ fr: 'Offres d’emploi', en: 'Job offers', ar: 'عروض العمل' })}</h1>
        <p>{t({ fr: 'Créez, publiez et suivez vos offres.', en: 'Create, publish and track your jobs.', ar: 'أنشئ وظائفك وانشرها وتابعها.' })}</p>
      </div>
      <button className="btn" onClick={() => setCreating(true)}>+ {t({ fr: 'Créer une offre', en: 'Create a job', ar: 'إنشاء وظيفة' })}</button>
    </div>
    {message && <div className={message.kind === 'error' ? 'form-error' : 'form-info'}>{message.text}</div>}
    {jobs.loading && <div className="page-loading" role="status">…</div>}
    {jobs.error && <div className="state-box"><p>{errorMessage(jobs.error, language)}</p><button className="secondary" onClick={jobs.reload}>{t({ fr: 'Réessayer', en: 'Retry', ar: 'إعادة المحاولة' })}</button></div>}
    {jobs.data && jobs.data.items.length === 0 && <div className="state-box">{t({ fr: 'Aucune offre pour le moment. Créez la première.', en: 'No jobs yet. Create your first one.', ar: 'لا توجد وظائف بعد. أنشئ أول وظيفة.' })}</div>}

    <section className="panel"><div className="table">
      {jobs.data?.items.map((j) => <div className="table-row has-actions" key={j.id}>
        <div className="company-mark">{initials(j.title)}</div>
        <div className="cell-main"><b>{j.title}</b><small>{[j.wilaya, WORK_MODE[j.workMode]?.[language]].filter(Boolean).join(' · ')}</small></div>
        <span className={`status ${STATUS[j.status].cls}`}>{STATUS[j.status].label[language]}</span>
        <small>{t({ fr: `${j.applicationsCount ?? 0} candidature(s)`, en: `${j.applicationsCount ?? 0} application(s)`, ar: `${j.applicationsCount ?? 0} طلب` })}</small>
        <div className="row-actions">
          {['draft', 'closed', 'expired'].includes(j.status) && <button className="btn small" disabled={busyId === j.id} onClick={() => act(j, 'publish')}>{t({ fr: 'Publier', en: 'Publish', ar: 'نشر' })}</button>}
          {j.status === 'published' && <button className="secondary small" disabled={busyId === j.id} onClick={() => act(j, 'close')}>{t({ fr: 'Clôturer', en: 'Close', ar: 'إغلاق' })}</button>}
          <button className="secondary small" onClick={() => navigate(`/company-admin/pipeline?jobId=${j.id}`)}>{t({ fr: 'Candidats', en: 'Candidates', ar: 'المرشحون' })}</button>
        </div>
      </div>)}
    </div></section>

    {creating && <JobForm onClose={() => setCreating(false)} onSaved={(warning) => { setCreating(false); setMessage(warning ? { kind: 'error', text: warning } : { kind: 'info', text: t({ fr: 'Offre enregistrée.', en: 'Job saved.', ar: 'تم حفظ الوظيفة.' }) }); jobs.reload() }} />}
  </main>
}
