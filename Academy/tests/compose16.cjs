// Editorial source for the fixed, precomputed course. Each row is one lesson.
// Explicit routes, obstacles and knight sentries. No runtime generator.
const P=require('../public/path16'),F=require('../public/foundations-rules'),fs=require('fs')
const plans=[
['b2 c2','b2 c3','b2 c3 c4','b2 b3 c4 d3','b2 d2 c4|c2','b2 c4 e4 d2|c3','b2 d3 e2||d5','b2 b4 d5||e2','b2 c3 e3 d5||d6','b2 b4 d5 f4 e2||a5'],
['a3 e3','d2 d6','b2 b5 e5','a2 d2 d5 b5','a2 e2|c2','b2 e2 e5 b5|c3','a1 a5 d5 d3 f3|a3','b2 b5 e5 e2|c5 d2','a2 c2 c6 f6 f4|b2 e6','a1 a6 d6 d3 f3 f1|a4 c4 d5'],
['b2 d4','e2 b5','a1 c3 e1','b2 d4 f2','a1 e5|c3','a2 c4 e2 f3|b3','b1 e4 c6 a4|d3','a1 d4 b6 f6|c3','b2 e5 d2 a5 f2|d4','a1 e5 b6 f2 d4|c3 e3'],
['b2 b6','a1 d4','b2 e2 c4','a2 d5 d2 f4','a2 e2|c2','a1 d4 f2 b2|c3','b2 e5 e2 b5|c3 c4','a2 d5 f3 b3 e6|b2 e4','a1 a5 d2 f4 d6|b2 e3 c5','a2 b5 e2 f6 c4 b1|c2 d3 b4'],
['b2 c4','a1 c2','b2 d3 b4','a2 c3 e2 d4','b2 d3 c5|c2 c3','a1 b3 d4 f3|a2 b2 c3','b2 e4 a5|d3 c4','a2 c2 e4 b5|b4 d3','b1 e2 c5 a4 f5|d2 c3 e4','a1 e1 f4 c6 b3|c2 c4 e3'],
['b2 b3','b2 b4','b2 b3 b4','b2 b4 b5','b2 c3*','b2 b3 c4* d5*','b2 c3* b4* b5','b2 b4 c5* b6*','b2 b3 c4* c5 d6* d7','b2 c3* d4* d5 c6* d7*']
]
const seen=new Set(),book={}
function add(c,l,m){
 const key=c+'/'+String(l).padStart(2,'0'),group=book[key]??=[]
 const sig=m.fen||[m.piece,m.start,...m.items.slice().sort(),':',...m.blocks.slice().sort(),':',...m.guards].join(',')
 if(seen.has(sig)||group.length===10)return
 seen.add(sig);group.push(m)
}
function tr(s,d,i,j){let x=s.charCodeAt(0)-97,y=+s[1]-1
 if(d&4)[x,y]=[y,x]
 if(d&1)x=7-x;if(d&2)y=7-y
 x+=i;y+=j
 return x>=0&&x<8&&y>=0&&y<8?'abcdefgh'[x]+(y+1):'-'
}
for(const [ci,rows] of plans.entries())for(let l=1;l<=10;l++){
 const c=P.courses[ci],parts=rows[l-1].split('|').map(s=>s?s.split(' '):[])
 const shifts=[0,1,-1,2,-2,3,-3,4,-4,5,-5]
 outer:for(const j of shifts)for(const i of shifts)for(const d of ci===5?[0,1]:l===1||l===2?[0,1,2,3]:[0,1,2,3,4,5,6,7]){
  const [[start,...items],blocks=[],guards=[]]=parts.map(a=>a.map(s=>tr(s,d,i,j)))
  if([start,...items,...blocks,...guards].includes('-'))continue
  const takes=items.filter((_,k)=>parts[0][k+1].endsWith('*'))
  try{add(c,l,P.compile(c,{start,items,blocks,guards,takes}))}catch(e){continue}
  if(book[c+'/'+String(l).padStart(2,'0')]?.length===10)break outer
 }
 const n=book[c+'/'+String(l).padStart(2,'0')]?.length;if(n!==10)console.log(c,l,n)
}
for(const [ci,kind] of ['protect','capture','final'].entries())for(let l=1;l<=5;l++){
 const c=P.courses[ci+6],key=c+'/0'+l
 outer:for(const [i,j] of [[0,0],[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1],[2,0],[0,2],[0,-2],[-2,0],[2,-1]])for(let v=0;v<2;v++)for(const d of [0,1]){
  const m=F.make(kind,l,v),g=new (require('../public/rules').Chess)(m.fen),map={}
  for(const a of F.squares){let p=g.get(a);if(!p)continue
   map[tr(a,d,p.type==='k'?0:i,p.type==='k'?0:j)]=p.color==='w'?p.type.toUpperCase():p.type}
  if(map['-']||Object.keys(map).length!==g.board().flat().filter(Boolean).length)continue
  try{add(c,l,P.compile(c,{fen:F.fenOf(map),start:tr(m.start,d,i,j),target:tr(m.target,d,i,j)}))}catch{continue}
  if(book[key]?.length===10)break outer
 }
 if(book[key]?.length!==10)console.log(c,l,book[key]?.length)
}
for(const [i,recipe] of ['h8:k f7:K g5:Q','h8:k f7:K b3:R','h8:k f6:K g2:Q','h8:k g8:r g7:p h7:p a1:K e5:N','h8:k g7:p h7:p f7:p a1:K c2:R'].entries()){
 const key='checkmate/0'+(i+1)
 outer:for(const a of ['g5','b3','g2','e5','c2',...F.squares].slice(i))for(const d of i<3?[0,1,2,3,4,5,6,7]:[0,1]){
  const map={};let start
  for(const entry of recipe.split(' ')){const [b,p]=entry.split(':');let moving='QRN'.includes(p);if(moving)start=tr(a,d,0,0);map[moving?start:tr(b,d,0,0)]=p}
  if(Object.keys(map).length!==recipe.split(' ').length)continue
  try{add('checkmate',i+1,P.compile('checkmate',{start,fen:F.fenOf(map)}))}catch{continue}
  if(book[key]?.length===10)break outer
 }
 if(book[key]?.length!==10)console.log(key,book[key]?.length)
}
// Keep the first demonstration. Vary the distance, angle or detour across
// the other nine fixed drills, preserving the lesson's movement objective.
for(const [key,group] of Object.entries(book)){
 const [course,num]=key.split('/'),level=+num
 if(course==='pawn'||group[0].fen)continue
 for(let j=1;j<10;j++){
  const m=group[j],last=m.items.at(-1),targets=F.squares.slice()
  const priority=['e6','c3','f6','h4','d3','a5','b3','f2','c5','f7'][j]
  targets.sort((a,b)=>Math.abs(F.squares.indexOf(a)-F.squares.indexOf(priority))-Math.abs(F.squares.indexOf(b)-F.squares.indexOf(priority)))
  for(const dest of targets){
   if(level===1&&course==='rook'&&m.start[1]!==dest[1])continue
   if(level===2&&course==='rook'&&m.start[0]!==dest[0])continue
   const diag=m.start[1]!==dest[1]&&m.start[0]!==dest[0]
   if(level<3&&(course==='king'||course==='queen')&&diag!==(level===2))continue
   if(level<3&&course==='bishop'&&Math.sign((m.start[1]-dest[1])*(m.start.charCodeAt(0)-dest.charCodeAt(0)))!==Math.sign((m.start[1]-last[1])*(m.start.charCodeAt(0)-last.charCodeAt(0))))continue
   if(dest===last||m.items.includes(dest))continue
   const items=[...m.items.slice(0,-1),dest]
   if(level===5&&['rook','bishop','queen'].includes(course))continue
   try{
    const v=P.compile(course,{...m,items})
    const sig=[v.piece,v.start,...v.items.slice().sort(),':',...v.blocks.slice().sort(),':',...v.guards].join(',')
    if(seen.has(sig)||v.min<m.min||v.min>m.min+(level>=4&&j>=5?1:0))continue
    group[j]=v;seen.add(sig);break
   }catch{}
  }
 }
}
console.log('Count',Object.values(book).flat().length)
fs.writeFileSync('public/course16.js','(function(){const book='+JSON.stringify(book)+';if(typeof module!=="undefined")module.exports=book;else window.Book16=book})()\n')
