const sitekey="0x4AAAAAAGsAkpq5iBjWKnLC";
export const device=(()=>{try{let d=localStorage.getItem('can_device');if(!d){d=crypto.randomUUID();localStorage.setItem('can_device',d)}return d}catch{return crypto.randomUUID()}})();
let loading;
function load(){if(window.turnstile)return Promise.resolve();if(!loading)loading=new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';s.async=true;s.onload=ok;s.onerror=()=>{loading=null;s.remove();no(Error('verification'))};document.head.append(s)});return loading}
export async function verify(parent,action){
 await load();
 if(!parent.isConnected)throw Error('closed');
 return new Promise((resolve,reject)=>{
 const box=document.createElement('div');box.className='verification-box';parent.append(box);
 let widget,timer,done=false;
 const dialog=parent.closest('dialog');
 function finish(token){if(done)return;done=true;clearTimeout(timer);dialog?.removeEventListener('close',cancel);if(widget!==undefined)window.turnstile.remove(widget);box.remove();token?resolve(token):reject(Error('verification'))}
 function cancel(){finish()}
 dialog?.addEventListener('close',cancel,{once:true});
 timer=setTimeout(cancel,120000);
 try{widget=window.turnstile.render(box,{sitekey,action,callback:finish,'error-callback':()=>{finish();return true},'expired-callback':cancel,'timeout-callback':cancel,size:'flexible',appearance:'interaction-only'});}catch{finish()}
 });
}
export async function verifiedPost(url,payload,parent,action){const token=await verify(parent,action);return fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...payload,device,token})})}

// Render a visible managed widget when a write form opens. Tokens are single-use.
export function mountVerification(parent,action,onState,labels={}){
 const box=document.createElement('div');box.className='verification-box';box.dataset.action=action;
 parent.append(box);const host=document.createElement('div');box.append(host);const message=document.createElement('p');message.setAttribute('role','status');message.hidden=true;box.append(message);const retry=document.createElement('button');retry.type='button';retry.textContent=labels.retry||'Retry';retry.hidden=true;box.append(retry);
 let widget,token=null,disposed=false;
 const dialog=parent.closest('dialog');
 const state=(next)=>{token=next;if(next){message.hidden=true;retry.hidden=true}onState(Boolean(token))};
 function failed(){if(disposed)return;state(null);message.textContent=labels.error||'Verification unavailable. Please retry.';message.hidden=false;retry.hidden=false}
 function reset(){state(null);if(widget!==undefined&&!disposed)window.turnstile.reset(widget);else if(!disposed)start()}
 function dispose(){disposed=true;token=null;if(widget!==undefined)window.turnstile.remove(widget);box.remove();dialog?.removeEventListener('close',dispose)}
 dialog?.addEventListener('close',dispose,{once:true});
 onState(false);
 function start(){message.hidden=true;retry.hidden=true;load().then(()=>{
  if(disposed||!box.isConnected)return;
  if(widget!==undefined){window.turnstile.remove(widget);widget=undefined;}
  widget=window.turnstile.render(host,{sitekey,action,appearance:'always',size:'flexible',
   callback:t=>state(t),'expired-callback':()=>reset(),'timeout-callback':()=>reset(),
   'error-callback':()=>{failed();return false}});
 }).catch(failed)}
 retry.onclick=start;start();
 return {async post(url,payload){if(!token||disposed)throw Error('verification');const used=token;state(null);return fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...payload,device,token:used})})},reset,dispose};
}
