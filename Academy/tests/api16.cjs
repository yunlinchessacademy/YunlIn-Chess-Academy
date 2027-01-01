const assert=require('node:assert/strict'),handler=require('../api/studio'),P=require('../public/path16')
process.env.STUDIO_KEY='d'.repeat(64);process.env.SUPABASE_URL='https://localtest.supabase.co';process.env.SUPABASE_PUBLISHABLE_KEY='sb_publishable_test';process.env.VERCEL_ENV='production'
let rev=0,state={legacy:'retained',config:{enabled:true}},conflict=true
global.fetch=async(url,options)=>{
 assert(url.endsWith('/rest/v1/rpc/yca18_studio_bridge'))
 const q=JSON.parse(options.body),me=options.headers.Authorization.slice(7)
 if(q.replacement){
  if(conflict){conflict=false;rev++;return {ok:true,json:async()=>({saved:false})}}
  assert.equal(q.expected,rev);rev++;state=q.replacement;return {ok:true,json:async()=>({saved:true})}
 }
 return {ok:true,json:async()=>({version:7,access18:{},me,admin:me==='coach',state:structuredClone(state),rev,profiles:{family:{ada:'Ada',ben:'Ben'}},roster:{family:'Test'},rules13:{}})}
}
async function send(token,op,body={},status=200){
 let code,result
 await handler({method:'POST',headers:{authorization:token?'Bearer '+token:undefined,'content-type':'application/json'},body:{action:'learn16',op,student:'ada',...body}},{setHeader(){},status(n){code=n;return this},json(o){result=o}})
 assert.equal(code,status,JSON.stringify(result).slice(0,100));return result
}
;(async()=>{
 await send(null,'list',{},401);await send('family','control',{what:'pass'},409)
 await send('family','start',{id:'king/02/01'},409)
 for(const c of ['rook','king','protection','checkmate']){
  const id=c+'/01/01',r=await send('family','start',{id})
  await send('family','finish',{id,rev:r.rev,moves:P.solve(r.m)})
 }
 assert.equal((await send('coach','list')).people[0].p.last,'checkmate/01/01')
 assert.equal(state.legacy,'retained')
 const h=await send('family','list',{student:'ben'})
 assert.equal(Object.keys(h.p.done).length,0)
 console.log('16 API · mocked Supabase bridge, conflict retry, denied actions, retained V14 data, family isolation and saved progression passed')
})().catch(e=>{console.error(e);process.exitCode=1})
