import { useState } from 'react'
import { Header } from '../../components/shared/Header'
import { Icon } from '../../components/ui/Icon'
import { JobCard } from '../../components/jobs/JobCard'
import { contractTypes, jobFilters, jobs, otherFilterOptions } from '../../data/mockData'
import type { ScreenKey } from '../../types'

export function Search({ go }: { go: (v: ScreenKey) => void }) {
  const [filter, setFilter] = useState(false)
  return <><Header go={go}/><main className="page"><div className="search-title"><div><span className="kicker">2 480 OPPORTUNITÉS</span><h1>Trouvez votre prochain défi</h1></div><div className="inline-search"><Icon name="search"/><input defaultValue="Développeur"/><button className="btn">Rechercher</button></div></div>
    <button className="mobile-filter" onClick={()=>setFilter(!filter)}><Icon name="filter"/> Afficher les filtres</button>
    <div className="results-layout"><aside className={filter?'filters open':'filters'}><div className="filter-head"><b>Filtres</b><button>Réinitialiser</button></div>{jobFilters.map((f,i)=><div className="filter-group" key={f}><label>{f}</label>{i===2?contractTypes.map(x=><span key={x}><input type="checkbox"/>{x}</span>):<select>{otherFilterOptions.default.map(option=><option key={option}>{option}</option>)}</select>}</div>)}</aside>
      <section className="results"><div className="results-head"><p><b>126 offres</b> correspondent à votre recherche</p><select><option>Plus récentes</option><option>Meilleur salaire</option></select></div>{jobs.concat(jobs.slice(0,2)).map((j,i)=><JobCard key={j.title+i} job={j} go={go} compact/>)}</section>
    </div></main></>
}
