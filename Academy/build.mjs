import './tests/v6.mjs'
import './tests/manage.mjs'
import './tests/check.mjs'
import fs from 'node:fs'
const {SUPABASE_URL:url,SUPABASE_PUBLISHABLE_KEY:key}=process.env
if(!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url||'')||!/^sb_publishable_[a-zA-Z0-9_-]+$/.test(key||''))throw Error("Check SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY in Vercel. Only sb_publishable_ keys are accepted.")
fs.mkdirSync('dist',{recursive:true})
fs.cpSync('public','dist',{recursive:true})
fs.writeFileSync('dist/config.js','window.YCA='+JSON.stringify({url:url.replace(/\/$/,''),key}))
