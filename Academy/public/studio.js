'use strict'
let profile=typeof sessionStorage!=="undefined"?sessionStorage.getItem("focus18")||undefined:undefined,clockStamp=0,clockRefs=[],pageEpoch=0
let data,page='free',lesson=null,art=[],anchor='',inkColor='green',tool='move',pending=false,locked=false,url='',match='',stamp='',feedback='',watch='',last=0
const say=s=>el('notice').textContent=s, panel=el('panel'),sim=window.simRun
const colors={green:'#029552',blue:'#1267ed',red:'#de252c',gold:'#ffae09'}
function node(tag,parent,label,cls=''){
 let n=document.createElement(tag);n.className=cls;if(label!=null)n.textContent=label;parent.append(n);return n
}
function btn(p,s,f,cls){let b=node('button',p,s,cls);b.onclick=f;return b}
function group(p,title){let d=node('details',p);node('summary',d,title);return d}
function field(p,s,val='',type='text'){
 let label=node('label',p,s+' '),n=node('input',label);n.type=type;if(type==='checkbox')n.checked=val;else n.value=val;return n
}
function select(p,items,v,fn){
 let n=node('select',p);for(let [k,s] of Object.entries(items))node('option',n,s).value=k;n.value=v;n.onchange=()=>fn(n.value);return n
}
async function transport(q){
 if(profile)q.student=profile
 if(sim)return sim(q)
 let token=await access()
 if(!token&&location.protocol==="https:"){sessionStorage.setItem("next12",location.pathname+location.hash);location.replace("/#signin")}
 if(!token)throw Error('Sign in with Academy ↗ in this tab, then choose Chess Studio. 請在此分頁登入。')
 let r=await fetch('/api/studio',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(q),signal:AbortSignal.timeout(q.action==='engine'||q.action==='ask'?35000:14000)})
 if(r.status===403&&q.action!=='ask'){location.assign('/desk.html#access');throw Error('Check your membership')}
 if(!r.ok){
 const detail=await r.json().catch(()=>null)
 throw Error('HTTP '+r.status+' · '+(detail?.error||tr('Studio unavailable','教室無法連線')))
 }
 if(q.delivery==='segment8')return r.json()
 if(q.action==='engine'&&r.headers.get('content-type')?.includes('application/json')){
 const packet=await r.json()
 if(packet.format!=='gzip-base64'||typeof packet.payload!=='string')throw Error('SF71 · package')
 try{
 const bytes=Uint8Array.from(atob(packet.payload),ch=>ch.charCodeAt(0))
 return new Blob([bytes])
 }catch{throw Error('SF71 · transfer')}
 }
 return q.action==='engine'?r.blob():r.json()
}
function release(){stop();if(url)URL.revokeObjectURL(url);url=''}
async function firstDelivery(t){
 let blob=await transport({action:'engine',delivery:'sf71',id:lesson?.id})
 if(t!==generation)throw Error()
 const head=new Uint8Array(await blob.slice(0,2).arrayBuffer())
 if(head[0]===31&&head[1]===139){
 if(typeof DecompressionStream==='undefined')throw Error('SF72 · '+tr('Update Chrome','請更新 Chrome'))
 try{blob=await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).blob()}
 catch{throw Error('SF73 · '+tr('Incomplete download','下載不完整'))}
 }
 if(blob.size!==4831857||!(await blob.slice(0,150).text()).includes('Stockfish.js'))throw Error('SF74 · '+tr('Wrong engine file','引擎檔案不符'))
 return blob
}
async function engineFile(){
 if(url)return url
 const t=generation
 let blob
 try{blob=await firstDelivery(t)}catch(e){
 if(t!==generation||sim||/HTTP (401|403|409)/.test(e.message))throw e
 message(tr('Trying backup download…','正在嘗試備用下載…'))
 const halves=await Promise.all([0,1].map(part=>transport({action:'engine',delivery:'segment8',part,id:lesson?.id})))
 blob=new Blob(halves.map(x=>x.segment))
 if(blob.size!==4831857||!(await blob.slice(0,150).text()).includes('Stockfish.js'))throw Error('SF80 · check API version')
 }
 if(t!==generation)throw Error()
 return url=URL.createObjectURL(new Blob([blob],{type:'text/javascript'}))
}
const budget=()=>Math.min(data.config.limit,data.config.mode==='economy'?250:3000)
const engineOn=()=>data.perm.engine&&(!data.room?.joined||data.room.paused)&&(data.config.mode!=='class'||lesson?.goal==='mate')
const hintCounts=new Map()
const allowed=k=>(k==='play'||data.teaching.mode!=='assessment'&&(k!=='hint'||(hintCounts.get(game.fen())||0)<data.teaching.hints))&&engineOn()&&page!=='live'&&!locked&&(lesson?lesson.goal==='mate'&&k==='play':k==='play'||data.config[k==='hint'?'hints':'analysis'])
function replay(r){
 stop();game=new Chess();start=game.fen();stack=[];selected='';art=[];flipped=r.side==='b'
 for(let u of r.moves)stack.push(game.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]}))
 match=r.id;stamp=r.id+'-'+stack.length;el('mode').value='both';render()
}
function openPage(name,l=null){
 if(pending){say(tr('Please try again in a moment','請稍候再試'));return}
 pageEpoch++;review8=null;best8='';step8=0;if(el('promo').open)el('promo').close();release();page=name;lesson=l;locked=false;watch=match=stamp=feedback=anchor='';tool='move'
 el('mode').value=l?.goal==='mate'?l.fen.split(' ')[1]:name==='free'&&engineOn()?'w':'both'
 reset(new Chess(l?.fen||new Chess().fen()));art=l?[...l.art]:[]
 paint(true)
}
let retryAt17=0,errors17=0
async function update(action='sync',args={}){
 if(pending){if(action==='submit'){const atPage=pageEpoch;setTimeout(()=>{if(atPage===pageEpoch&&lesson?.id===args.id&&locked&&data)update(action,args)},150)}else if(action!=='sync')say('Please retry in a moment');return}
 pending=true
 try{
 let result=await transport({action,serial:data?.serial,...args})
 if(action==='submit'){
 feedback=result.pass?tr('✓ Correct!','✓ 答對了！'):tr('Try again','再試一次')
 result=await transport({action:'sync'})
 }
 if(data?.perm?.engine&&!result.perm.engine){release();el('mode').value='both'}
 const prev=data,first=!data,changed=first||JSON.stringify(data.a18)!==JSON.stringify(result.a18)||data.serial!==result.serial||data.admin!==result.admin
 if(!result.teaching)throw Error('Studio 8 needs the matching Academy/api/studio.js and Academy/studio/core.js')
 errors17=retryAt17=0;data=result;profile=result.student;last=Date.now();pending=false
 if(!data.admin&&data.room?.joined&&!data.room.paused&&page!=='live')return openPage('live')
 el('studio').hidden=el('bar').hidden=false
 if(first||page==='coach'&&!data.admin||lesson&&!data.lessons.some(x=>x.id===lesson.id)){
 let route=first&&typeof location!=='undefined'?location.hash.slice(1):''
 openPage(data.room?'live':data.config.mode==='class'&&!data.admin?'study':route==='coach'&&data.admin?'coach':['study','live'].includes(route)?route:'free');return
 }
 if(!engineOn()){release();el('mode').value='both';if(lesson?.goal==='mate')feedback=tr('Stockfish paused','引擎已暫停')}else if(lesson?.goal==='mate'){el('mode').value=lesson.fen.split(' ')[1];if(!locked)feedback=''}
 if(data.config.mode==='class'&&page==='free'&&!data.admin)return openPage('study')
 const roomChanged=JSON.stringify(prev.cup)!==JSON.stringify(data.cup)||JSON.stringify(prev.room)!==JSON.stringify(data.room)||prev.perm.online!==data.perm.online
 if(prev.room&&!data.room&&page==='live')stamp=''
 paint(changed||action!=='sync'||page==='live'&&roomChanged||page==='study'&&prev.perm.engine!==data.perm.engine)
 if(lesson?.goal==='mate'&&engineOn()&&ai()&&!busy&&!locked&&!broken)refresh()
 if(action!=='sync'&&action!=='submit')say(tr('✓ Saved','✓ 已儲存'))
 }catch(e){
 if(action==='sync')retryAt17=Date.now()+Math.min(60000,2000*2**Math.min(errors17++,5))+Math.random()*1000
 pending=false;say(e.message);if(action==='sync')profile=undefined
 if(action==='sync'||!last||Date.now()-last>20000){
 release();data=null;el('studio').hidden=el('bar').hidden=true
 }else if(action==='submit'){locked=false;feedback='Please restart and retry';render()}
 }
}
function paint(full){
 const {admin,config:c,perm,room:r}=data
 if(el('learn18'))el('learn18').hidden=!!data.a18&&data.a18.learn!=='on'
 if(data.a18){
 const a=data.a18
 if(page==='live'&&a.online!=='on'||page==='study'&&(a.Lesson!=='on'||a.Exercise!=='on')||page==='free'&&a.ai!=='on'&&a.engine!=='on'){
 const dest=a.engine==='on'||a.ai==='on'?'free':a.online==='on'?'live':a.Lesson==='on'&&a.Exercise==='on'?'study':null
 if(!dest){el('studio').hidden=el('bar').hidden=true;return}
 return openPage(dest)
 }
 }
 let bar=el('bar');bar.replaceChildren()
 for(let [key,title] of Object.entries({free:tr('Practice','自由練習'),live:tr('Member game','會員對戰'),study:tr('Lessons','課程'),coach:tr('Coach','教練')})){
 if(!admin&&r?.joined&&!r.paused&&key!=='live')continue
 if(data.a18&&(key==='live'&&data.a18.online!=='on'||key==='study'&&(data.a18.Lesson!=='on'||data.a18.Exercise!=='on')||key==='free'&&data.a18.engine!=='on'&&data.a18.ai!=='on'))continue
 if(key==='coach'&&!admin||key==='free'&&!admin&&c.mode==='class')continue
 btn(bar,title,()=>openPage(key),page===key?'on':'')
 }
 if(data.profiles&&Object.keys(data.profiles).length&&['free','study'].includes(page)){
 let picker=select(bar,data.profiles,profile,v=>{if(pending){picker.value=profile;return}profile=v;sessionStorage.setItem('focus18',v);release();lesson=null;locked=false;feedback='';el('mode').value='both';reset(new Chess());panel.replaceChildren();update('sync').then(()=>{if(data)paint(true)})})
 picker.setAttribute('aria-label','Student');picker.style.width='auto'
 }
 let paused=!perm.engine&&!perm.study&&!perm.online
 el('studio').hidden=paused&&!admin
 if(paused&&!admin)bar.replaceChildren()
 if(sim)window.simSeats(bar)
 if(!r&&page==='live'&&match&&!data.history.some(i=>i.id===match)){match=stamp='';reset(new Chess())}
 say([paused?tr('Studio paused','教室暫停'):'',zh?c.noteZh||c.note:c.note||c.noteZh,page==='free'&&!perm.engine&&(!data.a18||data.a18.engine==='on')?tr('Stockfish paused · practice board only','引擎暫停 · 自由練習'):'',r&&page!=='live'?tr('Return to Member game','返回會員對戰'):''].filter(Boolean).join(' · '))
 if(full){panel.replaceChildren()
 if(page==='coach')coachPanel()
 if(page==='free'){practice8(panel);if(typeof archive9==='function')archive9(panel)}
 if(page==='live')livePanel()
 if(page==='study')studyPanel()
 }
 el('solo').hidden=page!=='free'||!perm.engine||!engineOn()
 el('position').hidden=!!lesson||page==='live'||page==='study'
 el('tools').hidden=page==='live'||paused&&!admin
 el('reset').hidden=el('undo').hidden=page==='live'||!!lesson
 document.querySelector('.engine').hidden=page==='live'||!engineOn()||!!lesson&&lesson.goal!=='mate'
 tools();render()
}
function livePanel(){
 let r=data.room
 standings(panel)
 node('small',panel,tr('Club rating · ','校內積分 · ')+data.rating)
 if(!r){
 let ended=data.history.find(i=>i.id===match);if(ended)node('h2',panel,(ended.timeout?tr('Time · ','超時 · '):tr('Game over · ','對局結束 · '))+ended.result)
 if(data.perm.online){
 let timer=data.config.timed&&data.config.days==='1234567'&&data.config.from===data.config.until?select(panel,{0:tr('No clock','不限時'),5:'5 min',10:'10 min',15:'15 min'},'0',()=>{}):null
 btn(panel,tr('Create game · White','開局 · 白方'),()=>update('create',{minutes:Number(timer?.value||0)}),'gold')
 const code=field(panel,tr('Join as Black · invitation code','加入黑方 · 邀請碼'))
 btn(panel,tr('Join','加入'),()=>update('join',{code:code.value.trim().toUpperCase()}))
 }else node('p',panel,tr('Member games are paused.','會員對戰暫停。'))
 for(let item of data.history){
 if(item.id===match&&stamp!==item.id+'-'+item.moves.length)replay(item)
 btn(panel,item.id+' · '+item.result,()=>{replay(item);paint(true)})
 if(!sim&&profile&&typeof cloud9==='function'&&item.moves.length)btn(panel,tr('Archive game','儲存棋局'),async()=>{
  try{
   const sid=profile,x=await cloud9({action:'get',sid}),g=new Chess(),fen=g.fen()
   const moves=item.moves.map(u=>g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]}).san)
   await cloud9({action:'save',sid,rev:x.rev,register:x.register,kind:'games',file:{name:'Match '+item.id+' '+item.result,fen,moves,art:[]}})
   say(tr('Saved in Practice → My saved boards','已儲存至我的棋盤'))
  }catch(e){say(e.message)}
 })
 }
 return
 }
 if(r.clock){
 let row=node('div',panel,null,'clock');clockRefs=[node('b',row),node('b',row)];clockStamp=Date.now();tick()
 }
 if(r.competition)node('strong',panel,tr('Rated academy round','校內積分賽'))
 if(stamp!==r.id+'-'+r.moves.length)replay(r)
 node('h2',panel,r.joined?(r.side==='w'?tr('You play White','你執白'):tr('You play Black','你執黑')):tr('Invite code ','邀請碼 ')+r.id)
 node('p',panel,r.paused?tr('Paused by coach or schedule','暫停中'):!r.joined?tr('Give this code to another member within 5 minutes.','請在五分鐘內分享給另一位會員。'):game.turn()===r.side?tr('Your move','換你走'):tr('Waiting for opponent','等待對手'))
 if(r.joined&&!r.paused)btn(panel,r.offer==='theirs'?tr('Accept draw','同意和棋'):r.offer==='mine'?tr('Draw offered','已提和'):tr('Offer draw','提和'),()=>update('draw',{id:r.id})).disabled=r.offer==='mine'
 btn(panel,r.joined?tr('Leave game','離開對局'):tr('Cancel','取消'),()=>{if(!r.joined||confirm(tr('Leave this game? An active game counts as a resignation.','確定離開？進行中會算認輸。')))update('leave',{id:r.id})})
}
function liveMove(m){
 if(page!=='live')return false
 const r=data.room
 if(r?.joined&&!r.paused&&r.side===game.turn()&&r.id===match)update('move',{id:r.id,ply:stack.length,move:uci(m)})
 return true
}
function studyPanel(){
 if(!sim)btn(panel,tr('Interactive lessons','互動課程'),()=>location.href='/classroom.html#lessons','gold')
 if(!lesson)studyShelf8(panel)
 const b=data.broadcast
 if(b)btn(panel,tr('Load classroom board','載入示範棋盤'),()=>{openPage('study');reset(new Chess(b.fen));art=b.art.slice();render();feedback=b.note;render()},'gold')
 if(data.lessons.length){
 let tasks=data.lessons.filter(l=>l.goal!=='study')
 if(tasks.length&&(!data.a18||data.a18.progress==='on')){
 let count=tasks.filter(l=>l.score?.passed).length
 node('strong',panel,tr('Solved ','已完成 ')+count+' / '+tasks.length)
 let bar=node('progress',panel);bar.max=tasks.length;bar.value=count;bar.style.width='100%'
 }
 }
 if(!data.lessons.length)node('p',panel,tr('No lessons available.','暫無課程。'))
 if(lesson){
 btn(panel,tr('Restart','重新開始'),()=>openPage('study',lesson))
 if(lesson.goal==='drawing')btn(panel,tr('Check drawing','檢查標記'),()=>{if(!pending){locked=true;update('submit',{id:lesson.id,art})}},'gold')
 }
 for(let l of data.lessons){
 let b=btn(panel,(l.score?.passed?'✓ ':'')+(l.assigned?'★ ':'')+[l.chapter,l.title].filter(Boolean).join(' · '),()=>openPage('study',l),lesson?.id===l.id?'on':'')
 if(l.goal==='mate'&&(!data.perm.engine||(data.room?.joined&&!data.room.paused))){b.disabled=true;b.textContent+=' · Stockfish paused'}
 }
}
function finishTask(){
 if(!lesson||!['mate','move'].includes(lesson.goal))return false
 if(lesson.goal==='mate'&&!game.game_over()&&stack.length<2*lesson.max-1)return false
 locked=true;stop();render()
 if(lesson.goal==='mate'&&stack.length%2===0){feedback=tr('Restart and try again','請重新開始');render();return true}
 update('submit',{id:lesson.id,moves:stack.map(uci),move:uci(stack[0])});return true
}
function coachPanel(){
 if(!sim)btn(panel,'Teacher desk · Interactive lessons',()=>location.href='/classroom.html#teacher','gold')
 const c=data.config,serial=data.serial
 const save=(patch)=>update('config',{serial,config:{...c,...patch}})
 node('h2',panel,tr('Play controls','對局管理'))
 settings8()
 for(let [key,name] of Object.entries({online:tr('Member games','會員對戰'),engine:'Stockfish',study:tr('Lessons','課程'),enabled:tr('Studio','教室')})){
 let b=btn(panel,name+' · '+(c[key]?'ON':'OFF'),()=>save({[key]:!c[key]}),c[key]?'on':'')
 b.setAttribute('aria-pressed',c[key])
 }
 node('p',panel,tr('Mode · ','模式 · ')+c.mode+' · '+data.rooms.length+'/'+c.cap+tr(' live',' 局'))
 node('p',panel,tr('Storage used · ','已使用空間 · ')+data.used+'%','soft')
 if(data.used>=75)node('strong',panel,tr('Back up before adding more lessons.','新增課程前請先備份。'))
 for(let [k,name] of Object.entries({normal:tr('Normal','正常'),economy:tr('Low power','省電'),class:tr('Class only','課堂'),stop:tr('Pause all','全部暫停')}))btn(panel,name,()=>save({mode:k}),k==='stop'?'danger':k===c.mode?'gold':'')
 let cupBox=group(panel,tr('Academy cup · Round robin','校內循環賽'))
 standings(cupBox)
 if(!data.cup){
 let title=field(cupBox,tr('Event name','比賽名稱')),choices=[]
 node('p',cupBox,tr('Choose 2–10 accounts. Round one starts immediately. Games are untimed and affect club ratings.','選擇 2–10 個帳戶。立即開始第一輪，不限時，計入校內積分。'),'soft')
 for(let [uid,label] of Object.entries(data.roster))choices.push([uid,field(cupBox,label+' · '+(data.ratings[uid]??1000),false,'checkbox')])
 btn(cupBox,tr('Start round 1','開始第一輪'),()=>update('tournament',{serial,title:title.value,players:choices.filter(x=>x[1].checked).map(x=>x[0])}),'gold')
 }else{
 if(data.cup.ready&&data.cup.round<data.cup.total)btn(cupBox,tr('Next round','下一輪'),()=>update('round',{serial}),'gold')
 if(data.cup.ready)btn(cupBox,tr('Close event','結束比賽'),()=>{if(confirm('Save a screenshot of the standings before closing. Clear standings and keep ratings?'))update('closeEvent',{serial})})
 btn(cupBox,tr('Refresh','更新'),()=>update('sync').then(()=>{if(data)paint(true)}))
 }
 let d=group(panel,tr('Hours & performance','時間與效能')),inputs={}
 for(let [k,name,type] of [['cap','Max boards (1–10)','number'],['limit','Engine ms (150–3000)','number'],['days','Taipei · Mon 1 → Sun 7'],['from','Open','time'],['until','Close · equal = all day','time'],['note','Notice EN'],['noteZh','公告 中文'],['timed','Allow timed games · 計時','checkbox'],['hints','Hints','checkbox'],['analysis','Analysis','checkbox']])inputs[k]=field(d,name,c[k],type)
 btn(d,tr('Save settings','儲存設定'),()=>save(Object.fromEntries(Object.entries(inputs).map(([k,n])=>[k,n.type==='number'?Number(n.value):n.type==='checkbox'?n.checked:n.value]))),'gold')
 d=group(panel,tr('Family permissions','家庭權限'))
 for(let [uid,label] of Object.entries(data.roster)){
 let item=group(d,label||'Family'),rule=data.rules[uid]||{},o=field(item,'Member games',rule.online!==false,'checkbox'),e=field(item,'Stockfish',rule.engine!==false,'checkbox')
 let allowAI=field(item,'AI',rule.ai!==false,'checkbox')
 btn(item,tr('Save','儲存'),()=>update('rule',{uid,serial,ai:allowAI.checked,online:o.checked,engine:e.checked}))
 }
 d=group(panel,tr('Live boards','即時棋盤'))
 btn(d,tr('Refresh list','重新整理'),()=>update().then(()=>{if(data)paint(true)}))
 for(let r of data.rooms){
 node('p',d,(r.names||r.id)+' · '+r.moves.length)
 btn(d,tr('View','檢視'),()=>replay(r))
 btn(d,r.manual?'Resume':'Pause',()=>update('pause',{id:r.id,serial}))
 btn(d,'End',()=>{if(confirm('End game?'))update('end',{id:r.id,serial})})
 }
 d=group(panel,tr('New exercise · use current board','建立練習 · 目前棋盤'))
 let chapter=field(d,tr('Chapter','章節')),title=field(d,tr('Title','標題')),note=area8(d,tr('Instructions','說明'),'')
 node('p',d,tr('Use Set a practice position below Moves, then add markings. For drawing tasks, students must match the colours and shapes.','在棋譜下方設定局面，再加入標記。'),'soft')
 let goal=select(d,{study:'Study · 示範',mate:'Mate vs Stockfish · 將死',move:'Find a move · 找走法',drawing:'Copy hidden markings · 標記'},'study',()=>{})
 let max=field(d,'Mate in ≤ moves',2,'number'),answer=field(d,'Best move e.g. e2e4')
 let skill=select(d,topics8,'other',()=>{}),target=select(d,targets8(),'',()=>{})
 builder8(d,title,note,goal,max,answer,skill,target)
 let editId=''
 const saveTask=(overwrite)=>update('publish',{serial,editId:overwrite?editId:'',skill:skill.value,forStudent:target.value,chapter:chapter.value,title:title.value,note:note.value,goal:goal.value,max:+max.value,answer:answer.value.trim(),fen:game.fen(),art})
 btn(d,tr('Publish new exercise','發布新練習'),()=>saveTask(false),'gold')
 const change=btn(d,tr('Save changes','儲存變更'),()=>saveTask(true))
 change.hidden=true
 const author=d
 btn(d,tr('Share board','分享棋盤'),()=>update('broadcast',{serial,fen:game.fen(),art,note:note.value}))
 btn(d,tr('Stop sharing','停止分享'),()=>update('broadcast',{serial}))
 d=group(panel,tr('Attempts & results','成績'))
 for(let l of data.lessons){
 let sub=group(d,l.title)
 btn(sub,tr('Edit or duplicate','編輯或複製'),()=>{
 editId=l.id;title.value=l.title;note.value=l.note;chapter.value=l.chapter;answer.value=l.answer||'';skill.value=l.skill||'other'
 target.value=l.forStudent||'';goal.value=l.goal;max.value=l.max
 el('mode').value='both';reset(new Chess(l.fen));art=l.art.slice();render()
 change.hidden=false;author.open=true;author.scrollIntoView({block:'nearest'});title.focus()
 })
 for(let [uid,stats] of Object.entries(data.scores[l.id]||{}))node('p',sub,(studentName(uid))+' · '+stats.tries+(stats.passed?' ✓':' —'))
 btn(sub,'Delete',()=>{if(confirm('Delete this exercise and scores?'))update('remove',{serial,id:l.id})})
 }
 d=group(panel,tr('Recent actions','最近操作'))
 for(let x of data.log)node('p',d,new Date(x.at).toLocaleString()+' '+x.label,'soft')
 btn(panel,tr('Refresh records','更新紀錄'),()=>paint(true))
}
function tools(){
 const box=el('tools');box.replaceChildren()
 select(box,{move:tr('Move','走棋'),arrow:tr('Arrow','箭頭'),ring:tr('Circle','圓圈'),box:tr('Box','框'),square:tr('Highlight','標示'),line:tr('Line','線'),cross:tr('Cross','叉')},tool,v=>{tool=v;anchor=selected='';render()})
 for(let [c,color] of Object.entries(colors)){
 let b=btn(box,'',()=>{inkColor=c;tools()},'swatch'+(inkColor===c?' on':''))
 b.style.background=color;b.title=c;b.setAttribute('aria-label',c)
 }
 btn(box,'↶',()=>{art.pop();anchor='';render();if(typeof queue9==='function')queue9()})
 btn(box,tr('Clear','清除'),()=>{art=[];anchor='';render();if(typeof queue9==='function')queue9()})
 node('small',box,anchor?anchor+' → …':tr('Arrow · tap start then end','箭頭 · 點起點再點終點'))
}
function mark(a,b,t){
 if(art.length<50)art.push({a,b,t,c:inkColor})
 anchor='';tools();render();if(typeof queue9==='function')queue9()
}
function intercept(s){
 if(!data||locked||document.hidden)return true
 if(page==='live'){let r=data.room;if(pending){say(tr('Updating game. Tap again.','同步中，請再點一次。'));return true}return !r?.joined||r.paused||r.side!==game.turn()}
 if(tool!=='move'){
 if(!['arrow','line','box'].includes(tool))mark(s,s,tool)
 else if(anchor)mark(anchor,s,anchor===s?'ring':tool)
 else{anchor=s;tools()}
 return true
 }
 return lesson?.goal==='drawing'||lesson?.goal==='mate'&&!engineOn()||(!data.admin&&!Object.values(data.perm).some(Boolean))
}
let right=''
el('board').oncontextmenu=e=>e.preventDefault()
el('board').onpointerdown=e=>{if(e.button===2&&page!=='live')right=e.target.closest('.sq')?.dataset.s}
el('board').onpointerup=e=>{
 let b=e.target.closest('.sq')?.dataset.s
 if(e.button===2&&right&&b&&page!=='live'&&!locked)mark(right,b,right===b?'ring':'arrow')
 right=''
}
function decorate(){
 if(!data)return
 el('hint').disabled||=!allowed('hint');el('analyse').disabled||=!allowed('analysis')
 el('task').textContent=page==='study'&&!lesson&&feedback?feedback:lesson?[lesson.title,lesson.goal==='mate'?tr('Mate in ≤ ','將死步數 ≤ ')+lesson.max:'',lesson.note,feedback].filter(Boolean).join(' · '):''
 const point=s=>{let x=s.charCodeAt(0)-97,y=8-Number(s[1]);return [x,y].map(i=>50+100*(flipped?7-i:i))}
 el('ink').innerHTML=art.map(m=>{
 let [x,y]=point(m.a),[a,b]=point(m.b),dx=a-x,dy=b-y,d=Math.hypot(dx,dy),c=colors[m.c]
 let shape=m.t==='ring'?'<circle cx="'+x+'" cy="'+y+'" r="41"/>':m.t==='cross'?'<path d="M'+(x-30)+' '+(y-30)+'l60 60m-60 0l60 -60"/>':m.t==='square'||m.t==='box'?'<rect x="'+(Math.min(x,a)-44)+'" y="'+(Math.min(y,b)-44)+'" width="'+(Math.abs(dx)+88)+'" height="'+(Math.abs(dy)+88)+'" fill="'+(m.t==='square'?c:'none')+'"/>':'<g transform="translate('+x+' '+y+') rotate('+Math.atan2(dy,dx)*180/Math.PI+')"><path stroke-width="13" d="M0 0H'+(m.t==='line'?d:d-26)+'"/>'+(m.t==='arrow'?'<path fill="'+c+'" stroke="none" d="M'+d+' 0l-39 -23v46Z"/>':'')+'</g>'
 return '<g opacity="'+(m.t==='square'?0.4:0.87)+'" stroke="'+c+'" stroke-width="8" fill="none">'+shape+'</g>'
 }).join('')
}
function studentName(key){
 let [id,...tail]=key.split('/')
 return data.participants?.[id]?.[tail.join('/')]||data.roster[id]||'Inactive'
}
function standings(p){
 let e=data.cup;if(!e)return
 node('h2',p,e.title+' · '+e.round+'/'+e.total)
 for(let x of e.standing)node('p',p,(x.self?'★ ':'')+x.label+' · '+x.points,'resultline')
}
function tick(){
 let r=data?.room
 if(page!=='live'||!r?.clock||!clockRefs.length)return
 for(let i=0;i<2;i++){
 let active=r.joined&&!r.paused&&r.moves.length%2===i
 let sec=Math.ceil(Math.max(0,r.clock[i?'b':'w']-(active?Date.now()-clockStamp:0))/1000)
 clockRefs[i].textContent=(i?'♚ ':'♔ ')+Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')
 clockRefs[i].className=active?'turn':''
 }
}
setInterval(tick,300)
translate();update()
setInterval(()=>{if(!document.hidden&&Date.now()>=retryAt17&&Date.now()-last>(data?.room?.clock?1400:data?.room||page==='live'?(data?.config.mode==='economy'?8500:2400):data?.config.mode==='economy'?30000:15000))update()},1000)
document.addEventListener('visibilitychange',()=>{if(document.hidden)release();else update().then(()=>{if(data&&ai()&&!locked)refresh()})})
function editPosition(){
 let d=node('dialog',document.body);d.style.width='min(94vw,490px)'
 node('h2',d,tr('Place pieces','擺放棋子'))
 let menu=node('div',d,null,'flex'),brush='K',cells={}
 const symbols='♔♕♖♗♘♙♚♛♜♝♞♟×'
 let choices={}
 for(let [i,p] of [...'KQRBNPkqrbnp-'].entries()){
 let b=choices[p]=btn(menu,symbols[i],()=>{brush=p;for(let k in choices)choices[k].className=k===p?'gold':''})
 b.style.fontSize='22px'
 }
 choices.K.onclick()
 let grid=node('div',d);grid.style.cssText='display:grid;grid-template-columns:repeat(8,1fr)'
 for(let i=0;i<64;i++){
 let sq='abcdefgh'[i%8]+(8-(i>>3)),p=game.get(sq)
 let b=btn(grid,'',()=>put(brush))
 b.style.cssText='font-size:min(6vw,30px);padding:0;border:0;aspect-ratio:1;border-radius:0;background:'+((i+(i>>3))%2?'#8eae9d':'#faf2d9')
 function put(k){cells[sq]=k;b.textContent=k==='-'?'':symbols['KQRBNPkqrbnp'.indexOf(k)]}
 put(!p?'-':p.color==='w'?p.type.toUpperCase():p.type)
 }
 let side=select(d,{w:'White to move · 白先',b:'Black to move · 黑先'},game.turn(),()=>{})
 let row=node('div',d,null,'flex')
 btn(row,tr('Clear','清空'),()=>{choices['-'].onclick();for(let b of grid.children)b.onclick()})
 btn(row,tr('Cancel','取消'),()=>d.close())
 let err=node('p',d)
 btn(row,tr('Use position','使用局面'),()=>{
 let f=Object.values(cells).join('').match(/.{8}/g).join('/').replace(/-+/g,x=>x.length)+' '+side.value+' - - 0 1'
 if(!validFen(f)){err.textContent=tr('Check both kings and whose turn it is.','請檢查雙王與先手。');return}
 el('fen').value=f;el('load').onclick();d.close()
 },'gold')
 d.onclose=()=>d.remove();d.showModal()
}
btn(el('position'),'Place pieces · 擺放棋子',editPosition)
