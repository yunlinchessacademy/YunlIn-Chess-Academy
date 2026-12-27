import fs from 'node:fs'
import assert from 'node:assert/strict'
const source=fs.readFileSync('public/coach.html','utf8').split('<script>')[1].split('document.addEventListener')[0]
let dom={}
new Function('assert','document','window','alert','confirm',source+`
let capture,handler
modal=(title,body,task)=>{capture=body;handler=task}
save=next=>{data=project5(next)}
data=playground()
draw()
assert($('.body').innerHTML.includes('Needs attention'))
for(let n of [0,1,7,3,14,15,9,2,4,5,6,13,8]){page=n;draw();assert($('.body').innerHTML.length>20)}
profile('s0');assert(capture.includes('6 classes left'))
assert.equal(balance(S('s1')).state,'Renew soon');assert.equal(balance(S('s2')).state,'Expired')
assert.equal(balance(S('s3')).due,600)
payment('s3');handler({date:today,sid:'s3',label:'Payment only',count:'0',total:'0',fee:'600',plan:'-1'},structuredClone(data))
assert.equal(balance(S('s3')).due,0);assert.equal(balance(S('s3')).left,6)
payment('s0');handler({date:today,sid:'s0',label:'Standard',count:'8',total:'1200',fee:'1200',plan:'0'},structuredClone(data))
assert.equal(balance(S('s0')).left,14)
lesson='l2';assess();setStatus(draft.s0,'Absent');saveMarks();assert.equal(balance(S('s0')).left,13)
saveMarks();assert.equal(balance(S('s0')).left,13)
setStatus(draft.s0,'Cancelled');saveMarks();assert.equal(balance(S('s0')).left,14)
for(let status of ['Excused','Free trial','Skip']){setStatus(draft.s0,status);saveMarks();assert.equal(balance(S('s0')).left,14)}
data.chargeAbsent='No';setStatus(draft.s0,'Absent');saveMarks();assert.equal(balance(S('s0')).left,14)
S('s0').until='2020-01-01';assert.equal(balance(S('s0')).access,'Limited')
S('s0').mode='Grant';S('s0').grant=today;assert.equal(balance(S('s0')).access,'Active')
S('s0').mode='Suspended';assert.equal(balance(S('s0')).access,'Suspended')
data=seed();data.payments=[{sid:'s0',date:today,count:'8',fee:'1200'}];data.records.s0l0.present=false
prepare(data);assert.equal(balance(S('s0')).left,7);assert.equal(balance(S('s0')).due,0)
data=fresh();assert.equal(data.students.length,0);assert(home().includes('Add member'))
`)(assert,{querySelector:q=>dom[q]??={}},{YCA_DEMO:true},assert.fail,()=>true)
console.log('V5 dashboard, partial collection, renewals, attendance, expiry, access and V4 import passed.')
