import {device,verifiedPost,mountVerification} from './verification.js';
import {reviewT,colors,km,clusterRows,densityCells,densityName,reviewNotice,retryLabel,matchEvidence,matchText,validMapPoint} from './review-tools.js';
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
let location=null,visible=50,densityLayer=null,legend=null;
const rt=k=>reviewT(lang,k);
let seed={la:[],ny:[]},disputed=new Set(),all={la:[],ny:[]},map=null,layer=null,shared={},mine={},ready=false,loaded=false,dataError=false;
function el(tag,text,parent){const n=document.createElement(tag);n.textContent=text;parent.append(n);return n;}
function option(parent,value,label){const o=el('option',label,parent);o.value=value;}
function options(id,items){const node=$(id),old=node.value;node.replaceChildren();for(const [value,label] of items)option(node,value,label);if(items.some(([v])=>v===old))node.value=old;}
function localize(){
 document.documentElement.lang=lang;
 document.title='Cān · 餐';
 const footerLabels={en:['Developer:','Source code','Send feedback'],'zh-Hans':['开发者：','项目源码','提出意见'],'zh-Hant':['開發者：','專案原始碼','提供意見'],ja:['開発者：','ソースコード','ご意見・ご要望'],ko:['개발자:','소스 코드','의견 보내기'],es:['Desarrollador:','Código fuente','Enviar sugerencias'],vi:['Nhà phát triển:','Mã nguồn','Gửi góp ý'],th:['ผู้พัฒนา:','ซอร์สโค้ด','ส่งความคิดเห็น']};const fl=footerLabels[lang]||footerLabels.en;$('developer-label').textContent=fl[0];$('feedback-link').textContent=fl[2];
 $('subtitle').textContent=t('subtitle');
 options('city',[['la',t('cityLa')],['ny',t('cityNy')]]);
 options('cuisine',[['',t('allCuisine')],...cuisine.map(k=>[k,t(k)])]);
 options('tag',[['',t('allTags')],...Object.keys(tags).map(k=>[k,tagLabel(k)])]);
 $('search').placeholder=lang==='en'?'Search':t('search');$('reset-city').textContent=rt('reset');$('locate').textContent=rt('locate');$('map-loading').textContent=rt('loadingMap');$('search').setAttribute('aria-label',t('search'));
 $('stats').textContent=t('stats');$('add-restaurant').textContent=ct('add');
 for(const [id,k] of [['city','cityLabel'],['cuisine','cuisineLabel'],['tag','tagLabel'],['language','languageLabel'],['map','mapLabel']])$(id).setAttribute('aria-label',t(k));
 const footer=$('credits');footer.replaceChildren(document.createTextNode(t('credits')+' '));
 for(const [name,url] of [['OpenStreetMap','https://www.openstreetmap.org/copyright'],['BBBike','https://download.bbbike.org/osm/bbbike/']]){const a=el('a',name,footer);a.href=url;footer.append(' · ');}
 if(!map){$('map').textContent=t('mapError');$('map-loading').hidden=true;}
 render();
}
if(window.L){map=L.map('map',{minZoom:10}).setView(areas.la.center,12);layer=L.layerGroup().addTo(map);const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(map);tiles.on('load',()=>{$('map-loading').hidden=true});tiles.on('loading',()=>{$('map-loading').hidden=false});tiles.on('tileerror',()=>{$('map-loading').hidden=true});map.on('zoomend',drawMarkers);legend=L.control({position:'bottomleft'});legend.onAdd=()=>{const n=document.createElement('div');n.className='map-legend';return n};legend.addTo(map);}
$('language').value=pref;
$('language').onchange=()=>{pref=$('language').value;try{localStorage.setItem('ad_lang',pref)}catch{}lang=pref==='auto'?detect(navigator.languages||[navigator.language]):pref;localize();};
window.addEventListener('languagechange',()=>{if(pref==='auto'){lang=detect(navigator.languages||[navigator.language]);localize();}});
function summary(id){return Object.entries(shared[id]||{}).map(([k,n])=>tagLabel(k)+' '+t('votes',{n})).join(' · ');}
async function loadTags(){try{const r=await fetch('./api/tags',{cache:'no-store',headers:{'X-Device-ID':device}});if(!r.ok)throw Error(r.status);const j=await r.json();shared=j.counts;mine=j.mine;ready=true}catch{ready=false}render();}
function modal(title){const d=$('detail');d.replaceChildren();const b=el('button',t('close'),d);b.id='close';b.onclick=()=>d.close();el('h2',title,d);if(!d.open)d.showModal();return d;}
function show(r){const plotted=validMapPoint(r,areas[$('city').value]);if(map&&plotted)map.setView([r.lat,r.lon],16);const d=modal(r.name);el('p',r.address?(r.address+(r.address_approx?' · '+rt('unknownArea'):'')):t('addressMissing'),d);el('p',r.groups.map(k=>t(k)).join(' · '),d);const google=el('a',rt('google'),d);google.href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(r.name+' '+(r.address||(plotted?r.lat+','+r.lon:$('city').selectedOptions[0].text)));google.target='_blank';google.rel='noopener noreferrer';for(const k of ['hours','phone','website'])if(r[k])el('p',rt(k)+': '+r[k],d);if(r.seed_tags?.length)el('p',rt('estimate')+' · '+r.seed_tags.map(tagLabel).join(' · '),d);if(r.source!=='community'||plotted){const link=el('a',t('mapLink'),d);link.href=r.source==='community'?'https://www.openstreetmap.org/?mlat='+r.lat+'&mlon='+r.lon+'#map=18/'+r.lat+'/'+r.lon:'https://www.openstreetmap.org/'+r.id;link.target='_blank';link.rel='noopener';}if(r.source==='community')el('p',ct('unverified'),d).className='community-note';if(disputed.has(r.id))el('p',ct('disputed'),d).className='community-note';const report=el('button',ct('report'),d);report.onclick=async()=>{if(!confirm(ct('confirm')))return;report.disabled=true;try{const x=await verifiedPost('./api/restaurants',{action:'report',restaurant:r.id},d,'report');if(!x.ok)throw Error();report.textContent=ct('reported');await loadCommunity()}catch{report.textContent=ct('reportError');report.disabled=false}};el('h3',t('sharedTitle'),d);el('p',summary(r.id)||t('noTags'),d);el('h3',t('myTitle'),d);el('p',t('instructions'),d);const fields=el('div','',d);
 for(const k of Object.keys(tags)){const label=el('label','',fields),c=document.createElement('input');c.type='checkbox';c.value=k;c.checked=(mine[r.id]||[]).includes(k);label.append(c,document.createTextNode(tagLabel(k)));c.onchange=()=>{if(!c.checked)return;for(const pair of [['安静','热闹'],['不用等','要排队']])if(pair.includes(k))for(const x of fields.querySelectorAll('input'))if(x.value===pair.find(y=>y!==k))x.checked=false;};}
 el('p',rt('verify'),d).className='verification-label';let saving=false,save;const verification=mountVerification(d,'tags',ok=>{if(save)save.disabled=!ok||!ready||saving},{retry:retryLabel(lang),error:rt('verifyError')});save=el('button',t('save'),d);save.className='primary';const msg=el('p',ready?'':t('unavailable'),d);msg.setAttribute('role','status');save.disabled=true;save.onclick=async()=>{saving=true;save.disabled=true;msg.textContent=t('saving');try{const resp=await verification.post('./api/tags',{restaurant:r.id,tags:[...fields.querySelectorAll('input:checked')].map(x=>x.value)});if(resp.status===429){msg.textContent=rt('rateLimit');saving=false;verification.reset();return}if(!resp.ok)throw Error(resp.status);const j=await resp.json();shared=j.counts;mine=j.mine;d.close();render()}catch{msg.textContent=rt('verifyError');saving=false;verification.reset()}};
}
function distance(r){return validMapPoint(r,areas[$('city').value])?km(location,[r.lat,r.lon]):Infinity;}
function rows(){const q=$('search').value.trim().toLowerCase(),c=$('cuisine').value,k=$('tag').value;const rs=all[$('city').value].filter(r=>(!q||r.name.toLowerCase().includes(q))&&(!c||r.groups.includes(c))&&(!k||matchEvidence(r,k,shared[r.id])));return rs.sort((a,b)=>location?(distance(a)-distance(b)||Number(validMapPoint(b,areas[$('city').value]))-Number(validMapPoint(a,areas[$('city').value]))):(k?Number(matchEvidence(b,k,shared[b.id])==='community')-Number(matchEvidence(a,k,shared[a.id])==='community'):0)||Number(!!b.address)-Number(!!a.address));}

function mappedRows(rs=rows()){return rs.filter(r=>validMapPoint(r,areas[$('city').value]));}
function drawMarkers(){if(!layer||!map)return;layer.clearLayers();const found=mappedRows();const groups=map.getZoom()>=18?found.map(r=>[r]):clusterRows(found,r=>map.project([r.lat,r.lon],map.getZoom()));for(const group of groups){if(group.length>1){const lat=group.reduce((s,r)=>s+r.lat,0)/group.length,lon=group.reduce((s,r)=>s+r.lon,0)/group.length;const marker=L.marker([lat,lon],{icon:L.divIcon({className:'cluster-pin',html:String(group.length),iconSize:[36,36],iconAnchor:[18,18]})});marker.addTo(layer).on('click',()=>map.fitBounds(group.map(r=>[r.lat,r.lon]),{padding:[30,30],maxZoom:18}));}else{const r=group[0],pin=L.circleMarker([r.lat,r.lon],{radius:8,color:'#fff',weight:2,fillColor:colors[r.groups[0]]||colors.asian,fillOpacity:1});pin.addTo(layer).bindTooltip(r.name.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]))).on('click',()=>show(r));}}}
function clearDensity(){if(densityLayer){densityLayer.remove();densityLayer=null}}
function fitResults(){clearDensity();const rs=mappedRows();if(!map||!rs.length)return;map.stop();if(rs.length===1)map.setView([rs[0].lat,rs[0].lon],16,{animate:false});else map.fitBounds(rs.map(r=>[r.lat,r.lon]),{padding:[25,25],maxZoom:16,animate:false});}
function render(){drawMarkers();if(legend){const l=legend.getContainer();l.replaceChildren();for(const k of cuisine){const row=el('div','',l);const dot=el('span','',row);dot.className='legend-dot';dot.style.background=colors[k];row.append(document.createTextNode(t(k)));}}renderList();}
function renderList(){const list=$('list');list.replaceChildren();const found=rows(),selectedTag=$('tag').value;
 for(const r of found.slice(0,visible)){const item=el('article','',list);item.tabIndex=0;el('strong',r.name,item);if(selectedTag){const evidence=matchEvidence(r,selectedTag,shared[r.id]);const reason=el('p',matchText(lang,0)+'：'+tagLabel(selectedTag)+' · '+matchText(lang,evidence==='community'?1:2),item);reason.className='match-reason';reason.dataset.tag=selectedTag;reason.dataset.source=evidence;}el('p',r.groups.map(k=>t(k)).join(' · ')+' · '+(r.address||t('addressMissing'))+(location&&validMapPoint(r,areas[$('city').value])?' · '+km(location,[r.lat,r.lon]).toFixed(1)+' km':''),item);if(r.source==='community')el('p',ct('unverified'),item).className='community-note';if(disputed.has(r.id))el('p',ct('disputed'),item).className='community-note';if(r.seed_tags?.length)el('small',rt('estimate')+' · '+r.seed_tags.map(tagLabel).join(' · '),item);if(summary(r.id)||!r.seed_tags?.length)el('small',summary(r.id)||t('noTags'),item);item.onclick=()=>show(r);item.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();show(r)}};}
 if(found.length>visible){const more=el('button',rt('more')+' ('+Math.min(50,found.length-visible)+')',list);more.onclick=()=>{visible+=50;renderList()};}
 if(!found.length&&loaded)el('p',t('noResults'),list);
 $('status').textContent=dataError?t('dataError'):!loaded?t('loading'):t('status',{n:found.length,total:all[$('city').value].length})+' · '+t(ready?'online':'offline')+(selectedTag?' · '+matchText(lang,location?3:4):'');
}
function stats(){const city=$('city').value,data=rows(),d=modal(t('stats')+' · '+$('city').selectedOptions[0].text);el('p',t('statsNote',{n:data.length}),d);el('h3',t('cuisineDist'),d);const counts={};for(const r of data)for(const g of r.groups)counts[g]=(counts[g]||0)+1;for(const [g,n] of Object.entries(counts).sort((a,b)=>b[1]-a[1])){const wrap=el('div','',d);wrap.className='statsrow';el('div',t(g)+' · '+n,wrap);const bar=el('div','',wrap);bar.className='bar';bar.style.width=Math.min(100,n/Math.max(1,data.length)*100)+'%';}
 el('h3',t('density'),d);el('p',rt('densityLegend'),d);const dm=el('div','',d);dm.className='density-preview';const mapData=data.filter(r=>validMapPoint(r,areas[city]));const cells=densityCells(mapData,areas[city]),max=cells[0]?.rows.length||1;const m=map?L.map(dm,{zoomControl:true,scrollWheelZoom:false,preferCanvas:false,zoomAnimation:false,fadeAnimation:false,markerZoomAnimation:false}).setView(areas[city].center,12):null;if(m){
 const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap contributors'}).addTo(m);
 const renderer=L.svg({padding:0.5});
 for(const c of cells)L.rectangle(c.bounds,{renderer,color:'#a44e33',weight:1,fillOpacity:.15+.7*c.rows.length/max}).addTo(m).bindTooltip(String(c.rows.length));
 let frame=0,closed=false,initialized=false;
 const refresh=()=>{if(closed||frame)return;frame=requestAnimationFrame(()=>{frame=0;if(closed||!dm.isConnected||!d.open||!dm.clientWidth||!dm.clientHeight)return;m.invalidateSize({pan:false,debounceMoveend:true});if(!initialized){initialized=true;if(mapData.length)m.fitBounds(mapData.map(r=>[r.lat,r.lon]),{padding:[8,8],animate:false});}})};
 const observer=new ResizeObserver(refresh);observer.observe(dm);d.addEventListener('scroll',refresh,{passive:true});window.addEventListener('resize',refresh);m.on('zoomend',refresh);tiles.on('load',refresh);refresh();
 d.addEventListener('close',()=>{closed=true;cancelAnimationFrame(frame);observer.disconnect();d.removeEventListener('scroll',refresh);window.removeEventListener('resize',refresh);m.remove()},{once:true});
}
 for(const c of cells.slice(0,10)){const name=densityName(c);const row=el('p',rt('near')+' '+name+' · '+c.rows.length+' ',d);row.className='density-rank';row.dataset.street=name;const b=el('button',t('gridView'),row);b.onclick=()=>{d.close();if(map){clearDensity();densityLayer=L.layerGroup().addTo(map);for(const x of cells)L.rectangle(x.bounds,{color:'#a44e33',weight:1,fillOpacity:.12+.65*x.rows.length/max,interactive:false}).addTo(densityLayer);map.fitBounds(c.bounds,{maxZoom:15});}};}
 el('h3',t('tagStats'),d);const v={};for(const r of data)for(const [k,n] of Object.entries(shared[r.id]||{}))v[k]=(v[k]||0)+n;if(!Object.keys(v).length)el('p',t('noTagStats'),d);else for(const [k,n] of Object.entries(v))el('p',tagLabel(k)+' · '+n,d);el('h3',rt('seedStats'),d);for(const k of Object.keys(tags)){const n=data.filter(r=>r.seed_tags?.includes(k)).length;if(n)el('p',tagLabel(k)+' · '+n,d);}
}
$('reset-city').onclick=()=>{clearDensity();if(map)map.setView(areas[$('city').value].center,$('city').value==='la'?12:13);};
$('locate').onclick=()=>{if(!navigator.geolocation){alert(rt('locationError'));return}navigator.geolocation.getCurrentPosition(p=>{location=[p.coords.latitude,p.coords.longitude];visible=50;render();},()=>alert(rt('locationError')),{timeout:12000,maximumAge:60000});};
$('city').onchange=()=>{visible=50;$('reset-city').click();render();};
for(const id of ['search','cuisine','tag'])$(id).oninput=()=>{visible=50;render();fitResults();};
$('stats').onclick=stats;
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!$('detail').open&&loaded){loadTags();loadCommunity();}});
localize();
fetch('./seed.json').then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).then(j=>{seed=j.cities;all={la:[...seed.la],ny:[...seed.ny]};loaded=true;render();return Promise.all([loadTags(),loadCommunity()])}).catch(()=>{dataError=true;render()});

async function loadCommunity(){try{const r=await fetch('./api/restaurants',{cache:'no-store'});if(!r.ok)throw Error();const j=await r.json();all={la:[...seed.la],ny:[...seed.ny]};for(const x of j.restaurants)if(all[x.city])all[x.city].push(x);disputed=new Set(j.disputed||[]);render();}catch{}}
function addRestaurant(){
 const city=$('city').value,d=modal(ct('add')),form=el('form','',d);form.className='community-form';el('p',reviewNotice(lang),form).className='community-note review-notice';
 function field(k,tag='input'){const label=el('label',ct(k),form);const input=el(tag,'',label);input.required=true;return input}
 const name=field('name');name.maxLength=120;name.minLength=2;
 const address=field('address');address.maxLength=240;address.minLength=5;
 const cLabel=el('label',t('cuisineLabel'),form),c=el('select','',cLabel);for(const k of cuisine)option(c,k,t(k));
 el('p',ct('lookupHint'),form);const lookup=el('button',ct('lookup'),form);lookup.type='button';lookup.onclick=()=>{if(!address.value.trim())return address.reportValidity();window.open('https://www.openstreetmap.org/search?query='+encodeURIComponent(address.value+' '+(city==='la'?'California, USA':'Flushing, New York, USA')),'_blank','noopener');};
 el('p',ct('pin'),form);const div=el('div','',form);div.className='community-map';let pos=null,marker=null,m=null,mapFrame=0;
 const coords=el('p',ct('pick'),form);coords.id='community-coords';
 if(window.L){m=L.map(div,{zoomAnimation:false,fadeAnimation:false,markerZoomAnimation:false}).setView(areas[city].center,13);L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap contributors'}).addTo(m);m.on('click',e=>{const {lat,lng}=e.latlng,[s,w,n,east]=areas[city].bbox;if(lat<s||lat>n||lng<w||lng>east){pos=null;if(marker){marker.remove();marker=null}coords.textContent=ct('outside');return}pos={lat,lon:lng};if(marker)marker.setLatLng(e.latlng);else marker=L.circleMarker(e.latlng,{radius:8,color:'#a44e33'}).addTo(m);coords.textContent=ct('location')+': '+lat.toFixed(6)+', '+lng.toFixed(6);});mapFrame=requestAnimationFrame(()=>{if(m&&div.isConnected&&d.open)m.invalidateSize({pan:false})});}
 d.addEventListener('close',()=>{cancelAnimationFrame(mapFrame);if(m){m.remove();m=null}},{once:true});
 el('p',rt('verify'),form).className='verification-label';let sending=false,send;const verification=mountVerification(form,'restaurant',ok=>{if(send)send.disabled=!ok||sending},{retry:retryLabel(lang),error:rt('verifyError')});send=el('button',ct('send'),form);send.disabled=true;send.type='submit';send.className='primary';const msg=el('p','',form);msg.setAttribute('role','status');
 form.onsubmit=async e=>{e.preventDefault();if(!pos){msg.textContent=ct('invalid');return}sending=true;send.disabled=true;try{const r=await verification.post('./api/restaurants',{name:name.value,address:address.value,cuisine:c.value,city,...pos});if(r.status===400)msg.textContent=ct('invalid');else if(r.status===409)msg.textContent=ct('duplicate');else if(r.status===429)msg.textContent=rt('rateLimit');else if(!r.ok)throw Error();else{msg.textContent=rt('pending');await loadCommunity();return}}catch{msg.textContent=rt('verifyError')}sending=false;verification.reset();};
}
$('add-restaurant').onclick=addRestaurant;
