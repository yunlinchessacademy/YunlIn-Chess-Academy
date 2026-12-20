import fs from 'node:fs'
import assert from 'node:assert/strict'
import vm from 'node:vm'
const read=p=>fs.readFileSync(p,'utf8')
const markup=read('../Copy_Setup.html')
let copied='',fields={}
const ctx=vm.createContext({confirm:()=>true,document:{getElementById:id=>fields[id]??={value:'',focus(){},select(){},scrollIntoView(){},reportValidity(){return true}}},navigator:{clipboard:{writeText:x=>{copied=x}}}})
vm.runInContext(markup.split('<script>')[1].split('</script>')[0],ctx)
for(const [mode,shown] of [['new','fresh'],['old','old'],['v2','upgrade']]){
 fields.mode.value=mode
 ctx.changeMode()
 for(const key of ['fresh','old','upgrade'])assert.equal(fields[key].hidden,key!==shown)
}
vm.runInContext("by('mail').value='teacher@example.org'",ctx)
for(const name of fs.readdirSync('setup')){
 await ctx.copyText(name.slice(0,2))
 assert.equal(copied,read('setup/'+name).replace('YOUR-EMAIL-HERE','teacher@example.org'))
}
for(const js of [read('public/app.js'),read('public/coach.html').split('<script>')[1].split('</script>')[0]])new vm.Script(read('public/auth.js')+'\n'+js)
console.log('Passed setup routes, copied scripts, email substitution and combined script syntax.')
