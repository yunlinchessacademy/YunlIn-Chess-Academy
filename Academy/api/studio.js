const {run}=require('../studio/core.js')
const fs=require('node:fs'),path=require('node:path')
let engine
module.exports=async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('X-Content-Type-Options','nosniff')
 const {STUDIO_KEY:secret_key,SUPABASE_URL:base,SUPABASE_PUBLISHABLE_KEY:apikey}=process.env
 const error=(status,error)=>res.status(status).json({error})
 if(req.method!=='POST'||!req.headers['content-type']?.startsWith('application/json'))return error(405,'POST JSON only')
 const Authorization=req.headers.authorization
 if(!Authorization?.startsWith('Bearer '))return error(401,'Sign in first')
 if(!base||!apikey||!/^[a-f0-9]{64}$/.test(secret_key||''))return error(503,'Ask the owner to finish Chess Studio setup.')
 const q=req.body
 if(!q||typeof q.action!=='string'||JSON.stringify(q).length>16000)return error(400,'Request too large')
 async function rpc(body){
  const r=await fetch(base.replace(/\/$/,'')+'/rest/v1/rpc/yca_studio_bridge',{method:'POST',headers:{apikey,Authorization,'Content-Type':'application/json'},body:JSON.stringify({secret_key,...body}),signal:AbortSignal.timeout(8000)})
  if(!r.ok){let msg=(await r.json().catch(()=>({}))).message
   if(['Active membership required','Member sign-in required'].includes(msg)||r.status===401)throw Error('access')
   throw Error('setup')}
  return r.json()
 }
 try{
  for(let n=0;n<4;n++){
   const ctx=await rpc({})
   if(ctx.version!==7)return error(503,'Run Studio 7 database setup first.')
   let result
   try{result=run(ctx,q)}catch(e){return error(409,e.name==='Error'?e.message:'Invalid request')}
   if(result.engine){
    engine??=fs.readFileSync(path.join(process.cwd(),'studio','engine.gz'))
    res.setHeader('Content-Type','application/octet-stream')
    res.setHeader('Content-Encoding','gzip')
    return res.status(200).end(engine)
   }
   if(!result.save||(await rpc({replacement:ctx.state,expected:ctx.rev})).saved)return res.status(200).json(result.out)
  }
  return error(409,'Please refresh and retry')
 }catch(e){return e.message==='access'?error(403,'Please sign in with an active academy membership.'):error(503,'Check Studio database setup and connection.')}
}
