const assert=require('node:assert/strict'),{Chess}=require('../public/rules'),p=require('../public/puzzles20.json')
assert.equal(new Set(p.map(x=>x.f)).size,500)
let counts=[0,0,0,0,0,0]
for(let {f,l,a} of p){
 counts[l]++
 let g=new Chess(f)
 assert(!new Chess(f.replace(' w ',' b ')).in_check())
 assert.equal(a.length,[1,1,1,3,3,5][l])
 if(l===1)assert(g.in_check())
 let m
 a.forEach((u,i)=>{
 m=g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'})
 assert(m,f)
 if(l===3&&!i){
 assert(m.piece==='n'&&g.in_check())
 for(const kind of ['k','q']){
 const k=g.board().flat().find(x=>x?.color==='b'&&x.type===kind).square
 assert.equal(Math.abs((m.to[0].charCodeAt()-k[0].charCodeAt())*(m.to[1]-k[1])),2)
 }
}
 })
 if([2,4,5].includes(l))assert(g.in_checkmate())
 else assert.equal(m.captured,l?'q':'p')
}
assert.deepEqual(counts,[100,100,100,100,75,25])
console.log('20 • 500 distinct legal puzzle lines and goals passed',counts)
const {current,agreements,publish,application}=require('../studio/enrol')
const {clean}=require('../studio/desk')
const d={},form=structuredClone(current(d))
form.rules.reverse()
form.rules.find(x=>x.id==='ai').required=false
form.rules.find(x=>x.id==='photo').enabled=false
form.rules.push({id:'extra123',en:'Extra',zh:'附加',english:'Extra test',chinese:'測試'})
publish(d,{form:{...form,request20:true}})
assert.equal(d.form.renew20,2)
let input={version:2,display:'en',language:'en',guardian:'Test',phone:'0911111111',relationship:'Family',children:[{name:'Test',grade:'4',level:'Beginner'}],accepted:{rules:true,privacy:true,parent:true,line:true,email:true}}
assert.throws(()=>agreements(d.form,input))
input.accepted.extra123=true
const app=application(d,input,clean)
assert(!app.profile.ai&&!app.profile.photo)
assert.equal(app.receipt.accepted.length,6)
assert.throws(()=>publish(d,{form:d.versions[1]}))
assert.throws(()=>publish(d,{form:{...d.form,rules:[...d.form.rules,d.form.rules[0]]}}))
assert.equal(d.versions[1].rules.length,7)
const fs=require('fs'),vm=require('vm'),env={window:{}}
vm.runInNewContext(fs.readFileSync('dist/board20.js','utf8'),env)
const game=env.window.Yun20
assert.equal(game.eligible({level200:'No'}).length,400)
assert.equal(game.eligible({items20:{1:{...p[0],hidden:true},2:{...p[1],start:'2030-01-01'}}},'2027-01-02').length,498)
for(const row of p)game.verify(row.f,row.a)
assert.throws(()=>game.verify(p[0].f,['h8a1']))
let pool=game.eligible({})
for(const mode of ['Visit','Shuffle','Sequential'])assert.notEqual(game.choose20(pool,mode,['1'],'2027-01-01',true).id,'1')
console.log('20 • policy versions, optional choices, rotation, custom validation and exclusions passed')
const mountEnv={window:{},current:()=> 'home',document:{createElement(){throw Error('Disabled board should not create nodes or fetch assets')}}}
vm.createContext(mountEnv)
vm.runInContext(fs.readFileSync('public/start20.js','utf8'),mountEnv)
vm.runInContext("mount20(null,{demo19:'Hide'},false);mount20(null,{},true)",mountEnv)
console.log('20 • both disabled paths skip resource loading')
