const names=['Very easy','Easy','Beginner','Intermediate','Hard','Expert'],cn=['入門','簡單','初級','中級','困難','高手']
const prompts=['Capture the pawn.','Escape check and take the queen.','Checkmate in one.','Check with your knight, then win the queen.','Checkmate in two.','Checkmate in three.']
const chinese=['吃掉小兵。','解除將軍並吃掉皇后。','一步將死。','用馬將軍，再吃掉皇后。','兩步將死。','三步將死。']
const phrases=['Capture the pawn.','Get out of check.','Checkmate in one.','Make a knight fork.','Find a forcing move.','Plan three moves ahead.']
const lessons=['Capture by moving onto the pawn’s square.','Taking the attacker can protect your king.','A checked king with no legal escape is checkmated.','A fork attacks two targets at once.','A forcing move limits the replies.','Work backwards from the final checkmate.']
const tips=['移到小兵的格子就能吃掉它。','吃掉攻擊的棋子可以保護國王。','被將軍且無合法解法就是將死。','雙重攻擊能同時威脅兩個目標。','強制著法可以限制對手的回應。','從最後的將死局面倒推。']
const coords=Array.from({length:64},(_,i)=>'abcdefgh'[i%8]+(8-(i>>3)))
const catalog=bank.map((v,i)=>({...v,id:String(i+1)}))
function validDate(){return new Date(Date.now()+28800000).toISOString().slice(0,10)}
function list(h){
 const overrides=h.items20||{}
 return catalog.map(p=>overrides[p.id]||p).concat(Object.values(overrides).filter(p=>/^C\d+$/.test(p.id)))
}
function eligible(h,day=validDate()){
 return list(h).filter(p=>!p.hidden&&h['level20'+p.l]!=='No'&&(!p.start||day>=p.start)&&(!p.end||day<=p.end))
}
function box20(host){
 const shadow=host.shadowRoot||host.attachShadow({mode:'open'})
 shadow.innerHTML='<style>'+css20+'</style><div></div>'
 return shadow.lastChild
}
function board(node,g,click,selected='',moves=[],last='',flip=false){
 const order=flip?[...coords].reverse():coords
 node.innerHTML=order.map((s,i)=>{
 const p=g.get(s),name=p?(p.color==='w'?'White ':'Black ')+({k:'king',q:'queen',n:'knight',b:'bishop',r:'rook',p:'pawn'})[p.type]:'empty'
 const cls=[(i+(i>>3))%2?'dark':'',s===selected?'selected':'',moves.includes(s)?'legal'+(p?' take':''):'',last.includes(s)?'last':''].join(' ')
 return '<button type="button" data-sq="'+s+'" class="'+cls+'" draggable="'+!!p+'" aria-label="'+s+' '+name+'">'+(p?icon(p):'')+(!(i%8)?'<i>'+s[1]+'</i>':'')+(i>=56?'<b>'+s[0]+'</b>':'')+'</button>'
 }).join('')
 const sq=ev=>ev.target.closest('button')?.dataset.sq
 node.onclick=ev=>{if(sq(ev))click(sq(ev))}
 node.ondragstart=ev=>{ev.dataTransfer.setData('text/plain',sq(ev))}
 node.ondragover=ev=>ev.preventDefault()
 node.ondrop=ev=>{ev.preventDefault();const from=ev.dataTransfer.getData('text/plain');if(order.includes(from)&&sq(ev)&&from!==sq(ev))click(sq(ev),from)}
}
function makeMove(g,u){return g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'})}
function verify(f,line){
 if(!/^[prnbqkPRNBQK1-8/]+ [wb] (?:-|K?Q?k?q?) (?:-|[a-h][36]) [0-9]+ [1-9][0-9]*$/.test(f)||f.length>120)throw Error('Enter a complete six-field FEN.')
 const g=new Chess()
 if(!g.load(f))throw Error('Check FEN and side to move.')
 let pieces=g.board().flat().filter(Boolean)
 for(const c of ['b','w'])if(pieces.filter(p=>p.color===c&&p.type==='k').length!==1||pieces.filter(p=>p.color===c).length>16)throw Error('Use one king per side and at most 16 pieces.')
 if(g.game_over())throw Error('This position is already finished.')
 if(/[pP]/.test(f.split('/')[0]+f.split(' ')[0].split('/')[7]))throw Error('Move pawns off the back ranks.')
 if(new Chess(f.split(' ')[0]+' '+(g.turn()==='w'?'b':'w')+' - - 0 1').in_check())throw Error('The other king cannot already be in check.')
 if(!line.length||line.length>15||line.length%2!==1)throw Error('Finish on the student move. Maximum 15 half-moves.')
 for(const m of line)if(!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(m)||g.game_over()||!makeMove(g,m))throw Error('Illegal move '+m)
 return g
}
function choose20(pool,mode,history,day,first){
 if(mode==='Daily'&&first)return pool[Math.floor(Date.parse(day)/86400000)%pool.length]
 let n=pool.findIndex(x=>x.id===history[history.length-1])
 if(mode==='Sequential'||mode==='Visit'&&!history.length)return pool[(n+1)%pool.length]
 const fresh=pool.filter(p=>!history.slice(-Math.min(25,pool.length-1||1)).includes(p.id))
 const options=fresh.length?fresh:pool
 return options[Math.floor(Math.random()*options.length)]
}
function play(host,h,language,role){
 const root=box20(host),zh=language==='zh',T=(en,ch)=>zh?ch:en,titles=zh?cn:names
 const member=role==='member'||role==='admin',day=validDate(),pool=eligible(h,day)
 if(!pool.length){host.remove();return}
 let key='puzzles20:'+(member?(typeof getSession==='function'&&getSession()?.id||role):'guest')
 let hist={}
 try{hist=JSON.parse(localStorage.getItem(key)||'{}')}catch{}
 if(!hist||!Array.isArray(hist.recent))hist={recent:[],total:0}
 if(hist.day!==day){hist.day=day;hist.count=0}
 function save(){try{localStorage.setItem(key,JSON.stringify(hist))}catch{}}
 const levels=names.map((_,i)=>i).filter(l=>pool.some(p=>p.l===l))
 let featured=pool.find(p=>p.id===String(h.featured20||'').trim())
 let level=featured?.l??(levels.includes(hist.l)?hist.l:levels[0])
 const cap=Math.max(0,Math.floor(Number(h.limit20)||0))
 let p,g,sel='',ply,last,lock,done,tries,start,attempt,serial=0,muted=h.sound20==='Silent',ac
 const find=s=>root.querySelector(s)
 function stat(event,seconds=0){
 if(demo||h.metrics20!=='On'||role==='admin')return
 fetch('/api/front19',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({puzzle:p.id,level:p.l,event,seconds}),keepalive:true,credentials:'omit'}).catch(()=>{})
 }
 function sound(ok){
 if(muted)return
 try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();ac.resume().catch(()=>{})
 const o=ac.createOscillator(),gain=ac.createGain(),t=ac.currentTime
 o.frequency.setValueAtTime((ok?890:460)*(h.sound20==='Soft'?.67:1),t);o.frequency.exponentialRampToValueAtTime(130,t+.07)
 gain.gain.setValueAtTime(.12*num(h.vol19,0,100,35)/100,t);gain.gain.exponentialRampToValueAtTime(.0001,t+.105);o.connect(gain);gain.connect(ac.destination);o.start(t);o.stop(t+.11)}catch{}
 }
 function goal(){return p[language]||(zh?chinese:prompts)[level]}
 function state(txt){find('.status').textContent=txt}
 function draw(){board(find('.board'),g,click,sel,sel&&h.dots20!=='No'?g.moves({square:sel,verbose:true}).map(m=>m.to):[],last,p.f.split(' ')[1]==='b')}
 function click(to,from){
 if(lock||done)return
 if(from){if(g.get(from)?.color!==g.turn())return;sel=from}
 if(g.get(to)?.color===g.turn()){sel=sel===to?'':to;draw();return}
 if(!sel)return
 if(!attempt){attempt=true;stat('attempt')}
 const target=p.a[ply],promote=target.slice(0,4)===sel+to?target[4]:'q'
 const m=g.move({from:sel,to,promotion:promote||'q'})
 const u=sel+to+(m?.promotion||'')
 sel=''
 const alternate=m&&!p.custom&&((level===0&&m.captured==='p')||(level===1&&m.captured==='q')||([2,4,5].includes(level)&&g.in_checkmate())||(level===3&&ply===2&&m.captured==='q'&&m.piece==='n'))
 if(!m||(u!==target&&!alternate)){
 if(m)g.undo()
 tries++;state(!m?T('That move is illegal. Try a highlighted square.','這一步不合法，請再試一次。'):h['retry20'+language]||T('Try a different move in this line.','請試試其他走法。'));draw();return
 }
 last=u;ply++;sound(true);draw()
 if(alternate||ply===p.a.length)return win()
 lock=true;state(T('Opponent replies…','對手回應中…'))
 const ticket=serial
 setTimeout(()=>{if(serial!==ticket||!host.isConnected)return
 last=p.a[ply++];makeMove(g,last);lock=false;sound(false);draw();state(T('Your move.','輪到你了。'))},520)
 }
 async function invitation(){
 let a=find('.join');if(!a)return
 if(member){a.textContent=T('Continue learning','繼續學習');a.href='/desk.html';return}
 let open=demo;a.textContent=T('Contact the Academy','聯絡學院');a.href='/contact.html'
 if(!demo)try{open=['Open','Scheduled'].includes((await publicFlags17())?.mode)}catch{}
 a.textContent=open?h['join20'+language]||T('Join Yunlin Chess Academy','加入雲林西洋棋學院'):T('Contact the Academy','聯絡學院')
 a.href=open?'/desk.html#register':'/contact.html'
 if(open)a.onclick=()=>{stat('click');try{if(!demo&&h.metrics20==='On')sessionStorage.puzzle20=JSON.stringify({puzzle:p.id,level:p.l,at:Date.now()})}catch{}}
 }
 function win(){
 done=true;hist.count++;hist.total++;hist.l=level;if(member&&!tries&&hist.total%3===0)hist.l=levels[Math.min(levels.length-1,levels.indexOf(level)+1)];save()
 stat('solve',Math.min(3600,Math.max(1,Math.round((Date.now()-start)/1000))))
 state((h['win20'+language]||T('Brilliant move!','好棋！'))+' '+g.history().join(' '))
 find('.reason').textContent=p.custom?p[zh?'whyZh':'whyEn']||'':(zh?tips:lessons)[level]
 find('.tools20').innerHTML='<a class="gold join"></a> <button class="next">'+T('Another puzzle','下一題')+'</button> <a href="/#/trial">'+T('Try a class','體驗課')+'</a> <button class="share">'+T('Share','分享')+'</button>'
 invitation()
 find('.next').onclick=()=>{if(member&&!tries&&hist.total%3===0)level=levels[Math.min(levels.length-1,levels.indexOf(level)+1)];next(false)}
 find('.share').onclick=async()=>{const text=T('I solved a Yunlin chess puzzle!','我解開了雲林西洋棋挑戰！'),url='https://yunlin-chess-academy.vercel.app/#/home'
 try{if(navigator.share)await navigator.share({text,url});else{await navigator.clipboard.writeText(text+' '+url);state(T('Copied!','已複製！'))}}catch{state(url)}}
 }
 function next(first){
 serial++
 if(!member&&cap&&hist.count>=cap){root.innerHTML='<div class="wrap"><h2>'+T('You finished today’s free puzzles.','今天的免費挑戰完成了！')+'</h2><a class="gold join"></a></div>';invitation();return}
 let group=pool.filter(x=>x.l===level)
 p=(first&&featured)||((first&&visit20?.key===key&&group.find(x=>x.id===visit20.id)))||choose20(group,h.rotation20||'Visit',hist.recent,day,first)
 visit20={key,id:p.id};hist.recent=[...hist.recent,p.id].slice(-60);hist.l=level;save()
 g=new Chess(p.f);ply=tries=0;sel=last='';done=lock=attempt=false;start=Date.now()
 root.innerHTML='<div class="wrap"><div><small>'+T('CHESS CHALLENGE','西洋棋挑戰')+'　/　'+e(p.id)+'</small><h2>'+e(goal())+'</h2><select aria-label="Difficulty">'+levels.map(l=>'<option value="'+l+'" '+(level===l?'selected':'')+'>'+titles[l]+'</option>').join('')+'</select><p>'+T('Tap a piece, then its destination.','先點棋子，再點目標格。')+'</p><div class="status" role="status"></div><p class="reason"></p><div class="tools20"></div></div><div class="board" role="group" aria-label="Chessboard"></div></div>'
 find('select').onchange=ev=>{level=Number(ev.target.value);next(false)}
 state(g.turn()==='w'?T('White to move','白方走棋'):T('Black to move','黑方走棋'))
 function tool(label,fn){const b=document.createElement('button');b.textContent=label;b.onclick=fn;find('.tools20').append(b)}
 if(h.hint20!=='No')tool(T('Hint','提示'),()=>{if(lock)return;tries++;sel=p.a[ply].slice(0,2);state(tries>1?T('Try ','試試 ')+sel+' → '+p.a[ply].slice(2,4):T('Look at ','看看 ')+sel);draw()})
 if(h.voice20!=='No'&&window.speechSynthesis)tool('▶ English',()=>{const u=new SpeechSynthesisUtterance(p.en||phrases[level]);u.lang='en-US';u.rate=.83;speechSynthesis.cancel();speechSynthesis.speak(u)})
 if(h.sound20!=='Silent')tool(muted?'🔇':'🔊',ev=>{muted=!muted;ev.target.textContent=muted?'🔇':'🔊';sound(false)})
 if(h.rotation20!=='Daily')tool(T('Skip','跳過'),()=>next(false))
 draw()
 }
 next(true)
}
async function checkEngine(f,line){
 if(demo)throw Error('Live administrator sign-in required for Stockfish.')
 const r=await fetch('/api/studio',{method:'POST',headers:{Authorization:'Bearer '+await access(),'Content-Type':'application/json'},body:JSON.stringify({action:'engine'})})
 if(!r.ok)throw Error('Check Studio engine permission.')
 const blob=await r.blob()
 if(!(await blob.slice(0,180).text()).includes('Stockfish.js'))throw Error('Engine download failed.')
 const url=URL.createObjectURL(new Blob([blob],{type:'text/javascript'}))
 let worker
 try{
 worker=new Worker(url)
 let g=new Chess(f),results=[]
 for(const u of line){
 const best=await new Promise((resolve,reject)=>{
 let timer=setTimeout(()=>reject(Error('Engine timeout')),12000)
 worker.onmessage=ev=>{if(String(ev.data).startsWith('bestmove ')){clearTimeout(timer);resolve(ev.data.split(' ')[1])}}
 worker.onerror=()=>{clearTimeout(timer);reject(Error('Engine failed'))}
 worker.postMessage('position fen '+g.fen());worker.postMessage('go depth 8')
 })
 results.push(u===best?u+' ✓':u+' → engine prefers '+best);makeMove(g,u)
 }
 return results.join(' · ')
 }finally{worker?.terminate();URL.revokeObjectURL(url)}
}
function edit(host,h){
 const root=box20(host),find=k=>root.querySelector('#'+k)
 let index=0
 function open(p){
 const items=list(h)
 let a=p||items[index]||items[0],game=new Chess(a.f),base=a.f,line=a.a.slice()
 root.className='tools'
 root.innerHTML='<select id="catalog">'+items.map((x,i)=>'<option value="'+i+'" '+(a.id===x.id?'selected':'')+'>'+e(x.id)+' · '+names[x.l]+(x.hidden?' · Hidden':'')+'</option>').join('')+'</select><button id="new">New</button><button id="copy">Duplicate</button><button id="del">Remove</button><button id="reset">Restore original</button><label>Level<select id="level">'+names.map((n,i)=>'<option value="'+i+'" '+(i===a.l?'selected':'')+'>'+n+'</option>').join('')+'</select></label><div id="grid" class="board"></div><select id="piece"><option value="">Play moves to record</option><option value="-">Erase</option>'+[...'KQRBNPkqrbnp'].map(x=>'<option value="'+x+'">'+(x===x.toUpperCase()?'White ':'Black ')+({k:'king',q:'queen',b:'bishop',r:'rook',n:'knight',p:'pawn'})[x.toLowerCase()]+'</option>').join('')+'</select><button id="clear">Empty board</button><button id="back">Restart line</button><button id="side">Switch side</button><label>Starting FEN<textarea id="fen"></textarea></label><button id="load">Load FEN</button><label>Moves including replies (e2e4 e7e5 g1f3)<textarea id="moves"></textarea></label>'+[['en','English task'],['zh','繁體中文'],['whyEn','Explanation'],['whyZh','說明']].map(([k,n])=>'<label>'+n+'<textarea maxlength="240" id="'+k+'"></textarea></label>').join('')+'<label>First date · Taiwan<input type="date" id="start"></label><label>Last date<input type="date" id="end"></label><label><input type="checkbox" style="width:auto" id="hidden"> Hidden</label><button id="test">Check line</button><button id="engine">Compare Stockfish</button><button id="save" class="gold">Apply to draft</button><p id="msg" role="status"></p>'
 for(const k of ['start','end','en','zh','whyEn','whyZh'])find(k).value=a[k]||({en:prompts,zh:chinese,whyEn:lessons,whyZh:tips}[k]?.[a.l]||'')
 find('hidden').checked=!!a.hidden
 const msg=t=>find('msg').textContent=t
 let selected='',recording=false
 function refresh(){
 find('fen').value=base;find('moves').value=line.join(' ')
 board(find('grid'),game,(to,from)=>{
 const v=find('piece').value
 if(v){
 if(recording)game=new Chess(base)
 game.remove(to)
 if(v!=='-')game.put({type:v.toLowerCase(),color:v===v.toUpperCase()?'w':'b'},to)
 base=game.fen().split(' ').slice(0,2).join(' ')+' - - 0 1';game.load(base)
 selected='';line=[];recording=false
 }else{
 if(!recording)try{const probe=new Chess(base);if(!base.split(' ')[0].includes('k')||!base.split(' ')[0].includes('K'))throw Error();line=[];recording=true}catch{return msg('Place both kings first.')}
 if(from)selected=from
 if(game.get(to)?.color===game.turn())selected=to
 else if(selected){
 let m=game.move({from:selected,to,promotion:'q'})
 if(m)line.push(selected+to+(m.promotion||''));else msg('Illegal move')
 selected=''
 }
 }
 refresh()
 },selected)
 }
 function load(f){if(!game.load(f))return msg('Invalid FEN');base=f;line=[];selected='';recording=false;refresh()}
 find('load').onclick=()=>load(find('fen').value.trim())
 find('clear').onclick=()=>load('8/8/8/8/8/8/8/8 w - - 0 1')
 find('back').onclick=()=>load(base)
 find('side').onclick=()=>load(base.split(' ')[0]+(base.split(' ')[1]==='w'?' b':' w')+' - - 0 1')
 find('catalog').onchange=ev=>{index=+ev.target.value;open()}
 find('new').onclick=()=>open({f:new Chess().fen(),l:0,a:[]})
 find('copy').onclick=()=>open({...a,id:null})
 function set(item){
 snapshot();h.items20=h.items20||{}
 if(item)h.items20[item.id]=item;else delete h.items20[a.id]
 index=Math.max(0,list(h).findIndex(x=>x.id===(item?.id||a.id)));open();find('msg').textContent='Draft changed. Save draft and Publish website.'
 }
 find('del').onclick=()=>{if(a.id&&confirm('Remove from the public rotation?'))set(a.id.startsWith('C')?null:{...a,hidden:true})}
 find('reset').onclick=()=>{if(a.id&&!a.id.startsWith('C'))set(null)}
 for(const id of ['save','test','engine'])find(id).onclick=async()=>{
 try{
 let item={id:a.id||'C'+Date.now(),l:+find('level').value,f:find('fen').value.trim(),a:find('moves').value.trim().split(/\s+/),hidden:find('hidden').checked,custom:true}
 for(const k of ['start','end','en','zh','whyEn','whyZh'])item[k]=find(k).value.trim()
 if(!item.en||!item.zh||item.start&&item.end&&item.end<item.start)throw Error('Check dates and both instructions.')
 const result=verify(item.f,item.a)
 if(id==='engine'){msg('Comparing…');msg(await checkEngine(item.f,item.a))}
 else if(id==='test')msg('Legal · '+result.history().join(' '));else set(item)
 }catch(err){msg(err.message)}
 }
 refresh()
 }
 open()
}
window.Yun20={play,edit,eligible,verify,choose20}
