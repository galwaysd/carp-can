export function validDevice(v){return typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v)}
export async function guard(request,env,v,action){
 if(!validDevice(v.device)||typeof v.token!=='string'||!v.token||v.token.length>2048)return 403;
 if(!env.TURNSTILE_SECRET_KEY)return 503;
 try{
 const form=new URLSearchParams({secret:env.TURNSTILE_SECRET_KEY,response:v.token});
 const r=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',body:form});
 const result=await r.json();
 if(!result.success||result.hostname!==new URL(request.url).hostname||result.action!==action)return 403;
 const bucket=Math.floor(Date.now()/3600000);
 const ip=request.headers.get('CF-Connecting-IP')||'unknown';
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(env.TURNSTILE_SECRET_KEY+':'+ip))),b=>b.toString(16).padStart(2,'0')).join('');
 const limit=action==='tags'?30:5;
 const rs=await env.DB.batch([v.device,hash].map((key,i)=>env.DB.prepare('INSERT INTO write_limits(scope,bucket,n) VALUES(?,?,1) ON CONFLICT(scope,bucket) DO UPDATE SET n=n+1 WHERE n<?').bind(action+':'+i+':'+key,bucket,i?limit*4:limit)));
 return rs.every(x=>x.meta.changes===1)?200:429;
 }catch{return 503}
}
