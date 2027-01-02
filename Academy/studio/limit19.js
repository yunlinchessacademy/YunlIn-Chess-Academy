// Per warm instance, bounded memory. Distributed limits belong at the edge.
const buckets=new Map(),{createHash}=require('node:crypto')
module.exports=(req,res,name,max)=>{
 const who=req.headers['x-vercel-forwarded-for']||(process.env.VERCEL?undefined:req.socket?.remoteAddress)
 if(!who)return false
 const now=Date.now(),k=name+createHash('sha256').update(String(who)).digest('hex')
 const old=buckets.get(k)
 if(!old||old.end<=now){
  if(buckets.size>=4096)buckets.delete(buckets.keys().next().value)
  buckets.set(k,{end:now+60000,n:1});return false
 }
 if(++old.n<=max)return false
 res.setHeader('Retry-After',String(Math.ceil((old.end-now)/1000)))
 res.status(429).json({error:'Too many attempts. Wait a minute and retry.'})
 return true
}
