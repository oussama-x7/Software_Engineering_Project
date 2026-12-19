import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Icon } from '../../components/ui/Icon'
import { Stat } from '../../components/shared/Stat'
import { useAuth } from '../../context/AuthContext'
import { useLanguage } from '../../context/LanguageContext'
import { companyApi, reference } from '../../lib/endpoints'
import { errorMessage } from '../../lib/errors'
import { relativeFr } from '../../lib/format'
import { useApi, useT } from '../../lib/hooks'
import type { CompanyDashboard } from '../../lib/api-types'
import type { ScreenKey } from '../../types'

const pad = (n: number) => String(n).padStart(2, '0')

/** Shown while the company is not verified: upload the legal documents, then send the file to the admins. */
function VerificationPanel({ onSent }: { onSent: () => void }) {
  const { language } = useLanguage()
  const t = useT()
  const fileRef = useRef<HTMLInputElement>(null)
  const [type, setType] = useState('commercial_register')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const send = async () => {
    const file = fileRef.current?.files?.[0]
    if (!file) return setError(t({ fr: 'Choisissez un document (PDF, JPG ou PNG).', en: 'Choose a document (PDF, JPG or PNG).', ar: 'اختر وثيقة (PDF أو JPG أو PNG).' }))
    setBusy(true); setError(null)
    try {
      await companyApi.uploadDocument(type, file)
      await companyApi.submitVerification()
      onSent()
    } catch (e) {
      setError(errorMessage(e, language))
    } finally {
      setBusy(false)
    }
  }

  return <div className="verify-box">
    <b>{t({ fr: 'Envoyez vos documents pour être vérifié', en: 'Send your documents to get verified', ar: 'أرسل وثائقك للتوثيق' })}</b>
    <div className="form-grid">
      <label className="block">{t({ fr: 'Type de document', en: 'Document type', ar: 'نوع الوثيقة' })}
        <select value={type} onChange={(e) => setType(e.target.value)}>
          <option value="commercial_register">{t({ fr: 'Registre de commerce', en: 'Commercial register', ar: 'السجل التجاري' })}</option>
          <option value="tax_id">{t({ fr: 'NIF / NIS', en: 'Tax ID (NIF / NIS)', ar: 'رقم التعريف الجبائي' })}</option>
          <option value="statistical_id">{t({ fr: 'Identifiant statistique', en: 'Statistical ID', ar: 'التعريف الإحصائي' })}</option>
        </select>
      </label>
      <label className="block">{t({ fr: 'Fichier', en: 'File', ar: 'الملف' })}
        <input ref={fileRef} type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" />
      </label>
    </div>
    {error && <div className="form-error">{error}</div>}
    <button className="btn" disabled={busy} onClick={send}>
      {busy ? '…' : t({ fr: 'Envoyer mon dossier', en: 'Submit my file', ar: 'إرسال الملف' })}
    </button>
  </div>
}

export function Company({ go }: { go: (v: ScreenKey) => void }) {
  void go
  const navigate = useNavigate()
  const { user, reload } = useAuth()
  const { language } = useLanguage()
  const t = useT()
  const company = user?.activeCompany ?? null
  const status = company?.verificationStatus ?? 'unverified'

  const [days, setDays] = useState(30)
  const [error, setError] = useState<string | null>(null)
  const dash = useApi(() => companyApi.dashboard(days), [days])
  const statuses = useApi(() => reference.applicationStatuses(language), [language])
  // Recruiters cannot read the portal settings (403): treat that as "no portal info" instead of an error.
  const portal = useApi(() => companyApi.portal().catch(() => null), [])

  const publishPortal = async () => {
    setError(null)
    try { await companyApi.setPortalPublished(true); portal.reload() } catch (e) { setError(errorMessage(e, language)) }
  }

  const banner = (() => {
    if (status === 'verified') {
      const published = portal.data?.isPublished
      return {
        title: t({ fr: 'Votre entreprise est vérifiée', en: 'Your company is verified', ar: 'شركتك موثّقة' }),
        text: published
          ? t({ fr: 'Votre portail est public et vos offres sont visibles.', en: 'Your portal is public and your jobs are visible.', ar: 'بوابتك عامة ووظائفك ظاهرة.' })
          : t({ fr: 'Publiez votre portail pour qu’il soit visible des candidats.', en: 'Publish your portal so candidates can see it.', ar: 'انشر بوابتك ليراها المرشحون.' }),
      }
    }
    if (status === 'pending') return {
      title: t({ fr: 'Vérification en cours', en: 'Verification in progress', ar: 'التوثيق قيد المعالجة' }),
      text: t({ fr: 'Notre équipe examine vos documents (1 à 2 jours ouvrés). Vous pourrez ensuite publier des offres.', en: 'Our team is reviewing your documents (1–2 business days). You can publish jobs afterwards.', ar: 'يراجع فريقنا وثائقك (يوم إلى يومين). بعدها يمكنك نشر الوظائف.' }),
    }
    if (status === 'rejected') return {
      title: t({ fr: 'Vérification refusée', en: 'Verification rejected', ar: 'تم رفض التوثيق' }),
      text: t({ fr: 'Envoyez de nouveaux documents lisibles pour relancer la vérification.', en: 'Send new, legible documents to restart verification.', ar: 'أرسل وثائق جديدة واضحة لإعادة التوثيق.' }),
    }
    if (status === 'suspended') return {
      title: t({ fr: 'Entreprise suspendue', en: 'Company suspended', ar: 'الشركة موقوفة' }),
      text: t({ fr: 'Contactez l’assistance Hirina pour plus d’informations.', en: 'Contact Hirina support for details.', ar: 'تواصل مع دعم Hirina لمزيد من المعلومات.' }),
    }
    return {
      title: t({ fr: 'Vérification requise', en: 'Verification required', ar: 'التوثيق مطلوب' }),
      text: t({ fr: 'Vous devez être vérifié avant de publier des offres.', en: 'You must be verified before publishing jobs.', ar: 'يجب توثيق شركتك قبل نشر الوظائف.' }),
    }
  })()

  const s = dash.data?.stats
  const stats = s ? [
    { value: pad(s.activeJobs), label: t({ fr: 'Offres actives', en: 'Active jobs', ar: 'وظائف نشطة' }),
      note: t({ fr: `+${s.newJobsLast30Days} ce mois`, en: `+${s.newJobsLast30Days} this month`, ar: `+${s.newJobsLast30Days} هذا الشهر` }) },
    { value: pad(s.newApplicationsThisWeek), label: t({ fr: 'Nouvelles candidatures', en: 'New applications', ar: 'طلبات جديدة' }),
      note: s.applicationsWeekChangePct == null ? t({ fr: 'Cette semaine', en: 'This week', ar: 'هذا الأسبوع' })
        : t({ fr: `${s.applicationsWeekChangePct >= 0 ? '+' : ''}${s.applicationsWeekChangePct}% cette semaine`, en: `${s.applicationsWeekChangePct >= 0 ? '+' : ''}${s.applicationsWeekChangePct}% this week`, ar: `${s.applicationsWeekChangePct >= 0 ? '+' : ''}${s.applicationsWeekChangePct}% هذا الأسبوع` }) },
    { value: pad(s.interviewsThisWeek), label: t({ fr: 'Entretiens', en: 'Interviews', ar: 'المقابلات' }), note: t({ fr: 'Cette semaine', en: 'This week', ar: 'هذا الأسبوع' }) },
  ] : []

  const names = new Map((statuses.data ?? []).map((x) => [x.code, x.name]))
  const steps = dash.data?.funnel?.steps ?? []
  const top = Math.max(1, ...steps.map((x) => x.count))
  const activity = dash.data?.activity ?? []

  const eventText = (e: NonNullable<CompanyDashboard['activity']>[number]) => {
    const who = e.candidateName ?? t({ fr: 'Un candidat', en: 'A candidate', ar: 'مرشح' })
    const job = e.jobTitle ?? ''
    if (e.type === 'application_received') return t({ fr: `${who} a postulé · ${job}`, en: `${who} applied · ${job}`, ar: `${who} تقدّم · ${job}` })
    return `${who} → ${names.get(e.toStatus) ?? e.toStatus} · ${job}`
  }

  return <main className="dash">
    <div className="verified-banner">
      <Icon name="check" />
      <div><b>{banner.title}</b><p>{banner.text}</p></div>
      {status === 'verified' && portal.data && !portal.data.isPublished && <button onClick={publishPortal}>{t({ fr: 'Publier le portail →', en: 'Publish portal →', ar: 'نشر البوابة ←' })}</button>}
      {status === 'verified' && portal.data?.isPublished && company && <button onClick={() => navigate(`/company/${company.slug}`)}>{t({ fr: 'Voir le portail →', en: 'View portal →', ar: 'عرض البوابة ←' })}</button>}
    </div>
    {error && <div className="form-error">{error}</div>}
    {(status === 'unverified' || status === 'rejected') && <VerificationPanel onSent={() => { void reload() }} />}

    <div className="dash-head">
      <div>
        <span className="kicker">{(company?.name ?? '').toUpperCase()}</span>
        <h1>{t({ fr: 'Tableau de bord', en: 'Dashboard', ar: 'لوحة التحكم' })}</h1>
        <p>{t({ fr: 'Voici ce qui se passe dans votre recrutement.', en: 'Here is what is happening in your recruitment.', ar: 'هذا ما يجري في عملية التوظيف لديك.' })}</p>
      </div>
      <button className="btn" onClick={() => navigate('/company-admin/jobs')}>+ {t({ fr: 'Créer une offre', en: 'Create a job', ar: 'إنشاء وظيفة' })}</button>
    </div>

    {dash.loading && <div className="page-loading" role="status">…</div>}
    {dash.error && <div className="state-box"><p>{errorMessage(dash.error, language)}</p><button className="secondary" onClick={dash.reload}>{t({ fr: 'Réessayer', en: 'Retry', ar: 'إعادة المحاولة' })}</button></div>}

    {s && <>
      <div className="stats">{stats.map((stat) => <Stat key={stat.label} {...stat} />)}</div>
      {dash.data?.funnel && <div className="company-dash-grid">
        <section className="panel funnel">
          <div className="section-head">
            <h2>{t({ fr: 'Pipeline de recrutement', en: 'Recruitment pipeline', ar: 'مسار التوظيف' })}</h2>
            <select value={days} onChange={(e) => setDays(Number(e.target.value))}>
              <option value={7}>{t({ fr: '7 derniers jours', en: 'Last 7 days', ar: 'آخر 7 أيام' })}</option>
              <option value={30}>{t({ fr: '30 derniers jours', en: 'Last 30 days', ar: 'آخر 30 يوماً' })}</option>
              <option value={90}>{t({ fr: '90 derniers jours', en: 'Last 90 days', ar: 'آخر 90 يوماً' })}</option>
            </select>
          </div>
          <div className="bars">
            {steps.map((step) => <div key={step.status}>
              <span>{names.get(step.status) ?? step.status}</span>
              <i style={{ width: `${Math.max(4, Math.round((step.count / top) * 100))}%` }} />
              <b>{step.count}</b>
            </div>)}
          </div>
        </section>
        <section className="panel activity">
          <h2>{t({ fr: 'Activité récente', en: 'Recent activity', ar: 'النشاط الأخير' })}</h2>
          {activity.length === 0 && <p>{t({ fr: 'Aucune activité pour le moment.', en: 'No activity yet.', ar: 'لا يوجد نشاط بعد.' })}</p>}
          {activity.map((e, i) => <div key={`${e.applicationId}-${e.at}`}>
            <span className={`dot d${i % 4}`} />
            <p>{eventText(e)}<small>{relativeFr(e.at)}</small></p>
          </div>)}
        </section>
      </div>}
    </>}
  </main>
}
