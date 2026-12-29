import assert from 'node:assert/strict'
import n from '../studio/nine.js'
import scheduler from '../api/renew.js'
import chess from '../public/rules.js'
const g={...n.defaults,enabled:true,email:true,line:true}
let now='2026-12-10T11:00:00Z',c={id:'s1',name:'Student',uid:'guardian',email:'test@example.org',active:true,since:now,cycle:'p',rev:0,summary:{used:7,left:1,due:0}},d={channel:'both',guardian:c.uid,lineId:'Utest',lang:'both'}
const due=(day)=>n.due(c,d,g,'2026-12-'+day+'T11:00:00Z')
assert.equal(due(10),-1);assert.equal(n.jobs(c,d,g,now).length,2)
assert.equal(n.jobs(c,d,n.defaults,now).length,0)
c.summary.left=0;c.summary.used=8
for(let [day,value] of [[10,0],[13,3],[17,7],[19,null]])assert.equal(due(day),value)
d.reply='Stop';d.replyCycle='p';assert.equal(due(13),null)
delete d.reply;c.summary.left=8;assert.equal(due(13),null)
c.summary.left=0;d.hold=true;assert.equal(due(13),null)
d.hold=false;assert.equal(n.jobs(c,{...d,guardian:'other'},g,now).length,0)
let records=Array.from({length:8},(_,i)=>({date:'2026',title:'Lesson '+i,skills:['Safety'],scores:[4],present:i!==7}))
assert.match(n.draft(records,8),/7\/8/)
const file={name:'A',fen:new chess.Chess().fen(),moves:['e4','e5'],art:[]}
assert.equal(n.board(file).moves.length,2);assert.throws(()=>n.board({...file,moves:['e5']}))
Object.assign(process.env,{SUPABASE_URL:'https://mock.supabase.co',STUDIO_KEY:'a'.repeat(64),SUPABASE_PUBLISHABLE_KEY:'test',ACADEMY_URL:'https://example.org',ACADEMY_FROM:'test@example.org',RESEND_API_KEY:'mock',LINE_CHANNEL_ACCESS_TOKEN:'mock'})
let delivered=[],cfg=1
global.fetch=async(url,params)=>{
 if(url.endsWith('yca_desk12'))return Response.json({data:{apps:{guardian:{state:'approved',email:'test@example.org'}}}})
 let q=JSON.parse(params.body),admin=params.headers.Authorization==='Bearer admin'
 if(!url.includes('mock.supabase.co')){
 assert(!params.body.includes('Student'));delivered.push(url);return Response.json({ok:true})
 }
 if(q.op==='put'){
 if(q.payload.rev!==c.rev)return Response.json({conflict:true})
 d=q.payload.doc;c.rev++;return Response.json({rev:c.rev})
 }
 return Response.json({admin,settings:g,who:admin?'admin':params.headers.Authorization?'guardian':null,config:cfg,register:1,now,children:[c],doc:d,records})
}
for(let i=0;i<3;i++)await scheduler.processOne('s1')
assert.equal(delivered.length,2);assert(d.sent.every(t=>t.status==='Accepted'))
let cmd=(action,args={},admin=false)=>n.operate('Bearer '+(admin?'admin':'family'),{sid:'s1',rev:c.rev,register:1,action,...args})
await assert.rejects(cmd('clean',{ids:['fake']}))
await assert.rejects(cmd('get',{sid:'s2'}))
let profile=await cmd('get');assert(!profile.sent&&!profile.proof&&!profile.lineId&&!profile.periods)
assert.equal((await cmd('get',{},true)).periods.length,1)
await cmd('report',{body:'Approved sample report',end:8,notify:true},true)
assert.equal((await cmd('get')).reports.length,1)
await cmd('limits',{games:1,studies:1,kb:100,daily:3,price:1200,custom:true},true)
await cmd('save',{kind:'games',file})
await assert.rejects(cmd('save',{kind:'games',file}))
let id=d.files[0].id
await cmd('protect',{id},true);await cmd('clean',{ids:[id]},true);assert.equal(d.files.length,1)
await cmd('protect',{id},true);await cmd('clean',{ids:[id]},true);assert.equal(d.files.length,0)
await cmd('reply',{value:'Reported',proof:'12345'})
assert.equal(c.summary.left,0);assert.equal(d.reply,'Reported')
await cmd('reply',{value:'Received'});assert.equal(d.reply,'Reported')
console.log('V9 · simulated delivery, reminders, corrections, access, reports, payments, legal boards, limits and cleanup passed')
