const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const o=require('../studio/office'),endpoint=require('../api/contact'),desk=require('../studio/desk')
const env=process.env
Object.assign(env,{SUPABASE_URL:'https://mock.supabase.co',STUDIO_KEY:'a'.repeat(64),SUPABASE_PUBLISHABLE_KEY:'test',VERCEL_ENV:'production',DESK_SEND:'YES',ACADEMY_FROM:'team@example.org',RESEND_API_KEY:'stub',ADMIN_LINE_ID:'admin',LINE_CHANNEL_ACCESS_TOKEN:'stub'})
const c={...o.config({}),mode:'Closed',dest:'u',line:true}
const x={admin:true,who:'u',rev:1,email:'boss@example.org',staff:[{kind:'admin',uid:'u',active:true,email:'boss@example.org'}],data:{office14:c,apps:{},queue:[],log:[]}}
let saved=true,calls=[],success=true
global.fetch=async (url,q)=>{
 const b=JSON.parse(q.body);calls.push([url,b])
 if(url.endsWith('/yca_desk12'))return {ok:true,json:()=>b.replacement?{saved:true}:x}
 if(url.endsWith('/yca18_nine'))return {ok:true,json:()=>({children:[{active:true,group:'A'}]})}
 if(b.op==='config')return {ok:true,json:()=>x}
 if(url.endsWith('/yca18_office14'))return {ok:true,json:()=>b.op==='list'?[]:{saved}}
 assert.match(url,/^https:\/\/api\.(resend\.com|line\.me)\//)
 return {ok:success,status:403}
}
const b={kind:'school',privacy:true,school:'Example',city:'Douliu',role:'Teacher',grade:'5',dates:'March',level:'',equipment:'',chess:'',accessibility:'',count:20,programme:'p3',message:'<img src=x onerror=alert(1)>',phone:'0900000000',name:'Test',language:'en',email:'sender@example.org'}
async function request(body,origin='https://test.org'){
 const res={setHeader(){},status(n){this.code=n;return this},json(v){return v}}
 return endpoint({method:body?'POST':'GET',body,headers:{host:'test.org',origin,'content-type':'application/json'}},res)
}
;(async()=>{
 assert.equal(o.gate(x.data),'Closed')
 await assert.rejects(o.registration(x.data,b.email,1))
 assert.equal(o.gate({office14:{mode:'Scheduled',start:'2026-01-01',end:'2026-03-01'}},null,'2026-01-01'),'Scheduled')
 assert.equal(o.gate({office14:{mode:'Scheduled',start:'2026-01-01',end:'2026-03-01'}},null,'2026-04-01'),'Closed')
 assert.equal(o.gate({office14:{mode:'Invite',invites:b.email}},'other@test.org'),'Closed')
 assert.equal(o.gate({office14:{mode:'Invite',invites:b.email}},b.email),'Invite')
 assert.equal(await o.effective({office14:{cap:1}}),'Waiting')
 assert.equal(await o.effective({office14:{cap:1,mode:'Closed'}}),'Closed')
 assert.equal(await o.effective({office14:{cap:1,group:'B'}}),'Open')
 assert.equal(o.settings(x,c).programmes.length,6)
 assert.throws(()=>o.settings(x,{...c,dest:'unknown'}))
 for(const d of [{privacy:false},{website:'spam'},{email:'bad'},{count:-1},{programme:'xyz'},{kind:'arbitrary'}])assert.throws(()=>o.parse(c,{...b,...d}))
 assert.throws(()=>o.parse({...c,school:false},b))
 assert.equal(o.parse(c,{...b,kind:'contact',topic:'Question'}).topic,'Question')
 assert.equal((await request()).dest,undefined)
 assert.ok((await request(b,'https://elsewhere.test')).error)
 calls=[];assert.ok((await request(b)).ok)
 assert.equal(calls[1][1].op,'submit');assert.equal(calls[1][1].payload.ip.length,64)
 assert.deepEqual(calls[2][1].to,['boss@example.org']);assert.equal(calls[2][1].reply_to,b.email)
 assert.ok(!JSON.stringify(calls[3]).includes(b.email))
 assert.equal(calls[4][1].payload.delivery.email,'Accepted')
 success=false;calls=[];assert.ok((await request(b)).ok);assert.equal(calls.at(-1)[1].payload.delivery.email,'Failed 403')
 saved=false;calls=[];assert.ok((await request(b)).error);assert.equal(calls.length,2)
 saved=true;env.DESK_SEND='NO';calls=[];assert.ok((await request(b)).ok);assert.equal(calls.length,3)
 await assert.rejects(o.admin('token',{...x,admin:false},{op:'office14'}))
 await assert.rejects(o.admin('token',x,{op:'settings14',rev:0,value:c}))
 await desk.handle('Bearer test',{op:'toggle14',key:'open',rev:1,value:true})
 assert.equal(x.data.form.open,true)
 const src=fs.readFileSync('public/coach.html','utf8').split('<script>')[1].split('document.addEventListener')[0]
 new Function('document','window','assert','x','b',src+`
 assert.match(sidebar14(),/Registration & forms/);assert.match(controls14({c:x.data.office14,admins:[],mode:'Open'}),/Save settings/)
 assert.ok(!row14({data:b,status:'New',created:today,id:'a',delivery:{},plan:{}},0).includes('<img'))
 `)({querySelector:()=>({})},{},assert,x,b)
 for(const lang of ['zh','en']){
 const dom={},ctx={localStorage:{ycalang:lang},document:{documentElement:{},querySelector:k=>dom[k]??={elements:{count:{}}}},window:{},location:{hash:'#school'},fetch:async()=>({ok:true,json:()=>c})}
 vm.runInNewContext(fs.readFileSync('public/contact.js','utf8'),ctx)
 await new Promise(resolve=>setImmediate(resolve));assert.match(dom['#content'].innerHTML,/name=programme/);assert.match(dom['#content'].innerHTML,lang==='zh'?/英語/:/Discovery day/)
 }
 console.log('14 · mock enquiry delivery, registration gates, roles, invalid input, admin and bilingual views passed')
})().catch(e=>{console.error(e);process.exitCode=1})
