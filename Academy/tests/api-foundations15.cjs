'use strict'
const assert=require('node:assert/strict'),F=require('../public/foundations-rules'),handler=require('../api/studio')
process.env.STUDIO_KEY='a'.repeat(64);process.env.SUPABASE_URL='https://test.supabase.co';process.env.SUPABASE_PUBLISHABLE_KEY='sb_publishable_test'
let stored={},rev=0,conflict=true
global.fetch=async(url,opt)=>{
 assert(url.endsWith('/rest/v1/rpc/yca18_studio_bridge'))
 const q=JSON.parse(opt.body),token=opt.headers.Authorization,me=token.slice(7)
 assert.equal(q.secret_key,process.env.STUDIO_KEY)
 if(me==='blocked')return {ok:false,status:401,json:async()=>({message:'Member sign-in required'})}
 if(q.replacement){
  if(conflict){conflict=false;rev++;return {ok:true,json:async()=>({saved:false})}}
  if(q.expected!==rev)return {ok:true,json:async()=>({saved:false})}
  stored=structuredClone(q.replacement);rev++;return {ok:true,json:async()=>({saved:true})}
 }
 return {ok:true,json:async()=>({version:7,access18:{},me,admin:me==='coach',state:structuredClone(stored),rev,profiles:{parent:{ada:'Ada',ben:'Ben'}},roster:{parent:'Family'},rules13:{}})}
}
async function call(token,op,args={}){
 let status=200,body
 await handler({method:'POST',headers:{authorization:token?'Bearer '+token:undefined,'content-type':'application/json'},body:{action:'foundations15',student:'ada',op,...args}},{setHeader(){},status(n){status=n;return this},json(x){body=x;return this}})
 return {status,body}
}
;(async()=>{
 assert.equal((await call(null,'list')).status,401)
 assert.equal((await call('blocked','list')).status,403)
 assert.equal((await call('parent','admin')).status,409)
 assert.equal((await call('parent','start',{id:'r-1'})).status,409)
 const s=(await call('parent','start',{id:'k-1'})).body
 const trails=s.missions.map(m=>F.solve(m))
 assert.equal((await call('parent','complete',{id:'k-1',revision:s.revision,trails})).status,200)
 assert.equal(rev,2);assert(stored.foundations15.records['parent/ada'].done['k-1'])
 assert.equal((await call('parent','complete',{id:'k-1',revision:s.revision,trails})).status,200)
 assert.equal(rev,2)
 assert.equal((await call('parent','list',{student:'ben'})).body.available.length,1)
 assert.equal((await call('coach','admin')).status,200)
 console.log('API bridge simulation: login, denied roles, locked levels, revision conflict retry, idempotent completion and siblings passed')
})().catch(e=>{console.error(e);process.exit(1)})
