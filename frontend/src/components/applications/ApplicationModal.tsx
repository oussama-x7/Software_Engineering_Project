import { useState } from 'react'

export function ApplicationModal({
  onClose,
  onSubmit,
}: {
  onClose: () => void
  onSubmit: () => void
}) {
  const [submitted, setSubmitted] = useState(false)

  const submit = () => {
    setSubmitted(true)
    onSubmit()
  }

  return (
    <div className="modal-wrap" onMouseDown={onClose}>
      <div className="modal" onMouseDown={event => event.stopPropagation()}>
        <button className="close" onClick={onClose}>×</button>
        <span className="kicker">CANDIDATURE</span>
        <h2>Vous postulez à Développeur Full-Stack</h2>
        <p>chez <b>Atlas Tech Alger</b></p>
        <label>CV à envoyer<select><option>CV_Nadia_Benali_2025.pdf</option></select></label>
        <label>Lettre de motivation <small>(facultatif)</small><textarea placeholder="Présentez brièvement votre motivation…" /></label>
        <button className="btn wide" onClick={submit} disabled={submitted}>Confirmer ma candidature</button>
        <small>En postulant, vous acceptez que votre profil soit partagé avec l’entreprise.</small>
      </div>
    </div>
  )
}
