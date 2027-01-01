'use strict'
const {chromium}=require('playwright'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{run}=require('../studio/core'),F=require('../public/foundations-rules')
let state={},profiles={family:{ada:'Ada',ben:'Ben'}},roster={family:'Family'}
const publicDir=path.resolve(__dirname,'../public')
const server=http.createServer(async(req,res)=>{
 const json=(x,status=200)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(x))}
 if(req.url==='/api/session'){let q='';for await(const b of req)q+=b;const j=JSON.parse(q);return json({id:j.id||'family',email:'mock@example.test',access_token:'test-'+j.id,expires:Date.now()+900000})}
 if(req.url==='/api/studio'){try{let q='';for await(const b of req)q+=b;const j=JSON.parse(q),me=req.headers.authorization.slice(12),ctx={state:structuredClone(state),me,admin:me==='coach',profiles,roster,rules13:{}};const r=run(ctx,j);if(r.save)state=ctx.state;return json(r.out)}catch(e){return json({error:e.message},409)}}
 if(req.url==='/config.js'){res.setHeader('Content-Type','application/javascript');return res.end('window.YCA={url:"https://test.supabase.co",key:"sb_publishable_test"}')}
 const f=path.join(publicDir,req.url.split('?')[0]);if(!f.startsWith(publicDir)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end()}
 const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.webp':'image/webp'}
 res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream')
 res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; connect-src 'self' https://*.supabase.co; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'")
 fs.createReadStream(f).pipe(res)
})
;(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']})
 const failures=[]
 async function pageFor(who,viewport){const ctx=await browser.newContext({viewport});await ctx.addInitScript(who=>{localStorage.setItem('academy12',JSON.stringify({id:who,email:'mock@example.test'}));localStorage.setItem('activity12',Date.now());window.pops=0;const old=AudioContext.prototype.createOscillator;AudioContext.prototype.createOscillator=function(){window.pops++;return old.call(this)}},who);const p=await ctx.newPage();p.on('pageerror',e=>failures.push(e.message));await p.goto('http://127.0.0.1:'+server.address().port+'/foundations.html');return p}
 const student=await pageFor('family',{width:1280,height:900})
 await student.getByRole('heading',{name:'Chess Foundations',exact:true}).waitFor()
 assert(await student.getByRole('button',{name:'Pizza Express stage 1 locked'}).isDisabled())
 await student.getByRole('button',{name:'Royal Adventure stage 1',exact:true}).click()
 await student.locator('#board .sq').first().waitFor()
 assert.equal(await student.locator('#board .sq').count(),64)
 assert.equal(await student.locator('#board .sq').first().evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(255, 242, 211)')
 assert.equal(await student.locator('#board .sq.dark').first().evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(82, 129, 108)')
 await student.locator('[data-s="a8"]').click();await student.getByText('Try another square.').waitFor()
 await student.locator('[data-s="e4"]').click();await student.getByText('Great job! Mission complete.').waitFor()
 assert.equal(await student.evaluate(()=>window.pops),1)
 await student.getByRole('button',{name:'Next mission',exact:true}).click()
 await student.locator('[data-s="d4"]').click();await student.getByRole('button',{name:'Save stage'}).click()
 await student.getByRole('heading',{name:'Stage complete!'}).waitFor()
 await student.getByRole('button',{name:'Learning path',exact:true}).last().click()
 assert(await student.getByRole('button',{name:'Royal Adventure stage 1 completed'}).isEnabled())
 assert(await student.getByRole('button',{name:'Royal Adventure stage 2',exact:true}).isEnabled())
 assert(await student.getByRole('button',{name:'Pizza Express stage 1 locked'}).isDisabled())
 await student.getByRole('button',{name:'Achievements',exact:true}).click();await student.getByRole('heading',{name:'Your achievements'}).waitFor()
 await student.reload();await student.getByRole('button',{name:'Royal Adventure stage 1 completed'}).waitFor()
 const mobile=await pageFor('family',{width:390,height:844})
 await mobile.getByRole('button',{name:'Royal Adventure stage 2',exact:true}).click()
 await mobile.locator('#board').waitFor()
 assert(await mobile.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth))
 const bb=await mobile.locator('#board').boundingBox();assert(Math.abs(bb.width-bb.height)<2)
 await mobile.screenshot({path:'/tmp/foundations-mobile.png',fullPage:true})
 const teacher=await pageFor('coach',{width:1280,height:900})
 await teacher.getByRole('heading',{name:'Chess Foundations · Coach controls'}).waitFor()
 await teacher.getByRole('button',{name:'Manage',exact:true}).first().click()
 await teacher.getByRole('button',{name:'Pause learning'}).click()
 await teacher.getByRole('button',{name:'Resume learning'}).waitFor()
 await teacher.getByRole('button',{name:'Resume learning'}).click()
 await teacher.getByRole('button',{name:'Learning settings'}).click();await teacher.getByLabel('Collecting sounds').uncheck();await teacher.getByRole('button',{name:'Save all settings'}).click();await teacher.getByText('Settings saved.').waitFor()
 await teacher.getByRole('button',{name:'Stage library',exact:true}).click();await teacher.getByRole('heading',{name:'Edit a mission'}).waitFor()
 await teacher.getByLabel('Moving piece square').fill('a1');await teacher.getByLabel('Collectible squares').fill('b2');await teacher.getByRole('button',{name:'Save mission'}).click();await teacher.getByText('Mission saved. Existing student achievements are retained.').waitFor()
 await teacher.getByRole('button',{name:'Preview stage'}).click();await teacher.locator('[data-s="a1"].selected').waitFor()
 await teacher.locator('[data-s="b2"]').click();assert.equal(await teacher.evaluate(()=>window.pops),0)
 await teacher.getByRole('button',{name:'Learning path',exact:true}).last().click()
 await teacher.getByRole('button',{name:'Exit coach preview',exact:true}).click();await teacher.getByRole('heading',{name:'Chess Foundations · Coach controls'}).waitFor()
 await teacher.screenshot({path:'/tmp/foundations-coach.png',fullPage:true})
 assert.deepEqual(failures,[])
 console.log('Browser: 64 squares; original colors; illegal move; sound pop; 2 missions; release stage; reload; achievements; mobile; coach pause/resume; settings; edit/preview; mute; no page errors.')
 await browser.close()
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{server.close();setTimeout(()=>process.exit(process.exitCode||0),100)})
