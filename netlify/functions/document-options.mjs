import { auth, json, fail } from './_shared.mjs';
export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  if (!auth(req, process.env.CHAT_ACCESS_TOKEN)) return json({ error: 'Unauthorized' }, 401);
  try {
    const url=(process.env.UPSTASH_VECTOR_REST_URL||'').replace(/\/$/,'');
    const token=process.env.UPSTASH_VECTOR_REST_TOKEN;
    if (!url || !token) throw Error('Upstash not configured');
    const names=new Set(); let cursor='0';
    for(let i=0;i<100;i++) {
      const r=await fetch(url+'/range',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({cursor,limit:100,includeMetadata:true})});
      const j=await r.json();if(!r.ok||j.error)throw Error('Upstash range failed');
      for(const v of j.result?.vectors||[]) if(typeof v.metadata?.name==='string')names.add(v.metadata.name);
      cursor=j.result?.nextCursor;if(!cursor)return json({documents:[...names].sort()});
    }
    return json({error:'Index too large for document listing'},413);
  } catch(e){return fail(e)}
};
