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
