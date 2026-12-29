const {run}=require('../Academy/studio/core'),{Chess}=require('../Academy/public/rules')
const assert=require('node:assert/strict'),handler=require('../Academy/api/studio')
let state={},roster={coach:'Teacher',u:'Private child',b:'Two'},fen=new Chess().fen()
const ctx=me=>({state:structuredClone(state),me,admin:me==='coach',roster,version:7,rev:1})
function call(me,action,q={}){
 const c=ctx(me),r=run(c,{action,serial:state.serial||0,...q})
 if(r.save)state=c.state
 return r
}
const ask=(me,tool)=>call(me,'ask',{fen,tool,best:'e2e4'})
const plan=call('coach','sync').out.teaching
assert.throws(()=>ask('u','coach'))
Object.assign(plan,{master:true,student:true,daily:30,reviewPrompt:'Private instruction'})
const save=()=>call('coach','plan',{plan})
save()
assert.throws(()=>call('u','plan',{plan}))
assert(!JSON.stringify(call('u','sync')).includes('Private instruction'))
for(let k of ['coach','review','skills','homework','lesson','exercise']){
 assert(!JSON.stringify(ask('coach',k)).includes('Private child'))
 plan[k]=false;save();assert.throws(()=>ask('coach',k))
 plan[k]=true;save()
}
assert.throws(()=>ask('u','lesson'))
assert.throws(()=>ask('u','exercise'))
call('coach','publish',{goal:'move',title:'Opening',max:1,fen,art:[],answer:'e2e4',forStudent:'u',skill:'other'})
let l=call('u','sync').out.lessons[0]
assert(!l.answer&&!l.forStudent)
assert(!call('b','sync').out.lessons.length)
assert.throws(()=>call('b','submit',{id:l.id,move:'e2e4'}))
call('u','submit',{id:l.id,move:'d2d4'})
assert.equal(ask('u','skills').ai.facts.records[0].attempts,1)
plan.daily=1;save();assert.throws(()=>ask('u','coach'))
plan.daily=30;plan.budget=1;save();assert.throws(()=>ask('coach','coach'))
plan.budget=0;plan.mode='assessment';save();assert.throws(()=>ask('coach','coach'))
plan.mode='learn';save()
Object.assign(process.env,{OPENAI_API_KEY:'example',OPENAI_MODEL:'test',STUDIO_KEY:'0'.repeat(64),SUPABASE_URL:'https://example.supabase.co',SUPABASE_PUBLISHABLE_KEY:'test'})
let saved=false
global.fetch=async (url,params)=>{
 let payload=JSON.parse(params.body)
 if(url.startsWith('https://api.openai.com/')){
 assert(saved);assert(!payload.store);assert(!params.body.includes('Private child'))
 return Response.json({output:[{content:[{type:'output_text',text:'Practice one move.'}]}]})
 }
 if(payload.replacement){saved=true;return Response.json({saved:true})}
 if(url.endsWith('/yca_desk12'))return Response.json({data:{apps:{u:{state:'approved',email:'u@x',profile:{ai:true}}}},who:'u',email:'u@x'})
 if(url.endsWith('/yca_nine'))return Response.json({children:[{}],doc:{},settings:{daily:30}})
 return Response.json({...ctx('u'),profiles:{u:{s:'Test'}}})
}
let response
handler({method:'POST',headers:{authorization:'Bearer member','content-type':'application/json'},body:{action:'ask',tool:'coach',fen}},
 {setHeader(){},status(n){assert.equal(n,200);return this},json(x){response=x}}).then(()=>{
 assert.equal(response.draft,'Practice one move.')
 console.log('Six controls, AI privacy, mock provider, quotas, assignment and role checks passed.')
}).catch(e=>{console.error(e);process.exit(1)})
