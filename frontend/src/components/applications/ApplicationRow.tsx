import { Icon } from '../ui/Icon'
import type { CandidateApplication } from '../../types'

const statusClassOf = (code: string | undefined, label: string) => {
  if (code) return code === 'interview' ? 's0' : code === 'under_review' ? 's1' : 's2'
  return label === 'Entretien' ? 's0' : label === 'En examen' ? 's1' : 's2'
}

export function ApplicationRow({ application }: { application: CandidateApplication }) {
  const { title, company, place, mark, logoUrl, status, statusCode, updated } = application

  return (
    <button className="table-row" type="button">
      <div className="company-mark">{logoUrl ? <img src={logoUrl} alt="" /> : mark}</div>
      <div className="cell-main">
        <b>{title}</b>
        <small>{company} · {place}</small>
      </div>
      <span className={`status ${statusClassOf(statusCode, status)}`}>{status}</span>
      <small>{updated}</small>
      <Icon name="arrow" />
    </button>
  )
}
