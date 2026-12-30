const assert=require('node:assert/strict'),fs=require('node:fs')
const source=fs.readFileSync('public/coach.html','utf8').split('<script>')[1].split('document.addEventListener')[0]
let dom={}
new Function('assert','document','window','alert','confirm',source+`
let handler,html
modal=(title,body,task)=>{handler=task;html=body}
save=next=>{data=project5(next)}
data=playground()
let z=S('s0')
for(const [mode,until,grant,expected] of [['Automatic',today,'','Active'],['Automatic','2000-01-01','','Limited'],['Paused','','','Paused'],['Grant','','2001-01-01','Limited'],['Grant','',today,'Active'],['Lifetime','2000-01-01','','Active'],['Calendar','','','Limited'],['Calendar',today,'','Active'],['Complimentary','','','Active']]){
assert.equal(balance({...z,mode,until,grant}).access,expected)
}
assert.equal(balance({...z,start13:'2999-01-01'}).access,'Limited')
membership13('s0');assert(html.includes('Stockfish'))
handler({mode:'Calendar',start13:'2025-12-30',days:'4',reason:'Calendar test',online:'Block'},structuredClone(data))
assert.equal(S('s0').until,'2026-01-02');assert.equal(S('s0').rules13.online,'Block')
data=fresh();data.students=[{name:'Fictional',id:'one'}]
data.payments=[{sid:'one',fee:1200,total:1200,count:8}]
for(let i=0;i<8;i++){data.lessons.push({id:'l'+i});data.records['onel'+i]={charge:true}}
assert.equal(balance(S('one')).access,'Limited')
data.payments.push({sid:'one',fee:600,total:1200,count:8})
assert.equal(balance(S('one')).access,'Limited')
data.payments.push({sid:'one',fee:600,total:0,count:0})
assert.equal(balance(S('one')).access,'Active')
refund13(0);handler({amount:'200',discount:'200',remove:'1',why:'test refund'},structuredClone(data))
assert.equal(balance(S('one')).paid,2200);assert.equal(balance(S('one')).left,7);assert.equal(balance(S('one')).due,0)
data.defaults13={engine:'Block'};project5(data);assert.equal(S('one').rules13.engine,'Block')
S('one').choices13={engine:'Allow'};project5(data);assert.equal(S('one').rules13.engine,'Allow')
`)(assert,{querySelector:q=>dom[q]??={}},{YCA_DEMO:true},assert.fail,()=>true)
const {run}=require('../studio/core'),nine=require('../studio/nine')
let ctx={me:'a',admin:false,roster:{a:'A'},profiles:{a:{s:'S'}},state:{},rules13:{s:{studio:'Block'}}}
assert.throws(()=>run(ctx,{action:'sync'}),/paused/)
ctx.rules13.s={engine:'Block',online:'Block',Exercise:'Block',coach:'Block'}
assert.throws(()=>run(ctx,{action:'engine'}),/paused/)
assert.throws(()=>run(ctx,{action:'create'}),/paused/)
assert.throws(()=>run(ctx,{action:'ask',tool:'coach'}),/permission/)
assert.equal(run(ctx,{action:'class10',op:'list'}).out.allowed.Exercise,false)
let c={active:false,uid:'a',summary:{used:8,left:0},meta:{}}
assert.deepEqual(nine.state({settings:{}},c,{files:[{guardian:'a'}]}).files,[])
const now=new Date().toISOString()
assert.equal(nine.due({...c,since:now,summary:{used:6,left:2,due:0}},{guardian:'a'},{steps:[-2]},now),-2)
const expired={...c,mode:'Automatic',until13:'2026-12-29',email:'demo@example.org',summary:{left:3}}
const prefs={guardian:'a',channel:'email'},cfg={enabled:true,email:true,steps:[-3]}
const evening='2026-12-30T11:00:00Z'
let [j]=nine.jobs(expired,prefs,cfg,evening)
assert.equal(j.i,8)
assert.equal(nine.jobs(expired,{...prefs,sent:[j]},cfg,evening).length,0)
assert.equal(nine.jobs({...expired,until13:'2027-01-30'},prefs,cfg,evening).length,0)
assert.equal(nine.jobs({...expired,mode:'Paused'},prefs,cfg,evening).length,0)
assert.equal(nine.jobs(expired,prefs,cfg,'2026-12-29T15:59:59Z').length,0)
assert.match(nine.message(nine.defaults,{lang:'en'},8),/expired/)
async function test(){
 const {handle}=require('../studio/desk')
 Object.assign(process.env,{MANUAL_CONFIRM:'YES',SUPABASE_URL:'https://fake.supabase.co',ACADEMY_AUTH_SECRET:'sb_secret_fake'})
 let admin=false,aal13='aal1',puts=0,rev=0,data={apps:{},log:[]}
 const u={id:'child',email:'test@example.org',confirmed:false}
 global.fetch=async(url,o)=>{
 if(url.includes('/admin/users/')){
 if(o.method==='PUT'){assert.deepEqual(JSON.parse(o.body),{email_confirm:true});puts++}
 return Response.json({...u,email_confirmed_at:puts?now:null})
 }
 const b=JSON.parse(o.body)
 if(b.replacement){data=b.replacement;rev++;return Response.json({saved:true})}
 return Response.json({admin,aal13,rev,data,staff:[],verified:[u],who:'actor'})
 }
 const q={...u,op:'verify13',confirm:true,reason:'Checked independently',rev}
 await assert.rejects(handle('Bearer mock',q),/Administrator/)
 admin=true
 await assert.rejects(handle('Bearer mock',q),/authenticator/)
 aal13='aal2'
 await assert.rejects(handle('Bearer mock',{...q,email:'wrong'}))
 assert.equal(puts,0)
 await handle('Bearer mock',q)
 assert.equal(puts,1);assert.equal(data.log.length,2);assert.deepEqual(data.apps,{})
 console.log('13 · access, dates, renewals, permissions and manual confirmation passed')
}
test().catch(e=>{console.error(e);process.exitCode=1})
