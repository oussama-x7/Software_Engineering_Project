import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Logo } from '../../components/ui/Logo'
import { Icon } from '../../components/ui/Icon'
import { AuthField } from '../../components/ui/AuthField'
import { useAuth, homeOf } from '../../context/AuthContext'
import { useLanguage } from '../../context/LanguageContext'
import { authApi, candidateApi, companyApi, reference } from '../../lib/endpoints'
import { errorMessage } from '../../lib/errors'
import { useApi, useT } from '../../lib/hooks'

type Role = 'choice' | 'candidate' | 'company' | 'admin'
const SIZES = ['1-10', '11-50', '51-200', '201-500', '500+']

const splitName = (full: string) => {
  const parts = full.trim().split(/\s+/).filter(Boolean)
  return { first: parts[0] ?? '', last: parts.slice(1).join(' ') }
}

export function AuthSuite({ initialMode = 'signup', initialRole = 'choice' }: { initialMode?: 'login' | 'signup'; initialRole?: 'choice' | 'candidate' }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, loading, login, logout } = useAuth()
  const { language } = useLanguage()
  const t = useT()

  const [role, setRole] = useState<Role>(initialRole)
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode)
  const [step, setStep] = useState(1)
  const [emailSent, setEmailSent] = useState(false)
  const [passwordResetView, setPasswordResetView] = useState<'request' | 'sent' | null>(null)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordResetComplete, setPasswordResetComplete] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [f, setF] = useState({
    email: '', password: '', fullName: '', phone: '', wilayaId: '', terms: false,
    legalName: '', industryId: '', sizeRange: '51-200', website: '',
  })
  const [docs, setDocs] = useState<{ rc?: File; nif?: File }>({})
  const isResetPasswordPage = location.pathname === '/reset-password'
  const resetTokenHash = new URLSearchParams(location.search).get('token_hash')
  const from = (location.state as { from?: { pathname: string; search?: string } } | null)?.from
  const target = from ? `${from.pathname}${from.search ?? ''}` : undefined

  const wilayas = useApi(() => reference.wilayas(language), [language])
  const industries = useApi(() => reference.industries(language), [language])

  // Visiting /login while already signed in goes straight to the user's space.
  const redirected = useRef(false)
  useEffect(() => {
    if (!loading && user && !isResetPasswordPage && !redirected.current) { redirected.current = true; navigate(target ?? homeOf(user.role), { replace: true }) }
  }, [loading, user, navigate, target, isResetPasswordPage])

  const text = (k: 'email' | 'password' | 'fullName' | 'phone' | 'legalName' | 'website') => ({
    value: f[k], onChange: (e: ChangeEvent<HTMLInputElement>) => setF((s) => ({ ...s, [k]: e.target.value })),
  })
  const pick = (k: 'wilayaId' | 'industryId' | 'sizeRange') => ({
    value: f[k], onChange: (e: ChangeEvent<HTMLSelectElement>) => setF((s) => ({ ...s, [k]: e.target.value })),
  })
  const reset = (next: Role) => { setRole(next); setStep(1); setError(null); setEmailSent(false); setPasswordResetView(null) }

  /** Runs an async action with a shared busy/error state. */
  const run = async (action: () => Promise<void>) => {
    setBusy(true); setError(null)
    try { await action() } catch (e) { setError(errorMessage(e, language)) } finally { setBusy(false) }
  }
  const fail = (msg: { fr: string; en: string; ar: string }) => { setError(t(msg)); return false }

  /* ---------- candidate ---------- */
  const candidateLogin = () => run(async () => {
    const u = await login(f.email.trim(), f.password)
    navigate(target ?? homeOf(u.role))
  })

  const requestPasswordReset = () => run(async () => {
    const email = f.email.trim().toLowerCase()
    if (!email) return void fail({ fr: 'Saisissez votre adresse e-mail.', en: 'Enter your email address.', ar: 'أدخل عنوان بريدك الإلكتروني.' })
    await authApi.forgotPassword(email)
    setPasswordResetView('sent')
  })

  const updatePassword = () => run(async () => {
    if (!resetTokenHash) return void fail({ fr: 'Ce lien de réinitialisation est invalide ou expiré.', en: 'This password reset link is invalid or expired.', ar: 'رابط إعادة تعيين كلمة المرور غير صالح أو منتهي الصلاحية.' })
    if (newPassword.length < 8 || newPassword.length > 128) return void fail({ fr: 'Le mot de passe doit contenir entre 8 et 128 caractères.', en: 'Password must be between 8 and 128 characters.', ar: 'يجب أن تتراوح كلمة المرور بين 8 و128 حرفًا.' })
    if (newPassword !== confirmPassword) return void fail({ fr: 'Les mots de passe ne correspondent pas.', en: 'The passwords do not match.', ar: 'كلمتا المرور غير متطابقتين.' })
    await authApi.resetPassword(resetTokenHash, newPassword)
    setPasswordResetComplete(true)
  })

  const candidateSignup = () => run(async () => {
    const { first, last } = splitName(f.fullName)
    if (!first || !last) return void fail({ fr: 'Indiquez votre nom et prénom.', en: 'Enter your first and last name.', ar: 'أدخل اسمك ولقبك.' })
    if (!f.terms) return void fail({ fr: 'Veuillez accepter les conditions d’utilisation.', en: 'Please accept the terms of use.', ar: 'يرجى قبول شروط الاستخدام.' })
    const res = await authApi.register({
      email: f.email.trim().toLowerCase(), password: f.password, firstName: first, lastName: last,
      phone: f.phone.trim() || undefined, preferredLanguage: language,
    })
    if (res.status === 'pending') return setEmailSent(true) // email confirmation is enabled in Supabase
    await login(f.email.trim(), f.password)
    if (f.wilayaId) await candidateApi.updateProfile({ wilayaId: Number(f.wilayaId) }).catch(() => undefined)
    navigate(target ?? '/candidate')
  })

  /* ---------- company (4 steps; step 2 creates the account) ---------- */
  const companyNext = () => run(async () => {
    if (step === 1) {
      const { first, last } = splitName(f.fullName)
      if (!first || !last || !f.email.trim() || !f.password) return void fail({ fr: 'Renseignez tous les champs.', en: 'Fill in all fields.', ar: 'املأ جميع الحقول.' })
      return setStep(2)
    }
    if (step === 2) {
      if (!f.legalName.trim() || !f.wilayaId) return void fail({ fr: 'Raison sociale et wilaya obligatoires.', en: 'Company name and wilaya are required.', ar: 'اسم الشركة والولاية مطلوبان.' })
      const { first, last } = splitName(f.fullName)
      const res = await authApi.registerCompany({
        owner: { email: f.email.trim().toLowerCase(), password: f.password, firstName: first, lastName: last, phone: f.phone.trim() || undefined, preferredLanguage: language },
        company: {
          legalName: f.legalName.trim(), wilayaId: Number(f.wilayaId), sizeRange: f.sizeRange,
          industryId: f.industryId ? Number(f.industryId) : undefined, websiteUrl: f.website.trim() || undefined,
        },
      })
      if (res.status === 'pending') return setEmailSent(true)
      await login(f.email.trim(), f.password) // needed to upload the verification documents
      return setStep(3)
    }
    if (step === 3) {
      if (!docs.rc && !docs.nif) return void fail({ fr: 'Ajoutez au moins un document.', en: 'Add at least one document.', ar: 'أضف وثيقة واحدة على الأقل.' })
      if (docs.rc) await companyApi.uploadDocument('commercial_register', docs.rc)
      if (docs.nif) await companyApi.uploadDocument('tax_id', docs.nif)
      return setStep(4)
    }
    if (step === 4) { await companyApi.submitVerification(); return setStep(5) }
    navigate('/company-admin')
  })

  /* ---------- admin ---------- */
  const adminLogin = () => run(async () => {
    const u = await login(f.email.trim(), f.password)
    if (u.role !== 'admin') {
      await logout()
      return void fail({ fr: 'Accès réservé au personnel autorisé.', en: 'Access restricted to authorised staff.', ar: 'الدخول مخصص للموظفين المصرّح لهم.' })
    }
    navigate('/admin')
  })

  const errorBox = error && <p className="form-error" role="alert">{error}</p>
  const docPick = (key: 'rc' | 'nif', title: string, hint: string) => (
    <label className={`upload-zone ${docs[key] ? 'done' : ''}`}>
      {docs[key] ? '✓' : '↑'}<b>{title}</b><span>{docs[key]?.name ?? hint}</span>
      <input type="file" hidden accept=".pdf,.png,.jpg,.jpeg" onChange={(e) => setDocs((d) => ({ ...d, [key]: e.target.files?.[0] }))} />
    </label>
  )

  return <div className={`auth-page ${role === 'admin' ? 'admin-auth' : ''}`}><div className="auth-brand"><Logo light/><div><span className="kicker">{role === 'admin' ? 'SÉCURITÉ HIRINA' : 'UN COMPTE. TOUTES VOS OPPORTUNITÉS.'}</span><h1>{role === 'admin' ? 'Accès protégé.' : 'Votre carrière commence ici.'}</h1><p>{role === 'admin' ? 'Accès strictement réservé au personnel autorisé. Toutes les connexions sont auditées.' : 'Postulez auprès des meilleures entreprises d’Algérie et suivez tout depuis un seul espace.'}</p></div><small>FR · AR · EN</small></div>
    <main className="auth-main">
      {isResetPasswordPage ? <section className="auth-box">
        <button className="auth-back" onClick={() => navigate('/login')}>{t({ fr: '← Retour à la connexion', en: '← Back to sign in', ar: '← العودة إلى تسجيل الدخول' })}</button>
        <span className="kicker">{t({ fr: 'SÉCURITÉ DU COMPTE', en: 'ACCOUNT SECURITY', ar: 'أمان الحساب' })}</span>
        <h2>{passwordResetComplete ? t({ fr: 'Mot de passe mis à jour', en: 'Password updated', ar: 'تم تحديث كلمة المرور' }) : t({ fr: 'Réinitialiser le mot de passe', en: 'Reset your password', ar: 'إعادة تعيين كلمة المرور' })}</h2>
        {passwordResetComplete
          ? <><p>{t({ fr: 'Votre mot de passe a été modifié. Vous pouvez maintenant vous connecter.', en: 'Your password has been changed. You can now sign in.', ar: 'تم تغيير كلمة المرور. يمكنك تسجيل الدخول الآن.' })}</p><button className="btn wide" onClick={() => navigate('/login', { replace: true })}>{t({ fr: 'Se connecter', en: 'Sign in', ar: 'تسجيل الدخول' })}</button></>
          : !resetTokenHash
            ? <><p className="form-error">{t({ fr: 'Ce lien de réinitialisation est invalide ou expiré. Demandez un nouveau lien depuis la page de connexion.', en: 'This password reset link is invalid or expired. Request a new link from the sign-in page.', ar: 'رابط إعادة تعيين كلمة المرور غير صالح أو منتهي الصلاحية. اطلب رابطًا جديدًا من صفحة تسجيل الدخول.' })}</p><button className="btn wide" onClick={() => navigate('/login', { replace: true })}>{t({ fr: 'Retour à la connexion', en: 'Back to sign in', ar: 'العودة إلى تسجيل الدخول' })}</button></>
            : <>
              <p>{t({ fr: 'Choisissez un nouveau mot de passe (8 caractères minimum).', en: 'Choose a new password (at least 8 characters).', ar: 'اختر كلمة مرور جديدة (8 أحرف على الأقل).' })}</p>
              <AuthField label={t({ fr: 'Nouveau mot de passe', en: 'New password', ar: 'كلمة المرور الجديدة' })} placeholder="••••••••" type="password" autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
              <AuthField label={t({ fr: 'Confirmer le nouveau mot de passe', en: 'Confirm new password', ar: 'تأكيد كلمة المرور الجديدة' })} placeholder="••••••••" type="password" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
              {errorBox}
              <button className="btn wide" disabled={busy} onClick={updatePassword}>{busy ? '…' : t({ fr: 'Réinitialiser', en: 'Reset password', ar: 'إعادة تعيين كلمة المرور' })}</button>
            </>}
      </section>
      : passwordResetView === 'request' ? <section className="auth-box">
        <button className="auth-back" onClick={() => { setPasswordResetView(null); setError(null) }}>{t({ fr: '← Retour à la connexion', en: '← Back to sign in', ar: '← العودة إلى تسجيل الدخول' })}</button>
        <span className="kicker">{t({ fr: 'RÉCUPÉRATION DU COMPTE', en: 'ACCOUNT RECOVERY', ar: 'استعادة الحساب' })}</span>
        <h2>{t({ fr: 'Mot de passe oublié ?', en: 'Forgot password?', ar: 'هل نسيت كلمة المرور؟' })}</h2>
        <p>{t({ fr: 'Saisissez l’adresse e-mail associée à votre compte. Si un compte existe, nous enverrons un lien de réinitialisation.', en: 'Enter the email address linked to your account. If an account exists, we’ll send a reset link.', ar: 'أدخل عنوان البريد الإلكتروني المرتبط بحسابك. إذا كان الحساب موجودًا، فسنرسل رابط إعادة التعيين.' })}</p>
        <AuthField label={t({ fr: 'Adresse email', en: 'Email address', ar: 'البريد الإلكتروني' })} placeholder="nom@exemple.dz" type="email" autoComplete="email" {...text('email')} required />
        {errorBox}
        <button className="btn wide" disabled={busy} onClick={requestPasswordReset}>{busy ? '…' : t({ fr: 'Envoyer le lien', en: 'Send reset link', ar: 'إرسال رابط إعادة التعيين' })}</button>
      </section>
      : passwordResetView === 'sent' ? <section className="auth-box success-state">
        <div className="success-icon">✓</div><span className="kicker">{t({ fr: 'VÉRIFIEZ VOTRE EMAIL', en: 'CHECK YOUR EMAIL', ar: 'تحقق من بريدك الإلكتروني' })}</span>
        <h2>{t({ fr: 'Consultez votre boîte mail', en: 'Check your inbox', ar: 'تحقق من صندوق الوارد' })}</h2>
        <p>{t({ fr: 'Si un compte existe pour', en: 'If an account exists for', ar: 'إذا كان هناك حساب مرتبط بـ' })} <b>{f.email}</b>, {t({ fr: 'vous recevrez un lien pour choisir un nouveau mot de passe.', en: 'you’ll receive a link to choose a new password.', ar: 'فستتلقى رابطًا لاختيار كلمة مرور جديدة.' })}</p>
        <button className="btn wide" onClick={() => setPasswordResetView(null)}>{t({ fr: 'Retour à la connexion', en: 'Back to sign in', ar: 'العودة إلى تسجيل الدخول' })}</button>
      </section>
      : <>
      {role === 'choice' && <section className="auth-box choice"><span className="kicker">BIENVENUE</span><h2>Se connecter en tant que</h2><p>Choisissez l’espace qui vous correspond.</p>
        <button onClick={() => { reset('candidate'); setMode('login') }}><span className="choice-icon"><Icon name="user"/></span><div><b>Candidat</b><small>Rechercher, postuler et suivre mes candidatures</small></div><Icon name="arrow"/></button>
        <button onClick={() => { reset('company'); setMode('login') }}><span className="choice-icon gold"><Icon name="brief"/></span><div><b>Entreprise</b><small>Publier des offres et gérer mes recrutements</small></div><Icon name="arrow"/></button>
        <small>Besoin d’aide ? <u>Contacter l’assistance</u></small></section>}

      {role === 'candidate' && !emailSent && <section className="auth-box"><button className="auth-back" onClick={() => reset('choice')}>← Retour</button><span className="kicker">ESPACE CANDIDAT</span><h2>{mode === 'signup' ? 'Créez votre compte' : 'Ravi de vous revoir'}</h2><p>{mode === 'signup' ? 'Un seul profil pour toutes vos candidatures.' : 'Connectez-vous pour suivre vos opportunités.'}</p>
        <div className="segmented"><button className={mode === 'login' ? 'active' : ''} onClick={() => { setMode('login'); setError(null) }}>Connexion</button><button className={mode === 'signup' ? 'active' : ''} onClick={() => { setMode('signup'); setError(null) }}>Inscription</button></div>
        {mode === 'signup' && <AuthField label="Nom et prénom" placeholder="Nadia Benali" autoComplete="name" {...text('fullName')} />}
        <AuthField label="Adresse email" placeholder="nadia.benali@email.dz" type="email" autoComplete="email" {...text('email')} />
        {mode === 'signup' && <div className="field-pair"><AuthField label="Téléphone" placeholder="0550 12 34 56" autoComplete="tel" {...text('phone')} /><label className="auth-field">Wilaya<select {...pick('wilayaId')}><option value="">—</option>{wilayas.data?.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select></label></div>}
        <AuthField label="Mot de passe" placeholder="••••••••••" type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} {...text('password')} />
        {mode === 'login' && <button className="forgot" type="button" onClick={() => { setError(null); setPasswordResetView('request') }}>{t({ fr: 'Mot de passe oublié ?', en: 'Forgot password?', ar: 'هل نسيت كلمة المرور؟' })}</button>}
        {mode === 'signup' && <label className="check-line"><input type="checkbox" checked={f.terms} onChange={(e) => setF((s) => ({ ...s, terms: e.target.checked }))}/> J’accepte les conditions d’utilisation.</label>}
        {errorBox}
        <button className="btn wide" disabled={busy} onClick={mode === 'signup' ? candidateSignup : candidateLogin}>{busy ? '…' : mode === 'signup' ? 'Créer mon compte' : 'Se connecter'}</button>
        <button className="company-link-auth" onClick={() => { reset('company'); setMode('login') }}>Vous êtes une entreprise ?</button></section>}

      {emailSent && <section className="auth-box success-state"><div className="success-icon">✓</div><span className="kicker">VÉRIFIEZ VOTRE EMAIL</span><h2>Un message vous attend.</h2><p>Nous avons envoyé un lien à <b>{f.email}</b>. Cliquez dessus pour activer votre compte, puis connectez-vous.</p><button className="secondary wide" onClick={() => { setEmailSent(false); setMode('login'); setRole('candidate'); setStep(1) }}>Se connecter</button></section>}

      {role === 'company' && !emailSent && (mode === 'login' && step === 1
        ? <section className="auth-box"><button className="auth-back" onClick={() => reset('choice')}>← Retour</button><span className="kicker">ESPACE ENTREPRISE</span><h2>Ravi de vous revoir</h2><p>Connectez-vous pour gérer vos recrutements.</p>
            <AuthField label="Email professionnel" placeholder="karim@atlas-tech.dz" type="email" autoComplete="email" {...text('email')} />
            <AuthField label="Mot de passe" placeholder="••••••••••" type="password" autoComplete="current-password" {...text('password')} />
            <button className="forgot" type="button" onClick={() => { setError(null); setPasswordResetView('request') }}>{t({ fr: 'Mot de passe oublié ?', en: 'Forgot password?', ar: 'هل نسيت كلمة المرور؟' })}</button>
            {errorBox}
            <button className="btn wide" disabled={busy} onClick={candidateLogin}>{busy ? '…' : 'Se connecter'}</button>
            <button className="company-link-auth" onClick={() => setMode('signup')}>Créer un espace entreprise</button></section>
        : <section className="auth-box company-signup"><button className="auth-back" onClick={() => reset('choice')}>← Retour</button><span className="kicker">CRÉER UN ESPACE ENTREPRISE</span><h2>{step === 1 ? 'Votre compte propriétaire' : step === 2 ? 'Parlez-nous de votre entreprise' : step === 3 ? 'Documents de vérification' : step === 4 ? 'Importez votre identité' : 'Compte en cours de vérification'}</h2><div className="step-dots">{[1, 2, 3, 4].map((x) => <i className={step >= x ? 'active' : ''} key={x}/>)}</div>
          {step === 1 && <><AuthField label="Nom et prénom" placeholder="Karim Amrane" autoComplete="name" {...text('fullName')} /><AuthField label="Email professionnel" placeholder="karim@atlas-tech.dz" type="email" autoComplete="email" {...text('email')} /><div className="field-pair"><AuthField label="Téléphone" placeholder="+213 550 12 34 56" autoComplete="tel" {...text('phone')} /><AuthField label="Mot de passe" placeholder="••••••••" type="password" autoComplete="new-password" {...text('password')} /></div></>}
          {step === 2 && <><AuthField label="Raison sociale" placeholder="Atlas Tech Alger" {...text('legalName')} /><div className="field-pair"><label className="auth-field">Secteur<select {...pick('industryId')}><option value="">—</option>{industries.data?.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}</select></label><label className="auth-field">Taille<select {...pick('sizeRange')}>{SIZES.map((s) => <option key={s} value={s}>{s.replace('-', '–')} {t({ fr: 'employés', en: 'employees', ar: 'موظف' })}</option>)}</select></label></div><div className="field-pair"><label className="auth-field">Wilaya<select {...pick('wilayaId')}><option value="">—</option>{wilayas.data?.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select></label><AuthField label="Site officiel" placeholder="https://atlas-tech.dz" {...text('website')} /></div></>}
          {step === 3 && <><p>La vérification est obligatoire avant de publier des offres.</p>{docPick('rc', 'Registre de commerce', 'PDF, JPG ou PNG · 10 Mo max.')}{docPick('nif', 'NIF ou NIS', 'Document officiel lisible')}</>}
          {step === 4 && <div className="import-prompt"><div>◎</div><h3>Votre site devient votre portail carrière</h3><p>Nous importons logo, couleurs, polices et images automatiquement.</p><button className="secondary wide" disabled title="Bientôt disponible">Importer depuis mon site</button><button className="sync" onClick={() => undefined}>Configurer plus tard</button></div>}
          {step === 5 && <div className="pending-screen"><div className="pending-icon">⌛</div><p>Notre équipe vérifie vos documents. Vous recevrez un email sous 1 à 2 jours ouvrés.</p><div><span className="done">✓ Compte créé</span><span className="active">● Vérification en cours</span><span>○ Publication activée</span></div></div>}
          {errorBox}
          <button className="btn wide" disabled={busy} onClick={companyNext}>{busy ? '…' : step < 4 ? 'Continuer' : step === 4 ? 'Envoyer mon dossier' : 'Accéder au tableau de bord'}</button></section>)}

      {role === 'admin' && <section className="auth-box admin-box"><div className="shield">◇</div><span className="kicker">ACCÈS ADMINISTRATEUR</span><h2>Identification sécurisée</h2><p>Accès réservé au personnel autorisé.</p>
        <AuthField label="Email professionnel" placeholder="admin@hirina.dz" type="email" autoComplete="email" {...text('email')} />
        <AuthField label="Mot de passe" placeholder="••••••••••" type="password" autoComplete="current-password" {...text('password')} />
        {errorBox}
        <button className="admin-submit" disabled={busy} onClick={adminLogin}>{busy ? '…' : 'Continuer'}</button>
        <small>Après 5 tentatives incorrectes, votre compte sera temporairement verrouillé.</small></section>}

      <button className="hidden-admin" onClick={() => { reset('admin'); setMode('login') }}>Accès personnel</button>
      </>}
    </main></div>
}
