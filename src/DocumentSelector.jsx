import React,{useState} from 'react';
export default function DocumentSelector({token,selected,onChange}) {
 const [names,setNames]=useState([]),[status,setStatus]=useState(''),[busy,setBusy]=useState(false);
 async function refresh(){setBusy(true);try{const r=await fetch('/api/document-options',{method:'POST',headers:{Authorization:'Bearer '+token}});const j=await r.json();if(!r.ok)throw Error(j.error||'Could not load documents');setNames(j.documents);onChange(selected.filter(n=>j.documents.includes(n)));setStatus(`${j.documents.length} documents available`)}catch(e){setStatus(e.message)}finally{setBusy(false)}}
 return <div className="document-selector" style={{border:'1px solid #64748b',borderRadius:12,padding:12,margin:'12px 0'}}>
  <strong>🔎 Search scope</strong><p><small>{selected.length?`Only ${selected.length} selected document(s)`:'All indexed documents'}</small></p>
  <button type="button" disabled={!token||busy} onClick={refresh}>Load documents</button>
  <button type="button" style={{marginLeft:8}} onClick={()=>onChange([])} disabled={!selected.length}>Search all</button>
  <p role="status">{status}</p>
  <div style={{maxHeight:170,overflowY:'auto'}}>{names.map(name=><label key={name} style={{display:'flex',alignItems:'center',gap:8,margin:'6px 0',overflowWrap:'anywhere'}}><input type="checkbox" style={{width:'auto',margin:0}} checked={selected.includes(name)} onChange={e=>onChange(e.target.checked?[...selected,name]:selected.filter(x=>x!==name))}/>{name}</label>)}</div>
 </div>;
}
