import type { Lang } from '../../common/localize'

type P = Record<string, any>
type Tpl = Record<Lang, (p: P) => [subject: string, body: string]>

const LOCALE: Record<Lang, string> = { fr: 'fr-DZ', en: 'en-GB', ar: 'ar-DZ' }
export const fmtDate = (iso: string, lang: Lang) =>
  new Date(iso).toLocaleString(LOCALE[lang], { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Algiers' })

export const TEMPLATES: Record<string, Tpl> = {
  application_received: {
    fr: (p) => [`Nouvelle candidature — ${p.jobTitle}`, `${p.candidateName} a postulé au poste « ${p.jobTitle} ».`],
    en: (p) => [`New application — ${p.jobTitle}`, `${p.candidateName} applied for "${p.jobTitle}".`],
    ar: (p) => [`طلب توظيف جديد — ${p.jobTitle}`, `تقدّم ${p.candidateName} لوظيفة «${p.jobTitle}».`],
  },
  application_status_changed: {
    fr: (p) => [`Mise à jour de votre candidature — ${p.jobTitle}`, `Votre candidature chez ${p.companyName} pour « ${p.jobTitle} » est maintenant : ${p.statusNameFr}.`],
    en: (p) => [`Your application was updated — ${p.jobTitle}`, `Your application to ${p.companyName} for "${p.jobTitle}" is now: ${p.statusNameEn}.`],
    ar: (p) => [`تحديث حالة طلبك — ${p.jobTitle}`, `أصبحت حالة طلبك لدى ${p.companyName} لوظيفة «${p.jobTitle}»: ${p.statusNameAr}.`],
  },
  application_withdrawn: {
    fr: (p) => [`Candidature retirée — ${p.jobTitle}`, `${p.candidateName} a retiré sa candidature pour « ${p.jobTitle} ».`],
    en: (p) => [`Application withdrawn — ${p.jobTitle}`, `${p.candidateName} withdrew their application for "${p.jobTitle}".`],
    ar: (p) => [`سحب طلب — ${p.jobTitle}`, `سحب ${p.candidateName} طلبه لوظيفة «${p.jobTitle}».`],
  },
  interview_scheduled: {
    fr: (p) => [`Entretien proposé — ${p.jobTitle}`, `${p.companyName} vous propose un entretien pour « ${p.jobTitle} » le ${p.when_fr}.`],
    en: (p) => [`Interview proposed — ${p.jobTitle}`, `${p.companyName} invites you to an interview for "${p.jobTitle}" on ${p.when_en}.`],
    ar: (p) => [`دعوة لمقابلة — ${p.jobTitle}`, `تدعوك ${p.companyName} إلى مقابلة لوظيفة «${p.jobTitle}» بتاريخ ${p.when_ar}.`],
  },
  interview_response: {
    fr: (p) => [`Réponse à l’entretien — ${p.jobTitle}`, `${p.candidateName} a ${p.response === 'confirmed' ? 'confirmé' : 'décliné'} l’entretien pour « ${p.jobTitle} ».`],
    en: (p) => [`Interview response — ${p.jobTitle}`, `${p.candidateName} ${p.response === 'confirmed' ? 'confirmed' : 'declined'} the interview for "${p.jobTitle}".`],
    ar: (p) => [`ردّ على المقابلة — ${p.jobTitle}`, `${p.response === 'confirmed' ? 'أكّد' : 'اعتذر'} ${p.candidateName} عن مقابلة وظيفة «${p.jobTitle}».`],
  },
  company_verified: {
    fr: (p) => [`Entreprise vérifiée — ${p.companyName}`, `${p.companyName} est vérifiée. Vous pouvez maintenant publier des offres.`],
    en: (p) => [`Company verified — ${p.companyName}`, `${p.companyName} is now verified. You can publish jobs.`],
    ar: (p) => [`تم توثيق الشركة — ${p.companyName}`, `تم توثيق ${p.companyName}. يمكنك الآن نشر العروض.`],
  },
  company_rejected: {
    fr: (p) => [`Vérification refusée — ${p.companyName}`, `La vérification de ${p.companyName} a été refusée. Motif : ${p.reason}`],
    en: (p) => [`Verification rejected — ${p.companyName}`, `Verification of ${p.companyName} was rejected. Reason: ${p.reason}`],
    ar: (p) => [`رفض التوثيق — ${p.companyName}`, `تم رفض طلب توثيق ${p.companyName}. السبب: ${p.reason}`],
  },
  company_suspended: {
    fr: (p) => [`Entreprise suspendue — ${p.companyName}`, `${p.companyName} a été suspendue. Motif : ${p.reason}`],
    en: (p) => [`Company suspended — ${p.companyName}`, `${p.companyName} has been suspended. Reason: ${p.reason}`],
    ar: (p) => [`تعليق الشركة — ${p.companyName}`, `تم تعليق ${p.companyName}. السبب: ${p.reason}`],
  },
  application_submitted: {
    fr: (p) => [`Candidature envoyée — ${p.jobTitle}`, `Votre candidature chez ${p.companyName} pour « ${p.jobTitle} » a bien été envoyée.`],
    en: (p) => [`Application sent — ${p.jobTitle}`, `Your application to ${p.companyName} for "${p.jobTitle}" was sent.`],
    ar: (p) => [`تم إرسال طلبك — ${p.jobTitle}`, `تم إرسال طلبك إلى ${p.companyName} لوظيفة «${p.jobTitle}».`],
  },
  company_verification_submitted: {
    fr: (p) => [`Nouvelle demande de vérification — ${p.companyName}`, `${p.companyName} a soumis ses documents pour vérification.`],
    en: (p) => [`New verification request — ${p.companyName}`, `${p.companyName} submitted its documents for verification.`],
    ar: (p) => [`طلب توثيق جديد — ${p.companyName}`, `قدّمت ${p.companyName} وثائقها للتوثيق.`],
  },
  interview_updated: {
    fr: (p) => [`Entretien modifié — ${p.jobTitle}`, `L’entretien pour « ${p.jobTitle} » chez ${p.companyName} est reporté au ${p.when_fr}.`],
    en: (p) => [`Interview rescheduled — ${p.jobTitle}`, `The interview for "${p.jobTitle}" at ${p.companyName} is now on ${p.when_en}.`],
    ar: (p) => [`تعديل موعد المقابلة — ${p.jobTitle}`, `تم تغيير موعد مقابلة «${p.jobTitle}» لدى ${p.companyName} إلى ${p.when_ar}.`],
  },
  interview_cancelled: {
    fr: (p) => [`Entretien annulé — ${p.jobTitle}`, `${p.companyName} a annulé l’entretien pour « ${p.jobTitle} ».`],
    en: (p) => [`Interview cancelled — ${p.jobTitle}`, `${p.companyName} cancelled the interview for "${p.jobTitle}".`],
    ar: (p) => [`إلغاء المقابلة — ${p.jobTitle}`, `ألغت ${p.companyName} مقابلة «${p.jobTitle}».`],
  },
  job_removed: {
    fr: (p) => [`Offre retirée — ${p.jobTitle}`, `L’offre « ${p.jobTitle} » a été retirée par l’équipe Hirina. Motif : ${p.reason}`],
    en: (p) => [`Job removed — ${p.jobTitle}`, `The job "${p.jobTitle}" was removed by the Hirina team. Reason: ${p.reason}`],
    ar: (p) => [`إزالة عرض — ${p.jobTitle}`, `أزال فريق Hirina العرض «${p.jobTitle}». السبب: ${p.reason}`],
  },
}

export const INVITATION_TEMPLATE: Record<Lang, (p: P) => [string, string]> = {
  fr: (p) => [`Invitation à rejoindre ${p.companyName} sur Hirina`, `${p.inviter} vous invite à rejoindre ${p.companyName} (rôle : ${p.role}).\nAcceptez l’invitation : ${p.link}\nCe lien expire le ${p.expires}.`],
  en: (p) => [`You're invited to join ${p.companyName} on Hirina`, `${p.inviter} invited you to join ${p.companyName} (role: ${p.role}).\nAccept the invitation: ${p.link}\nThis link expires on ${p.expires}.`],
  ar: (p) => [`دعوة للانضمام إلى ${p.companyName} على Hirina`, `دعاك ${p.inviter} للانضمام إلى ${p.companyName} (الدور: ${p.role}).\nاقبل الدعوة: ${p.link}\nتنتهي صلاحية الرابط في ${p.expires}.`],
}
