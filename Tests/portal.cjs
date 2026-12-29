const vm=require('node:vm'),fs=require('fs'),assert=require('node:assert/strict')
const n=require('../Academy/studio/nine')
const c={id:'A',uid:'U',name:'Amy <script>',summary:{used:8,left:0,due:0},rev:1,active:true}
let admin=true
const s={settings:n.defaults,config:1,register:2,children:[{...c,meta:{}}],doc:{},records:[],now:new Date().toISOString()}
const elements={},ctx=vm.createContext({setInterval(){},setTimeout(){},location:{},window:{addEventListener(){}},sessionStorage:{getItem(){return null}},document:{addEventListener(){},getElementById(k){return elements[k]??={}}}})
for(const f of ['auth','family'])vm.runInContext(fs.readFileSync(__dirname+'/../Academy/public/'+f+'.js','utf8'),ctx)
async function test(){
 await new Promise(setImmediate)
 ctx.fake=(_,q)=>n.state({...s,admin},q?.sid?c:null,{})
 vm.runInContext('call=fake',ctx)
 await ctx.home()
 assert.match(elements.rows.innerHTML,/Amy &#60;script/)
 await ctx.openChild('A')
 assert.match(elements.view.innerHTML,/Approve/)
 await ctx.click('options')
 assert.match(elements.view.innerHTML,/Payment recorded/)
 admin=false
 await ctx.click('members')
 await ctx.openChild('A')
 assert.match(elements.view.innerHTML,/Renew 我要續課/)
 assert(!elements.view.innerHTML.includes('Approve'))
 console.log('Simulated admin, parent, bilingual and escaping checks passed')
}
test().catch(e=>{console.error(e);process.exit(1)})
