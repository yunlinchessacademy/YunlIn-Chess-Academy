'use strict'
const $=s=>document.querySelector(s),e=v=>String(v).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const zh=localStorage.ycalang!=='en',t=(a,b)=>zh?b:a
document.documentElement.lang=zh?'zh-Hant':'en'
$('#language').textContent=t('繁體中文','EN')
$('#signin').textContent=t('Sign in','登入')
$('#language').onclick=()=>{localStorage.ycalang=zh?'en':'zh';location.reload()}
const names={contact:t('Contact us','聯絡我們'),school:t('For schools','學校合作'),trial:t('Ask about a class','課程洽詢'),waiting:t('Waiting list','候補名單')}
function field(key,a,b,n=200,optional=false,type='text'){
 return '<label>'+t(a,b)+(optional?'':' *')+'<input name="'+key+'" type="'+type+'" maxlength="'+n+'" '+(optional?'':'required')+'></label>'
}
let config,widget
function render(){
 const c=config,keys=Object.keys(names).filter(k=>k==='waiting'?c.mode==='Waiting':c[k])
 const kind=keys.includes(location.hash.slice(1))?location.hash.slice(1):keys[0]
 $('#status').textContent=''
 $('nav').innerHTML=keys.map(k=>'<a class="'+(kind===k?'selected':'')+'" href="#'+k+'">'+names[k]+'</a>').join('')+'<a href="/#/home">'+t('Home','首頁')+'</a>'
 const root=$('#content'),school=kind==='school'
 if(!kind){root.textContent=t('Enquiries are paused.','目前暫停受理詢問。');return}
 if(widget!==undefined){window.turnstile.remove(widget);widget=undefined}
 root.innerHTML='<article><small>DOULIU / YUNLIN</small><h1>'+(school?t('Bring chess to your school','讓西洋棋走進校園'):names[kind])+'</h1>'+(school?t('Discover chess through English. Beginners can point, move and practise simple phrases with a partner.','用英語探索西洋棋。即使是初學者，也能和同伴一起指認棋子、走棋並練習簡單的英語。')+'<p>'+t('Sample discovery day · Morning → piece names and Pawn Race · Afternoon → team puzzles and a friendly tournament.','一日體驗範例 · 上午認識棋子、玩小兵賽跑，下午合作解題並舉行友誼賽。')+'</p>':t('Send a message directly to the Academy. No account needed.','無需註冊，即可傳送訊息給學院。'))+'</article>'
 if(school&&!c.programmes.length){$('#status').textContent=t('School programmes are paused.','目前暫停校園活動。');return}
 root.innerHTML+='<form>'+(school?'<h2>'+t('Choose a programme','選擇活動')+'</h2><div class=grid>'+c.programmes.map(p=>'<label class=choice><input type=radio required name=programme value="'+e(p.id)+'"> '+e(t(p.en,p.zh))+' · '+e(p.time)+'<span>'+e(t(p.body,p.cn))+'</span></label>').join('')+'</div><p>'+t('We will confirm dates and fees separately.','日期與費用需另行確認。')+'</p>':'')+
 '<h2>'+t('Your details','聯絡資料')+'</h2><div class=grid>'+field('name','Contact name','聯絡人',90)+field('email','Email','電子郵件',254,false,'email')+field('phone','Phone','電話',40,!school,'tel')+
 (school?field('school','School','學校')+field('city','Town / city','縣市及鄉鎮')+field('role','Role','職稱')+field('grade','Grades','年級')+field('count','Number of pupils','學生人數',5,false,'number')+field('dates','Preferred dates','期望日期')+field('level','English level','英語程度',200,true)+field('chess','Chess experience','棋藝程度',200,true)+field('equipment','Room and equipment','場地設備',200,true)+field('accessibility','Group accommodations','團體活動需求',200,true):field('topic','Subject','主旨',100))+'</div>'+
 '<label>'+t('Message','訊息')+(school?'':' *')+'<textarea name=message rows=4 maxlength=1800 '+(school?'':'required')+'></textarea></label><input name=website hidden autocomplete=off><p>'+t('Please leave out children’s names and personal information. * Required','請勿填寫兒童姓名或個人資料。* 必填')+'</p><label><input name=privacy type=checkbox required> '+t('I agree that the Academy may store these details and contact me about this enquiry.','我同意學院儲存上述資料並就本次詢問與我聯繫。')+'</label><p id=captcha></p><button type=submit>'+t('Send enquiry','送出詢問')+'</button></form>'
 const f=$('form')
 if(school){f.elements.count.min=1;f.elements.count.max=10000}
 if(c.key)widget=window.turnstile.render('#captcha',{sitekey:c.key,action:'contact'})
 f.onsubmit=async ev=>{
 ev.preventDefault();const b=f.querySelector('button');b.disabled=true
 const body={...Object.fromEntries(new FormData(f)),privacy:f.elements.privacy.checked,language:zh?'zh':'en',kind,captcha:c.key?window.turnstile.getResponse(widget):''}
 try{
 const r=await fetch('/api/contact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
 const a=await r.json();if(!f.isConnected)return
 if(!r.ok)throw Error(a.error)
 f.textContent=t('Thank you. Your enquiry was received. Reference ','已收到您的詢問，謝謝。編號 ')+a.ref;$('#status').textContent='';f.scrollIntoView()
 }catch(err){if(f.isConnected){$('#status').textContent=err.message;b.disabled=false;if(c.key)window.turnstile.reset(widget)}}
 }
}
async function init(){
 const r=await fetch('/api/contact');if(!r.ok)throw Error()
 config=await r.json()
 if(config.key)await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';s.onload=resolve;s.onerror=reject;document.head.append(s)})
 window.onhashchange=render;render()
}
init().catch(()=>$('#content').textContent=t('Could not load the forms. Please reload.','表單載入失敗，請重新整理。'))
