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
 const document={createElement:t=>new Node(t),getElementById:id=>roots.flatMap(all).find(n=>n.id===id),addEventListener(){},activeElement:null}
 for(let id of ['view','message','home','awards','account','admin']){const n=new Node(id==='view'?'main':'button');n.id=id;roots.push(n)}
 const localStorage={getItem(){return null},setItem(){}}
 function AudioContext(){this.state='running';this.currentTime=0;this.destination={}}
 AudioContext.prototype.createOscillator=function(){pops++;return {frequency:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){return {connect(){}}},start(){},stop(){}}}
 AudioContext.prototype.createGain=function(){return {gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}}}}
 const ctx={document,localStorage,sessionStorage:localStorage,location:{pathname:'/foundations.html',hash:'',replace(){}},Chess,console,AbortSignal,AudioContext,confirm:()=>true,getSession:()=>({email:'test@example.test'}),signout:()=>{},access:async()=>me,icon:()=>'<svg></svg>',fetch:async(url,opt)=>{try{let c={state:structuredClone(data),me,admin:me==='coach',profiles,roster,rules13:{}};let r=run(c,JSON.parse(opt.body));if(r.save)data=c.state;return {ok:true,json:async()=>r.out}}catch(e){return {ok:false,json:async()=>({error:e.message})}}},Foundations:F}
 ctx.window=ctx;vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(__dirname,'../public/foundations.js'),'utf8'),ctx)
 const flush=()=>new Promise(r=>setTimeout(r,10))
 const view=()=>document.getElementById('view')
 const find=(text,tag)=>all(view()).find(n=>n.textContent===text&&(!tag||n.tagName===tag))
 const click=async(text)=>{const n=find(text,'button');assert(n,'button '+text);assert(!n.disabled);await n.onclick();await flush()}
 const sq=async(s)=>{let n=all(view()).find(n=>n.dataset.s===s);assert(n);await n.onclick();await flush()}
 return {ctx,document,flush,view,find,click,sq,pops:()=>pops,all}
}
;(async()=>{
 const b=harness('parent');await b.flush();assert(b.find('Chess Foundations','h1'));const locked=b.all(b.view()).find(n=>n.attrs['aria-label']==='Pizza Express stage 1 locked');assert(locked.disabled)
 await b.click('Continue · Royal Adventure · Stage 1')
 assert.equal(b.document.getElementById('board').children.length,64)
 await b.sq('a8');assert(b.find('Try another square.'))
 await b.sq('e4');assert.equal(b.pops(),1);assert(b.find('Great job! Mission complete.'))
 await b.click('Next mission');await b.sq('d4');assert.equal(b.pops(),2);await b.click('Save stage');assert(b.find('Stage complete!','h1'))
 assert(data.foundations15.records['parent/ada'].done['k-1']);await b.click('Learning path');assert(b.find('Continue · Royal Adventure · Stage 2'))
 b.document.getElementById('awards').onclick();assert(b.find('Your achievements','h1'))
 const c=harness('coach');await c.flush();assert(c.find('Chess Foundations · Coach controls','h1'));await c.click('Manage');await c.click('Pause learning');assert(data.foundations15.records['parent/ada'].paused);await c.click('Resume learning');assert(!data.foundations15.records['parent/ada'].paused)
 await c.click('Stage library');assert(c.find('Edit a mission','h2'));await c.click('Preview stage');assert(c.document.getElementById('board'));await c.sq('e4');assert(c.find('Great job! Mission complete.'))
 console.log('DOM/audio simulation: student path, locks, 64 squares, illegal move, audio trigger, two missions, persistence, achievements, coach pause/resume, library and preview passed')
})().catch(e=>{console.error(e);process.exit(1)})
