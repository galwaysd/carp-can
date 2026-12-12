import {communityT} from './community-i18n.js';
import {detect,translate,supported} from './i18n.js';
const $=id=>document.getElementById(id);
const areas={la:{center:[34.08,-118.085],bbox:[34.015,-118.19,34.15,-117.98]},ny:{center:[40.762,-73.83],bbox:[40.735,-73.85,40.79,-73.80]}};
const tags={'安静':'quiet','热闹':'lively','独食':'solo','聚餐':'group','约会':'date','不用等':'noWait','要排队':'queue'};
const cuisine=['chinese','japanese','korean','southeast','dessert','asian'];
let pref='auto';try{pref=localStorage.getItem('ad_lang')||'auto'}catch{}
if(pref!=='auto'&&!supported.includes(pref))pref='auto';
let lang=pref==='auto'?detect(navigator.languages||[navigator.language]):pref;
const ct=k=>communityT(lang,k),t=(k,v)=>translate(lang,k,v), tagLabel=k=>t(tags[k]||k);
let seed={la:[],ny:[]},disputed=new Set(),all={la:[],ny:[]},map=null,layer=null,shared={},mine={},ready=false,loaded=false,dataError=false;
function el(tag,text,parent){const n=document.createElement(tag);n.textContent=text;parent.append(n);return n;}
function option(parent,value,label){const o=el('option',label,parent);o.value=value;}
function options(id,items){const node=$(id),old=node.value;node.replaceChildren();for(const [value,label] of items)option(node,value,label);if(items.some(([v])=>v===old))node.value=old;}
function localize(){
 document.documentElement.lang=lang;
 document.title='Cān · 餐';
 const footerLabels={en:['Developer:','Source code','Send feedback'],'zh-Hans':['开发者：','项目源码','提出意见'],'zh-Hant':['開發者：','專案原始碼','提供意見'],ja:['開発者：','ソースコード','ご意見・ご要望'],ko:['개발자:','소스 코드','의견 보내기'],es:['Desarrollador:','Código fuente','Enviar sugerencias'],vi:['Nhà phát triển:','Mã nguồn','Gửi góp ý'],th:['ผู้พัฒนา:','ซอร์สโค้ด','ส่งความคิดเห็น']};const fl=footerLabels[lang]||footerLabels.en;$('developer-label').textContent=fl[0];$('source-link').textContent=fl[1];$('feedback-link').textContent=fl[2];
 $('subtitle').textContent=t('subtitle');$('subtitle-en').hidden=lang==='en';
 options('city',[['la',t('cityLa')],['ny',t('cityNy')]]);
 options('cuisine',[['',t('allCuisine')],...cuisine.map(k=>[k,t(k)])]);
 options('tag',[['',t('allTags')],...Object.keys(tags).map(k=>[k,tagLabel(k)])]);
 $('search').placeholder=t('search');$('search').setAttribute('aria-label',t('search'));
 $('stats').textContent=t('stats');$('add-restaurant').textContent=ct('add');
 for(const [id,k] of [['city','cityLabel'],['cuisine','cuisineLabel'],['tag','tagLabel'],['language','languageLabel'],['map','mapLabel']])$(id).setAttribute('aria-label',t(k));
 const footer=$('credits');footer.replaceChildren(document.createTextNode(t('credits')+' '));
 for(const [name,url] of [['OpenStreetMap','https://www.openstreetmap.org/copyright'],['BBBike','https://download.bbbike.org/osm/bbbike/']]){const a=el('a',name,footer);a.href=url;footer.append(' · ');}
 if(!map)$('map').textContent=t('mapError');
 render();
}
if(window.L){map=L.map('map').setView(areas.la.center,12);layer=L.layerGroup().addTo(map);L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(map);}
$('language').value=pref;
$('language').onchange=()=>{pref=$('language').value;try{localStorage.setItem('ad_lang',pref)}catch{}lang=pref==='auto'?detect(navigator.languages||[navigator.language]):pref;localize();};
window.addEventListener('languagechange',()=>{if(pref==='auto'){lang=detect(navigator.languages||[navigator.language]);localize();}});
function summary(id){return Object.entries(shared[id]||{}).map(([k,n])=>tagLabel(k)+' '+t('votes',{n})).join(' · ');}
async function loadTags(){try{const r=await fetch('./api/tags',{cache:'no-store'});if(!r.ok)throw Error(r.status);const j=await r.json();shared=j.counts;mine=j.mine;ready=true}catch{ready=false}render();}
function modal(title){const d=$('detail');d.replaceChildren();const b=el('button',t('close'),d);b.id='close';b.onclick=()=>d.close();el('h2',title,d);if(!d.open)d.showModal();return d;}
function show(r){if(map)map.setView([r.lat,r.lon],16);const d=modal(r.name);el('p',r.address||t('addressMissing'),d);el('p',r.groups.map(k=>t(k)).join(' · '),d);const link=el('a',t('mapLink'),d);link.href=r.source==='community'?'https://www.openstreetmap.org/?mlat='+r.lat+'&mlon='+r.lon+'#map=18/'+r.lat+'/'+r.lon:'https://www.openstreetmap.org/'+r.id;link.target='_blank';link.rel='noopener';if(r.source==='community')el('p',ct('unverified'),d).className='community-note';if(disputed.has(r.id))el('p',ct('disputed'),d).className='community-note';const report=el('button',ct('report'),d);report.onclick=async()=>{if(!confirm(ct('confirm')))return;report.disabled=true;try{const x=await fetch('./api/restaurants',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'report',restaurant:r.id})});if(!x.ok)throw Error();report.textContent=ct('reported');await loadCommunity()}catch{report.textContent=ct('reportError');report.disabled=false}};el('h3',t('sharedTitle'),d);el('p',summary(r.id)||t('noTags'),d);el('h3',t('myTitle'),d);el('p',t('instructions'),d);const fields=el('div','',d);
 for(const k of Object.keys(tags)){const label=el('label','',fields),c=document.createElement('input');c.type='checkbox';c.value=k;c.checked=(mine[r.id]||[]).includes(k);label.append(c,document.createTextNode(tagLabel(k)));c.onchange=()=>{if(!c.checked)return;for(const pair of [['安静','热闹'],['不用等','要排队']])if(pair.includes(k))for(const x of fields.querySelectorAll('input'))if(x.value===pair.find(y=>y!==k))x.checked=false;};}
 const save=el('button',t('save'),d);save.className='primary';const msg=el('p',ready?'':t('unavailable'),d);msg.setAttribute('role','status');save.disabled=!ready;save.onclick=async()=>{save.disabled=true;msg.textContent=t('saving');try{const resp=await fetch('./api/tags',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({restaurant:r.id,tags:[...fields.querySelectorAll('input:checked')].map(x=>x.value)})});if(!resp.ok)throw Error(resp.status);const j=await resp.json();shared=j.counts;mine=j.mine;d.close();render()}catch{msg.textContent=t('saveError');save.disabled=false}};
}
function rows(){const q=$('search').value.trim().toLowerCase(),c=$('cuisine').value,k=$('tag').value;return all[$('city').value].filter(r=>(!q||r.name.toLowerCase().includes(q))&&(!c||r.groups.includes(c))&&(!k||shared[r.id]?.[k]>0));}
function render(){if(layer)layer.clearLayers();const list=$('list');list.replaceChildren();const found=rows();
 for(const r of found){const item=el('article','',list);item.tabIndex=0;el('strong',r.name,item);el('p',r.groups.map(k=>t(k)).join(' · ')+' · '+(r.address||t('addressMissing')),item);if(r.source==='community')el('p',ct('unverified'),item).className='community-note';if(disputed.has(r.id))el('p',ct('disputed'),item).className='community-note';el('small',summary(r.id)||t('noTags'),item);item.onclick=()=>show(r);item.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();show(r)}};if(layer)L.marker([r.lat,r.lon],{icon:L.icon({iconUrl:'./assets/koi.svg',iconSize:[24,24],iconAnchor:[12,12],className:'koi-marker'}),alt:r.name,title:r.name}).addTo(layer).on('click',()=>show(r));}
 if(!found.length&&loaded)el('p',t('noResults'),list);
 $('status').textContent=dataError?t('dataError'):!loaded?t('loading'):t('status',{n:found.length,total:all[$('city').value].length})+' · '+t(ready?'online':'offline');
}
function stats(){const city=$('city').value,data=all[city],d=modal(t('stats')+' · '+$('city').selectedOptions[0].text);el('p',t('statsNote',{n:data.length}),d);el('h3',t('cuisineDist'),d);const counts={};for(const r of data)for(const g of r.groups)counts[g]=(counts[g]||0)+1;for(const [g,n] of Object.entries(counts).sort((a,b)=>b[1]-a[1])){const wrap=el('div','',d);wrap.className='statsrow';el('div',t(g)+' · '+n,wrap);const bar=el('div','',wrap);bar.className='bar';bar.style.width=Math.min(100,n/Math.max(1,data.length)*100)+'%';}
 el('h3',t('density'),d);const a=areas[city],latStep=1/111.32,lonStep=1/(111.32*Math.cos(a.center[0]*Math.PI/180)),cells={};for(const r of data){const i=Math.floor((r.lat-a.bbox[0])/latStep),j=Math.floor((r.lon-a.bbox[1])/lonStep),k=i+','+j;cells[k]=(cells[k]||0)+1;}
 for(const [k,n] of Object.entries(cells).sort((a,b)=>b[1]-a[1]).slice(0,10)){const [i,j]=k.split(',').map(Number),lat=a.bbox[0]+(i+.5)*latStep,lon=a.bbox[1]+(j+.5)*lonStep;const row=el('p',lat.toFixed(3)+', '+lon.toFixed(3)+' · '+n+' ',d);const b=el('button',t('gridView'),row);b.onclick=()=>{d.close();if(map)map.setView([lat,lon],15)};}
 el('h3',t('tagStats'),d);const v={};for(const r of data)for(const [k,n] of Object.entries(shared[r.id]||{}))v[k]=(v[k]||0)+n;if(!Object.keys(v).length)el('p',t('noTagStats'),d);else for(const [k,n] of Object.entries(v))el('p',tagLabel(k)+' · '+n,d);
}
$('city').onchange=()=>{if(map)map.setView(areas[$('city').value].center,13);render();};
for(const id of ['search','cuisine','tag'])$(id).oninput=render;
$('stats').onclick=stats;
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!$('detail').open&&loaded){loadTags();loadCommunity();}});
localize();
fetch('./seed.json').then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).then(j=>{seed=j.cities;all={la:[...seed.la],ny:[...seed.ny]};loaded=true;render();return Promise.all([loadTags(),loadCommunity()])}).catch(()=>{dataError=true;render()});

async function loadCommunity(){try{const r=await fetch('./api/restaurants',{cache:'no-store'});if(!r.ok)throw Error();const j=await r.json();all={la:[...seed.la],ny:[...seed.ny]};for(const x of j.restaurants)if(all[x.city])all[x.city].push(x);disputed=new Set(j.disputed||[]);render();}catch{}}
function addRestaurant(){
 const city=$('city').value,d=modal(ct('add')),form=el('form','',d);form.className='community-form';
 function field(k,tag='input'){const label=el('label',ct(k),form);const input=el(tag,'',label);input.required=true;return input}
 const name=field('name');name.maxLength=120;name.minLength=2;
 const address=field('address');address.maxLength=240;address.minLength=5;
 const cLabel=el('label',t('cuisineLabel'),form),c=el('select','',cLabel);for(const k of cuisine)option(c,k,t(k));
 el('p',ct('lookupHint'),form);const lookup=el('button',ct('lookup'),form);lookup.type='button';lookup.onclick=()=>{if(!address.value.trim())return address.reportValidity();window.open('https://www.openstreetmap.org/search?query='+encodeURIComponent(address.value+' '+(city==='la'?'California, USA':'Flushing, New York, USA')),'_blank','noopener');};
 el('p',ct('pin'),form);const div=el('div','',form);div.className='community-map';let pos=null,marker=null,m=null;
 const coords=el('p',ct('pick'),form);coords.id='community-coords';
 if(window.L){m=L.map(div).setView(areas[city].center,13);L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap contributors'}).addTo(m);m.on('click',e=>{const {lat,lng}=e.latlng,[s,w,n,east]=areas[city].bbox;if(lat<s||lat>n||lng<w||lng>east){coords.textContent=ct('outside');return}pos={lat,lon:lng};if(marker)marker.setLatLng(e.latlng);else marker=L.circleMarker(e.latlng,{radius:8,color:'#a44e33'}).addTo(m);coords.textContent=ct('location')+': '+lat.toFixed(6)+', '+lng.toFixed(6);});setTimeout(()=>m.invalidateSize(),100);}
 d.addEventListener('close',()=>{if(m)m.remove()},{once:true});
 const send=el('button',ct('send'),form);send.type='submit';send.className='primary';const msg=el('p','',form);msg.setAttribute('role','status');
 form.onsubmit=async e=>{e.preventDefault();if(!pos){msg.textContent=ct('invalid');return}send.disabled=true;try{const r=await fetch('./api/restaurants',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:name.value,address:address.value,cuisine:c.value,city,...pos})});if(r.status===400)msg.textContent=ct('invalid');else if(r.status===409||r.status===429)msg.textContent=ct('duplicate');else if(!r.ok)throw Error();else{msg.textContent=ct('submitted');await loadCommunity();return}}catch{msg.textContent=t('saveError')}send.disabled=false;};
}
$('add-restaurant').onclick=addRestaurant;
