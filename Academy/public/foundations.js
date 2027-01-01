/* Accessible click/tap board; optional non-musical Web Audio collection pop. */
'use strict'
const F=window.Foundations,V=document.getElementById('view'),message=document.getElementById('message'),$=id=>document.getElementById(id)
function soundPref(value){try{if(value!=null)localStorage.setItem("foundationSound",value);return localStorage.getItem("foundationSound")}catch{return null}}
let hub,student='',preview=false,current=null,working=false,sound=soundPref()!=='off',audio=null,seq=0
const el=(tag,parent,txt,cls)=>{let n=document.createElement(tag);if(txt!=null)n.textContent=txt;if(cls)n.className=cls;parent?.append(n);return n}
const button=(parent,txt,fn,cls)=>{let b=el('button',parent,txt,cls);b.type='button';b.onclick=fn;return b}
const row=(p)=>el('div',p,null,'row')
const card=p=>el('section',p,null,'card stack')
const say=t=>{message.textContent=t||'';if(t)message.scrollIntoView?.({block:'nearest'})}
function selector(parent,options,selected,change){let s=el('select',parent);for(let [key,label] of options){let o=el('option',s,label);o.value=key}if(selected!=null)s.value=selected;s.onchange=()=>change?.(s.value);return s}
function link(parent,title,href){let a=el('a',parent,title);a.href=href;return a}
function check(parent,title,value){let l=el('label',parent,null,'toggle'),i=el('input',l);i.type='checkbox';i.checked=value;el('span',l,title);return i}
function field(parent,title,value){let l=el('label',parent,title,'formlabel'),i=el('input',l);i.value=value;return i}
async function call(op,args={}){
 let token=await access();if(!token){sessionStorage.setItem('next12',location.pathname+location.hash);location.replace('/#signin');throw Error('Sign in first.')}
 const r=await fetch('/api/studio',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({action:'foundations15',op,...(student?{student}:{}),...args}),signal:AbortSignal.timeout(16000)})
 const data=await r.json().catch(()=>({}));if(!r.ok)throw Error(data.error||'Connection unavailable. Try again.');return data
}
function safe(fn){return async()=>{if(working)return;working=true;try{say('');await fn()}catch(e){say(e.message||'Please retry.')}finally{working=false}}}
function resetView(){window.scrollTo?.(0,0);V.replaceChildren();V.setAttribute('aria-busy','false');say('')}
function title(txt,desc){const h=el('div',V,null,'topline');el('h1',h,txt);if(desc)el('p',V,desc,'muted');return h}
function profilePicker(){
 if(preview)return
 const options=Object.entries(hub.profiles||{})
 if(!options.length)return
 const r=row(V);el('span',r,'Student:');selector(r,options,student,safePicker)
}
async function safePicker(id){if(working)return;working=true;try{const next=await call('list',{student:id});student=id;hub=next;current=null;path()}catch(e){say(e.message)}finally{working=false}}
const done=()=>hub.progress?.done||{}
const worldFor=id=>hub.config.worlds.find(w=>w.id===id)
function progress(p){
 const count=Object.keys(done()).length,n=F.ids.length
 const r=row(p);el('strong',r,'Your progress');el('span',r,count+' / '+n+' stages','muted')
 let bar=el('div',p,null,'progress');bar.setAttribute('role','progressbar');bar.setAttribute('aria-label','Learning progress');bar.setAttribute('aria-valuenow',count);bar.setAttribute('aria-valuemin',0);bar.setAttribute('aria-valuemax',n)
 el('div',bar).style.width=count/n*100+'%'
}
function path(){
 current=null;seq++;resetView();if(hub.admin&&!preview)return adminPage()
 let h=title('Chess Foundations','Learn one piece at a time. Collect rewards. Become a chess master.')
 if(preview)button(h,'Exit coach preview',safe(async()=>{preview=false;hub=await call('admin');adminPage()}),'primary')
 profilePicker();if(!hub.allowed){let p=card(V);el('h2',p,'Learning is not available yet');el('p',p,'Ask your coach to check your membership or learning access.');link(p,'My dashboard','/desk.html');return}
 const c=card(V);progress(c)
 const next=F.ids.find(x=>!done()[x]&&hub.available.includes(x))
 if(next)button(c,'Continue · '+worldFor(F.parse(next).world).name+' · Stage '+F.parse(next).stage,safe(()=>openStage(next)),'gold')
 else el('strong',c,'🏆 Chess Foundations Master!')
 const g=el('div',V,null,'worlds')
 for(const w of hub.config.worlds){
  const ids=F.ids.filter(x=>x.startsWith(w.id+'-')),openIds=ids.filter(x=>hub.available.includes(x))
  const box=el('section',g,null,'card world'+(!openIds.length?' locked':''))
  const hd=el('div',box,null,'world-title');let badge=el('span',hd,w.reward,'reward');if(F.names[w.id]){badge.innerHTML=icon({color:'w',type:w.id});el('span',badge,w.reward,'token')};const d=el('div',hd);if(F.names[w.id])el('small',d,F.names[w.id].toUpperCase(),'piece-name');el('h3',d,w.name);el('p',d,ids.filter(x=>done()[x]).length+' / 5 stages','muted')
  el('p',box,w.story,'muted')
  const levels=el('div',box,null,'levels')
  ids.forEach((id,i)=>{let complete=!!done()[id],b=button(levels,complete?'✓ '+(i+1):openIds.includes(id)?String(i+1):'🔒',safe(()=>openStage(id)),complete?'done':id===next?'next':'');b.disabled=!openIds.includes(id);b.setAttribute('aria-label',w.name+' stage '+(i+1)+(complete?' completed':b.disabled?' locked':''));b.title=F.levels[i]})
 }
}
function enableAudio(){try{if(!sound||!hub.config.sound)return;audio??=new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume().catch(()=>{})}catch{}}
function pop(){if(!sound||!hub.config.sound)return;try{enableAudio();if(!audio||audio.state!=='running')return;const t=audio.currentTime,osc=audio.createOscillator(),g=audio.createGain();osc.type='sine';osc.frequency.setValueAtTime(720,t);osc.frequency.exponentialRampToValueAtTime(250,t+.12);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.17,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+.16);osc.connect(g).connect(audio.destination);osc.start(t);osc.stop(t+.17)}catch{}}
async function openStage(id,first=0){
 if(!hub.allowed||!hub.available.includes(id))throw Error('Complete the previous stage first.')
 enableAudio();const key=++seq
 const {world,stage}=F.parse(id),p=preview?{id,revision:hub.config.revision,missions:[0,1].map(v=>hub.config.custom?.[id+'/'+v]||F.make(world,stage,v))}:await call('start',{id})
 if(key!==seq)return
 current={id,revision:p.revision,missions:p.missions,variant:first,trails:[[],[]],state:F.init(p.missions[first]),selected:true,hint:'',feedback:'',bad:false,complete:false};arena()
}
function mission(){return current.missions[current.variant]}
function instructions(m,w){
 if(m.kind==='collect')return 'Move the '+F.names[m.piece].toLowerCase()+'. Collect every '+w.reward+'!'
 if(m.kind==='protect')return 'Move the '+F.names[m.piece].toLowerCase()+' to protect the white piece on '+m.target+'.'
 if(m.kind==='capture')return 'Capture the black piece on '+m.target+' with your '+F.names[m.piece].toLowerCase()+'.'
 return 'Capture the black piece on '+m.target+'. Another white piece must protect your landing square.'
}
function boardRender(){
 const board=$('board');if(!board||!current)return
 const m=mission(),s=current.state,w=worldFor(F.parse(current.id).world),g=m.kind==='collect'?null:new Chess(s.fen),from=m.kind==='collect'?s.pos:m.start,active=document.activeElement?.dataset.s
 board.replaceChildren()
 for(const [j,sq] of F.squares.entries()){
  const p=g?g.get(sq):(sq===s.pos?{type:m.piece,color:'w'}:null),item=m.kind==='collect'&&s.items.includes(sq),block=m.kind==='collect'&&m.blocks.includes(sq)
  const b=el('button',board,null,'sq'+((j%8+(j>>3))%2?' dark':'')+(current.selected&&sq===from&&!s.done?' selected':'')+(sq===m.target?' goal':'')+(sq===current.hint?' hint':''))
  b.dataset.s=sq;b.type='button';b.setAttribute('aria-label',sq+(p?' '+(p.color==='w'?'White ':'Black ')+F.names[p.type]:'')+(item?' '+w.reward: '')+(block?' obstacle':'')+(sq===m.target?' target':''))
  if(p)b.innerHTML=icon(p)
  if(item)el('span',b,w.reward,'item')
  if(block)el('span',b,'🪨','block')
  if(j%8===0)el('i',b,sq[1]);if(j>=56)el('i',b,sq[0],'file')
  b.onclick=()=>tap(sq)
  if(p?.color==='w'&&sq===from&&!s.done){b.draggable=true;b.ondragstart=e=>{enableAudio();e.dataTransfer.setData('text/plain',sq)}}
  b.ondragover=e=>e.preventDefault();b.ondrop=e=>{e.preventDefault();if(e.dataTransfer.getData('text/plain')===from)tap(sq)}
  if(s.done||current.complete)b.disabled=true
 }
 if(active)board.querySelector('[data-s="'+active+'"]')?.focus({preventScroll:true})
}
function arena(){
 resetView();const c=current,w=worldFor(F.parse(c.id).world),stage=F.parse(c.id).stage,m=mission(),s=c.state
 const h=title(w.reward+' '+w.name);button(h,'← Learning path',()=>path())
 const hd=el('div',V,null,'stage-head');el('p',hd,instructions(m,w),'mobile-task');const r=row(hd);el('strong',r,'Stage '+stage+' / 5 · '+F.levels[stage-1]);el('span',r,'Mission '+(c.variant+1)+' / 2','muted')
 const p=el('div',hd,null,'progress');p.id='missionProgress';el('div',p).style.width=((c.variant+(s.done?1:0))/2*100)+'%'
 const a=el('div',V,null,'arena'),bw=el('section',a,null,'board-wrap');el('div',bw).id='board';$('board').setAttribute('aria-label','Chess learning board')
 el('p',bw,'Tap or drag the highlighted piece.','board-note')
 const side=el('aside',a,null,'card mission');el('span',side,w.reward,'mission-icon');el('h2',side,'Your mission')
 el('p',side,instructions(m,w),'task');if(m.kind==='collect'&&hub.config.hints){const tips={k:'King: one square in any direction.',r:'Rook: straight lines, across or up and down.',b:'Bishop: diagonal lines only.',q:'Queen: straight or diagonal lines.',n:'Knight: two squares, then one sideways. It can jump.',p:'Pawn: one square forward (or two from its starting square).'};el('p',side,tips[m.piece],'muted')}const stats=el('div',side,null,'quiz-count stack')
 el('div',stats,null,'counter').id='count';el('div',stats,null,'muted').id='moveCount'
 const feed=el('p',side,c.feedback,'feedback'+(c.bad?' bad':''));feed.id='feedback';feed.setAttribute('role','status');feed.setAttribute('aria-live','polite')
 const controls=row(side);if(hub.config.hints){button(controls,'Hint',()=>hint())}button(controls,'Restart',()=>restart())
 const b=button(side,s.done?(c.variant===0?'Next mission':'Save stage'):'Next mission',safe(next),'gold');b.id='next';b.hidden=!s.done
 const toggle=button(side,sound?'🔊 Sound on':'🔇 Sound off',()=>{sound=!sound;soundPref(sound?'on':'off');enableAudio();toggle.textContent=sound?'🔊 Sound on':'🔇 Sound off'})
 toggle.disabled=!hub.config.sound;if(!hub.config.sound)toggle.textContent='Sound disabled by coach'
 boardRender();update()
}
function update(){
 const c=current,m=mission(),s=c.state,w=worldFor(F.parse(c.id).world)
 const bar=$('missionProgress')?.children[0];if(bar)bar.style.width=50*(c.variant+(s.done?1:m.kind==='collect'?1-s.items.length/m.items.length:0))+'%'
 $('count').textContent=m.kind==='collect'?(m.items.length-s.items.length)+' / '+m.items.length+' '+w.reward:(s.done?'✓ Mission complete':'Find the right move')
 $('moveCount').textContent=m.kind==='collect'?s.moves+' / '+m.limit+' moves':'One move'
 $('feedback').textContent=c.feedback;$('feedback').className='feedback'+(c.bad?' bad':'')
 $('next').hidden=!s.done;$('next').textContent=c.variant===0?'Next mission':preview?'Finish preview':'Save stage'
}
function tap(sq){
 if(!current||current.complete||working||current.state.done)return
 enableAudio();const c=current,m=mission(),from=m.kind==='collect'?c.state.pos:m.start
 if(sq===from){c.selected=true;boardRender();return}
 c.hint='';const r=F.step(m,c.state,sq)
 if(!r.ok){boardRender();c.feedback=c.state.moves>=m.limit?'Out of moves. Restart and try again.':m.kind==='protect'?'Choose a square where your piece can defend '+m.target+'.':'Try another square.';c.bad=true;update();return}
 c.state=r.state;c.trails[c.variant].push(sq);c.selected=true;c.bad=false
 if(r.collected){pop();c.feedback=c.state.done?'Great job! Mission complete.':'Nice catch! '+worldFor(F.parse(c.id).world).reward}
 else c.feedback='Keep going!'
 if(!c.state.done&&c.state.moves>=m.limit){c.bad=true;c.feedback='Out of moves. Restart and try again.'}
 boardRender();update()
}
function restart(){if(working||!current)return;let c=current;c.state=F.init(mission());c.trails[c.variant]=[];c.hint='';c.feedback='Try again. You can do it!';c.bad=false;arena()}
function hint(){if(!current||working||current.state.done)return;let solution=F.solve(mission(),current.state);current.hint=solution?.[0]||'';current.bad=!solution;current.feedback=solution?'Try the outlined square.':'Restart to find a new route.';boardRender();update()}
async function next(){
 const c=current;if(!c||!c.state.done)return
 if(c.variant===0){c.variant=1;c.state=F.init(mission());c.feedback='One more mission!';c.bad=false;c.hint='';arena();return}
 if(preview){c.complete=true;path();return}
 const key=seq;const result=await call('complete',{id:c.id,revision:c.revision,trails:c.trails})
 if(key!==seq)return;hub=result;c.complete=true;resetView();title('Stage complete!');const panel=card(V)
 el('span',panel,worldFor(F.parse(c.id).world).reward,'mission-icon');el('h2',panel,'Well done! Both missions are solved.');progress(panel)
 const n=F.ids.find(x=>!done()[x]&&hub.available.includes(x));if(n)button(panel,'Continue to next stage',safe(()=>openStage(n)),'gold')
 else el('h2',panel,'🏆 Chess Foundations Master!')
 button(panel,'Learning path',()=>path())
}
function achievements(){
 if(hub&&!hub.allowed&&!hub.admin)return path()
 if(!hub||hub.admin&&!preview)return
 current=null;seq++;resetView();title('Your achievements');const p=card(V);progress(p);const grid=el('div',V,null,'award-grid banner')
 for(const w of hub.config.worlds){const count=F.ids.filter(x=>x.startsWith(w.id+'-')&&done()[x]).length,box=el('section',grid,null,'card award'+(count===0?' locked':''));el('span',box,w.reward,'reward');el('strong',box,w.name);el('p',box,count+' / 5 stages', 'muted');el('p',box,count===5?'Mastered ✓':count?'Keep going':'Not yet unlocked','muted')}
}
function accountPage(){if(!hub)return;current=null;seq++;resetView();title('Your account');let p=card(V);el('p',p,getSession()?.email||'Academy account');if(!hub.admin||preview){if(!preview)el('p',p,'Student: '+(hub.profiles?.[student]||'Preview'));progress(p)}link(p,'My dashboard','/desk.html');link(p,'Academy home','/');button(p,'Sign out',safe(signout))}
let adminSelected='',adminTab='students'
function adminPage(){
 current=null;seq++;resetView();let top=title('Chess Foundations · Coach controls','Manage learning without changing the rest of the Academy.')
 button(top,'Student preview',safe(async()=>{hub=await call('preview');preview=true;path()}),'gold')
 link(top,'Academy admin','/coach.html')
 const nav=el('nav',V,null,'subnav');for(const [id,label] of [['students','Students'],['settings','Learning settings'],['stages','Stage library']])button(nav,label,()=>{adminTab=id;adminPage()},adminTab===id?'on':'')
 if(adminTab==='students'){
  let a=el('div',V,null,'admin-grid'),list=card(a),panel=card(a)
  el('h2',list,'Students');el('p',list,'Select a student to manage progress.','muted')
  let search=el('input',list);search.placeholder='Search students';search.setAttribute('aria-label','Search students');let scroll=el('div',list,null,'scroll')
  function fill(){scroll.replaceChildren();let query=search.value.toLowerCase();for(const u of hub.students.filter(x=>String(x.name).toLowerCase().includes(query))){let r=el('div',scroll,null,'student-row'),info=el('div',r);el('strong',info,u.name);el('p',info,u.completed+' / '+F.ids.length+' stages'+(u.paused?' · Paused':''),'tag');button(r,u.key===adminSelected?'Selected':'Manage',safe(async()=>{adminSelected=u.key;await detail()}))}}
  search.oninput=fill;fill()
  async function detail(){
   const u=hub.students.find(x=>x.key===adminSelected);if(!u)return
   const {progress:p}=await call('student',{profile:u.key});if(u.key!==adminSelected)return;panel.replaceChildren();fill();el('h2',panel,u.name);el('p',panel,Object.keys(p.done).length+' of '+F.ids.length+' stages completed','muted')
   const action=async(doName,args={})=>{if(adminSelected!==u.key)throw Error('Select this student again.');await call('control',{profile:u.key,do:doName,...args});hub=await call('admin');await detail();say('Saved.')}
   button(panel,p.paused?'Resume learning':'Pause learning',safe(()=>action('pause',{paused:!p.paused})),p.paused?'primary':'')
   const label=el('label',panel,'Unlock through stage','formlabel'),picker=selector(label,F.ids.map((id,i)=>[String(i),worldFor(F.parse(id).world).name+' · '+F.parse(id).stage]),String(p.override||0))
   button(panel,'Save unlock',safe(()=>action('unlock',{stage:Number(picker.value)})),'primary')
   const label2=el('label',panel,'Manual validation / revoke','formlabel'),st=selector(label2,F.ids.map(id=>[id,(p.done[id]?'✓ ':'')+worldFor(F.parse(id).world).name+' · '+F.parse(id).stage]),F.ids.find(x=>!p.done[x])||F.ids[0])
   const r=row(panel);button(r,'Mark complete',safe(()=>action('validate',{id:st.value})));button(r,'Revoke completion',safe(()=>action('revoke',{id:st.value})))
   button(panel,'Reset all learning progress',safe(async()=>{if(confirm('Reset all completed stages and unlock exceptions for '+u.name+'?'))await action('reset')}),'danger')
  }
  el('h2',panel,'Student controls');el('p',panel,'Select Manage next to a student.')
  if(adminSelected)detail().catch(e=>say(e.message))
 }else if(adminTab==='settings'){
  const layout=el('div',V,null,'admin-grid'),p=card(layout),wbox=card(layout),cfg=hub.config
  el('h2',p,'Learning access')
  const flags={enabled:check(p,'Enable Chess Foundations',cfg.enabled),strict:check(p,'Require stages in order',cfg.strict),sound:check(p,'Collecting sounds',cfg.sound),hints:check(p,'Allow hints',cfg.hints)}
  el('p',p,'Existing member access and class restrictions still apply. Disabling required order unlocks all stages.','muted')
  el('h2',wbox,'Rewards and missions');el('p',wbox,'Edit the world name, collectible and short mission story.','muted')
  const inputs=cfg.worlds.map(w=>{const block=el('div',wbox,null,'settings-row');const name=el('input',block);name.value=w.name;name.maxLength=60;name.setAttribute('aria-label',w.id+' world name');const reward=el('input',block);reward.value=w.reward;reward.maxLength=12;reward.setAttribute('aria-label',w.id+' collectible');const story=el('input',block,null,'story');story.value=w.story;story.maxLength=60;story.setAttribute('aria-label',w.id+' mission story');return {id:w.id,name,reward,story}})
  button(p,'Save all settings',safe(async()=>{await call('settings',{revision:cfg.revision,config:{...Object.fromEntries(Object.entries(flags).map(([k,v])=>[k,v.checked])),worlds:inputs.map(x=>({id:x.id,name:x.name.value,reward:x.reward.value,story:x.story.value}))}});hub=await call('admin');adminPage();say('Settings saved.')}),'primary')
 }else{
  let p=card(V);el('h2',p,'45 progressive stages · 90 missions');el('p',p,'Preview any stage directly. Students can open only unlocked stages.','muted')
  const edit=card(V);el('h2',edit,'Edit a mission');el('p',edit,'Select a mission and tap the board to edit it. Save before switching missions or previewing. The preview starts with the selected mission.','muted')
  const stageLabel=el('label',edit,'Stage','formlabel'),stagePick=selector(stageLabel,F.ids.map(id=>[id,worldFor(F.parse(id).world).name+' · '+F.parse(id).stage]),F.ids[0])
  const variantLabel=el('label',edit,'Mission','formlabel'),variantPick=selector(variantLabel,[['0','Mission 1'],['1','Mission 2']],'0')
  const form=el('div',edit,null,'stack')
  function editForm(){
   form.replaceChildren();const id=stagePick.value,v=Number(variantPick.value),parsed=F.parse(id),m=hub.config.custom?.[id+'/'+v]||F.make(parsed.world,parsed.stage,v)
   let start=field(form,'Moving piece square',m.start),fields={}
   if(m.kind==='collect'){fields.items=field(form,'Collectible squares (e.g. a3, b4)',m.items.join(', '));fields.blocks=field(form,'Obstacle squares (optional)',m.blocks.join(', '));fields.limit=field(form,'Move limit',String(m.limit));fields.limit.type='number';fields.limit.min='1';fields.limit.max='12'}
   else{fields.target=field(form,'Target square',m.target);fields.fen=field(form,'Position FEN (white to move)',m.fen)}
   const collect=m.kind==='collect',reward=worldFor(parsed.world).reward
   const layout=el('div',form,null,'designer'),grid=el('div',layout,null,'diagram'),tools=el('div',layout,null,'stack')
   el('strong',tools,'Tap a tool, then a square')
   const modes=collect?[['start','Start'],['items',reward+' Reward'],['blocks','Rock'],['clear','Erase']]:[['start','Mover'],['target','Target'],['clear','Erase']]
   let mode=collect?'items':'start',pieceButtons=[]
   const strip=row(tools)
   function tool(box,key,label,piece){
    const choose=button(box,label,()=>{mode=key;for(let [k,b] of pieceButtons){b.className=k===mode?'primary':'';b.setAttribute('aria-pressed',String(k===mode))}},mode===key?'primary':'')
    if(piece){choose.innerHTML=icon(piece);choose.title=label;choose.setAttribute('aria-label',label)}
    pieceButtons.push([key,choose])
   }
   for(const [key,name] of modes)tool(strip,key,name)
   if(!collect)for(const color of ['w','b']){
    let tray=el('div',tools,null,'tray')
    for(const type of 'kqrbnp')tool(tray,color==='w'?type.toUpperCase():type,(color==='w'?'White ':'Black ')+F.names[type],{type,color})
   }
   el('p',tools,collect?'Place up to six rewards. Rocks block the route.':'Place both kings and the other pieces. Mark the white mover and the target. For FEN, use White to move and end with w - - 0 1.','muted')
   const result=el('p',tools,'','muted')
   const readList=i=>i.value.trim().split(/[ ,]+/).filter(Boolean)
   const draft=()=>collect?{start:start.value.trim(),items:readList(fields.items),blocks:readList(fields.blocks),limit:Number(fields.limit.value)}:{start:start.value.trim(),target:fields.target.value.trim(),fen:fields.fen.value.trim()}
   button(tools,'Check solution',()=>{try{const valid=F.validateCustom(id,v,draft());result.textContent='One solution · '+[valid.start,...F.solve(valid)].join(' → ')}catch(e){result.textContent=e.message}})
   function draw(){
    grid.replaceChildren();result.textContent=''
    const d=draft(),map={}
    if(!collect){const game=new Chess();if(!game.load(d.fen)){result.textContent='Check the FEN or restore the original.';return}
     for(const a of F.squares){let x=game.get(a);if(x)map[a]=x.color==='w'?x.type.toUpperCase():x.type}}
    for(const [i,a] of F.squares.entries()){
     const b=button(grid,'',()=>{
      if(collect){
       for(const k of ['items','blocks']){const values=d[k].filter(x=>x!==a);if(mode===k&&a!==d.start)values.push(a);fields[k].value=values.join(', ')}
       if(mode==='start')start.value=a
      }else if(mode==='start')start.value=a
      else if(mode==='target')fields.target.value=a
      else{
       if(mode==='clear')delete map[a]
       else {if(mode.toLowerCase()==='k')for(const x in map)if(map[x]===mode)delete map[x];map[a]=mode}
       fields.fen.value=F.fenOf(map)
      }
      draw()
     },'sq'+((i%8+(i>>3))%2?' dark':'')+(a===d.start?' selected':'')+(a===d.target?' goal':''))
     b.setAttribute('aria-label','Edit '+a)
     if(collect){
      if(a===d.start)b.innerHTML=icon({type:m.piece,color:'w'})
      else if(d.items.includes(a)||d.blocks.includes(a))el('span',b,d.items.includes(a)?reward:'🪨','item')
     }else if(map[a])b.innerHTML=icon({type:map[a].toLowerCase(),color:map[a]===map[a].toLowerCase()?'b':'w'})
     if(i%8===0)el('i',b,a[1]);if(i>=56)el('i',b,a[0],'file')
    }
   }
   for(const input of [start,...Object.values(fields)])input.oninput=draw
   draw()
   const r=row(form)
   button(r,'Save mission',safe(async()=>{const input={start:start.value.trim()};if(m.kind==='collect'){const squares=s=>s.split(/[ ,]+/).filter(Boolean);Object.assign(input,{items:squares(fields.items.value),blocks:squares(fields.blocks.value),limit:Number(fields.limit.value)})}else Object.assign(input,{target:fields.target.value.trim(),fen:fields.fen.value.trim()});await call('editMission',{id,variant:v,revision:hub.config.revision,mission:input});hub=await call('admin');editForm();say('Mission saved. Existing student achievements are retained.')}),'primary')
   button(r,'Restore original',safe(async()=>{if(!confirm('Restore this mission to its original design?'))return;await call('editMission',{id,variant:v,revision:hub.config.revision,reset:true});hub=await call('admin');editForm();say('Original restored.')}))
   button(r,'Preview stage',safe(async()=>{hub=await call('preview');preview=true;await openStage(id,v)}),'gold')
  }
  stagePick.onchange=variantPick.onchange=editForm;editForm()
  for(const w of hub.config.worlds){let r=el('div',p,null,'student-row'),d=el('div',r);el('strong',d,w.reward+' '+w.name);let bs=row(r);for(let i=1;i<=5;i++)button(bs,String(i),safe(async()=>{hub=await call('preview');preview=true;await openStage(w.id+'-'+i)}))}
 }
}
async function initApp(){
 try{
  hub=await call('list')
  if(hub.admin){$('admin').hidden=false;adminPage();return}
  student=Object.keys(hub.profiles||{})[0]||''
  if(!student){resetView();title('No active student profile');link(V,'Open my dashboard','/desk.html');return}
  hub=await call('list',{student});path()
 }catch(e){resetView();title('Learning unavailable');el('p',V,e.message);button(V,'Try again',safe(initApp));link(V,'My dashboard','/desk.html')}
}
$('home').onclick=()=>hub&&path()
$('awards').onclick=()=>hub?.admin&&!preview?adminPage():achievements()
$('account').onclick=()=>accountPage()
$('admin').onclick=safe(async()=>{preview=false;hub=await call('admin');adminPage()})
// Audio context is primed inside an actual click before a network request.
document.addEventListener('pointerdown',()=>{if(hub)enableAudio()},{passive:true})
initApp()
