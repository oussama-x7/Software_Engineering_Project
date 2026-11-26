import { Icon } from '../ui/Icon'
import type { Job, ScreenKey } from '../../types'

export function JobCard({ job, go, compact = false }: { job: Job; go: (v: ScreenKey) => void; compact?: boolean }) {
  return <article className={`job-card ${compact ? 'compact' : ''}`} onClick={() => go('job')}>
    <div className="job-top"><div className="company-mark">{job.mark}</div><button className="bookmark" aria-label="Sauvegarder">♡</button></div>
    <div><div className="verified"><Icon name="check" size={12}/> Vérifiée</div><h3>{job.title}</h3><p className="company-name">{job.company}</p></div>
    <div className="job-meta"><span><Icon name="pin" size={16}/>{job.place}</span><span>{job.type}</span></div>
    <div className="job-bottom"><strong>{job.salary}</strong><small>{job.age}</small></div>
  </article>
}
