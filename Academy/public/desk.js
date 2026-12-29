'use strict'
const $=id=>document.getElementById(id),page=$('page'),tabs=$('tabs')
let zh=localStorage.ycalang!=='en',state,tab='Applications',busy=false
const t=(en,cn)=>zh?cn:en
const e=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const btn=(title,action,cls='')=>'<button type="button" data-act="'+e(action)+'" class="'+cls+'">'+e(title)+'</button>'
const link=(label,url)=>'<a class="btn" href="'+e(url)+'">'+e(label)+'</a>'
const field=(label,key,v='',req=true,type='text',max=90)=>'<label>'+e(label)+'<input id="'+key+'" type="'+type+'" maxlength="'+max+'" '+(req?'required':'')+' value="'+e(v)+'"></label>'
const sel=(label,key,choices,value)=>'<label>'+e(label)+'<select id="'+key+'">'+choices.map(([v,n])=>'<option value="'+e(v)+'" '+(v===value?'selected':'')+'>'+e(n)+'</option>').join('')+'</select></label>'
const tick=(label,key,v,req=false)=>'<label><input type=checkbox id="'+key+'" '+(v?'checked':'')+(req?' required':'')+'> '+e(label)+'</label>'
const note=txt=>{$('note').textContent=txt;window.scrollTo(0,0)}
const val=k=>$(k).value.trim(),on=k=>$(k).checked
const time=v=>new Date(v).toLocaleString('en-GB',{timeZone:'Asia/Taipei'})
$('lang').textContent=zh?'English':'繁體中文';$('out').textContent=t('Sign out','登出')
$('lang').onclick=()=>{localStorage.ycalang=zh?'en':'zh';location.reload()}
$('out').onclick=signout
async function api(op,fields={}){
 const token=await access()
 if(!token){sessionStorage.setItem('next12','/desk.html');location.replace('/#signin');throw Error('Sign in · 請登入')}
 const r=await fetch('/api/desk',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({op,...fields})})
 const data=await r.json()
 if(!r.ok)throw Error(data.error)
 return data
}
async function run(fn){
 if(busy)return
 busy=true;page.inert=true
 try{await fn()}catch(err){note(err.message)}finally{busy=false;page.inert=false}
}
async function load(message=''){
 state=await api('home')
 if(state.admin)admin();else member()
 note(message)
}
function child(c={},i=0){
 return '<article class="kid"><h3>'+t('Student','學生')+' '+(i+1)+'</h3><div class="grid">'+field(t('Student name','學生姓名'),'name'+i,c.name)+field(t('Grade or age group','年級或年齡層'),'grade'+i,c.grade,true,'text',30)+field(t('Chess experience','西洋棋程度'),'level'+i,c.level,true,'text',50)+field(t('English name · optional','英文名（選填）'),'english'+i,c.english,false, 'text',80)+field(t('School · optional','學校（選填）'),'school'+i,c.school,false,'text',80)+field(t('Learning goals · optional','學習目標（選填）'),'goals'+i,c.goals,false,'text',240)+'</div>'+tick(t('Already attends the Academy','已在學院上課'),'existing'+i,c.existing)+'</article>'
}
const labels={pending:['Waiting for coach approval','等待教練審核'],more:['More information needed','請補充資料'],approved:['Approved','已核准'],suspended:['Access suspended','暫停使用'],archived:['Archived','已封存'],rejected:['Application declined','申請未通過']}
function member(){
 const a=state.app,p=a?.profile||{}
 tabs.innerHTML=link(t('Academy home','學院首頁'),'/')+btn(t('Refresh status','重新整理'),'reload')
 let html='<section class="hero"><small>'+t('EMAIL VERIFIED','電子郵件已驗證')+' · '+e(state.email)+'</small><h1>'+(a?t(...labels[a.state]):t('Complete your family application','填寫家庭申請表'))+'</h1>'+e(a?.note||'')+'</section>'
 if(!a||a.state==='more'){
 html+='<form id="apply"><section><h2>1 · '+t('Parent or guardian','家長或監護人')+'</h2><div class="grid">'+field(t('Full name','姓名'),'guardian',p.guardian)+field(t('Mobile number','手機號碼'),'phone',p.phone,true,'tel',24)+field(t('Relationship to student','與學生的關係'),'relationship',p.relationship,true,'text',50)+sel('Language · 語言','language',[['en','English'],['zh','繁體中文']],p.language||(zh?'zh':'en'))+'</div></section><section><h2>2 · '+t('Students','學生資料')+'</h2><div id="kids">'+(p.children||[{}]).map(child).join('')+'</div><div class="row">'+btn(t('+ Add sibling','新增兄弟姊妹'),'add')+btn(t('Remove last','移除最後一位'),'remove')+'</div></section><section><h2>3 · '+t('Permissions','授權')+'</h2><p>'+t('Academy staff use these details for enrolment, learning and family contact. Only enter information you are authorised to share. Do not include health or financial details. Ask the coach to correct or remove information. Keep your login private and respect other students.','學院人員將資料用於報名、教學及聯繫。請勿填寫健康或財務資料。如需更正或刪除，請聯絡教練。請保護帳密並尊重其他學生。')+'</p>'+tick(t('I am authorised to register these students and agree to these rules and online study.','我是有權申請的監護人，同意上述規則及線上學習。'),'consent',false,true)+tick(t('Allow AI-assisted practice (optional)','同意 AI 輔助學習（選填）'),'ai',p.ai)+tick(t('Contact me about photo permission (optional)','可聯絡我詢問肖像授權（選填）'),'photo',p.photo)+'<p>'+t('Set LINE and email preferences separately after approval.','核准後可另行設定 LINE 及電子郵件通知。')+'</p><button class="gold">'+t('Submit for approval','送出審核')+'</button></section></form>'
 }else if(a.state==='approved'){
 html+='<section><h2>'+t('Family permissions','家庭授權')+'</h2>'+tick(t('Allow AI-assisted practice','同意 AI 輔助學習'),'ai',p.ai)+tick(t('Receive Academy announcements through my selected family channels','透過已選擇的管道接收學院通知'),'notices',p.notices)+btn(t('Save permissions','儲存授權'),'consent')+'</section>'
 if(!state.children.length)html+='<section>'+t('Ask the coach to link your student record or check a suspension.','請教練連結學生資料或確認是否暫停使用。')+'</section>'
 for(const c of state.children){
 let m=c.summary||{}
 html+='<section><span class="tag">'+(c.active?t('Active','有效'):c.mode==='Limited'?t('Limited access','有限權限'):m.due>0?t('Payment pending','待付款'):m.left<=0?t('Renewal needed','請續課'):t('Check expiry with coach','請教練確認期限'))+'</span><h2>'+e(c.name)+'</h2><div class="grid"><article>'+t('Classes remaining','剩餘堂數')+'<h2>'+e(m.left)+'</h2></article><article>'+t('Balance due','待付金額')+'<h2>NT$ '+e(m.due)+'</h2></article><article>LINE<h2>'+(c.linked?t('Linked','已連結'):t('Link in Family','請至家庭專區連結'))+'</h2></article></div></section>'
 }
 html+='<div class="row">'+link(t('Family, LINE & reports','家庭、LINE 與報告'),'/family.html')+link(t('My account & history','帳戶及紀錄'),'/#account12')
 if(state.children.some(c=>c.active))html+=link(t('Play chess','下棋'),'/chess.html')+link(t('Lessons & homework','課程與作業'),'/classroom.html#lessons')
 html+='</div>'
 if(location.hash==='#access')html+='<section>'+t('If your account is active, ask your coach about the release date or restrictions for this activity.','若帳戶有效，請詢問教練活動開放時間及權限。')+'</section>'
 }else html+='<section>'+t('You are signed in. Your coach can review your registration. Check back here for updates.','已登入。教練可審核您的申請，請回此頁查看結果。')+'</section>'
 page.innerHTML=html
 if($('apply'))$('apply').onsubmit=ev=>{
 ev.preventDefault()
 const children=Array.from(document.querySelectorAll('.kid'),(_,i)=>({name:val('name'+i),level:val('level'+i),grade:val('grade'+i),existing:on('existing'+i),english:val('english'+i),school:val('school'+i),goals:val('goals'+i)}))
 run(async()=>{await api('apply',{profile:{guardian:val('guardian'),phone:val('phone'),relationship:val('relationship'),language:val('language'),consent:on('consent'),photo:on('photo'),ai:on('ai'),children}});await load(t('Application received','已收到申請'))})
 }
}
const apps=()=>Object.entries(state.apps).sort((a,b)=>b[1].at.localeCompare(a[1].at))
function admin(){
 const pending=apps().filter(([,a])=>a.state==='pending').length
 tabs.innerHTML=link('← Manage academy','/coach.html')+['Applications','Messages','History','Settings'].map(k=>btn(k+(k==='Applications'?' · '+pending:''),'tab:'+k,k===tab?'on':'')).join('')+link('Family access','/coach.html#14')+link('Reminders','/family.html')
 if(tab==='Applications'){
 page.innerHTML='<h1>Admissions</h1><div class="grid">'+field('Find a family','filter','',false,'search')+sel('Status','status',[['','All'],...Object.keys(labels).map(k=>[k,labels[k][0]]),['payment','Balance due']])+'</div><details><summary>Awaiting email or application · '+state.waiting.length+'</summary>'+state.waiting.map(w=>'<p>'+e(w.email)+' · '+(w.confirmed?'Verified, no application':'Unverified')+' '+btn(w.confirmed?'Send password reset':'Resend verification','resend:'+state.waiting.indexOf(w))+'</p>').join('')+'</details><div id="rows"></div>'
 $('filter').oninput=$('status').onchange=rows;rows()
 }else if(tab==='Messages')composer()
 else if(tab==='History'){
 page.innerHTML='<h1>Delivery history</h1><p>Accepted means the provider accepted the request. Check the provider before acting on unknown or sending results.</p>'+btn('Process due queue now','drain','gold')+state.queue.map(j=>'<details><summary>'+e(time(j.when)+' · '+j.channel+' · '+j.state+' · '+j.subject)+'</summary><small>'+e(j.sid||state.apps[j.uid]?.email||'Admin')+' · '+e(j.id)+'</small><pre>'+e(j.text)+'</pre>'+(j.state==='failed'?btn('Requeue','retry:'+j.id):j.state==='queued'?btn('Cancel','cancel:'+j.id):'')+'</details>').join('')+'<h2>Application activity</h2>'+state.log.map(l=>'<p>'+e(time(l.at)+' · '+l.event+' · '+(state.apps[l.ref]?.email||l.ref)+' · '+l.actor)+'</p>').join('')
 }else page.innerHTML='<h1>Delivery settings</h1><section><p>Production · '+state.production+'<br>Scheduled sending · '+state.auto+'<br>Custom email sender configured · '+state.mailReady+'<br>Message delivery gate · '+state.send+'</p>'+tick('Queue private LINE alerts for new applications','alerts',state.settings.alerts)+tick('Queue decision emails to verified applicants','decisions',state.settings.decisions)+'<p>Automatic notices join the daily queue. Save templates named approved, more, rejected, archived or suspended in Messages to customise decision text.</p>'+btn('Save preferences','options','gold')+'</section><section>'+btn('Check LINE monthly usage','quota')+' '+link('Security & history','/coach.html#18')+' '+link('Teaching centre','/classroom.html#teacher')+'</section><section>'+btn('Clean up old records','purge')+'<p>Removes closed delivery records older than 30 days and private forms for rejected or archived applications after 90 days. Account and decision records remain.</p></section>'
}
function rows(){
 const q=val('filter').toLowerCase(),status=val('status')
 $('rows').innerHTML=apps().map(([id,b])=>{
 const p=b.profile||{},kids=state.children.filter(c=>c.uid===id)
 if(!JSON.stringify(b).toLowerCase().includes(q)||status&&(status==='payment'?!kids.some(c=>c.due>0):status!==b.state))return ''
 return '<details><summary>'+e(p.guardian||b.email)+' · '+e(b.state)+' · '+kids.length+' linked</summary><p>'+e([b.email,p.phone,p.relationship,p.language].filter(Boolean).join(' · '))+'</p><small>'+e(time(b.at))+' · AI consent '+(p.ai?'yes':'no')+' · Photo enquiry '+(p.photo?'yes':'no')+'</small>'+(p.children||[]).map(c=>'<article>'+e([c.name,c.english,c.school,c.grade,c.level,c.existing?'Existing':'New',c.goals].filter(Boolean).join(' · '))+'</article>').join('')+kids.map(c=>'<p>'+e(c.name+' · '+c.left+' left · NT$ '+c.due+' due · '+(c.active?'Active':'Limited'))+'</p>').join('')+'<div class="row">'+btn('Link or create student','link:'+id)+link('Payments','/coach.html#7')+btn('Send reset email','reset:'+id)+'</div><label>Message visible to applicant<textarea id="reply'+id+'" maxlength=300>'+e(b.note)+'</textarea></label><div class="row">'+[['approved','Approve'],['active','Approve & check active link'],['more','Request information'],['rejected','Reject'],['suspended','Suspend'],['archived','Archive']].filter(([k])=>!b.legacy||!['more','rejected'].includes(k)).map(([k,n])=>btn(n,'decide:'+id+':'+k,k==='approved'?'gold':'')).join('')+'</div></details>'
 }).join('')||'<section>No applications match this view.</section>'
}
function composer(){
 const samples={'Class cancelled':'Class is cancelled on [date]. Please confirm you received this notice.\n[日期] 停課一次，請回覆確認。','Homework':'Your next exercise is available in Lessons.\n請到課程專區查看最新練習。','Tournament':'Join us for a chess tournament on [date].\n歡迎參加 [日期] 的西洋棋比賽。','Renewal':'Please check your family dashboard for your renewal.\n請至家庭專區確認續課資訊。',...state.templates}
 page.innerHTML='<h1>Message centre</h1><section><div class="grid">'+sel('Channel','channel',[['line','LINE'],['email','Email']])+sel('Audience','group',[['all','All linked'],['due','Balance due'],['one','One class left'],['zero','No credits'],...Array.from(new Set(state.children.map(c=>c.group).filter(Boolean)),g=>['group:'+g,g])])+'</div>'+btn('Select visible','all')+' '+btn('Clear selection','none')+'<div id="targets" class="grid"></div><small>Only opted-in recipients appear. Siblings with one destination receive one copy. Selection resets on filter change.</small></section><section>'+sel('Start from a template','preset',[['','New message'],...Object.keys(samples).map(k=>[k,k])])+field('Subject / template name','subject','Academy update')+'<label>Message<textarea rows="6" id="text" maxlength="1800"></textarea></label>'+btn('Save template','template')+' '+btn('AI bilingual draft','translate')+'<p>Do not include private student details. The Academy name and dashboard link are added automatically.</p>'+field('Optional delivery date · Taiwan, next daily run on or after this time','when','',false,'datetime-local')+btn('Preview recipients & message','preview','gold')+'</section>'
 $('preset').onchange=()=>{$('subject').value=val('preset');$('text').value=samples[val('preset')]||''}
 $('group').onchange=$('channel').onchange=targets;targets()
}
function targets(){
 const f=val('group')
 $('targets').innerHTML=state.children.map((c,i)=>c[val('channel')]&&(f==='all'||f==='due'&&c.due>0||f==='one'&&c.left===1||f==='zero'&&c.left<=0||f==='group:'+c.group)?tick(c.name+' · '+c.group,'target'+i,false):'').join('')||'<p>No eligible families.</p>'
}
function preview(body){
 const dialog=document.querySelector('dialog')
 dialog.returnValue='cancel';dialog.querySelector('pre').textContent=body
 dialog.showModal()
 return new Promise(resolve=>dialog.onclose=()=>resolve(dialog.returnValue==='ok'))
}
document.addEventListener('click',ev=>{
 const action=ev.target.dataset.act;if(!action)return
 const [k,id,v]=action.split(':')
 run(async()=>{
 if(k==='reload')return load()
 if(k==='add'){let n=$('kids').childElementCount;if(n<6)$('kids').insertAdjacentHTML('beforeend',child({},n));return}
 if(k==='remove'){if($('kids').childElementCount>1)$('kids').lastElementChild.remove();return}
 if(k==='consent'){await api('consent',{revision:state.app.revision,ai:on('ai'),notices:on('notices')});return load(t('Saved','已儲存'))}
 if(!state.admin)return
 if(k==='tab'){tab=id;return load()}
 if(k==='link'){sessionStorage.setItem('connect12',id);return location.assign('/coach.html#connect12')}
 if(k==='decide'){
 if(!confirm('Change '+state.apps[id].email+' to '+v+'? This may change access or queue a notification.'))return
 await api('decide',{id,state:v==='active'?'approved':v,requireLink:v==='active',revision:state.apps[id].revision,note:val('reply'+id)})
 }else if(k==='resend'||k==='reset'){
 const u=k==='reset'?{email:state.apps[id].email,confirmed:true}:state.waiting[id]
 if(!confirm('Send one email to '+u.email+'?'))return
 await auth(u.confirmed?'recover':'resend',u.confirmed?{email:u.email}:{email:u.email,type:'signup'});return note('Request submitted. Check provider logs.')
 }else if(k==='all'||k==='none'){document.querySelectorAll('#targets input').forEach(x=>x.checked=k==='all');return}
 else if(k==='options')await api('options',{decisions:on('decisions'),alerts:on('alerts')})
 else if(k==='template')await api('template',{name:val('subject'),text:val('text')})
 else if(k==='quota'){let r=await api('quota');return note('LINE this month · '+r.used+' / '+r.limit)}
 else if(k==='translate'){
 if(!confirm('Send this announcement to OpenAI? Remove private information first. This uses API credit.'))return
 $('text').value=(await api('translate',{text:val('text')})).text;return
 }else if(k==='preview'){
 const q={channel:val('channel'),subject:val('subject'),text:val('text'),when:val('when')?val('when')+':00+08:00':'',ids:state.children.filter((_,i)=>$('target'+i)?.checked).map(c=>c.sid)}
 if(!q.text||!q.subject||/\[[^\]]+\]/.test(q.text))return note('Complete the subject and message. Replace all placeholders.')
 const r=await api('preview',q)
 if(!await preview([q.channel+' · '+r.list.length+' recipients',state.children.filter(c=>r.list.includes(c.sid)).map(c=>c.name).join(', '),q.subject,'Yunlin Chess Academy · 雲林西洋棋學院',q.text,location.origin+'/desk.html',q.when?'Queue for '+q.when:'Send this batch now. Check History for any remaining recipients.'].join('\n\n')))return
 const sent=await api('send',{...q,...r,confirm:true})
 tab='History'
 if(!q.when)await api('drain',{confirm:true,batch:sent.batch})
 }else if(['drain','retry','cancel','purge'].includes(k)){
 if(!confirm(k==='drain'?'Send all due messages now?':'Confirm '+k+'?'))return
 await api(k,{id,confirm:true})
 }else return
 await load('Updated. Review the current status below.')
 })
})
run(()=>load())
