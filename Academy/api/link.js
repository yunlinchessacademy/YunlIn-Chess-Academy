const {createHmac,timingSafeEqual}=require('node:crypto')
const {db,put,ownDoc}=require('../studio/nine')
module.exports=async(req,res)=>{
 const secret=process.env.LINE_CHANNEL_SECRET
 if(req.method!=='POST'||!secret||process.env.VERCEL_ENV!=='production')return res.status(403).end()
 const parts=[];let size=0
 for await(let b of req){size+=b.length;if(size>200000)return res.status(413).end();parts.push(Buffer.from(b))}
 const raw=Buffer.concat(parts),signature=Buffer.from(req.headers['x-line-signature']||'','base64')
 if(signature.length!==32||!timingSafeEqual(signature,createHmac('sha256',secret).update(raw).digest()))return res.status(403).end()
 for(let e of JSON.parse(raw).events||[]){
 if(e.source?.type!=='user'||!/^U[a-f0-9]{32}$/i.test(e.source.userId)||e.message?.type!=='text'||!/^link [0-9a-f]{24}$/.test(e.message.text))continue
 let code=e.message.text.slice(5),s=await db(null,'pair',{code}),c=s.children?.[0]
 if(!c?.uid||s.locked||require("../studio/access18").resolve(s.access18,c.id,c.group).line!=="on")continue
 let d=ownDoc(s,c)
 if(d.code!==code||Date.now()>d.expires)continue
 d.lineId=e.source.userId;delete d.code;delete d.expires
 await put(s,c,d,'Linked LINE')
 }
 res.status(200).end()
}
