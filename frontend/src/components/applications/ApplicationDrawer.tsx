import { useState } from 'react'
import { useLanguage } from '../../context/LanguageContext'
import { applicationsApi } from '../../lib/endpoints'
import { errorMessage } from '../../lib/errors'
import { initials, LOCALES, type Tri } from '../../lib/format'
import { useApi, useT } from '../../lib/hooks'

const MODES: Record<'onsite' | 'phone' | 'video', Tri> = {
  onsite: { fr: 'Sur place', en: 'On site', ar: 'حضوري' },
  phone: { fr: 'Téléphone', en: 'Phone', ar: 'هاتف' },
  video: { fr: 'Visio', en: 'Video call', ar: 'مكالمة فيديو' },
}

/** Side panel with everything a recruiter needs about one application: profile, CV, notes, rating, status and interviews. */
export function ApplicationDrawer({ id, statusNames, onClose, onChanged }: {
  id: string
  statusNames: Record<string, string>
  onClose: () => void
  onChanged: () => void
}) {
  const { language } = useLanguage()
  const t = useT()
  const detail = useApi(() => applicationsApi.get(id, language), [id, language])
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const [nextStatus, setNextStatus] = useState('')
  const [statusNote, setStatusNote] = useState('')
  const [visible, setVisible] = useState(false)
  const [note, setNote] = useState('')
  const [when, setWhen] = useState('')
  const [mode, setMode] = useState<'onsite' | 'phone' | 'video'>('video')
  const [place, setPlace] = useState('')

  /** Runs one action, shows its error if any, and refreshes the drawer. */
  const run = async (action: () => Promise<unknown>, afterOk?: () => void) => {
    setBusy(true); setError(null)
    try { await action(); afterOk?.(); detail.reload(); onChanged() }
    catch (e) { setError(errorMessage(e, language)) }
    finally { setBusy(false) }
  }

  const d = detail.data
  const fmt = (iso: string) => new Date(iso).toLocaleString(LOCALES[language], { dateStyle: 'medium', timeStyle: 'short' })

  const openCv = async () => {
    setError(null)
    try { window.open((await applicationsApi.resume(id)).url, '_blank', 'noopener') } catch (e) { setError(errorMessage(e, language)) }
  }

  return <div className="drawer">
    <button className="close" onClick={onClose} aria-label="Close">×</button>
    {detail.loading && <div className="page-loading" role="status">…</div>}
    {detail.error && <div className="form-error">{errorMessage(detail.error, language)}</div>}
    {d && <>
      <div className="profile">
        <div className="avatar large">{initials(d.candidate.name ?? '')}</div>
        <h2>{d.candidate.name ?? '—'}</h2>
        <p>{[d.candidate.headline, d.candidate.wilaya?.name].filter(Boolean).join(' · ')}</p>
        <p>{[d.candidate.email, d.candidate.phone].filter(Boolean).join(' · ')}</p>
        <div className="stars" role="group" aria-label="rating">
          {[1, 2, 3, 4, 5].map((n) => <button key={n} disabled={busy}
            onClick={() => run(() => applicationsApi.setRating(id, d.rating === n ? null : n))}>{(d.rating ?? 0) >= n ? '★' : '☆'}</button>)}
        </div>
      </div>

      {error && <div className="form-error">{error}</div>}

      <div className="drawer-section">
        <span className="kicker">{t({ fr: 'PROFIL', en: 'PROFILE', ar: 'الملف' })}</span>
        <p>{d.candidate.summary || t({ fr: 'Aucun résumé fourni.', en: 'No summary provided.', ar: 'لا يوجد ملخص.' })}</p>
        {d.candidate.skills.length > 0 && <div className="skill-list">{d.candidate.skills.map((s) => <span key={s.id}>{s.name}</span>)}</div>}
        {d.candidate.experiences.slice(0, 3).map((x) => <p key={x.id}><b>{x.jobTitle}</b> · {x.companyName}</p>)}
        {d.candidate.education.slice(0, 2).map((x) => <p key={x.id}>{[x.degree, x.institution].filter(Boolean).join(' · ')}</p>)}
        {d.coverLetter && <><span className="kicker">{t({ fr: 'LETTRE DE MOTIVATION', en: 'COVER LETTER', ar: 'رسالة التحفيز' })}</span><p className="pre-line">{d.coverLetter}</p></>}
        {d.answers.map((a, i) => <p key={i}><b>{a.question}</b><br />{typeof a.answer === 'boolean' ? (a.answer ? t({ fr: 'Oui', en: 'Yes', ar: 'نعم' }) : t({ fr: 'Non', en: 'No', ar: 'لا' })) : a.answer}</p>)}
      </div>

      <div className="cv-preview"><b>{d.resumeLabel ?? 'CV'}</b><button className="text-btn" onClick={openCv}>{t({ fr: 'Voir le CV ↗', en: 'View CV ↗', ar: 'عرض السيرة ↗' })}</button></div>

      <div className="drawer-section">
        <span className="kicker">{t({ fr: 'STATUT', en: 'STATUS', ar: 'الحالة' })}</span>
        <p><b>{d.status?.name}</b></p>
        {d.allowedTransitions.length === 0
          ? <p>{t({ fr: 'Statut final : aucun changement possible.', en: 'Final status: no further change possible.', ar: 'حالة نهائية: لا يمكن التغيير.' })}</p>
          : <>
            <label className="block-field">{t({ fr: 'Nouveau statut', en: 'New status', ar: 'الحالة الجديدة' })}
              <select value={nextStatus} onChange={(e) => setNextStatus(e.target.value)}>
                <option value="">—</option>
                {d.allowedTransitions.map((c) => <option key={c} value={c}>{statusNames[c] ?? c}</option>)}
              </select>
            </label>
            {nextStatus && <>
              <label className="block-field">{t({ fr: 'Note (facultatif)', en: 'Note (optional)', ar: 'ملاحظة (اختياري)' })}
                <textarea value={statusNote} onChange={(e) => setStatusNote(e.target.value)} maxLength={2000} />
              </label>
              {statusNote.trim() && <label className="check-line"><input type="checkbox" checked={visible} onChange={(e) => setVisible(e.target.checked)} /> {t({ fr: 'Visible par le candidat', en: 'Visible to the candidate', ar: 'ظاهرة للمرشح' })}</label>}
            </>}
            <button className="btn wide" disabled={!nextStatus || busy}
              onClick={() => run(() => applicationsApi.setStatus(id, { status: nextStatus, note: statusNote.trim() || undefined, visibleToCandidate: visible }),
                () => { setNextStatus(''); setStatusNote(''); setVisible(false) })}>
              {t({ fr: 'Mettre à jour le statut', en: 'Update status', ar: 'تحديث الحالة' })}
            </button>
          </>}
      </div>

      <div className="drawer-section">
        <span className="kicker">{t({ fr: 'ENTRETIENS', en: 'INTERVIEWS', ar: 'المقابلات' })}</span>
        {d.interviews.map((i) => <p key={i.id}>{fmt(i.scheduledAt)} · {MODES[i.mode][language]} · <b>{i.status}</b></p>)}
        <label className="block-field">{t({ fr: 'Date et heure', en: 'Date and time', ar: 'التاريخ والوقت' })}
          <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
        </label>
        <label className="block-field">{t({ fr: 'Format', en: 'Format', ar: 'النوع' })}
          <select value={mode} onChange={(e) => setMode(e.target.value as typeof mode)}>
            {(Object.keys(MODES) as (keyof typeof MODES)[]).map((m) => <option key={m} value={m}>{MODES[m][language]}</option>)}
          </select>
        </label>
        <label className="block-field">{t({ fr: 'Lieu ou lien', en: 'Place or link', ar: 'المكان أو الرابط' })}
          <input value={place} onChange={(e) => setPlace(e.target.value)} maxLength={500} />
        </label>
        <button className="secondary wide" disabled={!when || busy}
          onClick={() => run(() => applicationsApi.scheduleInterview(id, { scheduledAt: new Date(when).toISOString(), mode, locationOrLink: place.trim() || undefined }),
            () => { setWhen(''); setPlace('') })}>
          {t({ fr: 'Planifier un entretien', en: 'Schedule an interview', ar: 'جدولة مقابلة' })}
        </button>
      </div>

      <div className="drawer-section">
        <span className="kicker">{t({ fr: 'NOTES INTERNES', en: 'INTERNAL NOTES', ar: 'ملاحظات داخلية' })}</span>
        {d.notes.map((n) => <div className="note-item" key={n.id}>{n.body}<small>{n.author} · {fmt(n.createdAt)}</small></div>)}
        <label className="block-field">{t({ fr: 'Ajouter une note à l’équipe…', en: 'Add a note for the team…', ar: 'أضف ملاحظة للفريق…' })}
          <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={5000} />
        </label>
        <button className="secondary wide" disabled={!note.trim() || busy} onClick={() => run(() => applicationsApi.addNote(id, note.trim()), () => setNote(''))}>
          {t({ fr: 'Ajouter la note', en: 'Add note', ar: 'إضافة الملاحظة' })}
        </button>
      </div>
    </>}
  </div>
}
