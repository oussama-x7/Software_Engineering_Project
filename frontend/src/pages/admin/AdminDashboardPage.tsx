import { useState } from 'react'
import { Icon } from '../../components/ui/Icon'
import { Stat } from '../../components/shared/Stat'
import { adminDashboardStats, verificationQueue } from '../../data/mockData'
import type { ScreenKey } from '../../types'

export function Admin({go}:{go:(v:ScreenKey)=>void}) {
  const [approved,setApproved]=useState(false)
  return     <main className="dash admin"><div className="dash-head"><div><span className="kicker">ADMINISTRATION</span><h1>Pilotage de la plateforme</h1><p>Surveillez la qualité et accompagnez les entreprises.</p></div><button className="secondary"><Icon name="bell"/> Alertes</button></div><div className="stats">{adminDashboardStats.map(stat => <Stat key={stat.label} {...stat} />)}</div><section className="panel"><div className="section-head"><div><span className="kicker">ACTION REQUISE</span><h2>File de vérification</h2></div><span className="queue">18 en attente</span></div><div className="table">{verificationQueue.map((item,i)=><div className="table-row" key={item.company}><div className="company-mark">{item.company.split(' ').map(y=>y[0]).join('')}</div><div className="cell-main"><b>{item.company}</b><small>{item.location} · {item.sector}</small></div><small>Dossier reçu il y a {i+1} j</small><span className="status pending">À examiner</span>{i===0?<button className={approved?'approved':'btn small'} onClick={()=>setApproved(true)}>{approved?'✓ Approuvée':'Examiner'}</button>:<button className="secondary small">Examiner</button>}</div>)}</div></section></main>
}
