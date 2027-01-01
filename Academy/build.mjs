import './tests/v6.mjs'
import './tests/manage.mjs'
import './tests/check.mjs'
import {execFileSync} from 'node:child_process'
execFileSync(process.execPath,['tests/nine.mjs'],{stdio:'inherit',env:{}})
for(const t of ['office14','member13','eleven','health','desk12','session12','enrol121'])execFileSync(process.execPath,['tests/'+t+'.cjs'],{stdio:'inherit',env:{}})
execFileSync(process.execPath,['tests/foundations15.cjs'],{stdio:'inherit',env:{}})
execFileSync(process.execPath,['tests/dom-foundations15.cjs'],{stdio:'inherit',env:{}})
execFileSync(process.execPath,['tests/api-foundations15.cjs'],{stdio:'inherit',env:{}})
execFileSync(process.execPath,['tests/classic15.cjs'],{stdio:'inherit',env:{}})
import fs from 'node:fs'
const {SUPABASE_URL:url,SUPABASE_PUBLISHABLE_KEY:key}=process.env
if(!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url||'')||!/^sb_publishable_[a-zA-Z0-9_-]+$/.test(key||''))throw Error("Check SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY in Vercel. Only sb_publishable_ keys are accepted.")
for (const name of ['api/health.js','public/classroom.html','public/classroom.js','public/classroom.css','public/course10.js','public/pieces10.js','tests/class10.cjs','public/family.html','public/family.js','public/archive.js','api/nine.js','api/renew.js','api/link.js','studio/nine.js']) fs.accessSync(name)
for(const file of ['api/session.js','api/register.js','studio/enrol.js','api/desk.js','studio/desk.js','public/desk.js','public/desk.html']) fs.accessSync(file)
for(const dir of ['public','api','studio'])for(const f of fs.readdirSync(dir))if(f.endsWith('.js'))execFileSync(process.execPath,['--check',dir+'/'+f])
fs.mkdirSync('dist',{recursive:true})
fs.cpSync('public','dist',{recursive:true})
fs.writeFileSync('dist/config.js','window.YCA='+JSON.stringify({url:url.replace(/\/$/,''),key}))

execFileSync(process.execPath,['tests/class10.cjs'],{stdio:'inherit',env:{}})
// Do not publish a partial Studio upload.
for(const [file,signature] of Object.entries({'public/play.js':'Ready · 9.0','public/chess.html':'teach.js','public/studio.js':'segment8','public/teach.js':'builder8','api/studio.js':'segment8','studio/core.js':'teaching,aiAllowed'})){
 if(!fs.readFileSync(file,'utf8').includes(signature))throw Error('Missing Studio 8 file: Academy/'+file)
}
const packed=fs.readFileSync('api/studio.js','utf8').match(/const packedEngine='([^']+)'/)
if(!packed||!Buffer.from(packed[1],'base64').equals(fs.readFileSync('studio/engine.gz')))throw Error('Incomplete Stockfish engine')
const page=fs.readFileSync('dist/chess.html','utf8')
fs.writeFileSync('dist/chess.html',page.replaceAll('.js"','.js?v=16-20270101"'))
console.log('YUNLIN ACADEMY 16 · verified server, board and Stockfish bundle')

execFileSync(process.execPath,['tests/audit16.cjs'],{stdio:'inherit',env:{}})

execFileSync(process.execPath,['tests/api16.cjs'],{stdio:'inherit',env:{}})
fs.writeFileSync('dist/foundations.html','<!doctype html><meta http-equiv="refresh" content="0;url=/learn"><a href="/learn">Learn chess</a>')
console.log('16 · course release checks complete')
