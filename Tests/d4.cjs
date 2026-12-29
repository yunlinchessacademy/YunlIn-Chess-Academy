const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict')
const path=require('path');process.chdir(__dirname+'/../Academy/public')
const engine=require('zlib').gunzipSync(fs.readFileSync('../studio/engine.gz')).toString()
let nodes={},doc={documentElement:{},querySelector:()=>doc.getElementById("engine"),addEventListener(){},querySelectorAll:()=>[],createElement:()=>({style:{},dataset:{},items:[],append(a){this.items.push(a)},replaceChildren(){this.items=[]},setAttribute(){},showModal(){},close(){}}),getElementById:id=>nodes[id]??=doc.createElement()}
doc.getElementById('mode').value='w';doc.getElementById('level').value='0'
const handler=require('../Academy/api/studio')
Object.assign(process.env,{STUDIO_KEY:'a'.repeat(64),SUPABASE_URL:'https://example.supabase.co',SUPABASE_PUBLISHABLE_KEY:'test'})
global.fetch=async()=>Response.json({version:7,me:'a',roster:{a:'Demo'},state:{},profiles:{},rev:0})
const blobs=new Map()
const transport=async(u,opts)=>{
 let headers={},status=0,res
 await handler({method:'POST',headers:{authorization:opts.headers.Authorization,'content-type':'application/json'},body:JSON.parse(opts.body)},{setHeader(k,v){headers[k]=v},status(n){status=n;return this},json(body){res=Response.json(body,{status,headers})}})
 return res
}
class Worker{
 constructor(url){let box={onmessage:null,location:{href:'https://example.org/stockfish.js'},navigator:{userAgent:'Chrome'},importScripts(){},Date,performance,setTimeout,clearTimeout,console,postMessage:s=>setImmediate(()=>this.onmessage?.({data:s}))};box.self=box;vm.createContext(box,{codeGeneration:{strings:false,wasm:false}});this.box=box
 this.ready=blobs.get(url).text().then(js=>{assert.equal(js,engine);vm.runInContext(js,box)})}
 postMessage(s){this.ready.then(()=>this.box.onmessage({data:s}))}
 terminate(){this.onmessage=null}
}
let ctx=vm.createContext({document:doc,window:{},Worker,console,setTimeout,clearTimeout,setInterval(){},assert,structuredClone,TextEncoder,Blob,URL:{createObjectURL:b=>{blobs.set('blob:sf',b);return 'blob:sf'},revokeObjectURL:u=>blobs.delete(u)},access:async()=>'user',fetch:transport,atob,Response,AbortSignal,DecompressionStream,crypto:require('crypto')})
doc.getElementById('offlineEngine').textContent=engine
for(let file of ['rules','fen','play','teach'])vm.runInContext(fs.readFileSync(file+'.js','utf8'),ctx)
let core=fs.readFileSync('../studio/core.js','utf8')
vm.runInContext('const simulator=(()=>{const valid=validFen,id=()=>crypto.randomUUID().replaceAll("-","").slice(0,10).toUpperCase();'+core.slice(core.indexOf('const defaults'),core.indexOf('module.exports'))+'return run})()',ctx)
for(let file of ['studio'])vm.runInContext(fs.readFileSync(file+'.js','utf8'),ctx)
let run=s=>vm.runInContext(s,ctx)
async function wait(){
 for(let i=0;i<120&&run('busy');i++)await new Promise(r=>setTimeout(r,50))
 console.log(run('[stack.map(x=>x.san),el("feed").textContent]'));assert(!run('busy||broken'))
}
;(async()=>{
await new Promise(setImmediate)

run("tap('d2');tap('d4')")
await wait()
run("assert.equal(stack.length,2);assert.equal(stack[0].san,'d4');assert.equal(game.turn(),'w')")
console.log("Delivery and d4 passed")
})().catch(e=>{console.error(e);process.exit(1)})
