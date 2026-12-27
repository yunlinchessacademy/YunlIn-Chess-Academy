'use strict'
const names8={coach:['Guided questions','引導思考'],review:['Review moves','棋局分析'],skills:['Skill check','技能檢視'],homework:['My homework','我的作業'],lesson:['Plan a lesson','課程設計'],exercise:['Build an exercise','設計練習']}
const topics8={safety:'King safety · 王的安全',protection:'Protection · 保護',capture:'Capture · 吃子',mate:'Mate · 將死',ending:'Endgame · 殘局',other:'Other · 其他'}
let review8=null,step8=0,best8='',ask8=false
const short8=k=>tr(...names8[k])
function area8(p,label,value,rows=3){
 let n=node('textarea',node('label',p,label));n.value=value;n.rows=rows;return n
}
function settings8(){
 const v=data.teaching
 let box=group(panel,tr('Teaching & AI · 6 tools','教學與 AI · 六項工具'))
 node('p',box,(data.aiReady?tr('API configured','已設定 API'):tr('Local tools only · API not configured','尚未設定 API，使用本機功能'))+' · '+(data.requests||0)+' / '+v.monthly)
 let form={}
 function check8(k,s){form[k]=field(box,s,!!v[k],'checkbox')}
 check8('master',tr('Allow external AI','允許外部 AI'))
 check8('student',tr('Allow member AI requests','允許會員使用 AI'))
 node('p',box,tr('Switches below control each tool. External AI also needs the master switch.','下列開關控制各工具。外部 AI 另需開啟總開關。'),'soft')
 for(let k in names8){
 let sub=group(box,short8(k)+(v[k]?' · ON':' · OFF'))
 form[k]=field(sub,tr('Enable','啟用'),!!v[k],'checkbox')
 form[k+'Prompt']=area8(sub,tr('Editable instructions sent to AI','AI 教學指示'),v[k+'Prompt']||'')
 }
 form.mode=select(box,{learn:'Learn · 學習',practice:'Practice · 練習',assessment:'Assessment · 評量'},v.mode,()=>{})
 for(let [k,title] of [['budget','Monthly allowance in cents (0 = request caps only)'],['reserve','Estimated cents to reserve per request'],['daily','Requests per learner / day'],['monthly','Requests school-wide / month'],['hints','Visual hints per position (0–6)'],['threshold','Revision threshold %']])form[k]=field(box,title,v[k],'number')
 check8('show',tr('Show suggested move in guided practice','引導時顯示建議走法'))
 form.routine=area8(box,'Questions · one per line',v.routine,4)
 form.routineZh=area8(box,'中文引導問題 · 每行一題',v.routineZh,4)
 node('p',box,tr('Allowance uses your estimate, not provider billing. Use anonymous instructions. AI sends the selected board, task, settings and relevant practice counts.','請勿輸入個資。AI 會收到棋局、任務、教學設定及相關練習次數。'),'soft')
 btn(box,tr('Save teaching settings','儲存教學設定'),()=>update('plan',{plan:Object.fromEntries(Object.entries(form).map(([k,n])=>[k,n.type==='checkbox'?n.checked:n.type==='number'?Number(n.value):n.value]))}),'gold')
}
function request8(p,k,box,topic,target){
 if(!data.aiReady||!data.teaching.master||!data.aiAllowed||data.teaching.mode==='assessment'||data.config.mode==='class'||!data.perm.study||data.room?.joined)return
 let b=btn(p,tr('Ask AI','請 AI 協助'),async()=>{
 if(ask8)return
 if(k==='review'&&!best8)return say(tr('Press Compare first.','先點比較。'))
 const epoch=pageEpoch,pos=game.fen()
 ask8=true;b.disabled=true;b.textContent=tr('Thinking…','思考中…')
 try{
 let result=await transport({action:'ask',tool:k,fen:pos,step:step8,target:target?.value,zh,best:k==='review'?best8:undefined,topic:topic?.value||''})
 if(pageEpoch===epoch&&game.fen()===pos)box.value=result.draft
 }catch(e){say(e.message)}finally{ask8=false;b.disabled=false;b.textContent=tr('Ask AI','請 AI 協助')}
 },'gold')
}
function skills8(){
 let groups={}
 for(let l of data.lessons.filter(x=>x.goal!=='study')){
 let k=l.skill||'other',g=groups[k]??={total:0,passed:0,tries:0,unseen:0,list:[]}
 g.list.push(l)
 if(!l.score){g.unseen++;continue}
 g.total++;g.passed+=Number(l.score.passed);g.tries+=l.score.tries
 }
 return Object.entries(groups).sort((a,b)=>(a[1].passed/(a[1].total||1))-(b[1].passed/(b[1].total||1)))
}
function draw8(p,k){
 p.replaceChildren();best8='';step8=0
 node('h2',p,short8(k))
 let v=data.teaching
 if(k==='skills'||k==='homework'){
 let list=skills8(),summary=[]
 for(let [skill,g] of list){
 const weak=g.total>0&&g.passed*100/g.total<v.threshold
 let n=group(p,topics8[skill]+' · '+(g.total?g.passed+'/'+g.total:tr('New','新'))+(weak?' ↻':''))
 n.open=weak
 node('p',n,tr('Solved / attempted. Tries ','已解出／已嘗試。嘗試次數 ')+g.tries+tr(' · New ',' · 未試 ')+g.unseen)
 for(let l of g.list)btn(n,(l.score?.passed?'✓ ':'')+l.title,()=>openPage('study',l))
 summary.push(...g.list.filter(l=>!l.score?.passed))
 }
 if(!list.length)node('p',p,tr('Publish a scored exercise first.','請先發布計分練習。'))
 if(k==='homework'){
 node('strong',p,tr('Practise these next','下一步練習'))
 for(let l of summary.sort((a,b)=>Number(b.assigned)-Number(a.assigned)||(b.score?.tries||0)-(a.score?.tries||0)).slice(0,5))btn(p,l.title,()=>openPage('study',l),'gold')
 if(list.length&&!summary.length)node('p',p,tr('All available tasks solved.','已完成所有練習。'))
 }
 request8(p,k,area8(p,tr('Feedback','回饋'),'',4))
 }else if(k==='coach'){
 let questions=(zh?v.routineZh:v.routine).split('\n').filter(x=>x.trim())
 let prompt=node('p',p,questions[0],'prompt8')
 btn(p,tr('Next question','下一題'),()=>{step8=(step8+1)%questions.length;prompt.textContent=questions[step8]})
 btn(p,tr('Show my king','標示己王'),()=>{
 for(let sq of game.SQUARES||Array.from({length:64},(_,i)=>'abcdefgh'[i%8]+(1+(i>>3)))){
 let x=game.get(sq);if(x?.type==='k'&&x.color===game.turn()){art=[];mark(sq,sq,'ring');break}
 }
 })
 node('p',p,tr('Use the coloured tools above the board. Then select Move to try your answer.','請用棋盤上方的彩色工具作答，再選擇走棋。'),'soft')
 request8(p,k,area8(p,tr('Guidance','引導'),'',3))
 }else if(k==='review'){
 if(!stack.length){node('p',p,tr('Play a few moves or import a PGN first.','請先走幾步或匯入 PGN。'));return}
 const replayStart=start,turns=stack.map(uci)
 let cursor=turns.length-1
 const label=node('p',p,'','prompt8'),buttons=node('div',p,null,'flex')
 function show(i){
 stop();best8='';cursor=Math.min(turns.length-1,Math.max(i,0));el('mode').value='both';selected='';art=[];stack=[];start=replayStart;game=new Chess(start)
 for(let u of turns.slice(0,cursor))stack.push(game.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]}))
 label.textContent=(cursor+1)+' / '+turns.length+tr(' · Played ',' · 實戰 ')+turns[cursor]
 let u=turns[cursor];art=[{t:'arrow',a:u.slice(0,2),b:u.slice(2,4),c:'blue'}];review8=game.fen();render()
 }
 btn(buttons,'←',()=>show(cursor-1));btn(buttons,'→',()=>show(cursor+1))
 btn(buttons,tr('Compare','比較'),()=>{show(cursor);search('analysis')},'gold')
 btn(buttons,tr('Try again','重試'),()=>{show(cursor);art=[];render()})
 btn(buttons,tr('Restore game','恢復棋局'),()=>{show(turns.length-1);review8=null;play(game.moves({verbose:true}).find(x=>uci(x)===turns.at(-1)));p.replaceChildren()})
 node('p',p,tr('Blue shows the game. Green shows the engine suggestion.','藍色是實戰走法，綠色是引擎建議。'),'soft')
 show(cursor);request8(p,k,area8(p,tr('Review notes','分析筆記'),'',4))
 }
}
function studyShelf8(p){
 const v=data.teaching
 if(!v||v.mode==='assessment'||!data.perm.study||data.room?.joined||data.config.mode==='class')return
 const box=group(p,tr('My progress & homework','進度與作業'))
 for(let k of ['skills','homework'])if(v[k])btn(box,short8(k),()=>draw8(body,k))
 let body=node('div',box)
 if(!v.skills&&!v.homework)box.hidden=true
}
function practice8(p){
 const v=data.teaching
 if(!v)return
 if(engineOn()&&data.config.analysis&&v.mode!=='assessment'){
 btn(p,tr('Test Stockfish','測試 Stockfish'),()=>{if(busy||game.game_over())return say(tr('Start a new game first','請先開始新對局'));if(ai())return search('play');search('test')},'gold')
 }
 if(!data.perm.engine)node('p',p,tr('Practice board · engine paused','練習棋盤 · 引擎暫停'))
 if(v.mode!=='assessment'&&data.perm.study&&!data.room?.joined&&data.config.mode!=='class'){
 let buttons=node('div',p,null,'flex'),body=node('div',p)
 for(let k of ['coach','review'])if(v[k])btn(buttons,short8(k),()=>draw8(body,k))
 if(!v.coach&&!v.review){buttons.hidden=body.hidden=true}
 }
 let d=group(p,tr('Open game · PGN','匯入棋譜'))
 let input=area8(d,'PGN','',3)
 btn(d,tr('Load moves','載入棋步'),()=>{
 try{
 let copy=new Chess()
 if(input.value.length>16000||!copy.load_pgn(input.value)||!copy.history().length||copy.history().length>400)throw Error()
 let seq=copy.history({verbose:true});while(copy.undo()){}
 if(!validFen(copy.fen()))throw Error()
 el('mode').value='both';reset(new Chess(copy.fen()));for(let m of seq)stack.push(game.move(m));refresh();paint(true)
 }catch{say(tr('Check the PGN','請檢查棋譜'))}
 })
}
function targets8(){
 let choices={'':'All students · 全部學生'}
 for(let [u,name] of Object.entries(data.roster)){
 let children=Object.entries(data.participants[u]||{})
 if(children.length)for(let [id,title] of children)choices[u+'/'+id]=title
 else choices[u]=name
 }
 return choices
}
function builder8(p,title,note,goal,max,answer,skill,target){
 let topic=field(p,tr('Topic, level and minutes (no names)','主題、程度與分鐘數（勿填姓名）'),'Beginner · 75 min')
 for(let k of ['lesson','exercise','homework'])if(data.teaching[k]){
 const section=group(p,short8(k))
 let draft=area8(section,tr('Editable draft','可編輯草稿'),'',5)
 btn(section,tr('Create local draft','產生本機草稿'),()=>{
 if(k==='lesson')draft.value=topic.value+'\n'+tr('Review 10% · demonstrate 20% · guided board questions 30% · play 30% · independent check 10%.','複習 10% · 示範 20% · 引導 30% · 實戰 30% · 獨立評量 10%。')+'\n'+(zh?data.teaching.routineZh:data.teaching.routine)
 if(k==='homework'){
 const records=data.lessons.filter(l=>l.goal!=='study'&&data.scores[l.id]?.[target.value]&&!data.scores[l.id][target.value].passed)
 if(records.length)skill.value=records[0].skill||'other'
 draft.value=(records.length?records[0].title+' · ':'')+tr('Mark the danger. Find a safe move. Replay the position without hints.','標示危險，找到安全走法，再獨立練習一次。')}
 if(k==='exercise'){
 const positions=['7k/8/5KQ1/8/8/8/8/8 w - - 0 1','8/8/8/8/8/5kq1/8/7K b - - 0 1','k7/8/1QK5/8/8/8/8/8 w - - 0 1','8/8/8/8/8/1qk5/8/K7 b - - 0 1']
 let g=new Chess(positions[(positions.indexOf(game.fen())+1)%positions.length])
 if(!g.moves().some(x=>x.endsWith('#')))return say('Check position')
 el('mode').value='both';reset(g);goal.value='mate';max.value=1;skill.value='mate';draft.value=tr('Checkmate in one move.','一步將死。')
 }
 })
 request8(section,k,draft,topic,target)
 btn(section,tr('Copy to exercise','複製到練習'),()=>{
 if(!title.value)title.value=topic.value.slice(0,65)
 note.value=draft.value.slice(0,600)
 if(k==='lesson')goal.value='study'
 })
 }
 node('p',p,tr('Review the position, goal and text before publishing. A move answer must be legal.','發布前確認局面、目標及說明。走法答案必須合法。'),'soft')
}
