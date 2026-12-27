const assert=require('node:assert/strict'),handler=require('../Academy/api/studio')
process.chdir(__dirname+'/../Academy')
Object.assign(process.env,{STUDIO_KEY:'a'.repeat(64),SUPABASE_URL:'https://test.supabase.co',SUPABASE_PUBLISHABLE_KEY:'test'})
let rev=0,state={},tries=0
global.fetch=async (url,{headers,body})=>{
 assert.equal(headers.Authorization,'Bearer user')
 let req=JSON.parse(body);assert.equal(req.secret_key,process.env.STUDIO_KEY)
 if(req.replacement){
 if(!tries++)return Response.json({saved:false})
 assert.equal(req.expected,rev++);state=req.replacement
 return Response.json({saved:true})
 }
 return Response.json({version:7,state,rev,me:'a',admin:true,roster:{a:'A'}})
}
async function post(body,auth='Bearer user'){
 let out={}
 await handler({body,headers:{authorization:auth,'content-type':'application/json'},method:'POST'},{setHeader(k,v){out[k]=v},status(n){out.n=n;return this},json(x){out.body=x},end(x){out.file=x}})
 return out
}
;(async()=>{
 assert.equal((await post({action:'sync'},'')).n,401)
 assert.equal((await post({action:'sync'})).body.perm.online,false)
 let e=await post({action:'engine'})
 assert.equal(e['Content-Encoding'],'gzip')
 assert(require('zlib').gunzipSync(e.file).length>4000000)
 const config={...require('../Academy/studio/core').defaults,engine:false}
 assert.equal((await post({action:'config',serial:0,config})).n,200)
 assert.equal(tries,2)
 assert.equal((await post({action:'engine'})).n,409)
 console.log('HTTP handler with simulated database passed, including concurrent edit retry')
})().catch(e=>{console.error(e);process.exit(1)})
