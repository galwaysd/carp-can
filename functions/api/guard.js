export function validDevice(v){return typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v)}
const enc=new TextEncoder();
async function ipIdentity(request,env){
 const ip=request.headers.get('CF-Connecting-IP')||'unknown';
 const key=await crypto.subtle.importKey('raw',enc.encode(env.IP_HASH_SECRET||env.TURNSTILE_SECRET_KEY),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const bytes=await crypto.subtle.sign('HMAC',key,enc.encode('can-ip-v1:'+ip));
 return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
}
export async function guard(request,env,v,action){
 if(!validDevice(v.device)||typeof v.token!=='string'||!v.token||v.token.length>2048)return {status:403};
 if(!env.TURNSTILE_SECRET_KEY)return {status:503};
 try{
  const form=new URLSearchParams({secret:env.TURNSTILE_SECRET_KEY,response:v.token});
  const r=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',body:form});
  const result=await r.json();
  if(!result.success||result.hostname!==new URL(request.url).hostname||result.action!==action)return {status:403};
  const bucket=Math.floor(Date.now()/3600000),ipHash=await ipIdentity(request,env);
  const limit=action==='tags'?30:5;
  const dev=action+':0:'+v.device,ip=action+':1:'+ipHash;
  // Both counters advance atomically or neither does.
  const resultLimit=await env.DB.prepare(
   'INSERT INTO write_limits(scope,bucket,n) SELECT scope,?,1 FROM (SELECT ? AS scope UNION ALL SELECT ?) WHERE NOT EXISTS (SELECT 1 FROM write_limits WHERE bucket=? AND ((scope=? AND n>=?) OR (scope=? AND n>=?))) ON CONFLICT(scope,bucket) DO UPDATE SET n=n+1'
  ).bind(bucket,dev,ip,bucket,dev,limit,ip,limit*4).run();
  if(resultLimit.meta.changes!==2)return {status:429};
  // Bounded, opportunistic cleanup. Old buckets do not affect current limits.
  if(Math.random()<0.05)await env.DB.prepare('DELETE FROM write_limits WHERE rowid IN (SELECT rowid FROM write_limits WHERE bucket<? LIMIT 500)').bind(bucket-48).run().catch(()=>{});
  return {status:200,ipHash};
 }catch{return {status:503}}
}
