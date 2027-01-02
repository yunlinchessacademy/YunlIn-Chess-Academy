// Only the anonymous website projection enters this cache. Never forward headers.
const {createHash}=require('node:crypto')
let pending,until=0,backoff=0,startWindow=0,hits=0
const valid=/^data:image\/(webp|jpeg|png);base64,([a-zA-Z0-9+/]+={0,2})$/
async function load(){
 const {SUPABASE_URL:url,SUPABASE_PUBLISHABLE_KEY:apikey}=process.env
 if(!apikey?.startsWith('sb_publishable_'))throw Error()
 const start=Date.now()

 const r=await fetch(url.replace(/\/$/,'')+'/rest/v1/rpc/yca_site',{method:'POST',headers:{apikey,'Content-Type':'application/json'},body:'{}',signal:AbortSignal.timeout(6000)})
 if(!r.ok)throw Error()
 const data=await r.json()
 if(!data?.theme)throw Error()
 // Further restrict guest projections even when the upstream document includes audience tags.
 const publicOnly=o=>o&&(!o.audience||o.audience==='public')&&(!o.start||Date.parse(o.start)<=Date.now())&&(!o.end||Date.parse(o.end)>Date.now())
 if(data.pages){data.pages=data.pages.filter(publicOnly);delete data.blocks}
 for(const page of data.pages||[data])if(page.blocks)page.blocks=page.blocks.filter(publicOnly)
 const images=new Map()
 function photo(src){
  const m=typeof src==='string'&&src.match(valid)
  if(!m)return src
  const id=createHash('sha256').update(src).digest('hex')
  images.set(id,{type:'image/'+m[1],bytes:Buffer.from(m[2],'base64')})
  return '/api/front19?image='+id
 }
 function strip(o){
  if(!o)return
  for(const k of ['image','logo']){
   if(o[k])o[k]=photo(o[k])
   const sizes=o[k+'Sizes19']
   if(sizes) o[k+'Sizes19']=Object.fromEntries(Object.entries(sizes).filter(([w,v])=>/^\d{2,4}$/.test(w)&&valid.test(v)).map(([w,v])=>[w,photo(v)]))
  }
 }
 strip(data.theme)
 for(const p of data.pages||[data]){
  strip(p.style)
  for(const b of p.blocks||[])strip(b)
 }
 return {data,images,ms:Date.now()-start}
}
async function snapshot(){
 const now=Date.now()
 if(now<backoff)throw Error()
 if(!pending||now>until){
  until=now+15000
  pending=load().catch(e=>{pending=null;backoff=Date.now()+2500;throw e})
 }
 return pending
}
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','private, no-store')
 if(req.method!=='GET')return res.status(405).end()
 const key=req.query?.image
 if(key!==undefined&&(typeof key!=='string'||!/^[a-f0-9]{64}$/.test(key)))return res.status(400).end()
 try{
  if(Date.now()-startWindow>=10000){startWindow=Date.now();hits=0}
  if(!key&&++hits>=50)res.setHeader('X-Academy-Load','light')
  const {data,images,ms}=await snapshot()
  res.setHeader('Server-Timing','source;dur='+ms)
  if(key){
   const im=images.get(key)
   if(!im)return res.status(404).end()
   res.setHeader('Content-Type',im.type)
   res.setHeader('Vercel-CDN-Cache-Control','public, s-maxage=60')
   return res.end(im.bytes)
  }
  res.setHeader('Vercel-CDN-Cache-Control','public, s-maxage=10')
  return res.json(data)
 }catch{return res.status(503).json({error:'Please try again shortly.'})}
}
