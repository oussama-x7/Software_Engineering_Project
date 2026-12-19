import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Icon } from '../ui/Icon'
import { useAuth } from '../../context/AuthContext'
import { candidateApi } from '../../lib/endpoints'
import type { Job, ScreenKey } from '../../types'

export function JobCard({ job, go, compact = false }: { job: Job; go: (v: ScreenKey) => void; compact?: boolean }) {
  const navigate = useNavigate()
  const { role } = useAuth()
  const [saved, setSaved] = useState(false)

  const open = () => (job.id ? navigate(`/jobs/${job.id}`) : go('job'))
  const save = async (e: React.MouseEvent) => {
    e.stopPropagation()
    if (!job.id) return
    if (role !== 'candidate') return navigate('/login')
    try { await candidateApi.saveJob(job.id); setSaved(true) } catch { /* keep the heart unfilled */ }
  }

  return <article className={`job-card ${compact ? 'compact' : ''}`} onClick={open}>
    <div className="job-top">
      <div className="company-mark">{job.logoUrl ? <img src={job.logoUrl} alt="" /> : job.mark}</div>
      <button className="bookmark" aria-label="Sauvegarder" onClick={save}>{saved ? '♥' : '♡'}</button>
    </div>
    <div><div className="verified"><Icon name="check" size={12}/> Vérifiée</div><h3>{job.title}</h3><p className="company-name">{job.company}</p></div>
    <div className="job-meta"><span><Icon name="pin" size={16}/>{job.place}</span><span>{job.type}</span></div>
    <div className="job-bottom"><strong>{job.salary}</strong><small>{job.age}</small></div>
  </article>
}
