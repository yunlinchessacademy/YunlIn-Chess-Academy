const vm=require('vm'),fs=require('fs'),assert=require('node:assert/strict'),session=require('../api/session')
const values=new Map(),localStorage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,String(v)),removeItem:k=>values.delete(k)}
let jar='',reads=0
async function fetch(path,opts){
 assert.equal(path,'/api/session')
 const body=JSON.parse(opts.body)
 if(body.op==='read')reads++
 let status=200,result
 await session({headers:{cookie:jar,host:'example.org',origin:'https://example.org','content-type':'application/json','x-academy':'12'},body,method:'POST'},{status(n){status=n;return this},json(v){result=v},setHeader(k,v){if(k==='Set-Cookie')jar=v.map(x=>x.split(';')[0]).join('; ')}})
 return Response.json(result,{status})
}
function tab(){
 const context=vm.createContext({navigator:{},localStorage,sessionStorage:{removeItem(){}},window:{addEventListener(){}},document:{addEventListener(){}},fetch,setInterval(){}})
 vm.runInContext(fs.readFileSync('public/auth.js','utf8'),context)
 return context
}
async function main(){
 const a=tab(),b=tab()
 const jwt='test.'+Buffer.from(JSON.stringify({exp:Date.now()/1000+600,email:'test@example.org'})).toString('base64url')+'.fake'
 await a.remember({access_token:jwt,refresh_token:'fake-refresh'})
 assert.equal(await b.access(),jwt);assert.equal(await tab().access(),jwt);assert.equal(reads,2)
 assert(!JSON.stringify([...values]).includes('fake-refresh'));assert(!JSON.stringify([...values]).includes(jwt))
 await a.clear12();assert.equal(await b.access(),undefined)
 await b.remember({access_token:jwt,refresh_token:'fake-refresh'})
 localStorage.setItem('activity12',Date.now()-901000)
 assert.equal(await b.access(),undefined);assert.equal(a.getSession(),null)
 console.log('12 · mocked browser tabs, cookie handoff, idle expiry and logout passed')
}
main().catch(e=>{console.error(e);process.exitCode=1})
