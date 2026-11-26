import { Icon } from '../ui/Icon'
import type { CandidateApplication } from '../../types'

export function ApplicationRow({ application }: { application: CandidateApplication }) {
  const { title, company, place, mark, status, updated } = application
  const statusClass = status === 'Entretien' ? 's0' : status === 'En examen' ? 's1' : 's2'

  return (
    <button className="table-row" type="button">
      <div className="company-mark">{mark}</div>
      <div className="cell-main">
        <b>{title}</b>
        <small>{company} · {place}</small>
      </div>
      <span className={`status ${statusClass}`}>{status}</span>
      <small>{updated}</small>
      <Icon name="arrow" />
    </button>
  )
}
