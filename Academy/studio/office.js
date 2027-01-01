'use strict'
const {randomUUID,createHmac}=require('node:crypto')
const env=process.env
const list=[
 ['Chess discovery','西洋棋初體驗','40 min','Name the pieces and play a first mini-game.','認識棋子，玩一場迷你對局。'],
 ['Chess through English','用英語學西洋棋','80 min','Practise directions and give a partner clues.','練習方位，並用英語給同伴提示。'],
 ['Half-day workshop','半日工作坊','3 h','Rotate through team puzzles and short games.','分組挑戰棋題，輪流進行短局。'],
 ['Discovery day','西洋棋英語體驗日','5–6 h','Meet the pieces, try team challenges and play a friendly tournament.','認識棋子、合作解題，並參加友誼賽。'],
 ['Holiday camp','假期營隊','Custom · 可商議','Build a programme around your students and timetable.','依學生需求與學校時間規劃課程。'],
 ['Teacher introduction','教師研習','90 min','Try classroom activities you can teach without chess experience.','體驗無須棋藝基礎就能帶領的課堂活動。']
].map(([en,zh,time,body,cn],i)=>({id:'p'+i,en,zh,time,body,cn,on:true}))
const valid=(x,m='Review the form. 請檢查表單。')=>{if(!x)throw Object.assign(Error(m),{safe:true})}
const str=(v,n=120,optional=false)=>{valid(typeof v==='string'&&(optional||v.trim())&&v.length<=n&&!/[\u0000-\u0008\u000b-\u001f]/.test(v));return v.trim()}
const email=v=>{v=str(v,254).toLowerCase();valid(/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(v));return v}
const day=v=>{if(!v)return '';valid(/^\d{4}-\d\d-\d\d$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().startsWith(v));return v}
const today=()=>new Date(Date.now()+28800000).toISOString().slice(0,10)
const admins=x=>(x.staff||[]).filter(z=>z.active&&z.kind==='admin'&&z.email)
function config(d){
 return {mode:'Open',start:'',end:'',invites:'',group:'',cap:0,contact:true,school:true,trial:true,line:false,ack:false,dest:'',en:'Registration is paused. Please contact the coach.',zh:'報名暫停，請聯絡教練。',programmes:list,...d.office14}
}
async function effective(d){const mode=gate(d);return mode!=='Closed'&&await capacity(d)<=0?'Waiting':mode}
function gate(d,addr,date=today()){
 const c=config(d)
 if(d.access18?.registrationOff||d.form?.open===false||c.mode==='Closed')return 'Closed'
 if(c.mode==='Scheduled'&&(date<c.start||date>c.end))return 'Closed'
 if(c.mode==='Invite'&&addr!==undefined&&!c.invites.split('\n').includes(addr.toLowerCase()))return 'Closed'
 return c.mode
}
async function capacity(d){
 const c=config(d)
 if(!c.cap)return Infinity
 const s=await require('./nine').db(null,'get')
 return c.cap-s.children.filter(k=>k.active&&(!c.group||c.group===k.group)).length
}
async function registration(d,addr,count){
 const mode=gate(d,addr)
 valid(!['Closed','Waiting'].includes(mode),'Registration is paused or invitation only. 報名暫停或限受邀家庭。')
 valid(await capacity(d)>=count,'Places filled. Ask to join the waiting list. 名額已滿，請登記候補。')
}
function settings(x,b){
 valid(['Open','Closed','Waiting','Invite','Scheduled'].includes(b.mode))
 const c={mode:b.mode,start:day(b.start),end:day(b.end),cap:Number(b.cap),group:str(b.group,70,true),dest:str(b.dest,50,true),en:str(b.en,300),zh:str(b.zh,300)}
 valid(!c.dest||admins(x).some(a=>a.uid===c.dest),'Choose a verified administrator')
 valid(!c.school||b.programmes.some(p=>p.on),'Enable a programme or turn school visits off')
 valid(Number.isInteger(c.cap)&&c.cap>=0&&c.cap<=10000)
 valid(c.mode!=='Scheduled'||(c.start&&c.end&&c.start<=c.end),'Check opening dates')
 c.invites=str(b.invites,4000,true).split(/[\s,;]+/).filter(Boolean).map(email).join('\n')
 for(const k of ['contact','school','line','trial','ack'])c[k]=b[k]===true
 c.programmes=list.map(({id},i)=>{const p=b.programmes[i];return {id,on:p.on===true,en:str(p.en),zh:str(p.zh),body:str(p.body,400),cn:str(p.cn,400),time:str(p.time,50)}})
 return c
}
const states=['New','In progress','Waiting','Proposed','Confirmed','Completed','Resolved','Archived']
async function rpc(token,op,payload={}){
 const r=await fetch(env.SUPABASE_URL.replace(/\/$/,'')+'/rest/v1/rpc/yca18_office14',{method:'POST',headers:{apikey:env.SUPABASE_PUBLISHABLE_KEY,...(token?{Authorization:token}:{}),'Content-Type':'application/json'},body:JSON.stringify({secret_key:env.STUDIO_KEY,op,payload}),signal:AbortSignal.timeout(8000)})
 valid(r.ok,'Could not save or load. Check Version 14 SQL, request limits or refresh. 請稍後重試。')
 return r.json()
}
async function admin(token,x,q){
 valid(x.admin===true&&x.who&&!x.locked,'Administrator only')
 const d=x.data
 if(q.op==='settings14'||q.op==='toggle14'){
 valid(q.rev===x.rev,'Settings changed. Reload first.')
 const c=config(d)
 if(q.op==='settings14')d.office14=settings(x,q.value)
 else{
 valid(['open','school','contact','trial'].includes(q.key)&&typeof q.value==='boolean')
 if(q.key==='open'){
 if(!q.value){c.previous=c.mode;c.mode='Closed'}
 else c.mode=c.previous&&c.previous!=='Closed'?c.previous:'Open'
 }else c[q.key]=q.value
 d.office14=c
 }
 d.form={...require('./enrol').current(d),open:d.office14.mode!=='Closed'}
 d.log.unshift({actor:x.who,event:'Office settings · '+d.office14.mode,at:new Date().toISOString()});d.log=d.log.slice(0,300)
 await require('./desk').store(token,x)
 return {ok:true}
 }
 if(q.op==='update14'){
 valid(states.includes(q.status)&&Number.isInteger(q.rev)&&typeof q.id==='string')
 const result=await rpc(token,'edit',{id:q.id,rev:q.rev,status:q.status,plan:{date:day(q.date),follow:day(q.follow),price:str(q.price,70,true),notes:str(q.notes,2500,true),offer:str(q.offer,2000,true),feedback:str(q.feedback,1000,true)}})
 valid(result.saved,'Changed elsewhere. Refresh the inbox.');return result
 }
 valid(q.op==='office14')
 const c=config(d),rows=q.view==='controls'?[]:await rpc(token,q.view==='summary'?'summary':'list',{kind:q.view==='schools'?'school':'',skip:Number.isSafeInteger(q.skip)&&q.skip>0?q.skip:0})
 return {c,rev:x.rev,admins:admins(x).map(({uid,email})=>({uid,email})),more:rows.length>50,rows:q.view==='summary'?rows:rows.slice(0,50),pending:Object.values(d.apps).filter(a=>a.state==='pending').length,mode:await effective(d),ready:!!(env.DESK_SEND==='YES'&&env.VERCEL_ENV==='production'&&env.ACADEMY_FROM&&!env.ACADEMY_FROM.includes('resend.dev')&&env.RESEND_API_KEY&&admins(x).some(a=>a.uid===c.dest)),protected:!!(env.TURNSTILE_SITE_KEY&&env.TURNSTILE_SECRET_KEY)}
}
function parse(c,b){
 valid(b.privacy===true&&!b.website)
 const school=b.kind==='school'
 valid(({school:c.school,contact:c.contact,trial:c.trial,waiting:true})[b.kind]===true)
 const a={kind:b.kind,name:str(b.name,90),email:email(b.email),phone:str(b.phone,40,!school),language:b.language==='zh'?'zh':'en',message:str(b.message,1800,school),consent:true}
 if(!school)a.topic=str(b.topic,100)
 else{
 for(const k of ['school','city','role','grade','dates','level','equipment','accessibility','chess'])a[k]=str(b[k],200,['level','equipment','accessibility','chess'].includes(k))
 a.count=Number(b.count);valid(Number.isInteger(a.count)&&a.count>=1&&a.count<=10000)
 const p=c.programmes.find(z=>z.on&&z.id===b.programme);valid(p)
 a.programme=p.en+' · '+p.zh+' · '+p.time
 }
 return a
}
async function notify(x,c,a,id){
 const dest=admins(x).find(z=>z.uid===c.dest)?.email
 if(env.DESK_SEND!=='YES'||env.VERCEL_ENV!=='production')return {email:'Paused'}
 const result={}
 async function send(k,url,key,body){
 if(!key){result[k]='Missing configuration';return}
 try{const r=await fetch(url,{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json',...(k==='line'?{'X-Line-Retry-Key':id}:{'Idempotency-Key':id+'-'+k})},body:JSON.stringify(body),signal:AbortSignal.timeout(4500)})
 result[k]=r.ok?'Accepted':'Failed '+r.status}catch{result[k]='Unknown'}
 }
 const tasks=[],mail='https://api.resend.com/emails',link=(env.ACADEMY_URL||'').replace(/\/$/,'')+'/coach.html#20'
 const text='Yunlin Chess Academy · '+a.kind+'\n'+Object.entries(a).map(([k,v])=>k+' — '+v).join('\n')+'\n\n'+link
 if(dest&&env.ACADEMY_FROM)tasks.push(send('email',mail,env.RESEND_API_KEY,{from:env.ACADEMY_FROM,to:[dest],reply_to:a.email,subject:'Academy · New '+a.kind+' enquiry',text}))
 else result.email='Select verified recipient and sender'
 if(c.ack&&dest&&env.TURNSTILE_SITE_KEY&&env.ACADEMY_FROM&&env.TURNSTILE_SECRET_KEY)tasks.push(send('ack',mail,env.RESEND_API_KEY,{from:env.ACADEMY_FROM,to:[a.email],subject:'Yunlin Chess Academy · 收到您的訊息',text:'We received your enquiry. Dates are subject to confirmation.\n我們已收到您的訊息。活動日期需另行確認。'}))
 if(c.line&&env.ADMIN_LINE_ID)tasks.push(send('line','https://api.line.me/v2/bot/message/push',env.LINE_CHANNEL_ACCESS_TOKEN,{to:env.ADMIN_LINE_ID,messages:[{type:'text',text:'New '+a.kind+' enquiry · '+link}]}))
 await Promise.all(tasks);return result
}
async function publicForm(req,x){
 valid(!x.locked,'Temporarily unavailable')
 const c=config(x.data),key=env.TURNSTILE_SITE_KEY,secret=env.TURNSTILE_SECRET_KEY
 valid(!!key===!!secret,'Check verification settings')
 if(req.method==='GET')return {school:c.school,contact:c.contact,trial:c.trial,programmes:c.school?c.programmes.filter(p=>p.on):[],key,mode:await effective(x.data)}
 const b=req.body,a=parse(c,b)
 if(a.kind==='waiting')valid(await effective(x.data)==='Waiting')
 if(key){
 const res=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',body:new URLSearchParams({secret,response:str(b.captcha,2048)}),signal:AbortSignal.timeout(6500)})
 const answer=await res.json();valid(res.ok&&answer.success&&answer.action==='contact'&&answer.hostname===req.headers.host,'Repeat verification. 請重新驗證。')
 }
 const hash=v=>createHmac('sha256',env.STUDIO_KEY).update(v).digest('hex')
 const ip=req.headers['x-vercel-forwarded-for']||req.socket?.remoteAddress||'unknown'
 const id=randomUUID()
 const r=await rpc(null,'submit',{id,data:a,ip:hash(String(ip)),digest:hash(JSON.stringify(a)),addr:hash(a.email),rev:x.rev})
 valid(r.saved,'Already received or limit reached. Please wait. 已收到或請稍後再試。')
 const delivery=await notify(x,c,a,id)
 await rpc(null,'delivery',{id,delivery}).catch(()=>{})
 return {ok:true,ref:id.slice(0,8)}
}
module.exports={loadConfig:()=>rpc(null,'config'),effective,publicForm,admin,gate,config,registration,capacity,settings,parse,notify}
