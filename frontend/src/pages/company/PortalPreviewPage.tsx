import { useState } from 'react'
import { MiniPortal } from '../../components/shared/MiniPortal'
import { Icon } from '../../components/ui/Icon'
import { brandData } from '../../data/mockData'
import type { Brand } from '../../types'

export function PortalProof() {
  const [brand,setBrand]=useState<Brand>('atlas')
  const [device,setDevice]=useState<'desktop'|'mobile'>('desktop')
  const [apply,setApply]=useState(false)
  return <div className="proof-page"><div className="proof-head"><div><span className="kicker">PREUVE WHITE-LABEL</span><h1>Une plateforme. Trois identités.</h1></div><div className="proof-tabs">{(['atlas','tassili','bank'] as Brand[]).map(x=><button className={brand===x?'active':''} onClick={()=>setBrand(x)} key={x}>{brandData[x].name}</button>)}</div><div className="device-toggle"><button className={device==='desktop'?'active':''} onClick={()=>setDevice('desktop')}>Desktop</button><button className={device==='mobile'?'active':''} onClick={()=>setDevice('mobile')}>Mobile</button></div></div><div className={`proof-canvas ${device}`}><MiniPortal brand={brand} mobile={device==='mobile'} onApply={()=>setApply(true)}/></div><div className="embed-note"><span>APERÇU INTÉGRÉ</span> Ce portail peut aussi être intégré en iframe dans le site officiel, sans rupture visuelle. <code>&lt;iframe src="hirina.dz/e/{brand}" /&gt;</code></div>{apply&&<div className={`modal-wrap branded ${brand}`}><div className="modal brand-modal"><button className="close" onClick={()=>setApply(false)}>×</button><b className="brand-modal-logo">{brandData[brand].logo}</b><span className="verified"><Icon name="check" size={12}/> Employeur vérifié</span><h2>Vous postulez chez {brandData[brand].name}</h2><p>Développeur Full-Stack · Alger</p><label>Votre CV<select><option>CV_Nadia_Benali_2025.pdf</option></select></label><button className="brand-submit">Continuer</button><small>Votre compte candidat Hirina protège et suit votre candidature.</small></div></div>}</div>
}
