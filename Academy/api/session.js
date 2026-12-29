// Same-origin token handoff. The refresh token stays in a host-only HTTP-only cookie.
const {randomUUID}=require('node:crypto')
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','private, no-store')
 const bad=(status=400)=>res.status(status).json({error:'Sign in again'})
 if(req.method!=='POST'||req.headers.origin!=='https://'+req.headers.host||!req.headers['content-type']?.startsWith('application/json')||req.headers['x-academy']!=='12')return bad(403)
 const c=Object.fromEntries((req.headers.cookie||'').split(/; */).filter(x=>x.startsWith('__Host-y')).map(x=>x.split('=')))
 const {op,id,stay}=req.body||{}
 const write=(a,r,s,ttl)=>res.setHeader('Set-Cookie',[['a',a],['r',r],['s',s]].map(([k,v])=>'__Host-y'+k+'='+v+'; Path=/; HttpOnly; Secure; SameSite=Lax'+(ttl===null?'':'; Max-Age='+ttl)))
 let a=c['__Host-ya'],r=c['__Host-yr'],s=c['__Host-ys']
 try{
 if(op==='clear'){write('','','',0);return res.json({})}
 if(op==='set'){
 a=req.body.access_token;r=req.body.refresh_token
 if(!/^[A-Za-z0-9_.-]{30,3750}$/.test(a||'')||!/^[A-Za-z0-9._~-]{5,2000}$/.test(r||''))return bad()
 s=randomUUID()+(stay?'R':'S')
 }else if(op!=='read'||!s||s!==id||!a||!r)return bad(401)
 let changed=op==='set'
 if(!changed&&Number(JSON.parse(Buffer.from(a.split('.')[1],'base64url')).exp)*1000<Date.now()+60000){
 const resp=await fetch(process.env.SUPABASE_URL.replace(/\/$/,'')+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:process.env.SUPABASE_PUBLISHABLE_KEY,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:r}),signal:AbortSignal.timeout(8000)})
 if(!resp.ok)return bad(resp.status>=500?503:401)
 const t=await resp.json();a=t.access_token;r=t.refresh_token;changed=true
 }
 const info=JSON.parse(Buffer.from(a.split('.')[1],'base64url'))
 if(!info.exp||!info.email||!r||a.length>3750)return bad()
 if(changed)write(a,r,s,s.endsWith('R')?604800:null)
 return res.json({access_token:a,id:s,email:info.email,expires:info.exp*1000})
 }catch{return bad(503)}
}
