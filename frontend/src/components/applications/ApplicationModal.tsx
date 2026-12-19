import { useRef, useState } from 'react'
import type { ApiJobDetail, ApiResume } from '../../lib/api-types'
import { candidateApi, jobsApi } from '../../lib/endpoints'
import { errorMessage } from '../../lib/errors'
import { useApi, useT } from '../../lib/hooks'
import { useLanguage } from '../../context/LanguageContext'

export function ApplicationModal({ job, onClose, onSubmitted }: { job: ApiJobDetail; onClose: () => void; onSubmitted: () => void }) {
  const { language } = useLanguage()
  const t = useT()
  const resumes = useApi(() => candidateApi.resumes(), [])
  const [extra, setExtra] = useState<ApiResume[]>([])
  const [resumeId, setResumeId] = useState('')
  const [cover, setCover] = useState('')
  const [answers, setAnswers] = useState<Record<string, string | boolean>>({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const all = [...(resumes.data ?? []), ...extra]
  const selected = resumeId || all.find((r) => r.isDefault)?.id || all[0]?.id || ''

  const upload = async (file: File | undefined) => {
    if (!file) return
    setError(null); setBusy(true)
    try {
      const r = await candidateApi.uploadResume(file)
      setExtra((x) => [...x, r]); setResumeId(r.id)
    } catch (e) { setError(errorMessage(e, language)) } finally { setBusy(false) }
  }

  const submit = async () => {
    if (!selected) return setError(t({ fr: 'Ajoutez ou choisissez un CV.', en: 'Add or choose a CV.', ar: 'أضف أو اختر سيرة ذاتية.' }))
    setBusy(true); setError(null)
    try {
      await jobsApi.apply(job.id, {
        resumeId: selected,
        coverLetter: cover.trim() || undefined,
        answers: job.screeningQuestions.filter((q) => answers[q.id] !== undefined && answers[q.id] !== '').map((q) => ({ questionId: q.id, answer: answers[q.id] })),
      })
      onSubmitted()
    } catch (e) { setError(errorMessage(e, language)); setBusy(false) }
  }

  return (
    <div className="modal-wrap" onMouseDown={onClose}>
      <div className="modal" onMouseDown={(event) => event.stopPropagation()}>
        <button className="close" onClick={onClose}>×</button>
        <span className="kicker">CANDIDATURE</span>
        <h2>{t({ fr: `Vous postulez à ${job.title}`, en: `You are applying for ${job.title}`, ar: `أنت تتقدم لوظيفة ${job.title}` })}</h2>
        <p>{t({ fr: 'chez', en: 'at', ar: 'لدى' })} <b>{job.company.name}</b></p>

        <label>CV à envoyer
          {resumes.loading ? <select disabled><option>…</option></select> : (
            <select value={selected} onChange={(e) => setResumeId(e.target.value)} disabled={!all.length}>
              {!all.length && <option value="">{t({ fr: 'Aucun CV — ajoutez-en un', en: 'No CV yet — upload one', ar: 'لا توجد سيرة ذاتية — أضف واحدة' })}</option>}
              {all.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
            </select>
          )}
        </label>
        <input ref={fileRef} type="file" accept=".pdf,.docx" hidden onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = '' }} />
        <button type="button" className="secondary small" onClick={() => fileRef.current?.click()} disabled={busy}>
          ↑ {t({ fr: 'Ajouter un CV (PDF ou DOCX)', en: 'Upload a CV (PDF or DOCX)', ar: 'رفع سيرة ذاتية (PDF أو DOCX)' })}
        </button>

        <label>Lettre de motivation <small>(facultatif)</small>
          <textarea placeholder="Présentez brièvement votre motivation…" value={cover} maxLength={5000} onChange={(e) => setCover(e.target.value)} />
        </label>

        {job.screeningQuestions.map((q) => (
          <label key={q.id}>{q.question}{q.isRequired ? ' *' : ''}
            {q.type === 'text' && <input value={String(answers[q.id] ?? '')} onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))} />}
            {q.type === 'boolean' && (
              <select value={answers[q.id] === undefined ? '' : String(answers[q.id])} onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value === 'true' }))}>
                <option value="" disabled>—</option>
                <option value="true">{t({ fr: 'Oui', en: 'Yes', ar: 'نعم' })}</option>
                <option value="false">{t({ fr: 'Non', en: 'No', ar: 'لا' })}</option>
              </select>
            )}
            {q.type === 'single_choice' && (
              <select value={String(answers[q.id] ?? '')} onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))}>
                <option value="" disabled>—</option>
                {q.options.map((o) => <option key={o}>{o}</option>)}
              </select>
            )}
          </label>
        ))}

        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="btn wide" onClick={submit} disabled={busy}>
          {busy ? '…' : 'Confirmer ma candidature'}
        </button>
        <small>En postulant, vous acceptez que votre profil soit partagé avec l’entreprise.</small>
      </div>
    </div>
  )
}
