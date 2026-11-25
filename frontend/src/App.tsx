import { useState } from 'react'

type View = 'home' | 'search' | 'job' | 'portal' | 'candidate' | 'company' | 'pipeline' | 'admin' | 'import' | 'proof' | 'auth'

const jobs = [
  { title: 'Développeur Full-Stack', company: 'Atlas Tech Alger', place: 'Alger', type: 'CDI', salary: '120 000 – 160 000 DA', age: 'Il y a 2 jours', mark: 'AT' },
  { title: 'Responsable Logistique', company: 'Sahara Logistics', place: 'Oran', type: 'CDI', salary: '140 000 – 180 000 DA', age: 'Il y a 4 jours', mark: 'SL' },
  { title: 'Comptable senior', company: 'Tassili Foods', place: 'Sétif', type: 'CDD', salary: '95 000 – 120 000 DA', age: 'Il y a 5 jours', mark: 'TF' },
  { title: 'Ingénieur Génie Civil', company: 'Atlas Construction', place: 'Béjaïa', type: 'CDI', salary: '150 000 DA / mois', age: 'Hier', mark: 'AC' },
]

const Icon = ({ name, size = 20 }: { name: string; size?: number }) => {
  const paths: Record<string, React.ReactNode> = {
    search: <><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
    pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
    arrow: <><path d="M5 12h14M14 7l5 5-5 5"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
    user: <><circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/></>,
    brief: <><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5c0-1 1-2 2-2h4c1 0 2 1 2 2v2M3 12h18"/></>,
    chart: <><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></>,
    grid: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></>,
    filter: <path d="M4 5h16M7 12h10M10 19h4"/>,
  }
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>
}

function Logo({ light = false }: { light?: boolean }) {
  return <button className={`logo ${light ? 'light' : ''}`} onClick={() => location.reload()} aria-label="Hirina — accueil"><span className="logo-mark" aria-hidden="true"><svg viewBox="0 0 40 40"><rect className="logo-field" width="40" height="40" rx="11"/><path className="logo-letter" d="M9 10h7v7h8v-7h7v20h-7v-7h-8v7H9z"/><circle className="logo-accent" cx="31" cy="9" r="4.5"/></svg></span><b>Hirina</b></button>
}

function Header({ go }: { go: (v: View) => void }) {
  const [lang, setLang] = useState('FR')
  return <header className="header">
    <Logo />
    <nav><button onClick={() => go('search')}>Trouver un emploi</button><button onClick={() => go('portal')}>Entreprises</button><button>Conseils carrière</button></nav>
    <div className="header-actions">
      <button className="lang" onClick={() => setLang(lang === 'FR' ? 'AR' : lang === 'AR' ? 'EN' : 'FR')}>{lang}⌄</button>
      <button className="link" onClick={() => go('candidate')}>Connexion</button>
      <button className="btn small" onClick={() => go('company')}>Espace entreprise <Icon name="arrow" size={16}/></button>
    </div>
  </header>
}

function JobCard({ job, go, compact = false }: { job: typeof jobs[0]; go: (v: View) => void; compact?: boolean }) {
  return <article className={`job-card ${compact ? 'compact' : ''}`} onClick={() => go('job')}>
    <div className="job-top"><div className="company-mark">{job.mark}</div><button className="bookmark" aria-label="Sauvegarder">♡</button></div>
    <div><div className="verified"><Icon name="check" size={12}/> Vérifiée</div><h3>{job.title}</h3><p className="company-name">{job.company}</p></div>
    <div className="job-meta"><span><Icon name="pin" size={16}/>{job.place}</span><span>{job.type}</span></div>
    <div className="job-bottom"><strong>{job.salary}</strong><small>{job.age}</small></div>
  </article>
}

function Home({ go }: { go: (v: View) => void }) {
  return <div><Header go={go}/>
    <main>
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow">L’emploi algérien, réinventé</div>
          <h1>Votre talent.<br/><em>Leur prochaine réussite.</em></h1>
          <p>Découvrez les opportunités des entreprises les plus ambitieuses d’Algérie, réunies sur une seule plateforme.</p>
          <div className="search-box">
            <label><Icon name="search"/><input placeholder="Métier, compétence ou entreprise"/></label>
            <label><Icon name="pin"/><select defaultValue=""><option value="" disabled>Wilaya</option><option>Alger</option><option>Oran</option><option>Constantine</option><option>Sétif</option></select></label>
            <button className="btn" onClick={() => go('search')}>Rechercher</button>
          </div>
          <div className="chips"><span>Populaire</span>{['Développement','Finance','Logistique','Ingénierie'].map(x => <button key={x} onClick={() => go('search')}>{x}</button>)}</div>
        </div>
        <div className="hero-art">
          <img src="https://images.unsplash.com/photo-1605692024639-04377ef2fd90?auto=format&fit=crop&w=1000&q=85" alt="Architecture contemporaine en Algérie"/>
          <div className="floating-card"><span className="pulse"/><div><b>2 480 offres actives</b><small>Partout en Algérie</small></div></div>
          <div className="gold-orbit">H</div>
        </div>
      </section>
      <section className="trust-strip"><div><b>380+</b><span>Entreprises vérifiées</span></div><div><b>48</b><span>Wilayas couvertes</span></div><div><b>12k</b><span>Candidats recrutés</span></div><p>Une candidature. <strong>Des possibilités infinies.</strong></p></section>
      <section className="section companies">
        <div className="section-head"><div><span className="kicker">ILS RECRUTENT</span><h2>Des entreprises qui avancent</h2></div><button className="text-btn" onClick={() => go('portal')}>Voir toutes <Icon name="arrow" size={18}/></button></div>
        <div className="company-grid">
          {[['AT','Atlas Tech Alger','Technologie · Alger','12 offres'],['SL','Sahara Logistics','Transport · Oran','8 offres'],['TF','Tassili Foods','Agroalimentaire · Sétif','6 offres']].map((c,i)=><button className="company-card" key={c[0]} onClick={() => go('portal')}><div className={`big-mark m${i}`}>{c[0]}</div><div><div className="verified"><Icon name="check" size={12}/> Entreprise vérifiée</div><h3>{c[1]}</h3><p>{c[2]}</p><b>{c[3]} <Icon name="arrow" size={16}/></b></div></button>)}
        </div>
      </section>
      <section className="section jobs-section"><div className="section-head"><div><span className="kicker">NOUVELLES OPPORTUNITÉS</span><h2>Les dernières offres</h2></div><button className="text-btn" onClick={() => go('search')}>Explorer 2 480 offres <Icon name="arrow" size={18}/></button></div><div className="jobs-grid">{jobs.map(j=><JobCard key={j.title} job={j} go={go}/>)}</div></section>
    </main>
    <Footer/>
  </div>
}

function Search({ go }: { go: (v: View) => void }) {
  const [filter, setFilter] = useState(false)
  return <><Header go={go}/><main className="page"><div className="search-title"><div><span className="kicker">2 480 OPPORTUNITÉS</span><h1>Trouvez votre prochain défi</h1></div><div className="inline-search"><Icon name="search"/><input defaultValue="Développeur"/><button className="btn">Rechercher</button></div></div>
    <button className="mobile-filter" onClick={()=>setFilter(!filter)}><Icon name="filter"/> Afficher les filtres</button>
    <div className="results-layout"><aside className={filter?'filters open':'filters'}><div className="filter-head"><b>Filtres</b><button>Réinitialiser</button></div>{['Wilaya','Catégorie','Type de contrat','Mode de travail','Expérience','Salaire mensuel'].map((f,i)=><div className="filter-group" key={f}><label>{f}</label>{i===2?['CDI','CDD','Stage'].map(x=><span key={x}><input type="checkbox"/>{x}</span>):<select><option>Tous</option><option>Alger</option><option>Oran</option></select>}</div>)}</aside>
      <section className="results"><div className="results-head"><p><b>126 offres</b> correspondent à votre recherche</p><select><option>Plus récentes</option><option>Meilleur salaire</option></select></div>{jobs.concat(jobs.slice(0,2)).map((j,i)=><JobCard key={j.title+i} job={j} go={go} compact/>)}</section>
    </div></main></>
}

function JobDetail({ go, apply }: { go: (v: View) => void; apply: () => void }) {
  return <><Header go={go}/><main className="page detail-page"><button className="back" onClick={()=>go('search')}>← Retour aux offres</button>
    <section className="job-hero"><div className="big-mark m0">AT</div><div><div className="verified"><Icon name="check" size={12}/> Entreprise vérifiée</div><h1>Développeur Full-Stack</h1><button className="company-link" onClick={()=>go('portal')}>Atlas Tech Alger · Voir le portail de l’entreprise →</button></div><button className="btn apply-top" onClick={apply}>Postuler maintenant</button></section>
    <div className="facts"><span><Icon name="pin"/>Alger, Hydra</span><span><Icon name="brief"/>CDI · Hybride</span><span>↗ 3–5 ans</span><span>120 000 – 160 000 DA / mois</span></div>
    <div className="detail-grid"><article className="prose"><h2>Construisez les produits numériques de demain</h2><p>Atlas Tech recherche un développeur Full-Stack pour rejoindre son équipe produit à Alger. Vous concevrez des expériences rapides, accessibles et utiles à des milliers d’utilisateurs.</p><h3>Votre mission</h3><ul><li>Concevoir des interfaces React robustes et élégantes</li><li>Développer et documenter des API performantes</li><li>Collaborer avec les équipes produit et design</li></ul><h3>Ce que nous recherchons</h3><div className="skill-list"><span>React</span><span>TypeScript</span><span>Node.js</span><span>PostgreSQL</span></div><h3>Avantages</h3><p>Assurance santé, budget formation, horaires flexibles et deux jours de télétravail par semaine.</p></article>
    <aside className="apply-card"><span className="kicker">CANDIDATURE RAPIDE</span><h3>Ce poste vous ressemble ?</h3><p>Votre profil Atlas sera transmis avec le CV de votre choix.</p><button className="btn wide" onClick={apply}>Postuler</button><button className="secondary wide">Sauvegarder l’offre</button><small>Publiée le 18 juin 2025</small></aside></div>
  </main></>
}

function Portal({ go }: { go: (v: View) => void }) {
  return <div className="portal"><div className="portal-cover"><img src="https://images.unsplash.com/photo-1605692024639-04377ef2fd90?auto=format&fit=crop&w=1800&q=85" alt="Atlas Tech Alger"/><div className="portal-nav"><Logo light/><div><button>À propos</button><button>Nos offres</button><button>Culture</button><button className="portal-cta" onClick={()=>go('search')}>Voir les postes</button></div></div><div className="portal-title"><div className="big-mark portal-logo">AT</div><span className="verified light-badge"><Icon name="check" size={12}/> Vérifiée par Hirina</span><h1>La technologie,<br/>à l’échelle de l’Algérie.</h1><p>Nous construisons des produits numériques ambitieux, depuis Alger.</p></div></div>
    <section className="portal-about"><span className="kicker">NOTRE MISSION</span><div><h2>Créer ici.<br/>Rayonner partout.</h2><p>Atlas Tech réunit ingénieurs, designers et entrepreneurs autour d’une conviction : les meilleurs produits peuvent être imaginés en Algérie. Rejoignez une équipe exigeante, bienveillante et résolument tournée vers l’avenir.</p></div></section>
    <section className="portal-jobs"><div className="section-head"><div><span className="kicker">REJOIGNEZ-NOUS</span><h2>12 postes ouverts</h2></div><div className="mini-search"><Icon name="search"/><input placeholder="Rechercher un poste"/></div></div><div className="jobs-grid">{jobs.slice(0,3).map(j=><JobCard key={j.title} job={j} go={go}/>)}</div></section>
    <div className="powered">Propulsé par <Logo/></div>
  </div>
}

const Side = ({ active, go, dark=false }: { active:string; go:(v:View)=>void; dark?:boolean }) => <aside className={`sidebar ${dark?'dark':''}`}><Logo light={dark}/><div className="side-company"><div className="avatar">NB</div><div><b>Nadia Benali</b><small>{dark?'Administratrice':'Compte candidat'}</small></div></div><nav>{[['grid','Vue d’ensemble','candidate'],['brief','Mes candidatures','candidate'],['user','Mon profil','candidate'],['bell','Notifications','candidate']].map(x=><button className={active===x[1]?'active':''} onClick={()=>go(x[2] as View)} key={x[1]}><Icon name={x[0]}/>{x[1]}</button>)}</nav><button className="side-help">Besoin d’aide ?<small>Centre d’assistance →</small></button></aside>

function Candidate({ go }: { go: (v:View)=>void }) {
  return <div className="app-shell"><Side active="Vue d’ensemble" go={go}/><main className="dash"><div className="dash-head"><div><span className="kicker">MARDI 24 JUIN</span><h1>Bonjour Nadia,</h1><p>Vous avez 2 candidatures qui avancent.</p></div><button className="btn" onClick={()=>go('search')}>Découvrir des offres</button></div>
    <div className="stats"><Stat n="08" label="Candidatures" note="+2 ce mois"/><Stat n="03" label="En cours" note="À suivre"/><Stat n="05" label="Offres sauvegardées" note="2 expirent bientôt"/></div>
    <section className="panel"><div className="section-head"><div><span className="kicker">SUIVI</span><h2>Mes candidatures</h2></div><button className="text-btn">Tout afficher <Icon name="arrow" size={17}/></button></div>
      <div className="table">{jobs.slice(0,3).map((j,i)=><button className="table-row" key={j.title}><div className="company-mark">{j.mark}</div><div className="cell-main"><b>{j.title}</b><small>{j.company} · {j.place}</small></div><span className={`status s${i}`}>{['Entretien','En examen','Présélectionné'][i]}</span><small>{['Demain, 10:30','Mise à jour hier','Il y a 3 jours'][i]}</small><Icon name="arrow"/></button>)}</div>
    </section><section className="interview"><div className="date-card"><b>26</b><span>JUIN</span></div><div><span className="kicker">PROCHAIN ENTRETIEN</span><h3>Entretien technique · Atlas Tech Alger</h3><p>Jeudi à 10:30 · Google Meet · avec Karim B.</p></div><button className="secondary">Proposer un autre horaire</button><button className="btn">Confirmer</button></section>
  </main></div>
}

function Stat({n,label,note}:{n:string;label:string;note:string}) { return <div className="stat"><span>{label}</span><b>{n}</b><small>{note}</small></div> }

function Company({ go }: {go:(v:View)=>void}) {
  return <div className="app-shell"><aside className="sidebar company-side"><Logo light/><div className="side-company"><div className="avatar at">AT</div><div><b>Atlas Tech</b><small>Entreprise vérifiée</small></div></div><nav><button className="active"><Icon name="grid"/>Vue d’ensemble</button><button onClick={()=>go('pipeline')}><Icon name="user"/>Candidats</button><button><Icon name="brief"/>Offres d’emploi</button><button onClick={()=>go('portal')}><Icon name="chart"/>Portail carrière</button></nav></aside><main className="dash">
    <div className="verified-banner"><Icon name="check"/><div><b>Votre entreprise est vérifiée</b><p>Votre portail est public et vos offres sont visibles.</p></div><button onClick={()=>go('portal')}>Voir le portail →</button></div>
    <div className="dash-head"><div><span className="kicker">ATLAS TECH ALGER</span><h1>Tableau de bord</h1><p>Voici ce qui se passe dans votre recrutement.</p></div><button className="btn">+ Créer une offre</button></div>
    <div className="stats"><Stat n="12" label="Offres actives" note="+3 ce mois"/><Stat n="48" label="Nouvelles candidatures" note="+18% cette semaine"/><Stat n="06" label="Entretiens" note="Cette semaine"/></div>
    <div className="company-dash-grid"><section className="panel funnel"><div className="section-head"><h2>Pipeline de recrutement</h2><select><option>30 derniers jours</option></select></div><div className="bars">{[['Candidatures',182,100],['En examen',96,70],['Présélection',42,48],['Entretiens',18,30],['Offres',7,18]].map(x=><div key={x[0]}><span>{x[0]}</span><i style={{width:`${x[2]}%`}}/><b>{x[1]}</b></div>)}</div></section><section className="panel activity"><h2>Activité récente</h2>{['Nadia Benali a confirmé son entretien','Youcef K. a postulé au poste Full-Stack','Sara a déplacé 3 candidats','L’offre Product Designer est publiée'].map((x,i)=><div key={x}><span className={`dot d${i}`}/><p>{x}<small>Il y a {i+1} h</small></p></div>)}</section></div>
  </main></div>
}

function Pipeline({go}:{go:(v:View)=>void}) {
  const [selected,setSelected]=useState(false)
  const cols=[['Postulé',['Lina B.','Amine K.','Sofiane D.']],['En examen',['Youcef K.','Meriem H.']],['Présélectionné',['Nadia Benali','Riad M.']],['Entretien',['Samira A.']],['Accepté',['Walid F.']]]
  return <div className="pipeline-page"><div className="pipe-top"><Logo/><div><h1>Pipeline · Développeur Full-Stack</h1><p>48 candidats · Mis à jour à l’instant</p></div><button className="secondary" onClick={()=>go('company')}>← Tableau de bord</button><button className="btn">+ Ajouter un candidat</button></div><div className="kanban">{cols.map((c,i)=><section className="kan-col" key={c[0]}><header><b>{c[0]}</b><span>{c[1].length}</span></header>{(c[1] as string[]).map((n,j)=><button className="candidate-card" onClick={()=>setSelected(true)} key={n}><div className="person"><div className="avatar">{n.split(' ').map(x=>x[0]).join('')}</div><div><b>{n}</b><small>Développeur Full-Stack</small></div></div><div className="rating">{'★'.repeat(Math.max(3,5-j))}<span>{i===0?'Nouveau':'Il y a 2 j'}</span></div></button>)}</section>)}</div>{selected&&<div className="drawer"><button className="close" onClick={()=>setSelected(false)}>×</button><div className="profile"><div className="avatar large">NB</div><h2>Nadia Benali</h2><p>Développeuse Full-Stack · Alger</p><div className="verified">★★★★★ 4.8</div></div><div className="drawer-section"><span className="kicker">PROFIL</span><p>5 ans d’expérience en React, TypeScript et Node.js. Disponible sous 30 jours.</p><div className="skill-list"><span>React</span><span>Node.js</span><span>Figma</span></div></div><div className="cv-preview"><b>CV_Nadia_Benali.pdf</b><span>Voir le CV ↗</span></div><label className="notes">Notes internes<textarea placeholder="Ajouter une note à l’équipe…"/></label><button className="btn wide">Planifier un entretien</button><select className="wide"><option>Présélectionné</option><option>Entretien</option><option>Accepté</option></select></div>}</div>
}

function Admin({go}:{go:(v:View)=>void}) {
  const [approved,setApproved]=useState(false)
  return <div className="app-shell"><Side active="Vue d’ensemble" go={go} dark/><main className="dash admin"><div className="dash-head"><div><span className="kicker">ADMINISTRATION</span><h1>Pilotage de la plateforme</h1><p>Surveillez la qualité et accompagnez les entreprises.</p></div><button className="secondary"><Icon name="bell"/> Alertes</button></div><div className="stats"><Stat n="4 820" label="Candidats actifs" note="+12% ce mois"/><Stat n="386" label="Entreprises" note="18 à vérifier"/><Stat n="2 480" label="Offres publiées" note="32 signalées"/></div><section className="panel"><div className="section-head"><div><span className="kicker">ACTION REQUISE</span><h2>File de vérification</h2></div><span className="queue">18 en attente</span></div><div className="table">{[['Numidia Digital','Alger','Technologie'],['El Bahdja Santé','Oran','Santé'],['Hodna Industries','Sétif','Industrie']].map((x,i)=><div className="table-row" key={x[0]}><div className="company-mark">{x[0].split(' ').map(y=>y[0]).join('')}</div><div className="cell-main"><b>{x[0]}</b><small>{x[1]} · {x[2]}</small></div><small>Dossier reçu il y a {i+1} j</small><span className="status pending">À examiner</span>{i===0?<button className={approved?'approved':'btn small'} onClick={()=>setApproved(true)}>{approved?'✓ Approuvée':'Examiner'}</button>:<button className="secondary small">Examiner</button>}</div>)}</div></section></main></div>
}

function ImportWizard({go}:{go:(v:View)=>void}) {
  const [step,setStep]=useState(1)
  const [verify,setVerify]=useState<'idle'|'pending'|'success'>('idle')
  const next=()=>setStep(Math.min(5,step+1))
  return <div className="import-shell">
    <aside className="import-side"><Logo light/><div><span className="kicker">CONFIGURATION DU PORTAIL</span><h1>Votre marque.<br/>Votre portail.</h1><p>Importez automatiquement l’identité de votre site officiel.</p></div><ol>{['Site officiel','Vérification','Analyse','Identité détectée','Aperçu & publication'].map((x,i)=><li className={step===i+1?'active':step>i+1?'done':''} key={x}><span>{step>i+1?'✓':i+1}</span>{x}</li>)}</ol><small>Vos éléments restent modifiables à tout moment.</small></aside>
    <main className="import-main">
      <div className="import-top"><button onClick={()=>go('company')}>← Tableau de bord</button><span>Étape {step} sur 5</span></div>
      {step===1&&<section className="wizard-card"><span className="kicker">COMMENÇONS</span><h2>Quel est votre site officiel ?</h2><p>Nous récupérons votre logo, vos couleurs et vos polices pour que votre portail ressemble à votre site.</p><label className="url-field"><span>URL de votre site</span><div><span>◎</span><input defaultValue="https://www.atlas-tech.dz"/></div></label><label className="check-line"><input type="checkbox" defaultChecked/> Je confirme que ce site appartient à mon entreprise.</label><button className="btn wide" onClick={next}>Analyser mon site <Icon name="arrow"/></button><div className="safe-note">✓ Connexion sécurisée · Aucune modification ne sera faite sur votre site</div></section>}
      {step===2&&<section className="wizard-card wide-card"><span className="kicker">PROUVER LA PROPRIÉTÉ</span><h2>Vérifiez votre domaine</h2><p>Choisissez la méthode qui convient à votre équipe.</p><div className="verify-methods"><button className="selected"><b>Balise meta</b><small>Recommandé · 2 minutes</small></button><button><b>DNS TXT</b><small>Pour les administrateurs</small></button><button><b>Email du domaine</b><small>contact@atlas-tech.dz</small></button></div><label className="code-label">Ajoutez ce code dans le &lt;head&gt; de votre site<div className="code-box"><code>&lt;meta name="hirina" content="atlas-8F3K2" /&gt;</code><button>Copier</button></div></label><button className={`btn verify-btn ${verify}`} onClick={()=>{setVerify('pending');setTimeout(()=>setVerify('success'),700)}}>{verify==='pending'?'Vérification en cours…':verify==='success'?'✓ Domaine vérifié':'Vérifier maintenant'}</button>{verify==='success'&&<button className="text-btn" onClick={next}>Continuer <Icon name="arrow"/></button>}</section>}
      {step===3&&<section className="wizard-card scan-card"><div className="scan-orbit"><div>AT</div><i/><i/><i/></div><span className="kicker">ANALYSE EN COURS</span><h2>Nous découvrons votre identité…</h2><p>atlas-tech.dz · Cela prend généralement moins d’une minute.</p><div className="scan-list">{['Logo et favicon','Palette de couleurs','Polices de caractères','Images et visuels','Textes et tonalité','Réseaux sociaux','Coordonnées publiques'].map((x,i)=><div className={i<6?'checked':'loading'} key={x}><span>{i<6?'✓':'···'}</span>{x}</div>)}</div><button className="btn" onClick={next}>Voir les résultats</button></section>}
      {step===4&&<section className="identity-review"><span className="kicker">IDENTITÉ DÉTECTÉE</span><h2>Voici ce que nous avons trouvé</h2><p>Vérifiez chaque élément avant de créer votre portail.</p><div className="detect-grid">
        <Detect title="Logo & favicon" confidence="Haute confiance"><div className="logo-options"><button className="chosen">ATLAS<span>TECH</span></button><button>AT</button><button>atlas.</button></div></Detect>
        <Detect title="Palette de couleurs" confidence="5 couleurs"><div className="swatches">{['#071C33','#1377FF','#54D2D2','#F4F8FC','#101828'].map(x=><button style={{background:x}} key={x}><span>{x}</span></button>)}</div><div className="contrast-ok">✓ Contraste AA · 7.8:1</div></Detect>
        <Detect title="Typographie" confidence="2 polices"><div className="font-row"><div><small>TITRES</small><b>Plus Jakarta Sans</b><em>L’avenir commence ici</em></div><div><small>TEXTE</small><b>Inter</b><em>Une équipe qui avance.</em></div></div></Detect>
        <Detect title="Visuels de couverture" confidence="6 images"><div className="image-options"><img src="https://images.unsplash.com/photo-1605692024639-04377ef2fd90?auto=format&fit=crop&w=500&q=80"/><img src="https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=500&q=80"/></div></Detect>
        <Detect title="Ton & contenu" confidence="Détecté"><h3>La technologie, à l’échelle de l’Algérie.</h3><p>Nous créons des solutions numériques utiles, ambitieuses et profondément locales.</p></Detect>
        <Detect title="Coordonnées" confidence="Vérifiées"><div className="contact-lines"><span>contact@atlas-tech.dz</span><span>+213 550 12 34 56</span><span>Hydra, Alger 16035</span></div></Detect>
      </div><div className="review-actions"><button className="secondary">Tout réinitialiser</button><button className="btn" onClick={next}>Créer mon aperçu <Icon name="arrow"/></button></div></section>}
      {step===5&&<section className="preview-step"><div className="preview-controls"><span className="kicker">APERÇU EN DIRECT</span><h2>Votre portail est prêt.</h2><div className="device-toggle"><button className="active">Desktop</button><button>Tablette</button><button>Mobile</button></div><label>Couleur principale<input type="color" defaultValue="#1377ff"/></label><label>Style des boutons<select><option>Angles doux</option><option>Arrondis</option><option>Carrés</option></select></label><label className="check-line"><input type="checkbox" defaultChecked/> Afficher le menu de mon site</label><button className="btn wide" onClick={()=>go('proof')}>Publier le portail</button><button className="secondary wide">Continuer à personnaliser</button><button className="sync">↻ Réimporter depuis mon site</button></div><div className="browser-frame"><div className="browser-bar"><i/><i/><i/><span>hirina.dz/c/atlas-tech</span></div><MiniPortal brand="atlas"/></div></section>}
    </main>
  </div>
}

function Detect({title,confidence,children}:{title:string;confidence:string;children:React.ReactNode}) {
  return <article className="detect-card"><header><div><h3>{title}</h3><span>{confidence}</span></div><div className="detect-actions"><button className="accept">✓ Accepter</button><button>Remplacer</button><button>Ignorer</button></div></header>{children}</article>
}

type Brand='atlas'|'tassili'|'bank'
const brandData={
  atlas:{name:'Atlas Tech Alger',logo:'ATLAS/TECH',tag:'L’avenir numérique se construit ici.',copy:'Rejoignez l’équipe qui imagine les produits technologiques de demain, depuis Alger.',cta:'Explorer nos opportunités',image:'https://images.unsplash.com/photo-1605692024639-04377ef2fd90?auto=format&fit=crop&w=1600&q=85'},
  tassili:{name:'Tassili Foods',logo:'Tassili Foods',tag:'Le goût de grandir ensemble.',copy:'Des produits aimés par les familles algériennes. Des métiers qui nourrissent vos ambitions.',cta:'Découvrir nos métiers',image:'https://images.unsplash.com/photo-1702966600106-a964e69b0b5e?auto=format&fit=crop&w=1600&q=85'},
  bank:{name:'Banque El Djazair',logo:'BE◇D',tag:'Bâtir la confiance. Révéler les talents.',copy:'Rejoignez une institution engagée dans l’avenir économique de l’Algérie depuis plus de trente ans.',cta:'Voir nos offres',image:'https://images.unsplash.com/photo-1758448721149-aa0ce8e1b2c9?auto=format&fit=crop&w=1600&q=85'}
}
function MiniPortal({brand='atlas',mobile=false,onApply}:{brand?:Brand;mobile?:boolean;onApply?:()=>void}) {
  const b=brandData[brand]
  return <div className={`white-portal ${brand} ${mobile?'mobile-portal':''}`}><header><b>{b.logo}</b><nav>{brand==='atlas'?<>Studio <span>Culture</span> Jobs</>:brand==='tassili'?<>Notre histoire <span>Nos marques</span> Rejoignez-nous</>:<>La banque <span>Nos engagements</span> Carrières</>}</nav><button>{brand==='bank'?'ESPACE CANDIDAT':'Voir les postes'}</button></header><section className="brand-hero"><img src={b.image} alt=""/><div><small>{brand==='atlas'?'CAREERS @ ATLAS':brand==='tassili'?'FAITES PARTIE DE LA RECETTE':'CARRIÈRES'}</small><h1>{b.tag}</h1><p>{b.copy}</p><button onClick={onApply}>{b.cta} →</button></div></section><section className="brand-jobs"><small>OPPORTUNITÉS</small><h2>{brand==='atlas'?'Build what matters.':brand==='tassili'?'Un métier à votre goût.':'Rejoignez notre institution'}</h2>{jobs.slice(0,3).map((j,i)=><article key={j.title}><div><span>{['PRODUIT','OPÉRATIONS','FINANCE'][i]}</span><h3>{brand==='tassili'&&i===0?'Responsable qualité':brand==='bank'&&i===0?'Chargé de clientèle':j.title}</h3><p>{i===1?'Oran':'Alger'} · {j.type}</p></div><button onClick={onApply}>{brand==='tassili'?'Je postule':'Voir le poste'} →</button></article>)}</section><footer><b>{b.logo}</b><div>À propos · Contact · LinkedIn</div><small>Propulsé par Hirina</small></footer></div>
}

function PortalProof() {
  const [brand,setBrand]=useState<Brand>('atlas')
  const [device,setDevice]=useState<'desktop'|'mobile'>('desktop')
  const [apply,setApply]=useState(false)
  return <div className="proof-page"><div className="proof-head"><div><span className="kicker">PREUVE WHITE-LABEL</span><h1>Une plateforme. Trois identités.</h1></div><div className="proof-tabs">{(['atlas','tassili','bank'] as Brand[]).map(x=><button className={brand===x?'active':''} onClick={()=>setBrand(x)} key={x}>{brandData[x].name}</button>)}</div><div className="device-toggle"><button className={device==='desktop'?'active':''} onClick={()=>setDevice('desktop')}>Desktop</button><button className={device==='mobile'?'active':''} onClick={()=>setDevice('mobile')}>Mobile</button></div></div><div className={`proof-canvas ${device}`}><MiniPortal brand={brand} mobile={device==='mobile'} onApply={()=>setApply(true)}/></div><div className="embed-note"><span>APERÇU INTÉGRÉ</span> Ce portail peut aussi être intégré en iframe dans le site officiel, sans rupture visuelle. <code>&lt;iframe src="hirina.dz/e/{brand}" /&gt;</code></div>{apply&&<div className={`modal-wrap branded ${brand}`}><div className="modal brand-modal"><button className="close" onClick={()=>setApply(false)}>×</button><b className="brand-modal-logo">{brandData[brand].logo}</b><span className="verified"><Icon name="check" size={12}/> Employeur vérifié</span><h2>Vous postulez chez {brandData[brand].name}</h2><p>Développeur Full-Stack · Alger</p><label>Votre CV<select><option>CV_Nadia_Benali_2025.pdf</option></select></label><button className="brand-submit">Continuer</button><small>Votre compte candidat Hirina protège et suit votre candidature.</small></div></div>}</div>
}

function AuthSuite(){
  const [role,setRole]=useState<'choice'|'candidate'|'company'|'admin'>('choice')
  const [mode,setMode]=useState<'login'|'signup'>('signup')
  const [step,setStep]=useState(1)
  const [done,setDone]=useState(false)
  return <div className={`auth-page ${role==='admin'?'admin-auth':''}`}><div className="auth-brand"><Logo light/><div><span className="kicker">{role==='admin'?'SÉCURITÉ HIRINA':'UN COMPTE. TOUTES VOS OPPORTUNITÉS.'}</span><h1>{role==='admin'?'Accès protégé.':'Votre carrière commence ici.'}</h1><p>{role==='admin'?'Accès strictement réservé au personnel autorisé. Toutes les connexions sont auditées.':'Postulez auprès des meilleures entreprises d’Algérie et suivez tout depuis un seul espace.'}</p></div><small>FR · AR · EN</small></div><main className="auth-main">
    {role==='choice'&&<section className="auth-box choice"><span className="kicker">BIENVENUE</span><h2>Se connecter en tant que</h2><p>Choisissez l’espace qui vous correspond.</p><button onClick={()=>{setRole('candidate');setMode('login')}}><span className="choice-icon"><Icon name="user"/></span><div><b>Candidat</b><small>Rechercher, postuler et suivre mes candidatures</small></div><Icon name="arrow"/></button><button onClick={()=>{setRole('company');setMode('login')}}><span className="choice-icon gold"><Icon name="brief"/></span><div><b>Entreprise</b><small>Publier des offres et gérer mes recrutements</small></div><Icon name="arrow"/></button><small>Besoin d’aide ? <u>Contacter l’assistance</u></small></section>}
    {role==='candidate'&&!done&&<section className="auth-box"><button className="auth-back" onClick={()=>setRole('choice')}>← Retour</button><span className="kicker">ESPACE CANDIDAT</span><h2>{mode==='signup'?'Créez votre compte':'Ravi de vous revoir'}</h2><p>{mode==='signup'?'Un seul profil pour toutes vos candidatures.':'Connectez-vous pour suivre vos opportunités.'}</p><div className="segmented"><button className={mode==='login'?'active':''} onClick={()=>setMode('login')}>Connexion</button><button className={mode==='signup'?'active':''} onClick={()=>setMode('signup')}>Inscription</button></div>{mode==='signup'&&<AuthField label="Nom et prénom" placeholder="Nadia Benali"/>}<AuthField label="Adresse email" placeholder="nadia.benali@email.dz"/>{mode==='signup'&&<><div className="field-pair"><AuthField label="Téléphone" placeholder="0550 12 34 56"/><label className="auth-field">Wilaya<select><option>Alger</option><option>Oran</option><option>Constantine</option></select></label></div></>}<AuthField label="Mot de passe" placeholder="••••••••••" type="password"/>{mode==='signup'&&<><div className="strength"><i/><i/><i/><i/><span>Mot de passe fort</span></div><label className="check-line"><input type="checkbox"/> J’accepte les conditions d’utilisation.</label></>} {mode==='login'&&<button className="forgot">Mot de passe oublié ?</button>}<button className="btn wide" onClick={()=>setDone(true)}>{mode==='signup'?'Créer mon compte':'Se connecter'}</button><button className="company-link-auth" onClick={()=>setRole('company')}>Vous êtes une entreprise ?</button></section>}
    {role==='candidate'&&done&&<section className="auth-box success-state"><div className="success-icon">✓</div><span className="kicker">VÉRIFIEZ VOTRE EMAIL</span><h2>Un message vous attend.</h2><p>Nous avons envoyé un lien à <b>nadia.benali@email.dz</b>. Cliquez dessus pour activer votre compte.</p><button className="secondary wide">Renvoyer l’email</button></section>}
    {role==='company'&&<section className="auth-box company-signup"><button className="auth-back" onClick={()=>setRole('choice')}>← Retour</button><span className="kicker">CRÉER UN ESPACE ENTREPRISE</span><h2>{step===1?'Votre compte propriétaire':step===2?'Parlez-nous de votre entreprise':step===3?'Documents de vérification':step===4?'Importez votre identité':'Compte en cours de vérification'}</h2><div className="step-dots">{[1,2,3,4].map(x=><i className={step>=x?'active':''} key={x}/>)}</div>{step===1&&<><AuthField label="Nom et prénom" placeholder="Karim Amrane"/><AuthField label="Email professionnel" placeholder="karim@atlas-tech.dz"/><div className="field-pair"><AuthField label="Téléphone" placeholder="+213 550 12 34 56"/><AuthField label="Mot de passe" placeholder="••••••••" type="password"/></div></>}{step===2&&<><AuthField label="Raison sociale" placeholder="Atlas Tech Alger"/><div className="field-pair"><label className="auth-field">Secteur<select><option>Technologie</option><option>Finance</option></select></label><label className="auth-field">Taille<select><option>51–200 employés</option></select></label></div><div className="field-pair"><label className="auth-field">Wilaya<select><option>Alger</option><option>Oran</option></select></label><AuthField label="Site officiel" placeholder="https://atlas-tech.dz"/></div></>}{step===3&&<><p>La vérification est obligatoire avant de publier des offres.</p><div className="upload-zone">↑<b>Registre de commerce</b><span>PDF, JPG ou PNG · 10 Mo max.</span></div><div className="upload-zone">↑<b>NIF ou NIS</b><span>Document officiel lisible</span></div></>}{step===4&&<div className="import-prompt"><div>◎</div><h3>Votre site devient votre portail carrière</h3><p>Nous importons logo, couleurs, polices et images automatiquement.</p><button className="secondary wide">Importer depuis mon site</button><button className="sync">Configurer plus tard</button></div>}{step===5&&<div className="pending-screen"><div className="pending-icon">⌛</div><p>Notre équipe vérifie vos documents. Vous recevrez un email sous 1 à 2 jours ouvrés.</p><div><span className="done">✓ Compte créé</span><span className="active">● Vérification en cours</span><span>○ Publication activée</span></div></div>}<button className="btn wide" onClick={()=>setStep(Math.min(5,step+1))}>{step<4?'Continuer':step===4?'Envoyer mon dossier':'Accéder au tableau de bord'}</button></section>}
    {role==='admin'&&<section className="auth-box admin-box"><div className="shield">◇</div><span className="kicker">ACCÈS ADMINISTRATEUR</span><h2>{step===1?'Identification sécurisée':'Authentification à deux facteurs'}</h2><p>{step===1?'Accès réservé au personnel autorisé.':"Saisissez le code à 6 chiffres de votre application d’authentification."}</p>{step===1?<><AuthField label="Email professionnel" placeholder="admin@hirina.dz"/><AuthField label="Mot de passe" placeholder="••••••••••" type="password"/></>:<div className="otp">{[1,2,3,4,5,6].map(x=><input maxLength={1} key={x}/>)}</div>}<button className="admin-submit" onClick={()=>setStep(2)}>{step===1?'Continuer':'Vérifier le code'}</button><small>Après 5 tentatives incorrectes, votre compte sera temporairement verrouillé.</small></section>}
    <button className="hidden-admin" onClick={()=>{setRole('admin');setStep(1)}}>Accès personnel</button>
  </main></div>
}
function AuthField({label,placeholder,type='text'}:{label:string;placeholder:string;type?:string}){return <label className="auth-field">{label}<input type={type} placeholder={placeholder}/></label>}

function Footer(){return <footer><div><Logo light/><p>La plateforme de recrutement pensée pour l’Algérie.</p></div><div><b>Candidats</b><span>Rechercher un emploi</span><span>Créer un compte</span></div><div><b>Entreprises</b><span>Publier une offre</span><span>Créer un portail</span></div><div><b>Hirina</b><span>À propos</span><span>Contact</span></div><small>© 2025 Hirina · Alger, Algérie</small></footer>}

export default function App() {
  const [view,setView]=useState<View>('home')
  const [modal,setModal]=useState(false)
  const [toast,setToast]=useState(false)
  const go=(v:View)=>{setView(v);scrollTo(0,0)}
  const apply=()=>setModal(true)
  const confirm=()=>{setModal(false);setToast(true);setTimeout(()=>{setToast(false);go('candidate')},1400)}
  return <>{view==='home'&&<Home go={go}/>} {view==='search'&&<Search go={go}/>} {view==='job'&&<JobDetail go={go} apply={apply}/>} {view==='portal'&&<Portal go={go}/>} {view==='candidate'&&<Candidate go={go}/>} {view==='company'&&<Company go={go}/>} {view==='pipeline'&&<Pipeline go={go}/>} {view==='admin'&&<Admin go={go}/>} {view==='import'&&<ImportWizard go={go}/>} {view==='proof'&&<PortalProof/>} {view==='auth'&&<AuthSuite/>}
    <div className="prototype-nav"><button onClick={()=>go('home')}>Public</button><button onClick={()=>go('proof')}>Portails</button><button onClick={()=>go('import')}>Get your own job portal</button><button onClick={()=>go('auth')}>Register</button><button onClick={()=>go('company')}>Entreprise</button><button onClick={()=>go('admin')}>Admin</button></div>
    {modal&&<div className="modal-wrap" onMouseDown={()=>setModal(false)}><div className="modal" onMouseDown={e=>e.stopPropagation()}><button className="close" onClick={()=>setModal(false)}>×</button><span className="kicker">CANDIDATURE</span><h2>Vous postulez à Développeur Full-Stack</h2><p>chez <b>Atlas Tech Alger</b></p><label>CV à envoyer<select><option>CV_Nadia_Benali_2025.pdf</option></select></label><label>Lettre de motivation <small>(facultatif)</small><textarea placeholder="Présentez brièvement votre motivation…"/></label><button className="btn wide" onClick={confirm}>Confirmer ma candidature</button><small>En postulant, vous acceptez que votre profil soit partagé avec l’entreprise.</small></div></div>}
    {toast&&<div className="toast"><span><Icon name="check"/></span><div><b>Candidature envoyée</b><small>Bonne chance, Nadia !</small></div></div>}
  </>
}
