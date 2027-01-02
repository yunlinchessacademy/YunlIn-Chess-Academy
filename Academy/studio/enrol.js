'use strict'
const {createHmac}=require('node:crypto')
const defaults=[
 ['rules','Academy rules','學院規則','I agree that students will play fairly, respect others and keep login details private.','我同意學生遵守公平競賽、尊重他人並妥善保管帳號密碼。'],
 ['privacy','Privacy policy','隱私權政策','The Academy uses these details for enrolment, teaching, payments and family communication. I accept this use and can contact the coach to review or correct our information.','我同意學院將資料用於報名、教學、繳費及家庭聯繫，並可向教練提出查閱或更正要求。'],
 ['parent','Parental authorisation','家長授權','I am authorised to register each child listed here and approve their participation in online and in-person lessons.','我有權為所列學生報名，並同意他們參加線上及實體課程。'],
 ['ai','AI learning','AI 輔助學習','I allow chess positions and learning results to be processed by an external AI provider for coaching. I can disable AI later.','我同意外部 AI 服務處理棋局與學習成果以提供指導，日後可關閉。'],
 ['line','LINE notifications','LINE 通知','I agree to Academy notices on LINE once I link my account and select this channel. I can stop them in Family.','我同意連結 LINE 並選擇該管道後接收學院通知，日後可於家庭專區停用。'],
 ['email','Email notifications','電子郵件通知','I agree to receive account updates and Academy notices by email. I can change announcement preferences in Family.','我同意以電子郵件接收帳戶更新及學院通知，可於家庭專區調整公告偏好。'],
 ['photo','Photography','攝影許可','I permit photographs during classes for private learning records. Public posting needs separate permission. I can withdraw permission by contacting the coach.','我同意課堂攝影用於非公開學習紀錄。對外發布須另行授權，可聯絡教練撤回許可。']
].map(([id,en,zh,english,chinese])=>({id,en,zh,english,chinese}))
function insist(ok,msg='Check the registration fields. 請檢查報名欄位。'){if(!ok)throw Object.assign(Error(msg),{safe:true})}
function text(v,n){insist(typeof v==='string'&&v.trim()&&v.length<=n);return v.trim()}
const current=d=>d.form||{version:1,open:true,siblings:true,phone:true,school:false,questions:[],rules:defaults}
function publish(d,q){
 const prev=current(d),form=q.form
 insist(form?.version===prev.version,'This form has changed. Reload before editing.')
 insist(Array.isArray(form.rules)&&form.rules.length>=7&&form.rules.length<=36&&Array.isArray(form.questions)&&form.questions.length<=8)
 const ids=form.rules.map(r=>r.id)
 insist(defaults.every(r=>ids.includes(r.id))&&new Set(ids).size===ids.length)
 const rules=form.rules.map(r=>{
 const id=r.id
 insist(typeof id==='string'&&(defaults.some(x=>x.id===id)||/^extra[0-9]{1,16}$/.test(id)))
 return {id,en:text(r.en,80),zh:text(r.zh,80),english:text(r.english,1200),chinese:text(r.chinese,1200),required:r.required!==false,enabled:r.enabled!==false}
 })
 const questions=form.questions.map(v=>({en:text(v.en,120),zh:text(v.zh,120),required:v.required===true}))
 d.versions??={};d.versions[prev.version]=prev
 d.form={renew20:form.request20===true?prev.version+1:prev.renew20||0,version:prev.version+1,open:form.open===true,siblings:form.siblings===true,phone:form.phone!==false,school:form.school===true,rules,questions}
}
function agreements(form,p){
 insist(p?.version===form.version,'Refresh and review the current version.')
 const active=form.rules.filter(r=>r.enabled!==false)
 const accepted=active.filter(r=>Object.hasOwn(p.accepted||{},r.id)&&p.accepted[r.id]===true).map(r=>r.id)
 insist(active.every(r=>r.required===false||accepted.includes(r.id)),'Tick the required agreements. 請勾選必填同意事項。')
 return accepted
}
function application(d,p,clean,revision=1,correction=false){
 const form=current(d)
 insist(form.open||correction,'Registration is closed. 報名已暫停。')
 insist(p?.version===form.version,'The rules changed. Reload, review them and tick each box again. 規則已變更，請重新整理並確認。')
 insist(form.siblings||p.children?.length===1)
 const accepted=agreements(form,p)
 insist(['en','zh'].includes(p.language)&&['en','zh'].includes(p.display))
 const profile=clean({...p,consent:true,ai:accepted.includes('ai'),photo:accepted.includes('photo')},form.phone===false)
 if(form.phone!==false||profile.phone)insist(profile.phone.replace(/\D/g,'').length>=7)
 if(form.school)insist(profile.children.every(c=>c.school))
 if(process.env.CHALLENGE_STATS_KEY&&typeof p.challenge20==='string'&&/^([1-9]\d{0,2}|C\d{13})$/.test(p.challenge20))profile.challenge20=p.challenge20
 profile.notices=accepted.includes('line')||accepted.includes('email')
 profile.answers=form.questions.map((r,i)=>r.required||p.answers?.[i]?text(p.answers?.[i],240):'')
 const at=new Date().toISOString()
 return {profile,state:'pending',at,revision,receipt:{version:form.version,display:p.display,at,accepted}}
}
async function stage(req,load,clean){
 const {SUPABASE_URL:url,SUPABASE_PUBLISHABLE_KEY:apikey,STUDIO_KEY:secret_key}=process.env
 const x=await load(null)
 insist(!x.locked&&x.intake===121,'Registration unavailable. Check the 12.1 database update.')
 const key=process.env.TURNSTILE_SITE_KEY,secret=process.env.TURNSTILE_SECRET_KEY
 insist(!!key===!!secret,'Check both Turnstile keys.')
 if(req.method==='GET'){
 const office=require('./office'),c=office.config(x.data),mode=await office.effective(x.data)
 return {form:{...current(x.data),open:!['Closed','Waiting'].includes(mode),mode,noticeEn:c.en,noticeZh:c.zh},...(key?{key}:{})}
 }
 const q=req.body
 insist(!q.website)
 const email=text(q.email,254).toLowerCase()
 insist(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
 const payload=application(x.data,q.profile,clean)
 await require('./office').registration(x.data,email,payload.profile.children.length)
 if(key){
 const token=text(q.captcha,2048)
 const check=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',body:new URLSearchParams({secret,response:token}),signal:AbortSignal.timeout(7000)})
 const result=await check.json()
 insist(check.ok&&result.success&&result.hostname===req.headers.host&&result.action==='register','Repeat the verification. 請重新驗證。')
 }
 const ip=req.headers['x-vercel-forwarded-for']||req.socket?.remoteAddress||'unknown'
 const bucket=createHmac('sha256',secret_key).update(String(ip)).digest('hex')
 const r=await fetch(url.replace(/\/$/,'')+'/rest/v1/rpc/yca_stage121',{method:'POST',headers:{apikey,'Content-Type':'application/json'},body:JSON.stringify({secret_key,addr:email,bucket,payload}),signal:AbortSignal.timeout(7500)})
 insist(r.ok,'Unable to start registration. Refresh the form or try later. 請重新整理或稍後再試。')
 return {ticket:await r.json()}
}
module.exports={agreements,current,publish,application,stage}
