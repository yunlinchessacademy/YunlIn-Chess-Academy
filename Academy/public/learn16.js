(function(){
'use strict'
const L=Progress16,P=Path16,F=Foundations,B=Book16,$=id=>document.getElementById(id),screen=$('screen'),menu=$('menu')
const demo=!!window.ycaDemo16,site='https://yunlin-chess-academy.vercel.app'
let hub,cfg,p,student='',coach=false,preview=false,busy=false,zh=!demo&&typeof localStorage!=='undefined'&&localStorage.ycalang==='zh',muted=false,focus=false,current='',seq=0,ac,tab='Library',chosen='king/01/01',person='',mode='learn',timer
const T=(a,b)=>zh?b:a
const names=['King','Rook','Bishop','Queen','Knight','Pawn','Protection','Capture','Teamwork','Checkmate'],cn=['國王','城堡','主教','皇后','騎士','小兵','保護','吃子','團隊合作','將死']
const rewards=['👑','🍕','💎','🍬','🥕','🍪','🛡️','🎯','🤝','🏆']
const titles=[
'One step|Diagonal steps|Corner turn|Three crowns|Around the rock|A royal circuit|Knight patrol|Safe passage|Cross the valley|Crown challenge',
'Across the rank|Up the file|Turn the corner|Pizza rounds|Road closed|Delivery loop|Take a detour|Back streets|Plan the stops|Express delivery',
'Climb a diagonal|Other diagonal|Turn back|Diamond trail|Blocked path|Find the gap|A narrow pass|Two detours|Colour trail|Diamond vault',
'Straight lines|Diagonal lines|Mix directions|Candy trail|Change lanes|Around the rocks|Plan a sweep|Four corners|Sweet shortcut|Candy challenge',
'Long side first|Wide jump|Two jumps|Carrot trail|Jump the fence|Leap over rocks|Find a landing|Hidden route|Long ride|Stable challenge',
'One step|First move|Do not skip|March forward|Diagonal capture|Capture twice|Change files|Plan the first move|Zigzag trail|Cookie challenge',
'Meet a friend|Defend from a distance|Find a line|Close the gap|Pawn helpers',
'Spot the target|Open lines|Look both ways|Choose the target|Capture test',
'Find support|Covered landing|Team capture|Look behind|Protected capture',
'Queen at the edge|Rook at the edge|Close the escape|Knight in the corner|Back rank']
const tips=['One square in any direction. Red crosses mark knight attacks.','Move along a row or column. Never jump a rock.','Stay on the same colour. Move diagonally.','Move in straight or diagonal lines.','Jump two squares and one across. Rocks only block landing squares.','Move forward. Capture diagonally. Two steps are possible from rank 2.']
const tipsZh=['向任何方向走一格。避開紅叉。','直走或橫走，不能跳過岩石。','沿同色斜線移動。','可直走、橫走或斜走。','走日字，可以跳過障礙。','向前走，斜吃子。從第二排可以走兩格。']
const index=c=>P.courses.indexOf(c),meta=k=>cfg.meta[k]||{},reward=c=>meta(c).reward||rewards[index(c)]
function label(k){let c=L.course(k),i=index(c),o=meta(k)
 return (zh?o.zh:o.name)||(c===k?T(names[i],cn[i]):B[k]?T(titles[i].split('|')[+k.slice(-2)-1],'第 '+Number(k.slice(-2))+' 課'):T('Exercise ','練習 ')+k.slice(-2))}
const el=(a,t,s,cl)=>{let b=document.createElement(t);if(s!=null)b.textContent=s;if(cl)b.className=cl;a?.append(b);return b}
const div=(a,cl='stack',s)=>el(a,'div',s,cl),row=a=>div(a,'row'),apart=a=>div(a,'row between'),panel=a=>div(a,'panel stack')
function notice(t){$('notice').textContent=t||'';if(t)$('notice').scrollIntoView?.({block:'nearest'})}
async function act(fn){if(busy)return;busy=true;notice('');try{await fn()}catch(e){notice(e.message)}finally{busy=false}}
function btn(a,s,fn,cl){let b=el(a,'button',s,cl);b.type='button';b.onclick=()=>act(fn);return b}
function select(a,opts,v,fn,title){let s=el(a,'select');s.setAttribute('aria-label',title||'Choose');for(let [k,t] of opts)el(s,'option',t).value=k;s.value=v;if(fn)s.onchange=()=>act(()=>fn(s.value));return s}
function field(a,title,val='',type='text'){let l=el(a,'label',title,'field'),i=el(l,'input');i.type=type;i.value=val;return i}
function check(a,title,v){let l=el(a,'label',null,'row'),i=el(l,'input');i.type='checkbox';i.checked=!!v;el(l,'span',title);return i}
const link=(a,s,u)=>{el(a,'a',s).href=u}
const href=k=>'/learn'+(k?'/'+k:'')
async function api(op,args={}){
 if(demo)return window.ycaDemo16(op,{student,...args})
 const token=await access()
 if(!token){sessionStorage.setItem('next12',location.pathname);location.replace('/#signin');throw Error('Sign in first')}
 const res=await fetch('/api/studio',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({action:'learn16',op,student,...args}),signal:AbortSignal.timeout(18000)})
 const r=await res.json();if(!res.ok)throw Error(r.error||'Please reload.');return r
}
function accept(r){hub=r;cfg=r.cfg;p=r.p;coach=!!r.admin}
async function boot(k=''){
 preview=false;student='';mode='learn';let h=await api('list',{auto17:true})
 if(h.admin){accept(h);if(k){preview=true;p=L.blank()}return go(k,false)}
 const list=Object.keys(h.profiles)
 if(!list.length){screen.replaceChildren();el(screen,'p','No active student. Please check your Academy membership.');if(!demo)link(screen,'My dashboard','/desk.html');return}
 student=list[0]
 if(list.length===1&&h.p){accept(h);return go(k,false)}
 if(list.length>1&&!demo){const sid=sessionStorage.getItem('focus18');if(list.includes(sid))return choose(sid,k);screen.replaceChildren();el(screen,'h1',T('Choose a student','選擇學生'));for(const id of list)btn(screen,h.profiles[id],()=>choose(id,k));return}
 await choose(student,k)
}
async function choose(id,k){if(!demo)sessionStorage.setItem('focus18',id);let h=await api('list',{student:id});student=id;accept(h);return go(k,false)}
function clean(){
 clearTimeout(timer);seq++;screen.replaceChildren();menu.replaceChildren();notice('');window.scrollTo?.(0,0)
 document.body.className=focus&&L.ids.includes(current)?'focus':''
 if(!coach&&hub.profiles)select(menu,Object.entries(hub.profiles),student,id=>choose(id,''),'Student')
 if(!coach||preview){
 btn(menu,T('Courses','課程'),()=>go(''));if(!hub.a18||hub.a18.awards==='on')btn(menu,T('Awards','成就'),awards)
 btn(menu,zh?'English':'繁體中文',()=>{zh=!zh;return go(current,false)})
 }
 if(coach)btn(menu,preview?'Exit preview':'Student view',()=>{preview=!preview;p=L.blank();return go('')},'gold')
 if(!demo)link(menu,coach?'Academy admin':T('My Academy','我的學院'),coach?'/coach.html':'/desk.html')
}
const seqFor=c=>L.sequence(cfg,c),completed=a=>a.filter(id=>p.done[id]).length
const can=id=>preview||L.available(cfg,p,id)
const courses=()=>L.sorted(cfg,'').filter(c=>preview||(!p.allow.length||p.allow.includes(c))&&!meta(c).hidden)
function bar(a,s,n,total){
 const b=div(a,'meter'),r=apart(b);el(r,'strong',s);el(r,'span',n+' / '+total+' · '+Math.floor(n*100/(total||1))+'%')
 el(div(b,'track'),'i').style.width=(100*n/(total||1))+'%'
}
function stamp(a,c){let d=div(a,'stamp');if(index(c)<6){d.innerHTML=icon({color:'w',type:P.codes[index(c)]});el(d,'i',reward(c))}else d.textContent=reward(c)}
function nextOf(c){const a=seqFor(c);return a.find(k=>can(k)&&!p.done[k])||a.find(can)}
async function go(k='',push=true){
 if(!L.keys.includes(k))k=''
 current=k;clean()
 if(!demo&&push&&(location.pathname!==href(k)||location.hash))history.pushState(null,'',href(k))
 if(coach&&!preview)return admin()
 if(!preview&&!hub.allowed){el(screen,'h2',T('Learning is paused. Please contact your coach.','學習已暫停，請聯絡教練。'));return}
 if(k&&(!courses().includes(L.course(k))||L.path(k).some(a=>meta(a).hidden)||L.ids.includes(k)&&!can(k))){el(screen,'h2',T('Locked. Complete earlier exercises or ask your coach.','尚未解鎖，請完成前面的練習或聯絡教練。'));btn(screen,'Courses',()=>go(''));return}
 if(!k&&!demo&&!push&&location.hash==='#awards'&&!coach)return awards()
 if(!k)return home()
 if(P.courses.includes(k)||B[k])return folder(k)
 btn(screen,T('Back to lesson','回到課程'),()=>go(L.lesson(k)))
 const r=preview?{m:cfg.edits[k]||L.base(k),rev:cfg.rev}:await api('start',{id:k})
 screen.replaceChildren();play(k,r.m,r.rev)
}
function home(){
 let d=div(screen,'hero'),a=courses().flatMap(seqFor),last=p.last&&L.course(p.last)
 el(d,'small',T('MY LEARNING PATH','我的學習進度'));el(d,'h1',T('Choose your next challenge','選擇你的下一個挑戰'))
 bar(d,T('Overall progress','總進度'),completed(a),a.length)
 const next=(last&&a.find(x=>L.course(x)===last&&!p.done[x]&&can(x)))||a.find(x=>!p.done[x]&&can(x))
 if(next)btn(row(d),T('Continue · ','繼續 · ')+label(L.course(next))+' / '+label(L.lesson(next)),()=>go(next),'gold')
 if(p.work&&a.includes(p.work.id))btn(screen,T('Homework · ','作業 · ')+label(L.course(p.work.id))+' '+p.work.id+' '+p.work.due+(p.done[p.work.id]?' ✓':''),()=>go(p.work.id))
 const review=a.filter(k=>String(p.done[k]).endsWith('H')&&can(k))
 if(review.length)btn(screen,T('Review with fewer hints · ','重新練習 · ')+review.length,()=>go(review[0]))
 const g=div(screen,'grid')
 for(const c of courses()){
 let a=seqFor(c),b=btn(g,'',()=>go(c),'tile'),r=row(b);stamp(r,c);const text=div(r,'');el(text,'small',T('COURSE ','課程 ')+L.pad(index(c)+1));el(text,'h2',label(c));bar(b,T('Exercises','練習'),completed(a),a.length)
 }
}
function awards(){if(hub.a18&&hub.a18.awards!=='on')return go('');current='';clean();if(!demo&&!coach&&location.hash!=='#awards')history.pushState(null,'','/learn#awards');if(!preview&&!hub.allowed)return go('')
 el(screen,'h1',T('My achievements','我的成就'));const g=div(screen,'grid')
 for(const c of courses()){let a=seqFor(c),d=panel(g);stamp(d,c);el(d,'h2',label(c));bar(d,T('Course','課程'),completed(a),a.length);for(const l of L.sorted(cfg,c)){let z=a.filter(i=>L.lesson(i)===l);if(z.length&&completed(z)===z.length)el(d,'p','✓ '+label(l))}}
}
function folder(k){
 const c=L.course(k),a=seqFor(c),h=div(screen,'hero'),r=apart(h);el(r,'h1',reward(c)+' '+label(c));btn(r,T('All courses','所有課程'),()=>go(''))
 bar(h,T('Course progress','課程進度'),completed(a),a.length)
 if(meta(k).note||meta(k).noteZh)el(h,'p',zh?meta(k).noteZh:meta(k).note)
 const next=B[k]?a.find(s=>L.lesson(s)===k&&!p.done[s]&&can(s)):nextOf(c)
 if(next)btn(row(h),T('Start · ','開始 · ')+label(L.lesson(next)),()=>go(next),'gold')
 if(B[k])btn(screen,T('Show all lessons','顯示所有課程'),()=>go(c))
 for(const [i,l] of L.sorted(cfg,c).entries()){
  let z=a.filter(id=>L.lesson(id)===l);if(!z.length||B[k]&&k!==l)continue
  let d=panel(screen),r=apart(d);el(r,'h3',L.pad(i+1)+' · '+label(l));el(r,'span',completed(z)+' / '+z.length,'muted')
  const g=div(d,'games')
  z.forEach((id,j)=>{const b=btn(g,!can(id)?'🔒':(p.done[id]?'✓ ':'')+(j+1),()=>go(id),p.done[id]?'won':next===id?'gold':'');b.disabled=!can(id);b.title=label(id);b.setAttribute('aria-label',label(id)+(p.done[id]?' ✓':''))})
 }
}

const voice={move:'wood',capture:'tap',reward:'pop',correct:'bell',retry:'soft',lesson:'win',course:'trophy',illegal:'click'}
const localSounds={}
function prime(){try{if(!muted&&cfg?.audio){ac??=new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume().catch(()=>{})}}catch{}}
document.addEventListener('pointerdown',prime,{passive:true})
function tone(c,event){return cfg.tones[c]?.[event]||cfg.tones.all?.[event]||{name:event==='reward'?['crown','crunch','crystal','candy','pop','tap'][index(c)]||'pop':voice[event],volume:55}}
function sound(c,event,choice){
 if(!choice&&(muted||!cfg.audio))return
 const t=choice||tone(c,event),src=localSounds[c+'/'+event]||localSounds['all/'+event]
 if(!choice&&src){let player=new Audio(src);player.volume=t.volume/100;player.play().catch(()=>{});return}
 if(t.name==='quiet'||!t.volume)return
 try{
 ac??=new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume()
 const i=P.sounds.indexOf(t.name),hz=[280,420,1350,780,170,1560,910,680,1060,360,820,1180][i],d=[.09,.065,.035,.13,.14,.4,.18,.35,.25,.18,.36,.52][i],now=ac.currentTime,g=ac.createGain()
 g.gain.setValueAtTime(.001,now);g.gain.linearRampToValueAtTime(.22*t.volume/100,now+.006);g.gain.exponentialRampToValueAtTime(.0001,now+d);g.connect(ac.destination)
 const o=ac.createOscillator();o.type=i===4?'sawtooth':i<3?'triangle':'sine';o.frequency.value=hz;o.frequency.setValueAtTime(hz,now);o.frequency.exponentialRampToValueAtTime(hz*(i===3?.29:i<5?.52:i>=10?1.4:.94),now+d);o.connect(g);o.start(now);o.stop(now+d)
 }catch{}
}
function board(a,m,state,click,marker='',show=true){
 a.replaceChildren()
 const game=state.game
 for(const [j,s] of F.squares.entries()){
  const piece=game?game.get(s):s===state.pos?{type:m.piece,color:'w'}:m.guards.includes(s)?{type:'n',color:'b'}:m.takes.includes(s)&&state.items.includes(s)?{type:'p',color:'b'}:null
  const rock=!game&&m.blocks.includes(s),target=!game&&state.items.includes(s),bad=!game&&show&&m.guards.some(g=>P.attack('n',g,s))
  let b=btn(a,'',()=>click(s),'sq'+((j%8+(j>>3))%2?' dark':'')+(s===state.pos?' selected':'')+(s===m.target?' target':'')+(marker===s?' hint':'')+(bad?' danger':''))
  b.dataset.square=s;b.setAttribute('aria-label',s+(piece?' '+piece.color+' '+F.names[piece.type]:'')+(rock?' rock':'')+(target?' reward':'')+(bad?' attacked':''))
  if(piece)b.innerHTML=icon(piece)
  if(target)el(b,'span',m.token,piece?'mini':'')
  if(rock)el(b,'span','🪨')
  if(j%8===0)el(b,'em',s[1]);if(j>=56)el(b,'b',s[0])
  if(s===state.pos){b.draggable=true;b.ondragstart=e=>e.dataTransfer.setData('text/plain',s)}
  b.ondragover=e=>e.preventDefault();b.ondrop=e=>{e.preventDefault();if(e.dataTransfer.getData('text/plain')===state.pos)act(()=>click(s))}
 }
}
function play(id,raw,rev){
 const c=L.course(id),ci=index(c),l=L.lesson(id),o=L.options(cfg,id),m={...raw,token:reward(c)},a=seqFor(c),z=a.filter(s=>L.lesson(s)===l)
 if(o.exam)mode='learn'
 const exam=o.exam||mode==='exam',extra=exam?0:mode==='practice'?100:o.extra,canHelp=cfg.hints&&!exam
 let moves=[],state=P.replay(m,[]),used=false,ended=false,stuck=false
 const top=apart(screen);btn(top,'‹ '+label(c),()=>go(c));el(top,'strong',label(l)+' · '+(z.indexOf(id)+1)+' / '+z.length)
 const tools=row(top);if(preview)btn(tools,'Full screen',()=>document.documentElement.requestFullscreen?.());btn(tools,focus?T('Exit focus','退出專注'):T('Focus','專注'),()=>{focus=!focus;document.body.className=focus?'focus':''})
 const speaker=btn(tools,muted?'🔇':'🔊',()=>{muted=!muted;speaker.textContent=muted?'🔇':'🔊';sound(c,'move')});speaker.title='Sound';speaker.disabled=!cfg.audio
 const goal=ci<6?T('Collect every '+m.token+' in '+m.min+(m.min===1?' move.':' moves.'),'用 '+m.min+' 步收集全部 '+m.token):ci===6?T('Defend the white piece on ','保護白棋 ')+m.target:ci===7?T('Capture the piece on ','吃掉黑棋 ')+m.target:ci===8?T('Capture on '+m.target+' with support.','吃掉 '+m.target+'，並有隊友保護。'):T('Checkmate in one move.','一步將死。')
 el(screen,'h2',goal);if(extra>0&&ci<6)el(screen,'p',extra===100?T('Explore freely. The minimum is your goal.','自由練習，以最少步數為目標。'):T('Up to '+extra+' extra moves allowed.','可多走 '+extra+' 步。'),'muted')
 const layout=div(screen,'layout'),left=div(layout,'stack'),grid=div(left,'board'),side=panel(layout)
 const feedback=el(side,'div','','feedback');feedback.setAttribute('role','status')
 const action=row(side),meter=div(side),stats=div(side,'stats')
 const buttons=row(side);btn(buttons,T('Restart','重來'),()=>playAgain());if(canHelp)btn(buttons,T('Hint','提示'),()=>{if(ended)return;used=true;const best=P.solve(m,state.pos,state.items);paint(best?.[0]);feedback.textContent=best?T('Try ','試試 ')+best[0]:T('Restart to find another route.','請重新開始。')})
 const update=div(side,'stack extra')
 let note=zh?o.noteZh:o.note
 if(note)el(side,'p',note)
 if(canHelp&&ci<6)el(side,'p',T(tips[ci],tipsZh[ci]),'muted')
 el(side,'small',mode==='practice'?T('Practice · no scores saved','練習 · 不記錄'):preview?'Coach preview':exam?T('Assessment','測驗'):T('Course mode','課程模式'))
 if(!o.exam&&!ended)select(side,[['learn',T('Course','課程')],['practice',T('Free practice · no saving','自由練習 · 不記錄')],['exam',T('Assessment · no hints','無提示測驗')]],mode,v=>{mode=v;return go(id,false)},'Mode')
 function paint(hint=''){
 board(grid,m,state,tap,hint,canHelp&&+l.slice(-2)<10)
 meter.replaceChildren();stats.replaceChildren();update.replaceChildren()
 const total=m.items?.length||1
 bar(meter,m.token+' '+T('Collected','已收集'),state.done?total:total-(state.items?.length??1),total)
 for(const [title,value] of [[T('Minimum','最少'),m.min],[T('Played','已走'),moves.length],[T('Left','剩下'),extra===100?'∞':Math.max(0,m.min+extra-moves.length)]]){const box=div(stats,'',title);el(box,'strong',String(value))}
 bar(update,T('Lesson','本課'),completed(z),z.length);bar(update,T('Course','課程'),completed(a),a.length)
 }
 function playAgain(){clearTimeout(timer);screen.replaceChildren();play(id,raw,rev)}
 async function tap(s){
 if(ended||stuck||s===state.pos)return
 prime()
 const before=state
 try{state=P.replay(m,[...moves,s])}catch{sound(c,'illegal');feedback.textContent=T('Try another square.','試試其他格子。');return}
 moves.push(s);feedback.textContent='';paint()
 if(state.done){ended=true;sound(c,m.fen?['protection','checkmate'].includes(c)?'correct':'capture':m.takes?.includes(s)?'capture':'reward');await save();return}
 const n=P.solve(m,state.pos,state.items)
 if(!n||extra!==100&&moves.length+n.length>m.min+extra){stuck=true;feedback.textContent=T('No route fits now. Restart and try a different order.','步數不足。請重新開始。');sound(c,'retry');return}
 sound(c,m.takes?.includes(s)?'capture':before.items.length!==state.items.length?'reward':'move')
 }
 async function save(){
 action.replaceChildren();feedback.textContent=T('Checking…','確認中…')
 if(!preview&&mode!=='practice'){
 try{const h=await api('finish',{id,moves,rev,hint:used,exam});accept(h)}
 catch(e){feedback.textContent=e.message;btn(action,T('Retry save','重試儲存'),save,'gold');btn(action,T('Refresh','重新整理'),()=>boot(id));return}
 }else if(preview&&mode!=='practice')p.done[id]=String(moves.length)
 paint()
 const last=completed(a)===a.length,endLesson=completed(z)===z.length
 const msg=mode==='practice'?T('Practice complete · unsaved','練習完成 · 未記錄'):last?T('Course complete!','課程完成！'):endLesson?T('Lesson complete!','本課完成！'):T('Well done!','做得好！')
 feedback.textContent=msg+' '+reward(c)
 const next=(last&&meta(c).follow&&courses().includes(meta(c).follow)?nextOf(meta(c).follow):null)||(!last&&(a[a.indexOf(id)+1]||nextOf(c)))
 const stamp=seq
 setTimeout(()=>{if(seq===stamp)sound(c,last?'course':endLesson?'lesson':'correct')},210)
 if(next&&can(next)&&mode!=='practice'){
 btn(action,L.lesson(next)!==l?T('Next lesson →','下一課 →'):T('Next →','下一題 →'),()=>go(next),'gold')
 if(cfg.auto){timer=setTimeout(()=>{if(seq===stamp)act(()=>go(next))},endLesson?2200:1400);btn(action,T('Stay here','留在本題'),()=>clearTimeout(timer))}
 }else btn(action,T('View course','查看課程'),()=>go(c),'gold')
 }
 paint()
}

let scope='course',toneScope='all'
async function write(op,params,msg='Saved.'){
 const res=await api(op,{rev:cfg.rev,...params});accept(res);admin();notice(msg)
}
function pick(box){
 let c=L.course(chosen),l=L.lesson(chosen)
 function change(id){chosen=id;admin()}
 select(box,L.sorted(cfg,'').map(x=>[x,label(x)]),c,v=>change(v+'/01/01'),'Course')
 select(box,L.sorted(cfg,c).map(x=>[x,x.slice(-2)+' · '+label(x)]),l,v=>change(v+'/01'),'Lesson')
 select(box,L.sorted(cfg,l).map(x=>[x,label(x)]),chosen,change,'Exercise')
}
function qr(a,key){
 const url=site+href(key),qr=new QR16(0,1);qr.addData(url);qr.make()
 let n=qr.getModuleCount(),path=''
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(qr.isDark(y,x))path+='M'+x+' '+y+'h1v1h-1z'
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 '+(n+8)+' '+(n+8)+'"><rect x="-4" y="-4" width="100%" height="100%" fill="white"/><path d="'+path+'"/></svg>'
 const f=field(a,'Permanent address · after deployment',url);f.readOnly=true
 const r=row(a);btn(r,'Copy link',async()=>{f.select();try{await navigator.clipboard.writeText(url);notice('Link copied.')}catch{notice('Link selected. Copy with Ctrl+C or Command+C.')}})
 const b=el(r,'a','Save QR code');b.href='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);b.download=key.replaceAll('/','-')+'.svg'
 div(a,'qr').innerHTML=svg
}
function admin(){
 current='';clean()
 let h=apart(screen);el(h,'h1','Learning manager')
 let tabs=row(screen)
 for(const t of ['Library','Board editor','Students','Sounds','Settings'])btn(tabs,t,()=>{tab=t;admin()},t===tab?'green':'')
 if(tab==='Settings'){
  const d=panel(screen),flags={}
  for(const [k,s] of Object.entries({enabled:'Enable learning',strict:'Unlock exercises in order within each course',auto:'Open the next exercise automatically',audio:'Enable sounds',hints:'Allow hints'}))flags[k]=check(d,s,cfg[k])
  el(d,'h3','Default move allowance')
  const plus=select(d,[[0,'Exact minimum'],[1,'Minimum + 1'],[2,'Minimum + 2'],[3,'Minimum + 3'],[100,'Discovery · up to 100 moves']],cfg.extra)
  el(d,'p','Specific course, lesson or exercise allowances take priority. Assessment always requires the minimum.','muted')
  btn(d,'Save settings',()=>write('settings',{value:{...Object.fromEntries(Object.entries(flags).map(([k,i])=>[k,i.checked])),extra:+plus.value}}),'gold')
  return
 }
 if(tab==='Sounds')return sounds()
 if(tab==='Students')return students()
 const picker=row(screen);pick(picker);btn(picker,'Preview saved exercise',()=>{preview=true;p=L.blank();return go(chosen)},'gold')
 if(tab==='Board editor')return edit()
 const level=row(screen)
 for(let k of ['course','lesson','exercise'])btn(level,'Edit '+k,()=>{scope=k;admin()},k===scope?'green':'')
 const c=L.course(chosen),id=scope==='course'?c:scope==='lesson'?L.lesson(chosen):chosen,o=meta(id)
 const cols=div(screen,'cols'),a=panel(cols),b=panel(cols)
 el(a,'h2',label(id));el(a,'p','Stable ID · '+id,'muted')
 let fields={}
 for(const [k,s] of Object.entries({name:'English title',zh:'Traditional Chinese title',note:'Extra instruction · English',noteZh:'Extra instruction · Traditional Chinese',...(id===c?{reward:'Reward symbol'}:{})}))fields[k]=field(a,s,o[k]||'')
 const hidden=check(a,'Archive / hide from students',o.hidden),exam=check(a,'Assessment · no hints, exact moves',o.exam)
 let extra=field(a,'Extra moves · blank inherits, 0 requires minimum, 100 for discovery',o.extra??'','number')
 let follow
 if(c===id){el(a,'strong','After the final exercise');follow=select(a,[['','Stop at course end'],...P.courses.filter(k=>k!==c).map(k=>[k,label(k)])],o.follow||'')}
 btn(a,'Save '+scope,()=>write('meta',{id,value:{...Object.fromEntries(Object.entries(fields).map(([k,i])=>[k,i.value])),extra:extra.value===''?null:+extra.value,hidden:hidden.checked,exam:exam.checked,follow:follow?.value}}),'gold')
 el(b,'h2','Share this '+scope);qr(b,id)
 const parent=id===c?'':B[id]?c:L.lesson(id),arr=[...L.sorted(cfg,parent)],at=arr.indexOf(id)
 el(b,'h3','Position '+(at+1)+' of '+arr.length)
 el(b,'p','Reordering changes the progression but keeps printed links and completed results.','muted')
 let r=row(b)
 for(let step of [-1,1])btn(r,step<0?'Move earlier':'Move later',()=>{let value=arr.slice();value.splice(at,1);value.splice(at+step,0,id);return write('order',{id:parent,value})}).disabled=!arr[at+step]
 btn(b,'Edit board',()=>{tab='Board editor';admin()})
}
function edit(){
 const id=chosen,c=L.course(id),src=cfg.edits[id]||L.base(id),m=F.clone(src),tactical=!!m.fen,cols=div(screen,'cols'),a=panel(cols),b=panel(cols),grid=div(a,'board')
 let tool='start',map={}
 if(tactical){let g=new Chess(m.fen);for(let s of F.squares){let x=g.get(s);if(x)map[s]=x.color==='w'?x.type.toUpperCase():x.type}}
 el(b,'h2','Choose a tool, then tap the board')
 el(b,'p',tactical?'Use both kings. Select the white mover and mark the target unless practising mate.':'Move the starting piece, place rewards or add rocks. Check the minimum before saving.','muted')
 const tools=div(b,'tools'),buttons=[]
 function add(k,title,color){let bt=btn(tools,title,()=>{tool=k;buttons.forEach(([v,x])=>x.className=v===k?'green':'')},tool===k?'green':'')
 if(color){bt.innerHTML=icon({type:k.toLowerCase(),color});bt.title=title;bt.setAttribute('aria-label',title)}
 buttons.push([k,bt])}
 add('start','Mover')
 if(tactical){if(c!=='checkmate')add('target','Target');for(let color of ['w','b'])for(let piece of 'kqrbnp')add(color==='w'?piece.toUpperCase():piece,(color==='w'?'White ':'Black ')+F.names[piece],color)}
 else{add('items',reward(c)+' Reward');add('blocks','Rock');if(c==='king')add('guards','Knight guard');if(c==='pawn')add('takes','Enemy pawn')}
 add('erase','Erase')
 const fen=tactical?field(b,'FEN · White to move',m.fen):null
 if(fen)btn(b,'Load FEN',()=>{if(!validFen(fen.value))throw Error('Invalid position');const g=new Chess(fen.value);map={};for(let s of F.squares){let x=g.get(s);if(x)map[s]=x.color==='w'?x.type.toUpperCase():x.type}draw()})
 const result=el(a,'strong',''),raw=()=>tactical?{fen:F.fenOf(map),start:m.start,target:m.target}:m
 function draw(){
  if(fen)fen.value=raw().fen
  const state=tactical?{pos:m.start,game:{get(s){let t=map[s];return t?{type:t.toLowerCase(),color:t===t.toUpperCase()?'w':'b'}:null}}}:{pos:m.start,items:m.items}
  board(grid,{...m,token:reward(c)},state,s=>{
   if(tactical){
    if(tool==='start'||tool==='target')m[tool]=s
    else if(tool==='erase')delete map[s]
    else{if(tool.toLowerCase()==='k')for(const x in map)if(map[x]===tool)delete map[x];map[s]=tool}
   }else{
    for(let k of ['items','blocks','guards','takes'])m[k]=m[k].filter(t=>t!==s)
    if(tool==='start')m.start=s
    else if(tool!=='erase'&&s!==m.start){m[tool].push(s);if(tool==='takes')m.items.push(s)}
   }
   draw()
  })
  result.textContent='Changes stay here until saved.'
 }
 draw()
 btn(b,'Check minimum',()=>{let v=P.compile(c,raw());result.textContent='Minimum '+v.min+' · '+[v.start,...P.solve(v)].join(' → ')})
 btn(b,'Save board',()=>{P.compile(c,raw());return write('edit',{id,value:raw()})},'gold')
 btn(b,'Restore original',()=>confirm('Remove your custom position?')&&write('edit',{id,reset:true}))
 const dest=select(b,L.ids.filter(k=>L.course(k)===c&&k!==id).map(k=>[k,k]),id.endsWith('/01')?id.slice(0,-2)+'02':id.slice(0,-2)+'01')
 btn(b,'Copy into selected slot',()=>confirm('Replace the board at '+dest.value+'?')&&write('edit',{id:dest.value,value:raw()}))
 el(b,'p','Changing the board keeps previous completions. Use Students to revoke them if necessary.','muted')
}
function students(){
 const cols=div(screen,'cols'),a=panel(cols),b=panel(cols)
 const search=field(a,'Find student'),list=div(a)
 function fill(){list.replaceChildren();for(const u of hub.people.filter(u=>u.name.toLowerCase().includes(search.value.toLowerCase())))btn(list,u.name+' · '+Object.keys(u.p.done).length+(u.p.paused?' · Paused':''),()=>{person=u.key;admin()},person===u.key?'green':'')}
 search.oninput=fill;fill()
 const u=hub.people.find(k=>k.key===person)
 if(!u){el(b,'h2','Choose a student');return}
 const control=(what,value)=>write('control',{key:u.key,what,id:chosen,value})
 el(b,'h2',u.name);btn(b,u.p.paused?'Resume':'Pause learning',()=>control('pause',!u.p.paused))
 const finished=Object.keys(u.p.done)
 el(b,'p',finished.length+' completed · '+finished.filter(k=>String(u.p.done[k]).endsWith('H')).length+' with hints · '+finished.filter(k=>u.p.done[k]==='C').length+' coach credits')
 if(finished.length){const exportLink=el(b,'a','Download student report');exportLink.download='Learning-report.csv';exportLink.href='data:text/csv;charset=utf-8,'+encodeURIComponent(['Exercise,Best moves,Assisted,Coach credit',...finished.map(k=>{const v=u.p.done[k];return [k,parseInt(v)||'',v.endsWith('H')?'yes':'no',v==='C'?'yes':'no'].join(',')})].join('\n'))}
 el(b,'h3','Allowed courses · leave empty for all')
 const flags=P.courses.map(c=>[c,check(b,label(c)+' · '+seqFor(c).filter(i=>u.p.done[i]).length+' / '+seqFor(c).length,u.p.allow.includes(c))])
 btn(b,'Save access',()=>control('allow',flags.filter(([,x])=>x.checked).map(([k])=>k)),'green')
 el(b,'h3','Exercise controls');pick(b)
 el(b,'p',chosen+' · '+(u.p.done[chosen]||'Incomplete')+' · H = hint, C = coach')
 const r=row(b)
 for(const [k,name] of [['open','Unlock through here'],['clear','Clear unlocks'],['pass','Mark complete'],['revoke','Revoke']])btn(r,name,()=>control(k))
 if(u.p.work)el(b,'p','Assigned · '+u.p.work.id+' '+u.p.work.due)
 const due=field(b,'Due date · optional',u.p.work?.due||'','date')
 btn(b,'Assign and unlock',()=>control('assign',due.value),'gold');btn(b,'Remove assignment',()=>control('remove'))
 btn(b,'Reset progress',()=>confirm('Reset progress and unlocks for '+u.name+'?')&&control('reset'),'red')
}
function sounds(){
 const d=panel(screen)
 el(d,'h2','Sound library')
 select(d,[['all','Academy defaults'],...P.courses.map(c=>[c,label(c)])],toneScope,s=>{toneScope=s;admin()})
 el(d,'p','Choose a sound and volume for each event. Saved course choices override defaults. Local MP3 and WAV previews last only in this tab.','muted')
 const values={}
 for(const e of L.events){
  const r=apart(d),t=tone(toneScope,e);el(r,'strong',e.toUpperCase())
  const s=select(r,L.sounds.map(k=>[k,k]),t.name,null,e+' sound'),v=el(r,'input');v.type='range';v.value=t.volume;v.setAttribute('aria-label',e+' volume')
  values[e]=()=>({name:s.value,volume:+v.value})
  btn(r,'Listen',()=>toneScope&&sound(toneScope,e,values[e]()))
  const file=el(r,'input');file.type='file';file.accept='.mp3,.wav';file.setAttribute('aria-label','Local '+e)
  file.onchange=()=>{const f=file.files[0];if(!f||f.size>2000000)return notice('Choose an audio file below 2 MB.');const k=toneScope+'/'+e;if(localSounds[k])URL.revokeObjectURL(localSounds[k]);localSounds[k]=URL.createObjectURL(f);sound(toneScope,e)}
 }
 const save=reset=>write('tone',{id:toneScope,value:Object.fromEntries(L.events.map(k=>[k,values[k]()])),reset})
 btn(d,'Save preset choices',()=>save(false),'gold');btn(d,'Use defaults',()=>save(true))
}
const route=()=>location.pathname.replace(/^\/learn\/?/,'').replace(/\/$/,'')
if(demo){
 const d=div($('test'),'demo row between');el(d,'strong','OFFLINE TEST · Refresh to reset')
 const r=row(d)
 for(const [s,k] of [['Student',''],['Try rook','rook/01/01'],['Coach','admin']])btn(r,s,()=>{window.ycaDemo16.coach=k==='admin';return boot(k==='admin'?'':k)})
}else window.addEventListener('popstate',()=>act(()=>go(route(),false)))
act(()=>boot(demo?'rook/01/01':route()))
})()

