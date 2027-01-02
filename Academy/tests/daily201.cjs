const assert=require('node:assert/strict')
Object.assign(process.env,{CHALLENGE_STATS_KEY:'fixture-only',SUPABASE_URL:'https://example.invalid',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_test',STUDIO_KEY:'fixture'})
let theme={},last,mode='guest'
global.fetch=async (url,o)=>{
 const b=JSON.parse(o.body)
 let v
 if(url.endsWith('yca_site'))v={theme}
 else if(url.endsWith('yca_daily201')){
 last=b.payload
 assert.equal(b.secret,'fixture-only')
 v={cap:last.cap,count:0}
 }else if(url.endsWith('yca_desk12'))v={who:'a',email:'user',admin:mode==='admin',data:{apps:{a:{state:mode==='pending'?'pending':'approved',email:'user'}}}}
 else if(url.endsWith('yca18_nine'))v={children:[{uid:'a',active:mode==='active'}]}
 else throw Error(url)
 return {ok:true,json:async()=>v}
}
const handler=require('../api/front19')
async function call(daily,cookie='',id='1',extra={}){
 const res={code:200,setHeader(k,v){this[k]=v},status(n){this.code=n;return this},end(){},json(v){this.data=v}}
 await handler({method:'POST',headers:{cookie,'content-type':'application/json','x-vercel-forwarded-for':'192.0.2.2',...extra},body:{daily,id,cap:0,admin:true}},res)
 return res
}
;(async()=>{
 let r=await call('status')
 assert.equal(r.data.cap,3)
 const cookie=r['Set-Cookie'].split(';')[0],visitor=last.visitor
 assert.match(r['Set-Cookie'],/Secure; HttpOnly; SameSite=Lax/)
 assert(!JSON.stringify(last).includes('192.0.2.2'))
 assert.equal((await call('start',cookie)).data.cap,3)
 assert.equal(last.visitor,visitor)
 assert.equal((await call('start','')).code,428)
 assert.equal((await call('start',cookie.slice(0,-3)+'zzz')).code,428)
 assert.equal((await call('reset',cookie)).code,400)
 assert.equal((await call('start',cookie,'1',{'sec-fetch-site':'cross-site'})).code,400)
 assert.equal((await call('start',cookie,'999')).code,400)
 theme.level200='No'
 assert.equal((await call('start',cookie)).code,400)
 theme.level200='Yes';theme.ip201='Off'
 for(mode of ['pending','expired','active','admin']){
 r=await call('status',cookie,'1',{authorization:'Bearer fake'})
 assert.equal(r.data.cap,['active','admin'].includes(mode)?0:3)
 }
 assert.equal(last.network,null)
 theme.members201='No';theme.daily201='5'
 mode='active'
 assert.equal((await call('status',cookie,'1',{authorization:'Bearer fake'})).data.cap,5)
 theme.demo19='Hide'
 assert.equal((await call('start',cookie)).code,403)
 console.log('20.1 · mocked cookie, origin, guest, membership, network switch and hidden board passed')
})().catch(e=>{console.error(e);process.exitCode=1})
