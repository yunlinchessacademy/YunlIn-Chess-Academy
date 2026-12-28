const assert=require('node:assert/strict'),{run}=require('../studio/core'),{Chess}=require('../public/rules')
let state={},profiles={kid:{a:'Ada',b:'Ben'}},roster={coach:'Teacher',kid:'Family'}
function call(op,args={},me='kid'){
 let ctx={me,admin:me==='coach',state:structuredClone(state),profiles,roster}
 let result=run(ctx,{action:'class10',op,...args})
 if(result.save)state=ctx.state
 return result.out
}
let line={type:'line',prompt:'Open',feedback:'Try again',hint:'Centre',fen:new Chess().fen(),lines:[['e2e4','e7e5','g1f3'],['d2d4','d7d5','c2c4']]}
let lesson={name:'Opening',category:'Exercise',target:'kid/a',level:'A',chapter:'1',published:true,steps:[line,{...line,type:'arrows',answer:['f1b5']},{...line,type:'squares',answer:['a2','b2']},{...line,type:'choice',options:['A','B'],correct:1},{...line,type:'mate',reply:'none',limit:1,fen:'7k/8/5KQ1/8/8/8/8/8 w - - 0 1'}]}
const save=(v,revision=0)=>call('save',{lesson:v,revision},'coach')
assert.throws(()=>call('save',{lesson,revision:0}))
assert.throws(()=>save({...lesson,steps:[{...line,lines:[['e2e5']]}]}))
const id=save(lesson).library[0].id
assert.throws(()=>save(lesson))
assert.equal(call('list',{student:'b'}).lessons.length,0)
assert.throws(()=>call('open',{id,student:'b'}))
let x=call('open',{id})
assert(!JSON.stringify(x).includes('e7e5'))
const answer=(value,op='answer')=>x=call(op,{id,value,attempts:x.progress.attempts,i:x.progress.i,round:x.progress.round})
assert.throws(()=>call('answer',{id,i:1,attempts:0,round:0,value:'g1f3'}))
assert.equal(answer('a2a3').ok,false)
assert.deepEqual(answer('e2e4').played,['e2e4','e7e5'])
assert.equal(call('open',{id}).progress.trail.length,2)
assert.equal(answer('g1f3').step.type,'arrows')
assert(!answer(['b5f1']).ok)
assert(answer(['f1b5']).ok)
assert(answer(['b2','a2']).ok)
assert(answer(1).ok)
assert.equal(answer('g6g7').progress.best,2)
answer(null,'again')
assert.equal(answer('d2d4').played[1],'d7d5')
assert.equal(answer('c2c4').progress.i,1)
assert.throws(()=>call('save',{id,lesson,revision:1},'coach'))
state.plan={mode:'assessment'}
assert.throws(()=>answer(null,'hint'))
state.config={study:false}
assert.throws(()=>call('open',{id}))
assert.equal(call('list').lessons.length,0)
console.log('Studio 10 passed · roles, siblings, legal lines, automatic replies, retry, progress, step locks, arrows, circles, choices, mate, assessment')
