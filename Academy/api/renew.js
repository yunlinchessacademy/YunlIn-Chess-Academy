const {db,put,defaults,jobs,message,ownDoc}=require('../studio/nine')
const {randomUUID}=require('node:crypto')
async function send(j,c,d,g,id){
 const env=process.env
 if(!/^https:\/\/[a-zA-Z0-9.-]+\/?$/.test(env.ACADEMY_URL||''))return 'Missing website URL'
 const text='Yunlin Chess Academy · 雲林西洋棋學院\n'+message(g,d,j.i)+'\n'+env.ACADEMY_URL.replace(/\/$/,'')+'/family.html'
 let email=j.channel==='email',secret=email?env.RESEND_API_KEY:env.LINE_CHANNEL_ACCESS_TOKEN
 if(!secret||email&&!env.ACADEMY_FROM)return 'Missing sender settings'
 const r=await fetch(email?'https://api.resend.com/emails':'https://api.line.me/v2/bot/message/push',{method:'POST',signal:AbortSignal.timeout(5500),headers:{Authorization:'Bearer '+secret,'Content-Type':'application/json',[email?'Idempotency-Key':'X-Line-Retry-Key']:id},body:JSON.stringify(email?{from:env.ACADEMY_FROM,to:[c.email],subject:'Yunlin Chess Academy · 雲林西洋棋學院',text}:{to:d.lineId,messages:[{type:'text',text}]})})
 return r.ok?'Accepted':'Check provider '+r.status
}
function permitted18(s,c,j){
 const x=require('../studio/access18').resolve(s.access18,c.id,c.group)
 return (j.channel!=='line'||x.line==='on')&&(j.i===5?x.reports:x.payments)==='on'
}
async function processOne(sid){
 let s=await db(null,'get',{sid}),c=s.children[0]
 if(!c||s.locked)return false
 let d=ownDoc(s,c),g={...defaults,...s.settings},j=jobs(c,d,g,s.now).find(item=>permitted18(s,c,item))
 if(!j)return false
 const id=randomUUID()
 d.sent=[{key:j.key,at:s.now,id,status:'Pending verification'},...(d.sent||[])].slice(0,80)
 if((await put(s,c,d,'Reserve '+j.channel)).conflict)return false
 let current=await db(null,'get',{sid}),child=current.children[0]
 if(!child)return false
 let record=current.doc.sent?.find(x=>x.id===id)
 if(!record)return false
 let valid=permitted18(current,child,j)&&!current.locked&&current.register===s.register&&current.config===s.config&&child.rev===c.rev+1&&child.uid===c.uid&&child.email===c.email
 if(valid){
 const desk=await require('../studio/desk').store(null)
 const app=desk.data.apps[c.uid]
 valid=app?.state==='approved'&&app.email===c.email?.toLowerCase()
 }
 let status=valid?await send(j,c,d,g,id).catch(()=>'Unknown · check provider'):'Cancelled · verify manually'
 for(let i=0;i<3;i++){
 let ctx=await db(null,'get',{sid}),row=ctx.doc.sent?.find(x=>x.id===id)
 if(!row)break
 row.status=status
 if(!(await put(ctx,ctx.children[0],ctx.doc,status)).conflict)break
 }
 return true
}
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 if(req.method!=='GET'||!process.env.CRON_SECRET||req.headers.authorization!=='Bearer '+process.env.CRON_SECRET)return res.status(401).end()
 if(process.env.VERCEL_ENV!=='production'||process.env.SEND_REMINDERS!=='YES')return res.json({paused:true})
 const h=(new Date().getUTCHours()+8)%24
 if(h<8||h>=21)return res.json({quiet:true})
 if(process.env.DESK_SEND==='YES')await require('../studio/desk').sync(null)
 let s=await db(null,'get'),g={...defaults,...s.settings},sent=0,start=Date.now()
 if(!s.locked&&g.enabled)for(let c of s.children){
 if(Date.now()-start>43000)break
 if(!c.meta.channel||c.meta.channel==='off'||(!jobs(c,c.meta,g,s.now).length&&!(c.meta.reportPending&&Date.parse(s.now)-Date.parse(c.meta.reportPending)<8*86400000)))continue
 for(let i=0;i<4&&Date.now()-start<43000;i++){
 if(!await processOne(c.id))break
 sent++
 }
 }
 let desk=null;if(process.env.DESK_SEND==='YES'&&Date.now()-start<32000)desk=await require('../studio/desk').drain(11000);return res.json({processed:sent,desk})
}
module.exports.processOne=processOne
