import React, { useState } from 'react';

export default function DocumentSelector({ token, selected, onChange }) {
  const [names, setNames] = useState([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');

  async function refresh() {
    setBusy(true);
    try {
      const response = await fetch('/api/document-options', {
        method: 'POST', headers: { Authorization: `Bearer ${token}` }
      });
      const result = await response.json().catch(() => ({ error: 'Invalid response' }));
      if (!response.ok) throw Error(result.error || 'Could not load documents');
      setNames(result.documents);
      onChange(selected.filter(name => result.documents.includes(name)));
      setStatus(`${result.documents.length} documents available`);
    } catch (error) { setStatus(error.message); }
    finally { setBusy(false); }
  }

  return <div className="document-selector" style={{ border: '1px solid #64748b', borderRadius: 12, padding: 12, margin: '12px 0' }}>
    <strong>🔎 Search scope</strong>
    <p><small>{selected.length ? `Only ${selected.length} selected document(s)` : 'All indexed documents'}</small></p>
    <button type="button" disabled={!token || busy} onClick={refresh}>Load documents</button>{' '}
    <button type="button" disabled={!selected.length} onClick={() => onChange([])}>Search all</button>
    <p role="status" aria-live="polite">{status}</p>
    <div style={{ maxHeight: 170, overflowY: 'auto' }}>
      {names.map(name => <label key={name} style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '6px 0', overflowWrap: 'anywhere' }}>
        <input type="checkbox" style={{ width: 'auto', margin: 0 }} checked={selected.includes(name)} onChange={e => onChange(e.target.checked ? [...selected, name] : selected.filter(x => x !== name))} />
        {name}
      </label>)}
    </div>
  </div>;
}
