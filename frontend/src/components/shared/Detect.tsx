export function Detect({title,confidence,children}:{title:string;confidence:string;children:React.ReactNode}) {
  return <article className="detect-card"><header><div><h3>{title}</h3><span>{confidence}</span></div><div className="detect-actions"><button className="accept">✓ Accepter</button><button>Remplacer</button><button>Ignorer</button></div></header>{children}</article>
}
