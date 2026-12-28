'use strict'
const by=k=>document.getElementById(k),view=by('view'),nav=by('nav'),status10=by('status')
let cn=(()=>{try{return localStorage.ycalang==='zh'}catch{return false}})(),hub,profile10='',topic='',flip=false,selected='',paint=[],high=[],pending10=false,editor=null,step=0,piece='',tool='move',line=[],exercise,preview=null,game10,boardMap,files='abcdefgh',drag='',color='green',timer,dirty=false
const T=(a,b)=>cn?b:a,esc10=x=>String(x??'').replace(/[&<>"']/g,v=>'&#'+v.charCodeAt(0)+';')
const h=esc10, start10=new Chess().fen(), mate10='7k/8/5KQ1/8/8/8/8/8 w - - 0 1'
const label10={Lesson:['Lessons','課程'],Exercise:['Exercises','練習'],Homework:['Homework','作業'],progress:['Progress','進度'],teacher:['Teacher desk','教師專區']}
const kinds={line:'Play my sequence',squares:'Circle squares',arrows:'Draw arrows',choice:'Choose an answer',mate:'Checkmate challenge',read:'Study a position'}
const hues={green:'#09763f',blue:'#1854df',red:'#ce1730',gold:'#da9200'}
const B=(s,k,c='')=>'<button class="'+c+'" data-act="'+h(k)+'">'+h(s)+'</button>'
const link=(s,k)=>'<a class="button" href="'+k+'">'+h(s)+'</a>'
const opts=(items,v)=>Object.entries(items).map(([k,t])=>'<option value="'+h(k)+'" '+(String(v)===k?'selected':'')+'>'+h(t)+'</option>').join('')
const say10=s=>status10.textContent=s
const raw=s=>s.flatMap((row,j)=>row.map((p,i)=>[files[i]+(8-j),p])).filter(x=>x[1])
function map10(fen){return Object.fromEntries(raw(new Chess(fen).board()))}
const square10=i=>files[i%8]+(8-Math.floor(i/8))
function boardHTML(m,mini=false){
 let html=''
 for(let j=0;j<64;j++){
  const v=flip&&!mini?63-j:j,k=square10(v),p=m[k],cl=((j%8+Math.floor(j/8))%2?' dark':'')+(mini?'':(k===selected?' picked':'')+(high.includes(k)?' move':''))
  html+=(mini?'<span':'<button aria-label="'+k+(p?' '+p.color+p.type:'')+'" data-sq="'+k+'" draggable="'+!!p+'"')+' class="sq'+cl+'">'+(p?icon(p):'')+((j%8===0||j>=56)?'<i>'+(j%8===0?k[1]:'')+(j>=56?k[0]:'')+'</i>':'')+(mini?'</span>':'</button>')
 }
 return html
}
const mini=f=>'<div class="mini"><div class="board">'+boardHTML(map10(f),true)+'</div></div>'
function showBoard(m=boardMap){
 boardMap=m
 const loc=s=>{let x=files.indexOf(s[0])*100+50,y=850-100*Number(s[1]);return flip?[800-x,800-y]:[x,y]}
 const ink=paint.map(a=>{
 let [x,y]=loc(a),c=hues[color]||hues.green
 if(a.length===2)return '<circle cx="'+x+'" cy="'+y+'" r="41" fill="none" stroke="'+c+'" stroke-width="10"/>'
 let [u,v]=loc(a.slice(2)),len=Math.hypot(u-x,v-y)
 return '<g fill="'+c+'" transform="translate('+x+' '+y+') rotate('+Math.atan2(v-y,u-x)*180/Math.PI+')"><path d="M0 -8H'+(len-35)+'v-14L'+len+' 0l-35 22v-14H0Z"/></g>'
 }).join('')
 by('board').innerHTML=boardHTML(m)+'<svg class="ink" viewBox="0 0 800 800">'+ink+'</svg>'
}
function clear10(){paint=[];selected='';high=[];drag=''}
async function transport10(q){
 let token=await access()
 if(!token)throw Error(T('Please sign in to the Academy in this tab.','請在此分頁登入學院。'))
 let r=await fetch('/api/studio',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(q),signal:AbortSignal.timeout(26000)})
 if(!r.ok)throw Error((await r.json().catch(()=>null))?.error||'HTTP '+r.status)
 return q.action==='engine'&& !r.headers.get('content-type')?.includes('json')?r.blob():r.json()
}
async function api10(op,v={}){
 const q={action:'class10',student:profile10,op,...v}
 if(preview)return course10(preview,q).out
 if(window.demo10)return window.demo10(q)
 return transport10(q)
}
async function refresh10(){
 hub=await api10('list');profile10=hub.student||''
 by('language').textContent=T('繁體中文','English')
}
function menu10(){
 document.body.classList.remove('focus')
 nav.innerHTML=B(T('Home','首頁'),'home')+Object.entries(label10).filter(([k])=>k==='teacher'?hub.admin:hub.perm.study&&!hub.live).map(([k,a])=>B(T(...a),'tab:'+k,topic===k?'on':'')).join('')+link(T('Chessboard','棋盤'),'/chess.html')+B('Aa','contrast')
}
function grade10(r){return r.best?[null,T('Guided','引導完成'),T('Self-corrected','自行修正'),T('Independent','獨立完成')][r.best]:T('In progress','進行中')}
function home10(k=''){
 preview=null;exercise=null;editor=null;dirty=false;topic=k;clearInterval(timer);clear10();menu10()
 const a=hub.lessons
 if(!k){
  let f=a.find(l=>l.live)||a.find(l=>l.progress.i<l.count)
  let cards=[['♞',T('Play','下棋'),'/chess.html'],...(!hub.live&&hub.perm.study?['Lesson','Exercise','Homework','progress'].map((t,i)=>[['01','02','03','04'][i],T(...label10[t]),t]):[]),...(!hub.live&&profile10?[['♜',T('My library','我的棋盤'),'/chess.html#library']]:[])]
  view.innerHTML=(Object.keys(hub.profiles).length?'<select id="child" aria-label="Student">'+opts(hub.profiles,profile10)+'</select>':'')+
  '<section class="hero"><div class="pill">'+T('Yunlin  /  Chess classroom','雲林  /  西洋棋教室')+'</div><h1>'+h(f?f.name:T('Your turn','輪到你了'))+'</h1>'+(f?B(f.live?T('Join class','加入課堂'):T('Continue','繼續'),'open:'+f.id,'gold'):link(T('Open board','開啟棋盤'),'/chess.html'))+'</section><div class="grid">'+cards.map(([i,n,t])=>'<a class="tile button" '+(t.startsWith('/')?'href="'+t+'"':'data-act="tab:'+t+'" href="#"')+'><b>'+i+'</b>'+n+'</a>').join('')+'</div>'+link(T('Family & reports','家庭與報告'),'/family.html')+' '+link(T('Original lessons','原有課程'),'/chess.html#study')
  if(by('child'))by('child').onchange=()=>guard10(async()=>{profile10=by('child').value;await refresh10();home10()})
  return
 }
 if(k==='teacher')return teachers()
 const rows=a.filter(l=>k==='progress'||l.category===k)
 view.innerHTML='<h1>'+T(...label10[k])+'</h1><div class="grid">'+rows.map(l=>'<button class="tile" data-act="open:'+l.id+'">'+mini(l.fen)+'<small>'+h([l.level,l.chapter].filter(Boolean).join(' · '))+'</small>'+h(l.name)+'<progress max="'+l.count+'" value="'+l.progress.i+'"></progress><small>'+l.progress.i+' / '+l.count+' · '+grade10(l.progress)+(l.due?' · '+new Date(l.due).toLocaleDateString():'')+'</small></button>').join('')+'</div>'+(!rows.length?'<p>'+T('No new activities here yet.','尚無新活動。')+'</p>':'')+link(T('Original lessons & homework','原有課程與作業'),'/chess.html#study')
}
async function stock10(fen){
 if(window.demoEngine)return window.demoEngine(fen)
 let b
 try{
 b=await transport10({action:'engine',delivery:'sf71'})
 if(!(b instanceof Blob))b=new Blob([Uint8Array.from(atob(b.payload),s=>s.charCodeAt(0))])
 if(new Uint8Array(await b.slice(0,1).arrayBuffer())[0]===31)b=await new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).blob()
 if(b.size!==4831857)throw Error()
 }catch{
 let a=await Promise.all([0,1].map(part=>transport10({action:'engine',delivery:'segment8',part})));b=new Blob(a.map(x=>x.segment))
 }
 if(b.size!==4831857)throw Error('Incomplete Stockfish download')
 return runFish10(b,fen)
}
async function runFish10(b,fen){
 const url=URL.createObjectURL(new Blob([b],{type:'text/javascript'}))
 let w,timeout
 try{return await new Promise((ok,no)=>{
 w=new Worker(url);timeout=setTimeout(()=>no(Error('Stockfish timeout')),20000)
 w.onerror=()=>no(Error('Stockfish unavailable'))
 w.onmessage=e=>{let l=e.data.trim();if(l==='uciok')w.postMessage('isready');if(l==='readyok'){w.postMessage('position fen '+fen);w.postMessage('go movetime 200')}if(l.startsWith('bestmove '))ok(l.split(' ')[1])};w.postMessage('uci')
 })}finally{clearTimeout(timeout);w?.terminate();URL.revokeObjectURL(url)}
}
function apply10(g,m){return g.move({from:m.slice(0,2),to:m.slice(2,4),promotion:m[4]})}
function play10(x){
 exercise=x;clear10();let t=x.step
 nav.innerHTML=B(preview?'← Editor':T('← Lessons','← 返回'),'back')+B(T('Focus','專注'),'focus')+B(T('Flip','翻轉'),'flip')+B('Aa','contrast')
 if(!t){
  document.body.classList.remove('focus')
  view.innerHTML='<section class="hero"><div class="pill">'+T('Complete','完成')+'</div><h1>'+h(x.name)+'</h1><p>'+grade10(x.progress)+' · '+x.count+' / '+x.count+'</p>'+B(T('Finish','結束'),'back','gold')+' '+(x.exam?'':B(T('Try again','再試一次'),'again'))+'</section>';return
 }
 game10=new Chess(t.fen);for(let a of x.progress.trail)apply10(game10,a)
 color=t.color||'green'
 const label={squares:T('Circle squares','圈選格子'),arrows:T('Tap start, then end','點起點和終點'),line:T('Play a move','走一步'),mate:T('Checkmate in ≤ ','將死步數 ≤ ')+t.limit,read:T('Observe','觀察'),choice:T('Choose','選擇')}
 view.innerHTML='<div class="split"><div><div class="board" id="board"></div><div class="row"><b class="grow">'+(game10.turn()==='w'?T('White to move','白方先走'):T('Black to move','黑方先走'))+'</b>'+B(T('Exit focus','離開專注'),'unfocus','tiny')+'</div></div><div class="task"><section class="question"><small>'+h(x.name)+' · '+(x.progress.i+1)+' / '+x.count+'</small><progress max="'+x.count+'" value="'+x.progress.i+'"></progress><div class="prompt">'+h(t.prompt)+'</div></section><section><b>'+label[t.type]+'</b><div class="row" id="actions">'+(t.type==='read'?B(T('Continue','繼續'),'read','gold'):t.type==='choice'?t.options.map((a,i)=>B(a,'choice:'+i)).join(''):t.answer||['arrows','squares'].includes(t.type)?B(T('Check','檢查'),'check','gold')+B(T('Clear','清除'),'clear'):'')+(t.hint?B(T('Hint','提示'),'hint'):'')+B(T('Listen','朗讀'),'listen')+'</div><div aria-live="polite" id="feedback"></div></section></div></div>'
 showBoard(map10(game10.fen()))
}
const payload10=()=>({id:exercise.id,i:exercise.progress.i,round:exercise.progress.round,attempts:exercise.progress.attempts})
async function submit10(value){
 let t=exercise.step,reply
 if(t.type==='mate'&&t.reply==='stockfish'&&exercise.progress.trail.length/2+1<t.limit){
  const g=new Chess(game10.fen());apply10(g,value)
  if(!g.game_over()){say10(T('Stockfish is thinking…','電腦思考中…'));reply=await stock10(g.fen());say10('')}
 }
 let x=await api10('answer',{...payload10(),value,reply})
 if(!x.ok){play10(x);by('feedback').textContent=x.message||T('Try again.','再試一次。');return}
 if(x.played?.length){
 let a=new Chess(t.fen)
 for(let [i,m] of x.played.entries()){
  apply10(a,m);if(i<exercise.progress.trail.length)continue
  selected=m.slice(2,4);high=[];showBoard(map10(a.fen()));await new Promise(r=>setTimeout(r,400))
 }
 }
 if(x.progress.i===exercise.progress.i){play10(x);return}
 exercise=x;by('actions').innerHTML=B(T('Next →','下一步 →'),'next','gold');by('feedback').textContent=T('✓ Completed','✓ 已完成');exercise.wait=true
}

function teachers(){
 const who=Object.entries(hub.people).flatMap(([u,p])=>Object.entries(p).map(([k,n])=>[u+'/'+k,n]))
 view.innerHTML='<div class="row"><h1 class="grow">Teacher desk</h1>'+B('+ New lesson','new','gold')+B('KPC example','sample')+B('Refresh','tab:teacher')+'</div><p>'+Math.ceil(hub.bytes/1000)+' / 540 KB · Publish to share. Pin a lesson to feature it on student home screens.</p><div class="row">'+link('Original Coach & AI','/chess.html#coach')+link('Class register','/coach.html')+'</div>'+
 hub.library.map((l,i)=>{
 let reports=Object.entries(hub.scores[l.id]||{})
 return '<section class="row"><div style="width:108px">'+mini(l.steps[0].fen)+'</div><div class="grow"><small>'+h(l.chapter)+' · '+l.category+' · '+(l.published?'Published':'Draft')+' · '+h(who.find(x=>x[0]===l.target)?.[1]||(l.target?'Former member':'All members'))+'</small><h2>'+h(l.name)+'</h2><div class="row tools">'+(!reports.length?B('Edit','edit:'+i):'')+B('Duplicate','copy:'+i)+B('Preview','preview:'+i)+B(l.published?'Archive':'Publish','archive:'+i)+(l.published?B(l.id===hub.broadcast?'Unpin':'Pin','show:'+i):reports.length?'':B('Delete draft','drop:'+i))+B('Worksheet','print:'+i)+B('Answers','key:'+i)+B('Export','export:'+i)+'</div><details><summary>Student progress · '+reports.length+'</summary>'+reports.map(([k,r])=>'<p>'+h(who.find(x=>x[0]===k)?.[1]||'Account')+' · '+r.i+'/'+l.steps.length+' · '+grade10(r)+'<small>Errors '+r.wrong+' · Hints '+r.hints+' · Current line '+h(r.trail.join(' '))+'</small></p>').join('')+'</details></div></section>'
 }).join('')+'<label>Import exported lesson as draft<input type="file" accept=".json" id="importLesson"></label>'
}
const fresh=(fen=start10)=>({type:'line',fen,prompt:'',hint:'',feedback:'',lines:[],answer:[],color:'green',options:['Yes','No'],correct:0,reply:'none',limit:1})
function example10(){
 let make=(type,prompt,answer)=>({...fresh(mate10),type,prompt,answer})
 return {name:'The protected queen · 有保護的皇后',chapter:'KPC',category:'Lesson',level:'Beginner',steps:[
 make('squares','Where is the black king? 圈出黑王。',['h8']),
 make('arrows','Draw an arrow from the white king to the square where it can protect the queen on g7. 從白王畫箭頭到 g7。',['f6g7']),
 {...make('choice','After Qg7#, can the king capture the queen? 皇后走到 g7 後，黑王能吃掉它嗎？',[]),options:['Yes 可以','No 不可以'],correct:1},
 {...make('line','Play checkmate in one. 一步將死。',[]),lines:[['g6g7']],hint:'The queen needs protection. 皇后需要保護。'}]}
}
const current=()=>editor.steps[step]
const field10=(k,title,v)=>'<label>'+title+'<input id="'+k+'" value="'+h(v)+'"></label>'
function startEditor(d){
 editor=structuredClone(d||{name:'',chapter:'',category:'Lesson',level:'Beginner',steps:[fresh()]})
 step=0;dirty=true;setup()
}
function setup(){
 clear10();exercise=null;preview=null;line=[];tool='move';piece='';let t=current()
 t.answer??=[];t.lines??=[];t.options??=['Yes','No'];t.correct??=0;t.limit??=1;t.reply??='none';color=t.color||'green';t.color=color
 paint=t.answer.slice();game10=new Chess(t.fen);boardMap=map10(t.fen);drawEditor10()
}
function drawEditor10(){
 let t=current(),rec=tool==='move'&&t.type==='line'
 nav.innerHTML=B('← Teacher desk','cancel')+B('Student preview','try')+B('Save draft','draft')+B('Publish','publish','gold')
 const people={'':'All current members'}
 for(let [u,p] of Object.entries(hub.people))for(let [k,n] of Object.entries(p))people[u+'/'+k]=n+' · '+k.slice(-5)
 let date=v=>v?new Date(v+28800000).toISOString().slice(0,10):''
 view.innerHTML='<div class="split"><div class="side"><div class="row tools">'+B('Place pieces','place',tool==='place'?'on':'')+B(t.type==='line'?'Record both sides':'Set answer','move',tool==='move'?'on':'')+B('Flip','flip')+B('Use position','use')+'</div>'+
 (tool==='place'?'<div class="row" style="gap:3px">'+['w','b'].map(c=>'kqrbnp'.split('').map(p=>'<button aria-label="'+c+p+'" draggable="true" data-piece="'+c+p+'" data-act="piece:'+c+p+'" class="piece '+(piece===c+p?'on':'')+'">'+icon({color:c,type:p})+'</button>').join('')+'<br>').join('')+'</div><div class="row tools">'+B('Erase','piece:x',piece==='x'?'on':'')+B('Move freely','piece:')+B('Empty board','empty')+B('Start','initial')+'</div>':'')+
 '<div class="board" id="board"></div><div id="line" class="notice"></div>'+
 (rec?'<div class="row tools">'+B('Undo','undo')+B('Restart','restart')+B('Keep this line','keep','gold')+'</div>':'')+
 '<details '+(tool==='place'?'open':'')+'><summary>Position · FEN / PGN</summary><label>Whose turn?<select id="turn">'+opts({w:'White',b:'Black'},t.fen.split(' ')[1])+'</select></label><input id="rights" aria-label="Castling" placeholder="Castling e.g. KQkq or -" value="'+t.fen.split(' ')[2]+'"><input id="ep" placeholder="En passant e.g. e3 or -" aria-label="En passant" value="'+t.fen.split(' ')[3]+'">'+B('Apply board','use')+'<hr><textarea id="fen10" aria-label="FEN or PGN">'+h(t.fen)+'</textarea><input type="file" id="file" accept=".fen,.pgn,.txt">'+B('Load FEN','fen')+B('Load PGN main line','pgn')+B('Copy FEN','copyfen')+'</details></div>'+
 '<div><details '+(editor.name?'':'open')+'><summary>Lesson details · '+h(editor.name)+'</summary>'+field10('name','Title',editor.name)+field10('chapter','Chapter',editor.chapter)+field10('level','Level',editor.level)+'<label>Collection<select id="category">'+opts({Lesson:'Lesson',Exercise:'Exercise',Homework:'Homework'},editor.category)+'</select></label><label>Assigned to<select id="target">'+opts(people,editor.target)+'</select></label><label>Release · Taiwan<input id="from" type="date" value="'+date(editor.from)+'"></label><label>Due date · Taiwan<input id="due" type="date" value="'+date(editor.due)+'"></label><label><input id="exam" type="checkbox" '+(editor.exam?'checked':'')+'> Assessment · hide hints and disable repeats</label></details>'+
 '<section><div class="row tools">'+editor.steps.map((_,i)=>B(String(i+1),'step:'+i,i===step?'on':'')).join('')+B('+ Step','add')+B('Copy','clone')+B('←','earlier')+B('→','later')+B('Remove','remove')+'</div><label>Interaction<select id="type">'+opts(kinds,t.type)+'</select></label><label>Student instruction<textarea id="prompt">'+h(t.prompt)+'</textarea></label>'+
 (t.type==='line'?'<p>Play the student move, then your automatic reply. Keep each accepted variation. Shared moves can have several approved replies.</p>'+t.lines.map((a,i)=>'<div class="row"><small class="grow">'+h(a.join(' '))+'</small>'+B('Remove','del:'+i)+'</div>').join(''):
 t.type==='choice'?'<label>One answer per line<textarea id="options">'+h(t.options.join('\n'))+'</textarea></label>'+field10('correct','Correct answer number',t.correct+1):
 t.type==='mate'?'<label>Reply<select id="reply">'+opts({none:'Off · mate in one',stockfish:'Stockfish 11',random:'Random legal move'},t.reply)+'</select></label>'+field10('limit','Maximum student moves · 1–12',t.limit):
 t.type==='read'?'<p>Students read the instructions and continue.</p>':'<p>Mark the answer on the board. Tap again to remove.</p><select aria-label="Mark colour" id="color">'+opts({green:'Green',red:'Red',blue:'Blue',gold:'Gold'},color)+'</select>'+B('Clear marks','clear'))+
 field10('hint','Optional hint',t.hint)+field10('feedback','Feedback after a mistake',t.feedback)+'</section><small>Keep lines before switching steps. Use Save draft before leaving. A new draft must have a valid solution.</small></div></div>'
 showBoard();lineLabel()
 for(let k of ['name','chapter','level','category','target','exam','from','due'])by(k).oninput=e=>editor[k]=k==='exam'?e.target.checked:['from','due'].includes(k)?Date.parse(e.target.value+(k==='due'?'T23:59:59+08:00':'T00:00:00+08:00'))||0:e.target.value
 for(let k of ['prompt','hint','feedback','options','correct','reply','limit','color'])if(by(k))by(k).oninput=e=>{let v=e.target.value;t[k]=k==='options'?v.split('\n'):k==='correct'?Number(v)-1:k==='limit'?Number(v):v;if(k==='color'){color=v;showBoard()}}
 by('type').onchange=e=>{t.type=e.target.value;t.answer=[];setup()}
 by('file').onchange=async e=>{let f=e.target.files[0];if(!f)return;if(f.size>100000)return say10('Choose one small game.');by('fen10').value=(await f.text()).trim()}
}
function lineLabel(){
 by('line').textContent=tool==='place'?'Select a piece, then a square. Apply board when finished.':current().type==='line'?(line.join('  ')||'Ready to record')+' · '+(game10.turn()==='w'?'White':'Black')+' · '+(line.length%2?'Teacher reply':'Student'):paint.join(' · ')||kinds[current().type]
}
function fenFrom(){
 let rows=[]
 for(let i=0;i<8;i++){
 let s='';for(let j=0;j<8;j++){let p=boardMap[square10(i*8+j)];s+=p?(p.color==='w'?p.type.toUpperCase():p.type):'1'}
 rows.push(s.replace(/1+/g,v=>String(v.length)))
 }
 return rows.join('/')+' '+by('turn').value+' '+(by('rights').value.trim()||'-')+' '+(by('ep').value.trim()||'-')+' 0 1'
}
function position10(f){
 if(!validFen(f))throw Error('Check both kings, the side to move, castling and en passant. The side that just moved cannot be in check.')
 let t=current();if(t.fen!==f){t.fen=f;t.lines=[];t.answer=[]}setup()
}
function preview10(d){
 const ctx={Chess,valid:validFen,admin:true,student:'',owner:'demo',profiles:{},people:{},id:()=> 'preview',s:{},now:Date.now(),perm:{study:true,engine:true,hints:true},teacher(){},active:true}
 course10(ctx,{op:'save',revision:0,lesson:{...d,id:'',target:'',from:0,due:0,published:true}})
 preview=ctx;play10(course10(ctx,{op:'open',id:'preview'}).out)
}
function sheet10(l,key){
 nav.innerHTML=B('Back','tab:teacher','noprint')+B('Print / PDF','paper','gold noprint')
 view.innerHTML='<h1>'+h(l.name)+'</h1><p>Yunlin Chess Academy · '+(key?'Teacher key':'Name __________________')+'</p>'+l.steps.map((t,i)=>'<section class="sheet">'+mini(t.fen)+'<div><h3>'+(i+1)+'. '+h(t.prompt)+'</h3>'+h((t.options||[]).join(' / '))+'<p>'+h(t.fen.split(' ')[1]==='w'?'White':'Black')+'</p><p>'+h(key?(t.lines?.map(x=>x.join(' ')).join(' / ')||t.answer?.join(' ')||t.options?.[t.correct]||(t.type==='mate'?'Demonstrate checkmate':'Discuss')):'_____________________')+'</p></div></section>').join('')
}

async function tap10(k){
 if(exercise?.wait)return
 let t=exercise?.step||current()
 if(!exercise&&tool==='place'){
  if(piece==='x')delete boardMap[k]
  else if(piece)boardMap[k]={color:piece[0],type:piece[1]}
  else if(selected){boardMap[k]=boardMap[selected];if(selected!==k)delete boardMap[selected];selected=''}
  else if(boardMap[k])selected=k
  by('rights').value=by('ep').value='-';showBoard();by('fen10').value=fenFrom();return
 }
 if(['squares','arrows'].includes(t.type)){
  if(t.type==='arrows'&&!selected){selected=k;showBoard();return}
  let mark=selected+k
  if(selected!==k)paint=paint.includes(mark)?paint.filter(x=>x!==mark):[...paint,mark]
  selected='';if(!exercise){t.answer=paint.slice();lineLabel()}showBoard();return
 }
 if(t.type!=='line'&&!(exercise&&t.type==='mate'))return
 if(game10.get(k)?.color===game10.turn()){
 selected=k;high=exercise?.exam?[]:game10.moves({square:k,verbose:true}).map(m=>m.to);showBoard();return
 }
 if(!selected)return
 let a=game10.moves({square:selected,verbose:true}).filter(m=>m.to===k)
 if(!a.length){say10(T('Choose a legal move.','請選合法走法。'));return}
 let promotion=a.length>1?(prompt('Promotion · Q / R / B / N','Q')||'').toLowerCase():''
 if(a.length>1&&!/^[qrbn]$/.test(promotion))return
 let m=selected+k+promotion
 selected='';high=[]
 if(exercise)return submit10(m)
 apply10(game10,m);line.push(m);showBoard(map10(game10.fen()));lineLabel()
}
async function act10(s){
 let [k,v]=s.split(':'),i=Number(v),l=hub?.library?.[i]
 if(k==='language'){cn=!cn;try{localStorage.ycalang=cn?'zh':'en'}catch{};by('language').textContent=T('繁體中文','English');if(exercise){delete exercise.wait;play10(exercise)}else if(!editor)home10(topic);return}
 if(k==='contrast')return document.body.classList.toggle('contrast')
 if(k==='focus')return document.body.classList.add('focus')
 if(k==='unfocus')return document.body.classList.remove('focus')
 if(k==='flip'){flip=!flip;showBoard();return}
 if(k==='back'&&preview){document.body.classList.remove('focus');preview=null;if(editor)setup();else home10('teacher');return}
 if(['tab','back','home','cancel'].includes(k)){
 if(k==='cancel'&&!confirm('Leave editor without saving?'))return
 preview=null;await refresh10();home10(k==='tab'?v:k==='back'?topic:k==='cancel'?'teacher':'');return
 }
 if(k==='open'){let x=await api10('open',{id:v});flip=x.step?.fen.split(' ')[1]==='b';play10(x);return}
 if(k==='again'){play10(await api10('again',payload10()));return}
 if(k==='next'){delete exercise.wait;play10(exercise);return}
 if(k==='hint'){let x=await api10('hint',payload10());exercise=x;by('feedback').textContent=x.message;return}
 if(k==='listen'){if(window.speechSynthesis){speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(exercise.step.prompt))}return}
 if(k==='read'||k==='choice'||k==='check')return submit10(k==='read'?true:k==='choice'?i:paint)
 if(k==='clear'){clear10();if(!exercise){current().answer=[];lineLabel()}showBoard();return}
 if(!hub.admin)return
 if(k==='new'||k==='sample')return startEditor(k==='sample'?example10():null)
 if(k==='edit'||k==='copy')return startEditor(k==='edit'?l:{...l,id:'',name:l.name+' copy',published:false})
 if(k==='preview')return preview10(l)
 if(k==='print'||k==='key')return sheet10(l,k==='key')
 if(k==='paper')return window.print()
 if(k==='export'){
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(l,null,2)],{type:'application/json'}));a.download='Lesson-'+l.id+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);return
 }
 if(['archive','show','drop'].includes(k)){
 if(k==='drop'&&!confirm('Delete this unused draft?'))return
 if(k==='archive'&&!l.published&&!confirm('Publish this lesson to the selected audience?'))return
 hub=await api10(k,{id:l.id,revision:hub.revision});home10('teacher');return
 }
 let t=current()
 if(k==='piece'){piece=v;selected='';view.querySelectorAll('.piece').forEach(b=>b.classList.toggle('on',b.dataset.piece===v));showBoard();return}
 if(k==='empty'||k==='initial'){
 boardMap=k==='empty'?{}:map10(start10);by('turn').value='w';by('rights').value=k==='empty'?'-':'KQkq';by('ep').value='-';selected='';by('fen10').value=fenFrom();showBoard();return
 }
 if(k==='use')return position10(tool==='place'?fenFrom():game10.fen())
 if(k==='fen')return position10(by('fen10').value.trim().split('\n')[0].trim())
 if(k==='copyfen'){by('fen10').value=tool==='place'?fenFrom():game10.fen();by('fen10').select();try{await navigator.clipboard.writeText(by('fen10').value);say10('Copied')}catch{say10('Press ⌘C')}return}
 if(k==='pgn'){
 let g=new Chess();if(!g.load_pgn(by('fen10').value.trim()))throw Error('Choose a valid PGN game.')
 let a=g.history({verbose:true}).map(m=>m.from+m.to+(m.promotion||''));while(g.undo()){}
 if(!a.length||a.length>50)throw Error('Choose a main line of 1–50 half-moves.')
 position10(g.fen());t.type='line';t.lines=[a];return setup()
 }
 if(k==='place'){tool='place';piece='';clear10();drawEditor10();return}
 if(k==='move'||k==='restart')return tool==='place'?position10(fenFrom()):setup()
 if(k==='undo'){if(line.length){game10.undo();line.pop()}clear10();showBoard(map10(game10.fen()));lineLabel();return}
 if(k==='keep'){if(!line.length)throw Error('Play the required move first.');t.lines.push(line.slice());return setup()}
 if(k==='del'){t.lines.splice(i,1);return setup()}
 if(tool==='place')position10(fenFrom())
 if(line.length)throw Error('Choose Keep this line or Restart first.')
 if(k==='step'){step=i;return setup()}
 if(k==='clone'||k==='add'){editor.steps.splice(++step,0,k==='clone'?structuredClone(t):fresh(t.fen));return setup()}
 if(k==='remove'){if(editor.steps.length>1&&confirm('Remove step?')){editor.steps.splice(step,1);step=Math.max(0,step-1);setup()}return}
 if(k==='earlier'||k==='later'){let n=step+(k==='earlier'?-1:1);if(editor.steps[n]){editor.steps[step]=editor.steps[n];editor.steps[n]=t;step=n;setup()}return}
 if(k==='try')return preview10(editor)
 if(k==='publish'||k==='draft'){
 if(k==='publish'&&!confirm(editor.target?'Publish to this student?':'Publish to ALL active members?'))return
 hub=await api10('save',{id:editor.id,lesson:{...editor,published:k==='publish'},revision:hub.revision})
 home10('teacher');say10(k==='draft'?'Draft saved':'Published');return
 }
}
async function guard10(fn){
 if(pending10)return
 pending10=true;say10('')
 try{await fn()}catch(e){say10(e.message||'Please reload')}finally{pending10=false}
}
document.addEventListener('click',e=>{
 let b=e.target.closest('[data-act],[data-sq],#language')
 if(!b)return;e.preventDefault()
 guard10(async()=>{if(b.dataset.sq)return tap10(b.dataset.sq);await act10(b.id==='language'?'language':b.dataset.act)})
})
document.addEventListener('dragstart',e=>{let b=e.target.closest('[data-sq],[data-piece]');drag=b?.dataset.sq||b?.dataset.piece||'';if(drag)e.dataTransfer.setData('text/plain',drag)})
document.addEventListener('dragover',e=>{if(drag)e.preventDefault()})
document.addEventListener('drop',e=>{
 e.preventDefault();let k=e.target.closest('[data-sq]')?.dataset.sq,d=drag;drag=''
 if(!d||!k||k===d)return
 guard10(async()=>{
 if(!exercise&&tool==='place'){if(/^[wb][kqrbnp]$/.test(d))piece=d;else{piece='';selected=d}}
 else await tap10(d)
 await tap10(k)
 })
})
document.addEventListener('change',e=>{
 if(e.target.id==='importLesson')guard10(async()=>{
 let f=e.target.files[0];if(!f||f.size>14000)throw Error('Choose a single exported lesson.')
 let l=JSON.parse(await f.text())
 const env={Chess,valid:validFen,admin:true,owner:'teacher',profiles:{},people:{},s:{},now:Date.now(),id:()=>'',perm:{},teacher(){}}
 let clean=course10(env,{op:'save',revision:0,lesson:{...l,target:'',published:false}}).out.library[0]
 startEditor(clean)
 })
})
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}})
guard10(async()=>{try{await refresh10();home10(location.hash==='#teacher'&&hub.admin?'teacher':location.hash==='#lessons'?'Lesson':'')}catch(e){view.innerHTML=link(T('Sign in at Academy','登入學院'),'/')+' '+link('Chessboard','/chess.html');throw e}})

