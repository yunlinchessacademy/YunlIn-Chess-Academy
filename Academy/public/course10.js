'use strict'
// Shared rules for teacher previews and the server. The live answer key stays on the server.
function course10(env,q){
 const {Chess,valid,admin,student,owner,profiles,people,id,s,now,perm,assessment,active,teacher,live}=env
 const must=(v,m='Action unavailable')=>{if(!v)throw Error(m)}
 const text=(v,n)=>{must(typeof v==='string'&&v.length<=n,'Check text length');return v.trim()}
 const square=v=>typeof v==='string'&&/^[a-h][1-8]$/.test(v)
 function make(g,m){
  if(typeof m!=='string'||!/^([a-h][1-8]){2}[qrbn]?$/.test(m))return null
  let a=g.move({from:m.slice(0,2),to:m.slice(2,4),promotion:m[4]})
  if(a&&(a.promotion||'')!==m.slice(4)){g.undo();return null}
  return a
 }
 const box=s.class10??={lessons:[],results:{},revision:0}
 const out=(data,save=false)=>{
  if(save)must(new TextEncoder().encode(JSON.stringify(box)).length<=540000,'Classroom storage full. Export and remove unused drafts.')
  return {out:data,save}
 }
 const policy=box.policy||{},groups=box.groups||{},exceptions=box.unlocks||{}
 const members=()=>Object.entries(people||{}).flatMap(([u,p])=>Object.keys(p).map(k=>u+'/'+k))
 const access={...policy[owner]}
 for(const k of ['Lesson','Exercise','Homework'])if(env.policy13?.[k]==='Block')access[k]=false
 const audience=l=>!l.target||(l.target.startsWith('@')?groups[l.target.slice(1)]?.users.includes(owner):l.target===owner)
 const available=l=>l.published&&access[l.category]!==false&&audience(l)&&(!l.from||l.from<=now)
 const unlocked=l=>!l.requires||!!scores(box.lessons.find(a=>a.id===l.requires)||{} )[owner]?.finished||exceptions[l.id]?.includes(owner)
 
 
 const scores=l=>box.results[l.id]||{}
 const record=l=>scores(l)[owner]||{i:0,trail:[],wrong:0,hints:0,attempts:0,round:0}
 const summary=l=>({locked:!unlocked(l),id:l.id,name:l.name,chapter:l.chapter,category:l.category,level:l.level,fen:unlocked(l)?l.steps[0].fen:undefined,count:l.steps.length,progress:record(l),due:l.due,live:l.id===box.live})
 const list=()=>({admin,profiles,student,perm,live,allowed:{Lesson:access.Lesson!==false,Exercise:access.Exercise!==false,Homework:access.Homework!==false},revision:box.revision,lessons:perm.study&&!live?box.lessons.filter(available).map(summary):[],...(admin?{people,policy,groups,exceptions,library:box.lessons,scores:box.results,broadcast:box.live,bytes:new TextEncoder().encode(JSON.stringify(box)).length}:{})})
 const l=box.lessons.find(x=>x.id===q.id)
 if(q.op==='list')return out(list())
 if(['group','policy','bulk','unlock'].includes(q.op)){
  must(admin&&box.revision===q.revision,'Teacher only or library changed. Refresh.')
  const users=members()
  if(q.op==='group'){
   const name=text(q.name,54)
   must(name&&Array.isArray(q.users)&&q.users.every(x=>users.includes(x))&&(!q.group||Object.hasOwn(groups,q.group)),'Choose a valid group and students')
   const key=q.group||id()
   groups[key]={name,users:[...new Set(q.users)]};box.groups=groups
  }else if(q.op==='policy'){
   must(users.includes(q.profile),'Choose an active profile')
   const keys=['Lesson','Homework','Exercise','hints','ai','engine','online','study']
   const clean=Object.fromEntries(keys.map(k=>[k,q.permissions[k]!==false]))
   policy[q.profile]=clean;box.policy=policy
  }else if(q.op==='unlock'){
   must(l&&users.includes(q.profile))
   const list=exceptions[l.id]||[]
   exceptions[l.id]=list.includes(q.profile)?list.filter(x=>x!==q.profile):[...list,q.profile]
   box.unlocks=exceptions
  }else{
   must(Array.isArray(q.ids)&&q.ids.length&&q.ids.every(i=>box.lessons.some(a=>a.id===i)),'Choose lessons')
   must(['assign','archive','publish','folder'].includes(q.do))
   if(q.do==='assign')must(q.target===''||users.includes(q.target)||Object.keys(groups).some(i=>'@'+i===q.target),'Unknown audience')
   for(const a of box.lessons.filter(x=>q.ids.includes(x.id))){
    if(q.do==='assign')a.target=q.target
    if(q.do==='folder')a.chapter=text(q.folder,70)
    if(q.do==='archive'){a.published=false;if(box.live===a.id)delete box.live}
    if(q.do==='publish')a.published=true
   }
  }
  box.revision++;teacher('Classroom · '+q.op+' '+(q.do||''));return out(list(),true)
 }
 if(['save','show','archive','drop'].includes(q.op)){
  must(admin,'Teacher only');must(q.revision===box.revision,'The library changed. Refresh before editing.')
  if(q.op==='save'){
   const d=q.lesson
   must(!q.id||l,'Unknown lesson')
   must(!l||!Object.keys(scores(l)).length,'Students have started. Duplicate this lesson to change it.')
   must(l||box.lessons.length<100,'100 lesson limit')
   must(['Lesson','Exercise','Homework'].includes(d.category))
   must(!d.target||Object.keys(groups).some(i=>d.target==="@"+i)||Object.entries(people).some(([u,p])=>Object.keys(p).some(k=>u+'/'+k===d.target)),'Choose an active student')
   const lesson={id:l?.id||id(),published:d.published===true,target:d.target||'',name:text(d.name,90),chapter:text(d.chapter,70),level:text(d.level,40),category:d.category,exam:!!d.exam,from:Number(d.from)||0,due:Number(d.due)||0,steps:[]}
   must(lesson.name&&Array.isArray(d.steps)&&d.steps.length&&d.steps.length<=24,'Name the lesson and add 1–24 steps.')
   lesson.requires=d.requires||''
   let chain=lesson.requires,seen=new Set([lesson.id])
   while(chain){let prev=box.lessons.find(a=>a.id===chain);must(prev&&!seen.has(chain),'Choose a prerequisite without a loop');seen.add(chain);chain=prev.requires}
   must(!lesson.due||lesson.from<=lesson.due,'Check release and due dates.')
   for(const x of d.steps){
    let t={type:x.type,fen:text(x.fen,120),prompt:text(x.prompt,400),hint:text(x.hint,240),feedback:text(x.feedback,240)}
    must(t.prompt&&valid(t.fen),'Each step needs instructions and a valid board with both kings.')
    if(x.type==='line'){
     must(Array.isArray(x.lines)&&x.lines.length>0&&x.lines.length<=12,'Record at least one line.')
     t.lines=x.lines.map(line=>{
      must(Array.isArray(line)&&line.length&&line.length<=50,'Record up to 50 half-moves.')
      let g=new Chess(t.fen)
      for(let m of line)must(make(g,m),'Illegal move in recorded line')
      return line.slice()
     })
     for(let a of t.lines)for(let b of t.lines)must(!(a.length<b.length&&a.every((m,i)=>m===b[i])),'A shorter line ends before a longer line. Remove the shorter line.')
    }else if(['squares','arrows'].includes(x.type)){
     must(Array.isArray(x.answer)&&x.answer.length&&x.answer.length<=32,'Mark the correct answer on the board.')
     t.answer=x.answer.map(v=>{must(typeof v==='string'&&(x.type==='squares'?square(v):/^[a-h][1-8][a-h][1-8]$/.test(v)&&v.slice(0,2)!==v.slice(2)),'Check the marks.');return v}).sort()
     t.color=['green','blue','red','gold'].includes(x.color)?x.color:'green'
    }else if(x.type==='choice'){
     must(Array.isArray(x.options)&&x.options.length>=2&&x.options.length<=6&&Number.isInteger(x.correct)&&x.correct>=0&&x.correct<x.options.length,'Choose the correct option.')
     t.options=x.options.map(k=>text(k,120));must(t.options.every(Boolean),'Fill in the options.');t.correct=x.correct
    }else if(x.type==='mate'){
     must(['none','stockfish','random'].includes(x.reply)&&Number.isInteger(x.limit)&&x.limit>=1&&x.limit<=12)
     t.reply=x.reply;t.limit=x.reply==='none'?1:x.limit
     let g=new Chess(t.fen);must(!g.game_over(),'Position already finished')
     if(t.limit===1)must(g.moves().some(m=>m.endsWith('#')),'No mate in one here.')
    }else must(x.type==='read','Unknown step')
    lesson.steps.push(t)
   }
   if(l)Object.assign(l,lesson);else box.lessons.unshift(lesson)
   if(!lesson.published&&box.live===lesson.id)delete box.live
  }else{
   must(l)
   if(q.op==='drop'){must(!box.lessons.some(a=>a.requires===l.id),'Remove the prerequisite first');must(!l.published&&!Object.keys(scores(l)).length,'Only unattempted drafts can be deleted');box.lessons=box.lessons.filter(x=>x!==l)}
   if(q.op==='archive'){l.published=!l.published;if(!l.published&&box.live===l.id)delete box.live}
   if(q.op==='show'){must(l.published,'Publish first');box.live=box.live===l.id?'':l.id}
  }
  box.revision++;teacher('Classroom · '+q.op);return out(list(),true)
 }
 must(active&&perm.study&&!live&&l&&available(l)&&unlocked(l),'This lesson is unavailable. Return to My lessons.')
 let r=record(l),t=l.steps[r.i],exam=assessment||l.exam
 const response=(save=false,message='',ok=false)=>{
  const step=l.steps[r.i]
  let view=step&&{fen:step.fen,type:step.type,prompt:step.prompt,color:step.color,options:step.options,reply:step.reply,limit:step.limit,hint:!exam&&perm.hints&&!!step.hint}
  if(save){
   r.at=now;box.results[l.id]??={};box.results[l.id][owner]=r
  }
  return out({...summary(l),step:view,message,ok,exam},save)
 }
 if(t?.type==='mate'&&t.reply==='stockfish'&&t.limit>1)must(perm.engine,'This challenge needs Stockfish. Ask your teacher to enable it.')
 if(q.op==='open')return response()
 must(q.i===r.i&&q.round===r.round&&q.attempts===r.attempts,'Progress changed. Reopen the lesson.')
 if(q.op==='again'){
  must(!t&&!exam,'Already submitted')
  r={i:0,trail:[],wrong:0,hints:0,attempts:0,round:r.round+1,best:r.best,finished:r.finished};return response(true)
 }
 must(t,'Finished')
 if(q.op==='hint'){must(!exam&&perm.hints&&t.hint);r.hints++;return response(true,t.hint)}
 must(q.op==='answer')
 const a=q.value
 let correct=false,complete=true,g=new Chess(t.fen)
 for(let m of r.trail)must(make(g,m),'Invalid saved line')
 if(t.type==='read')correct=a===true
 if(t.type==='choice')correct=a===t.correct
 if(['squares','arrows'].includes(t.type))correct=Array.isArray(a)&&JSON.stringify([...a].sort())===JSON.stringify(t.answer)
 if(t.type==='line'){
  let path=r.trail.concat([a]),options=t.lines.filter(x=>path.every((v,i)=>x[i]===v))
  if(options.length){
   let line=options[Math.floor(Math.random()*options.length)]
   let reply=line[path.length]
   if(reply)path.push(reply)
   r.trail=path;correct=true;complete=path.length===line.length
  }
 }
 if(t.type==='mate'){
  must(make(g,a),'Choose a legal move')
  if(g.in_checkmate()){correct=true;r.trail.push(a)}
  else if(!g.game_over()&&r.trail.length/2+1<t.limit){
   let reply=q.reply
   if(t.reply==='stockfish')must(perm.engine,'Engine paused')
   else {const choices=g.moves({verbose:true}),m=choices[Math.floor(Math.random()*choices.length)];reply=m.from+m.to+(m.promotion||'')}
   must(make(g,reply),'Retry the reply')
   if(!g.game_over()){r.trail.push(a,reply);complete=false;correct=true}
  }
 }
 r.attempts++
 if(!correct){
  r.wrong++
  if(t.type==='mate')r.trail=[]
  return response(true,exam?'':t.feedback)
 }
 const played=r.trail
 if(complete){r.i++;r.trail=[]}
 if(r.i===l.steps.length){r.best=Math.max(r.best||0,r.hints?1:r.wrong?2:3);r.finished=now}
 const resp=response(true,'',true)
 resp.out.played=played;return resp
}
if(typeof module!=='undefined')module.exports=course10
