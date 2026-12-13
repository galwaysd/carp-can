import {boundedJSON} from './body.js';
import {guard,validDevice} from './guard.js';
import seed from './seed-places.json';
const areas={la:[34.015,-118.19,34.15,-117.98],ny:[40.735,-73.85,40.79,-73.80]};
const cuisines=new Set(['chinese','japanese','korean','southeast','dessert','asian']);
const json=(v,status=200,headers={})=>new Response(JSON.stringify(v),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...headers}});
const norm=x=>typeof x==='string'?x.normalize('NFKC').trim().replace(/\s+/g,' '):'';
const key=x=>norm(x).toLowerCase().replace(/[\p{P}\p{Z}]/gu,'');
function identity(request){const cookie=(request.headers.get('Cookie')||'').match(/(?:^|;\s*)ad_voter=([a-f0-9-]{36})(?:;|$)/)?.[1];const id=cookie||crypto.randomUUID();return {id,headers:cookie?{}:{'Set-Cookie':'ad_voter='+id+'; Path=/api; Max-Age=31536000; HttpOnly; Secure; SameSite=Strict'}};}
export async function onRequestGet({env}){
 try{const [places,reports]=await env.DB.batch([env.DB.prepare("SELECT id,name,address,city,cuisine,lat,lon FROM community_restaurants WHERE status='approved' ORDER BY created_at DESC LIMIT 3000"),env.DB.prepare("SELECT restaurant,COUNT(DISTINCT ip_hash) n FROM restaurant_reports WHERE ip_hash IS NOT NULL AND created_at>unixepoch()-2592000 GROUP BY restaurant HAVING COUNT(DISTINCT ip_hash)>=3")]);return json({restaurants:places.results.map(r=>({...r,groups:[r.cuisine],source:'community'})),disputed:reports.results.map(r=>r.restaurant)});}catch{return json({error:'unavailable'},503);}
}
export async function onRequestPost({request,env}){
 if(request.headers.get('Origin')!==new URL(request.url).origin)return json({error:'origin'},403);
 if(!(request.headers.get('Content-Type')||'').startsWith('application/json'))return json({error:'json'},415);
 const {id,headers}=identity(request);
 try{
 const parsed=await boundedJSON(request,4096);if(parsed.status)return json({error:'invalid_or_size'},parsed.status,headers);const v=parsed.value;
 const db=env.DB;
 if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).some(k=>!['name','address','city','cuisine','lat','lon','action','restaurant','device','token'].includes(k)))return json({error:'invalid'},400,headers);
 if(!validDevice(v.device))return json({error:'device'},400,headers);
 if(v.action&&v.action!=='report')return json({error:'invalid'},400,headers);
 if(v?.action==='report'){
 const rid=v.restaurant;
 if(typeof rid!=='string'||(!seed.some(r=>r.id===rid)&&!(await db.prepare("SELECT id FROM community_restaurants WHERE id=? AND status='approved'").bind(rid).first())))return json({error:'invalid'},400,headers);
 const gate=await guard(request,env,v,'report');if(gate.status!==200)return json({error:'verification_or_limit'},gate.status,headers);
 const existing=await db.prepare('SELECT 1 FROM restaurant_reports WHERE restaurant=? AND (reporter=? OR ip_hash=?) AND ip_hash IS NOT NULL AND created_at>unixepoch()-2592000').bind(rid,v.device,gate.ipHash).first();
 if(existing)return json({status:'reported'},200,headers);
 const result=await db.prepare("INSERT INTO restaurant_reports(restaurant,reporter,ip_hash) SELECT ?,?,? WHERE (SELECT COUNT(*) FROM restaurant_reports WHERE (reporter=? OR ip_hash=?) AND created_at>unixepoch()-86400)<10 AND NOT EXISTS (SELECT 1 FROM restaurant_reports WHERE restaurant=? AND ip_hash=? AND created_at>unixepoch()-2592000) ON CONFLICT(restaurant,reporter) DO UPDATE SET ip_hash=excluded.ip_hash,created_at=unixepoch() WHERE restaurant_reports.ip_hash IS NULL OR restaurant_reports.created_at<=unixepoch()-2592000").bind(rid,v.device,gate.ipHash,v.device,gate.ipHash,rid,gate.ipHash).run();
 if(!result.meta.changes)return json({error:'limit'},429,headers);
 return json({status:'reported'},201,headers);
 }
 const name=norm(v?.name),address=norm(v?.address),city=v?.city,cuisine=v?.cuisine,lat=v?.lat,lon=v?.lon,b=areas[city];
 if(!Object.hasOwn(areas,city)||!cuisines.has(cuisine)||name.length<2||name.length>120||address.length<5||address.length>240||!/[0-9]/.test(address)||typeof lat!=='number'||typeof lon!=='number'||!Number.isFinite(lat)||!Number.isFinite(lon)||lat<b[0]||lat>b[2]||lon<b[1]||lon>b[3])return json({error:'invalid'},400,headers);
 const gate=await guard(request,env,v,'restaurant');if(gate.status!==200)return json({error:'verification_or_limit'},gate.status,headers);
 await db.prepare("DELETE FROM community_restaurants WHERE status='pending' AND created_at<=unixepoch()-1209600").run();
 const similar=r=>key(r.name)===key(name)&&(key(r.address)===key(address)||(Math.abs(r.lat-lat)<0.001&&Math.abs(r.lon-lon)<0.001));
 if(seed.some(r=>r.city===city&&similar(r)))return json({error:'duplicate'},409,headers);
 const {results}=await db.prepare("SELECT name,address,lat,lon FROM community_restaurants WHERE city=? AND status!='rejected' AND (lower(name)=lower(?) OR (lat BETWEEN ? AND ? AND lon BETWEEN ? AND ?))").bind(city,name,lat-.001,lat+.001,lon-.001,lon+.001).all();
 if(results.some(similar))return json({error:'duplicate'},409,headers);

 const result=await db.prepare("INSERT OR IGNORE INTO community_restaurants(id,name,address,city,cuisine,lat,lon,submitter,ip_hash,status) SELECT ?,?,?,?,?,?,?,?,?,'pending' WHERE (SELECT COUNT(*) FROM community_restaurants WHERE submitter=? AND created_at>unixepoch()-86400)<5 AND (SELECT COUNT(*) FROM community_restaurants WHERE ip_hash=? AND created_at>unixepoch()-86400)<5").bind('community/'+crypto.randomUUID(),name,address,city,cuisine,lat,lon,v.device,gate.ipHash,v.device,gate.ipHash).run();
 if(!result.meta.changes)return json({error:'duplicate_or_limit'},429,headers);
 return json({status:'pending',verified:false},201,headers);
 }catch{return json({error:'unavailable'},503,headers);}
}
