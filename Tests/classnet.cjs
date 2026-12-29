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
Object.assign(ctx,{location:{hash:''},window:{addEventListener(){}},localStorage:{}})
const run=s=>vm.runInContext(s,ctx)
for(let file of ['rules','fen','pieces10','course10','classroom'])run(fs.readFileSync(file+'.js','utf8'))
for(let b of [false,true]){
fallback=b
let m=await run('stock10(start10)');console.log('Classroom Stockfish',b?'backup':'primary',m);assert(run('apply10(new Chess(),"'+m+'")'))
}
server.close()
}
test().catch(e=>{console.error(e);process.exit(1)})
