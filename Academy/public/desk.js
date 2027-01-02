'use strict'
const $=id=>document.getElementById(id),page=$('page'),tabs=$('tabs')
let zh=localStorage.ycalang!=='en',state,tab=location.hash==='#rules20'?'Rules':'Applications',busy=false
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
 if(typeof sessionStorage!=='undefined'&&sessionStorage.removeItem)sessionStorage.removeItem('focus18')
 if(state.admin)admin();else member()
 note(message)
}
function child(c={},i=0){
 return '<article class="kid"><h3>'+t('Student','學生')+' '+(i+1)+'</h3><div class="grid">'+field(t('Student name','學生姓名'),'name'+i,c.name)+field(t('Grade or age group','年級或年齡層'),'grade'+i,c.grade,true,'text',30)+sel(t('Chess experience','西洋棋程度'),'level'+i,levels.map(([en,cn])=>[en,t(en,cn)]),c.level)+field(t('English name · optional','英文名（選填）'),'english'+i,c.english,false, 'text',80)+field(state.form.school?t('School','學校'):t('School · optional','學校（選填）'),'school'+i,c.school,!!state.form.school,'text',80)+field(t('Learning goals · optional','學習目標（選填）'),'goals'+i,c.goals,false,'text',240)+'</div>'+sel(t('Already attends the Academy?','已在學院上課？'),'existing'+i,[['no',t('No','否')],['yes',t('Yes','是')]],c.existing?'yes':'no')+'</article>'
}
const labels={pending:['Waiting for coach approval','等待教練審核'],more:['More information needed','請補充資料'],approved:['Approved','已核准'],suspended:['Access suspended','暫停使用'],archived:['Archived','已封存'],rejected:['Application declined','申請未通過']}
const registration=location.hash==='#register'
const levels=[['Never played','從未下過棋'],['Knows the moves','了解棋子走法'],['Beginner','初學者'],['Intermediate','中級'],['Advanced','進階'],['Tournament player','有比賽經驗']]
const area12=(title,id,value,max=1200,required=true)=>'<label>'+e(title)+'<textarea rows="3" id="'+id+'" maxlength="'+max+'" '+(required?'required':'')+'>'+e(value)+'</textarea></label>'
async function publicForm(){
 if(getSession())return load()
 $('out').hidden=true
 const r=await fetch('/api/register'),body=await r.json()
 if(!r.ok)throw Error(body.error)
 state={form:body.form,register:true,key:body.key}
 tabs.innerHTML=link(t('Already registered? Sign in','已有帳號？登入'),'/#signin')
 if(!body.form.open){page.innerHTML='<section>'+e(t(body.form.noticeEn,body.form.noticeZh))+' '+(body.form.mode==='Waiting'?link(t('Join waiting list','登記候補'),'/contact.html#waiting'):link(t('Contact','聯絡我們'),'/contact.html'))+'</section>';return}
 enrol({})
 if(body.key){
 const el=document.createElement('script');el.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
 el.onload=()=>window.turnstile.render('#verification',{sitekey:body.key,size:'flexible',action:'register',language:zh?'zh-TW':'en'})
 el.onerror=()=>note('Verification unavailable. 請重新載入。')
 document.head.append(el)
 }
}
function checks20(form){
 return form.rules.filter(r=>r.enabled!==false).map(r=>'<article class="rule"><label><input id="agree-'+r.id+'" type="checkbox"'+(r.required===false?'':' required')+'> '+e(t(r.en,r.zh))+(r.required===false?t(' · Optional',' · 選填'):' *')+'<span style="white-space:pre-line">'+e(t(r.english,r.chinese))+'</span></label></article>').join('')
}
function required20(form){return form.rules.filter(r=>r.enabled!==false&&r.required!==false)}
function enrol(p){
 const form=state.form
 const head=state.register?'<section class="hero"><small>YUNLIN　/　'+t('FAMILY REGISTRATION','家庭註冊')+'</small><h1>'+t('Join the Academy','加入學院')+'</h1>'+t('Complete one form for your family. Verify your email, then wait for coach approval.','每個家庭只需填寫一份表格。驗證信箱後請等待教練審核。')+'</section>': '<section class="hero"><small>'+e(state.email)+'</small><h1>'+t('Complete your family application','填寫家庭申請表')+'</h1>'+e(state.app?.note)+'</section>'
 const login=state.register?'<label>'+t('Parent email','家長電子郵件')+'<input id="email" type=email autocomplete=email required maxlength=254></label><div class="grid"><label>'+t('Password · 12+ characters','密碼（至少 12 個字元）')+'<input id="password" type=password minlength=12 maxlength=128 required autocomplete=new-password></label><label>'+t('Confirm password','確認密碼')+'<input id="repeat" type=password required autocomplete=new-password></label></div><input id=website tabindex="-1" autocomplete="off" hidden>':''
 page.innerHTML=head+'<form id="apply"><section><h2>1 · '+t('Parent or guardian','家長或監護人')+'</h2>'+login+'<div class="grid">'+field(t('Full name','姓名'),'guardian',p.guardian)+field(t('Mobile number','手機號碼')+(form.phone===false?t(' · optional','（選填）'):''),'phone',p.phone,form.phone!==false,'tel',24)+field(t('Relationship to student','與學生的關係'),'relationship',p.relationship,true,'text',50)+sel('Language · 語言','language',[['en','English'],['zh','繁體中文']],p.language||(zh?'zh':'en'))+'</div></section><section><h2>2 · '+t('Students','學生資料')+'</h2><div id="kids">'+(p.children||[{}]).map(child).join('')+'</div>'+(form.siblings?'<div class="row">'+btn(t('+ Add sibling','新增兄弟姊妹'),'add')+btn(t('Remove last','移除最後一位'),'remove')+'</div>':'')+form.questions.map((u,i)=>field(t(u.en,u.zh)+(u.required?'':t(' · optional','（選填）')),'extra'+i,p.answers?.[i],u.required,'text',240)).join('')+'</section><section><h2>3 · '+t('Agreements','同意事項')+'</h2><p>'+t('Read each item. Tick all required boxes marked *.','請閱讀每項條款並勾選所有標示 * 的必填項目。')+'</p><small>'+t('Version ','版本 ')+form.version+' · <span id="progress">0 / '+required20(form).length+'</span></small>'+checks20(form)+'<p>'+t('LINE requires separate linking in Family after approval.','LINE 需在核准後至家庭專區另行連結。')+'</p><div id="verification"></div><button type=submit class="gold">'+(state.register?t('Submit & verify email','送出並驗證電子郵件'):t('Submit for approval','送出審核'))+'</button></section></form>'
 $('apply').onchange=()=>{$('progress').textContent=required20(form).filter(r=>on('agree-'+r.id)).length+' / '+required20(form).length}
 $('apply').onsubmit=ev=>{
 ev.preventDefault()
 const children=Array.from(document.querySelectorAll('.kid'),(_,i)=>({name:val('name'+i),level:val('level'+i),grade:val('grade'+i),existing:val('existing'+i)==='yes',english:val('english'+i),school:val('school'+i),goals:val('goals'+i)}))
 const profile={guardian:val('guardian'),phone:val('phone'),relationship:val('relationship'),language:val('language'),children,answers:form.questions.map((_,i)=>val('extra'+i)),version:form.version,display:zh?'zh':'en',accepted:Object.fromEntries(form.rules.filter(r=>r.enabled!==false).map(r=>[r.id,on('agree-'+r.id)]))}
 run(async()=>{
 if(!state.register){await api('apply',{profile});return load(t('Application received','已收到申請'))}
 const email=val('email').toLowerCase(),password=$('password').value
 if(password!==$('repeat').value)throw Error(t('Passwords do not match','兩次密碼不一致'))
 const captcha=state.key?window.turnstile?.getResponse():''
 if(state.key&&!captcha)throw Error(t('Complete verification first','請先完成驗證'))
 try{const ref=JSON.parse(sessionStorage.puzzle20||'null');if(ref&&Date.now()-ref.at<1800000)profile.challenge20=ref.puzzle}catch{}
 const r=await fetch('/api/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,profile,website:val('website'),captcha})}).finally(()=>{if(state.key)window.turnstile.reset()})
 const body=await r.json();if(!r.ok)throw Error(body.error)
 const signup=await auth('signup',{email,password,data:{academy_ticket:body.ticket}})
 if(signup?.access_token){await auth('logout?scope=local',null,signup.access_token).catch(()=>{});throw Error(t('Ask the coach to check email confirmation settings.','請教練檢查驗證信箱設定。'))}
 try{const ref=JSON.parse(sessionStorage.puzzle20||'null');if(ref&&Date.now()-ref.at<1800000){sessionStorage.removeItem('puzzle20');fetch('/api/front19',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...ref,event:'signup'}),keepalive:true,credentials:'omit'}).catch(()=>{})}}catch{}
 page.innerHTML='<section class="hero"><h1>'+t('Check your email','請查看電子郵件')+'</h1>'+t('For a new account, open the verification link. The coach will review your application after verification. Already registered? Sign in to continue.','新帳戶請點選驗證連結。驗證後，教練將審核申請。已註冊者請登入。')+'</section>'+link(t('Sign in or resend verification','登入或重寄驗證信'),'/#signin')
 note('')
 })
 }
}
const subjects20=['Custom|自訂','Classroom behaviour|課堂行為','Chess etiquette|棋禮','Touch-move rule|摸子走子','Attendance and absence|出席與請假','Late arrivals|遲到','Payment and renewal|繳費及續費','Cancellation and refunds|取消及退款','Membership expiration|會員到期','Tournament regulations|比賽規程','Student safety|學生安全','Terms and conditions|使用條款','Cookie policy|Cookie 政策','Data collection and retention|資料蒐集與保存','Account security|帳戶安全','Membership access|會員權限','Acceptable use|使用規範','Intellectual property|智慧財產權','Video permission|錄影授權','Student progress tracking|學習進度追蹤']
function editor121(f=state.form){
 page.innerHTML='<h1>Rules &amp; Policies</h1><form id="rulesForm"><section><h2>Form version '+f.version+'</h2>'+tick('Accept new registrations','open',f.open)+tick('Require mobile number','requirePhone',f.phone!==false)+tick('Require school','requireSchool',f.school)+tick('Allow siblings on one form','siblings',f.siblings)+'<p>Keep the seven core entries. You can disable each, change its wording or make it optional. Earlier receipts keep their version. Review both languages before publishing.</p></section>'+f.rules.map((r,i)=>'<details><summary>'+(i+1)+' · '+e(r.en)+' / '+e(r.zh)+'</summary>'+tick('Enabled','enabled'+i,r.enabled!==false)+tick('Required','required'+i,r.required!==false)+'<button type="button" data-shift="-1" data-i="'+i+'">↑</button><button type="button" data-shift="1" data-i="'+i+'">↓</button>'+(r.id.startsWith('extra')?'<button type="button" data-shift="0" data-i="'+i+'">Remove</button>':'')+'<div class="grid"><div>'+field('English heading','en'+i,r.en,true,'text',80)+area12('English rule','english'+i,r.english)+'</div><div>'+field('繁體中文標題','zh'+i,r.zh,true,'text',80)+area12('繁體中文條款','chinese'+i,r.chinese)+'</div></div></details>').join('')+'<section>'+sel('New topic','subject20',subjects20.map((x,i)=>[String(i),x.replace('|',' / ')]),'0')+'<button type="button" id="newRule">+ Add policy</button></section><section><h2>Additional questions</h2><p>Add up to eight short questions. Leave both headings blank to remove a question. Their order here is the order on the form.</p>'+Array.from({length:8},(_,i)=>'<article><div class="grid">'+field('Question '+(i+1),'qe'+i,f.questions[i]?.en,false,'text',120)+field('繁體中文','qz'+i,f.questions[i]?.zh,false,'text',120)+'</div>'+tick('Required','qr'+i,f.questions[i]?.required)+'</article>').join('')+''+tick('Request a new review on family dashboards','review20',f.request20)+'<p>Restoring replaces these editor fields only. Publish to apply.</p><button type="button" id="preview20">Preview</button><button type="button" id="draft20">Save draft</button>'+(state.draft20?'<button type="button" id="resume20">Load draft</button>':'')+Object.keys(state.versions||{}).map(v=>'<button type="button" data-old="'+Number(v)+'">Restore v'+Number(v)+'</button>').join('')+'<div id="reviewBox"></div><button class="gold" type="submit">Publish registration form</button></section></form>'
 $('rulesForm').addEventListener('invalid',ev=>{const d=ev.target.closest('details');if(d)d.open=true},true)
 const read=()=>({request20:on('review20'),version:f.version,open:on('open'),phone:on('requirePhone'),school:on('requireSchool'),siblings:on('siblings'),questions:Array.from({length:8},(_,i)=>({en:val('qe'+i),zh:val('qz'+i),required:on('qr'+i)})).filter(u=>u.en||u.zh),rules:f.rules.map((r,i)=>({id:r.id,enabled:on('enabled'+i),required:on('required'+i),en:val('en'+i),zh:val('zh'+i),english:val('english'+i),chinese:val('chinese'+i)}))})
 const frm=$('rulesForm')
 frm.onclick=ev=>{
 const b=ev.target.dataset
 if(b.old){editor121({...structuredClone(state.versions[b.old]),version:state.form.version});return}
 if(b.shift!==undefined){
 const out=read(),i=+b.i,j=i+Number(b.shift)
 if(!Number(b.shift))out.rules.splice(i,1)
 else if(j>=0&&j<out.rules.length)[out.rules[i],out.rules[j]]=[out.rules[j],out.rules[i]]
 editor121(out)
 }}
 $('newRule').onclick=()=>{let out=read();if(out.rules.length>=36)return note('Maximum 36 items');const [en,zh]=subjects20[+$('subject20').value].split('|');out.rules.push({id:'extra'+Date.now(),en,zh,english:'',chinese:'',required:false});editor121(out);$('en'+(out.rules.length-1)).closest('details').open=true;$('en'+(out.rules.length-1)).focus()}
 $('preview20').onclick=()=>{$('reviewBox').innerHTML=read().rules.filter(r=>r.enabled).map(r=>'<article><b>'+e(r.en)+' / '+e(r.zh)+(r.required?' *':'')+'</b><p>'+e(r.english)+'</p><p>'+e(r.chinese)+'</p></article>').join('');$('reviewBox').scrollIntoView()}
 if(state.draft20)$('resume20').onclick=()=>editor121(structuredClone(state.draft20))
 $('draft20').onclick=()=>{if(frm.reportValidity())run(async()=>{await api('draft20',{form:read()});await load('Saved. Choose Load draft to continue.')})}
 frm.onsubmit=ev=>{
 ev.preventDefault()
 const form=read()
 if(confirm('Publish both languages now? Open forms will need a refresh.'))run(async()=>{await api('publish',{form});await load('Published version '+(form.version+1))})
 }
}
function proof(r,p){
 if(!r)return '<p>No agreement receipt on file.</p>'
 const f=r.form||(state.form?.version===r.version?state.form:state.versions?.[r.version])
 if(!f)return ''
 return '<details><summary>'+t('Accepted agreements','已同意條款')+' · v'+r.version+' · '+e(r.display)+' · '+e(time(r.at))+'</summary>'+f.rules.filter(u=>u.enabled!==false).map(u=>'<article><b>'+(r.accepted?.includes(u.id)?'✓ ':'– ')+e(r.display==='zh'?u.zh:u.en)+'</b><p>'+e(r.display==='zh'?u.chinese:u.english)+'</p></article>').join('')+f.questions.map((u,i)=>'<p>'+e(u.en)+' · '+e(p?.answers?.[i])+'</p>').join('')+'</details>'
}

function tile18(a,k,html,title){
 if(a?.[k]==='hidden')return ''
 if(a?.[k]==='locked')return '<span class="btn" aria-disabled="true">🔒 '+e(title)+'</span>'
 return html
}
function academy17(){
 const active=state.children.filter(c=>c.active&&c.studio!==false)
 if(!active.length)return ''
 const cards=[
 ['/learn','Learn chess','學棋','Continue your course','繼續上次的課程','M3 5h7l2 2 2-2h7v14h-7l-2 2-2-2H3z M12 7v14'],
 ['/classroom.html#lessons','My lessons','我的課程','Study with your coach','跟教練學習','M2 9l10-5 10 5-10 5z M6 11v6q6 5 12 0v-6 M22 9v8'],
 ['/classroom.html#homework','Homework','我的作業','See your assignments','查看指定作業','M8 5H4v16h16V5h-4 M8 3h8v4H8z M8 14l3 3 5-6'],
 ['/classroom.html#exercises','Exercises','練習題','Solve a position','解開棋題','M3 3h18v18H3z M3 12h18 M12 3v18 M3 3l9 9 M12 12l9 9'],
 ['/chess.html','Play chess','下棋','Practice or play a member','自由練習或會員對弈','M5 3h3v4h2V3h4v4h2V3h3v7l-3 2v5l3 2v2H5v-2l3-2v-5l-3-2z M8 17h8'],
 ['/classroom.html#progress','My progress','我的進度','Review classroom results','查看課堂成果','M3 21h18 M6 17v-5 M12 17V8 M18 17V3'],
 ['/learn#awards','Achievements','我的成就','Completed Learn lessons','已完成的學棋課程','M6 3h12v6a6 6 0 0 1-12 0z M6 5H2q0 7 5 7 M18 5h4q0 7-5 7 M12 15v6 M7 21h10']
 ]
 const keys=['learn','Lesson','Homework','Exercise','engine','progress','awards','online','events','ai']
 cards[4][1]='Stockfish';cards[4][2]='電腦對弈';cards[4][3]='Practice against the engine';cards[4][4]='與電腦練習'
 cards.push(['/chess.html#live','Member game','會員對戰','Play a friend','和朋友下棋',cards[4][5]],['/chess.html#live','Tournaments','比賽','Club standings','排名',cards[6][5]],['/chess.html','AI Coach','AI 教練','Board coaching tools','棋盤指導',cards[1][5]])
 return active.map(c=>{
 const a=c.a18
 const links=cards.map(([url,en,cn,sub,zhSub,path],i)=>tile18(a,keys[i],'<a href="'+url+'"' +(c.sid?' data-sid="'+e(c.sid)+'"':'')+'><svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+path+'"/></svg><b>'+t(en,cn)+'</b><span>'+t(sub,zhSub)+'</span></a>',t(en,cn))).join('')
 return (active.length>1?'<h2>'+e(c.name)+'</h2>':'')+(a?.learn==='on'&&a?.progress==='on'?'<div class="ready19"><button type="button" data-resume="'+e(c.sid)+'">'+t('Check progress & resume','查看進度並繼續')+' →</button></div>':'')+'<div class="tiles17">'+links+'</div>'+tile18(a,'schedule','<section class="dates17"><h2>'+t('Academy schedule','學院課表')+'</h2><div>'+e(state.schedule17||t('Ask your coach for the next class time.','請向教練確認下次上課時間。'))+'</div></section>',t('Schedule','課表'))
 }).join('')

}

document.addEventListener('click',ev=>{let id=ev.target.closest?.('[data-sid]')?.dataset.sid;if(id)sessionStorage.setItem('focus18',id)})
document.addEventListener('click',async ev=>{
 const b=ev.target.closest?.('[data-resume]')
 if(!b||b.disabled)return
 b.disabled=true
 try{
 const student=b.dataset.resume,token=await access()
 if(!token)throw Error()
 const r=await fetch('/api/studio',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({action:'learn16',op:'overview19',student}),signal:AbortSignal.timeout(10000)})
 const h=await r.json()
 if(!r.ok||!Number.isInteger(h.total)||!Number.isInteger(h.done))throw Error()
 b.parentElement.innerHTML='<label>'+t('Learn Chess','學棋')+' · '+h.done+' / '+h.total+' <progress max="'+Math.max(h.total,1)+'" value="'+h.done+'"></progress></label><a class="btn gold" data-sid="'+e(student)+'" href="/learn/'+e(h.next)+'">'+(h.next?t('Continue','繼續'):t('Review','複習'))+' →</a>'
 }catch{b.textContent=t('Progress unavailable · Retry','無法取得進度 · 重試');b.disabled=false}
})
function member(){
 const a=state.app,p=a?.profile||{}
 document.documentElement?.setAttribute?.('lang',zh?'zh-Hant':'en')
 tabs.innerHTML=link(t('Academy home','學院首頁'),'/')+btn(t('Refresh status','重新整理'),'reload')
 let html='<section class="hero"><small>'+t('EMAIL VERIFIED','電子郵件已驗證')+' · '+e(state.email)+'</small><h1>'+(a?t(...labels[a.state]):t('Complete your family application','填寫家庭申請表'))+'</h1>'+e(a?.note||'')+'</section>'
 if(!a&&state.form?.open===false){page.innerHTML='<section>'+e(t(state.form.noticeEn,state.form.noticeZh))+' '+(state.form.mode==='Waiting'?link(t('Join waiting list','登記候補'),'/contact.html#waiting'):link(t('Contact','聯絡我們'),'/contact.html'))+'</section>';return}
 if(!a||a.state==='more')return enrol(p)
 if(a.state==='approved'){
 document.title=t('My Academy','我的學院')+' · Yunlin Chess Academy'
 html='<section class="hero"><small>YUNLIN CHESS ACADEMY</small><h1>'+t('My Academy','我的學院')+'</h1>'+e(state.email)+'</section>'+academy17()+
 '<div class="row">'+link(t('My profile & history','個人資料與紀錄'),'/#account12')+'</div><h2 class="membership17">'+t('Family','家庭')+'</h2>'
 }else html+=proof(state.signed,p)
 if(a.state==='approved'){
 if(!state.children.length)html+='<section>'+t('Ask the coach to link your student record or check a suspension.','請教練連結學生資料或確認是否暫停使用。')+'</section>'
 for(const c of state.children){
 let m=c.summary||{}
 const gate=(key,label)=>tile18(c.a18,key,link(label,'/family.html'),label)
 if(!c.a18||['payments','reports','line'].some(k=>c.a18[k]!=='hidden'))html+='<section><h2>'+e(c.name)+'</h2><div class="row">'+gate('payments',t('Membership & payments','會籍及繳費'))+gate('reports',t('Learning reports','學習報告'))+gate('line','LINE')+'</div></section>'
 if(!c.active){
 const today13=new Date(Date.now()+28800000).toISOString().slice(0,10)
 const reason=c.mode==='Paused'?t('Membership paused','會籍已暫停'):c.start>today13?t('Starts on ','開始日期 ')+c.start:c.mode==='Limited'?t('Learning access paused','學習權限暫停'):m.due>0?t('Payment due','尚待付款'):t('Membership expired or inactive','會籍已到期或尚未啟用')
 html+='<section><h2>'+e(c.name)+' · '+e(reason)+'</h2><p>'+t('You are signed in. Your progress is saved. Contact the coach to renew or check your payment.','您已登入，學習進度已保留。請聯絡教練續課或確認付款。')+'</p>'+link(t('Contact coach','聯絡教練'),'/contact.html')+' '+link(t('My account','我的帳戶'),'/#account12')+'</section>'
 }

 if(c.summary)html+='<section><span class="tag">'+(c.active?t('Active','有效'):c.mode==='Paused'?t('Paused','已暫停'):c.mode==='Limited'?t('Limited access','有限權限'):m.due>0?t('Payment pending','待付款'):m.left<=0?t('Renewal needed','請續課'):t('Check expiry with coach','請教練確認期限'))+'</span><h2>'+e(c.name)+'</h2><div class="grid"><article>'+t('Classes remaining','剩餘堂數')+'<h2>'+e(m.left)+'</h2></article><article>'+t('Balance due','待付金額')+'<h2>NT$ '+e(m.due)+'</h2></article></div></section>'
 }
 html+='<section><h2>'+t('Family permissions','家庭授權')+'</h2>'+tick(t('Allow AI-assisted practice','同意 AI 輔助學習'),'ai',p.ai)+tick(t('Receive Academy announcements through my selected family channels','透過已選擇的管道接收學院通知'),'notices',p.notices)+btn(t('Save permissions','儲存授權'),'consent')+'</section>'
 html+=proof(state.signed,p)
 if(a.note)html+='<section>'+e(a.note)+'</section>'
 if(location.hash==='#access')html+='<section>'+t('If your account is active, ask your coach about the release date or restrictions for this activity.','若帳戶有效，請詢問教練活動開放時間及權限。')+'</section>'
 }else html+='<section>'+t('You are signed in. Your coach can review your registration. Check back here for updates.','已登入。教練可審核您的申請，請回此頁查看結果。')+'</section>'
 if(state.form?.renew20>(a.receipt?.version||0))html='<section><h2>'+t('Please review updated policies','請確認更新條款')+' · v'+state.form.version+'</h2>'+checks20(state.form)+btn(t('Record choices','儲存選擇'),'accept20')+'</section>'+html
 page.innerHTML=html
}
const apps=()=>Object.entries(state.apps).sort((a,b)=>b[1].at.localeCompare(a[1].at))
function admin(){
 const pending=apps().filter(([,a])=>a.state==='pending').length
 tabs.innerHTML=link('← Manage academy','/coach.html')+link('Academy Access','/access18.html')+['Applications','Rules','Messages','History','Settings'].map(k=>btn((k==='Rules'?'Rules & Policies':k)+(k==='Applications'?' · '+pending:''),'tab:'+k,k===tab?'on':'')).join('')+link('Family access','/coach.html#14')+link('Reminders','/family.html#options')+link('Registration & forms','/coach.html#22')
 if(tab==='Applications'){
 page.innerHTML='<h1>Users &amp; registrations</h1><section class="row">'+btn('Review · '+pending,'filter13:pending')+btn('Unverified · '+state.waiting.filter(w=>!w.confirmed).length,'filter13:unverified')+btn('Incomplete · '+state.waiting.filter(w=>w.confirmed).length,'filter13:incomplete')+btn('Failed messages · '+state.queue.filter(j=>j.state==='failed').length,'tab:History')+link('Manage memberships','/coach.html#1')+link('Authenticator','/#security6')+'</section><div class="grid">'+field('Find a family','filter','',false,'search')+sel('Status','status',[['','All'],...Object.keys(labels).map(k=>[k,labels[k][0]]),['new','New · last 7 days'],['unverified','Awaiting email'],['incomplete','Verified · incomplete'],['unlinked','Unlinked'],['active','Active'],['payment','Balance due'],['soon','Expiring · 1–2 classes'],['expired','No credits']])+'</div><div id="waiting"></div><div id="rows"></div>'
 $('filter').oninput=$('status').onchange=rows;rows()
 }else if(tab==='Rules')editor121()
 else if(tab==='Messages')composer()
 else if(tab==='History'){
 page.innerHTML='<h1>Delivery history</h1><p>Accepted means the provider accepted the request. Check the provider before acting on unknown or sending results.</p>'+btn('Process due queue now','drain','gold')+state.queue.map(j=>'<details><summary>'+e(time(j.when)+' · '+j.channel+' · '+j.state+' · '+j.subject)+'</summary><small>'+e(j.sid||state.apps[j.uid]?.email||'Admin')+' · '+e(j.id)+'</small><pre>'+e(j.text)+'</pre>'+(j.state==='failed'?btn('Requeue','retry:'+j.id):j.state==='queued'?btn('Cancel','cancel:'+j.id):'')+'</details>').join('')+'<h2>Application activity</h2>'+state.log.map(l=>'<p>'+e(time(l.at)+' · '+l.event+' · '+(state.apps[l.ref]?.email||l.ref)+' · '+l.actor)+'</p>').join('')
 }else page.innerHTML='<h1>Academy & delivery settings</h1><section><label>Academy schedule · shown to all active learning families<textarea id="schedule17" rows="4" maxlength="800">'+e(state.settings.schedule17)+'</textarea></label><small>Include dates and times in Taiwan time. Leave out personal details. Use Save preferences below.</small></section><section><h2>Staff directory</h2>'+(state.staff||[]).map(f=>'<p>'+e(f.email)+' · '+e(f.kind)+' · '+(f.active?'Active':'Inactive')+'</p>').join('')+'</section><section><p>Production · '+state.production+'<br>Scheduled sending · '+state.auto+'<br>Custom email sender configured · '+state.mailReady+'<br>Message delivery gate · '+state.send+'</p>'+tick('Email account holders on a new browser sign-in','securityMail',state.settings.securityMail===true)+tick('Email every active administrator after verification','staffMail',state.settings.staffMail!==false)+tick('Queue private LINE alerts for new applications','alerts',state.settings.alerts)+tick('Queue decision emails to verified applicants','decisions',state.settings.decisions!==false)+'<p>Automatic notices join the daily queue. Save templates named registration, pending, approved, activated, security, more, rejected, archived or suspended in Messages to customise decision text.</p>'+btn('Save preferences','options','gold')+'</section><section>'+btn('Check LINE monthly usage','quota')+' '+link('Security & history','/coach.html#18')+' '+link('Teaching centre','/classroom.html#teacher')+'</section><section>'+btn('Clean up old records','purge')+'<p>Removes closed delivery records older than 30 days and private forms for rejected or archived applications after 90 days. Account and decision records remain.</p></section>'
}
function rows(){
 const q=val('filter').toLowerCase(),status=val('status')
 $('waiting').innerHTML=state.waiting.map((w,i)=>!String(w.email).toLowerCase().includes(q)||status&&!(status==='new'&&Date.now()-Date.parse(w.created)<604800000)&&status!=='unlinked'&&status!==(w.confirmed?'incomplete':'unverified')?'':'<section><strong>'+e(w.email)+'</strong><p>'+(w.confirmed?'Verified · sign in to complete the form':w.submitted?'Registration received · awaiting email':'Email unverified')+'</p>'+(!w.confirmed&&state.manual13?btn('Confirm email manually','verify13:'+i):'')+btn(w.confirmed?'Send password reset':'Resend verification','resend:'+i)+'</section>').join('')
 $('rows').innerHTML=apps().map(([id,b])=>{
 const p=b.profile||{},kids=state.children.filter(c=>c.uid===id)
 const match={new:Date.now()-Date.parse(b.at)<604800000,payment:kids.some(c=>c.due>0),unlinked:!kids.length,active:b.state==='approved'&&kids.some(c=>c.active),soon:kids.some(c=>c.left>0&&c.left<=2),expired:kids.some(c=>c.left<=0)}
 if(!JSON.stringify(b).toLowerCase().includes(q)||status&&!(match[status]??(status===b.state)))return ''
 return '<details><summary>'+e(p.guardian||b.email)+' · '+e(b.state)+' · '+kids.length+' linked</summary><p>'+e([b.email,p.phone,p.relationship,p.language].filter(Boolean).join(' · '))+'</p><small>'+e(time(b.at))+' · Email verified · AI preference '+(p.ai?'yes':'no')+' · Private photography '+(b.receipt&&p.photo?'yes':'no')+'</small>'+(p.children||[]).map(c=>'<article>'+e([c.name,c.english,c.school,c.grade,c.level,c.existing?'Existing':'New',c.goals].filter(Boolean).join(' · '))+'</article>').join('')+kids.map(c=>'<p>'+e(c.name+' · '+c.left+' left · NT$ '+c.due+' due · '+(c.active?'Active':'Limited'))+'</p>').join('')+proof(b.receipt,p)+(state.receipts?.[id]||[]).map(v=>proof(v)).join('')+(b.state==='approved'?tick('Allow paid chess AI if the family and Studio also allow it','aiPermit'+id,b.aiPermit??!b.receipt)+btn('Save AI access','aiPermit:'+id):'')+area12('Private staff note','note'+id,state.notes?.[id],1000,false)+btn('Save private note','note:'+id)+'<div class="row">'+btn('Link or create student','link:'+id)+btn('Free trial','trial:'+id)+btn('Temporary access','grant:'+id)+link('Payments','/coach.html#7')+btn('Send reset email','reset:'+id)+btn('End Academy sessions','revoke13:'+id)+'</div><label>Message visible to applicant<textarea id="reply'+id+'" maxlength=300>'+e(b.note)+'</textarea></label><div class="row">'+[['approved','Approve account'],['active','Approve active membership'],['more','Request information'],['rejected','Reject'],['suspended','Suspend'],['archived','Archive']].filter(([k])=>!b.legacy||!['more','rejected'].includes(k)).map(([k,n])=>btn(n,'decide:'+id+':'+k,k==='approved'?'gold':'')).join('')+'</div></details>'
 }).join('')||($('waiting').innerHTML?'':'<section>No applications match this view.</section>')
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
 if(k==='add'){let n=$('kids').childElementCount;if(n>=6)return note(t('Maximum six children','最多六位學生'));if(n<6)$('kids').insertAdjacentHTML('beforeend',child({},n));return}
 if(k==='remove'){if($('kids').childElementCount>1)$('kids').lastElementChild.remove();return}
 if(k==='accept20'){await api(k,{revision:state.app.revision,version:state.form.version,display:zh?'zh':'en',accepted:Object.fromEntries(state.form.rules.filter(r=>r.enabled!==false).map(r=>[r.id,on('agree-'+r.id)]))});return load(t('Saved','已儲存'))}
 if(k==='consent'){await api('consent',{revision:state.app.revision,ai:on('ai'),notices:on('notices')});return load(t('Saved','已儲存'))}
 if(!state.admin)return
 if(k==='filter13'){$('status').value=id;$('filter').value='';return rows()}
 if(k==='verify13'){
 const u=state.waiting[id]
 if(prompt('Verify control of this mailbox independently. Type the exact address to confirm '+u.email)!==u.email)return note('Cancelled')
 const reason=prompt('Record the verification method and reason (8–140 characters). Do not include codes.')
 if(!reason||!confirm('Confirm email ownership for '+u.email+'? Admission still needs review.'))return
 await api('verify13',{id:u.id,email:u.email,rev:state.rev,reason,confirm:true})
 return load('Email confirmed. Review registration separately.')
 }
 if(k==='tab'){tab=id;return load()}
 if(k==='revoke13'){
 if(!confirm('End Academy access on all current devices for '+state.apps[id].email+'?'))return
 await api('revoke13',{id,rev:state.rev})
 return load('Existing Academy sessions revoked.')
 }
 if(k==='aiPermit'){await api('aiPermit',{id,revision:state.apps[id].revision,allow:on('aiPermit'+id)});return load('AI access preference saved')}
 if(k==='note'){await api('note',{id,rev:state.rev,text:val('note'+id)});return load('Staff note saved')}
 if(['link','trial','grant'].includes(k)){sessionStorage.setItem('connectMode',k);sessionStorage.setItem('connect12',id);return location.assign('/coach.html#connect12')}
 if(k==='decide'){
 if(!confirm('Change '+state.apps[id].email+' to '+v+'? This may change access or queue a notification.'))return
 await api('decide',{id,state:v==='active'?'approved':v,requireLink:v==='active',revision:state.apps[id].revision,note:val('reply'+id)})
 }else if(k==='resend'||k==='reset'){
 const u=k==='reset'?{email:state.apps[id].email,confirmed:true}:state.waiting[id]
 if(!confirm('Send one email to '+u.email+'?'))return
 await auth(u.confirmed?'recover':'resend',u.confirmed?{email:u.email}:{email:u.email,type:'signup'});return note('Request submitted. Check provider logs.')
 }else if(k==='all'||k==='none'){document.querySelectorAll('#targets input').forEach(x=>x.checked=k==='all');return}
 else if(k==='options')await api('options',{schedule17:val('schedule17'),securityMail:on('securityMail'),staffMail:on('staffMail'),decisions:on('decisions'),alerts:on('alerts')})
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
async function terms20(){
 $('out').hidden=true
 const r=await fetch('/api/register')
 if(!r.ok)throw Error('Policies unavailable. Please contact the Academy.')
 const {form}=await r.json()
 tabs.innerHTML=link(t('Home','首頁'),'/')+link(t('Contact','聯絡我們'),'/contact.html')
 page.innerHTML='<h1>'+t('Rules & Policies','規則與條款')+' · v'+form.version+'</h1>'+form.rules.filter(u=>u.enabled!==false).map(u=>'<section><h2>'+e(t(u.en,u.zh))+'</h2><p style="white-space:pre-line">'+e(t(u.english,u.chinese))+'</p></section>').join('')
}
run(()=>location.hash==='#terms20'?terms20():registration?publicForm():load())
