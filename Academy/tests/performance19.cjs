const assert=require('node:assert/strict'),front=require('../api/front19'),guard=require('../studio/limit19'),g=require('../studio/access18'),{run}=require('../studio/core')
let hits=0
process.env.SUPABASE_PUBLISHABLE_KEY='sb_publishable_test'
process.env.SUPABASE_URL='https://test.supabase.co'
global.fetch=async(url,opts)=>{
 assert.equal(url,'https://test.supabase.co/rest/v1/rpc/yca_site')
 assert.deepEqual(Object.keys(opts.headers),['apikey','Content-Type'])
 hits++
 await new Promise(r=>setTimeout(r,4))
 return Response.json({theme:{},pages:[{audience:'members',blocks:[{image:'never-public'}]},{blocks:[{audience:'hidden',image:'private'},{image:'data:image/webp;base64,YWJj',imageSizes19:{320:'data:image/webp;base64,YWJk'}}]}]})
}
async function visit(query={},method='GET'){
 const r={code:200,headers:{},status(n){this.code=n;return this},setHeader(k,v){this.headers[k]=v},end(b){this.body=b},json(b){this.body=b}}
 await front({method,query,headers:{authorization:'Bearer never-forward',cookie:'private'}},r)
 return r
}
;(async()=>{
 let data
 for(const count of [50,100,250,500]){
 const group=await Promise.all(Array.from({length:count},()=>visit()))
 assert(group.every(r=>r.code===200&&r.headers['Vercel-CDN-Cache-Control']))
 data=group[0].body
 }
 assert.equal(hits,1)
 assert.equal(data.pages.length,1);assert.equal(data.pages[0].blocks.length,1)
 assert.equal((await visit()).headers['X-Academy-Load'],'light')
 const img=data.pages[0].blocks[0];assert(!JSON.stringify(data).includes('base64'))
 for(const [url,expected] of [[img.image,'abc'],[img.imageSizes19[320],'abd']]){
 const res=await visit({image:url.split('=')[1]});assert.equal(res.body.toString(),expected)
 }
 assert.equal((await visit({image:'wrong'})).code,400)
 assert.equal((await visit({image:'0'.repeat(64)})).code,404)
 assert.equal((await visit({},'POST')).code,405)
 let r=await visit()
 const req={headers:{'x-vercel-forwarded-for':'test'}}
 assert(!guard(req,r,'limit',1));assert(guard(req,r,'limit',1));assert.equal(r.code,429)
 const ctx={me:'me',admin:false,roster:{me:'family'},profiles:{me:{s:'S'}},access18:{},state:{},rules13:{}},q={action:'learn16',op:'overview19',student:'s'}
 g.policy(ctx,q);const progress=run(ctx,q).out;assert.equal(progress.total,800);assert.equal(progress.next,'king/01/01')
 ctx.access18.global={progress:{mode:'hidden'}};g.policy(ctx,q);assert.throws(()=>run(ctx,q))
 console.log('19 · mocked guest requests 50/100/250/500, one source read, image extraction, header isolation, request throttling and authorised resume passed')
})().catch(e=>{console.error(e);process.exitCode=1})
