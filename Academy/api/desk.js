const {handle}=require('../studio/desk')
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','private, no-store')
 if(req.method!=='POST'||!req.headers.authorization?.startsWith('Bearer ')||!req.headers['content-type']?.startsWith('application/json')||!req.body||JSON.stringify(req.body).length>((req.body.op==='publish'||req.body.op==='draft20')?400000:24000))return res.status(400).json({error:'Check request'})
 try{return res.json(await handle(req.headers.authorization,req.body))}
 catch(e){return res.status(409).json({error:e.safe?e.message:'Service unavailable. Refresh to check status before retrying.'})}
}
