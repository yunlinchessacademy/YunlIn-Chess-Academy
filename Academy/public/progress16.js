(function(P,book){
const check=(v,msg='Check settings')=>{if(!v)throw Error(msg)},has=(x,k)=>Object.hasOwn(x||{},k)
const pad=n=>String(n).padStart(2,'0')
const ids=Object.entries(book).flatMap(([k,a])=>a.map((_,i)=>k+'/'+pad(i+1)))
const keys=[...P.courses,...Object.keys(book),...ids]
const course=id=>id.split('/')[0],lesson=id=>id.split('/').slice(0,2).join('/')
const path=id=>[course(id),lesson(id),id]
const base=id=>book[lesson(id)][Number(id.split('/')[2])-1]
const sounds=['wood','tap','click','pop','crunch','crystal','candy','crown','bell','soft','win','trophy','quiet']
const events=['move','capture','reward','correct','retry','lesson','course','illegal']
const blank=()=>({done:{},unlock:[],allow:[],paused:false,last:'',work:null})
// Stable canonical order is independent of the coach's displayed order.
// Pack each best result into a single character once a student has many results.
const pack=p=>{
 if(Object.keys(p.done).length<65)return p
 return {...p,done:ids.map(k=>{let v=p.done[k];return !v?'.':v==='C'?'C':String.fromCharCode(256+parseInt(v)+(v.endsWith('H')?128:0))}).join('')}
}
const unpack=p=>{
 if(typeof p.done!=='string')return p
 const done={}
 for(let i=0;i<p.done.length;i++){
  const ch=p.done[i],v=ch.charCodeAt(0)-256
  if(ch!=='.')done[ids[i]]=ch==='C'?'C':String(v%128)+(v>=128?'H':'')
 }
 return {...p,done}
}
const initial=()=>({rev:1,enabled:true,strict:true,auto:true,hints:true,audio:true,extra:0,meta:{},edits:{},tones:{},order:{}})
const sorted=(cfg,k)=>cfg.order[k]||(!k?P.courses:P.courses.includes(k)?Object.keys(book).filter(s=>course(s)===k):ids.filter(s=>lesson(s)===k))
function sequence(cfg,c){return sorted(cfg,c).flatMap(l=>sorted(cfg,l)).filter(id=>!path(id).some(k=>cfg.meta[k]?.hidden))}
function options(cfg,id){return Object.assign({extra:cfg.extra},...path(id).map(k=>cfg.meta[k]||{}))}
function available(cfg,p,id){
 if(!cfg.enabled||p.paused||!ids.includes(id)||p.allow.length&&!p.allow.includes(course(id)))return false
 const a=sequence(cfg,course(id)),j=a.indexOf(id)
 const begin=Math.max(0,...p.unlock.filter(k=>course(k)===course(id)).map(k=>a.indexOf(k)))
 return j>=0&&(!cfg.strict||p.done[id]||j<=begin||a.slice(begin,j).every(k=>p.done[k]))
}
function run(ctx,q,allowed){
 const {state,me,admin,profiles,roster}=ctx
 const box=state.path16??={cfg:initial(),people:{}},cfg=box.cfg
 const people=admin?Object.entries(profiles||{}).flatMap(([uid,ps])=>Object.entries(ps).map(([sid,name])=>({key:uid+'/'+sid,name}))):[]
 const send=(out,save=false)=>{if(save)check(new TextEncoder().encode(JSON.stringify(box)).length<=550000,'Learning storage limit reached. Ask the owner.');return {out,save}}
 const guard=()=>check(admin,'Coach access required')
 const person=k=>unpack(box.people[k]||blank())
 const panel=()=>({admin:true,cfg,people:people.map(u=>({...u,p:person(u.key)}))})
 const {op,id}=q
 if(op==='list'&&admin){return send(panel())}
 if(['settings','meta','edit','control','order','tone'].includes(op)){
  guard();check(q.rev===cfg.rev,'Changes detected. Reload before editing.')
  const v=q.value
  if(op==='settings'){
   for(const k of ['enabled','strict','auto','audio','hints']){check(typeof v[k]==='boolean');cfg[k]=v[k]}
   check([0,1,2,3,100].includes(v.extra));cfg.extra=v.extra
  }else if(op==='order'){
   check(id===''||P.courses.includes(id)||has(book,id))
   const a=sorted(cfg,id);check(Array.isArray(v)&&v.length===a.length&&new Set(v).size===a.length&&v.every(k=>a.includes(k)));cfg.order[id]=v
  }else if(op==='tone'){
   check(id==='all'||P.courses.includes(id));const obj={}
   for(const k of events){const t=v[k];check(sounds.includes(t.name)&&Number.isInteger(t.volume)&&t.volume>=0&&t.volume<=100);obj[k]={name:t.name,volume:t.volume}}
   if(q.reset)delete cfg.tones[id];else cfg.tones[id]=obj
  }else if(op==='meta'){
   check(keys.includes(id));const o={}
   for(const k of ['name','zh','note','noteZh','reward'])if(v[k]){check(typeof v[k]==='string'&&v[k].length<=(k==='reward'?12:k.startsWith('note')?200:60));o[k]=v[k].trim()}
   if(v.hidden)o.hidden=true
   if(v.extra!=null){check(Number.isInteger(v.extra)&&v.extra>=0&&v.extra<=100);o.extra=v.extra}
   if(v.follow){check(P.courses.includes(id)&&P.courses.includes(v.follow)&&id!==v.follow);o.follow=v.follow}
   if(v.exam)o.exam=true
   cfg.meta[id]=o
  }else if(op==='edit'){
   check(ids.includes(id))
   if(q.reset)delete cfg.edits[id];else cfg.edits[id]=P.compile(course(id),v)
  }else{
   const k=q.key;check(people.some(u=>u.key===k),'Choose a student')
   const p=person(k)
   if(q.what==='reset'){p.done={};p.unlock=[];p.last=''}
   else if(q.what==='pause'){check(typeof v==='boolean');p.paused=v}
   else if(q.what==='allow'){check(Array.isArray(v)&&v.length<=10&&v.every(c=>P.courses.includes(c)));p.allow=v}
   else if(q.what==='clear')p.unlock=[]
   else{
    check(ids.includes(id))
    if(q.what==='open')p.unlock=[...new Set([...p.unlock,id])]
    else if(q.what==='pass')p.done[id]='C'
    else if(q.what==='revoke')delete p.done[id]
    else if(q.what==='assign'){
     check(!v||/^\d{4}-\d\d-\d\d$/.test(v));p.work={id,due:v||''};p.unlock=[...new Set([...p.unlock,id])]
    }else if(q.what==='remove')p.work=null
    else check(false)
   }
   box.people[k]=pack(p)
  }
  cfg.rev++;return send(panel(),true)
 }
 const mine=profiles?.[me]||{}
 check(!admin&&has(roster,me),'Active family membership required')
 if(op==='list'&&!q.student)return send({profiles:mine})
 check(typeof q.student==='string'&&has(mine,q.student),'Select your student')
 const key=me+'/'+q.student,p=person(key)
 const view=()=>({profiles:mine,cfg:{...cfg,edits:{}},p,allowed:!!(allowed&&cfg.enabled&&!p.paused)})
 if(op==='overview19'){
 check(allowed&&cfg.enabled&&!p.paused&&ctx.rules13?.[q.student]?.progress19!=='Block','Progress unavailable')
 const courses=sorted(cfg,'').filter(c=>!p.allow.length||p.allow.includes(c))
 const all=courses.flatMap(c=>sequence(cfg,c)),done=all.filter(k=>p.done[k]).length
 const order=p.last?[...all.filter(k=>course(k)===course(p.last)),...all]:all
 const next=order.find(k=>!p.done[k]&&available(cfg,p,k))
 return send({total:all.length,done,next:next||''})
 }
 if(op==='list')return send(view())
 check(allowed&&available(cfg,p,id),'This exercise is locked or paused.')
 const m=cfg.edits[id]||base(id)
 if(op==='start')return send({m,rev:cfg.rev})
 check(op==='finish'&&q.rev===cfg.rev,'Refresh this exercise before saving.')
 const policy=options(cfg,id),extra=policy.exam||q.exam?0:policy.extra
 check(!(policy.exam&&q.hint)&&P.passes(m,q.moves,extra),'Finish within the move target.')
 const record=String(q.moves.length)+(q.hint?'H':'')
 if(p.last===id&&p.done[id]===record)return send(view())
 if(!p.done[id]||parseInt(record)<parseInt(p.done[id])||parseInt(record)===parseInt(p.done[id])&&!q.hint)p.done[id]=record
 p.last=id;box.people[key]=pack(p)
 return send(view(),true)
}
const lib={pad,ids,keys,course,lesson,path,base,sounds,events,blank,initial,sorted,sequence,options,available,run}
if(typeof module!=='undefined')module.exports=lib;else window.Progress16=lib
})(...(typeof module!=='undefined'?[require('./path16'),require('./course16')]:[Path16,Book16]))
