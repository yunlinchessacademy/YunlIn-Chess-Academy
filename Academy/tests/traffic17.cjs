const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),studio=require('../api/studio'),contact=require('../api/contact'),L=require('../public/progress16'),P=require('../public/path16')
Object.assign(process.env,{STUDIO_KEY:'a'.repeat(64),SUPABASE_URL:'https://testing.supabase.co',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_mock',VERCEL_ENV:'production'})
let state={config:{enabled:true}},rev=0,reads=0,writes=0,flags=0
const delay=()=>new Promise(r=>setTimeout(r,2))
global.fetch=async(url,o)=>{
 const b=JSON.parse(o.body)
 if(url.endsWith('yca18_office14')){flags++;await delay();return Response.json({data:{apps:{}},sensitive:'hidden'})}
 assert(url.endsWith('yca18_studio_bridge'))
 const me=o.headers.Authorization.slice(7)
 await delay()
 if(b.replacement){
  writes++
  if(b.expected!==rev)return Response.json({saved:false})
  rev++;state=b.replacement;return Response.json({saved:true})
 }
 reads++
 return Response.json({version:7,access18:{},rev,state,me,roster:{[me]:me},rules13:me==='blocked'?{kid:{Exercise:'Block'}}:{},profiles:{[me]:me==='siblings'?{a:'A',b:'B'}:{kid:me},other:{x:'private-name'}}})
}
async function call(fn,req){
 const headers={}
 let status=200
 const data=await fn(req,{setHeader(k,v){headers[k]=v},json(o){return o},status(n){status=n;return this}})
 assert.equal(status,200,JSON.stringify(data).slice(0,100))
 assert.match(headers['Cache-Control'],/no-store/)
 assert(!JSON.stringify(data).includes('private-name'))
 return data
}
const api=(who,body={op:'list',auto17:true})=>call(studio,{method:'POST',headers:{authorization:'Bearer '+who,'content-type':'application/json'},body:{action:'learn16',...body}})
async function test(){
 let out=await Promise.all(Array.from({length:500},()=>call(contact,{method:'GET',headers:{}})))
 assert.equal(flags,1);assert(!JSON.stringify(out).includes('sensitive'))
 assert.equal((await api('blocked')).allowed,false)
 assert.equal((await api('siblings')).p,undefined)
 reads=0
 await Promise.all(Array.from({length:200},async(_,i)=>{
  const h=await api('f'+i);assert(h.allowed);assert.deepEqual(h.profiles,{kid:'f'+i});assert.deepEqual(h.p.done,{})
 }))
 assert.equal(reads,200)
 const id='king/01/01',body={op:'finish',student:'kid',id,rev:L.initial().rev,moves:P.solve(L.base(id))}
 await Promise.all(Array.from({length:24},(_,i)=>api('f'+i,body)))
 assert.equal(rev,24)
 for(let i=0;i<24;i++)assert((await api('f'+i)).p.done[id])
 assert.deepEqual((await api('f24')).p.done,{})
 await api('f0',body);assert.equal(rev,24)
 console.log('17 mocked · 500 concurrent public reads / 1 config fetch, 200 isolated Learn opens / 200 bridge reads, 24 concurrent saves persisted, '+writes+' write attempts, duplicate suppressed')
 const nodes={},get=id=>nodes[id]??={addEventListener(){}}
 const ctx=vm.createContext({window:{scrollTo(){}},location:{hash:''},document:{getElementById:get,addEventListener(){}},localStorage:{ycalang:'en'},signout(){},access:async()=>'',sessionStorage:{setItem(){} }})
 ctx.location.replace=to=>ctx.redirect=to
 vm.runInContext(fs.readFileSync('public/desk.js','utf8'),ctx);await new Promise(setImmediate)
 assert.equal(ctx.redirect,'/#signin')
 for(const active of [true,false])for(const studio of [true,false])for(const zh of [true,false]){
  ctx.input={app:{state:'approved'},children:[{name:'Test',active,studio}],schedule17:'<img>Fri',email:'x'}
  vm.runInContext('state=input;zh='+zh+';member()',ctx)
  const html=get('page').innerHTML
  assert(!html.includes('<img>'));assert(html.includes(zh?'我的學院':'My Academy'))
  for(const path of ['/learn','/learn#awards','/chess.html','/classroom.html#homework','&#60;img&#62;Fri'])assert.equal(html.includes(path),active&&studio,path)
 }
 console.log('17 · sign-in redirect, English and Traditional Chinese dashboard, schedule escaping, inactive and restricted views passed')
}
test().catch(e=>{console.error(e);process.exitCode=1})
