'use strict';
const el=id=>document.getElementById(id)
let zh=false
try{zh=localStorage.ycalang==='zh'}catch{}
const tr=(en,cn)=>zh?cn:en
function translate(){
 document.documentElement.lang=tr('en','zh-Hant')
 document.querySelectorAll('[data-en]').forEach(n=>n.textContent=tr(n.dataset.en,n.dataset.zh))
 el('language').textContent=tr('繁體中文','English')
}
const shapes={
 p:'<path d="M18 37Q18 32 22 28L21 23A8 8 0 1 1 29 23L28 28Q32 32 32 37Z"/>',
 r:'<path d="M13 9H19V14H22V9H28V14H31V9H37V20L33 23V33L36 37H14L17 33V23L13 20Z"/><path d="M14 20H36M18 24H32M17 33H33"/>',
 b:'<circle cx="25" cy="8" r="3"/><path d="M16 29Q9 22 25 10Q41 22 34 29L31 32L36 37H14L19 32Z"/><path d="M29 15L23 23M17 28H33M19 32H31"/>',
 n:'<path d="M14 37Q15 31 23 26L26 20L16 26Q9 27 10 21L18 11L17 5L24 9Q38 7 38 37Z"/><path d="M27 13Q35 17 33 32"/><circle cx="20" cy="15" r="1.2" fill="currentColor"/>',
 q:'<path d="M15 30L8 14L18 21L16 10L23 20L25 7L28 20L35 10L32 21L42 14L35 30L32 33L36 37H14L18 33Z"/>'+[[8,14],[16,10],[25,7],[35,10],[42,14]].map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="2.5"/>').join('')+'<path d="M15 30Q25 26 35 30M18 33H32"/>',
 k:'<path stroke-width="3" d="M25 4V16M20 8H30"/><path d="M15 30C1 15 15 11 25 20C35 11 49 15 35 30L32 33L36 37H14L18 33Z"/><path d="M25 20V28M15 30Q25 26 35 30M18 33H32"/>'
}
function icon(p){
 let w=p.color==='w'
 return '<svg aria-hidden="true" viewBox="0 0 50 50" stroke="#12251f" stroke-linejoin="round" stroke-linecap="round" stroke-width="2" color="#13231c" fill="'+(w?'#fffef6':'#172822')+'">'+shapes[p.type].replace(/<path d="([^"]+)"\/>$/,(a,b)=>b.endsWith('Z')?a:'<path stroke="'+(w?'#172822':'#bdd0c4')+'" fill="none" d="'+b+'"/>')+'<path d="M14 37H36L39 43H11Z"/><path stroke="'+(w?'#172822':'#bdd0c4')+'" d="M15 37H35"/>'+(p.type==='n'?'<circle fill="'+(w?'#172822':'white')+'" stroke="none" cx="20" cy="15" r="1.6"/>':'')+'</svg>'
}
let game=new Chess(),start=game.fen(),stack=[],selected='',flipped=false,worker=null,busy=false,timeout,broken=false
const ai=()=>el('mode').value!=='both'&&game.turn()!==el('mode').value
const message=s=>el('feed').textContent=s
function render(){
 const end=game.game_over(),turn=game.turn()==='w'?tr('White','白方'):tr('Black','黑方')
 el('turn').textContent=game.in_checkmate()?tr('Checkmate · ','將死 · ')+(game.turn()==='b'?tr('White wins','白方勝'):tr('Black wins','黑方勝')):game.in_stalemate()?tr('Stalemate','逼和'):end?tr('Draw','和局'):turn+tr(' to move','走棋')+(game.in_check()?tr(' · Check',' · 將軍'):'')
 let board=el('board'),last=stack.at(-1),legal=selected?game.moves({square:selected,verbose:true}):[]
 board.replaceChildren()
 for(let j=0;j<64;j++){
  const i=flipped?63-j:j,col=i%8,row=i>>3,s='abcdefgh'[col]+(8-row),p=game.get(s),b=document.createElement('button')
  b.className='sq'+((col+row)%2?' dark':'')+(last&&(last.from===s||last.to===s)?' last':'')+(selected===s?' selected':'')+(legal.some(m=>m.to===s)?p?' target take':' target':'')+(p?.type==='k'&&p.color===game.turn()&&game.in_check()?' check':'')
  b.setAttribute('aria-label',s+(p?' '+(p.color==='w'?tr('White','白'):tr('Black','黑'))+' '+tr({p:'pawn',n:'knight',k:'king',q:'queen',b:'bishop',r:'rook'}[p.type],{p:'兵',n:'馬',k:'王',q:'后',b:'象',r:'車'}[p.type]):''))
  b.innerHTML=(p?icon(p):'')+(j%8?'':'<i>'+s[1]+'</i>')+(j<56?'':'<i class=file>'+s[0]+'</i>')
  b.dataset.s=s;b.draggable=!!p;b.ondragstart=e=>{if(tool!=='move'||!p||busy||game.turn()!==p.color||ai()){e.preventDefault();return}e.dataTransfer.setData('text/plain',s)}
  b.ondragover=e=>e.preventDefault()
  b.ondrop=e=>{e.preventDefault();let a=e.dataTransfer.getData('text/plain');if(tool==='move'&&/^[a-h][1-8]$/.test(a)&&a!==s){selected='';tap(a);tap(s)}}
  b.onclick=()=>tap(s);board.append(b)
 }
 let list=el('moves');list.replaceChildren()
 let number=Number(start.split(' ')[5])
 function cell(x){let a=document.createElement('span');a.textContent=x;list.append(a)}
 stack.forEach((m,i)=>{if(m.color==='w'||!i)cell(number+'.');if(i===0&&m.color==='b')cell('…');cell(m.san);if(m.color==='b')number++})
 if(!stack.length)cell('—')
 list.scrollTop=list.scrollHeight
 el('levelLabel').hidden=el('mode').value==='both'
 el('undo').disabled=!stack.length
 for(let id of ['hint','analyse'])el(id).disabled=end||busy||ai()||broken
 el('retry').hidden=!broken
 el('status').textContent=broken?tr('Offline','無法載入'):busy?tr('Thinking…','思考中…'):url?tr('Ready · 9.0','就緒 · 9.0'):tr('Practice · 9.0','練習 · 9.0')
 decorate()
}
function tap(s){if(intercept(s))return
 if(busy||ai()||game.game_over())return
 if(game.get(s)?.color===game.turn()){selected=selected===s?'':s;render();return}
 if(!selected)return
 let options=game.moves({square:selected,verbose:true}).filter(x=>x.to===s)
 if(!options.length){selected='';render();return}
 if(!options[0].promotion)return play(options[0])
 el('choices').replaceChildren()
 options.forEach(m=>{let b=document.createElement('button');b.innerHTML=icon({color:m.color,type:m.promotion});b.setAttribute('aria-label',m.promotion);b.onclick=()=>{el('promo').close();play(m)};el('choices').append(b)})
 el('promo').showModal()
}
const uci=m=>m.from+m.to+(m.promotion||'')
function play(m){if(!data||locked)return;if(liveMove(m))return;best8='';art=[];let move=game.move(m);if(!move)return fail();stack.push(move);if(!finishTask()){refresh();if(typeof queue9==='function')queue9()}}
let generation=0;function stop(){generation++;clearTimeout(timeout);worker?.terminate();worker=null;busy=false}
function fail(reason){
 stop();release();broken=true
 message((typeof reason==='string'?reason:'SF77 · '+tr('No legal reply','沒有合法回應'))+' · '+tr('Press Retry','請重試'));render()
}
function refresh(){
 stop();selected='';broken=false
 message(game.game_over()?el('turn').textContent:tr('Try a move or ask for a hint.','請走棋或按提示。'))
 render()
 if(game.game_over())message(el('turn').textContent)
 else if(ai())search('play')
}
async function search(kind){if(!allowed(kind))return;const ticket=generation
 if(busy||game.game_over())return
 busy=true;broken=false;selected='';render()
 message(kind==='play'?tr('Choosing a reply…','選擇走法…'):tr('Checking the position…','分析中…'))
 let w,score='',pv='',level=kind==='play'?Number(el('level').value):20
 let engineAddress
 try{engineAddress=await engineFile()}catch(e){
 if(ticket===generation)fail('SF71 · '+(e.message||'Download failed'));return
 }
 try{if(ticket!==generation)return;if(!allowed(kind)){stop();render();return}worker=w=new Worker(engineAddress)}catch{if(ticket===generation)fail('SF75 · '+tr('Worker blocked','瀏覽器封鎖引擎'));return}
 timeout=setTimeout(()=>{if(worker===w)fail('SF76 · '+tr('Engine timed out','引擎逾時'))},25000)
 const send=s=>w.postMessage(s)
 w.onerror=()=>{if(worker===w)fail('SF78 · '+tr('Worker failed to start','引擎啟動失敗'))}
 w.onmessage=event=>{
 if(worker!==w)return
 let line=String(event.data).trim()
 if(line==='uciok'){send('setoption name Skill Level value '+level);send('isready')}
 if(line==='readyok'){
 send('position fen '+start+(stack.length?' moves '+stack.map(uci).join(' '):''))
 send('go movetime '+Math.min(budget(),level===0?220:level===6?450:level===18?850:1250))
 }
 let result=line.match(/score (cp|mate) (-?\d+)/)
 if(result){
 let val=Number(result[2])*(game.turn()==='w'?1:-1)
 score=result[1]==='mate'?(val>0?tr('White','白'):tr('Black','黑'))+tr(' mates in ','將死步數 ')+Math.abs(val):tr('White eval ','白方評估 ')+(val>0?'+':'')+(val/100).toFixed(2)
 pv=line.split(' pv ')[1]||''
 }
 if(!line.startsWith('bestmove '))return
 stop()
 let best=game.moves({verbose:true}).find(m=>uci(m)===line.split(' ')[1])
 if(!best)return fail()
 if(kind==='test'){message(tr('Stockfish passed · Legal move ','引擎測試通過 · 合法走法 ')+best.san);render();return}
 if(kind==='play')return play(best)
 if(kind==='hint'){
 hintCounts.set(game.fen(),(hintCounts.get(game.fen())||0)+1)
 if(data.teaching.show&&data.teaching.mode==='learn')art=[{t:'arrow',a:best.from,b:best.to,c:'green'}]
 selected=best.from;message(tr('Look at the piece on ','看看這格的棋子 ')+best.from+'.')}
 else{
 if(review8===game.fen()){best8=uci(best);art=art.filter(x=>x.c!=='green');art.push({t:'arrow',a:best.from,b:best.to,c:'green'})}
 let trial=new Chess(game.fen()),moves=[]
 for(let item of pv.split(' ').slice(0,5)){let m=trial.moves({verbose:true}).find(m=>uci(m)===item);if(!m)break;trial.move(m);moves.push(m.san)}
 message(tr('Best move ','最佳走法 ')+best.san+' · '+score+'\n'+moves.join('  '))
 }
 render()
 }
 send('uci')
}
function reset(g){review8=null;best8='';art=[];anchor='';game=g;start=g.fen();stack=[];flipped=el('mode').value==='b';el('problem').textContent='';refresh()}
el('hint').onclick=()=>search('hint')
el('analyse').onclick=()=>search('analysis')
el('retry').onclick=()=>search(ai()?'play':'analysis')
el('mode').onchange=()=>{flipped=el('mode').value==='b';refresh()}
el('level').onchange=refresh
el('language').onclick=()=>{zh=!zh;translate();paint(true);refresh()}
el('flip').onclick=()=>{flipped=!flipped;render()}
el('reset').onclick=()=>reset(new Chess())
el('undo').onclick=()=>{art=[];
 if(!stack.length)return
 do{stack.pop();game.undo()}while(stack.length&&ai())
 if(ai())el('mode').value='both'
 refresh()
}
el('current').onclick=()=>el('fen').value=game.fen()
el('example').onclick=()=>el('fen').value='7k/8/5KQ1/8/8/8/8/8 w - - 0 1'
el('load').onclick=()=>{
 const f=el('fen').value.trim().split(/\s+/).join(' ')
 if(!validFen(f)){el('problem').textContent=tr('Check your FEN and both kings.','請檢查 FEN 和雙方的王。');return}
 el('mode').value='both';reset(new Chess(f))
}
el('pgn').onclick=()=>{
 let outcome=game.in_checkmate()?game.turn()==='b'?'1-0':'0-1':game.in_draw()?'1/2-1/2':'*'
 game.header('Event','Yunlin practice','Result',outcome)
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([game.pgn()],{type:'application/x-chess-pgn'}));a.download='Yunlin-practice.pgn';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
