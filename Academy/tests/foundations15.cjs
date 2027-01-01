'use strict'
const assert=require('node:assert/strict'),F=require('../public/foundations-rules'),{Chess}=require('../public/rules'),{run}=require('../studio/core')
let state={},profiles={parent:{ada:'Ada',ben:'Ben'},other:{eve:'Eve'}},roster={parent:'Family',other:'Other family'},me='parent',student='ada'
const q=(op,args={},as=me)=>{const c={state:structuredClone(state),me:as,admin:as==='coach',profiles,roster,rules13:{},rev:1};const r=run(c,{action:'foundations15',op,student,...args});if(r.save)state=c.state;return r.out}
const trails=id=>{const {world,stage}=F.parse(id);return [0,1].map(v=>F.solve(F.make(world,stage,v)))}
let solved=0
for(const id of F.ids){let {world,stage}=F.parse(id)
 for(let v=0;v<2;v++){let m=F.make(world,stage,v),trail=F.solve(m);assert(trail,id);assert(F.verify(m,trail),id);assert(!F.verify(m,[]));assert(!F.verify(m,['z9']));assert(!F.verify(m,[...trail,trail.at(-1)]));if(m.fen){let g=new Chess(m.fen);assert(g.get(m.start).color==='w');assert(g.get(m.target).color===(world==='protect'?'w':'b'));assert(!g.in_check());const black=new Chess(m.fen.replace(' w ',' b '));assert(!black.in_check(),id+' illegal initial check')}solved++}
}
console.log('90 original missions: all solvable and chess diagrams valid')
assert.deepEqual(q('list').available,['k-1'])
assert.throws(()=>q('start',{id:'r-1'}),/previous/)
assert.throws(()=>q('complete',{id:'k-1',revision:0,trails:[['a8'],['h8']]}),/solved/)
assert.throws(()=>q('control',{profile:'parent/ada',do:'unlock',stage:44}),/Administrator/)
assert.throws(()=>q('list',{student:'eve'}),/active student/)
assert.throws(()=>q('admin'),/Administrator/)
assert.throws(()=>q('start',{id:'k-1'},'outsider'),/active student/)
let total=0
for(const id of F.ids){let start=q('start',{id});let saved=q('complete',{id,revision:start.revision,trails:trails(id)});assert(saved.progress.done[id]);assert.equal(Object.keys(saved.progress.done).length,++total)}
assert.equal(Object.keys(q('list').progress.done).length,45)
assert.deepEqual(q('list',{student:'ben'}).available,['k-1'])
assert.deepEqual(q('list',{student:'eve'},'other').available,['k-1'])
let coach=q('admin',{},'coach');assert.equal(coach.students.length,3);assert.equal(coach.students.find(x=>x.key==='parent/ada').completed,45)
q('control',{profile:'parent/ben',do:'unlock',stage:5},'coach');assert(q('list',{student:'ben'}).available.includes('r-1'))
q('control',{profile:'parent/ben',do:'validate',id:'k-1'},'coach');assert(q('list',{student:'ben'}).progress.done['k-1'].coach)
q('control',{profile:'parent/ben',do:'revoke',id:'k-1'},'coach');assert(!q('list',{student:'ben'}).progress.done['k-1'])
q('control',{profile:'parent/ben',do:'pause',paused:true},'coach');assert(!q('list',{student:'ben'}).allowed);assert.throws(()=>q('start',{student:'ben',id:'k-1'}),/paused/)
q('control',{profile:'parent/ben',do:'reset'},'coach');assert.deepEqual(q('list',{student:'ben'}).available,['k-1'])
assert(!q('list',{student:'ben'}).allowed);q('control',{profile:'parent/ben',do:'pause',paused:false},'coach')
coach=q('admin',{},'coach')
let config=structuredClone(coach.config);config.worlds[1].reward='🍕';config.strict=false;config.sound=false
q('settings',{revision:config.revision,config},'coach');assert.equal(q('list',{student:'ben'}).available.length,45);assert(!q('list').config.sound)
assert.throws(()=>q('settings',{revision:0,config},'coach'),/Refresh/)
assert.throws(()=>q('complete',{student:'ben',id:'k-1',revision:0,trails:trails('k-1')}),/Restart/)
config=q('admin',{},'coach').config
assert.throws(()=>q('editMission',{id:'k-1',variant:0,revision:config.revision,mission:{start:'a1',items:['h8'],blocks:[],limit:1}},'coach'),/solvable/)
q('editMission',{id:'k-1',variant:0,revision:config.revision,mission:{start:'a1',items:['b2'],blocks:[],limit:1}},'coach')
assert(!('custom' in q('list').config))
assert.equal(q('start',{student:'ben',id:'k-1'}).missions[0].start,'a1')
assert.throws(()=>q('complete',{student:'ben',id:'k-1',revision:config.revision+1,trails:trails('k-1')}),/solved/)
q('editMission',{id:'k-1',variant:0,revision:config.revision+1,reset:true},'coach')
assert.equal(q('start',{student:'ben',id:'k-1'}).missions[0].start,'d4')
config=q('admin',{},'coach').config;config.enabled=false;q('settings',{revision:config.revision,config},'coach')
assert(!q('list').allowed);assert.throws(()=>q('start',{id:'k-1'}),/paused/)
let c={state:{},me:'parent',admin:false,profiles,roster,rules13:{ada:{studio:'Block'}}}
assert(!run(c,{action:'foundations15',op:'list',student:'ada'}).out.allowed)
c.rules13={ada:{Exercise:'Block'}};assert(!run(c,{action:'foundations15',op:'list',student:'ada'}).out.allowed)
console.log('45-stage progression, 90 proofs, admin controls, identity isolation, policy, replay, stale config and failure tests passed')
