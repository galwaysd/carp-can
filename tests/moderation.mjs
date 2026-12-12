// Isolated in-memory SQLite; Cloudflare verification is mocked only in this test process.
// No production database, real credentials, or public submissions are used.
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
const root=process.cwd(),dir=fs.mkdtempSync(path.join(os.tmpdir(),'can-qa-'));
try{
 for(const file of ['guard.js','restaurants.js','tags.js','seed-places.json','restaurant-ids.json']){
  let src=fs.readFileSync(path.join(root,'functions/api',file),'utf8');
  if(file.endsWith('.js'))src=src.replace(/from ('[^']+\.json');/g,"from $1 with {type:'json'};");
  fs.writeFileSync(path.join(dir,file),src);
 }
 fs.writeFileSync(path.join(dir,'package.json'),'{"type":"module"}');
 const restaurants=await import(pathToFileURL(path.join(dir,'restaurants.js')));
 const tags=await import(pathToFileURL(path.join(dir,'tags.js')));
 const sqlite=new DatabaseSync(':memory:');
 for(const f of ['schema.sql','migrations/002_community.sql','migrations/003_reports.sql','migrations/004_limits.sql'])sqlite.exec(fs.readFileSync(f,'utf8'));
 const db={prepare(sql){let params=[];const q={bind(...v){params=v;return q},async first(){return sqlite.prepare(sql).get(...params)||null},async all(){return {results:sqlite.prepare(sql).all(...params)}},async run(){return {meta:{changes:Number(sqlite.prepare(sql).run(...params).changes)}}}};return q},async batch(qs){sqlite.exec('BEGIN');try{const out=[];for(const q of qs)out.push(await (q.sqlSelect?q.all():q.run()));sqlite.exec('COMMIT');return out}catch(e){sqlite.exec('ROLLBACK');throw e}}};
 // D1 batch returns rows for SELECT statements.
 const prep=db.prepare.bind(db);db.prepare=sql=>Object.assign(prep(sql),{sqlSelect:/^SELECT\b/i.test(sql)});
 const env={DB:db,TURNSTILE_SECRET_KEY:'isolated-test-secret'};
 const nativeFetch=globalThis.fetch;
 let expectedAction='restaurant';
 globalThis.fetch=async(url,options)=>{
  assert.equal(url,'https://challenges.cloudflare.com/turnstile/v0/siteverify');
  return Response.json({success:options.body.get('response')==='fixture-token',hostname:'qa.invalid',action:expectedAction});
 };
 const device=crypto.randomUUID(),other=crypto.randomUUID();
 function req(route,body,dev=device){return new Request('https://qa.invalid/api/'+route,{method:body?'POST':'GET',headers:{Origin:'https://qa.invalid','Content-Type':'application/json','X-Device-ID':dev},...(body?{body:JSON.stringify(body)}:{})})}
 async function post(handler,route,body,status){const r=await handler.onRequestPost({request:req(route,body),env});assert.equal(r.status,status,await r.clone().text());return r.json()}
 async function list(){return (await restaurants.onRequestGet({env})).json()}
 async function votes(dev=device){return (await tags.onRequestGet({request:req('tags',null,dev),env})).json()}
 const fixture={name:'QA fixture never published',address:'99999 QA Test Avenue',city:'la',cuisine:'chinese',lat:34.08,lon:-118.10,device,token:'fixture-token'};
 await post(restaurants,'restaurants',{...fixture,token:'invalid'},403);
 await post(restaurants,'restaurants',fixture,201);
 const row=sqlite.prepare('SELECT id,status FROM community_restaurants WHERE submitter=?').get(device);
 assert.equal(row.status,'pending');assert.equal((await list()).restaurants.length,0);
 await post(restaurants,'restaurants',fixture,409);
 // Execute the same moderation SQL transitions as the operator script, on isolated data.
 sqlite.prepare("UPDATE community_restaurants SET status='approved' WHERE id=? AND status='pending'").run(row.id);
 assert.equal((await list()).restaurants[0].id,row.id);
 expectedAction='tags';
 await post(tags,'tags',{restaurant:row.id,tags:['安静','独食'],device,token:'fixture-token'},200);
 assert.deepEqual((await votes()).mine[row.id].sort(),['独食','安静'].sort());
 await post(tags,'tags',{restaurant:row.id,tags:['热闹'],device,token:'fixture-token'},200);
 assert.deepEqual((await votes()).counts[row.id],{'热闹':1});
 await post(tags,'tags',{restaurant:row.id,tags:['热闹'],device:other,token:'fixture-token'},200);
 assert.deepEqual((await votes()).counts[row.id],{'热闹':2});
 sqlite.prepare('DELETE FROM votes WHERE browser=?').run(device);
 assert.deepEqual((await votes()).counts[row.id],{'热闹':1});
 await post(tags,'tags',{restaurant:row.id,tags:[],device:other,token:'fixture-token'},200);
 assert.equal((await votes()).counts[row.id],undefined);
 expectedAction='report';
 await post(restaurants,'restaurants',{action:'report',restaurant:row.id,device,token:'fixture-token'},201);
 await post(restaurants,'restaurants',{action:'report',restaurant:row.id,device,token:'fixture-token'},200);
 assert.equal(sqlite.prepare('SELECT count(*) n FROM restaurant_reports').get().n,1);
 sqlite.prepare("UPDATE community_restaurants SET status='rejected' WHERE id=? AND status='approved'").run(row.id);
 assert.equal((await list()).restaurants.length,0);
 expectedAction='tags';
 await post(tags,'tags',{restaurant:row.id,tags:['安静'],device,token:'fixture-token'},400);
 expectedAction='restaurant';
 await post(restaurants,'restaurants',{...fixture,name:'QA rejection fixture',address:'99998 QA Test Avenue'},201);
 const rejected=sqlite.prepare("SELECT id FROM community_restaurants WHERE status='pending'").get();
 sqlite.prepare("UPDATE community_restaurants SET status='rejected' WHERE id=? AND status='pending'").run(rejected.id);
 assert.equal((await list()).restaurants.length,0);
 globalThis.fetch=nativeFetch;sqlite.close();
 console.log('PASS isolated real handler + SQL: pending, invisible, duplicate, approve, public, tag overwrite, cross-device aggregation, rollback, withdrawal, report dedup, reject, blocked writes');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
