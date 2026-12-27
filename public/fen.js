const ChessForFen=typeof module!=="undefined"?require("./rules.js").Chess:Chess
function validFen(f){
 const g=new ChessForFen(),parts=f.split(' '),board=parts[0]
 if(parts.length!==6||!/^\d{1,4}$/.test(parts[4])||!/^\d{1,5}$/.test(parts[5])||!g.load(f))return false
 if(/[pP]/.test(board.split('/')[0]+board.split('/')[7]))return false
 for(let c of ['w','b']){
 let pcs=g.board().flat().filter(x=>x?.color===c)
 if(pcs.length>16||pcs.filter(x=>x.type==='k').length!==1||pcs.filter(x=>x.type==='p').length>8)return false
 }
 for(let key of parts[2])if(key!=='-'){
 let side=key===key.toUpperCase()?'w':'b',rank=side==='w'?1:8,r=g.get((key.toLowerCase()==='q'?'a':'h')+rank),k=g.get('e'+rank)
 if(r?.color!==side||r.type!=='r'||k?.color!==side||k.type!=='k')return false
 }
 if(parts[3]!=='-'){
 let target=parts[3],p=g.get(target[0]+(parts[1]==='w'?5:4))
 if(g.get(target)||p?.type!=='p'||p.color===parts[1])return false
 }
 let other=new ChessForFen(board+' '+(g.turn()==='w'?'b':'w')+' - - 0 1')
 return !other.in_check()
}
if(typeof module!=="undefined") module.exports=validFen
