const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict')
const read=f=>fs.readFileSync(f,'utf8')
const dom={},timers=[],all=[],events={}
function element(tag){
 const n={tag,children:[],style:{},classList:{remove(){},toggle(){},add(){}},setAttribute(k,v){this[k]=v},querySelector:find,append(c){this.children.push(c)},prepend(){},get lastChild(){return find('.board19')},get firstChild(){return this.children[0]||find('child')},showModal(){this.open=true},close(){this.open=false},remove(){this.removed=true},addEventListener(){}}
 all.push(n);return n
}
function find(k){return dom[k]??=element(k)}
const env={localStorage:{ycalang:'en'},sessionStorage:{},HTMLDialogElement:class{},matchMedia:()=>({matches:false}),document:{querySelector:find,createElement:element,body:find('body'),getElementById:k=>k==='intro19'?null:find(k),documentElement:find('html'),addEventListener(){}},location:{hash:''},console,navigator:{},performance:{getEntriesByType:()=>[]},addEventListener(k,f){events[k]=f},setTimeout(f,n){timers.push([f,n])},clearTimeout(){},TextEncoder,structuredClone,URLSearchParams,scrollTo(){},alert:assert.fail,confirm:()=>true}
env.window=env
const ctx=vm.createContext(env)
const execute=src=>vm.runInContext(src,ctx)
if(process.argv[2])execute(read(process.argv[2]))
else{
 execute('const cfg={},getSession=()=>null;')
 execute(read('public/start20.js'));execute(read('public/design19.js'))
 execute(read('public/app.js').split('\nboot()')[0])
 execute('showSite(starter())')
 assert(find('main').innerHTML.includes('scene320.avif'))
 assert(find('main').innerHTML.includes('scene640.webp'))
}
assert(find('main').innerHTML.includes('Think. Plan.'))
const dialog=all.find(x=>x.open)
assert(dialog.innerHTML.includes('Welcome to Yunlin'))
assert(timers.find(t=>t[1]===5000))
find('button').onclick();assert(dialog.removed)
assert(find('.grid6').children.some(x=>x.id==='challenge20'))
const before=find('.grid6').children.length
execute("mount20(main,{demo19:'Hide'},false);mount20(main,{},true)")
assert.equal(before,find('.grid6').children.length)
execute("lang='zh';showSite(starter())")
assert(find('main').innerHTML.includes('體驗課'))
assert.equal(all.filter(x=>x.open).length,0)
execute("doc=starter();tab='Appearance'")
assert(execute("panel()").includes('Performance centre'))
assert(execute("panel()").includes('Restore recommended layout'))
assert(execute("panel()").includes('Crest speed'))
assert(execute("site(starter())").includes('split191 regular standard balanced'))
assert(execute("doc.theme.position191='Left';doc.theme.photo191='Small';site(doc)").includes('reverse split191 small'))
assert(execute("doc.theme.skin19='Original';!site(doc).includes('split191')"))
execute("greeting19({seconds191:'6'},true)")
assert(timers.some(t=>t[1]===6000))
execute("greeting19({seconds191:'999'},true)")
assert(timers.some(t=>t[1]===10000))
assert(execute("low19({load19:'Light'})"))
assert(!execute("low19({load19:'Full'})"))
execute("doc.theme.service19='Maintenance';showSite(doc)")
assert(find('.grid6').textContent.includes('網站更新中'))
if(process.argv[2]){
 execute('member19()')
 const html=find('main').firstChild.srcdoc
 assert(html.includes('sample@example.org'))
 const member=html.split('<script>')[1].split('</script>')[0]
 vm.runInNewContext(member,{...env,location:{hash:''}})
 assert(find('page').innerHTML.includes('Mia'))
}
console.log('19 · simulated DOM, welcome duration and dismissal, knight puzzle, language, editor and maintenance passed')
