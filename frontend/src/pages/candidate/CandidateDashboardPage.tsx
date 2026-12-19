import { useState } from 'react'
import { Stat } from '../../components/shared/Stat'
import { ApplicationRow } from '../../components/applications/ApplicationRow'
import { useAuth } from '../../context/AuthContext'
import { useLanguage } from '../../context/LanguageContext'
import { candidateApi } from '../../lib/endpoints'
import { errorMessage } from '../../lib/errors'
import { LOCALES } from '../../lib/format'
import { useApi, useT } from '../../lib/hooks'
import { toApplicationRow } from '../../lib/mappers'
import type { ScreenKey } from '../../types'

const pad = (n: number) => String(n).padStart(2, '0')

export function Candidate({ go }: { go: (v: ScreenKey) => void }) {
  const { user } = useAuth()
  const { language } = useLanguage()
  const t = useT()
  const dash = useApi(() => candidateApi.dashboard(language), [language])
  const [actionError, setActionError] = useState<string | null>(null)

  const first = user?.profile?.firstName ?? ''
  const d = dash.data
  const when = d?.nextInterview ? new Date(d.nextInterview.scheduledAt) : null
  const today = new Date().toLocaleDateString(LOCALES[language], { weekday: 'long', day: 'numeric', month: 'long' }).toUpperCase()

  const respond = async (status: 'confirmed' | 'declined') => {
    if (!d?.nextInterview) return
    setActionError(null)
    try { await candidateApi.respondInterview(d.nextInterview.id, status); dash.reload() } catch (e) { setActionError(errorMessage(e, language)) }
  }

  return <main className="dash"><div className="dash-head"><div><span className="kicker">{today}</span><h1>{t({ fr: `Bonjour ${first},`, en: `Hello ${first},`, ar: `مرحباً ${first}،` })}</h1><p>{d && d.stats.inProgress > 0 ? t({ fr: `Vous avez ${d.stats.inProgress} candidature(s) en cours.`, en: `You have ${d.stats.inProgress} application(s) in progress.`, ar: `لديك ${d.stats.inProgress} طلب(ات) قيد المعالجة.` }) : t({ fr: 'Prêt à trouver votre prochain défi ?', en: 'Ready to find your next challenge?', ar: 'هل أنت مستعد لإيجاد تحديك القادم؟' })}</p></div><button className="btn" onClick={() => go('search')}>Découvrir des offres</button></div>
    {dash.error && <div className="form-error" role="alert">{errorMessage(dash.error, language)}</div>}
    <div className="stats">
      <Stat value={pad(d?.stats.applications ?? 0)} label="Candidatures" note={t({ fr: `+${d?.stats.applicationsLast30Days ?? 0} ce mois`, en: `+${d?.stats.applicationsLast30Days ?? 0} this month`, ar: `+${d?.stats.applicationsLast30Days ?? 0} هذا الشهر` })}/>
      <Stat value={pad(d?.stats.inProgress ?? 0)} label="En cours" note="À suivre"/>
      <Stat value={pad(d?.stats.savedJobs ?? 0)} label="Offres sauvegardées" note={t({ fr: 'À consulter', en: 'To review', ar: 'للاطلاع' })}/>
    </div>
    <section className="panel"><div className="section-head"><div><span className="kicker">SUIVI</span><h2>Mes candidatures</h2></div></div>
      <div className="table">{d?.recentApplications.map((a) => <ApplicationRow key={a.id} application={toApplicationRow(a)} />)}</div>
      {d && d.recentApplications.length === 0 && <div className="state-box">{t({ fr: 'Vous n’avez pas encore postulé.', en: 'You have not applied yet.', ar: 'لم تتقدم لأي وظيفة بعد.' })}<br/><button className="btn small" onClick={() => go('search')}>Découvrir des offres</button></div>}
    </section>
    {d?.nextInterview && when && <section className="interview"><div className="date-card"><b>{pad(when.getDate())}</b><span>{when.toLocaleDateString(LOCALES[language], { month: 'short' }).toUpperCase()}</span></div><div><span className="kicker">PROCHAIN ENTRETIEN</span><h3>{[d.nextInterview.job?.title, d.nextInterview.company?.name].filter(Boolean).join(' · ')}</h3><p>{when.toLocaleString(LOCALES[language], { weekday: 'long', hour: '2-digit', minute: '2-digit' })}{d.nextInterview.locationOrLink ? ` · ${d.nextInterview.locationOrLink}` : ''}</p>{actionError && <p className="form-error">{actionError}</p>}</div><button className="secondary" onClick={() => respond('declined')}>Proposer un autre horaire</button><button className="btn" disabled={d.nextInterview.status === 'confirmed'} onClick={() => respond('confirmed')}>{d.nextInterview.status === 'confirmed' ? `✓ ${t({ fr: 'Confirmé', en: 'Confirmed', ar: 'تم التأكيد' })}` : 'Confirmer'}</button></section>}
  </main>
}
