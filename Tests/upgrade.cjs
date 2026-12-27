const assert=require('node:assert/strict'),{run,defaults}=require('../Academy/studio/core')
const roster={a:'Alice',b:'Bob',c:'Carol',d:'Dan',coach:'Coach'}
const profiles={a:{one:'Sam',two:'Tom'},b:{other:'Ben'}}
let state={},time=Date.now()
function call(me,action='sync',opt={}){
 const copy=structuredClone(state)
 const r=run({state:copy,me,admin:me==='coach',roster,profiles},{action,serial:state.serial||0,...opt},time)
 if(r.save)state=copy
 return r.engine||r.out
}
const set=p=>call('coach','config',{config:{...defaults,...state.config,...p}})
set({online:true,timed:true})
const lesson=call('coach','publish',{title:'Mate',goal:'mate',max:1,fen:'7k/8/5KQ1/8/8/8/8/8 w - - 0 1',art:[]}).lessons[0]
assert.throws(()=>call('a','submit',{student:'other',id:lesson.id,moves:['g6g7']}))
assert(call('a','submit',{student:'one',id:lesson.id,moves:['g6g7']}).pass)
assert.equal(call('a','sync',{student:'two'}).lessons[0].score,undefined)
assert(!call('b').participants)
assert.equal(call('a').lessons[0].score.tries,1)
let id=call('a','create',{minutes:5}).room.id
time+=10000
assert.equal(call('b','join',{code:id}).room.clock.w,300000)
assert.throws(()=>call('a','submit',{id:lesson.id,moves:['g6g7']}))
time+=10000
call('a','draw',{id})
call('a','move',{id,move:'e2e4',ply:0})
assert.equal(call('b').room.offer,'theirs')
time+=5000
set({online:false})
assert(call('b','engine'))
assert.equal(call('a').room.clock.b,295000)
time+=500000
assert.equal(call('b').room.clock.b,295000)
set({online:true})
assert.throws(()=>call('a','engine'))
time+=295001
let ended=call('b')
assert(!ended.room&&ended.history[0].timeout)
assert.equal(ended.history[0].result,'1–0')
assert.throws(()=>call('a','tournament',{players:['a','b']}))
assert.throws(()=>call('coach','tournament',{players:['b','b']}))
assert.throws(()=>call('coach','tournament',{players:['b','z']}))
for(let count of [2,3,4]){
 let players=Object.keys(roster).slice(0,count)
 call('coach','tournament',{players,title:'Test'})
 const pairs=new Set()
 while(true){
  const games=state.event.pairs.filter(p=>!p.result)
  assert.equal(games.length,Math.floor(count/2))
  assert.throws(()=>call('coach','round'))
  for(let g of games){
   pairs.add([g.w,g.b].sort().join())
   assert(!call(g.w).room.names)
   assert(!call(g.b).cup.standing.some(x=>Object.values(roster).includes(x.label)))
   assert.equal(call(g.b,'leave',{id:g.room}).room,null)
  }
  const cup=call('coach').cup
  assert.equal(cup.ready,true)
  if(cup.round===cup.total)break
  call('coach','round')
 }
 assert.equal(pairs.size,count*(count-1)/2)
 assert.equal(Object.values(state.event.totals).reduce((a,b)=>a+b,0),pairs.size)
 call('coach','closeEvent')
}
assert.equal(Object.values(state.ratings).reduce((a,b)=>a+b,0),4000)
console.log('V7 family, clock, engine, draw, privacy, round-robin and rating checks passed')
