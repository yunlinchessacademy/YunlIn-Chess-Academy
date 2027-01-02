import {gunzipSync} from 'node:zlib'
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

// Only fingerprint static release assets. Keep runtime config and HTML revalidating.
import {createHash} from 'node:crypto'
fs.mkdirSync('dist/static17',{recursive:true})
const map19={}
const src20=n=>fs.readFileSync('public/'+n,'utf8')
fs.writeFileSync('dist/board20.js',';(()=>{\n'+src20('rules.js')+'\n'+src20('pieces10.js')+'\nconst bank='+src20('puzzles20.json')+',css20='+JSON.stringify(src20('board20.css'))+';\n'+src20('game20.js')+'\n})();')
execFileSync(process.execPath,['tests/challenge20.cjs'],{stdio:'inherit',env:{}})

fs.writeFileSync('dist/defence202.js',gunzipSync(fs.readFileSync('studio/engine.gz')))
execFileSync(process.execPath,['tests/real202.cjs'],{stdio:'inherit',env:{}})
for(const name of ['defence202.js','board20.js','logo.webp','play.webp','crest19.svg','slow191.svg','quick191.svg','calm191.svg',...[320,640,1024,1402].flatMap(n=>['scene'+n+'.webp','scene'+n+'.avif'])]){
 const bytes=fs.readFileSync('dist/'+name)
 const url='/static17/'+createHash('sha256').update(bytes).digest('hex').slice(0,20)+'-'+name
 fs.writeFileSync('dist'+url,bytes);map19[name]=url
}
fs.appendFileSync('dist/config.js',';window.static19='+JSON.stringify(map19))
for(const file of fs.readdirSync('dist').filter(s=>s.endsWith('.html'))){
 const path='dist/'+file
 const html=fs.readFileSync(path,'utf8').replace(/\b(src|href)=(["'])\/?([\w.-]+\.(?:js|css|webp|svg))(?:\?[^"']*)?\2/g,(all,attr,quote,name)=>{
  if(name==='config.js')return all
  const data=fs.readFileSync('dist/'+name)
  const asset='/static17/'+createHash('sha256').update(data).digest('hex').slice(0,20)+'-'+name
  fs.writeFileSync('dist'+asset,data)
  return attr+'='+quote+asset+quote
 })
 fs.writeFileSync(path,html)
}
execFileSync(process.execPath,['tests/traffic17.cjs'],{stdio:'inherit',env:{}})
console.log('17 · My Academy and versioned public assets ready')
execFileSync(process.execPath,['tests/access18.cjs'],{stdio:'inherit',env:{}})
execFileSync(process.execPath,['tests/performance19.cjs'],{stdio:'inherit',env:{}})
execFileSync(process.execPath,['tests/design19.cjs'],{stdio:'inherit',env:{}})
execFileSync(process.execPath,['tests/daily201.cjs'],{stdio:'inherit',env:{}})
console.log('20.3 · Academy release checks complete')
