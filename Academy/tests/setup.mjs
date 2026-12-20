import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const read=p=>fs.readFileSync(p,'utf8')
const box={select(){},focus(){},scrollIntoView(){}}
let copied
let env={confirm:()=>true,document:{getElementById:()=>box},navigator:{clipboard:{writeText:v=>copied=v}}}
vm.runInNewContext(read('../Update_5.html').split('<script>')[1].split('</script>')[0],env)
for(const [i,n] of ['A-Rehearse','B-Install','C-Verify'].entries()){
 await env.copySQL(i)
 assert.equal(copied,read('../Database/'+n+'.sql'))
 if(i===0)assert(!copied.includes('commit;')&&copied.includes('rollback;'))
}
for(let file of ['coach.html','app.js']){
 let js=read('public/'+file)
 new vm.Script(read('public/auth.js')+'\n'+(file.endsWith('html')?js.split('<script>')[1].split('</script>')[0]:js))
}
console.log('Setup helper matches A/B/C. Combined website scripts compile.')
