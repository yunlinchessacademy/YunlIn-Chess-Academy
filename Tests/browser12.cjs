const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),http=require('http')
const session=require('../Academy/api/session')
const form=require('../Academy/studio/enrol').current({})
let mode='user',app=null,errors=[],cookies=0
const server=http.createServer(async(req,res)=>{
 const path=req.url.split('?')[0]
 res.setHeader('Content-Type',path.endsWith('.js')?'application/javascript':path.endsWith('.css')?'text/css':path.endsWith('.webp')?'image/webp':'text/html')
 if(path==='/api/register')return res.end(JSON.stringify({form,ticket:'sample'}))
 if(path==='/api/session'){
 let body='';for await(const b of req)body+=b
 req.body=JSON.parse(body);req.headers.origin=req.headers.origin.replace('http://','https://')
 res.status=n=>{res.statusCode=n;return res};res.json=s=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(s))}
 cookies++;return session(req,res)
 }
 if(path==='/api/desk'){
 let body='';for await(const b of req)body+=b
 const q=JSON.parse(body)
 if(q.op==='apply')app={profile:q.profile,email:'family@example.org',state:'pending',revision:1,at:new Date().toISOString()}
 if(q.op==='decide')app.state=q.state
 res.end(JSON.stringify(mode==='user'?{form,app,email:'family@example.org',children:[]}:{form,admin:true,apps:{test:app},waiting:[],children:[],templates:{},log:[],queue:[],settings:{}}));return
 }
 if(path==='/api/studio'){res.statusCode=403;return res.end('{}')}
 if(path==='/config.js')return res.end('window.YCA={url:"https://test.supabase.co",key:"sb_publishable_example"}')
 const file=__dirname+'/../Academy/public'+(path==='/'?'/index.html':path)
 if(fs.existsSync(file))return res.end(fs.readFileSync(file))
 res.statusCode=404;res.end()
})
async function main(){
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const url='http://127.0.0.1:'+server.address().port
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
 try{
 const ctx=await b.newContext({viewport:{width:390,height:844}})
 ctx.on('page',p=>{p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});p.on('dialog',d=>d.accept())})
 await ctx.route('https://test.supabase.co/**',r=>{
 const u=r.request().url(),user={email:'family@example.org',email_confirmed_at:'yesterday'},access_token='fake.'+Buffer.from(JSON.stringify({...user,exp:Math.ceil(Date.now()/1000)+3600})).toString('base64url')+'.test'
 if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'POST,GET,OPTIONS','Access-Control-Allow-Headers':'authorization,apikey,content-type'}})
 r.fulfill({json:u.includes('token?')?{access_token,refresh_token:'fake-test',user}:u.includes('yca_role')?(mode==='user'?'guest':'admin'):null,headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'}})
 })
 const p=await ctx.newPage();p.setDefaultTimeout(3500)
 await p.goto(url);await p.evaluate(()=>localStorage.ycalang='en')
 await p.goto(url+'/?from=test#register')
 await p.waitForSelector('#agree-photo')
 assert.equal(await p.locator('input[type=checkbox][required]').count(),7)
 assert.equal(await p.locator('input[type=checkbox]:checked').count(),0)
 await p.goto(url+'/?a#signin')
 await p.fill('[name=email]','family@example.org');await p.fill('[name=password]','fictional1234')
 await p.click('dialog form button:not([type=button])');await p.waitForSelector('#guardian')
 await p.click('[data-act=add]')
 for(const [k,v] of Object.entries({guardian:'Test',phone:'0911222333',relationship:'Parent',name0:'One',name1:'Two',grade0:'G2',grade1:'G3'}))await p.fill('#'+k,v)
 for(const r of form.rules)await p.check('#agree-'+r.id);await p.click('form button.gold')
 await p.waitForSelector('text=Waiting for coach approval');assert.equal(app.profile.children.length,2)
 assert(!await p.evaluate(()=>JSON.stringify(localStorage).includes('fake-test')))
 const p2=await ctx.newPage();p2.setDefaultTimeout(4000)
 await p2.goto(url+'/classroom.html#lessons');await p2.waitForSelector('text=Waiting for coach approval')
 assert(cookies>=2)
 mode='admin';await p2.reload();await p2.click('#rows summary')
 await p2.click('[data-act="decide:test:approved"]');await p2.waitForSelector('text=Test · approved')
 for(let k of ['Rules','Messages','History','Settings']){await p2.click('[data-act="tab:'+k+'"]');await p2.waitForSelector('h1');assert(await p2.evaluate(()=>document.body.scrollWidth<=innerWidth))}
 await p2.click('#out');await p.waitForURL(url+'/')
 assert.deepEqual(errors,[]);console.log('Browser pass · registration validation, login cookie, siblings, cross-tab redirect, approval, 390px navigation, logout')
 }catch(e){for(const p of b.contexts()[0].pages())console.log(p.url(),(await p.locator('body').innerText()).slice(0,400));throw e}finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close())
