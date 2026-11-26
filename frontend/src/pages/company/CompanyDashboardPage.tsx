import { Icon } from '../../components/ui/Icon'
import { Stat } from '../../components/shared/Stat'
import { companyDashboardStats, recruitmentActivity, recruitmentFunnel } from '../../data/mockData'
import type { ScreenKey } from '../../types'

export function Company({ go }: {go:(v:ScreenKey)=>void}) {
  return <main className="dash">
    <div className="verified-banner"><Icon name="check"/><div><b>Votre entreprise est vérifiée</b><p>Votre portail est public et vos offres sont visibles.</p></div><button onClick={()=>go('portal')}>Voir le portail →</button></div>
    <div className="dash-head"><div><span className="kicker">ATLAS TECH ALGER</span><h1>Tableau de bord</h1><p>Voici ce qui se passe dans votre recrutement.</p></div><button className="btn">+ Créer une offre</button></div>
    <div className="stats">{companyDashboardStats.map(stat => <Stat key={stat.label} {...stat} />)}</div>
    <div className="company-dash-grid"><section className="panel funnel"><div className="section-head"><h2>Pipeline de recrutement</h2><select><option>30 derniers jours</option></select></div><div className="bars">{recruitmentFunnel.map(item=><div key={item.label}><span>{item.label}</span><i style={{width:`${item.width}%`}}/><b>{item.count}</b></div>)}</div></section><section className="panel activity"><h2>Activité récente</h2>{recruitmentActivity.map((item,i)=><div key={item}><span className={`dot d${i}`}/><p>{item}<small>{`Il y a ${i+1} h`}</small></p></div>)}</section></div>
  </main>
}
