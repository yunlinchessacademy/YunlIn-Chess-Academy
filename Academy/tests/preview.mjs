import fs from 'node:fs'
import assert from 'node:assert/strict'
const code=fs.readFileSync('../Yunlin_Shop_Preview.html','utf8').split('<script>')[1].split('</script>')[0]
const store=new Map(),nodes={},dom={body:{classList:{add(){},remove(){}}},documentElement:{},querySelector(key){return nodes[key]??={style:{}}}}
const execute=new Function('document','window','localStorage','location','assert','alert','confirm','setTimeout',code+`
return (async()=>{
assert(main.innerHTML.includes('data:image/webp;base64,'))
await editor()
assert(main.innerHTML.includes('Page design'))
assert($('iframe').srcdoc.includes('Checkmate workbook'));lang='zh'
assert.deepEqual(audit(doc).warnings,[])
selectPage(1,'Page design')
change(()=>page().style={...doc.theme,paper:'#ccddff'})
assert($('iframe').srcdoc.includes('#ccddff'))
assert(!site(doc,'home').includes('#ccddff'))
update('page','menu','no')
assert(!site(doc,'home').includes('href="#/classes">課程'))
await commit('save')
assert.equal(currentLive().pages[1].menu,'yes')
await commit('publish')
assert.equal(currentLive().pages[1].menu,'no')
assert.equal(historyList.length,2)
})()`)
await execute(dom,{addEventListener(){}},{setItem:(k,v)=>store.set(k,v),getItem:k=>store.get(k)},{hash:'#/shop'},assert,assert.fail,()=>true,()=>0)
console.log("Preview passed. Embedded assets, separate theme, menu, draft, publish and history.")
