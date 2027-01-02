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
// Score the position actually reached. Custom tasks follow the coach's exact line.
function result202(p,g,played){
 const max=(p.a.length+1)/2
 const moves=Math.ceil(played.length/2)
 const onLine=played.every((m,i)=>m===p.a[i])
 const hist=g.history({verbose:true}),last=hist[hist.length-1]
 let solved=false
 if(played.length%2){
  if(p.custom)solved=onLine&&moves===max
  else if(p.l<2)solved=last.captured===(p.l?'q':'p')
  else if(p.l===3)solved=moves===2&&hist[0].piece==='n'&&hist[0].san.includes('+')&&last.piece==='n'&&last.from===hist[0].to&&last.captured==='q'
  else solved=g.in_checkmate()
 }
 const reason=solved?'win':g.in_stalemate()?'stalemate':g.in_checkmate()?'mate':g.in_draw()?'draw':moves>=max?'limit':''
 return {onLine,reason,left:max-moves,max}
}
function simple202(g){
 const values={p:1,n:3,b:3,r:5,q:9}
 let best=-Infinity,move
 for(const m of g.moves({verbose:true})){
  const u=m.from+m.to+(m.promotion||'')
  makeMove(g,u)
  const score=g.in_checkmate()?10000:g.in_draw()?300:10*(values[m.captured]||0)+(g.in_check()?4:0)+(values[m.promotion]||0)+g.moves().length*(-.01)
  g.undo()
  if(score>best){best=score;move=u}
 }
 return move
}
function defend202(g,h,root){
 if(demo||h.fish202==='Off'||!window.Worker)return Promise.resolve(simple202(g))
 return new Promise(resolve=>{
  let w,timeout,watch,finished=false
  function finish(u){
   if(finished)return
   finished=true;clearTimeout(timeout);clearInterval(watch);w?.terminate()
   resolve(root.isConnected?(u||simple202(g)):null)
  }
  try{
   w=new Worker(asset('defence202.js'))
   watch=setInterval(()=>{if(!root.isConnected)finish()},250)
   timeout=setTimeout(()=>finish(),4500)
   w.onerror=ev=>{ev.preventDefault();finish()}
   w.onmessage=ev=>{
    const line=String(ev.data)
    if(line==='uciok'){
     const skill={Gentle:2,Strong:18}[h.skill202]??10
     w.postMessage('setoption name Skill Level value '+skill)
     w.postMessage('isready')
    }else if(line==='readyok'){
     w.postMessage('position fen '+g.fen())
     w.postMessage('go movetime '+({Gentle:85,Strong:350}[h.skill202]||180))
    }else if(line.startsWith('bestmove ')){
     const u=line.split(' ')[1]
     finish(g.moves({verbose:true}).some(m=>m.from+m.to+(m.promotion||'')===u)?u:null)
    }
   }
   w.postMessage('uci')
  }catch{finish()}
 })
}

function play(host,h,language,role){
 const root=box20(host),zh=language==='zh',T=(en,ch)=>zh?ch:en,titles=zh?cn:names
 let member=role==='member'||role==='admin';const day=validDate(),pool=eligible(h,day)
 if(h.voice20!=='No')window.speechSynthesis?.getVoices?.()
 if(!pool.length){host.remove();return}
 let key=(demo?'preview201:':'puzzles201:')+(member?(typeof getSession==='function'&&getSession()?.id||role):'guest')
 let hist={}
 try{hist=JSON.parse(localStorage.getItem(key)||'{}')}catch{}
 if(!hist||!Array.isArray(hist.recent))hist={recent:[],total:0}
 if(hist.day!==day){hist.day=day;hist.count=0;hist.active=null;hist.offers={}}
 if(hist.lastDay&&Date.parse(day)-Date.parse(hist.lastDay)>86400000)hist.streak=0
 hist.offers=hist.offers||{}
 function save(){try{localStorage.setItem(key,JSON.stringify(hist))}catch{}}
 const levels=names.map((_,i)=>i).filter(l=>pool.some(p=>p.l===l))
 let featured=!hist.count?pool.find(p=>p.id===String(h.featured20||'').trim()):null
 let level=featured?.l??(levels.includes(hist.l)?hist.l:levels[0])
  let cap=3,busy=false,started=false
 const midnight=Date.parse(day+'T00:00:00+08:00')+86400000
 const size={Small:300,Medium:380,Large:440}[h.size201]||380
 host.style.setProperty('--size',size+'px')
 function progress(){
 return '<div class="meter">'+(cap?T('Daily puzzles','每日挑戰')+' · '+hist.count+' / '+cap+' <progress max="'+cap+'" value="'+hist.count+'"></progress>':T('Unlimited puzzles','無限挑戰'))+(hist.streak?'　'+T('Streak','連續天數')+' · '+hist.streak:'')+'</div>'
 }
 function menu(){
  if(cap&&hist.count>=cap)return end()
  started=false
  const group=pool.filter(x=>x.l===level)
  const recent=hist.recent.filter(id=>group.some(x=>x.id===id))
  const item=featured||group.find(x=>x.id===hist.offers[level])||choose20(group,h.rotation20||'Visit',recent,day,!hist.count)
  hist.offers[level]=item.id
  featured=item;next(true);featured=null
 }
 function reserve(action){
  if(busy||lock||done||!root.isConnected)return
  if(day!==validDate())return play(host,h,language,role)
  if(started)return action()
  request('start',()=>{
   started=true
   hist.recent=[...hist.recent,p.id].slice(-60);hist.offers={};save()
   find('select').disabled=true;find('.reason').textContent=''
   find('.meter').outerHTML=progress()
   state(g.turn()==='w'?T('White to move','白方走棋'):T('Black to move','黑方走棋'))
   action()
  })
 }
 function end(){
 root.innerHTML='<div class="wrap finish"><div><small>'+T('DAILY CHESS CHALLENGE','每日西洋棋挑戰')+'</small><h2>'+T("Excellent work! You’ve completed today’s challenges.",'太棒了！你已完成今天的挑戰。')+'</h2>'+progress()+'<p class="invite203"></p><a class="join gold" hidden></a> <a href="/#/trial">'+T('Book a trial class','預約體驗課')+'</a><p>'+T('Your next free challenges will be available tomorrow.','明天還有新的免費挑戰。')+'</p><p class="clock"></p></div></div>'
 invitation()
 function tick(){
 if(!root.isConnected||!find('.clock'))return
 const ms=midnight-Date.now()
 if(ms<=0)return play(host,h,language,role)
 find('.clock').textContent=T('New puzzles in ','新題目倒數 ')+new Date(ms).toISOString().slice(11,19)
 setTimeout(tick,1000)
 }
 tick()
 }
 function launch(id){
 const item=pool.find(x=>x.id===id)
 if(!item){p={id};return request('finish')}
 started=true;level=item.l;featured=item;next(true);featured=null
 }
 async function request(op,after){
 if(busy)return
 if(day!==validDate())return play(host,h,language,role)
 busy=true
 let id=p?.id
 if(op==='start'){find('select').disabled=true;state(T('Opening puzzle…','正在開啟…'))}
 try{
 let v
 if(demo){
 cap=h.restrict201==='Off'||member&&h.members201!=='No'?0:Math.min(50,Math.max(1,Math.floor(+h.daily201||3)))
 if(op==='start'&&!hist.active&&(!cap||hist.count<cap)){hist.active=id;hist.count++}
 if(op==='finish'&&hist.active===id)hist.active=null
 v={active:hist.active,cap,count:hist.count,day}
 }else{
 const headers={'Content-Type':'application/json'}
 const token=getSession()&&await access()
 if(token)headers.Authorization='Bearer '+token
 const r=await fetch('/api/front19',{method:'POST',headers,body:JSON.stringify({daily:op,id}),signal:AbortSignal.timeout(15000)})
 if(!r.ok)throw Error()
 v=await r.json()
 if(v.blocked)throw Error('network')
 if(!Number.isInteger(v.cap)||v.day!==day)throw Error()
 member=!!(v.member||v.admin)
 }
 busy=false
 cap=v.cap;hist.count=v.count;hist.active=v.active;save()
 if(!root.isConnected)return
 if(op==='start'&&after&&(!cap||v.active===id))return after()
 if(op==='finish'&&after)return after()
 if(v.active)return launch(v.active)
 if(!p&&cap&&v.count>=cap)p=pool.find(item=>item.id===hist.recent.slice(-1)[0])
 if(op==='start'&&!cap)return launch(id)
 menu()
 }catch(err){
 busy=false
 root.innerHTML='<div class="wrap finish"><div><p>'+ (err.message==='network'?T('Network limit reached. Try again tomorrow.','網路流量已達上限，請明天再試。'):T('Could not check your puzzles. Allow cookies and try again.','無法確認挑戰次數，請允許 Cookie 並重試。'))+'</p><button>'+T('Retry','重試')+'</button></div></div>'
 find('button').onclick=()=>request(op==='finish'?'finish':'status')
 }
 }
 function warm(){
 if(muted)return
 try{
 ac=audio19=audio19||new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'})
 if(ac.state==='suspended')ac.resume().catch(()=>{})
 if(!ac.notes201)ac.notes201=[430,610,880,310,1040].map((hz,i)=>{
 const buf=ac.createBuffer(1,Math.ceil(ac.sampleRate*.18),ac.sampleRate)
 const out=buf.getChannelData(0)
 for(let j=0;j<out.length;j++){
 const t=j/ac.sampleRate,phase=2*Math.PI*hz*t
 out[j]=(.55*Math.sin(phase)+.24*Math.sin(phase*2.61)+.13*Math.sin(phase*4.4))*Math.exp(-t*(i===2?32:64))*(1-Math.exp(-2000*t))
 }
 return buf
 })
 }catch{}
 }

 let p,g,sel='',ply,last,lock,done,tries,start,attempt,serial=0,muted=h.sound20==='Silent',ac
 try{if(!muted)muted=localStorage.mute201==='1'}catch{}
 const find=s=>root.querySelector(s)
 function stat(event,seconds=0){
 if(demo||h.metrics20!=='On'||role==='admin')return
 fetch('/api/front19',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({puzzle:p.id,level:p.l,event,seconds}),keepalive:true,credentials:'omit'}).catch(()=>{})
 }
 function sound(ok){
 if(muted)return
 try{
 if(window.speechSynthesis?.speaking)speechSynthesis.cancel()
 warm()
 if(!ac||ac.state!=='running')return
 try{ac.last201?.stop()}catch{}
 const node=ac.createBufferSource(),gain=ac.createGain()
 node.buffer=ac.notes201[ok===4?4:ok===2?2:ok===3?3:ok?1:0]
 node.playbackRate.value=h.sound20==='Soft'?.78:1
 gain.gain.value=num(h.vol19,0,100,35)/100
 node.connect(gain);gain.connect(ac.destination)
 node.onended=()=>{node.disconnect();gain.disconnect()}
 ac.last201=node;node.start()
 }catch{}
 }
 function goal(){return p[language]||(zh?chinese:prompts)[level]}
 function state(txt){find('.status').textContent=txt}
 let played=[],failures=0,review=false
 const threshold=Math.max(1,Math.min(8,Math.floor(+h.help202||4)))
 function draw(animate=false){
  const node=find('.board')
  board(node,g,click,sel,sel&&h.dots20!=='No'?g.moves({square:sel,verbose:true}).map(m=>m.to):[],last,p.f.split(' ')[1]==='b')
  const square=s=>node.querySelector('[data-sq="'+s+'"]')
  if(g.in_check()){
   const king=g.board().flat().find(m=>m?.type==='k'&&m.color===g.turn())
   if(king)square(king.square).classList.add('checked')
  }
  if(animate&&last&&h.animate202!=='Off'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   const a=square(last.slice(0,2)),b=square(last.slice(2,4))
   b.querySelector('svg')?.animate?.([{transform:'translate('+(a.offsetLeft-b.offsetLeft)+'px,'+(a.offsetTop-b.offsetTop)+'px)'},{transform:'translate(0,0)'}],{duration:165,easing:'ease-out'})
  }
  const {left,max}=result202(p,g,played)
  find('.moves202').textContent=(review?T('Solution','解答'):T('Your moves left','剩餘步數'))+' · '+left+' / '+max
 }
 function moved(u,m){
  last=u;played.push(u);ply=played.length;sel=''
  sound(g.in_checkmate()?2:g.in_check()?4:m.captured?3:m.color===p.f.split(' ')[1]?1:0)
  draw(true)
 }
 function add(label,fn,cls=''){
  const b=document.createElement('button');b.className=cls;b.textContent=label;b.onclick=fn;find('.tools20').append(b)
 }
 function skip(){
  if(busy||lock)return
  serial++;request('finish')
 }
 function retry(){
  serial++;g=new Chess(p.f);played=[];ply=0;last=sel='';done=lock=review=false
  find('.reason').textContent=''
  state(g.turn()==='w'?T('White to move','白方走棋'):T('Black to move','黑方走棋'))
  tools();draw()
 }
 function hint(){
  if(lock)return
  if(done)retry()
  if(!played.every((m,i)=>m===p.a[i])){
   state(T('Restart to see the opening hint.','請重新開始查看提示。'));return
  }
  tries++
  const u=p.a[ply];sel=u.slice(0,2)
  state(tries>1?T('Try ','試試 ')+sel+' → '+u.slice(2,4):T('Look at ','看看 ')+sel)
  draw()
 }
 async function solution(){
  if(lock)return
  lock=done=review=true;const n=++serial
  g=new Chess(p.f);played=[];sel=last='';draw()
  find('.tools20').innerHTML='';add(T('Try again','再試一次'),retry,'gold')
  state(T('Watch the solution.','觀看解答。'))
  for(const u of p.a){
   await new Promise(r=>setTimeout(r,850))
   if(n!==serial||!root.isConnected)return
   moved(u,makeMove(g,u));state(g.history().join(' '))
  }
  lock=false
  if(h.skip201!=='No')add(T('Skip','跳過'),()=>{if(started)skip();else reserve(skip)})
 }
 function fail(reason){
  done=true;lock=false;failures++;tries++
  const msg=reason==='stalemate'?T('Stalemate. The king has no legal move but is not in check.','逼和。國王沒有合法走法，但未被將軍。'):
   reason==='draw'?T('The game ended in a draw.','棋局和棋。'):
   reason==='mate'?T('Checkmate ended this attempt before the goal.','棋局已將死，尚未完成目標。'):
   (h['retry20'+language]||T('No moves left. Try a different plan.','步數用完了。換個方法再試試。'))
  state(msg)
  find('.reason').textContent=g.history().join(' ')
  find('.tools20').innerHTML=''
  add(T('Try again','再試一次'),()=>{retry();if(h.hint20!=='No'&&failures>=threshold-1)hint()},'gold retry')
  if(h.hint20!=='No'&&failures>=threshold-2)add(T('Restart with hint','重新開始並提示'),hint)
  if(h.solution202!=='Off'&&failures>=threshold)add(T('Show solution','觀看解答'),solution,'show202')
  if(h.skip201!=='No')add(T('Skip','跳過'),()=>{if(started)skip();else reserve(skip)})
 }
 function click(to,from){
  if(lock||done||busy||!root.isConnected)return
  if(validDate()!==day)return play(host,h,language,role)
  warm()
  if(from){if(g.get(from)?.color!==g.turn())return;sel=from}
  if(g.get(to)?.color===g.turn()){sel=sel===to?'':to;draw();return}
  if(!sel)return
  const options=g.moves({square:sel,verbose:true}).filter(m=>m.to===to&&m.promotion)
  if(options.length){
   lock=true;state(T('Choose a promotion','選擇升變棋子'));find('.tools20').innerHTML=''
   for(const m of options)add(m.promotion.toUpperCase(),()=>{lock=false;tools();submit(to,m.promotion)})
   return
  }
  submit(to,'q')
 }
 async function submit(to,promotion){
  const m=g.move({from:sel,to,promotion})
  if(!m){sel='';state(T('Illegal move. Try another square.','不合法的走法。請選擇其他格子。'));draw();return}
  if(!started){g.undo();return reserve(()=>submit(to,promotion))}
  if(!attempt){attempt=true;stat('attempt')}
  const u=sel+to+(m.promotion||'')
  const result=result202(p,g,[...played,u])
  if(h.mode202==='Immediate'&&!result.onLine&&result.reason!=='win'){
   g.undo();sel='';tries++;state(h['retry20'+language]||T('Try the suggested line.','請試試建議走法。'));draw();return
  }
  moved(u,m)
  if(result.reason==='win')return win()
  if(result.reason)return fail(result.reason)
  lock=true;state(T('Opponent replies…','對手回應中…'))
  const n=serial
  const [reply]=await Promise.all([result.onLine?p.a[ply]:defend202(g,h,root),new Promise(r=>setTimeout(r,460))])
  if(n!==serial||!root.isConnected||!reply)return
  const answer=makeMove(g,reply)
  if(!answer){lock=false;state(T('Please restart.','請重新開始。'));return}
  moved(reply,answer);lock=false
  const r=result202(p,g,played)
  if(r.reason)return fail(r.reason)
  state(g.in_check()?T('Check! Your move.','將軍！輪到你了。'):T('Your move.','輪到你了。'))
 }
 async function invitation(){
 let a=find('.join');if(!a)return
 if(member){a.hidden=false;a.textContent=T('Continue learning','繼續學習');a.href='/desk.html';return}
 let open=demo;a.hidden=true
 if(!demo)try{open=['Open','Scheduled'].includes((await publicFlags17())?.mode)}catch{}
 if(!open){a.remove();return}
 const intro=find('.invite203')
 if(intro)intro.textContent=h['final201'+language]||T('Ready for your next move? Join Yunlin Chess Academy to discover unlimited puzzles, interactive lessons and personalised chess training.','準備好下一步了嗎？加入雲林西洋棋學院，體驗無限解題、互動課程與個人化訓練。')
 a.hidden=false;a.textContent=h['join20'+language]||T('Join the Academy','加入雲林西洋棋學院')
 a.href='/desk.html#register'
 if(p){a.onclick=()=>{stat('click');try{if(!demo&&h.metrics20==='On')sessionStorage.puzzle20=JSON.stringify({puzzle:p.id,level:p.l,at:Date.now()})}catch{}}}
 }
 function win(){
 done=true
 if(hist.lastDay!==day){hist.streak=Date.parse(day)-Date.parse(hist.lastDay)===86400000?(hist.streak||0)+1:1;hist.lastDay=day}
 hist.total++;hist.l=level;if(member&&!tries&&hist.total%3===0)hist.l=levels[Math.min(levels.length-1,levels.indexOf(level)+1)];save()
 stat('solve',Math.min(3600,Math.max(1,Math.round((Date.now()-start)/1000))))
 state((h['win20'+language]||T('Brilliant move!','好棋！'))+' '+g.history().join(' '))
 find('.reason').textContent=p.custom?p[zh?'whyZh':'whyEn']||'':(zh?tips:lessons)[level]
 find('.tools20').innerHTML='<a class="gold join"></a> <button class="next">'+T('Another puzzle','下一題')+'</button> <a href="/#/trial">'+T('Try a class','體驗課')+'</a> <button class="share">'+T('Share','分享')+'</button>'
 invitation()
 find('.next').disabled=true
 request('finish',()=>{if(cap&&hist.count>=cap){find('.next').remove();setTimeout(()=>{if(host.isConnected&&root.isConnected)end()},1550)}else{find('.next').disabled=false;find('.next').onclick=menu}})
 find('.share').onclick=async()=>{const text=T('I solved a Yunlin chess puzzle!','我解開了雲林西洋棋挑戰！'),url='https://yunlin-chess-academy.vercel.app/#/home'
 try{if(navigator.share)await navigator.share({text,url});else{await navigator.clipboard.writeText(text+' '+url);state(T('Copied!','已複製！'))}}catch{state(url)}}
 }
 function next(first){
 serial++
 let group=pool.filter(x=>x.l===level)
 p=(first&&featured)||((first&&visit20?.key===key&&group.find(x=>x.id===visit20.id)))||choose20(group,h.rotation20||'Visit',hist.recent,day,first)
 hist.l=level;save()
 played=[];failures=0;review=false;g=new Chess(p.f);ply=tries=0;sel=last='';done=lock=attempt=false;start=Date.now()
 root.innerHTML='<div class="wrap"><div><small>'+T('CHESS CHALLENGE','西洋棋挑戰')+'　/　'+e(p.id)+'</small><h2>'+e(goal())+'</h2><select aria-label="Difficulty">'+levels.map(l=>'<option value="'+l+'" '+(level===l?'selected':'')+'>'+titles[l]+'</option>').join('')+'</select><p>'+T('Tap a piece, then its destination.','先點棋子，再點目標格。')+'</p><div class="moves202"></div><div class="status" role="status"></div><p class="reason"></p><div class="tools20"></div></div><div class="board" role="group" aria-label="Chessboard"></div></div>'
 find('select').insertAdjacentHTML('afterend',progress())
 find('select').disabled=started
 find('select').onchange=ev=>{if(!started&&!busy){level=+ev.target.value;menu()}}
 if(!started&&cap)find('.reason').textContent=T('A move, hint or skip starts a puzzle. Retries are free.','合法走棋、提示或跳過會使用一次額度。重試不限次數。')
 state(g.turn()==='w'?T('White to move','白方走棋'):T('Black to move','黑方走棋'))
 if(!demo&&h.fish202!=='Off'&&p.a.length>1){
   find('.tools20').insertAdjacentHTML('afterend','<div class="engine202"><a href="https://github.com/nmrugg/stockfish.js/tree/v11.0.0" target="_blank" rel="noopener">Stockfish.js 11</a> · <a href="/GPL.txt" target="_blank" rel="noopener">GPL v3</a></div>')
 }
 tools();draw()
 }
 function tools(){
 find('.tools20').innerHTML=''
 if(h.hint20!=='No')add(T('Hint','提示'),()=>reserve(hint))
 if(h.voice20!=='No'&&window.speechSynthesis)add('▶ English',()=>{const u=new SpeechSynthesisUtterance(p.en||phrases[level]);u.lang='en-US';u.rate=.83;try{ac?.last201?.stop()}catch{}speechSynthesis.cancel();const voice=speechSynthesis.getVoices().find(v=>v.localService&&v.lang.startsWith('en'));if(voice)u.voice=voice;speechSynthesis.speak(u)})
 if(h.sound20!=='Silent')add(muted?'🔇':'🔊',ev=>{muted=!muted;try{localStorage.mute201=muted?'1':'0'}catch{}ev.target.textContent=muted?'🔇':'🔊';sound(false)})
 if(h.skip201!=='No')add(T('Skip','跳過'),()=>{if(started)skip();else reserve(skip)})
 if(h.mode202!=='Immediate')add(T('Restart','重新開始'),()=>{if(!lock&&!busy&&started)retry()})
 }
 request('status')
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
window.Yun20={result202,simple202,defend202,play,edit,eligible,verify,choose20}
