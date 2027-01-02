let pending20,watch20,visit20
function bundle20(){
 if(window.Yun20)return Promise.resolve(window.Yun20)
 if(!pending20)pending20=new Promise((ok,no)=>{
 const s=document.createElement('script')
 s.src=asset('board20.js');s.onload=()=>window.Yun20?ok(window.Yun20):no(Error())
 s.onerror=()=>no(Error());document.head.append(s)
 }).catch(err=>{pending20=null;throw err})
 return pending20
}
function mount20(root,h,light){
 if(watch20)watch20.disconnect()
 if(light||current()!=='home'||h.demo19==='Hide')return
 const box=document.createElement('section')
 box.id='challenge20';box.style.gridColumn='1 / -1'
 box.setAttribute('aria-label',t('西洋棋挑戰','Chess challenge'))
 box.style.minHeight='280px'
 root.querySelector('.grid6').append(box)
 async function show(){
 if(!box.isConnected)return
 try{
 const mod=await bundle20()
 if(box.isConnected)mod.play(box,h,lang,role)
 }catch{box.textContent=t('無法載入挑戰。','Challenge unavailable.');const b=document.createElement('button');b.textContent=t('重試','Retry');b.onclick=()=>{box.textContent='';show()};box.append(b)}
 }
 if(demo||typeof IntersectionObserver==='undefined')show()
 else{const observer=watch20=new IntersectionObserver(a=>{if(a.some(x=>x.isIntersecting)){observer.disconnect();show()}},{rootMargin:'300px'});observer.observe(box)}
}
function control20(){
 const pick20=(key,name,items=['Yes','No'])=>pick('theme',key,name,items)
 return '<h3>Homepage Experience</h3><details><summary>Welcome screen</summary>'+pick20('auto201','Automatic entrance',['Off','On'])+appearance19(true)+'</details><h3>Chess Challenges</h3>'+pick20('size201','Board size',['Medium','Small','Large'])+pick20('restrict201','Daily limits',['On','Off'])+pick20('members201','Unlimited active members')+pick20('ip201','Network safeguard · 300 starts per day',['On','Off'])+pick20('skip201','Allow skipping')+''+pick20('demo19','Homepage challenge',['Show','Hide'])+'<small>Hide and publish to remove the board and stop puzzle downloads on new visits. Light mode also suspends play.</small>'+pick20('rotation20','Rotation',['Visit','Daily','Sequential','Shuffle'])+field('theme','featured20','Featured puzzle ID · blank for rotation')+field('theme','daily201','Daily puzzles · 1–50, default 3','number').replace('type="number"','type="number" min="1" max="50" placeholder="3"')+field('theme','final201en','End message · EN')+field('theme','final201zh','End message · 中文')+
 '<details><summary>Play and feedback</summary>'+pick20('mode202','Puzzle mode',['Realistic','Immediate'])+pick20('fish202','Stockfish for unexpected moves',['On','Off'])+pick20('skill202','Defence strength',['Balanced','Gentle','Strong'])+pick20('animate202','Piece animation',['On','Off'])+pick20('solution202','Show solution after repeated failures',['On','Off'])+pick20('help202','Failures before solution',['4','1','2','3','5','6','7','8'])+'<small>Realistic mode accepts legal moves. Immediate mode follows the saved line. In realistic mode the restart hint appears two failures before the solution. Custom puzzles require the recorded line.</small></details><details><summary>Levels and tools</summary>'+['Very easy','Easy','Beginner','Intermediate','Hard','Expert'].map((n,i)=>pick20('level20'+i,n)).join('')+pick20('hint20','Hints')+pick20('dots20','Legal moves')+pick20('voice20','English pronunciation')+pick20('sound20','Board sounds',['Wood','Soft','Silent'])+pick20('metrics20','Anonymous statistics · requires setup',['Off','On'])+'</details><details><summary>Messages and invitation</summary>'+[['win','Success'],['retry','Try again'],['join','Join button']].map(([k,n])=>field('theme',k+'20en',n+' · EN')+field('theme',k+'20zh',n+' · 中文')).join('')+'</details><p>'+button('Open puzzle library','edit20()')+' '+button('Statistics','report20()')+' '+button('Reset daily counters','reset201()')+'</p><div id="report20"></div><div id="library20"></div><p><a href="/desk.html#rules20">Rules &amp; Policies ↗</a></p>'
}
async function edit20(){
 const root=document.getElementById('library20')
 try{(await bundle20()).edit(root,doc.theme)}catch{root.textContent='Unable to open library.'}
}
async function report20(){
 const node=document.getElementById('report20')
 node.textContent='Loading…'
 try{
 if(demo)throw Error()
 const r=await fetch('/api/desk',{method:'POST',headers:{Authorization:'Bearer '+await access(),'Content-Type':'application/json'},body:JSON.stringify({op:'stats20'})})
 if(!r.ok)throw Error()
 const {rows:data,verified,daily}=await r.json()
 let levels=[0,0,0,0,0,0],a=0,s=0,time=0,c=0,n=0
 for(const v of data){a+=v.attempts;s+=v.solved;time+=v.seconds;c+=v.clicks;n+=v.signups;levels[v.level]+=v.attempts}
 const difficult=data.filter(x=>x.attempts>=5).sort((x,y)=>x.solved/x.attempts-y.solved/y.attempts).slice(0,5)
 node.innerHTML='<p>Today · '+daily.visitors+' metered players · '+daily.blocked+' blocked starts</p><p>All time · '+a+' attempted puzzles · '+s+' solves · '+(s?Math.round(time/s):0)+' s average · '+c+' registration clicks · '+n+' signup responses · '+verified+' verified applications on file.</p><p>Attempts from very easy to expert · '+levels.join(' / ')+' · Most played level '+(a?['Very easy','Easy','Beginner','Intermediate','Hard','Expert'][levels.indexOf(Math.max(...levels))]:'—')+' · Solve rates '+levels.map((m,i)=>m?Math.round(100*data.filter(v=>v.level===i).reduce((n,v)=>n+v.solved,0)/m)+'%':'—').join(' / ')+'</p><p>Lowest solve rates (5+ attempts) · '+difficult.map(v=>e(v.puzzle)+' ('+v.solved+'/'+v.attempts+')').join(', ')+'</p>'
 }catch{node.textContent='Available to signed-in admins after optional statistics setup.'}
}
async function reset201(){
 if(!confirm('Clear today’s allowances and network counters for everyone? This also resets the daily report.'))return
 const node=document.getElementById('report20')
 try{
 if(demo){localStorage.removeItem('preview201:guest');node.textContent='Preview counter reset.';return}
 const r=await fetch('/api/desk',{method:'POST',headers:{Authorization:'Bearer '+await access(),'Content-Type':'application/json'},body:JSON.stringify({op:'reset201',confirm:true})})
 if(!r.ok)throw Error()
 node.textContent='Daily counters reset. Reload to play.'
 }catch{node.textContent='Reset failed. Check administrator access and installation.'}
}
