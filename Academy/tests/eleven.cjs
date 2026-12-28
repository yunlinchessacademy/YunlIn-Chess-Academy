const assert=require('node:assert/strict'),{run}=require('../studio/core'),{Chess}=require('../public/rules')
let state={},profiles={p:{a:'Ada',b:'Ben'},q:{z:'Z'}},roster={p:'Parent',q:'Family',coach:'Teacher'}
function act(op,q={},me='coach'){
 let c={state:structuredClone(state),profiles,roster,admin:me==='coach',me}
 const r=run(c,{action:'class10',op,revision:state.class10?.revision||0,...q})
 if(r.save)state=c.state
 return r.out
}
const users=['p/a','q/z']
const gr=act('group',{users,name:'Tuesday'}),key=Object.keys(gr.groups)[0]
const lesson={name:'Review',level:'A',chapter:'Week',category:'Homework',published:true,target:'@'+key,steps:[{type:'line',fen:new Chess().fen(),prompt:'Play',hint:'Pawn',feedback:'Try',lines:[['e2e4']]}]}
let a=act('save',{lesson}).library[0].id,b=act('save',{lesson:{...lesson,requires:a}}).library[0].id
for(let op of ['group','bulk','policy','unlock'])assert.throws(()=>act(op,{profile:'p/a',id:b,permissions:{},users,name:'Test'},'p'))
assert.equal(act('list',{student:'b'},'p').lessons.length,0)
assert.throws(()=>act('open',{id:a,student:'b'},'p'))
assert.throws(()=>act('open',{id:b},'q'))
assert.equal(act('list',{},'q').lessons[0].fen,undefined)
act('unlock',{profile:'q/z',id:b});assert(act('open',{id:b},'q').step)
act('unlock',{profile:'q/z',id:b});assert.throws(()=>act('open',{id:b},'q'))
assert.throws(()=>act('save',{id:a,lesson:{...lesson,requires:b}}))
act('answer',{id:a,i:0,round:0,attempts:0,value:'e2e4'},'p')
assert(act('open',{id:b},'p').step)
act('policy',{profile:'p/a',permissions:{Homework:false,engine:false,hints:false}})
assert.throws(()=>act('open',{id:a},'p'))
assert.equal(act('list',{student:'b'},'p').perm.engine,false)
assert.equal(act('list',{},'p').policy,undefined)
act('bulk',{do:'assign',ids:[a,b],target:'p/b'})
assert.throws(()=>act('open',{id:a},'q'))
assert(act('open',{id:a,student:'b'},'p').step)
act('bulk',{do:'archive',ids:[a,b]});assert.equal(act('list',{student:'b'},'p').lessons.length,0)
console.log('11 · roles, groups, assignment, child permissions, unlocks, cycles and archive passed')
