import fs from 'node:fs'
import assert from 'node:assert/strict'
const read=k=>fs.readFileSync('../Database/'+k+'.sql','utf8')
const upgrade=read('B-Upgrade_5_to_6')
assert.equal(read('A-Rehearse'),upgrade.replace('commit;',read('C-Verify')+'\nrollback;'))
assert(read('Fresh_Installation').includes(upgrade.replace('begin;','').replace('commit;','')))
assert(!read('D-Staging-Test').includes('commit;'))
assert(upgrade.includes("l.body->>'release'='Shared'"))
assert(upgrade.includes('revoke all on function public.yca_manage_v5_internal'))
assert(upgrade.includes('yca.v6_changes'))
console.log('SQL file consistency passed. This does not execute PostgreSQL.')
