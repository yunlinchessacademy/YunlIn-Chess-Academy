module.exports=async (payload,daily=false)=>{
 const {SUPABASE_URL:url,SUPABASE_PUBLISHABLE_KEY:apikey,CHALLENGE_STATS_KEY:secret}=process.env
 if(!secret)throw Error()
 const r=await fetch(url.replace(/\/$/,'')+'/rest/v1/rpc/'+(daily?'yca_daily201':'yca_count20'),{method:'POST',headers:{apikey,'Content-Type':'application/json'},body:JSON.stringify({secret,payload}),signal:AbortSignal.timeout(3500)})
 if(!r.ok)throw Error()
 return r.json()
}
