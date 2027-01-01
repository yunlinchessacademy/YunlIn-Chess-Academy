// Lightweight DOM and audio harness — not a browser layout test.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('fs'),path=require('path')
const F=require('../public/foundations-rules'),{Chess}=require('../public/rules'),{run}=require('../studio/core')
let data={},profiles={parent:{ada:'Ada',ben:'Ben'}},roster={parent:'Family'}
function harness(me){
 let roots=[],pops=0
 class Node{
  constructor(tag){this.tagName=tag;this.children=[];this.dataset={};this.style={};this.attrs={};this.textContent='';this.className='';this.value='';this.hidden=false;this.disabled=false}
  append(...ns){for(const n of ns){this.children.push(n);n.parent=this;if(this.tagName==='select'&&this.children.length===1)this.value=n.value}}
  replaceChildren(...ns){this.children=[];this.textContent='';this.append(...ns)}
  setAttribute(k,v){this.attrs[k]=String(v)}
  querySelector(q){let m=q.match(/\[data-s="([^"]+)"\]/);return all(this).find(n=>m&&n.dataset.s===m[1])}
  focus(){}
 }
 function all(n){return [n,...n.children.flatMap(all)]}
 const document={body:{},createElement:t=>new Node(t),getElementById:id=>roots.flatMap(all).find(n=>n.id===id),addEventListener(){},activeElement:null}
 for(let id of ['screen','notice','menu','test']){const n=new Node(id==='view'?'main':'button');n.id=id;roots.push(n)}
 const localStorage={getItem(){return null},setItem(){}}
 function AudioContext(){this.state='running';this.currentTime=0;this.destination={}}
 AudioContext.prototype.createOscillator=function(){pops++;return {frequency:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){return {connect(){}}},start(){},stop(){}}}
 AudioContext.prototype.createGain=function(){return {gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}}}}
 const ctx={clearTimeout,setTimeout,document,AudioContext,TextEncoder,console,confirm:()=>true}
 ctx.window=ctx;vm.createContext(ctx)
 const source=fs.readFileSync(process.argv[2],'utf8')
 for(const m of source.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],ctx)
 const flush=()=>new Promise(r=>setTimeout(r,10))
 const nodes=()=>roots.flatMap(all)
 const find=t=>nodes().find(x=>x.textContent===t)
 const click=async t=>{const b=nodes().find(x=>x.onclick&&(x.textContent===t||x.dataset.square===t||x.attrs['aria-label']===t));assert(b&&!b.disabled,t+' missing '+document.getElementById('notice').textContent);await b.onclick();await flush();assert(!document.getElementById('notice').textContent.includes('undefined'))}
 return {ctx,click,find,nodes,flush}
}
;(async()=>{
 const {ctx,click,find,nodes,flush}=harness()
 await flush();assert.equal(nodes().filter(x=>x.dataset.square).length,64)
 await click('b4');assert(find('Try another square.'))
 await click('e3');assert(find('Well done! 🍕'))
 await new Promise(resolve=>setTimeout(resolve,1450));assert(find('Across the rank · 2 / 10'))
 await click('Student');assert(find('King'));await click('Coach');assert(find('Learning manager'))
 assert(nodes().some(x=>String(x.innerHTML).includes('<svg xmlns')))
 await click('Board editor');await click('Check minimum');assert(find('Minimum 1 · b2 → c2'))
 await click('Save board');assert(find('Saved.'));await click('Students');await click('Jade · unlocked · 1');await click('Pause learning')
 await click('Student');assert(find('Learning is paused. Please contact your coach.'))
 await click('Coach');await click('Resume');await click('Settings');await click('Save settings')
 await click('Sounds');await click('Save preset choices')
 await click('Try rook');assert.equal(nodes().filter(x=>x.dataset.square).length,64)
 console.log('Offline test HTML · simulated 64-square board, illegal move, minimum, progress, auto-next, coach controls, QR generation, editing and pause/resume passed.')
})().catch(e=>{console.error(e);process.exit(1)})
