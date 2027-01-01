const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict')
const context=vm.createContext({});context.window=context
for(const name of ['rules','pieces10','foundations-rules'])vm.runInContext(fs.readFileSync('public/'+name+'.js','utf8'),context)
const F=context.Foundations, seen=new Set()
for(const id of F.ids){
 const {world,stage}=F.parse(id)
 for(const v of [0,1]){
  const m=F.make(world,stage,v)
  assert(F.verify(m,F.solve(m)))
  const signature=m.fen||[m.piece,m.start,...m.items.slice().sort()].join(',')
  assert(!seen.has(signature),signature);seen.add(signature)
 }
}
assert.equal(seen.size,90)
const script=fs.readFileSync('public/coach.html','utf8').split('<script>')[1].split('</script>')[0].split('document.addEventListener')[0]
new Function('document','assert',script+`
data=seed();let saved;save=d=>saved=d;
modal=(title,fields,cb)=>{let form={name:'Local test',date:today};for(let s of data.students.slice(0,3))form[s.id]=true;cb(form,data)};createEvent();assert.equal(saved.events[0].games.length,3)
`)({querySelector:()=>({})},assert)
console.log('Classic script loading · 90 distinct missions solved and local tournament creation passed')
