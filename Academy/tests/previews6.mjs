import fs from 'node:fs'
import assert from 'node:assert/strict'
import vm from 'node:vm'
for(let k of ['Practice','Studio']){
let dom={},ctx=vm.createContext({window:{addEventListener(){},scrollTo(){}},document:{addEventListener(){},documentElement:{},body:{classList:{add(){}}},querySelector:q=>dom[q]??={style:{}}},location:{hash:''},URLSearchParams,TextEncoder,localStorage:{},structuredClone,setTimeout,clearTimeout})
for(let m of fs.readFileSync('../'+k+'_6.html','utf8').matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],ctx)
await new Promise(r=>setTimeout(r,20))
if(k==='Practice')assert(dom['.body'].innerHTML.includes('NT$600 outstanding'))
else assert(dom.main.innerHTML.includes('Templates')&&dom.iframe.srcdoc.includes('grid6'))
console.log(k+' offline startup passed')
}
