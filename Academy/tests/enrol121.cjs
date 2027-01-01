const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const {current,application,publish}=require('../studio/enrol'),{handle,clean,drain}=require('../studio/desk')
const register=require('../api/register')
const rules=current({}).rules
const complete={guardian:'Family One',phone:'0900 000 000',relationship:'Parent',language:'zh',display:'en',version:1,accepted:Object.fromEntries(rules.map(r=>[r.id,true])),children:[{name:'Student 1',grade:'5',level:'Beginner'}]}
assert.equal(rules.length,7)
for(const r of rules)for(const value of [false,'true',undefined])assert.throws(()=>application({}, {...complete,accepted:{...complete.accepted,[r.id]:value}},clean))
const config={}
assert.throws(()=>publish(config,{form:{...current(config),rules:rules.slice(1)}}))
const v2=structuredClone(current({}));v2.rules[1].english='Changed privacy policy';v2.questions=[{en:'Goal',zh:'目標',required:true}]
publish(config,{form:v2});assert.throws(()=>application(config,complete,clean));assert.throws(()=>application(config,{...complete,version:2},clean))
assert.equal(application(config,{...complete,version:2,answers:['Checkmate']},clean).profile.answers[0],'Checkmate')
assert.notEqual(config.versions[1].rules[1].english,config.form.rules[1].english)
let session='session1',rev=0,data={apps:{},queue:[],log:[],templates:{}},intakeRows=[],staged,mails=[]
let staff=['admin1','admin2','designer','disabled'].map(uid=>({uid,active:uid!=='disabled',kind:uid==='designer'?'designer':'admin',email:uid+'@example.org'}))
const addr='test@example.org',a='Bearer admin1',p='Bearer family'
Object.assign(process.env,{SUPABASE_URL:'https://test.supabase.co',STUDIO_KEY:'f'.repeat(64),SUPABASE_PUBLISHABLE_KEY:'test',VERCEL_ENV:'production',RESEND_API_KEY:'mock',ACADEMY_URL:'https://example.org',ACADEMY_FROM:'academy@example.org',DESK_SEND:'YES'})
global.fetch=async(url,o)=>{
 const b=JSON.parse(o.body),token=o.headers.Authorization
 if(url.endsWith('/yca_desk12')){
 if(b.replacement){assert.equal(b.expected,rev++);data=b.replacement;return Response.json({saved:true})}
 return Response.json({data,rev,session,intake:121,intakeRows,staff,who:token?.slice(7),admin:token===a,email:addr,accounts:[{id:'family',email:addr}],verified:[{id:'family',email:addr,confirmed:false},{id:'old',email:'legacy@example.org',confirmed:true}]})
 }
 if(url.endsWith('/yca_stage121')){assert(!JSON.stringify(b).includes('password'));staged=b;return Response.json('ticket')}
 if(url.endsWith('/yca18_nine'))return Response.json({admin:token===a,children:[]})
 if(url==='https://api.resend.com/emails'){
 assert.equal(b.to.length,1);assert(!b.html.includes('Student 1'));mails.push(b.to[0]);return Response.json({id:'mock'})
 }
 throw Error(url)
}
async function request(body,origin='https://test.org'){
 let status=200,result
 await register({method:body?'POST':'GET',body,headers:{host:'test.org',origin,'content-type':'application/json'}},{setHeader(){},status(n){status=n;return this},json(q){result=q}})
 return {status,result}
}
async function main(){
 assert.deepEqual(Object.keys((await request()).result),['form'])
 const submission={email:addr,profile:complete}
 assert.equal((await request(submission,'https://invalid.org')).status,400)
 assert.equal((await request({...submission,website:'spam'})).status,409)
 assert.equal((await request({...submission,profile:{...complete,accepted:{}}})).status,409)
 assert.equal((await request(submission)).result.ticket,'ticket')
 assert.equal(staged.addr,addr)
 intakeRows=[{id:'family',email:addr,verified:null,form:staged.payload}]
 const pending=await handle(a,{op:'home'});assert.equal(pending.waiting.length,2);assert(pending.waiting[0].submitted);assert(!mails.length)
 intakeRows[0].verified='2026-12-20'
 const h=await handle(p,{op:'home'})
 assert.equal(h.app.state,'pending');assert.equal(h.children.length,0)
 assert.deepEqual(mails.sort(),['admin1@example.org','admin2@example.org',addr])
 await handle(a,{op:'home'});await drain(1000);assert.equal(mails.length,3)
 await assert.rejects(handle(p,{op:'publish',form:v2}))
 await handle(a,{op:'publish',form:v2})
 await assert.rejects(handle(a,{op:'publish',form:v2}))
 assert.equal((await handle(p,{op:'home'})).signed.form.rules[1].english,rules[1].english)
 await handle(a,{op:'note',id:'family',rev,text:'private staff information'})
 assert(!JSON.stringify(await handle(p,{op:'home'})).includes('private staff information'))
 await assert.rejects(handle(a,{op:'decide',id:'family',state:'approved',requireLink:true,revision:1}))
 await handle(a,{op:'decide',id:'family',state:'more',note:'Please confirm',revision:1})
 await assert.rejects(handle(p,{op:'apply',profile:complete}))
 staff[1].active=false
 await handle(p,{op:'apply',profile:{...complete,version:2,answers:['Endgame']}})
 assert.equal(mails.filter(y=>y==='admin2@example.org').length,1)
 assert.equal(data.receipts.family[0].version,1)
 await handle(a,{op:'decide',id:'family',state:'approved',revision:3})
 assert.equal((await handle(p,{op:'home'})).children.length,0)
 await assert.rejects(handle(p,{op:'aiPermit',id:'family',allow:true,revision:4}))
 await handle(a,{op:'options',securityMail:true,decisions:true})
 const initial=mails.length
 await handle(p,{op:'login',browser:'a'.repeat(36)})
 session='session2'
 await handle(p,{op:'login',browser:'b'.repeat(36)})
 await handle(p,{op:'login',browser:'b'.repeat(36)})
 assert.equal(mails.length,initial+1)
 const nodes={},get=id=>nodes[id]??={dataset:{},value:''}
 const ctx=vm.createContext({window:{scrollTo(){}},signout(){},getSession(){return null},location:{hash:'#register'},localStorage:{ycalang:'en'},document:{addEventListener(){},getElementById:get},fetch:async()=>Response.json({form:current(config)})})
 vm.runInContext(fs.readFileSync('public/desk.js','utf8'),ctx)
 await new Promise(setImmediate)
 for(const lang of [false,true]){
 vm.runInContext('zh='+lang+';enrol({})',ctx)
 const html=get('page').innerHTML
 assert.equal((html.match(/type="checkbox" required/g)||[]).length,7);assert(!html.includes(' checked'));assert(html.includes(lang?'目標':'Changed privacy policy'))
 }
 let payload,signup
 ctx.fetch=async(url,options)=>{payload=JSON.parse(options.body);return Response.json({ticket:'private-reference'})}
 ctx.auth=async(url,submitted)=>{signup=submitted;return {}}
 ctx.document.querySelectorAll=()=>[{}]
 for(const [id,value] of Object.entries({email:addr,password:'fictional123456',repeat:'fictional123456',guardian:'Parent',phone:'0900000000',relationship:'Mother',language:'en',name0:'Student',level0:'New',grade0:'4',existing0:'yes',extra0:'Play'}))get(id).value=value
 for(const rule of rules)get('agree-'+rule.id).checked=true
 get('apply').onsubmit({preventDefault(){}})
 await new Promise(setImmediate)
 assert.equal(payload.profile.children.length,1);assert.equal(payload.profile.version,2)
 assert(!JSON.stringify(payload).includes('fictional123456'))
 assert.deepEqual(JSON.parse(JSON.stringify(signup.data)),{academy_ticket:'private-reference'})
 assert(get('page').innerHTML.includes('請查看電子郵件'))
 console.log('12.1 · seven required rules, 21 invalid variants, bilingual form, versions, corrections, private notes, verification, old accounts, staff fan-out, opt-outs and approval passed with mock providers')
}
main().catch(err=>{console.error(err);process.exitCode=1})
