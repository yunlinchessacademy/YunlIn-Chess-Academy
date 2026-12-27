import fs from 'node:fs'
import assert from 'node:assert/strict'
const js=fs.readFileSync('public/coach.html','utf8').split('<script>')[1].split('</script>')[0].split("document.addEventListener")[0]
new Function('document','assert',js+`
data=seed(); assert.equal(eligible().length,3);assert.equal(rate(S('s0')).pct,100)
save=d=>data=d;issue(0);assert.equal(eligible().length,2);assert.equal(data.awards[0].name,'Amy Chen')
student='s0';lesson='l2';for(let fn of [home,roster,lessons,assess,passport,diplomas,messages,payments,settings,tournaments])assert(fn().length)
data.students.push({id:'student-X'});data.lessons.push({id:'lesson-Y'});data.records['student-Xlesson-Y']={present:true}
clearSample();assert.equal(data.students.length,1);assert.deepEqual(Object.keys(data.records),['student-Xlesson-Y'])
`.replace('data=seed()', 'const confirm=()=>true;data=seed()'))({querySelector:()=>({})},assert)
const source=fs.readFileSync('public/app.js','utf8').split('\nboot()')[0]
const auth=fs.readFileSync('public/auth.js','utf8')
const test=new Function('window','document','localStorage','assert','sessionStorage','fetch','location',auth+'\n'+source+`
return (async()=>{
const d=starter()
assert.equal(d.pages.length,5)
assert(site(d).includes('logo.webp'));assert(site(d,'trial').includes('1,200'))
assert.equal(audit(d).errors.length,0)
const privateDraft=structuredClone(d)
privateDraft.pages[1].audience='members';privateDraft.pages[2].audience='hidden';privateDraft.pages[3].start='2099-01-01T00:00:00Z'
privateDraft.pages[0].blocks[0].end='2000-01-01T00:00:00Z'
assert.deepEqual(visible(privateDraft).pages.map(x=>x.slug),['home'])
assert.deepEqual(visible(privateDraft,true).pages.map(x=>x.slug),['home','classes'])
assert.equal(visible(privateDraft).pages[0].blocks.length,2)
assert.equal(normal(original()).pages[0].blocks.length,5)
privateDraft.pages[2].slug='home';assert(audit(privateDraft).errors.length)

assert(site(d).includes('動動腦'));lang='en';assert(site(d).includes('Think. Plan.'));assert.equal(safeUrl('javascript:alert(1)'),'');assert.equal(pic('data:image/svg+xml;abc'),'')
d.pages[0].blocks[0].en.title='<script>alert(1)</script>';assert(!site(d).includes('<script>'))
doc=d;index=0;preview=()=>{};update('block','start','2027-01-04T15:30');assert.equal(d.pages[0].blocks[0].start,'2027-01-04T15:30:00+08:00')
drawEditor=()=>{};addPage();assert.equal(doc.pages.length,6);assert.equal(page().audience,'hidden')
addSection();assert.equal(page().blocks.length,2);revert(true);assert.equal(page().blocks.length,1);revert(false);assert.equal(page().blocks.length,2)
move(doc.pages,5,1);assert.equal(pi,1)
for(let name of ['Pages','Page settings','Sections','Edit section','Brand','Page design','History','Checks']){tab=name;assert(panel().length)}
doc=normal(original());pi=index=0;tab='Pages';assert(panel().includes('Add shop'));addShop();assert.equal(page().audience,'hidden');assert(!site(visible(doc)).includes('#/shop'))
page().audience='public';addProduct();assert(panel().includes('Public sales email'));assert(audit(doc).errors.length)
let item=section();item.price='400';item.email='sales@example.org'
assert.equal(audit(doc).errors.length,0);assert(site(doc,'shop').includes('NT$400'))
let dialogArgs;modal=(...args)=>dialogArgs=args;liveDoc=doc;location.hash='#/shop';enquire(1);await dialogArgs[3]({qty:'3'})
assert(location.href.startsWith('mailto:sales@example.org?'));assert(decodeURIComponent(location.href).includes('1,200'))
item.order='https://example.org/order';assert(site(doc,'shop').includes('Order online'))
item.stock='Sold out';assert(!site(doc,'shop').includes('https://example.org/order'))
item.order='javascript:alert(1)';assert(audit(doc).errors.length)
for(let order of ['https://bad','https://name@example.com','https://example.org:bad','http://example.org'])assert.equal(orderURL({order}),'')
assert(!validEmail({email:'invalid..mail@example.org'}))
doc=starter();openShop();assert.equal(page().slug,'shop');assert.equal(tab,'Sections');assert(panel().includes('Shop is hidden'))
assert.equal(getSession(),null)
await auth('recover',{email:'user@example.org'})
await auth('verify',{type:'recovery',token_hash:'demo'})
await auth('user',{password:'not-a-live-password'},'temporary','PUT')
await rpc('site')
})()`)
let calls=[]
await test({YCA:{url:'https://test.supabase.co',key:'sb_publishable_example'},addEventListener(){}},{querySelector:()=>({})},{},assert,{getItem:()=>'{broken'},async (url,options)=>{calls.push([url,options]);return {ok:true,json:async()=>({})}}, {})
assert(calls[0][0].endsWith('/recover'));assert(calls[1][0].endsWith('/verify'));assert.equal(calls[2][1].method,'PUT');assert.equal(calls[2][1].headers.Authorization,'Bearer temporary');assert(calls[3][0].endsWith('/rpc/yca_site'))
console.log('Passed offline coach, editor, escaping, schedule and mocked Auth request checks.')
