const {publicForm,loadConfig}=require('../studio/office')
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','private, no-store')
 if(req.method!=='GET'&&(req.method!=='POST'||req.headers.origin!=='https://'+req.headers.host||!req.headers['content-type']?.startsWith('application/json')||!req.body||JSON.stringify(req.body).length>9000))return res.status(400).json({error:'Check submission'})
 try{return res.json(await publicForm(req,await loadConfig()))}
 catch(e){return res.status(409).json({error:e.safe?e.message:'Service unavailable. Please contact the Academy.'})}
}
