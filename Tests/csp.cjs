const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict')
const path=require('path');process.chdir(__dirname+'/../Academy/public')
const engine=require('zlib').gunzipSync(fs.readFileSync('../studio/engine.gz')).toString()
let nodes={},doc={documentElement:{},querySelector:()=>doc.getElementById("engine"),addEventListener(){},querySelectorAll:()=>[],createElement:()=>({style:{},dataset:{},items:[],append(a){this.items.push(a)},replaceChildren(){this.items=[]},setAttribute(){},showModal(){},close(){}}),getElementById:id=>nodes[id]??=doc.createElement()}
doc.getElementById('mode').value='w';doc.getElementById('level').value='0'
class Worker{
 constructor(){let box={onmessage:null,location:{href:'blob:https://example.org/1234'},navigator:{userAgent:'Chrome'},importScripts(){},Date,performance,setTimeout,clearTimeout,console,postMessage:s=>setImmediate(()=>this.onmessage?.({data:s}))};box.self=box;vm.createContext(box,{codeGeneration:{strings:false,wasm:false}});vm.runInContext(engine,box);this.box=box}
 postMessage(s){this.box.onmessage({data:s})}
 terminate(){this.onmessage=null}
}
let ctx=vm.createContext({document:doc,window:{},Worker,console,setTimeout,clearTimeout,setInterval(){},assert,structuredClone,TextEncoder,Blob,URL,crypto:require('crypto')})
doc.getElementById('offlineEngine').textContent=engine
for(let file of ['rules','fen','play','teach'])vm.runInContext(fs.readFileSync(file+'.js','utf8'),ctx)
let core=fs.readFileSync('../studio/core.js','utf8')
vm.runInContext('const simulator=(()=>{const valid=validFen,id=()=>crypto.randomUUID().replaceAll("-","").slice(0,10).toUpperCase();'+core.slice(core.indexOf('const defaults'),core.indexOf('module.exports'))+'return run})()',ctx)
for(let file of ['../../Tests/demo','studio'])vm.runInContext(fs.readFileSync(file+'.js','utf8'),ctx)
let run=s=>vm.runInContext(s,ctx)
async function wait(){
 for(let i=0;i<120&&run('busy');i++)await new Promise(r=>setTimeout(r,50))
 console.log(run('[stack.map(x=>x.san),el("feed").textContent]'));assert(!run('busy||broken'))
}
;(async()=>{
await new Promise(setImmediate)
run("assert.equal(el('board').items.length,64);tap('e2');tap('e5');assert.equal(stack.length,0);tap('e2');tap('e4')")
await wait()
run("assert.equal(stack.length,2);el('undo').onclick();assert.equal(stack.length,0);el('mode').value='b';el('mode').onchange()")
await wait()
run("assert.equal(stack.length,1);el('example').onclick();el('load').onclick();el('analyse').onclick()")
await wait()
run("assert.match(el('feed').textContent,/Qg7#/);el('hint').onclick()")
await wait()
run("assert.equal(selected,'g6');tap('g7');assert(game.in_checkmate());assert(!validFen('8/8/8/8/8/8/8/8 w - - 0 1'));el('fen').value='7k/P7/8/8/8/8/8/7K w - - 0 1';el('load').onclick();tap('a7');tap('a8');assert.equal(el('choices').items.length,4);el('choices').items.find(b=>b.getAttribute)?.onclick();el('choices').items[0].onclick();assert.notEqual(game.get('a8').type,'p');el('reset').onclick();assert.equal(game.perft(3),8902);el('language').onclick();assert.equal(zh,true)")
run("openPage('coach');openPage('study',data.lessons[1]);tap('g6');tap('g7')")
await new Promise(setImmediate)
run("assert(data.lessons[1].score.passed);seat='a';data=null;update()")
await new Promise(setImmediate)
run("assert.equal(data.lessons[0].art.length,0);openPage('study',data.lessons[0]);tool='ring';tap('e4');assert.equal(art.length,1);update('submit',{id:lesson.id,art})")
await new Promise(setImmediate)
run("assert(data.lessons[0].score.passed);openPage('live');update('create')")
await new Promise(setImmediate)
run("assert(data.room);const invitation=data.room.id;seat='b';profile=undefined;data=null;update()")
await new Promise(setImmediate)
run("openPage('live');update('join',{code:invitation})")
await new Promise(setImmediate)
run("assert(data.room.joined);assert.equal(data.room.side,'b');assert(!engineOn())")
console.log('Passed')
})().catch(e=>{console.error(e);process.exit(1)})
