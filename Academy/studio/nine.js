'use strict'
const {randomUUID,randomBytes}=require('node:crypto')
const {Chess}=require('../public/rules')
const defaults={enabled:false,email:false,line:false,steps:[-1,0,3,7],price:1200,games:30,studies:3,kb:1024,daily:5,single:false,templates:{
 en:['One class remains.','Your class package is complete.','Would you like to continue?','Final renewal reminder.','Eight classes cost NT$ {price}. Open your private family page to respond.','Your teacher has shared a learning report.','A payment has been recorded. Please check your family account.'],
 zh:['課程還剩最後一堂。','本期課程已結束。','請問您是否希望繼續上課？','最後一次續課提醒。','八堂課費用為新臺幣 {price} 元。請登入家庭專區回覆。','老師已分享學習報告。','已登記您的付款，請登入家庭專區確認。']}}
function need(ok,msg='Check the information and try again'){if(!ok)throw Object.assign(Error(msg),{safe:true})}
function num(n,max){need(Number.isSafeInteger(n)&&n>=0&&n<=max);return n}
function str(v,n=120){need(typeof v==='string'&&v.length<=n);return v.trim()}
const caps=(o)=>({games:num(o.games,200),studies:num(o.studies,100),kb:num(o.kb,1800),daily:num(o.daily,200)})
const limits=(cfg,doc)=>caps({...defaults,...cfg,...doc.limits})
const date=t=>Math.floor((Date.parse(t)+28800000)/86400000)
function due(c,d,settings,now){
 let a=c.summary||{},delta=date(now)-date(c.since)
 if(['Lifetime','Complimentary','Paused','Calendar','Limited','Grant'].includes(c.mode)||!c.since||d.optin&&Date.parse(c.since)<Date.parse(d.optin)||!c.uid||c.mode==='Suspended'||d.hold||d.guardian!==c.uid||a.due!==0||a.used<1||d.replyCycle===c.cycle&&['Pause','Stop','Contact','Renew','Reported'].includes(d.reply))return null
 if(a.left===2&&delta<=1&&settings.steps.includes(-2))return -2
 if(a.left===1&&delta<=1&&settings.steps.includes(-1))return -1
 if(a.left!==0||delta>8)return null
 return [7,3,0].find(x=>settings.steps.includes(x)&&x<=delta)??null
}
function jobs(c,d,g,now){
 if(!g.enabled||g.enabledAt&&Date.parse(now)<Date.parse(g.enabledAt)||!c.uid||d.guardian!==c.uid||!c.email||d.hold||c.mode==='Suspended')return []
 let channels=['email','line'].filter(k=>g[k]&&(d.channel===k||d.channel==='both')&&(k!=='line'||d.lineId))
 let n=g.enabledAt&&Date.parse(c.since)<Date.parse(g.enabledAt)?null:due(c,d,g,now),items=[]
 const end=c.until13&&Date.parse(c.until13+'T16:00:00Z')
 if(end&&Date.parse(now)>=end&&['Automatic','Calendar'].includes(c.mode||'Automatic')&&c.summary.left>0){
  n=null
  if(g.steps.includes(-3)&&date(now)-date(new Date(end).toISOString())===0&&end>=Math.max(Date.parse(d.optin)||0,Date.parse(g.enabledAt)||0,Date.parse(g.dateOn13)||0)&&!(d.replyCycle===c.cycle&&['Stop','Pause','Contact','Renew','Reported'].includes(d.reply)))items.push({id:'expiry/'+c.until13,i:8})
 }
 if(g.receipts&&c.paidAt&&date(now)-date(c.paidAt)<=1&&Date.parse(c.paidAt)>=Math.max(Date.parse(d.optin)||0,Date.parse(g.enabledAt)||0))items.push({id:c.paidAt,i:6})
 if(n!==null)items.push({id:c.cycle+'/'+n,i:n===-2?7:[-1,0,3,7].indexOf(n)})
 for(let r of d.reports||[])if(r.notify&&(!g.enabledAt||Date.parse(r.at)>=Date.parse(g.enabledAt))&&r.guardian===c.uid&&r.end<=c.summary.used&&date(now)-date(r.at)<8)items.push({id:r.id,i:5})
 return items.flatMap(t=>channels.map(channel=>({...t,channel,key:t.id+'/'+channel}))).filter(j=>!d.sent?.some(s=>s.key===j.key))
}
function message(g,d,i){
 return (d.lang==='both'?['zh','en']:[d.lang||'zh']).map(lang=>{
 let a=g.templates[lang];return ((a[i]||(i===7?(lang==='zh'?'課程還剩兩堂。':'Two classes remain.') :i===8?(lang==='zh'?'會籍已到期。請聯絡教練續課。':'Membership expired. Contact your coach to renew.') :''))+(i===5||i===6||i===8?'':' '+a[4])).replaceAll('{price}',String(d.price??g.price))
 }).join('\n')
}
function draft(records,end){
 const rows=records.slice(end-8,end),scores=[]
 for(let r of rows)if(r.present||r.status==='Present')for(let [i,k] of (r.skills||[]).entries())if(Number.isInteger(r.scores?.[i])&&r.scores[i]>=0)scores.push([k,r.scores[i]])
 return ['Learning report · 學習報告 '+(end-7)+'–'+end,'Attendance · 出席 '+rows.filter(r=>r.present||r.status==='Present').length+'/8',...rows.map(r=>r.date+' · '+r.title+' · '+(r.status||(r.present?'Present':'Absent'))),'Skills · 技能',...scores.map(([s,n])=>s+'   '+n+'/4'),'Teacher feedback · 教師回饋','Next steps · 下期目標'].join('\n')
}
function board(x){
 const g=new Chess(),fen=str(x.fen,110);need(require("../public/fen")(fen)&&g.load(fen)&&fen.split(' ')[0].match(/K/g)?.length===1&&fen.split(' ')[0].match(/k/g)?.length===1)
 need(Array.isArray(x.moves)&&x.moves.length<=500&&Array.isArray(x.art)&&x.art.length<=50)
 const moves=x.moves.map(m=>{let a=g.move(str(m,16));need(a);return a.san})
 const art=x.art.map(m=>{need(/^[a-h][1-8]$/.test(m.a)&&/^[a-h][1-8]$/.test(m.b)&&['arrow','ring','box','cross','square','line'].includes(m.t)&&['green','red','gold','blue'].includes(m.c));return {a:m.a,b:m.b,c:m.c,t:m.t}})
 return {fen,moves,art,name:str(x.name,80),note:str(x.note||'',1500)}
}
async function db(token,op,payload={}){
 const {SUPABASE_URL:url,SUPABASE_PUBLISHABLE_KEY:apikey,STUDIO_KEY:secret_key}=process.env
 need(url&&apikey&&secret_key,'Check the Academy server settings')
 const r=await fetch(url+'/rest/v1/rpc/yca18_nine',{method:'POST',headers:{apikey,...(token?{Authorization:token}:{}),'Content-Type':'application/json'},body:JSON.stringify({op,payload,secret_key}),signal:AbortSignal.timeout(9000)})
 need(r.ok,r.status===401?'Sign in again':'Check the Version 9 SQL installation and account permissions')
 return r.json()
}
function put(ctx,c,doc,action,token){
 return db(token,'put',{key:c?'s/'+c.id:'settings',sid:c?.id,config:ctx.config,register:ctx.register,rev:c?c.rev:ctx.config,doc,action})
}
function ownDoc(s,c){
 let d=s.doc
 if(d.guardian!==c.uid){
 d={limits:d.limits,hold:d.hold,price:d.price,guardian:c.uid,files:d.files||[],reports:d.reports||[],sent:d.sent||[]}
 }
 return d
}
function state(s,c,d){
 const g={...defaults,...s.settings},mine=c&&d.guardian===c.uid
 if(!c)return {admin:s.admin,children:s.children.map(a=>({id:a.id,name:a.name,left:a.summary?.left,group:a.group,...(s.admin?{uid:a.uid,pending:Math.max(0,Math.floor(a.summary?.used/8)-(a.reportsDone||0)),size:a.size,used:a.summary?.used,reply:a.meta.guardian===a.uid&&a.meta.replyCycle===a.cycle?a.meta.reply:'',hold:a.meta.hold,linked:!!a.uid}: {})})),...(s.admin?{config:s.config,settings:g,events:s.events||[],locked:s.locked}: {})}
 const completed=Math.floor(c.summary.used/8)*8,end=Math.min(completed,120*8)
 const periods=s.admin?Array.from({length:Math.floor(end/8)},(_,i)=>end-8*i).map(n=>({end:n,text:draft(s.records,n),done:d.reports?.some(r=>r.end===n&&r.guardian===c.uid)||false})):[]
 return {admin:s.admin,name:c.name,id:c.id,rev:c.rev,register:s.register,active:c.active,summary:c.summary,channel:d.channel||'off',lang:d.lang||'zh',linked:!!d.lineId,reply:d.replyCycle===c.cycle?d.reply||'':'',price:d.price??g.price,limits:limits(g,d),files:(d.files||[]).filter(x=>s.admin||c.active&&c.rules13?.studio!=='Block'&&c.rules13?.[x.kind==='studies'?'studies':'games']!=='Block'&&x.guardian===c.uid),reports:(d.reports||[]).filter(x=>s.admin||x.guardian===c.uid&&x.end<=c.summary.used),
 ...(s.admin?{uid:c.uid,size:c.size,custom:!!d.limits,hold:!!d.hold,end,periods,ack:d.ack,proof:d.proof,step:due(c,d,g,s.now),queued:jobs(c,d,g,s.now),sent:d.sent||[],sessions:g.sessions?.[c.uid]||1,preview:g.templates.en.map((_,i)=>message(g,d,i))}: {})}
}
async function operate(token,q){
 need(/^Bearer [^ ]+$/.test(token||''),'Sign in first')
 const sid=q.sid?str(q.sid):undefined,s=await db(token,'get',{sid})
 need(s.who,'Sign in again')
 const c=sid?s.children[0]:null
 need(!sid||c&&c.id===sid,'This profile is unavailable')
 let d=c?ownDoc(s,c):s.settings,g={...defaults,...s.settings},out={},a=q.action
 if(!s.admin){
 const access=k=>require('./access18').resolve(s.access18,k.id,k.group)
 if(!c&&a==='get'){
 const result=state(s,c,d)
 result.children=result.children.flatMap(k=>{
 const x=access(k)
 if(![x.line,x.payments,x.reports].includes('on'))return []
 if(x.payments!=='on')delete k.left
 return [k]
 })
 return result
 }
 if(c){
 const x=access(c)
 if(a==='get'){
 const r=state(s,c,d)
 if(x.payments!=='on'){delete r.summary;delete r.price;delete r.reply}
 if(x.line!=='on'){delete r.linked;r.channel=r.channel==='both'?'email':r.channel==='line'?'off':r.channel}
 if(x.reports!=='on')r.reports=[]
 if(s.access18?.pause)need(false,'Academy paused')
 r.a18=x
 return r
 }
 if(a==='reply')need(x.payments==='on','Renewals paused')
 if(a==='pair'||a==='prefs'&&['line','both'].includes(q.channel))need(x.line==='on','LINE paused')
 if(s.access18?.pause)need(false,'Academy paused')
 }
 }
 if(a==='get')return state(s,c,d)
 if(!c){
 need(s.admin&&s.config===q.rev,'Reload the settings')
 if(a==='settings'){
 need(Array.isArray(q.steps)&&q.steps.every(n=>[-3,-2,-1,0,3,7].includes(n)))
 let templates={}
 for(let l of ['en','zh']){need([7,8,9].includes(q.templates[l].length));templates[l]=q.templates[l].map(t=>str(t,260))}
 if(q.steps.includes(-3)&&!g.steps.includes(-3))d.dateOn13=s.now
 if(q.enabled&&!g.enabled)d.enabledAt=s.now;Object.assign(d,caps(q),{receipts:q.receipts===true,enabled:q.enabled===true,email:q.email===true,line:q.line===true,single:q.single===true,price:num(q.price,100000),steps:q.steps,templates})
 }else{
 need(s.children.some(x=>x.uid&&x.uid===q.uid)&&q.uid!==s.who)
 if(a==='revoke'){d.revoked??={};d.revoked[q.uid]=s.now}
 else {need(a==='sessions'&&num(q.count,4)>0);d.sessions??={};d.sessions[q.uid]=q.count}
 }
 }else{
 need(c.rev===q.rev&&(a==='autosave'||q.register===s.register),'Records changed. Refresh before saving.')
 if(a==='prefs'){
 need(!s.admin&&['off','email','line','both'].includes(q.channel)&&['en','zh','both'].includes(q.lang))
 if(d.channel==='off'||!d.channel)d.optin=s.now;d.channel=q.channel;d.lang=q.lang
 if(q.unlink){delete d.lineId;delete d.code}
 }else if(a==='pair'){
 need(!s.admin);out.code=d.code=randomBytes(12).toString('hex');d.expires=Date.now()+600000
 }else if(a==='reply'){
 need(!s.admin&&['Pause','Stop','Contact','Renew','Received','Reported'].includes(q.value))
 if(q.value==='Received'){d.ack=s.now;out.received=true}else {if(q.value==='Reported'){d.proof=str(q.proof,140);need(d.proof.length>=5)}
 d.reply=q.value;d.replyCycle=c.cycle;d.replyAt=s.now}
 }else if(a==='save'||a==='autosave'){
 need(c.active||s.admin,'Active membership required')
 let v=limits(g,d),kind=a==='autosave'?'resume':q.kind
 need(['resume','games','studies'].includes(kind))
 need(s.admin||c.rules13?.studio!=='Block'&&c.rules13?.[kind==='studies'?'studies':'games']!=='Block','Storage permission off')
 d.files??=[]
 const item={...board(q.file),kind,id:randomUUID(),at:s.now,guardian:c.uid}
 if(kind==='resume'){need(v.games>0);d.files=d.files.filter(x=>x.kind!=='resume'||x.protected)}
 else need(d.files.filter(x=>x.kind===kind).length<v[kind],'Limit reached. Ask your teacher to increase it.')
 d.files.unshift(item);need(Buffer.byteLength(JSON.stringify(d.files))<=v.kb*1024,'Storage full. Ask your teacher.')
 }else{
 need(s.admin,'Administrator only')
 if(a==='limits'){d.hold=!!q.hold;d.price=num(q.price,100000);d.limits=q.custom?caps(q):undefined}
 else if(a==='clean'){
 need(Array.isArray(q.ids)&&q.ids.length);d.files=(d.files||[]).filter(f=>!q.ids.includes(f.id)||f.protected)
 }else if(a==='protect'){let f=d.files.find(f=>f.id===q.id);need(f);if(f.kind==='resume'){f.kind='games';f.name='Protected practice'}f.protected=!f.protected}
 else if(a==='resetReply'){delete d.reply;delete d.proof;delete d.replyCycle}
 else if(a==='report'){
 need(c.uid&&Number.isSafeInteger(q.end)&&q.end>0&&q.end%8===0&&q.end<=c.summary.used&&s.records.length===c.summary.used,'Confirm attendance and guardian link first')
 let body=str(q.body,6000);need(body.length>10)
 d.reports??=[];let old=d.reports.find(r=>r.end===q.end&&r.guardian===c.uid)
 d.reportPending=s.now; if(old){old.body=body;old.notify=!!q.notify;if(q.notify){old.id=randomUUID();old.at=s.now}}
 else{need(d.reports.length<120,'Archive reports before adding more');d.reports.unshift({id:randomUUID(),end:q.end,body,notify:!!q.notify,guardian:c.uid,at:s.now})}
 }else need(false)
 }
 }
 const r=await put(s,c,d,a+(a==='clean'?' '+q.ids.length:''),token)
 need(!r.conflict,'Records changed. Refresh and retry.')
 return {...out,rev:r.rev}
}
module.exports={operate,db,put,ownDoc,defaults,jobs,message,need,due,draft,board,state}
