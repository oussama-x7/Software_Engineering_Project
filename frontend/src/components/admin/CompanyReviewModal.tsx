import { useState } from 'react'
import { useLanguage } from '../../context/LanguageContext'
import { adminApi } from '../../lib/endpoints'
import { errorMessage } from '../../lib/errors'
import { LOCALES, type Tri } from '../../lib/format'
import { useApi, useT } from '../../lib/hooks'

const DOC_TYPES: Record<string, Tri> = {
  commercial_register: { fr: 'Registre de commerce', en: 'Commercial register', ar: 'السجل التجاري' },
  tax_id: { fr: 'NIF / NIS', en: 'Tax ID (NIF / NIS)', ar: 'رقم التعريف الجبائي' },
  statistical_id: { fr: 'Identifiant statistique', en: 'Statistical ID', ar: 'التعريف الإحصائي' },
  other: { fr: 'Autre document', en: 'Other document', ar: 'وثيقة أخرى' },
}

/** Lets an administrator read a company's file and decide. The allowed decisions mirror the backend rules. */
export function CompanyReviewModal({ id, onClose, onDecided }: { id: string; onClose: () => void; onDecided: () => void }) {
  const { language } = useLanguage()
  const t = useT()
  const detail = useApi(() => adminApi.company(id, language), [id, language])
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const c = detail.data
  const status = c?.verificationStatus
  const canVerify = status === 'pending' || status === 'suspended'
  const canReject = status === 'pending'
  const canSuspend = status === 'verified' || status === 'pending'
  const reasonRequired = (d: string) => d !== 'verify'

  const decide = async (decision: 'verify' | 'reject' | 'suspend') => {
    if (reasonRequired(decision) && reason.trim().length < 3) {
      return setError(t({ fr: 'Indiquez un motif (3 caractères minimum).', en: 'Enter a reason (at least 3 characters).', ar: 'اذكر السبب (3 أحرف على الأقل).' }))
    }
    setBusy(true); setError(null)
    try { await adminApi.decide(id, decision, reason.trim() || undefined); onDecided() }
    catch (e) { setError(errorMessage(e, language)) }
    finally { setBusy(false) }
  }

  return <div className="modal-wrap" onMouseDown={onClose}>
    <div className="modal wide-modal" onMouseDown={(e) => e.stopPropagation()}>
      <button className="close" onClick={onClose} aria-label="Close">×</button>
      <span className="kicker">{t({ fr: 'VÉRIFICATION', en: 'VERIFICATION', ar: 'التوثيق' })}</span>
      {detail.loading && <div className="page-loading" role="status">…</div>}
      {detail.error && <div className="form-error">{errorMessage(detail.error, language)}</div>}
      {c && <>
        <h2>{c.tradeName || c.legalName}</h2>
        <p>{[c.legalName, c.wilaya?.name, c.sizeRange].filter(Boolean).join(' · ')}</p>
        <p>{[c.websiteUrl, c.publicEmail, c.publicPhone].filter(Boolean).join(' · ')}</p>
        {c.description && <p>{c.description}</p>}
        <p><span className={`status ${status === 'verified' ? 'ok' : status === 'rejected' || status === 'suspended' ? 'bad' : 'pending'}`}>{status}</span></p>

        <span className="kicker">{t({ fr: 'DOCUMENTS', en: 'DOCUMENTS', ar: 'الوثائق' })}</span>
        {c.documents.length === 0 && <p>{t({ fr: 'Aucun document envoyé.', en: 'No document uploaded.', ar: 'لم يتم رفع أي وثيقة.' })}</p>}
        {c.documents.map((d) => <div className="doc-row" key={d.id}>
          <span>{(DOC_TYPES[d.documentType] ?? DOC_TYPES.other)[language]} · {new Date(d.createdAt).toLocaleDateString(LOCALES[language])} · <b>{d.reviewStatus}</b></span>
          {d.file && <a href={d.file.url} target="_blank" rel="noopener noreferrer">{t({ fr: 'Ouvrir', en: 'Open', ar: 'فتح' })} ↗</a>}
        </div>)}

        {(canVerify || canReject || canSuspend) && <label className="block">{t({ fr: 'Motif (obligatoire pour refuser ou suspendre)', en: 'Reason (required to reject or suspend)', ar: 'السبب (مطلوب للرفض أو التعليق)' })}
          <textarea value={reason} onChange={(e) => setReason(e.target.value)} maxLength={1000} />
        </label>}
        {error && <div className="form-error">{error}</div>}
        <div className="modal-actions">
          {canSuspend && <button className="secondary" disabled={busy} onClick={() => decide('suspend')}>{t({ fr: 'Suspendre', en: 'Suspend', ar: 'تعليق' })}</button>}
          {canReject && <button className="secondary" disabled={busy} onClick={() => decide('reject')}>{t({ fr: 'Refuser', en: 'Reject', ar: 'رفض' })}</button>}
          {canVerify && <button className="btn" disabled={busy} onClick={() => decide('verify')}>
            {status === 'suspended' ? t({ fr: 'Réactiver', en: 'Reactivate', ar: 'إعادة التفعيل' }) : t({ fr: 'Approuver', en: 'Approve', ar: 'موافقة' })}
          </button>}
        </div>
      </>}
    </div>
  </div>
}
