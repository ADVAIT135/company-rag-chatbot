import React, { useState } from 'react';
import { extractDocument } from './documentExtract.js';

export default function DocumentManager({ adminToken }) {
  const [documents, setDocuments] = useState([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [replacements, setReplacements] = useState({});

  async function request(payload) {
    const response = await fetch('/api/documents', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify(payload)
    });
    const result = await response.json().catch(() => ({ error: 'Invalid response' }));
    if (!response.ok) throw Error(result.error || 'Request failed');
    return result;
  }
  async function refresh() {
    setBusy(true);
    try {
      const result = await request({ action: 'list' });
      setDocuments(result.documents);
      setStatus(`${result.documents.length} documents found`);
    } catch (error) { setStatus(error.message); }
    finally { setBusy(false); }
  }
  async function remove(name) {
    if (!window.confirm(`Permanently remove all indexed chunks for ${name}?`)) return;
    setBusy(true);
    try {
      const result = await request({ action: 'delete', name });
      const updated = await request({ action: 'list' });
      setDocuments(updated.documents);
      setStatus(`Removed ${result.deleted} chunks from ${name}`);
    } catch (error) { setStatus(error.message); }
    finally { setBusy(false); }
  }
  async function replace(name) {
    const file = replacements[name];
    if (!file) return;
    setBusy(true);
    setStatus(`Replacing ${name}...`);
    try {
      const pages = await extractDocument(file, message => setStatus(`${name}: ${message}`));
      if (!pages.some(page => page.text.trim())) throw Error('No readable text could be extracted');
      const result = await request({ action: 'replace', name, pages });
      const updated = await request({ action: 'list' });
      setDocuments(updated.documents);
      setStatus(`Replaced ${name} with ${result.chunks} chunks`);
    } catch (error) { setStatus(`Replacement failed: ${error.message}`); }
    finally { setBusy(false); }
  }
  return <div className="document-manager" style={{ marginTop: 22, borderTop: '1px solid #64748b', paddingTop: 14 }}>
    <h2>📁 Document Library</h2>
    <p><small>Admin-only. Refresh after uploading files.</small></p>
    <button type="button" disabled={!adminToken || busy} onClick={refresh}>Refresh document list</button>
    <p role="status" aria-live="polite">{status}</p>
    <ul style={{ paddingLeft: 18 }}>{documents.map(doc => <li key={doc.name} style={{ marginBottom: 16, overflowWrap: 'anywhere' }}>
      <strong>{doc.name}</strong> ({doc.chunks} chunks)
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 6, alignItems: 'center' }}>
        <button type="button" disabled={busy} onClick={() => remove(doc.name)}>Delete</button>
        <input type="file" accept=".pdf,.docx,.txt" aria-label={`Replacement file for ${doc.name}`} style={{ maxWidth: 240 }} onChange={e => setReplacements(prev => ({ ...prev, [doc.name]: e.target.files?.[0] || null }))} />
        <button type="button" disabled={busy || !replacements[doc.name]} onClick={() => replace(doc.name)}>Replace</button>
      </div>
    </li>)}</ul>
  </div>;
}
