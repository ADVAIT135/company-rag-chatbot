import React, { useState } from 'react';
import * as mammoth from 'mammoth';
import { extractDocument } from './documentExtract.js';
import * as pdfjs from 'pdfjs-dist';
pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();
async function extract(file) {
  const ext = file.name.split('.').pop().toLowerCase();
  if (ext === 'txt') return [{page:1,text:await file.text()}];
  if (ext === 'docx') { const x=await mammoth.extractRawText({arrayBuffer:await file.arrayBuffer()}); return [{page:1,text:x.value}]; }
  if (ext === 'pdf') { const pdf=await pdfjs.getDocument({data:await file.arrayBuffer()}).promise; const pages=[]; for(let i=1;i<=pdf.numPages;i++){const page=await pdf.getPage(i);const x=await page.getTextContent();pages.push({page:i,text:x.items.map(t=>t.str).join(' ')})}return pages; }
  throw Error('Unsupported file format');
}
export default function DocumentManager({ adminToken }) {
  const [documents,setDocuments]=useState([]),[busy,setBusy]=useState(false),[status,setStatus]=useState(''),[replacements,setReplacements]=useState({});
  async function request(payload) {
    const r=await fetch('/api/documents',{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${adminToken}`},body:JSON.stringify(payload)});
    const j=await r.json().catch(()=>({error:'Invalid response'}));if(!r.ok)throw Error(j.error||'Request failed');return j;
  }
  async function refresh(){setBusy(true);try{const r=await request({action:'list'});setDocuments(r.documents);setStatus(`${r.documents.length} documents found`)}catch(e){setStatus(e.message)}finally{setBusy(false)}}
  async function remove(name){if(!window.confirm(`Permanently remove all indexed chunks for ${name}?`))return;setBusy(true);try{const r=await request({action:'delete',name});setStatus(`Removed ${r.deleted} chunks from ${name}`);const x=await request({action:'list'});setDocuments(x.documents)}catch(e){setStatus(e.message)}finally{setBusy(false)}}
  async function replace(name){const file=replacements[name];if(!file)return;setBusy(true);setStatus(`Replacing ${name}...`);try{const pages = await extractDocument(file,message => setStatus(message));const r=await request({action:'replace',name,pages});setStatus(`Replaced ${name} with ${r.chunks} chunks`);const x=await request({action:'list'});setDocuments(x.documents)}catch(e){setStatus(`Replacement failed: ${e.message}`)}finally{setBusy(false)}}
  return <div className="document-manager" style={{marginTop:22,borderTop:'1px solid #64748b',paddingTop:14}}>
    <h2>📁 Document Library</h2><p><small>Admin-only. Refresh after uploading new files.</small></p>
    <button type="button" disabled={!adminToken||busy} onClick={refresh}>Refresh document list</button>
    <p role="status" aria-live="polite">{status}</p>
    <ul style={{paddingLeft:18}}>{documents.map(d=><li key={d.name} style={{marginBottom:16,overflowWrap:'anywhere'}}>
      <strong>{d.name}</strong> ({d.chunks} chunks)
      <div style={{display:'flex',flexWrap:'wrap',gap:8,marginTop:6,alignItems:'center'}}>
        <button type="button" disabled={busy} onClick={()=>remove(d.name)}>Delete</button>
        <input aria-label={`Replacement file for ${d.name}`} type="file" accept=".pdf,.docx,.txt" style={{maxWidth:240}} onChange={e=>setReplacements(x=>({...x,[d.name]:e.target.files?.[0]||null}))}/>
        <button type="button" disabled={busy||!replacements[d.name]} onClick={()=>replace(d.name)}>Replace</button>
      </div>
    </li>)}</ul>
  </div>;
}
