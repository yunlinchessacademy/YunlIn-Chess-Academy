'use strict'
const keys='learn Lesson Homework Exercise engine online ai progress awards schedule payments line reports events'.split(' ')
const own=(a,k)=>Object.hasOwn(a||{},k)?a[k]:undefined
function resolve(doc={},sid='',group='',at=Date.now()){
 const out={}
 for(const k of keys){
  const r=own(doc.global,k)||{mode:'on'}
  const rule=own(own(doc.students,sid),k)||own(own(doc.groups,group),k)||r
  out[k]=doc.pause||doc.playOff&&k==='online'||doc.aiOff&&k==='ai'?'hidden':rule.mode==='scheduled'?(at>=rule.start&&at<rule.end?'on':'locked'):rule.mode
 }
 if(out.learn!=='on'&&out.awards!=='hidden')out.awards=out.learn
 if(out.online!=='on'&&out.events!=='hidden')out.events=out.online
 return out
}
function need(v,msg='Invalid permission setting'){if(!v)throw Object.assign(Error(msg),{safe:true})}
function edit(d,q,children,actor){
 const p=d.access18??={rev:0,global:{},students:{},groups:{},templates:{},history:[]}
 need(p.rev===q.rev,'Settings changed. Reload before saving.')
 const target=q.scope,ids=q.ids||[]
 need(Array.isArray(ids)&&ids.length<=150)
 const valid=s=>typeof s==='string'&&s.length>0&&s.length<=160&&!Object.hasOwn(Object.prototype,s)
 const rules={}
 for(const [k,v] of Object.entries(q.rules||{})){
  need(keys.includes(k)&&['on','hidden','locked','scheduled'].includes(v?.mode))
  rules[k]={mode:v.mode}
  if(v.mode==='scheduled'){
   need(Number.isSafeInteger(v.start)&&Number.isSafeInteger(v.end)&&v.start>0&&v.end>v.start&&v.end<4102444800000,'Use a valid opening and closing date before 2100.')
   Object.assign(rules[k],{start:v.start,end:v.end})
  }
 }
 if(target==='global'){
  p.global=rules
  for(const f of ['pause','aiOff','playOff','registrationOff']){need(typeof q[f]==='boolean');p[f]=q[f]}
 }else{
  need(['students','groups','templates'].includes(target)&&ids.length>0)
  for(const id of ids){
   need(valid(id))
   if(target==='templates')need(id.length<=50&&(Object.hasOwn(p.templates,id)||Object.keys(p.templates).length<20))
   else need(children.some(c=>(target==='students'?c.id:c.group)===id))
   if(q.reset===true||!Object.keys(rules).length&&target!=='templates')delete p[target][id]
   else p[target][id]=rules
  }
 }
 p.rev++
 p.history.unshift({actor,at:Date.now(),target,ids,reset:!!q.reset,rev:p.rev,rules,flags:target==='global'?[p.pause,p.aiOff,p.playOff,p.registrationOff]:undefined})
 p.history.length=Math.min(p.history.length,60)
 need(Buffer.byteLength(JSON.stringify(p))<350000,'Access settings full. Clear obsolete overrides.')
 return p
}
async function manage(x,q,token){
 const {db}=require('./nine'),{store}=require('./desk')
 need(x.admin===true,'Administrator only')
 const s=await db(token,'get');need(s.admin===true,'Administrator only')
 const kids=s.children
 if(q.op==='save18'){edit(x.data,q,kids,x.email);await store(token,x)}
 const p=x.data.access18||{rev:0,global:{},groups:{},students:{},templates:{},history:[]}
 return {p,keys,kids:kids.map(c=>({id:c.id,name:c.name,group:c.group,active:!!c.active,studio:c.rules13?.studio!=='Block',effective:resolve(p,c.id,c.group)})),registration:require('./office').gate(x.data)}
}
function policy(ctx,q){
 if(ctx.admin)return
 need(ctx.access18&&typeof ctx.access18==='object','Check Version 18 SQL')
 const profiles=ctx.profiles?.[ctx.me]||{},ids=Object.keys(profiles)
 const id=q.student||ids[0]
 if(id)need(Object.hasOwn(profiles,id),'Choose a linked student')
 const access=key=>resolve(ctx.access18,key,ctx.groups18?.[key])
 const a=access(id)
 ctx.rules13={...ctx.rules13}
 for(const key of ids){
  const r=access(key),old={...ctx.rules13[key]}
  for(const k of ['Lesson','Homework','Exercise','engine','online','events'])if(r[k]!=='on'&&(!['foundations15','learn16'].includes(q.action)||k!=='Exercise'))old[k]='Block'
  if(r.progress!=='on')old.progress19='Block'
  ctx.rules13[key]=old
 }
 for(const k of ['online','events','engine'])if(ids.some(i=>ctx.rules13[i][k]==='Block'))a[k]='hidden'
 if(q.action==='ask')need(a.ai==='on'&&(q.tool!=='homework'||a.Homework==='on')&&(q.tool!=='skills'||a.progress==='on'),'AI access paused')
 if(['learn16','foundations15'].includes(q.action)&&!(q.op==='list'&&!q.student&&ids.length>1))need(a.learn==='on','Learning access paused')
 if(q.action==='class10')need(['Lesson','Exercise','Homework'].some(k=>a[k]==='on'),'Classroom paused')
 if(!['class10','learn16','foundations15','ask','leave'].includes(q.action))need([a.online,a.engine,a.Lesson,a.Exercise,a.ai].includes('on'),'Studio paused')
 if(ctx.access18.pause&&q.action!=='leave')need(false,'Academy paused')
 return a
}
function filter(result,a,q){
 if(!a||!result.out)return result
 const o=result.out
 o.a18=a
 if(o.allowed&&typeof o.allowed==='object')o.allowed.progress=a.progress==='on'
 if(o.aiAllowed!==undefined&&a.ai!=='on')o.aiAllowed=false
 if(o.teaching){
  if(a.ai!=='on')for(const k of ['coach','review','skills','lesson','exercise','homework','master'])o.teaching[k]=false
  if(a.Homework!=='on')o.teaching.homework=false
  if(a.progress!=='on')o.teaching.skills=false
 }
 if(o.p&&a.Homework!=='on')o.p={...o.p,work:null}
 if(o.lessons&&a.progress!=='on')o.lessons=o.lessons.map(l=>({...l,score:undefined,progress:l.progress?{i:l.progress.i}:undefined}))
 if(a.online!=='on'||a.events!=='on'&&o.room?.competition)o.room=null
 if(a.online!=='on'||a.events!=='on')o.cup=null
 if(o.history)o.history=o.history.filter(r=>a.online==='on'&&(!r.competition||a.events==='on'))
 if(a.Lesson!=='on'||a.Exercise!=='on')o.broadcast=null
 return result
}
module.exports={resolve,edit,manage,policy,filter,keys}
