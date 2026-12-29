const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict')
const path=require('path');process.chdir(__dirname+'/../Academy/public')
const engine=require('zlib').gunzipSync(fs.readFileSync('../studio/engine.gz')).toString()
let nodes={},doc={documentElement:{},querySelector:()=>doc.getElementById("engine"),addEventListener(){},querySelectorAll:()=>[],createElement:()=>({style:{},dataset:{},items:[],append(a){this.items.push(a)},replaceChildren(){this.items=[]},setAttribute(){},showModal(){},close(){}}),getElementById:id=>nodes[id]??=doc.createElement()}
doc.getElementById('mode').value='w';doc.getElementById('level').value='0'
const handler=require('../Academy/api/studio')
Object.assign(process.env,{STUDIO_KEY:'a'.repeat(64),SUPABASE_URL:'https://example.supabase.co',SUPABASE_PUBLISHABLE_KEY:'test'})
const originalFetch=global.fetch,http=require('node:http'),{Worker:Thread}=require('node:worker_threads')
const blobs=new Map()
let fallback=false
global.fetch=async()=>Response.json({version:7,me:'a',roster:{a:'Demo'},state:{},profiles:{},rev:0})
const server=http.createServer(async(req,res)=>{
 let raw='';for await(const chunk of req)raw+=chunk
 req.body=JSON.parse(raw);res.status=n=>{res.statusCode=n;return res}
 res.json=x=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(x))}
 if(fallback&&req.body.delivery==='sf71')return res.json({format:'gzip-base64',payload:'wrong'})
 await handler(req,res)
})
const transport=(u,opts)=>originalFetch('http://127.0.0.1:'+server.address().port+u,opts)
class Worker{
 constructor(url){
 this.ready=blobs.get(url).text().then(js=>{
 assert.equal(js,engine)
 let script=`const {parentPort}=require('node:worker_threads'),vm=require('node:vm')
 const box={onmessage:null,location:{href:'blob:https://yunlin-chess-academy.vercel.app/test'},navigator:{userAgent:'Test'},importScripts(){},Date,performance,setTimeout,clearTimeout,console,postMessage:s=>parentPort.postMessage(s)}
 box.self=box;vm.createContext(box,{codeGeneration:{strings:false,wasm:false}})
 vm.runInContext(require('node:worker_threads').workerData,box)
 parentPort.on('message',data=>box.onmessage({data}))`
 let w=this.thread=new Thread(script,{eval:true,workerData:js})
 w.on('message',data=>this.onmessage?.({data}));w.on('error',e=>{console.error(e);this.onerror?.()})
 })}
 postMessage(m){this.ready.then(()=>this.thread.postMessage(m))}
 terminate(){this.onmessage=null;this.ready.then(()=>this.thread.terminate())}
}
async function test(){
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
let ctx=vm.createContext({document:doc,window:{},Worker,console,setTimeout,clearTimeout,setInterval(){},assert,structuredClone,TextEncoder,Blob,URL:{createObjectURL:b=>{blobs.set('blob:sf',b);return 'blob:sf'},revokeObjectURL:u=>blobs.delete(u)},access:async()=>'user',fetch:transport,atob,Response,AbortSignal,DecompressionStream,crypto:require('crypto')})
doc.getElementById('offlineEngine').textContent=engine
for(let file of ['rules','fen','play','teach','archive'])vm.runInContext(fs.readFileSync(file+'.js','utf8'),ctx)
let core=fs.readFileSync('../studio/core.js','utf8')
vm.runInContext('const simulator=(()=>{const valid=validFen,id=()=>crypto.randomUUID().replaceAll("-","").slice(0,10).toUpperCase();'+core.slice(core.indexOf('const defaults'),core.indexOf('module.exports'))+'return run})()',ctx)
for(let file of ['studio'])vm.runInContext(fs.readFileSync(file+'.js','utf8'),ctx)
let run=s=>vm.runInContext(s,ctx)
async function wait(){
 for(let i=0;i<120&&run('busy');i++)await new Promise(r=>setTimeout(r,50))
 console.log(run('[stack.map(x=>x.san),el("feed").textContent]'));assert(!run('busy||broken'))
}

for(let i=0;i<100&&!run('data');i++)await new Promise(r=>setTimeout(r,30))
assert(run('data'))
for(let backup of [false,true]){
 fallback=backup
 for(let file of ['e','d']){
 run("release();el('reset').onclick();tap('"+file+"2');tap('"+file+"4')")
 await wait()
 assert(run("stack.length===2&&game.turn()==='w'"))
 console.log(file+'4 '+(backup?'backup':'primary')+' passed')
 }
}
run("el('example').onclick();el('load').onclick();el('analyse').onclick()")
await wait()
assert(run("el('feed').textContent.includes('Qg7#')"))
server.close()
}
test().catch(e=>{console.error(e);process.exit(1)})
