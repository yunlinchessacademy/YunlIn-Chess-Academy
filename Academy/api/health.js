'use strict'
const {db,defaults,jobs,message}=require('../studio/nine')
const env=process.env
async function check(url,secret,inspect=()=> 'Connected',data){
 if(!secret)return 'Missing credential'
 try{
 const r=await fetch(url,{method:data?'POST':'GET',headers:{Authorization:'Bearer '+secret,'Content-Type':'application/json'},body:data?JSON.stringify(data):undefined,redirect:'error',signal:AbortSignal.timeout(4800)})
 if(!r.ok)return 'Check provider · HTTP '+r.status
 return inspect(await r.json())
 }catch{return 'Unavailable · try later'}
}
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','private, no-store')
 const fail=(status,error)=>res.status(status).json({error})
 if(req.method!=='POST'||!req.headers.authorization?.startsWith('Bearer ')||!req.headers['content-type']?.startsWith('application/json'))return fail(401,'Sign in')
 try{
 const s=await db(req.headers.authorization,'get')
 if(!s.who||s.admin!==true)return fail(403,'Administrator only')
 const cfg={...defaults,...s.settings},line=env.LINE_CHANNEL_ACCESS_TOKEN,base='https://api.line.me/v2/bot/',mail=env.RESEND_API_KEY
 const live=env.VERCEL_ENV==='production',url=(env.ACADEMY_URL||'').replace(/\/$/,'')
 const mode=req.body?.mode
 if(mode==='line'||mode==='email'){
 if(!live||s.locked||req.body.confirm!==true)return fail(409,'Use production and confirm your test.')
 const text='Yunlin Chess Academy · Administrator delivery test · 管理員測試'
 if(mode==='line'&&/^U[0-9a-f]{32}$/i.test(env.ADMIN_LINE_ID||''))return res.json({result:await check(base+'message/push',line,()=> 'Accepted by LINE. Check your inbox.',{to:env.ADMIN_LINE_ID,messages:[{type:'text',text}]})})
 if(mode==='email'&&env.ACADEMY_FROM&&env.ADMIN_TEST_EMAIL)return res.json({result:await check('https://api.resend.com/emails',mail,()=> 'Accepted by Resend. Check your inbox.',{from:env.ACADEMY_FROM,to:[env.ADMIN_TEST_EMAIL],subject:text,text})})
 return fail(409,'Set the private admin test destination first.')
 }
 const rows=s.children.map(c=>{
 const d=c.meta||{},linked=!!c.uid&&c.uid===d.guardian,a=c.summary||{}
 return {name:c.name,group:c.group,active:c.active,mode:c.mode,linked:!!c.uid,left:a.left,paid:a.paid,due:a.due,used:a.used,channel:linked?d.channel||'off':'off',line:linked&&!!d.lineId,hold:!!d.hold,pending:jobs(c,d,cfg,s.now).map(x=>x.channel),kb:Math.ceil((c.size||0)/1024)}
 })
 const sent=s.children.flatMap(c=>(c.meta?.sent||[]).map(r=>({name:c.name,at:r.at,channel:r.key?.split('/').pop(),status:r.status}))).sort((a,b)=>Date.parse(b.at)-Date.parse(a.at)).slice(0,40)
 const yn=v=>v?'On':'Off'
 const info={'Studio 11 · database':'Connected as administrator','Website address':/^https:\/\/[a-zA-Z0-9.-]+$/.test(url)?url:'Check ACADEMY_URL','Schedule · 19:00 Taiwan':live&&env.CRON_SECRET&&env.SEND_REMINDERS==='YES'&&cfg.enabled&&!s.locked?'Enabled · execution unverified':'Paused or missing setup','Production':yn(live),'SEND_REMINDERS':yn(env.SEND_REMINDERS==='YES'),'Cron secret present':yn(env.CRON_SECRET),'Reminders':yn(cfg.enabled),'Safety lock':yn(s.locked),'LINE delivery switch':yn(cfg.line),'LINE webhook secret present':yn(env.LINE_CHANNEL_SECRET),'Email delivery switch':yn(cfg.email),'Email sender set':yn(env.ACADEMY_FROM),'Session limits':yn(cfg.single),'One class left':yn(cfg.steps.includes(-1)),'Package finished':yn(cfg.steps.includes(0)),'Payment receipts':yn(cfg.receipts)}
 if(mode==='check'){
 const tests={'LINE credentials':check(base+'info',line),'LINE webhook':check(base+'channel/webhook/endpoint',line,d=>d.active&&d.endpoint===url+'/api/link'?'Enabled · URL matches':'Check webhook URL or activation'),'LINE monthly usage':check(base+'message/quota/consumption',line,d=>String(d.totalUsage)+' messages'),'LINE allowance':check(base+'message/quota',line,d=>String(d.value??d.type)),'Resend domain list':check('https://api.resend.com/domains',mail,()=> 'Readable · delivery untested'),'OpenAI model access':env.OPENAI_MODEL?check('https://api.openai.com/v1/models/'+encodeURIComponent(env.OPENAI_MODEL),env.OPENAI_API_KEY):'Model missing'}
 await Promise.all(Object.keys(tests).map(async k=>{info[k]=await tests[k]}))
 }
 return res.json({info,rows,sent,preview:[0,1,6].map(i=>message(cfg,{lang:'both'},i)),time:s.now})
 }catch{return fail(503,'Verify your admin session and Studio 9 database settings.')}
}
