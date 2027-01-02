const assert=require('node:assert/strict'),g=require('../studio/access18'),vm=require('node:vm'),fs=require('node:fs')
const kids=[{id:'a',group:'Blue',name:'Ada',active:true},{id:'b',group:'Red',name:'Ben',active:true}],d={}
const update=(scope,ids,rules,extra={})=>g.edit(d,{scope,ids,rules,rev:d.access18?.rev||0,...extra},kids,'Coach')
const hidden={mode:'hidden'},on={mode:'on'},locked={mode:'locked'},flags={pause:false,aiOff:false,playOff:false,registrationOff:false}
const p=update('global',[],{Homework:hidden,Lesson:{mode:'scheduled',start:100,end:200}},flags)
for(const n of [99,100,199,200])assert.equal(g.resolve(p,'a','Blue',n).Lesson,n>=100&&n<200?'on':'locked')
update('templates',['Basic'],{Homework:locked})
update('groups',['Blue'],p.templates.Basic)
assert.equal(g.resolve(p,'a','Blue').Homework,'locked')
update('students',['a','b'],{Homework:on})
for(const k of kids)assert.equal(g.resolve(p,k.id,k.group).Homework,'on')
update('students',['b'],{},{reset:true})
assert.equal(g.resolve(p,'b','Red').Homework,'hidden')
assert.throws(()=>update('groups',['__proto__'],{}))
assert.throws(()=>update('students',['unknown'],{}))
assert.throws(()=>update('global',[],{learn:{mode:'scheduled',start:10,end:1}},flags))
assert.throws(()=>g.edit(d,{rev:0},kids))
assert.equal(Object.values(g.resolve({...p,pause:true})).every(x=>x==='hidden'),true)
assert.equal(g.resolve({...p,playOff:true}).events,'hidden')
assert.equal(g.resolve({...p,aiOff:true}).ai,'hidden')
assert.equal(require('../studio/office').gate({access18:{registrationOff:true}}),'Closed')
Object.assign(process.env,{OPENAI_MODEL:'mock',OPENAI_API_KEY:'sk-mock-test-only-key-for-tests',VERCEL_ENV:'production',SUPABASE_URL:'https://mock.supabase.co',SUPABASE_PUBLISHABLE_KEY:'test',STUDIO_KEY:'f'.repeat(64)})
const handler=require('../api/studio'),{operate}=require('../studio/nine')
let access18={groups:{Blue:{learn:hidden,online:hidden,engine:hidden,ai:hidden,reports:hidden,payments:hidden,line:hidden}}}
global.fetch=async(url,o)=>{
 if(url.endsWith('/yca18_nine'))return Response.json({who:'me',admin:false,access18,children:[{...kids[0],uid:'me',summary:{used:8,left:2}}],settings:{},doc:{guardian:'me',lineId:'private',reports:[{guardian:'me',end:8}]}})
 assert(url.endsWith('/yca18_studio_bridge'))
 return Response.json({version:7,access18,me:'me',admin:false,rev:0,state:{config:{enabled:true,engine:true,study:true,online:true}},profiles:{me:{a:'Ada',b:'Ben'}},roster:{me:'Test'},rules13:{},groups18:{a:'Blue',b:'Red'}})
}
async function send(action,status,student='a'){
 let code,result
 await handler({method:'POST',headers:{authorization:'Bearer mock','content-type':'application/json'},body:{action,op:'list',student}},{setHeader(){},status(n){code=n;return this},json(o){result=o}})
 assert.equal(code,status,action+JSON.stringify(result).slice(0,140));return result
}
;(async()=>{
 await send('stats19',403)
 for(const k of ['learn16','foundations15','ask'])await send(k,403)
 await send('engine',409,'b')
 await send('learn16',403,'stranger')
 await send('learn16',200,'b')
 const get=await operate('Bearer mock',{sid:'a',action:'get'})
 assert(!get.summary&&!get.linked&&!get.price&&!get.reports.length)
 await assert.rejects(operate('Bearer mock',{sid:'a',action:'pair'}))
 access18={global:{Exercise:hidden,awards:hidden,Homework:hidden}}
 assert.equal((await send('learn16',200)).a18.awards,'hidden')
 const r=await send('class10',200);assert(!r.allowed.Exercise&&!r.allowed.Homework)
 access18.global.Lesson=locked;await send('class10',403)
 access18.pause=true;await send('learn16',403)
 const nodes={},getEl=k=>nodes[k]??={insertAdjacentHTML(_,s){this.innerHTML+=s}}
 const ctx=vm.createContext({document:{getElementById:getEl},window:{scrollTo(){}},access:async()=>'admin',fetch:async()=>Response.json({p,keys:g.keys,kids:kids.map(k=>({...k,effective:g.resolve(p,k.id,k.group)}))})})
 vm.runInContext(fs.readFileSync('public/access18.js','utf8'),ctx)
 await new Promise(setImmediate)
 assert(nodes.editor.innerHTML.includes('Master switches'));assert(nodes.rules.innerHTML.includes('Stockfish'))
 for(const tab of ['students','groups','templates','preview','history'])nodes.tabs.onclick({target:{dataset:{tab}}})
 assert(nodes.editor.innerHTML.includes('Coach'))
 console.log('18 · access rules, time boundaries, overrides, family fields, direct requests and panel views passed')
})().catch(e=>{console.error(e);process.exit(1)})
