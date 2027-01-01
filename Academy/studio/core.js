const {Chess}=require('../public/rules.js')
const valid=require('../public/fen.js')
const {randomBytes}=require('node:crypto')
const id=()=>randomBytes(5).toString('hex').toUpperCase()
const defaults={enabled:true,engine:true,online:false,study:true,analysis:true,hints:true,mode:'normal',cap:6,from:'00:00',until:'00:00',days:'1234567',note:'',noteZh:'',limit:1250,timed:false}
const check=(v,msg='Action unavailable')=>{if(!v)throw new Error(msg)}
const text=(x,n)=>typeof x==='string'?x.trim().slice(0,n):''
const number=(x,min,max)=>{check(Number.isInteger(x)&&x>=min&&x<=max,'Check limits');return x}
function hours(c,now){
 const d=new Date(now+28800000),t=d.toISOString().slice(11,16)
 let day=d.getUTCDay()||7
 if(c.from>c.until&&t<c.until)day=day===1?7:day-1
 return c.days.includes(String(day))&&(c.from===c.until||(c.from<c.until?t>=c.from&&t<c.until:t>=c.from||t<c.until))
}
function marks(a){
 check(Array.isArray(a)&&a.length<=50,'Maximum 50 drawings')
 return a.map(x=>{check(['arrow','ring','box','square','line','cross'].includes(x.t)&&['green','blue','red','gold'].includes(x.c)&&[x.a,x.b].every(s=>typeof s==='string'&&/^[a-h][1-8]$/.test(s)));return {t:x.t,c:x.c,a:x.a,b:x.b}})
}
function move(g,u){
 check(typeof u==='string'&&/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(u),'Invalid move')
 let m=g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]})
 check(m&&(m.promotion||'')===u.slice(4),'Illegal move')
}
function run(ctx,q,now=Date.now()){
 if(q.action==='foundations15'||q.action==='learn16'){
  if(q.action==='learn16'&&q.op==='list'&&q.auto17===true&&!ctx.admin&&!q.student){
   const ids=Object.keys(ctx.profiles?.[ctx.me]||{})
   if(ids.length===1)q={...q,student:ids[0]}
  }
  const {state:s,me,admin,roster}=ctx,student=q.student
  const c={...defaults,...s.config},policy=ctx.rules13?.[student]||{},owner=me+'/'+student
  const local=s.class10?.policy?.[owner]||{}
  const live=(s.rooms||[]).some(r=>!r.result&&r.b&&(r.w===me||r.b===me)&&now-r.at<86400000)
  const allowed=!!admin||!!(student&&Object.hasOwn(ctx.profiles?.[me]||{},student)&&Object.hasOwn(roster,me)&&c.enabled&&c.study&&s.plan?.exercise!==false&&c.mode!=='stop'&&hours(c,now)&&!live&&policy.studio!=='Block'&&policy.Exercise!=='Block'&&local.study!==false&&local.Exercise!==false)
  if(q.action==='learn16')return require('../public/progress16').run(ctx,q,allowed)
  return require('./foundations').runFoundation(ctx,q,{allowed})
 }
 const {state:s,me,admin,roster}=ctx
 const profiles=ctx.profiles?.[me]||{}
 const student=q.student||Object.keys(profiles)[0]
 if(student)check(Object.hasOwn(profiles,student),'Select an active student')
 const policy=admin?{}:ctx.rules13?.[student]||{}
 const ok13=k=>policy[k]!=='Block'
 const shared13=k=>admin||Object.values(ctx.rules13||{}).every(p=>p?.[k]!=='Block')
 check(ok13('studio'),'Studio access paused. Contact the coach.')
 const owner=student?me+'/'+student:me
 check(admin||Object.hasOwn(roster,me),'Active membership required')
 s.rooms??=[];s.lessons??=[];s.rules??={};s.log??=[];s.scores??={};s.serial??=0
 s.ratings??={}
 let c={...defaults,...s.config},save=false
 function log(label){s.log.unshift({label,at:now,actor:me});s.log.length=Math.min(40,s.log.length);s.serial++;save=true}
 const child11=s.class10?.policy?.[owner]||{}
 const shared11=(uid,key)=>Object.entries(s.class10?.policy||{}).some(([k,d])=>k.startsWith(uid+'/')&&d[key]===false)
 function rights(uid){
 let per=s.rules[uid]||{},open=c.enabled&&c.mode!=='stop'&&hours(c,now)&&Object.hasOwn(roster,uid)
 return {online:open&&shared13('online')&&!shared11(uid,'online')&&c.mode!=='class'&&c.online&&per.online!==false,engine:open&&shared13('engine')&&!shared11(uid,"engine")&&c.engine&&per.engine!==false,study:open&&c.study&&(uid!==me||child11.study!==false)}
 }
 let active=r=>!r.result&&now-r.at<(r.b?86400000:300000)
 let own=r=>r.w===me||r.b===me
 let room=s.rooms.find(r=>active(r)&&own(r))
 let live=()=>s.rooms.filter(active)
 const can=r=>rights(r.w).online&&(!r.b||rights(r.b).online)&&!r.pause
 const a=q.action
 if(room?.event&&a!=='leave'&&['move','draw'].includes(a))check(shared13('events'),'Tournament paused')
 const titles=['coach','review','skills','homework','lesson','exercise']
 const plan={coach:true,review:true,skills:true,lesson:true,exercise:true,homework:true,master:false,budget:0,reserve:1,student:false,daily:5,monthly:100,mode:'learn',hints:2,show:false,threshold:75,routine:'Is your king safe?\nWhich piece needs protection?\nWhat can you capture?',routineZh:'你的王安全嗎？\n哪個棋子需要保護？\n你可以吃哪個棋子？',...s.plan}
 const today=new Date(now+28800000).toISOString().slice(0,10)
 const ledger=s.usage?.month===today.slice(0,7)?s.usage:{month:today.slice(0,7),count:0}
 if(ledger.day!==today){ledger.day=today;ledger.calls={}}
 const eligible=l=>ok13('Lesson')&&ok13('Exercise')&&(!l.forStudent||l.forStudent===owner)
 const focus=(key=owner)=>s.lessons.filter(l=>(!l.forStudent||l.forStudent===key)&&l.goal!=='study').slice(0,25).map(l=>{
 const t=s.scores[l.id]?.[key];return {skill:l.skill||'other',attempts:t?.tries||0,solved:!!t?.passed}
 })

 const side=r=>r.moves.length%2?'b':'w'
 const permitted=r=>can(r)&&!!r.b
 const activeClock=r=>!!(r.clock&&r.tick&&permitted(r))
 function remaining(r){
  if(!r.clock)return null
  let left={...r.clock},k=side(r)
  if(activeClock(r))left[k]=Math.max(0,left[k]-Math.max(0,now-r.tick))
  return left
 }
 function settle(r){
  if(!r.clock||r.result)return
  // Pause accounting uses the previous policy until the switch is applied.
  r.clock=remaining(r);r.tick=permitted(r)?now:null
  if(!r.clock[side(r)]){r.result=side(r)==='w'?'0–1':'1–0';r.timeout=true;r.at=now;save=true}
 }
 function finish(r){
  const e=s.event
  if(!e||!r.event||e.id!==r.event||!r.result)return
  let pair=e.pairs.find(x=>x.room===r.id)
  if(!pair||pair.result)return
  pair.result=r.result
  let points={'1–0':1,'0–1':0,'½–½':0.5}[r.result]
  if(points==null)return
  e.totals[r.w]+=points;e.totals[r.b]+=1-points
  let w=s.ratings[r.w]??1000,b=s.ratings[r.b]??1000
  let change=Math.round(20*(points-1/(1+10**((b-w)/400))))
  s.ratings[r.w]=w+change;s.ratings[r.b]=b-change
 }
 function prune(){
  s.rooms=live().concat(s.rooms.filter(r=>r.result).sort((x,y)=>y.at-x.at).slice(0,30))
 }
 for(let r of s.rooms){
  if(r.result)continue
  if(!active(r)){r.result='Expired';finish(r);save=true;continue}
  if(r.clock){
   if(!!r.tick!==permitted(r))save=true
   settle(r)
  }
 }
 if(room?.result)room=null
 const noHelp=()=>room?.b&&can(room)
 function round(){
  const e=s.event
  check(e&&e.round<e.order.length-1,'No rounds remaining')
  check(!e.pairs.some(p=>!p.result),'Finish all boards first')
  check(!live().some(r=>e.players.includes(r.w)||e.players.includes(r.b)),'A player is already in a game')
  check(e.players.every(u=>rights(u).online),'Enable online play for every participant')
  check(live().length+Math.floor(e.players.length/2)<=c.cap,'Increase board limit')
  prune()
  let arr=e.order
  for(let i=0;i<arr.length/2;i++){
   let w=arr[i],b=arr[arr.length-i-1]
   if(!w||!b)continue
   if((i+e.round)%2)[w,b]=[b,w]
   let r={id:id(),event:e.id,at:now,w,b,moves:[]}
   s.rooms.push(r);e.pairs.push({w,b,room:r.id,round:e.round+1})
  }
  arr.splice(1,0,arr.pop());e.round++;log('Round '+e.round)
 }
 if(a==='class10'){
  const perm={...rights(me),hints:c.hints&&child11.hints!==false}
  if(room?.b){perm.engine=false;perm.study=false}
  if(c.mode==='class')perm.engine=false
  const result10=require('../public/course10')({Chess,valid,admin,student,owner,profiles,policy13:policy,people:admin?ctx.profiles||{}:{},id,s,now,perm,assessment:plan.mode==='assessment',active:admin||Object.hasOwn(roster,me),teacher:log,live:!!room?.b},q)
  return {...result10,save:save||result10.save}
 }
 if(a==='ask'){
  check(ok13(q.tool==='homework'?'homeworkAI':q.tool),'AI permission off')
  check(plan.master&&titles.includes(q.tool)&&plan[q.tool]&&rights(me).study&&!noHelp()&&c.mode!=='class'&&plan.mode!=='assessment','AI is off for this activity')
  check(!room?.b,'Finish your game before using AI')
  check(admin||(child11.ai!==false&&plan.student&&titles.indexOf(q.tool)<4&&s.rules[me]?.ai!==false),'Coach approval needed')
  check(ledger.count<plan.monthly&&(ledger.calls[owner]||0)<(ctx.daily9??plan.daily),'AI request limit reached')
  check(typeof q.fen==='string'&&q.fen.length<=120&&valid(q.fen),'Choose a valid board')
  const board=new Chess(q.fen)
  let facts={task:q.tool,language:q.zh?'Traditional Chinese':'simple English',position:q.fen,turn:board.turn(),legal:board.moves().slice(0,36)}
  if(['skills','homework'].includes(q.tool))facts.records=focus(admin&&typeof q.target==='string'&&q.target?q.target:owner)
  if(q.tool==='review'){check(q.best,'Use Compare first');check(c.analysis&&rights(me).engine);move(board,q.best);facts.engineSuggestion=q.best}
  if(q.tool==='lesson'||q.tool==='exercise')facts.topic=text(q.topic,100)
  if(q.tool==='coach'){number(q.step??0,0,700);facts.question=text((q.zh?plan.routineZh:plan.routine).split('\n')[q.step??0]||'',120)}
  const reserve=(ledger.reserved||0)+plan.reserve
  check(!plan.budget||reserve<=plan.budget,'Monthly AI allowance exhausted')
  ledger.reserved=reserve
  ledger.count++;ledger.calls[owner]=(ledger.calls[owner]||0)+1;s.usage=ledger
  s.log.unshift({actor:me,label:'AI · '+q.tool,at:now});s.log=s.log.slice(0,40)
  return {save:true,ai:{facts,instruction:plan[q.tool+'Prompt']||''}}
 }
 if(['plan','tournament','round','closeEvent','config','rule','publish','remove','pause','end','broadcast'].includes(a)){
  check(admin,'Administrator only')
  check(q.serial===s.serial,'Settings changed. Refresh and try again.')
  if(a==='plan'){
   const v=q.plan
   let next={budget:number(v.budget??0,0,100000),reserve:number(v.reserve??1,1,10000),daily:number(v.daily,1,100),monthly:number(v.monthly,1,3000),hints:number(v.hints,0,6),threshold:number(v.threshold,1,100),routine:text(v.routine,700),routineZh:text(v.routineZh,700)}
   check(['learn','practice','assessment'].includes(v.mode)&&next.routine&&next.routineZh,'Check mode and routines')
   next.mode=v.mode
   for(let k of [...titles,'master','student','show'])next[k]=v[k]===true
   for(let k of titles)next[k+'Prompt']=text(v[k+'Prompt'],500)
   s.plan=Object.assign(plan,next);log('Teaching controls updated')
  }else if(a==='tournament'){
   check(!s.event,'Close the current event first')
   let players=q.players
   check(Array.isArray(players)&&players.length>=2&&players.length<=10&&new Set(players).size===players.length&&players.every(u=>typeof u==='string'&&Object.hasOwn(roster,u)),'Select 2–10 accounts')
   let order=[...players];if(order.length%2)order.push(null)
   s.event={id:id(),title:text(q.title,60)||'Academy Cup',players,order,pairs:[],round:0,totals:Object.fromEntries(players.map(x=>[x,0]))}
   round()
  }else if(a==='round')round()
  else if(a==='closeEvent'){
   check(s.event&&s.event.pairs.every(x=>x.result),'Finish all boards first')
   s.event=null;log('Closed event')
  }else if(a==='config'){
   let p=q.config
   check(!live().some(r=>r.clock)||p.days==='1234567'&&p.from===p.until,'Finish timed games before changing hours')
   for(let k of ['enabled','engine','online','study','analysis','hints']){check(typeof p[k]==='boolean');c[k]=p[k]}
   check(['normal','economy','class','stop'].includes(p.mode))
   for(let k of ['from','until']){check(/^([01]\d|2[0-3]):[0-5]\d$/.test(p[k]));c[k]=p[k]}
   check(/^[1-7]{1,7}$/.test(p.days),'Choose at least one day')
   s.config=c={...c,timed:p.timed===true,mode:p.mode,days:p.days,cap:number(p.cap,1,10),limit:number(p.limit,150,3000),note:text(p.note,200),noteZh:text(p.noteZh,200)}
   log('Mode '+c.mode+' · engine '+c.engine+' · live '+c.online+' · studio '+c.enabled)
  }else if(a==='rule'){
   check(Object.hasOwn(roster,q.uid));s.rules[q.uid]={ai:q.ai!==false,online:q.online===true,engine:q.engine===true};log('Player permissions updated')
  }else if(a==='publish'){
   check(typeof q.fen==='string'&&q.fen.length<140&&valid(q.fen)&&!(new Chess(q.fen)).game_over(),'Check starting position')
   let existing=q.editId?s.lessons.find(l=>l.id===q.editId):null
   check(!q.editId||existing,'Exercise changed')
   check(text(q.title,65)&&(existing||s.lessons.length<80),'Add a title. Maximum 80 exercises.')
   let goal=q.goal
   check(['mate','move','drawing','study'].includes(goal))
   let answer=''
   if(goal==='mate'&&q.max===1)check(new Chess(q.fen).moves().some(m=>m.endsWith('#')),'This position has no mate in one')
   if(goal==='move'){move(new Chess(q.fen),q.answer);answer=q.answer}
   let art=marks(q.art)
   if(goal==='drawing')check(art.length,'Draw the solution first')
   let target=q.forStudent||''
   if(target)check(Object.keys(roster).some(u=>target===u&&(!ctx.profiles?.[u]||!Object.keys(ctx.profiles[u]).length)||Object.keys(ctx.profiles?.[u]||{}).some(k=>u+'/'+k===target)),'Choose a current student')
   let skill=['safety','protection','capture','mate','ending','other'].includes(q.skill)?q.skill:'other'
   const draft={id:existing?.id||id(),skill,forStudent:target,chapter:text(q.chapter,55),title:text(q.title,65),note:text(q.note,600),fen:q.fen,goal,art,answer,max:number(q.max,1,100),created:now}
   if(existing){
    if(s.scores[existing.id]&&['fen','answer','art','max','goal','forStudent','skill'].some(k=>JSON.stringify(existing[k]??(k==='skill'?'other':''))!==JSON.stringify(draft[k])))throw Error('This task has attempts. Publish a copy to change the goal or board.')
    Object.assign(existing,draft)
   }else s.lessons.unshift(draft)
   log('Published '+text(q.title,65))
  }else if(a==='remove'){
   check(s.lessons.some(l=>l.id===q.id))
   s.lessons=s.lessons.filter(l=>l.id!==q.id);delete s.scores[q.id];log('Removed exercise')
  }else if(a==='broadcast'){
   if(q.fen)check(typeof q.fen==='string'&&q.fen.length<140&&valid(q.fen))
   s.broadcast=q.fen?{fen:q.fen,art:marks(q.art),note:text(q.note,600),at:now}:null;log(q.fen?'Shared classroom board':'Ended demonstration')
  }else{
   let r=live().find(r=>r.id===q.id);check(r)
   if(a==='pause')r.pause=!r.pause;else {r.result='Closed by coach';r.at=now;finish(r)}
   log(a+' '+q.id)
  }
 }else if(a==='engine'){
  const l=s.lessons.find(l=>l.id===q.id&&l.goal==='mate')
  check(rights(me).engine&&!noHelp()&&(c.mode!=='class'||l&&eligible(l)&&c.study),'Engine paused')
  return {engine:true}
 }else if(['create','join','move','leave','draw'].includes(a)){
  check(a==='leave'||rights(me).online,'Member games paused')
  if(a==='create'||a==='join'){
   check(!room,'You have an open game')
   s.rooms=s.rooms.filter(active).concat(s.rooms.filter(r=>!active(r)&&r.result).sort((x,y)=>y.at-x.at).slice(0,30))
   if(a==='create'){
    check(live().length<c.cap,'All boards busy')
    let minutes=q.minutes??0
    check(minutes===0||c.timed&&[5,10,15].includes(minutes)&&c.days==='1234567'&&c.from===c.until,'Timed games require all-day access')
    room={id:id(),w:me,b:null,at:now,moves:[],clock:minutes?{w:minutes*60000,b:minutes*60000}:null};s.rooms.push(room)
   }else{
    room=live().find(r=>!r.b&&r.id===q.code)
    check(room&&can(room)&&room.w!==me,'Code expired or unavailable')
    room.b=me;room.at=now;if(room.clock)room.tick=now
   }
  }else{
   check(room&&room.id===q.id,'Game changed')
   if(a==='leave')room.result=!room.b?'Cancelled':!can(room)&&!room.event?'Stopped':room.w===me?'0–1':'1–0'
   else{
    check(room.b&&can(room),'Game paused')
    if(a==='draw'){if(room.offer&&room.offer!==me)room.result='½–½';else room.offer=me}
    else{
     check(room.moves.length===q.ply,'Position changed')
     const g=new Chess();for(const u of room.moves)move(g,u)
     check(!g.game_over()&&room[g.turn()]===me,'Wait for your turn')
     move(g,q.move);room.moves.push(q.move);if(room.offer!==me)room.offer=null
     if(g.in_checkmate())room.result=g.turn()==='b'?'1–0':'0–1'
     else if(g.in_draw()||room.moves.length>=400)room.result='½–½'
    }
   }
   room.at=now;finish(room)
  }
  save=true
 }else if(a==='submit'){
  let l=s.lessons.find(l=>l.id===q.id)
  check(!noHelp()&&rights(me).study&&l&&eligible(l)&&l.goal!=='study')
  let pass=false
  if(l.goal==='drawing'){
   const norm=x=>x.map(m=>[m.a,m.b,m.c,m.t].join(':')).sort().join('|')
   pass=norm(marks(q.art))===norm(l.art)
  }else if(l.goal==='move')pass=q.move===l.answer
  else{
   check(rights(me).engine&&Array.isArray(q.moves)&&q.moves.length<=2*l.max&&q.moves.length%2===1)
   let g=new Chess(l.fen);for(const u of q.moves){check(!g.game_over());move(g,u)}
   pass=g.in_checkmate()
  }
  let stats=s.scores[l.id]??={},old=stats[owner]||{tries:0}
  stats[owner]={tries:old.tries+1,passed:pass||!!old.passed,at:now}
  return {save:true,out:{pass}}
 }else check(a==='sync')
 if(save)for(let r of live())if(r.clock)r.tick=permitted(r)?now:null
 room=live().find(own)
 const perm=rights(me)
 if(noHelp()){perm.engine=false;perm.study=false}
 const e=s.event
 const cup=shared13('events')&&e&&(admin||e.players.includes(me))?{title:e.title,round:e.round,total:e.order.length-1,standing:e.players.map((u,i)=>({label:admin?roster[u]||'Inactive':'P'+(i+1),self:u===me,points:e.totals[u]})).sort((a,b)=>b.points-a.points),ready:e.pairs.every(p=>p.result)}:null
 function view(r){return {names:admin?[roster[r.w]||'Inactive',roster[r.b]||'…'].join(' vs '):undefined,clock:remaining(r),timeout:r.timeout,competition:!!r.event,id:r.id,side:r.w===me?'w':r.b===me?'b':'watch',joined:!!r.b,moves:r.moves,paused:!can(r),manual:!!r.pause,offer:!r.offer?'':r.offer===me?'mine':'theirs',result:r.result||'',at:r.at}}
 for(const k of titles)if(!ok13(k==='homework'?'homeworkAI':k))plan[k]=false
 const teaching=Object.fromEntries(Object.entries(plan).filter(([k])=>admin||!k.endsWith('Prompt')))
 const out={teaching,aiAllowed:admin||(child11.ai!==false&&plan.student&&s.rules[me]?.ai!==false),profiles,student,cup,rating:s.ratings[me]??1000,admin,perm,config:c,open:hours(c,now),serial:s.serial,room:room?view(room):null,
 history:s.rooms.filter(r=>own(r)&&r.result).sort((x,y)=>y.at-x.at).slice(0,5).map(view),
 lessons:perm.study||admin?s.lessons.filter(l=>admin||eligible(l)).map(({answer,forStudent,...l})=>({...l,...(admin?{answer,forStudent}:{}),assigned:!!forStudent,art:l.goal==='drawing'&&!admin?[]:l.art,score:s.scores[l.id]?.[owner]})):[],
 broadcast:perm.study?s.broadcast:null}
 if(admin)Object.assign(out,{requests:ledger.count,reserved:ledger.reserved||0,used:Math.ceil(new TextEncoder().encode(JSON.stringify(s)).length/18000),ratings:s.ratings,participants:ctx.profiles||{},roster,rules:s.rules,log:s.log,rooms:live().map(view),scores:s.scores})
 return {save,out}
}
module.exports={run,defaults}
