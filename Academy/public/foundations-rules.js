/* Original Yunlin Chess Academy lessons. Shared by browser and trusted server. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./rules.js').Chess);else root.Foundations=factory(Chess)})(typeof globalThis!=='undefined'?globalThis:this,function(Chess){
'use strict'
const files='abcdefgh', names={k:'King',r:'Rook',b:'Bishop',q:'Queen',n:'Knight',p:'Pawn'}
const worlds=[
 ['k','Royal Adventure','👑','The king has lost his crowns!'],
 ['r','Pizza Express','🍕','Deliver the pizzas before they get cold!'],
 ['b','Diamond Hunter','💎','Find the sparkling diamonds.'],
 ['q','Candy Kingdom','🍬','The candy is waiting for its queen!'],
 ['n','Hungry Horse','🥕','This horse is very hungry.'],
 ['p','Cookie Mission','🍪','March forward to the cookies!'],
 ['protect','Protect your team','🛡️','Help a friendly chess piece.'],
 ['capture','Capture challenge','🎯','Catch the opponent’s piece.'],
 ['final','Protection & capture','🏆','Capture safely with teamwork.']
].map(([id,name,reward,story])=>({id,name,reward,story}))
const levels=['Discover','Easy','Explore','Challenge','Mastery']
const routes={
 k:[['d4','e4'],['c3','d4','e5'],['b2','c3','d2','e3'],['a2','b3','c4','d5','e6'],['b2','c3','d4','e5','f4','g5']],
 r:[['a2','a5'],['b2','b6','f6'],['a1','a4','d4','d7'],['b2','b5','e5','e8','g8'],['a2','a6','d6','d3','g3','g7']],
 b:[['c1','f4'],['b2','e5','g3'],['a1','c3','e1','g3'],['a2','c4','e2','g4','e6'],['b1','d3','f1','h3','f5','d7']],
 q:[['d4','g7'],['a2','d5','d7'],['b2','e5','e2','h2'],['a2','d5','g5','g2','e4'],['a1','d4','d7','g7','g4','e2']],
 n:[['b1','c3'],['b2','d3','f4'],['a1','b3','d4','f5'],['a2','b4','d5','f6','h7'],['b1','d2','f3','h4','f5','d6']],
 p:[['d2','d3'],['c2','c4'],['e2','e3','e4'],['b2','b4','b5','b6'],['g2','g3','g4','g5','g6','g7']]
}
const obstacles={
 k:[[],[],[],['b2','c3','d4'],['c2','d3','f5']],
 r:[[],[],[],['c2','c4','f6'],['b2','b4','e5','f7']],
 b:[[],[],[],['b2','c2','d5'],['c1','e5','g7']],
 q:[[],[],[],['b2','b4','f4'],['b1','c5','f6']],
 n:[[],[],[],['a3','c3','c4','e4','g5'],['c2','e2','g3','g4','e5']],
 p:[[],[],[],['a3','c3','c5'],['f4','h4','f6','h6']]
}
const sq=s=>typeof s==='string'&&/^[a-h][1-8]$/.test(s)
const xy=s=>[files.indexOf(s[0]),Number(s[1])-1]
const loc=(x,y)=>files[x]+(y+1)
const squares=Array.from({length:64},(_,i)=>loc(i%8,7-(i>>3)))
// Second routes are separate compositions, with an independent set of barriers.
const trailB={
 k:['c5 d4','f2 e3 d3','c6 b5 c4 d5','g2 f3 f4 e4 d3','c2 c3 d4 e3 f4 e5 f6'],
 r:['g6 b6','e7 e2 a2','a6 f6 f3 b3','c7 c4 g4 g6 a6','h3 d3 d7 f7 f2 b2 b5'],
 b:['g2 d5','d6 b4 e1','g7 c3 a5 d8','b7 e4 f5 h3 g2','f2 h4 e7 c5 e3 b6 a5'],
 q:['e7 e2','g3 b3 f7','h6 d2 d5 b7','a7 e3 h3 e6 b6','h2 c7 c3 f6 a6 a2 d5'],
 n:['e4 g3','d6 f5 g7','f2 d3 c5 e6','c3 a4 b6 d7 f6','h2 f3 e5 c6 a5 b3 d4'],
 p:['f5 f6','a2 a3 a4','d2 d4 d5 d6','h2 h3 h4 h5 h6','c2 c4 c5 c6 c7']
}
const fences={
 k:['e3 g3 e5','d3 d5 e4 g4'],r:['d5 e3 b7','e4 c6 g5 d2'],b:['d4 c5 e6','g5 d6 b4 f4'],
 q:['e5 c6 g5','d5 b4 e6 g4'],n:['b3 c4 b5 c6 e7','g2 g3 f4 e4 d5 c5 a4'],p:['g3 g5','b4 d5 b6']
}
const clone=x=>JSON.parse(JSON.stringify(x))
function attacks(type,from,to,occupied,color='w',pawnCapture=true){
 if(!sq(from)||!sq(to)||from===to)return false
 const [a,b]=xy(from),[x,y]=xy(to),dx=x-a,dy=y-b,ax=Math.abs(dx),ay=Math.abs(dy)
 if(type==='k')return Math.max(ax,ay)===1
 if(type==='n')return ax*ay===2
 if(type==='p')return pawnCapture&&ax===1&&dy===(color==='w'?1:-1)
 if(!((type==='r'||type==='q')&&(!dx||!dy))&&!((type==='b'||type==='q')&&ax===ay))return false
 for(let i=1;i<Math.max(ax,ay);i++)if(occupied(loc(a+Math.sign(dx)*i,b+Math.sign(dy)*i)))return false
 return true
}
function movement(m,from,to){
 if(!sq(to)||m.blocks.includes(to)||from===to)return false
 if(m.piece==='p'&&to[1]==='8')return false
 if(m.piece!=='p')return attacks(m.piece,from,to,s=>m.blocks.includes(s))
 const [x,y]=xy(from),[a,b]=xy(to)
 return x===a&&(b-y===1||y===1&&b-y===2&&!m.blocks.includes(loc(x,y+1)))
}
// Curated tactical diagrams: white king always present; black king never a target.
// tuple: piece, mover square, target, supporting/decoy pieces (square:type; uppercase=white).
const tactics={
 protect:[
 ['r','b2','e5','e5:N'],['b','c4','f5','f5:R'],['q','a3','f6','f6:B;c4:P'],['n','b3','f5','f5:R;c4:P'],['p','d3','e5','e5:N;c3:P']
 ],
 capture:[
 ['r','b2','b6','b6:n'],['b','c2','f5','f5:r'],['q','d2','g5','g5:b;c3:P'],['n','b3','d4','d4:r;c4:P'],['p','d4','e5','e5:n;d5:p']
 ],
 final:[
 ['r','b2','b5','b5:n;e5:R'],['b','c2','f5','f5:r;f2:R'],['q','d2','g5','g5:b;g2:R;c3:P'],['n','b3','d4','d4:r;d1:R;c4:P'],['p','d4','e5','e5:n;f4:P;d5:p']
 ]
}
const tacticB={
 protect:[
 ['b','b4','g5','g5:R;d4:P'],['r','c6','f3','f3:B;c5:P'],['n','e2','b5','b5:R;c3:P'],['q','f2','b6','b6:N;d4:P;f5:P'],['p','b2','c5','c5:B;c3:N']
 ],
 capture:[
 ['n','e3','g4','g4:b;f3:P'],['r','g6','c6','c6:n;g3:p'],['b','a3','e7','e7:r;b5:p'],['p','c5','b6','b6:b;c6:p;d6:n'],['q','b3','f3','f3:r;c4:P;b6:n']
 ],
 final:[
 ['b','b3','d5','d5:n;e4:P'],['n','f3','e5','e5:b;c5:R;g4:p;c3:P'],['p','f4','g5','g5:r;g2:R;e5:n'],['r','g2','g6','g6:n;c2:B;b3:p'],['q','c2','f5','f5:r;h4:N;c5:b;b4:P']
 ]
}
function fenOf(map){
 return Array.from({length:8},(_,r)=>{
  let str='',n=0;for(let i=0;i<8;i++){const p=map[loc(i,7-r)];if(p){if(n)str+=n;n=0;str+=p}else n++}return str+(n||'')
 }).join('/')+' w - - 0 1'
}
function make(id,stage,variant=0){
 const w=worlds.find(x=>x.id===id);if(!w||!Number.isInteger(stage)||stage<1||stage>5||![0,1].includes(variant))throw Error('Unknown stage')
 
 if(routes[id]){
  const [start,...items]=variant?trailB[id][stage-1].split(' '):routes[id][stage-1]
  let blocks=(variant?(fences[id][stage-4]||'').split(' ').filter(Boolean):obstacles[id][stage-1]).filter(x=>x!==start&&!items.includes(x))
  return {kind:'collect',piece:id,start,items,blocks,limit:stage===1?1:stage===2?items.length+1:items.length+3}
 }
 const [piece,start,target,extra]=(variant?tacticB:tactics)[id][stage-1]
 const map={ ['a1']:'K',['h7']:'k',[start]:piece.toUpperCase()}
 for(const entry of extra.split(';')){const [s,p]=entry.split(':');map[s]=p}
 return {kind:id,piece,start:start,target:target,fen:fenOf(map),limit:1}
}
function init(m){return m.kind==='collect'?{pos:m.start,items:m.items.slice(),moves:0,done:false}:{fen:m.fen,moves:0,done:false}}
function inspect(m,state,to){
 if(state.done||!sq(to)||state.moves>=m.limit)return {ok:false}
 if(m.kind==='collect'){
  if(!movement(m,state.pos,to))return {ok:false}
  return {ok:true,collected:state.items.includes(to)}
 }
 const g=new Chess(state.fen),move=g.moves({square:m.start,verbose:true}).find(a=>a.to===to&&!a.promotion)
 if(!move)return {ok:false}
 g.move(move)
 const at=s=>g.get(s)
 const occupied=s=>!!at(s)
 let goal=false
 if(m.kind==='protect'){
  goal=!!at(m.target)&&at(m.target).color==='w'&&attacks(m.piece,to,m.target,occupied)
 }else if(move.captured&&to===m.target){
  goal=m.kind==='capture'||squares.some(s=>s!==to&&at(s)?.color==='w'&&attacks(at(s).type,s,to,occupied))
 }
 return {ok:true,collected:goal,goal,fen:g.fen()}
}
function step(m,state,to){
 const r=inspect(m,state,to)
 if(!r.ok)return {ok:false,state}
 if(m.kind==='collect'){
  const items=state.items.filter(x=>x!==to),moves=state.moves+1
  return {...r,state:{pos:to,items,moves,done:items.length===0}}
 }
 if(!r.goal)return {ok:false,state}
 return {...r,state:{fen:r.fen,moves:state.moves+1,done:true}}
}
function verify(m,moves){
 if(!Array.isArray(moves)||moves.length<1||moves.length>m.limit)return false
 let s=init(m)
 for(const t of moves){const r=step(m,s,t);if(!r.ok)return false;s=r.state}
 return s.done
}
function possible(m,state){return squares.filter(t=>inspect(m,state,t).ok)}
function solve(m,state=init(m)){
 if(state.done)return []
 if(m.kind!=='collect'){
  for(const t of squares)if(step(m,state,t).ok)return [t]
  return null
 }
 // Each position and remaining item set needs only its shortest path.
 const queue=[[state,[]]],seen=new Set([state.pos+state.items.join('')]),edges=new Map()
 for(let i=0;i<queue.length;i++){
  const [s,trail]=queue[i]
  if(s.moves+s.items.length>m.limit)continue
  if(!edges.has(s.pos))edges.set(s.pos,squares.filter(t=>movement(m,s.pos,t)))
  for(const t of edges.get(s.pos)){
   const items=s.items.filter(x=>x!==t)
   if(!items.length)return [...trail,t]
   const key=t+items.join('')
   if(seen.has(key))continue
   seen.add(key);queue.push([{pos:t,items,moves:s.moves+1},[...trail,t]])
  }
 }
 return null
}
function validateCustom(id,variant,input){
 const {world,stage}=parse(id),base=make(world,stage,variant)
 const fail=()=>{throw Error('Check the position, squares and move limit. The mission must be solvable.')}
 if(!input||!sq(input.start))fail()
 let m
 if(base.kind==='collect'){
  const items=input.items,blocks=input.blocks,limit=input.limit
  if(!Array.isArray(items)||items.length<1||items.length>6||!Array.isArray(blocks)||blocks.length>12||!Number.isInteger(limit)||limit<1||limit>12||![...items,...blocks].every(sq)||new Set([input.start,...items,...blocks]).size!==1+items.length+blocks.length)fail()
  if(world==='p'&&[input.start,...items].some(s=>s[1]==='8'||s[1]==='1'))fail()
  m={kind:base.kind,piece:base.piece,start:input.start,items:items.slice(),blocks:blocks.slice(),limit}
 }else{
  if(typeof input.fen!=='string'||input.fen.length>120||!sq(input.target)||!/^([prnbqkPRNBQK1-8]+\/){7}[prnbqkPRNBQK1-8]+ w - - 0 1$/.test(input.fen))fail()
  const g=new Chess();if(!g.load(input.fen))fail()
  const a=g.get(input.start),b=g.get(input.target)
  if(!a||a.color!=='w'||!b||b.color!==(base.kind==='protect'?'w':'b')||b.type==='k'||input.start===input.target||g.in_check())fail()
  if(squares.filter(s=>g.get(s)?.type==='k'&&g.get(s)?.color==='w').length!==1||squares.filter(s=>g.get(s)?.type==='k'&&g.get(s)?.color==='b').length!==1||squares.some(s=>g.get(s)?.type==='p'&&['1','8'].includes(s[1])))fail()
  const reverse=new Chess(input.fen.replace(' w ',' b '));if(reverse.in_check())fail()
  m={kind:base.kind,piece:a.type,start:input.start,target:input.target,fen:g.fen(),limit:1}
 }
 if(!solve(m))fail()
 return m
}
const ids=worlds.flatMap(w=>levels.map((_,i)=>w.id+'-'+(i+1)))
function parse(id){if(!ids.includes(id))throw Error('Unknown stage');const [world,number]=id.split('-');return {world,stage:+number}}
return {worlds,levels,names,squares,ids,make,init,step,inspect,possible,verify,solve,parse,sq,clone,fenOf,validateCustom}
})
