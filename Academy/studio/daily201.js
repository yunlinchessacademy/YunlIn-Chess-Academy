'use strict'
const {randomUUID,createHmac}=require('node:crypto')
const db=require('./metrics20')
module.exports=async(req,res,snapshot)=>{
 const {daily:op,id}=req.body
 if(!['status','start','finish'].includes(op)||!req.headers['content-type']?.startsWith('application/json')||req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin')return res.status(400).end()
 try{
 const {data:{theme:h}}=await snapshot()
 if(h.demo19==='Hide'||h.load19==='Light'||h.service19==='Maintenance')return res.status(403).end()
 const key=process.env.CHALLENGE_STATS_KEY
 if(!key)throw Error()
 const sign=x=>createHmac('sha256',key).update(x).digest('hex')
 const cookie=req.headers.cookie?.match(/(?:^|; *)__Host-yca201=([a-f0-9-]{36})\.([a-f0-9]{64})(?:;|$)/)
 let browser=cookie?.[1]
 if(!browser||sign('cookie:'+browser)!==cookie[2]){
 if(op!=='status')return res.status(428).end()
 browser=randomUUID()
 res.setHeader('Set-Cookie','__Host-yca201='+browser+'.'+sign('cookie:'+browser)+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=172800')
 }
 const day=new Date(Date.now()+28800000).toISOString().slice(0,10)
 if(op!=='status'&&(typeof id!=='string'||!/^([1-9]\d{0,2}|C\d{13})$/.test(id)))return res.status(400).end()
 if(op==='start'){
 const p=h.items20?.[id],l=p?p.l:[100,200,300,400,475,500].findIndex(x=>x>=+id)
 if(p?.hidden||l<0||h['level20'+l]==='No'||p?.start>day||p?.end&&p.end<day)return res.status(400).end()
 }
 let cap=h.restrict201==='Off'?0:Math.min(50,Math.max(1,Math.floor(Number(h.daily201)||3)))
 let visitor=sign('visitor:'+browser)
 if(req.headers.authorization){
 const {store}=require('./desk'),token=req.headers.authorization
 const x=await store(token)
 if(x.admin&&!x.locked)return res.json({cap:0,day,count:0,admin:true})
 const a=x.data.apps?.[x.who]
 if(!x.locked&&a?.state==='approved'&&a.email===x.email){
 const s=await require('./nine').db(token,'get')
 if(s.children?.some(c=>c.uid===x.who&&c.active)){
 if(h.members201!=='No')return res.json({cap:0,day,count:0,member:true})
 visitor=sign('member:'+x.who)
 }
 }
 }
 const ip=req.headers['x-vercel-forwarded-for']||(!process.env.VERCEL&&req.socket?.remoteAddress)
 const network=cap&&h.ip201!=='Off'&&ip?sign('network:'+day+':'+ip):null
 if(!cap)return res.json({cap,day,count:0})
 return res.json(await db({visitor,network,op,id,cap},true))
 }catch{return res.status(503).end()}
}
