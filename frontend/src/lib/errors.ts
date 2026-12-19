import type { Language } from '../types'
import { ApiError } from './api'

type Tri = { fr: string; en: string; ar: string }

/** Human-readable messages for API error codes, in the three supported languages. */
const MESSAGES: Record<string, Tri> = {
  INVALID_CREDENTIALS: { fr: 'Email ou mot de passe incorrect.', en: 'Incorrect email or password.', ar: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.' },
  EMAIL_NOT_VERIFIED: { fr: 'Veuillez d’abord confirmer votre adresse email.', en: 'Please confirm your email address first.', ar: 'يرجى تأكيد بريدك الإلكتروني أولاً.' },
  EMAIL_IN_USE: { fr: 'Cette adresse email est déjà utilisée.', en: 'This email address is already in use.', ar: 'هذا البريد الإلكتروني مستخدم بالفعل.' },
  EMAIL_ADDRESS_INVALID: { fr: 'Cette adresse email n’est pas acceptée.', en: 'This email address is not accepted.', ar: 'عنوان البريد الإلكتروني غير مقبول.' },
  ACCOUNT_SUSPENDED: { fr: 'Ce compte est suspendu.', en: 'This account is suspended.', ar: 'هذا الحساب موقوف.' },
  RATE_LIMITED: { fr: 'Trop de tentatives. Réessayez dans quelques minutes.', en: 'Too many attempts. Try again in a few minutes.', ar: 'محاولات كثيرة. حاول مجدداً بعد دقائق.' },
  TOO_MANY_ATTEMPTS: { fr: 'Trop de tentatives. Réessayez dans quelques minutes.', en: 'Too many attempts. Try again in a few minutes.', ar: 'محاولات كثيرة. حاول مجدداً بعد دقائق.' },
  NETWORK_ERROR: { fr: 'Impossible de joindre le serveur. Vérifiez que le backend est démarré.', en: 'Cannot reach the server. Check that the backend is running.', ar: 'تعذّر الاتصال بالخادم. تأكد من تشغيله.' },
  ALREADY_APPLIED: { fr: 'Vous avez déjà postulé à cette offre.', en: 'You have already applied to this job.', ar: 'لقد تقدمت لهذه الوظيفة من قبل.' },
  JOB_NOT_FOUND: { fr: 'Cette offre n’est plus disponible.', en: 'This job is no longer available.', ar: 'هذه الوظيفة لم تعد متاحة.' },
  PORTAL_NOT_FOUND: { fr: 'Ce portail n’existe pas ou n’est pas publié.', en: 'This portal does not exist or is not published.', ar: 'هذه البوابة غير موجودة أو غير منشورة.' },
  INVALID_ANSWERS: { fr: 'Certaines réponses sont invalides.', en: 'Some answers are invalid.', ar: 'بعض الإجابات غير صالحة.' },
  UNSUPPORTED_FILE_TYPE: { fr: 'Type de fichier non accepté.', en: 'Unsupported file type.', ar: 'نوع الملف غير مدعوم.' },
  FILE_TOO_LARGE: { fr: 'Fichier trop volumineux.', en: 'File is too large.', ar: 'الملف كبير جداً.' },
  RESUME_LIMIT_REACHED: { fr: 'Nombre maximal de CV atteint.', en: 'Maximum number of CVs reached.', ar: 'تم بلوغ الحد الأقصى للسير الذاتية.' },
  DOCUMENTS_REQUIRED: { fr: 'Ajoutez au moins un document de vérification.', en: 'Add at least one verification document.', ar: 'أضف وثيقة توثيق واحدة على الأقل.' },
  COMPANY_NOT_VERIFIED: { fr: 'Votre entreprise doit d’abord être vérifiée.', en: 'Your company must be verified first.', ar: 'يجب توثيق شركتك أولاً.' },
  INVALID_TRANSITION: { fr: 'Ce changement de statut n’est pas autorisé.', en: 'This status change is not allowed.', ar: 'تغيير الحالة هذا غير مسموح.' },
  CONCURRENT_UPDATE: { fr: 'Quelqu’un a modifié ce dossier. Actualisez la page.', en: 'Someone else updated this record. Refresh the page.', ar: 'قام شخص آخر بتعديل هذا السجل. حدّث الصفحة.' },
  INSUFFICIENT_PERMISSIONS: { fr: 'Vous n’avez pas les droits pour cette action.', en: 'You do not have permission for this action.', ar: 'ليست لديك صلاحية لهذا الإجراء.' },
  ACTIVE_JOBS_LIMIT: { fr: 'Nombre maximal d’offres actives atteint.', en: 'Maximum number of active jobs reached.', ar: 'تم بلوغ الحد الأقصى للوظائف النشطة.' },
  INVALID_STATE: { fr: 'Action impossible dans l’état actuel.', en: 'Not possible in the current state.', ar: 'الإجراء غير ممكن في الحالة الحالية.' },
  DATABASE_UNAVAILABLE: { fr: 'Le serveur ne peut pas joindre la base de données. Vérifiez la configuration du backend.', en: 'The server cannot reach the database. Check the backend configuration.', ar: 'تعذّر على الخادم الوصول إلى قاعدة البيانات. تحقق من إعدادات الخادم.' },
  SIGNUP_DISABLED: { fr: 'Les inscriptions sont désactivées.', en: 'Sign-ups are disabled.', ar: 'التسجيل معطّل.' },
}
const FALLBACK: Tri = { fr: 'Une erreur est survenue. Réessayez.', en: 'Something went wrong. Please try again.', ar: 'حدث خطأ. حاول مجدداً.' }

export function errorMessage(e: unknown, lang: Language): string {
  if (!(e instanceof ApiError)) return FALLBACK[lang]
  const known = MESSAGES[e.code]
  if (known) return known[lang]
  if (e.details?.length) return e.details.map((d) => `${d.field}: ${d.message}`).join(' · ')
  return e.message || FALLBACK[lang]
}
