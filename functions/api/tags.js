import {boundedJSON} from './body.js';
import {guard,validDevice} from './guard.js';
import ids from './restaurant-ids.json';
const valid=new Set(ids), tags=new Set(['安静','热闹','独食','聚餐','约会','不用等','要排队']);
const json=(v,status=200,headers={})=>new Response(JSON.stringify(v),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...headers}});
function identity(request){
  const value=(request.headers.get('Cookie')||'').match(/(?:^|;\s*)ad_voter=([a-f0-9-]{36})(?:;|$)/)?.[1];
  const id=value||crypto.randomUUID();
  return {id,headers:value?{}:{'Set-Cookie':'ad_voter='+id+'; Path=/api; Max-Age=31536000; HttpOnly; Secure; SameSite=Strict'}};
}
// Cache only aggregate counts, never the personal device response.
let aggregateCache=null;
async function snapshot(db,id,fresh=false){
  const now=Date.now();
  let counts;
  if(!fresh&&aggregateCache&&aggregateCache.db===db&&aggregateCache.until>now)counts=aggregateCache.counts;
  else{
   const all=await db.prepare("SELECT restaurant, tag, COUNT(DISTINCT CASE WHEN ip_hash IS NULL THEN 'legacy:'||browser ELSE 'ip:'||ip_hash END) AS n FROM votes GROUP BY restaurant,tag").all();
   counts={};for(const r of all.results){(counts[r.restaurant]??={})[r.tag]=r.n;}
   aggregateCache={db,counts,until:now+60000};
  }
  const own=await db.prepare('SELECT restaurant,tag FROM votes WHERE browser=?').bind(id).all();
  const mine={};for(const r of own.results){(mine[r.restaurant]??=[]).push(r.tag);}
  return {counts,mine};
}
export async function onRequestGet({request,env}){
  const {id,headers}=identity(request);
  const device=request.headers.get('X-Device-ID');
  try{return json(await snapshot(env.DB,validDevice(device)?device:id),200,headers)}catch{return json({error:'Service unavailable'},503,headers)}
}
export async function onRequestPost({request,env}){
  if(request.headers.get('Origin')!==new URL(request.url).origin)return json({error:'Invalid origin'},403);
  if(!(request.headers.get('Content-Type')||'').startsWith('application/json'))return json({error:'JSON required'},415);
  const {id,headers}=identity(request);
  try{
    const parsed=await boundedJSON(request,3072);if(parsed.status)return json({error:'Invalid or oversized body'},parsed.status);const v=parsed.value;
    if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).some(k=>!['restaurant','tags','device','token'].includes(k))||!validDevice(v.device)||typeof v.restaurant!=='string'||!Array.isArray(v.tags)||v.tags.length>7||v.tags.some(t=>!tags.has(t)))return json({error:'Invalid vote'},400);
    if(!valid.has(v.restaurant)&&!(await env.DB.prepare("SELECT id FROM community_restaurants WHERE id=? AND status='approved'").bind(v.restaurant).first()))return json({error:'Invalid restaurant'},400,headers);
    const selected=[...new Set(v.tags)];
    for(const pair of [['安静','热闹'],['不用等','要排队']])if(pair.every(t=>selected.includes(t)))return json({error:'Conflicting tags'},400);
    const gate=await guard(request,env,v,'tags');if(gate.status!==200)return json({error:'verification_or_limit'},gate.status,headers);
    const db=env.DB;
    // One anonymous browser can revise its own contribution; the same selection cannot inflate counts.
    await db.batch([db.prepare('DELETE FROM votes WHERE restaurant=? AND browser=?').bind(v.restaurant,v.device),...selected.map(t=>db.prepare('INSERT INTO votes (restaurant,browser,tag,ip_hash) VALUES (?,?,?,?)').bind(v.restaurant,v.device,t,gate.ipHash))]);
    return json(await snapshot(db,v.device,true),200,headers);
  }catch{return json({error:'Service unavailable'},503,headers)}
}
