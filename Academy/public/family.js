'use strict'
const $=id=>document.getElementById(id),msg=$('msg'),view=$('view'),nav=$('nav')
const e=t=>String(t??'').replace(/[&<>"']/g,v=>'&#'+v.charCodeAt(0)+';')
const date9=t=>new Date(t).toLocaleDateString('en-GB',{timeZone:'Asia/Taipei'})
const button=(label,cmd,cls='')=>'<button class="'+cls+'" data-do="'+e(cmd)+'">'+e(label)+'</button>'
const check=(label,k,v)=>'<label><input type="checkbox" id="'+k+'" '+(v?'checked':'')+'> '+e(label)+'</label>'
const num=(label,k,v,max)=>'<label>'+label+'<input type="number" min="0" max="'+max+'" id="'+k+'" value="'+e(v)+'"></label>'
const cap=x=>'<div class="grid">'+num('Saved games','games',x.games,200)+num('Studies','studies',x.studies,100)+num('Board storage · KB','kb',x.kb,1800)+num('AI requests / day','daily',x.daily,200)+'</div>'
let root,child,filter='all',tab=typeof location!=='undefined'&&location.hash==='#options'?'options':'members',working=false
async function call(action,args={}){
 const t=await access()
 if(!t){sessionStorage.setItem('next12',location.pathname);location.replace('/#signin')}
 if(!t)throw Error('Open Academy and sign in in this tab. 請先在此分頁登入。')
 let r=await fetch('/api/nine',{method:'POST',headers:{Authorization:'Bearer '+t,'Content-Type':'application/json'},body:JSON.stringify({action,...args})})
 let a=await r.json();if(!r.ok)throw Error(a.error||'Refresh and try again');return a
}
function menu(){
 nav.innerHTML=(root.admin?'<a href="/coach.html">← Manage academy</a>':'')+button(root.admin?'Members':'My family 家庭專區','members',tab==='members'?'on':'')+(root.admin?button('Reminders & limits','options',tab==='options'?'on':'')+button('Security log','security',tab==='security'?'on':''):'')
}
async function home(){
 if(location.protocol==='https:'&&getSession()&&await rpc('role')==='guest'){location.replace('/desk.html#access');return}
 child=null;root=await call('get');menu()
 if(!root.admin||tab==='members')return members()
 if(tab==='options')return options()
 view.innerHTML='<h1>Security & activity</h1><section>Session limits are '+(root.settings.single?'on':'off')+'. Open a linked student to change their guardian’s limit or revoke access. Use My account on the main site for staff MFA.</section><h2>Last 60 actions</h2><section>'+root.events.map(x=>'<p>'+e(date9(x.stamp))+' · '+e(x.action)+'<small>'+e(x.item)+' · '+e(x.actor||'Scheduler')+'</small></p>').join('')+'</section>'
}
function members(){
 const rows=root.children
 view.innerHTML='<h1>'+(root.admin?'Renewals & reports':'My family · 家庭專區')+'</h1>'+(root.admin?'<div class="bar">'+[['all','All'],['one','1 left'],['zero','No credits'],['eight','Reports due'],['reply','Responses']].map(([k,l])=>button(l,'filter:'+k,filter===k?'on':'')).join('')+'</div><input type="search" id="search" placeholder="Find a student"><p>Automatic delivery '+(root.settings.enabled?'enabled in Academy settings':'off')+' · provider setup also required. '+(root.locked?'Family access paused.':'')+'</p>':'<p>Select a child for reports and renewals. 請選擇孩子查看報告與續課資訊。</p>')+'<div class="grid" id="rows"></div>'
 function list(){
 $('rows').innerHTML=rows.map((c,i)=>[c,i]).filter(([x])=>[x.name,x.group].join(' ').toLowerCase().includes(($('search')?.value||'').toLowerCase())&&({all:true,one:x.left===1,zero:x.left<=0,eight:x.pending>0,reply:x.reply})[filter]).map(([x,i])=>'<button data-do="open:'+i+'" class="tile"><small>'+e(x.group)+'</small>'+e(x.name)+(x.left==null?'':'<div class="metric">'+e(x.left)+'</div>classes left · 剩餘堂數')+'<small>'+e(x.reply||'')+(x.pending?' · '+x.pending+' reports due':'')+(x.hold?' · paused':'')+(root.admin&&!x.linked?' · link parent':'')+'</small></button>').join('')||'<p>No matching linked records. 請洽老師確認帳戶連結。</p>'
 }
 list();if($('search'))$('search').oninput=list
}
function options(){
 const g=root.settings
 view.innerHTML='<h1>Academy defaults</h1><section><h2>Delivery</h2>Only verified linked families who opt in can receive reminders. Automatic delivery also requires the production switch in Vercel.'+check('Enable automatic sending','enabled',g.enabled)+check('Payment recorded notices','receipts',g.receipts)+check('Email · Resend','email',g.email)+check('LINE Official Account','line',g.line)+num('Next eight classes · NT$','price',g.price,100000)+'<h3>Renewal schedule</h3>'+[-1,0,3,7,-2,-3].map((n,i)=>check(['One credit left','Package finished','After three days','After seven days','Two credits left','Date expired with credits remaining'][i],'step'+i,g.steps.includes(n))).join('')+'<small>Each stage runs once per cycle and channel. Daily check around 19:00 Taiwan time. No historic reminders at installation.</small></section><section><h2>Storage & AI</h2>'+cap(g)+'<small>Changing a limit never erases existing work. The Academy AI master switch and monthly cap still apply.</small></section><section><h2>Account protection</h2>'+check('Limit simultaneous sessions · newest sign-in wins','single',g.single)+'<p>One session by default. Set an exception for a family from Members. Test with a spare account before enabling.</p></section><details><summary>English and Traditional Chinese templates</summary><p>Use {price} in the shared renewal line. The private portal link is added automatically.</p>'+['One left','Finished','Day three','Day seven','Shared renewal line','Report ready','Payment recorded','Two credits left','Membership date expired'].map((t,i)=>'<h3>'+t+'</h3>'+['en','zh'].map(l=>'<textarea aria-label="'+t+' '+l+'" maxlength="260" id="'+l+i+'">'+e(g.templates[l][i]??(i===8?(l==='zh'?'會籍已到期。請聯絡教練續課。':'Membership expired. Contact your coach to renew.'):(l==='zh'?'課程還剩兩堂。':'Two classes remain.')))+'</textarea>').join('')).join('')+'</details>'+button('Save all settings','config','gold')
}
function select(k,label,opts,val){return '<label>'+label+'<select id="'+k+'">'+Object.entries(opts).map(([v,t])=>'<option value="'+v+'" '+(v===val?'selected':'')+'>'+t+'</option>').join('')+'</select></label>'}
async function openChild(sid){
 const x=await call('get',{sid});child=x
 view.innerHTML='<h1>'+e(x.name)+'</h1>'+(x.summary?'<section><div class="grid">'+[['Classes left · 剩餘',x.summary.left],['Credits used · 已使用',x.summary.used],['Balance · 應付','NT$ '+x.summary.due]].map(([t,v])=>'<div><small>'+t+'</small><b class="metric">'+e(v)+'</b></div>').join('')+'</div><p>Next 8 classes · 下期八堂 NT$ '+e(x.price)+'</p><strong>'+e(x.reply)+'</strong></section>':'')+(x.admin?admin(x):family(x))+(x.admin||x.a18?.reports==='on'?'<h2>Learning reports · 學習報告</h2>':'')+x.reports.map((r,i)=>'<section><small>'+e(date9(r.at))+'</small><pre>'+e(r.body)+'</pre>'+button('Print / PDF 列印','print:'+i)+'</section>').join('')
 if($('period'))$('period').onchange=()=>{let n=Number($('period').value);$('report').value=x.reports.find(r=>r.end===n&&r.guardian===x.uid)?.body||x.periods.find(p=>p.end===n).text}
}
function family(x){
 return (x.summary?'<section><h2>Next package · 續課</h2><div class="bar">'+['Received 已收到','Renew 我要續課','Contact 聯絡老師','Pause 暫停','Stop 不續課'].map(t=>button(t,'reply:'+t.split(' ')[0])).join('')+'</div><small>Renew requests a place. Your teacher confirms payment separately. 續課申請不等於付款。</small><hr><h3>Report a transfer · 通知老師已轉帳</h3><input id="proof" maxlength="140" placeholder="Date, NT$, last 5 digits · 日期、金額、末五碼"><p>Never enter a full account number. 請勿輸入完整帳號。</p>'+button('Submit for review 送交核對','reply:Reported')+'</section>':'')+(x.a18?.line==='on'?'<section><h2>Messages · 通知</h2>'+select('channel','Reminders · 續課通知',{off:'Off 關閉',email:'Email 電子郵件',line:'LINE',both:'Both 兩者'},x.channel)+select('lang','Language · 語言',{zh:'繁體中文',en:'English',both:'Both 雙語'},x.lang)+button('Save 儲存','prefs','gold')+' '+button(x.linked?'Disconnect LINE 解除連結':'Link LINE 連結','pair')+'<p>LINE '+(x.linked?'connected 已連結':'not linked 尚未連結')+'</p></section>':'<section>'+select('channel','Reminders · 續課通知',{off:'Off 關閉',email:'Email 電子郵件'},x.channel)+select('lang','Language · 語言',{zh:'繁體中文',en:'English',both:'Both 雙語'},x.lang)+button('Save 儲存','prefs','gold')+'</section>')
}
function admin(x){
 return '<section><h2>Family response</h2><p>'+e(x.proof||x.reply||'No response yet')+(x.ack?' · Last acknowledged '+date9(x.ack):'')+'</p><p>Verify transfers independently. Record the actual receipt in Manage academy → Payments.</p>'+button('Clear response and resume reminders','resetReply')+'</section><section><h2>Eight-class report</h2>'+(x.end?'<p>Review the latest completed eight charged classes. Charged absences are listed separately. Check dates, marks and language before publishing.</p>'+select('period','Completed block',Object.fromEntries(x.periods.map(p=>[p.end,(p.end-7)+'–'+p.end+(p.done?' · Published':' · To review')])),String(x.end))+'<textarea rows="13" id="report"  maxlength="6000">'+e(x.reports.find(r=>r.end===x.end&&r.guardian===x.uid)?.body||x.periods[0].text)+'</textarea>'+check('Notify family when published','notify',false)+button('Approve & publish to family','report','gold'):'Available after eight charged classes.')+'</section><details open><summary>Individual allowances</summary>'+check('Pause reminders and report alerts','hold',x.hold)+num('Individual price for next 8 · NT$','price',x.price,100000)+check('Use individual limits instead of defaults','custom',x.custom)+cap(x.limits)+button('Save allowances','limits','gold')+'</details><details><summary>Saved boards · '+x.files.length+' items</summary><p>Profile data including reports · '+Math.ceil(x.size/1024)+' KB. Cleanup only affects selected boards.</p>'+x.files.map((f,i)=>'<p>'+check(f.kind+' · '+f.name+' · '+date9(f.at),'f'+i,false)+button(f.protected?'Unprotect':'Protect','protect:'+i)+'</p>').join('')+button('Export boards','export')+' '+button('Preview cleanup','clean','warn')+'</details><details><summary>Guardian sessions</summary>'+(x.uid?num('Maximum sessions for this login, including siblings','count',x.sessions,4)+button('Save session limit','sessions')+' '+button('End Academy access on existing sessions','revoke','warn'):'Link a guardian first.')+'</details><details><summary>Reminder preview & history</summary><p>'+e(x.channel)+' · '+(x.linked?'LINE linked':'No LINE link')+' · '+x.queued.length+' eligible now</p><pre>'+e(x.preview.filter((_,i)=>i!==4).join('\n\n'))+'</pre>'+x.sent.map(j=>'<p>'+e(date9(j.at)+' · '+j.key.split('/').slice(-2).join(' / ')+' · '+j.status)+'</p>').join('')+'</details>'
}
const values=keys=>Object.fromEntries(keys.split(' ').map(k=>[k,$(k).type==='checkbox'?$(k).checked:$ (k).valueAsNumber]))
async function click(cmd){
 let [a,i]=cmd.split(':'),x=child
 msg.textContent=''
 if(['members','options','security'].includes(a)){tab=a;return home()}
 if(a==='filter'){filter=i;return members()}
 if(a==='open')return openChild(root.children[i].id)
 if(a==='print'){let p=window.open('','_blank');if(!p)throw Error('Allow popups to print');p.document.body.innerHTML='<h1>Yunlin Chess Academy</h1><h2>'+e(x.name)+'</h2><pre style="white-space:pre-wrap;font:16px/1.6 sans-serif">'+e(x.reports[i].body)+'</pre>';p.print();return}
 if(a==='export'){let link=document.createElement('a');link.href=URL.createObjectURL(new Blob([JSON.stringify(x.files)],{type:'application/json'}));link.download='Private-boards.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000);return}
 if(a==='config'){
 let templates={}
 for(let l of ['en','zh'])templates[l]=Array.from({length:9},(_,n)=>$(l+n).value)
 let v=values('games studies kb daily single enabled receipts email line price')
 if(v.enabled&&!root.settings.enabled&&!confirm('Enable production reminders for opted-in families?'))return
 await call('settings',{...v,templates,steps:[-1,0,3,7,-2,-3].filter((_,n)=>$('step'+n).checked),rev:root.config})
 await home()
 }else if(['revoke','sessions'].includes(a)){
 if(!confirm('Apply this to the whole guardian account?'))return
 await call(a,{uid:x.uid,rev:root.config,count:$('count').valueAsNumber});await home();await openChild(x.id)
 }else{
 let v={sid:x.id,rev:x.rev,register:x.register}
 if(a==='resetReply'&&!confirm('Clear this reply and transfer note? Review the payment first. Reminders may resume.'))return
 if(a==='limits')Object.assign(v,values('games studies kb daily hold custom price'))
 if(a==='report'){if(!confirm('Publish these marks and comments to the linked guardian?'))return;Object.assign(v,{body:$('report').value,notify:$('notify').checked,end:Number($("period").value)})}
 if(a==='reply'){if(!confirm('Send this response? 確定送出？'))return;Object.assign(v,{value:i,proof:$('proof').value})}
 if(a==='pair'&&x.linked){a='prefs';v.unlink=true}
 if(a==='prefs')Object.assign(v,{channel:$('channel').value,lang:$('lang').value})
 if(a==='protect')v.id=x.files[i].id
 if(a==='clean'){
 let rows=x.files.filter((f,n)=>$('f'+n).checked&&!f.protected)
 if(!rows.length)throw Error('Select unprotected boards first')
 if(!confirm('Permanently remove '+rows.length+' boards? About '+Math.ceil(new Blob([JSON.stringify(rows)]).size/1024)+' KB.\n'+rows.map(f=>f.name).join('\n')))return
 v.ids=rows.map(f=>f.id)
 }
 let r=await call(a,v);await openChild(x.id)
 if(r.code){msg.textContent='Send this private message to our official LINE account within 10 minutes. Then reload. 請於十分鐘內將以下訊息私訊學院官方 LINE，再重新整理。\nlink '+r.code;return}
 }
 msg.textContent='Saved · 已儲存'
}
document.addEventListener('click',async ev=>{
 let b=ev.target.closest('[data-do]');if(!b||working)return
 working=true;b.disabled=true
 try{await click(b.dataset.do);window.scrollTo(0,0)}catch(err){msg.textContent=err.message}finally{working=false;b.disabled=false}
})
home().catch(err=>{view.textContent=err.message})
