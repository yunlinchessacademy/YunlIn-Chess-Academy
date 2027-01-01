const cfg=window.YCA||{},authURL=cfg.url+'/auth/v1/'
try{sessionStorage.removeItem('yca')}catch{}
const marker12='academy12'
function getSession(){
 try{return JSON.parse(localStorage.getItem(marker12))||null}catch{return null}
}
let memory12
const locked12=fn=>navigator.locks?navigator.locks.request('academy-session',fn):fn()
async function cookie12(body){
 let r=await fetch('/api/session',{method:'POST',headers:{'Content-Type':'application/json','X-Academy':'12'},body:JSON.stringify(body)})
 if(!r.ok){
 if(r.status===401&&body.id===getSession()?.id)localStorage.removeItem(marker12)
 throw Error(r.status===401?'Session expired. Please sign in again.':'Could not update session. Retry.')
 }
 return r.json()
}
async function remember(t,stay=false){
 await locked12(async()=>{
 memory12=await cookie12({op:'set',access_token:t.access_token,refresh_token:t.refresh_token,stay})
 localStorage.setItem('activity12',Date.now())
 localStorage.setItem(marker12,JSON.stringify({id:memory12.id,email:memory12.email}))
 })
}
async function access(){
 const m=getSession();if(!m)return
 if(Date.now()-Number(localStorage.getItem('activity12')||0)>900000){await clear12();return}
 if(memory12?.id===m.id&&memory12.expires>Date.now()+60000)return memory12.access_token
 return locked12(async()=>{
 if(getSession()?.id!==m.id)throw Error('Account changed. Reload.')
 memory12=await cookie12({op:'read',id:m.id})
 return memory12.access_token
 })
}
async function clear12(){
 try{sessionStorage.removeItem("focus18")}catch{}
 memory12=null;localStorage.removeItem(marker12);sessionStorage.removeItem('yca')
 await locked12(()=>cookie12({op:'clear'})).catch(()=>{})
}
async function signout(){
 try{const t=await access();if(t)await auth('logout?scope=local',null,t)}finally{await clear12();location.replace('/')}
}
async function logout6(){
 if(!confirm('End all sessions on all devices?'))return
 try{await auth('logout?scope=global',null,await access());await clear12();location.replace('/')}catch(e){alert(e.message)}
}
window.addEventListener('storage',e=>{if(e.key===marker12||!e.key){document.body.replaceChildren();location.replace('/')}})
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
if(getSession()){
 function active12(event){
 const delta=Date.now()-Number(localStorage.getItem('activity12')||0)
 if(delta>=900000){document.body.replaceChildren();clear12().finally(()=>location.replace('/#signin'));return}
 if(event&&delta>2000)localStorage.setItem('activity12',Date.now())
 }
 for(const ev of ['keydown','pointerdown','touchstart','scroll'])window.addEventListener(ev,active12,true)
 setInterval(active12,5000)
 async function verify12(){
 if(document.hidden||!getSession())return
 try{if(await rpc('role')==='blocked')await clear12()}catch{}
 if(!getSession())location.replace('/#signin')
 }
 document.addEventListener('visibilitychange',verify12)
 setInterval(verify12,60000)
}
async function request(path,body,token,method='POST'){
 if(!cfg.key)throw Error('Missing Vercel settings. See the setup guide.')
 const r=await fetch(cfg.url+path,{method,headers:{apikey:cfg.key,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined})
 const result=await r.json().catch(()=>null)
 if(!r.ok)throw Error(result?.msg||result?.message||result?.error_description||'Request failed. Please sign in again.')
 return result
}
const auth=(path,body,token,method)=>request('/auth/v1/'+path,body,token,method)
async function rpc(name,params={}){return request('/rest/v1/rpc/yca_'+name,params,await access())}
