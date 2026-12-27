import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';
import DocumentManager from './DocumentManager.jsx';
import DocumentSelector from './DocumentSelector.jsx';
import { extractDocument } from './documentExtract.js';
import EvaluationDashboard from './EvaluationDashboard.jsx';

async function call(endpoint, payload, token) {
  const response = await fetch('/api/' + endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify(payload) });
  const result = await response.json().catch(() => ({ error: 'Invalid server response' }));
  if (!response.ok) throw Error(result.error || 'Request failed');
  return result;
}

function App() {
  const [token, setToken] = useState('');
  const [admin, setAdmin] = useState('');
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [results, setResults] = useState([]);
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([]);
  const [selectedDocuments, setSelectedDocuments] = useState([]);

  async function upload() {
    if (!files.length || busy) return;
    setBusy(true); setResults([]);
    const outcomes = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      setStatus(`Processing ${i + 1}/${files.length}: ${file.name}`);
      try {
        const pages = await extractDocument(file, message => setStatus(`${file.name}: ${message}`));
        if (!pages.some(page => page.text.trim())) throw Error('No readable text could be extracted');
        setStatus(`Indexing ${file.name}...`);
        const result = await call('ingest', { name: file.name, pages }, admin);
        outcomes.push({ name: file.name, ok: true, message: `${result.chunks} chunks indexed` });
      } catch (error) { outcomes.push({ name: file.name, ok: false, message: error.message }); }
      setResults([...outcomes]);
    }
    setStatus(`Finished: ${outcomes.filter(x => x.ok).length}/${files.length} files indexed`);
    setBusy(false);
  }

  async function ask(event) {
    event.preventDefault();
    if (!question.trim() || busy) return;
    const text = question.trim();
    const history = messages.filter(m => m.role === 'you' || m.role === 'assistant').slice(-6).map(m => ({ role: m.role === 'you' ? 'user' : 'assistant', content: m.text.slice(0, 1200) }));
    setQuestion('');
    setMessages(previous => [...previous, { role: 'you', text }]);
    setBusy(true);
    try {
      const result = await call('chat', { question: text, history, selectedDocuments }, token);
      setMessages(previous => [...previous, { role: 'assistant', text: result.answer, sources: result.sources }]);
    } catch (error) { setMessages(previous => [...previous, { role: 'error', text: error.message }]); }
    finally { setBusy(false); }
  }

  return <main>
    <header><h1>📚 Company Knowledge AI</h1><p>Multi-document RAG assistant with OCR, conversation memory, and document-specific retrieval</p></header>
    <div className="layout">
      <aside>
        <h2>Knowledge Base</h2>
        <label>Admin upload token<input type="password" value={admin} onChange={e => setAdmin(e.target.value)} placeholder="Admin token" /></label>
        <label>Choose documents (.pdf, .docx, .txt)<input type="file" multiple accept=".pdf,.docx,.txt" onChange={e => { setFiles(Array.from(e.target.files || [])); setResults([]); setStatus(''); }} /></label>
        <p>{files.length ? `${files.length} file(s) selected` : 'Select one or more documents'}</p>
        {files.length > 0 && <ul>{files.map((file, i) => <li key={i}>{file.name}</li>)}</ul>}
        <button type="button" disabled={!files.length || !admin || busy} onClick={upload}>Index {files.length || ''} document{files.length === 1 ? '' : 's'}</button>
        <p role="status" aria-live="polite">{status}</p>
        {results.length > 0 && <ul>{results.map((r, i) => <li key={i}>{r.ok ? '✅' : '❌'} {r.name}: {r.message}</li>)}</ul>}
        <small>Documents are stored in a shared knowledge base. Do not upload confidential information.</small>
        {/* Phase 2.2: Document Management */}
        <DocumentManager adminToken={admin} />

        {/* Phase 2.5: RAG Evaluation Dashboard */}
        <EvaluationDashboard adminToken={admin} />
      </aside>
      <section>
        <label>Chat access token<input type="password" value={token} onChange={e => setToken(e.target.value)} placeholder="Chat token" /></label>
        <DocumentSelector token={token} selected={selectedDocuments} onChange={setSelectedDocuments} />
        <div className="chat-toolbar"><strong>Conversation</strong><button type="button" onClick={() => setMessages([])} disabled={busy || !messages.length}>New Chat / Clear History</button></div>
        <div className="chat" aria-live="polite">
          {messages.length === 0 ? <p>Ask a question about your indexed documents. Follow-up questions use recent conversation context.</p> : messages.map((m, i) => <article key={i} className={m.role}>
            <strong>{m.role}</strong><p>{m.text}</p>
            {m.sources?.length > 0 && <details><summary>Retrieved sources</summary><ul>{m.sources.map((s, j) => <li key={j}>[{j + 1}] {s.name}, page {s.page}</li>)}</ul></details>}
          </article>)}
        </div>
        <form onSubmit={ask}><input aria-label="Question" value={question} onChange={e => setQuestion(e.target.value)} placeholder="Ask a question or follow-up..." /><button type="submit" disabled={!token || busy || !question.trim()}>Ask</button></form>
        <small>Conversation memory stays in this browser tab and resets on refresh or New Chat. The latest six conversation messages are sent to the backend.</small>
      </section>
    </div>
  </main>;
}

createRoot(document.getElementById('root')).render(<App />);
