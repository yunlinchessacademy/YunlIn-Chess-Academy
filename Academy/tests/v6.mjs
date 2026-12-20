import fs from 'node:fs'
import assert from 'node:assert/strict'
import vm from 'node:vm'
const read=p=>fs.readFileSync(p,'utf8')
const coach=read('public/coach.html').split('<script>')[1].split('document.addEventListener')[0]
let dom={}
new Function('document','window','assert','confirm','alert',coach+`
data=playground()
for(let n of [0,1,2,3,4,5,6,7,8,9,13,14,15,16,17,18,19]){page=n;draw();assert($('.body').innerHTML.length>50)}
assert.equal(letters6.length,25);assert.equal(cert6.length,12)
let old=rate(S('s0'));assert.equal(old.pct,100);assert(old.waiting>0)
data.lessons.push({...L('l0'),id:'future'});assert.equal(rate(S('s0')).pct,old.pct)
assert.equal(rate(S('s0'),[L('future')]).ok,false)
assert(!eligible().some(x=>x.s.id==='s0'))
let task;modal=(title,html,fn)=>task=fn;save=d=>data=d
share6('l0');task({release:'Shared',locked:'Yes',releaseDate:today},structuredClone(data));assert.equal(L('l0').locked,'Yes')
share6('l0');task({reason:'Correct a mark'},structuredClone(data));assert.equal(L('l0').locked,'No')
desk6={views:[{day:today,slug:'home',signed:false,views:14}],requests:[{id:5,details:'<b>hello</b>'}]}
assert(visitors6().includes('14 views'));assert(!requests6().includes('<b>hello</b>'))
`)({querySelector:q=>dom[q]??={}},{YCA_DEMO:true},assert,()=>true,assert.fail)
const source=read('public/app.js').split('\nboot()')[0]
new Function('window','document','localStorage','assert',source+`
doc=starter();tab='Templates';assert.equal(catalog6.length,36);assert.equal(new Set(fonts6).size,50);assert.equal(layouts6.length,20);assert.equal(palettes6.length,24)
assert.equal((panel().match(/class=sw6/g)||[]).length,36)
for(let i=0;i<36;i++){page().style=template6(i);assert(site(doc).includes("grid6 g"));assert.equal(audit(doc).errors.length,0)}
for(let layout of layouts6){page().style.layout=layout;assert(site(doc).includes("grid6 g"+layouts6.indexOf(layout)))}
assert(!type6({font:'<bad>'}).includes('bad'))
assert(!theme({font:'url(evil)'}).includes('evil'))
drawEditor=()=>{};flash=()=>{};for(let i=0;i<36;i++){new6(i);assert.equal(page().audience,"hidden");assert.equal(page().blocks.length,4)};assert.equal(audit(doc).errors.length,0)
`)({addEventListener(){}},{querySelector:()=>({})},{},assert)
console.log('V6 views, drafts, locks, unassessed skills, escaping, 36 presets and 20 structures passed')
