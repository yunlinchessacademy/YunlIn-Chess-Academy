const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),{Chess}=require('../public/rules')
const env={window:{}}
vm.runInNewContext(fs.readFileSync('dist/board20.js','utf8'),env)
const {result202,simple202}=env.window.Yun20,puzzles=require('../public/puzzles20.json')
function move(g,u){assert(g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'}))}
for(const p of puzzles){
 const g=new Chess(p.f),line=[]
 for(const u of p.a){
 move(g,u);line.push(u)
 const r=result202(p,g,line)
 assert.equal(r.left,(p.a.length+1)/2-Math.ceil(line.length/2))
 assert.equal(r.reason,line.length===p.a.length?'win':'',p.f)
 }
}
const p=puzzles[475],g=new Chess(p.f),line=[]
for(let i=0;i<3;i++){
 const m=g.moves({verbose:true}).find(x=>!x.san.includes('#')&&!x.captured&&x.piece!=='k')
 const u=m.from+m.to
 move(g,u);line.push(u)
 assert.equal(result202(p,g,line).reason,i<2?'':'limit')
 if(i<2){
 const f=g.fen(),reply=simple202(g)
 assert.equal(g.fen(),f)
 move(g,reply);line.push(reply)
 assert.equal(result202(p,g,line).left,2-i)
 }
}
const alt={l:2,f:'7k/8/5KQ1/8/8/8/8/8 w - - 0 1',a:['g6h6']}
let a=new Chess(alt.f);move(a,'g6g7')
assert.equal(result202(alt,a,['g6g7']).reason,'win')
assert.equal(result202({...alt,custom:true},a,['g6g7']).reason,'mate')
a=new Chess(alt.f);move(a,'g6f7')
assert.equal(result202(alt,a,['g6f7']).reason,'stalemate')
console.log('20.2 · 500 scored lines, alternate mate, coach line, stalemate, three wrong moves and two legal replies passed',line)
