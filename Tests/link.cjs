const assert=require('node:assert/strict'),crypto=require('node:crypto'),link=require('../Academy/api/link')
Object.assign(process.env,{VERCEL_ENV:'production',LINE_CHANNEL_SECRET:'mock',SUPABASE_URL:'https://mock.supabase.co',SUPABASE_PUBLISHABLE_KEY:'test',STUDIO_KEY:'a'.repeat(64)})
let c={uid:'abc',id:'s1'},doc={guardian:c.uid,code:'a'.repeat(24),expires:Date.now()+10000},saved=0
global.fetch=async(_,opts)=>{
 let q=JSON.parse(opts.body)
 if(q.op==='put'){doc=q.payload.doc;saved++;return Response.json({rev:1})}
 return Response.json({doc,children:[c]})
}
async function go(ok,type='user'){
 const raw=Buffer.from(JSON.stringify({events:[{source:{type,userId:'U'+'a'.repeat(32)},message:{type:'text',text:'link '+'a'.repeat(24)}}]}))
 let req=Object.assign([raw],{method:'POST',headers:{'x-line-signature':crypto.createHmac('sha256',ok?'mock':'wrong').update(raw).digest('base64')}})
 let res={status(v){this.code=v;return this},end(){}}
 await link(req,res);assert.equal(res.code,ok?200:403)
}
;(async()=>{await go(false);await go(true,'group');assert.equal(saved,0);await go(true);await go(true);assert.equal(saved,1);console.log('Mock LINE signatures, group refusal and one-time pairing passed')})().catch(e=>{console.error(e);process.exit(1)})
