const {stage}=require('../studio/enrol'),{store,clean}=require('../studio/desk')
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','private, no-store')
 if(req.method==='POST'&&require('../studio/limit19')(req,res,'register',25))return
 if(req.method!=='GET'&&(req.method!=='POST'||req.headers.origin!=='https://'+req.headers.host||!req.headers['content-type']?.startsWith('application/json')||!req.body||JSON.stringify(req.body).length>15000))return res.status(400).json({error:'Invalid registration request'})
 try{return res.json(await stage(req,store,clean))}
 catch(e){return res.status(409).json({error:e.safe?e.message:'Ask the Academy to check registration settings.'})}
}
