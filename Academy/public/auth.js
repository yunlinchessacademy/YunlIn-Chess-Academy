const cfg=window.YCA||{},authURL=cfg.url+'/auth/v1/',getSession=()=>{
 try{
  const a=JSON.parse(sessionStorage.getItem('yca')||'null')
  return a?.access_token&&a.refresh_token&&Number.isFinite(a.expires)?a:null
 }catch{return null}
}
let refreshing
async function request(path,body,token,method='POST'){
 if(!cfg.key)throw Error('Missing Vercel settings. See the setup guide.')
 const r=await fetch(cfg.url+path,{method,headers:{apikey:cfg.key,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined})
 const result=await r.json().catch(()=>null)
 if(!r.ok)throw Error(result?.msg||result?.message||result?.error_description||'Request failed. Please sign in again.')
 return result
}
const auth=(path,body,token,method)=>request('/auth/v1/'+path,body,token,method)
function remember(t){if(!t.access_token||!t.refresh_token)throw Error('Sign in again');sessionStorage.setItem('yca',JSON.stringify({access_token:t.access_token,refresh_token:t.refresh_token,expires:Date.now()+t.expires_in*1000,email:t.user.email}))}
async function access(){
 let t=getSession();if(!t)return
 if(t.expires<Date.now()+60000){
 if(!refreshing)refreshing=auth('token?grant_type=refresh_token',{refresh_token:t.refresh_token}).then(remember).catch(e=>{sessionStorage.removeItem('yca');throw e}).finally(()=>refreshing=null)
 await refreshing
 }
 return getSession()?.access_token
}
async function rpc(name,params={}){return request('/rest/v1/rpc/yca_'+name,params,await access())}
async function signout(){try{let t=await access();if(t)await auth('logout?scope=local',null,t)}catch{}finally{sessionStorage.removeItem('yca');location.replace('/')}}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
async function logout6(){
 if(!confirm('End all sessions for your account? Existing access tokens may last until expiry.'))return
 try{await auth('logout?scope=global',null,await access());sessionStorage.removeItem('yca');location.replace('/')}catch(e){alert(e.message)}
}
if(typeof document!=='undefined'&&document.addEventListener&&typeof location!=='undefined'&&getSession()){
 let last=Date.now(),limit=900000
 function active6(){
 if(Date.now()-last>=limit){sessionStorage.removeItem('yca');document.body.replaceChildren();location.replace('/');return}
 last=Date.now()
 }
 for(let event of ['pointerdown','keydown','touchstart','focus'])window.addEventListener(event,active6,true)
 setInterval(()=>{if(Date.now()-last>=limit)active6()},5000)
 async function checkSession9(){
  if(document.hidden||!getSession())return
  try{if(await rpc('role')==='blocked'){sessionStorage.removeItem('yca');document.body.replaceChildren();location.replace('/')}}catch{}
 }
 document.addEventListener('visibilitychange',checkSession9)
 setInterval(checkSession9,60000)
}
