import { auth, json, fail } from './_shared.mjs';
import { createHash } from 'node:crypto';
const base = () => (process.env.UPSTASH_VECTOR_REST_URL || '').replace(/\/$/, '');
async function upstash(path, method, payload) {
  if (!base() || !process.env.UPSTASH_VECTOR_REST_TOKEN) throw Error('Upstash credentials missing');
  const r = await fetch(`${base()}/${path}`, { method, headers: { Authorization: `Bearer ${process.env.UPSTASH_VECTOR_REST_TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
  const j = await r.json(); if (!r.ok || j.error) throw Error(`Upstash ${r.status}: ${j.error || 'request failed'}`); return j.result;
}
async function scan() {
  let cursor = '0'; const vectors = [];
  // Bounded enumeration. Do not silently perform partial deletions.
  for (let i = 0; i < 100; i++) {
    const r = await upstash('range', 'POST', { cursor, limit: 100, includeMetadata: true });
    vectors.push(...(r.vectors || []));
    if (!r.nextCursor) return vectors;
    cursor = String(r.nextCursor);
  }
  throw Error('Index exceeds management scan limit (10,000 chunks)');
}
function groups(vectors) {
  const map = new Map();
  for (const v of vectors) {
    const name = v.metadata?.name;
    if (typeof name !== 'string') continue;
    if (!map.has(name)) map.set(name, { name, chunks: 0 });
    map.get(name).chunks++;
  }
  return [...map.values()].sort((a,b) => a.name.localeCompare(b.name));
}
function chunks(text, size=900, overlap=150) {
  const out=[]; for (let i=0;i<text.length;i+=size-overlap) { const part=text.slice(i,i+size); if(part.trim())out.push(part); if(i+size>=text.length)break; } return out;
}
export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  if (!auth(req, process.env.ADMIN_UPLOAD_TOKEN)) return json({ error: 'Unauthorized' }, 401);
  try {
    const body = await req.json();
    const action = body.action;
    if (!['list','delete','replace'].includes(action)) return json({ error: 'Unknown action' }, 400);
    const all = await scan();
    if (action === 'list') return json({ documents: groups(all) });
    const name = body.name;
    if (typeof name !== 'string' || !name.trim() || name.length > 180) return json({ error: 'Invalid document name' }, 400);
    const oldIds = all.filter(v => v.metadata?.name === name).map(v => v.id);
    if (action === 'delete') {
      if (!oldIds.length) return json({ error: 'Document not found' }, 404);
      for (let i=0;i<oldIds.length;i+=100) await upstash('delete','DELETE',{ids:oldIds.slice(i,i+100)});
      return json({ deleted: oldIds.length });
    }
    if (!oldIds.length) return json({ error: 'Document not found. Use regular upload for new files.' }, 404);
    if (!Array.isArray(body.pages) || body.pages.length === 0 || body.pages.length > 100) return json({ error: 'Invalid pages' }, 400);
    const entries=[];
    for (const p of body.pages) {
      if (!Number.isInteger(p.page) || typeof p.text !== 'string') return json({ error: 'Invalid page' }, 400);
      for (const text of chunks(p.text)) entries.push({ page:p.page, text });
    }
    if (!entries.length || entries.length>120 || entries.reduce((n,x)=>n+x.text.length,0)>100000) return json({ error: 'Replacement exceeds document limits' }, 400);
    // Fresh unique IDs prevent collision with existing document chunks.
    const hash = createHash('sha256').update(name+JSON.stringify(body.pages)+Date.now()).digest('hex');
    const inserted=[];
    try {
      for(let i=0;i<entries.length;i+=30) {
        const batch=entries.slice(i,i+30).map((x,j)=>({id:`${hash}:${i+j}`,data:x.text,metadata:{name,page:x.page}}));
        await upstash('upsert-data','POST',batch); inserted.push(...batch.map(x=>x.id));
      }
    } catch(e) {
      // Best-effort cleanup of partial replacement; original document is still intact.
      for(let i=0;i<inserted.length;i+=100) { try { await upstash('delete','DELETE',{ids:inserted.slice(i,i+100)}); } catch {} }
      throw e;
    }
    // Only delete old chunks after all new chunks have been indexed.
    for(let i=0;i<oldIds.length;i+=100) await upstash('delete','DELETE',{ids:oldIds.slice(i,i+100)});
    return json({ replaced: name, chunks: entries.length, oldChunksRemoved: oldIds.length });
  } catch(e) { return fail(e); }
};
