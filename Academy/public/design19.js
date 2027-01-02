'use strict'
const early19=['','#/home','#'].includes(location.hash)
let started19=false, audio19, lite19=false
function low19(h){
 return h.load19==='Light'||(h.load19!=='Full'&&(lite19||navigator.connection?.saveData||/2g/.test(navigator.connection?.effectiveType||'')||performance.getEntriesByType('resource').some(x=>x.name.includes('/api/front19')&&x.duration>1700)))
}
async function guest19(){
 const r=await fetch('/api/front19',{credentials:'omit',signal:AbortSignal.timeout(9000)})
 if(!r.ok){
  if(r.status===404)return rpc('site')
  throw Error('Please reload in a moment.')
 }
 lite19=r.headers.get('X-Academy-Load')==='light'
 return r.json()
}
function tone19(h){
 if(h.sound19==='Silent')return
 try{
 const a=audio19=audio19||new (window.AudioContext||window.webkitAudioContext)()
 a.resume().catch(()=>{})
 const power=num(h.vol19,0,100,35)/100
 for(const [delay,f] of [[0,320],[.48,420],[1.05,1100]]){
 if(!power)return
 const at=a.currentTime+delay
 for(const ratio of [1,2.61,4.4]){
 const o=a.createOscillator(),g=a.createGain()
 o.frequency.setValueAtTime(f*ratio*(h.sound19==='Soft'?0.68:1),at)
 o.frequency.exponentialRampToValueAtTime(f*ratio*.67,at+.055)
 g.gain.setValueAtTime(power*.42/ratio,at);g.gain.exponentialRampToValueAtTime(.0001,at+.08)
 o.connect(g).connect(a.destination);o.start(at);o.stop(at+.09)
 }
 }
 }catch{}
}
function greeting19(h,force=false){
 if(document.getElementById('intro19'))return
 if(!force){
 if(typeof HTMLDialogElement==='undefined'||started19||!early19||current()!=='home'||dlg.open||editing||h.intro19==='Off'||low19(h)||matchMedia('(prefers-reduced-motion: reduce)').matches)return
 started19=true
 try{if(h.intro19!=='Every visit'&&sessionStorage.yc19)return;sessionStorage.yc19='1'}catch{}
 }
 const w=document.createElement('dialog')
 w.id='intro19'
 const seconds=Math.round(num(h.seconds191||5,2,10,5))
 const crest=seconds<4?'quick191.svg':h.pace191==='Original'?'crest19.svg':h.pace191==='Gentle'?'slow191.svg':seconds<7?'slow191.svg':'calm191.svg'
 w.style.animationDuration=seconds+'s'
 w.style.animationDelay='0s'
 if(w.style.setProperty)w.style.setProperty('--intro-time',seconds+'s')
 w.style.backgroundColor=color(h.back19,'#10382f')
 const title=!force&&staff()?t('教練，歡迎回來！','Welcome back, Coach!'):role==='member'?t('歡迎回來！','Welcome back!'):t(h.hiZh19||'歡迎來到雲林西洋棋學院',h.hiEn19||'Welcome to Yunlin Chess Academy')
 w.innerHTML='<div><img width="180" height="194" alt=""><h2>'+e(title)+'</h2><p>'+e(t(h.subZh19||'每一位棋手，都從第一步開始。',h.subEn19||'Every chess player starts with one move.'))+'</p><button>'+t('進入網站','Enter Academy')+'</button></div>'
 w.querySelector('img').src=h.introLogo19==='Brand'?logo(h):asset(crest)
 document.body.append(w)
 let timer
 function done(){clearTimeout(timer);w.close();w.remove()}
 w.querySelector('button').onclick=done
 w.oncancel=ev=>{ev.preventDefault();done()}
 const scrollBefore=window.scrollY||0
 w.showModal()
 if(window.scrollY&&window.scrollY!==scrollBefore)window.scrollTo({top:scrollBefore,behavior:"instant"})
 timer=setTimeout(done,1000*seconds)
 if(force||navigator.userActivation?.isActive)tone19(h)
 else if(h.sound19!=='Silent'){
 const b=document.createElement('button');b.textContent=t('播放棋子音效','Play chess sound');b.className='sound19';b.onclick=()=>{tone19(h);b.disabled=true}
 w.firstChild.append(b)
 }
}
function appearance19(){
 const h=doc.theme
 return '<h3>Welcome & appearance</h3>'+pick('theme','skin19','Visual style',['Academy','Original'])+pick('theme','intro19','Welcome frequency',['Once per tab','Every visit','Off'])+field('theme','hiEn19','English welcome')+field('theme','hiZh19','Chinese welcome')+field('theme','subEn19','English subtitle')+field('theme','subZh19','Chinese subtitle')+pick('theme','seconds191','Welcome duration in seconds',['5','2','3','4','6','7','8','9','10'])+pick('theme','pace191','Crest speed',['Automatic','Gentle','Original'])+'<small>Two or three seconds uses the quick crest so the animation can finish.</small>'+pick('theme','introLogo19','Welcome logo',['Animated crest','Brand'])+field('theme','back19','Welcome background','color')+pick('theme','sound19','Move sound',['Wood','Soft','Silent'])+field('theme','vol19','Volume · 0–100, default 35','number')+button('Preview welcome','greeting19(doc.theme,true)','')+'<h3>Homepage layout</h3><small>Academy style · all hero sections with pictures. On phones the image follows the text.</small>'+pick('theme','position191','Image position',['Section setting','Right','Left'])+pick('theme','photo191','Image size',['Regular','Small','Large'])+pick('theme','copy191','Text width',['Balanced','Narrow','Wide'])+pick('theme','space191','Section spacing',['Standard','Compact','Airy'])+button('Restore recommended layout','restore191()')+'<h3>Homepage</h3>'+button('Add gallery photo section','gallery19()')+'<small>Upload a photo in Edit section. Add several adjacent photo sections for a gallery. Confirm publication permission first.</small>'+pick('theme','demo19','Chess puzzle',['Show','Hide'])+button('Add programme, school invitation and FAQ','expand19()')+'<p>These are ordinary editable sections. Use Sections to move, schedule or remove them.</p><h3>Performance centre</h3>'+pick('theme','load19','Public site load',['Automatic','Light','Full'])+pick('theme','quality19','Future photo uploads',['Balanced','Detail','Economy'])+pick('theme','service19','Public homepage',['Open','Maintenance'])+'<p>Light skips the intro, extra effects, view counts and puzzle. Automatic selects Light for slow connections or slow site requests. Maintenance replaces the public homepage with a notice. Member access is managed separately.</p><p>Draft size '+Math.ceil(audit(doc,true).bytes/1024)+' KB / 3857 KB</p>'+button('Measure public response','measure19()')+'<p id="health19" role="status"></p>'+(role==='admin'?button('Check Studio usage','stats19()')+'<p id="stats19" role="status"></p><a href="/coach.html">Website visits and Academy reports</a><br>':'')+'<a href="/access18.html">Member controls · AI, multiplayer, registration</a>'
}
async function measure19(){
 const n=document.getElementById('health19'),a=performance.now()
 try{const r=await fetch('/api/front19',{credentials:'omit'});if(!r.ok)throw Error();const x=await r.text();n.textContent=Math.round(performance.now()-a)+' ms · '+Math.ceil(new Blob([x]).size/1024)+' KB public document · '+(r.headers.get('x-vercel-cache')||'cache unknown')+' · '+(r.headers.get('server-timing')||'origin time unavailable')}catch{n.textContent='Public request unavailable.'}
}
async function stats19(){
 const n=document.getElementById('stats19')
 if(demo){n.textContent='Available after administrator sign-in.';return}
 try{
 const token=await access()
 if(!token)throw Error()
 const r=await fetch('/api/studio',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({action:'stats19'}),signal:AbortSignal.timeout(10000)})
 if(!r.ok)throw Error()
 const x=await r.json()
 n.textContent=x.month+' · '+x.requests+' / '+x.max+' AI requests · '+x.reserved+' cents reserved (estimate only) · database round trip '+x.ms+' ms · '+Math.ceil(x.bytes/1024)+' KB Studio data'
 }catch{n.textContent='Administrator access and working Studio required.'}
}
function gallery19(){
 const i=doc.pages.findIndex(p=>p.slug==='home')
 if(i<0)return
 change(()=>{
 pi=i
 const b=block('text','','','課堂相簿','In class','請輸入照片說明','Add a photo caption')
 b.id='gallery19'+Date.now();b.gallery19='Yes';b.audience='hidden'
 page().blocks.push(b);index=page().blocks.length-1;tab='Edit section'
 })
}
function expand19(){
 const home=doc.pages.find(x=>x.slug==='home')
 if(home.blocks.some(x=>x.id==='programme19'))return flash('Already added')
 change(()=>{
 const list=[
 ['programme19','text','從第一步到將死','From first moves to checkmate','先學棋子的走法，再練習保護棋子、找出威脅和將死。','Start with the pieces. Learn to protect them, spot threats and finish a game with checkmate.'],
 ['online19','text','課後練習','Practice between classes','登入我的學院，繼續教練開放的課程與練習。','Sign in to My Academy to continue the activities your coach has opened for you.'],
 ['schools19','text','到校英語西洋棋體驗日','Bring chess to your school','用英語認識棋子、一起解題並進行友誼賽。','Invite us for a discovery day. Children learn piece names in English, solve team challenges and play short games.'],
 ['question19','faq','初學者可以參加嗎？','Can my child start without knowing the rules?','可以，我們從棋子的走法開始。','Yes. We begin with how each piece moves.'],
 ['visit19','faq','如何預約體驗課？','How do we arrange a trial?','請聯絡教練確認日期與名額。','Use Contact to ask the coach about dates and available places.']]
 for(const [id,kind,z,a,v,b] of list)if(!home.blocks.some(x=>x.id===id))home.blocks.push({...block(kind,'','',z,a,v,b),id,...(id==='schools19'?{url:'https://yunlin-chess-academy.vercel.app/contact.html#school',ctaEn:'Enquire about a visit',ctaZh:'洽詢到校活動'}:{})})
 })
}
function sample19(site){
 const box=document.createElement('section')
 box.className='mini19'
 box.innerHTML='<div><small>'+t('小挑戰','ONE MOVE CHALLENGE')+'</small><h2>'+t('白馬能吃掉哪一個兵？','Which pawn can the knight capture?')+'</h2><p role="status">'+t('點選黑兵。馬走日字。','Tap a black pawn. A knight moves two squares, then one to the side.')+'</p></div><div class="board19"></div>'
 const board=box.lastChild
 for(let i=0;i<25;i++){
 const n=['b5','d5','a3','c2','b1'],pos='abcde'[i%5]+(5-Math.floor(i/5)),pawn=n.includes(pos)&&pos!=='c2'
 const square=document.createElement(pawn?'button':'span')
 if(pawn){
 square.textContent='♟';square.setAttribute('aria-label',t('黑兵 ','Pawn ')+pos)
 square.onclick=()=>{const yes=pos==='a3';box.querySelector('p').textContent=yes?t('答對了！從 c2 到 a3。','Correct! From c2, move two left and one up to a3.'):t('再試一次。先走兩格再轉彎。','Try again. Count two squares first, then turn.');square.className=yes?'right19':'wrong19'}
 }else if(pos==='c2'){square.textContent='♞';square.className='knight19';square.setAttribute('aria-label',t('白馬 c2','White knight c2'))}
 board.append(square)
 }
 site.querySelector('.grid6').append(box)
}
function present19(h){
 const root=main.querySelector('.website')
 if(!root)return
 const light=low19(h);root.classList.toggle('light19',!!light)
 if(current()==='home'&&h.service19==='Maintenance'&&!staff()){
 root.querySelector('.grid6').textContent=t('網站更新中，請稍後再來。','We are updating the homepage. Please visit again soon.')
 return
 }
 if(!light&&current()==='home'&&h.demo19!=='Hide')sample19(root)
 if(h.intro19!=='Off'&&!light&&typeof HTMLDialogElement!=='undefined'){
 const b=document.createElement('button');b.className='quiet';b.textContent=t('重播歡迎動畫','Replay welcome');b.onclick=()=>greeting19(h,true);root.querySelector('footer').append(b)
 }
 greeting19(h)
}

function restore191(){
 change(()=>Object.assign(doc.theme,{skin19:'Academy',position191:'Right',photo191:'Regular',copy191:'Balanced',space191:'Standard'}))
}
