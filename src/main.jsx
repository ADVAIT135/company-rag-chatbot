import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import * as mammoth from 'mammoth';
import * as pdfjs from 'pdfjs-dist';
import './style.css';

pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();

async function extract(file) {
  const ext = file.name.split('.').pop().toLowerCase();
  if (ext === 'txt') return [{ page: 1, text: await file.text() }];
  if (ext === 'docx') {
    const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
    return [{ page: 1, text: result.value }];
  }
  if (ext === 'pdf') {
    const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
    const pages = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      pages.push({ page: i, text: content.items.map(item => item.str).join(' ') });
    }
    return pages;
  }
  throw new Error('Unsupported file format');
}

async function call(endpoint, payload, token) {
  const response = await fetch('/api/' + endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    body: JSON.stringify(payload)
  });
  const result = await response.json().catch(() => ({ error: 'Invalid server response' }));
  if (!response.ok) throw new Error(result.error || 'Request failed');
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

  async function upload() {
    if (!files.length || busy) return;
    setBusy(true);
    setResults([]);
    const outcomes = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      setStatus(`Indexing ${i + 1} of ${files.length}: ${file.name}`);
      try {
        const pages = await extract(file);
        if (!pages.some(p => p.text.trim())) throw new Error('No extractable text; scanned PDFs need OCR');
        const result = await call('ingest', { name: file.name, pages }, admin);
        outcomes.push({ name: file.name, success: true, message: `${result.chunks} chunks indexed` });
      } catch (error) {
        outcomes.push({ name: file.name, success: false, message: error.message });
      }
      setResults([...outcomes]);
    }
    setStatus(`Finished: ${outcomes.filter(x => x.success).length} of ${files.length} files indexed`);
    setBusy(false);
  }

  async function ask(event) {
    event.preventDefault();
    if (!question.trim() || busy) return;
    const text = question.trim();
    setQuestion('');
    setMessages(old => [...old, { role: 'you', text }]);
    setBusy(true);
    try {
      const result = await call('chat', { question: text }, token);
      setMessages(old => [...old, { role: 'assistant', text: result.answer, sources: result.sources }]);
    } catch (error) {
      setMessages(old => [...old, { role: 'error', text: error.message }]);
    } finally {
      setBusy(false);
    }
  }

  return <main>
    <header><h1>📚 Company Knowledge AI</h1><p>Ask questions across multiple documents with source references</p></header>
    <div className="layout">
      <aside>
        <h2>Knowledge base</h2>
        <label>Admin upload token<input type="password" value={admin} onChange={e => setAdmin(e.target.value)} placeholder="Admin token" /></label>
        <label>Choose documents (.pdf, .docx, .txt)
          <input type="file" multiple accept=".pdf,.docx,.txt" onChange={e => { setFiles(Array.from(e.target.files || [])); setResults([]); setStatus(''); }} />
        </label>
        <p>{files.length ? `${files.length} file(s) selected` : 'Select one or more documents'}</p>
        {files.length > 0 && <ul>{files.map((f, i) => <li key={i}>{f.name}</li>)}</ul>}
        <button type="button" disabled={!files.length || !admin || busy} onClick={upload}>Index {files.length || ''} document{files.length === 1 ? '' : 's'}</button>
        <p role="status" aria-live="polite">{status}</p>
        {results.length > 0 && <ul aria-label="Upload results">{results.map((r, i) => <li key={i}>{r.success ? '✅' : '❌'} {r.name}: {r.message}</li>)}</ul>}
        <small>Files are indexed one at a time into the shared Upstash knowledge base. Use only non-confidential test documents.</small>
      </aside>
      <section>
        <label>Chat access token<input type="password" value={token} onChange={e => setToken(e.target.value)} placeholder="Chat token" /></label>
        <div className="chat" aria-live="polite">
          {messages.length === 0 ? <p>Index documents, then ask a question across your knowledge base.</p> : messages.map((m, i) => <article key={i} className={m.role}>
            <strong>{m.role}</strong><p>{m.text}</p>
            {m.sources?.length > 0 && <details><summary>Retrieved sources</summary><ul>{m.sources.map((s, j) => <li key={j}>[{j + 1}] {s.name}, page {s.page}</li>)}</ul></details>}
          </article>)}
        </div>
        <form onSubmit={ask}><input aria-label="Question" value={question} onChange={e => setQuestion(e.target.value)} placeholder="Ask about your documents..." /><button disabled={!token || busy || !question.trim()}>Ask</button></form>
      </section>
    </div>
  </main>;
}

createRoot(document.getElementById('root')).render(<App />);
