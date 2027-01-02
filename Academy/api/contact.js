const {publicForm,loadConfig}=require('../studio/office')
// Share only the public projection. Never retain a request, a token or a full config.
let flags17,until17=0
function flags(){
 if(!flags17||Date.now()>=until17){
  until17=Date.now()+10000
  flags17=loadConfig().then(x=>publicForm({method:'GET'},x)).catch(err=>{until17=0;throw err})
 }
 return flags17
}
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','private, no-store')
 if(req.method==='POST'&&require('../studio/limit19')(req,res,'contact',25))return
 if(req.method!=='GET'&&(req.method!=='POST'||req.headers.origin!=='https://'+req.headers.host||!req.headers['content-type']?.startsWith('application/json')||!req.body||JSON.stringify(req.body).length>9000))return res.status(400).json({error:'Check submission'})
 try{
  if(req.method==='GET'){
   const data=await flags()
   res.setHeader('Vercel-CDN-Cache-Control','public, s-maxage=10')
   return res.json(data)
  }
  return res.json(await publicForm(req,await loadConfig()))
 }
 catch(e){return res.status(409).json({error:e.safe?e.message:'Service unavailable. Please contact the Academy.'})}
}
