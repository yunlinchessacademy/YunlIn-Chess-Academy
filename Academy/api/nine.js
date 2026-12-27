const {operate}=require('../studio/nine')
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','private, no-store')
 if(req.method!=='POST'||!req.headers['content-type']?.startsWith('application/json')||!req.body||JSON.stringify(req.body).length>30000)return res.status(400).end()
 try{return res.json(await operate(req.headers.authorization,req.body))}
 catch(e){return res.status(409).json({error:e.safe?e.message:'Check the form and connection, then reload.'})}
}
