const assert=require('node:assert/strict'),handler=require('../api/health')
Object.assign(process.env,{SUPABASE_URL:'https://test.supabase.co',SUPABASE_PUBLISHABLE_KEY:'mock',STUDIO_KEY:'mock',VERCEL_ENV:'production',ADMIN_LINE_ID:'U'+'a'.repeat(32),LINE_CHANNEL_ACCESS_TOKEN:'private-token',RESEND_API_KEY:'private-token',OPENAI_API_KEY:'private-token',OPENAI_MODEL:'fake'})
let admin=false,writes=0,reads=0
global.fetch=async(url,o)=>{
 if(url.includes('supabase.co'))return Response.json({admin,who:'u',settings:{},children:[{name:'A',meta:{},summary:{}}]})
 if(o.method==='POST'){writes++;assert.equal(JSON.parse(o.body).to,process.env.ADMIN_LINE_ID)}else reads++
 return Response.json({})
}
async function test(mode,confirm){
 const res={code:200,status(n){this.code=n;return this},json(x){this.x=x},setHeader(){}}
 await handler({method:'POST',headers:{authorization:'Bearer fake','content-type':'application/json'},body:{mode,confirm,to:'bad'}},res)
 assert(!JSON.stringify(res.x).includes('private-token'));return res.code
}
;(async()=>{
 assert.equal(await test('check'),403);assert.equal(reads,0);admin=true
 assert.equal(await test('check'),200);assert.equal(reads,6);assert.equal(writes,0)
 assert.equal(await test('line'),409);assert.equal(writes,0);assert.equal(await test('line',true),200);assert.equal(writes,1)
 console.log('11 · mock diagnostics, admin gate, no sends on check and fixed test destination passed')
})().catch(e=>{console.error(e);process.exit(1)})
