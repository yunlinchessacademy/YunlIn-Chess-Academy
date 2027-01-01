const assert=require('node:assert/strict'),{handle,drain}=require('../studio/desk'),session=require('../api/session'),vm=require('node:vm'),fs=require('node:fs')
const env=process.env
Object.assign(env,{VERCEL_ENV:'production',SUPABASE_URL:'https://mock.supabase.co',SUPABASE_PUBLISHABLE_KEY:'test',STUDIO_KEY:'f'.repeat(64),ACADEMY_URL:'https://example.org',LINE_CHANNEL_ACCESS_TOKEN:'test'})
const a='Bearer admin',p='Bearer family',other='Bearer other'
let data={settings:{decisions:false},apps:{},log:[],templates:{},queue:[]},rev=0,sends=0
const child={id:'one',name:'child',uid:'family',email:'family@test.com',meta:{lineId:'privateId',guardian:'family',channel:'line'},active:true}
const children=[child,{...child,id:'two'},{...child,id:'three',uid:'other',name:'Other child',email:'other@test.com',meta:{guardian:'other',channel:'off'}}]
global.fetch=async(url,o)=>{
 const body=JSON.parse(o.body),token=o.headers.Authorization,who=token?.slice(7)
 if(url.endsWith('/yca_desk12')){
 if(body.replacement){if(body.expected!==rev)return Response.json({saved:false});rev++;data=body.replacement;return Response.json({saved:true})}
 return Response.json({data,who,rev,admin:token===a,email:who+'@test.com',verified:[]})
 }
 if(url.endsWith('/yca18_nine'))return Response.json({admin:token===a,children,register:1})
 if(url.endsWith('/message/push')){assert.equal(body.to,'privateId');sends++;return Response.json({})}
 throw Error('Unexpected request')
}
async function main(){
 const profile={language:'en',display:'en',version:1,accepted:Object.fromEntries(require('../studio/enrol').current({}).rules.map(r=>[r.id,true])),guardian:'<img>',relationship:'Parent',phone:'12345678',children:[{name:'A',grade:'4',level:'New'}],consent:true}
 await assert.rejects(handle('',{op:'home'}))
 await assert.rejects(handle(p,{op:'apply',profile:{...profile,accepted:{...profile.accepted,parent:false}}}))
 await handle(p,{op:'apply',profile})
 await assert.rejects(handle(p,{op:'apply',profile}))
 const change={op:'decide',id:'family',revision:1,state:'approved',requireLink:true}
 await assert.rejects(handle(p,change))
 await assert.rejects(handle(other,{op:'drain',confirm:true}))
 assert.equal((await handle(p,{op:'home'})).children.length,0)
 await handle(a,change)
 await assert.rejects(handle(a,change))
 await assert.rejects(handle(p,{op:'options',schedule17:'wrong'}))
 await handle(a,{op:'options',schedule17:'Friday at 4 pm',decisions:false})
 const home=await handle(p,{op:'home'})
 assert.equal(home.schedule17,'Friday at 4 pm')
 assert.equal(home.children.length,2);assert(!JSON.stringify(home).includes('privateId'))
 await assert.rejects(handle(p,{op:"save18",scope:"global",rev:0}));await assert.rejects(handle(p,{op:"access18"}))
 const req18={op:"save18",scope:"students",ids:["one"],rev:0,rules:{schedule:{mode:"hidden"}}};assert.equal((await handle(a,req18)).kids[0].effective.schedule,"hidden");await assert.rejects(handle(a,req18));await handle(a,{...req18,rev:1,reset:true})
 await handle(p,{op:'consent',revision:2,ai:false,notices:false})
 const q={op:'preview',channel:'line',ids:['one','two','three'],subject:'Hi',text:'Meet'}
 await assert.rejects(handle(p,q))
 await assert.rejects(handle(a,q))
 await handle(p,{op:'consent',revision:3,ai:true,notices:true})
 assert.equal(data.apps.family.profile.ai,true)
 const send={...q,...await handle(a,q),op:'send',confirm:true}
 assert.deepEqual(send.list,['one']);assert.equal(sends,0)
 await assert.rejects(handle(a,send))
 env.DESK_SEND='YES'
 await handle(a,send);await assert.rejects(handle(a,send))
 await drain(1000);await drain(1000);assert.equal(sends,1)
 await handle(a,{...send,...await handle(a,q)})
 child.meta.hold=true;await drain(1000);assert.equal(sends,1)
 assert.equal(data.queue[0].state,'skipped')
 await handle(a,{...change,state:'suspended',revision:4})
 assert.equal((await handle(p,{op:'home'})).children.length,0)
 let cookies=[],status=200,reply
 const req={method:'POST',headers:{host:'test.com',origin:'https://test.com','content-type':'application/json','x-academy':'12'}}
 const res={setHeader(k,v){if(k==='Set-Cookie')cookies=v},status(n){status=n;return res},json(v){reply=v}}
 const jwt='x.'+Buffer.from(JSON.stringify({email:'a@example.org',exp:Date.now()/1000+600})).toString('base64url')+'.x'
 await session({...req,body:{op:'set',access_token:jwt,refresh_token:'fake-refresh'}},res)
 assert.equal(status,200);assert.equal(cookies.length,3);assert(cookies.every(x=>x.includes('HttpOnly; Secure')));assert(!reply.refresh_token)
 req.headers.cookie=cookies.map(s=>s.split(';')[0]).join('; ')
 await session({...req,body:{op:'read',id:reply.id}},res);assert.equal(reply.access_token,jwt)
 await session({...req,body:{op:'read',id:'wrong'}},res);assert.equal(status,401)
 req.headers.origin='https://other.com';await session({...req,body:{op:'clear'}},res);assert.equal(status,403)
 let nodes={},get=k=>nodes[k]??={value:'',dataset:{},addEventListener(){}}
 const ctx=vm.createContext({Response,signout(){},window:{scrollTo(){}},document:{getElementById:get,addEventListener(){}},location:{hash:''},localStorage:{ycalang:'en'},access:async()=>'family',fetch:async(_,o)=>Response.json(await handle(o.headers.Authorization,JSON.parse(o.body)))})
 vm.runInContext(fs.readFileSync('public/desk.js','utf8'),ctx)
 await new Promise(setImmediate)
 assert.match(get('page').innerHTML,/Access suspended/)
 vm.runInContext('state={form:state.form,children:[],email:"user"};member()',ctx)
 assert.match(get('page').innerHTML,/Submit for approval/)
 ctx.a=await handle(a,{op:'home'})
 vm.runInContext('state=a;admin()',ctx)
 assert.match(get('rows').innerHTML,/&#60;img/);assert(!get('rows').innerHTML.includes('<img>'))
 for(const t of ['History','Messages','Settings','Rules'])vm.runInContext("tab='"+t+"';admin()",ctx)
 console.log('12 · simulated enrolment, consent, approval, stale edits, access isolation, siblings, opt-out, queue, cookies, origin checks, views passed')
}
main().catch(e=>{console.error(e);process.exitCode=1})
