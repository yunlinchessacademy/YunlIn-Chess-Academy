'use strict'
const F=require('../public/foundations-rules')
const check=(x,msg='Action unavailable')=>{if(!x)throw Error(msg)}
const own=(o,k)=>Object.hasOwn(o||{},k)
const clean=x=>typeof x==='string'&&x.trim().length>0&&x.length<=60
const defaults=()=>({enabled:true,sound:true,hints:true,strict:true,custom:{},worlds:F.worlds.map(({id,name,reward,story})=>({id,name,reward,story})),revision:0})
const empty=()=>({done:{},override:0,paused:false})
const first=p=>F.ids.findIndex(x=>!own(p.done,x))
function opened(p,i,cfg){const f=first(p);return !cfg.strict||f===-1||i<=Math.max(f,p.override||0)||own(p.done,F.ids[i])}
function lesson(cfg,id,variant){return cfg.custom?.[id+'/'+variant]||F.make(F.parse(id).world,F.parse(id).stage,variant)}
function runFoundation(ctx,q,permissions){
 const {state:s,me,admin,roster,profiles:all}=ctx
 const profiles=all?.[me]||{}, users=Object.entries(all||{}).flatMap(([uid,ps])=>Object.entries(ps).map(([sid,name])=>({key:uid+'/'+sid,name})))
 const box=s.foundations15??={config:defaults(),records:{}}
 const config=box.config,records=box.records
 const out=(value,save=false)=>{if(save)check(Buffer.byteLength(JSON.stringify(box))<=450000,'Learning storage full. Contact the coach.');return {out:value,save}}
 const member=()=>{check(!admin&&own(roster,me)&&own(profiles,q.student),'Choose an active student profile');return me+'/'+q.student}
 const get=k=>records[k]||empty()
 const record=k=>records[k]??=empty()
 const {custom,...studentConfig}=config
 const summary=p=>({done:p.done,override:p.override,paused:p.paused})
 const view=k=>({admin:false,profiles,student:q.student,config:studentConfig,progress:summary(get(k)),available:F.ids.filter((_,i)=>opened(get(k),i,config)),allowed:permissions.allowed&&config.enabled&&!get(k).paused})
 const teacher=()=>{check(admin,'Administrator only');return {admin:true,config,students:users.map(u=>({...u,completed:Object.keys(get(u.key).done).length,paused:get(u.key).paused,override:get(u.key).override})),ids:F.ids}}
 if(q.op==='admin'){
  check(admin,'Administrator only');return out(teacher())
 }
 if(q.op==='settings'){
  check(admin&&q.revision===config.revision,'Settings changed. Refresh first.')
  const c=q.config
  check(c&&['enabled','sound','hints','strict'].every(k=>typeof c[k]==='boolean')&&Array.isArray(c.worlds)&&c.worlds.length===F.worlds.length,'Check settings')
  const worlds=F.worlds.map((w,i)=>{const n=c.worlds[i];check(n?.id===w.id&&clean(n.name)&&clean(n.reward)&&n.reward.length<=12&&clean(n.story),'Check world name, reward and mission');return {id:w.id,name:n.name.trim(),reward:n.reward.trim(),story:n.story.trim()}})
  box.config={custom:config.custom||{},enabled:c.enabled,sound:c.sound,hints:c.hints,strict:c.strict,worlds,revision:config.revision+1}
  return out({ok:true},true)
 }
 if(q.op==='editMission'){
  check(admin&&q.revision===config.revision,'Administrator only or settings changed. Refresh.')
  check(F.ids.includes(q.id)&&[0,1].includes(q.variant),'Choose stage and mission.')
  const key=q.id+'/'+q.variant
  config.custom??={}
  if(q.reset===true)delete config.custom[key]
  else config.custom[key]=F.validateCustom(q.id,q.variant,q.mission)
  config.revision++
  return out({ok:true},true)
 }
 if(q.op==='student'){
  check(admin,'Administrator only');check(users.some(u=>u.key===q.profile),'Choose a student')
  return out({progress:summary(get(q.profile))})
 }
 if(q.op==='control'){
  check(admin,'Administrator only');check(users.some(u=>u.key===q.profile),'Choose a student')
  const p=record(q.profile)
  if(q.do==='reset'){records[q.profile]={...empty(),paused:p.paused}}
  else if(q.do==='pause'){check(typeof q.paused==='boolean');p.paused=q.paused}
  else if(q.do==='unlock'){check(Number.isInteger(q.stage)&&q.stage>=0&&q.stage<F.ids.length);p.override=q.stage}
  else if(q.do==='validate'){check(F.ids.includes(q.id));p.done[q.id]={coach:true}}
  else if(q.do==='revoke'){check(F.ids.includes(q.id));delete p.done[q.id]}
  else check(false,'Unknown action')
  return out({ok:true},true)
 }
 if(admin&&q.op==='preview')return out({admin:true,config,available:F.ids,progress:empty(),allowed:true})
 if(q.op==='list'&&!q.student){
  check(admin||own(roster,me),'Active membership required')
  return out(admin?teacher():{admin:false,profiles,config:studentConfig,allowed:false})
 }
 const key=member(),p=get(key)
 if(q.op==='list')return out(view(key))
 check(config.enabled&&permissions.allowed&&!p.paused,'Learning is paused. Contact your coach.')
 const i=F.ids.indexOf(q.id);check(i>=0&&opened(p,i,config),'Complete the previous stage first.')
 if(q.op==='start')return out({id:q.id,revision:config.revision,missions:[lesson(config,q.id,0),lesson(config,q.id,1)]})
 if(q.op==='complete'){
  check(q.revision===config.revision,'Settings changed. Restart this stage.')
  check(Array.isArray(q.trails)&&q.trails.length===2&&q.trails.every((t,v)=>F.verify(lesson(config,q.id,v),t)),'Both missions must be solved legally.')
  const r=record(key);const previous=r.done[q.id]
  // Do not add counts for repeated/retried submissions. Only verified completion is authoritative.
  if(!previous)r.done[q.id]={moves:q.trails.reduce((n,t)=>n+t.length,0)}
  return out(view(key),!previous)
 }
 check(false,'Unknown learning action')
}
module.exports={runFoundation,opened}
