import { useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { Header } from '../../components/shared/Header'
import { Icon } from '../../components/ui/Icon'
import { ApplicationModal } from '../../components/applications/ApplicationModal'
import { useAuth } from '../../context/AuthContext'
import { useLanguage } from '../../context/LanguageContext'
import { candidateApi, jobsApi } from '../../lib/endpoints'
import { errorMessage } from '../../lib/errors'
import { EXPERIENCE, initials, LOCALES, relativeFr, salaryText, WORK_MODE } from '../../lib/format'
import { useApi, useT } from '../../lib/hooks'
import type { ScreenKey } from '../../types'

export function JobDetail({ go }: { go: (v: ScreenKey) => void }) {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { user, role } = useAuth()
  const { language } = useLanguage()
  const t = useT()
  const job = useApi(() => jobsApi.get(id, language), [id, language])
  const [showApplication, setShowApplication] = useState(false)
  const [toast, setToast] = useState<{ text: string; kind?: 'error' } | null>(null)
  const [saved, setSaved] = useState(false)

  const flash = (text: string, kind?: 'error', ms = 2500) => { setToast({ text, kind }); window.setTimeout(() => setToast(null), ms) }

  const apply = () => {
    if (!user) return navigate('/login', { state: { from: location } })
    if (role !== 'candidate') return flash(t({ fr: 'Connectez-vous avec un compte candidat pour postuler.', en: 'Log in with a candidate account to apply.', ar: 'سجّل الدخول بحساب مرشح للتقدّم.' }), 'error', 4000)
    setShowApplication(true)
  }
  const save = async () => {
    if (!user) return navigate('/login', { state: { from: location } })
    if (role !== 'candidate') return
    try { await candidateApi.saveJob(id); setSaved(true); flash(t({ fr: 'Offre sauvegardée', en: 'Job saved', ar: 'تم حفظ الوظيفة' })) }
    catch (e) { flash(errorMessage(e, language), 'error') }
  }
  const submitted = () => {
    setShowApplication(false)
    flash(t({ fr: 'Candidature envoyée', en: 'Application sent', ar: 'تم إرسال الطلب' }), undefined, 1400)
    window.setTimeout(() => go('candidate'), 1400)
  }

  const j = job.data
  return <><Header go={go}/><main className="page detail-page"><button className="back" onClick={() => go('search')}>← Retour aux offres</button>
    {job.loading && !j && <div className="page-loading" role="status">…</div>}
    {job.error && <div className="state-box" role="alert">{errorMessage(job.error, language)}<br/><button className="secondary small" onClick={() => go('search')}>← Retour aux offres</button></div>}
    {j && <>
      <section className="job-hero"><div className="big-mark m0">{j.company.logoUrl ? <img src={j.company.logoUrl} alt=""/> : initials(j.company.name)}</div><div><div className="verified"><Icon name="check" size={12}/> Entreprise vérifiée</div><h1>{j.title}</h1><button className="company-link" onClick={() => navigate(`/company/${j.company.slug}`)}>{j.company.name} · Voir le portail de l’entreprise →</button></div><button className="btn apply-top" onClick={apply}>Postuler maintenant</button></section>
      <div className="facts"><span><Icon name="pin"/>{j.wilaya?.name ?? WORK_MODE.remote[language]}</span><span><Icon name="brief"/>{[j.contractType?.name, WORK_MODE[j.workMode]?.[language]].filter(Boolean).join(' · ')}</span>{j.experienceLevel && <span>↗ {EXPERIENCE[j.experienceLevel][language]}</span>}<span>{salaryText(j.salary, language)}</span></div>
      <div className="detail-grid"><article className="prose">
        <h2>{t({ fr: 'Description du poste', en: 'Job description', ar: 'وصف الوظيفة' })}</h2><p className="pre-line">{j.description}</p>
        {j.requirements && <><h3>Ce que nous recherchons</h3><p className="pre-line">{j.requirements}</p></>}
        {j.skills.length > 0 && <><h3>{t({ fr: 'Compétences', en: 'Skills', ar: 'المهارات' })}</h3><div className="skill-list">{j.skills.map((s) => <span key={s.id}>{s.name}</span>)}</div></>}
        {j.benefits && <><h3>Avantages</h3><p className="pre-line">{j.benefits}</p></>}
      </article>
      <aside className="apply-card"><span className="kicker">CANDIDATURE RAPIDE</span><h3>Ce poste vous ressemble ?</h3><p>{t({ fr: 'Votre profil sera transmis avec le CV de votre choix.', en: 'Your profile will be sent with the CV of your choice.', ar: 'سيتم إرسال ملفك مع السيرة الذاتية التي تختارها.' })}</p><button className="btn wide" onClick={apply}>Postuler</button><button className="secondary wide" onClick={save} disabled={saved}>{saved ? '♥ ' : ''}{t({ fr: 'Sauvegarder l’offre', en: 'Save job', ar: 'حفظ الوظيفة' })}</button>{j.publishedAt && <small>{t({ fr: 'Publiée le', en: 'Published on', ar: 'نُشرت في' })} {new Date(j.publishedAt).toLocaleDateString(LOCALES[language], { day: 'numeric', month: 'long', year: 'numeric' })} · {relativeFr(j.publishedAt)}</small>}</aside></div>
    </>}
  </main>{showApplication && j && <ApplicationModal job={j} onClose={() => setShowApplication(false)} onSubmitted={submitted}/>}{toast && <div className={`toast ${toast.kind ?? ''}`}><span><Icon name="check"/></span><div><b>{toast.text}</b></div></div>}</>
}
