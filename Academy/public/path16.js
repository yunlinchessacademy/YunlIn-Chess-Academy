(function(F,Game,valid){
const courses=['king','rook','bishop','queen','knight','pawn','protection','capture','team','checkmate'], codes='krbqnp'
const squares=F.squares,ok=F.sq,assert=(v,msg='Check the position')=>{if(!v)throw Error(msg)}
const x=s=>s.charCodeAt(0)-97,y=s=>Number(s[1])-1
function attack(type,a,b,occupied){
 const dx=x(b)-x(a),dy=y(b)-y(a),i=Math.abs(dx),j=Math.abs(dy)
 if(a===b)return false
 if(type==='p')return i===1&&dy===1
 if(type==='n')return i*j===2
 if(type==='k')return Math.max(i,j)===1
 if(!(type==='q'||type==='b'||type==='r')||!((type!=='b'&&i*j===0)||(type!=='r'&&i===j)))return false
 for(let d=1;d<Math.max(i,j);d++)if(occupied(String.fromCharCode(97+x(a)+d*Math.sign(dx))+(1+y(a)+d*Math.sign(dy))))return false
 return true
}
function edges(m,a){
 const busy=s=>m.blocks.includes(s)||m.guards.includes(s)
 return squares.filter(b=>{
  if(busy(b)||m.guards.some(g=>attack('n',g,b,busy)))return false
  if(m.piece!=='p')return attack(m.piece,a,b,busy)
  if(y(b)===7)return false
  if(m.takes.includes(b))return attack('p',a,b,busy)
  return x(a)===x(b)&&(y(b)===y(a)+1||y(a)===1&&y(b)===3&&!busy(a[0]+'3')&&!m.takes.includes(a[0]+'3'))
 })
}
function solve(m,from=m.start,items=m.items){
 if(m.fen)return m.answers.length?[m.answers[0]]:null
 if(!items.length)return []
 const all=(1<<items.length)-1,graph={},queue=[[from,all,[]]],seen=new Set([from+all])
 for(let i=0;i<queue.length;i++){
  const [sq,bits,path]=queue[i]
  for(const dest of (graph[sq]??=edges(m,sq))){
   const j=items.indexOf(dest),left=j<0?bits:bits&~(1<<j),key=dest+left
   if(!left)return path.concat(dest)
   if(!seen.has(key)){seen.add(key);queue.push([dest,left,path.concat(dest)])}
  }
 }
 return null
}
function compile(course,raw){
 const ci=courses.indexOf(course)
 assert(ci>=0&&raw&&ok(raw.start),'Choose a starting square')
 const start=raw.start
 if(ci<6){
  const {items,blocks=[],guards=[],takes=[]}=raw
  assert([items,blocks,guards,takes].every(a=>Array.isArray(a)&&a.every(ok))&&items.length>0&&items.length<=6&&blocks.length<=12&&guards.length<=3,'Use 1–6 rewards, up to 12 rocks and 3 sentries')
  const all=[start,...items,...blocks,...guards]
  assert(new Set(all).size===all.length&&takes.every(t=>items.includes(t))&&(!takes.length||ci===5)&&(!guards.length||ci===0),'Keep each square unique')
  if(ci===5)assert([start,...items].every(s=>y(s)>0&&y(s)<7),'White pawns train on ranks 2–7')
  assert(!guards.some(g=>attack('n',g,start)),'Start on a safe square')
  const m={piece:codes[ci],start,items,blocks,guards,takes}
  const best=solve(m);assert(best,'No route collects all the rewards')
  return {...m,min:best.length}
 }
 let {target,fen}=raw
 assert(typeof fen==='string'&&fen.length<110&&fen.endsWith(' w - - 0 1')&&valid(fen),'Use a legal position with both kings, ending in w - - 0 1')
 const g=new Game(fen),p=g.get(start),t=ok(target)&&g.get(target)
 assert(p?.color==='w'&&(ci===9||t&&t.type!=='k'&&t.color===(ci===6?'w':'b')&&start!==target),'Check the white mover and the target')
 let answers=[]
 for(const mv of g.moves({square:start,verbose:true})){
  if(mv.promotion&&mv.promotion!=='q')continue
  const b=mv.to
  g.move(mv)
  const supports=s=>attack(g.get(s).type,s,target,z=>!!g.get(z))
  const good=ci===9?g.in_checkmate():ci===6?supports(b):b===target&&(ci===7||squares.some(s=>g.get(s)?.color==='w'&&s!==b&&supports(s)))
  g.undo();if(good)answers.push(b)
 }
 assert(answers.length,'No solution for this mover and goal')
 return {start,piece:p.type,fen,target:ci===9?'':target,answers,min:1}
}
function replay(m,moves){
 assert(Array.isArray(moves)&&moves.length<=100&&moves.every(ok),'Invalid moves')
 if(m.fen){
  assert(!moves.length||moves.length===1&&m.answers.includes(moves[0]),'Try another move')
  const game=new Game(m.fen);if(moves.length)game.move({from:m.start,to:moves[0],promotion:'q'})
  return {pos:moves[0]||m.start,done:!!moves.length,game}
 }
 let pos=m.start,items=m.items
 for(const t of moves){assert(items.length&&edges(m,pos).includes(t),'Try another square');pos=t;items=items.filter(a=>a!==t)}
 return {pos,items,done:!items.length}
}
function passes(m,moves,extra=0){try{return Array.isArray(moves)&&moves.length<=m.min+extra&&replay(m,moves).done}catch{return false}}
const obj={courses,codes,edges,solve,compile,replay,passes,attack}
if(typeof module!=='undefined')module.exports=obj;else window.Path16=obj
})(...(typeof module!=='undefined'?[require('./foundations-rules'),require('./rules').Chess,require('./fen')]:[Foundations,Chess,validFen]))
