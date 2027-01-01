const assert=require('node:assert/strict'),P=require('../public/path16'),L=require('../public/progress16'),B=require('../public/course16'),F=require('../public/foundations-rules'),{run}=require('../studio/core'),fs=require('fs')
// Independent minimum via Dijkstra on a second move generator (rays and leapers).
function minimum(m){
 const xy=a=>[a.charCodeAt(0)-97,+a[1]],name=(x,y)=>'abcdefgh'[x]+y
 const rocks=new Set([...m.blocks,...m.guards]),unsafe=new Set()
 const leaps=[[1,2],[2,1],[-1,2],[-2,1],[-1,-2],[-2,-1],[1,-2],[2,-1]]
 for(const g of m.guards){let [x,y]=xy(g);for(let [i,j] of leaps)unsafe.add(name(x+i,y+j))}
 const orth=[[0,1],[0,-1],[1,0],[-1,0]],diag=[[1,1],[1,-1],[-1,1],[-1,-1]]
 const q=[[m.start,m.items,0]],seen=new Set()
 for(let i=0;i<q.length;i++){
  let [a,items,d]=q[i]
  if(!items.length)return d
  const [x,y]=xy(a)
  const push=b=>{const rest=items.filter(t=>t!==b),k=b+rest.join('');if(!seen.has(k)){seen.add(k);q.push([b,rest,d+1])}}
  if(m.piece==='p'){
   for(const t of m.takes){let [xx,yy]=xy(t);if(Math.abs(xx-x)===1&&yy===y+1)push(t)}
   for(let j=y+1;j<=Math.min(7,y===2?4:y+1);j++){let b=name(x,j);if(rocks.has(b)||m.takes.includes(b))break;push(b)}
  }else for(const [u,v] of ({k:orth.concat(diag),q:orth.concat(diag),n:leaps,r:orth,b:diag})[m.piece]){
   for(let j=1;j<=('kn'.includes(m.piece)?1:7);j++){
    const b=name(x+j*u,y+j*v)
    if(!F.sq(b)||rocks.has(b)||unsafe.has(b))break
    push(b)
   }
  }
 }
}
assert.equal(L.ids.length,800);assert.equal(new Set(L.ids).size,800)
const positions=new Set()
let state={},ctx={state,profiles:{mom:{a:'Student A',b:'Student B'},other:{c:'Student C'}},roster:{mom:'Family',other:'Another family'},rules13:{}}
const call=(op,args={},admin=false)=>run({...ctx,admin,me:admin?'coach':'mom'},{action:'learn16',op,student:'a',...args}).out
assert.throws(()=>call('start',{id:'king/01/02'}))
assert.throws(()=>call('start',{id:'king/01/01',student:'c'}))
assert.throws(()=>call('settings'))
assert.throws(()=>call('finish',{id:'rook/01/01',moves:['b4','e4','e3'],rev:1}))
assert.throws(()=>call('finish',{id:'rook/01/01',moves:['e3'],rev:0}))
const alt=P.compile('rook',{start:'a1',blocks:[],items:['d4']})
assert(P.passes(alt,['a4','d4'])&&P.passes(alt,['d1','d4'])&&!P.passes(alt,['a2','a4','d4']))
for(const id of L.ids){
 const {m,rev}=call('start',{id}),c=L.course(id),path=P.solve(m)
 assert.equal(P.compile(c,m).min,m.min)
 if(!m.fen)assert.equal(minimum(m),m.min,id)
 const key=m.fen||JSON.stringify([m.piece,m.start,m.items.slice().sort(),m.blocks.slice().sort(),m.guards,m.takes])
 assert(!positions.has(key),id);positions.add(key)
 assert(!P.passes(m,path.slice(1)));assert(P.passes(m,path))
 assert(call('finish',{id,rev,moves:path}).p.done[id])
}
assert.equal(Object.keys(call('list').p.done).length,800)
assert.equal(Object.keys(call('list',{student:'b'}).p.done).length,0)
const admin=(op,o)=>call(op,{rev:state.path16.cfg.rev,...o},true)
admin('control',{what:'allow',key:'mom/b',value:['rook']})
assert.throws(()=>call('start',{student:'b',id:'king/01/01'}))
admin('control',{what:'pause',key:'mom/b',value:true})
admin('control',{what:'reset',key:'mom/b'})
assert.throws(()=>call('start',{student:'b',id:'rook/01/01'}))
admin('edit',{id:'rook/01/01',value:alt})
assert.equal(call('start',{id:'rook/01/01'}).m.min,2)
assert.throws(()=>admin('edit',{id:'bishop/01/01',value:{start:'a1',items:['a2']}}))
assert.equal(Object.keys(call('list').cfg.edits).length,0)
admin('meta',{id:'rook/01',value:{hidden:true}});assert.throws(()=>call('start',{id:'rook/01/01'}))
ctx.rules13.a={studio:'Block'};assert.throws(()=>call('start',{id:'king/01/01'}))
assert(fs.readFileSync('public/app.js','utf8').includes('\\/learn'))
for(let f of ['app.js','coach.html','chess.html','desk.js','classroom.js'])assert(fs.readFileSync('public/'+f,'utf8').includes('/learn'))
console.log('16 · 800 unique boards, all solutions, 600 independent movement minima, equal paths, access gates, pauses, custom positions, progression, isolation and navigation passed')
