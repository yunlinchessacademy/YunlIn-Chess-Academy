import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const html=fs.readFileSync('../Yunlin_Practice_5.html','utf8'),dom={}
assert(!html.includes('src="auth.js"'))
const context=vm.createContext({window:{addEventListener(){}},document:{addEventListener(){},querySelector:k=>dom[k]??={}},structuredClone})
for(const s of html.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(s[1],context)
assert(dom['.body'].innerHTML.includes('NT$600 outstanding'))
assert(dom['aside'].innerHTML.includes('Family access'))
console.log('Practice copy opens with sample balances.')
