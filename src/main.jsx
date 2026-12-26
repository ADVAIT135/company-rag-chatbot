import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import * as mammoth from 'mammoth';
import * as pdfjs from 'pdfjs-dist';
import './style.css';
import DocumentManager from './DocumentManager.jsx';
pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();
async function extract(file) {
  const ext = file.name.split('.').pop().toLowerCase();
  if (ext === 'txt') return [{ page: 1, text: await file.text() }];
  if (ext === 'docx') { const x = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() }); return [{ page: 1, text: x.value }]; }
  if (ext === 'pdf') { const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise; const pages = []; for (let i = 1; i <= pdf.numPages; i++) { const page = await pdf.getPage(i); const text = await page.getTextContent(); pages.push({ page: i, text: text.items.map(x => x.str).join(' ') }); } return pages; }
  throw Error('Unsupported file format');
}
async function call(endpoint, payload, token) {
  const r = await fetch('/api/' + endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify(payload) });
  const j = await r.json().catch(() => ({ error: 'Invalid server response' }));
  if (!r.ok) throw Error(j.error || 'Request failed'); return j;
}
function App() {
  const [token, setToken] = useState(''), [admin, setAdmin] = useState(''), [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false), [status, setStatus] = useState(''), [results, setResults] = useState([]);
  const [question, setQuestion] = useState(''), [messages, setMessages] = useState([]);
  async function upload() {
    if (!files.length || busy) return; setBusy(true); setResults([]); const outcomes = [];
    for (let i = 0; i < files.length; i++) { const file = files[i]; setStatus(`Indexing ${i + 1}/${files.length}: ${file.name}`);
      try { const pages = await extract(file); if (!pages.some(p => p.text.trim())) throw Error('No extractable text; scanned PDFs require OCR'); const r = await call('ingest', { name: file.name, pages }, admin); outcomes.push({ name: file.name, ok: true, message: `${r.chunks} chunks indexed` }); }
      catch (e) { outcomes.push({ name: file.name, ok: false, message: e.message }); }
      setResults([...outcomes]);
    }
    setStatus(`Finished: ${outcomes.filter(x => x.ok).length}/${files.length} files indexed`); setBusy(false);
  }
  async function ask(e) {
    e.preventDefault(); if (!question.trim() || busy) return;
    const text = question.trim(); const history = messages.filter(m => m.role === 'you' || m.role === 'assistant').slice(-6).map(m => ({ role: m.role === 'you' ? 'user' : 'assistant', content: m.text.slice(0, 1200) }));
    setQuestion(''); setMessages(old => [...old, { role: 'you', text }]); setBusy(true);
    try { const r = await call('chat', { question: text, history }, token); setMessages(old => [...old, { role: 'assistant', text: r.answer, sources: r.sources }]); }
    catch (error) { setMessages(old => [...old, { role: 'error', text: error.message }]); }
    finally { setBusy(false); }
  }
  return <main><header><h1>📚 Company Knowledge AI</h1><p>Multi-document RAG assistant with contextual follow-up questions</p></header><div className="layout"><aside>
    <h2>Knowledge base</h2><label>Admin upload token<input type="password" value={admin} onChange={e => setAdmin(e.target.value)} placeholder="Admin token" /></label>
    <label>Choose documents (.pdf, .docx, .txt)<input type="file" multiple accept=".pdf,.docx,.txt" onChange={e => { setFiles(Array.from(e.target.files || [])); setResults([]); setStatus(''); }} /></label>
    <p>{files.length ? `${files.length} file(s) selected` : 'Select one or more documents'}</p>
    {files.length > 0 && <ul>{files.map((f, i) => <li key={i}>{f.name}</li>)}</ul>}
    <button type="button" disabled={!files.length || !admin || busy} onClick={upload}>Index {files.length || ''} document{files.length === 1 ? '' : 's'}</button><p role="status">{status}</p>
    {results.length > 0 && <ul>{results.map((r, i) => <li key={i}>{r.ok ? '✅' : '❌'} {r.name}: {r.message}</li>)}</ul>}
    <small>Documents are stored in a shared knowledge base. Do not upload confidential information.</small><DocumentManager adminToken={admin} />
  </aside><section>
    <label>Chat access token<input type="password" value={token} onChange={e => setToken(e.target.value)} placeholder="Chat token" /></label>
    <div className="chat-toolbar"><strong>Conversation</strong><button type="button" onClick={() => setMessages([])} disabled={busy || !messages.length}>New Chat / Clear History</button></div>
    <div className="chat" aria-live="polite">{messages.length === 0 ? <p>Ask a question about your indexed documents. Follow-ups will use recent conversation context.</p> : messages.map((m, i) => <article key={i} className={m.role}><strong>{m.role}</strong><p>{m.text}</p>{m.sources?.length > 0 && <details><summary>Retrieved sources</summary><ul>{m.sources.map((s, j) => <li key={j}>[{j + 1}] {s.name}, page {s.page}</li>)}</ul></details>}</article>)}</div>
    <form onSubmit={ask}><input aria-label="Question" value={question} onChange={e => setQuestion(e.target.value)} placeholder="Ask a question or follow-up..." /><button disabled={!token || busy || !question.trim()}>Ask</button></form>
    <small>Conversation memory is kept only in this browser tab and resets on refresh or New Chat. The latest six turns are sent to the backend to resolve follow-ups.</small>
  </section></div></main>;
}
createRoot(document.getElementById('root')).render(<App />);
