export function Stat({value,label,note}:{value:string;label:string;note:string}) { return <div className="stat"><span>{label}</span><b>{value}</b><small>{note}</small></div> }
