'use strict'
let nextBoard9=null,saveTimer9,saveChain9=Promise.resolve(),label9
async function cloud9(q){
 const token=await access()
 if(!token)throw Error('Sign in again')
 const r=await fetch('/api/nine',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(q)})
 let x=await r.json();if(!r.ok)throw Error(x.error||'Retry');return x
}
function eligible9(){return !sim&&profile&&page==='free'&&!data.room?.joined&&data.teaching?.mode!=='assessment'&&data.config.mode!=='class'}
function capture9(){
 return {sid:profile,file:{name:'Recent practice',fen:start,moves:stack.map(m=>m.san),art:structuredClone(art)}}
}
function queue9(){
 if(!eligible9())return
 clearTimeout(saveTimer9);nextBoard9=capture9()
 if(label9)label9.textContent=tr('Saving…','儲存中…')
 saveTimer9=setTimeout(flush9,900)
}
function flush9(){
 if(!nextBoard9)return
 let q=nextBoard9;nextBoard9=null
 saveChain9=saveChain9.then(async()=>{
 try{
 const x=await cloud9({action:'get',sid:q.sid})
 await cloud9({...q,rev:x.rev,action:'autosave'})
 if(label9&&q.sid===profile&&!nextBoard9)label9.textContent=tr('Practice saved','練習已儲存')
 }catch(e){if(label9)label9.textContent=tr('Unsaved · ','未儲存 · ')+e.message}
 })
}
function archive9(p){
 if(!eligible9())return
 let sid=profile
 label9=node('small',p,tr('Practice autosaves after moves','走棋後自動儲存'))
 let box=group(p,tr('My saved boards','我的棋盤')),name=node('input',box)
 name.placeholder=tr('Game or study title','名稱');name.maxLength=80
 let note=node('textarea',box);note.placeholder=tr('Notes or analysis','分析筆記');note.maxLength=1500
 let list=node('div',box)
 async function load(kind){
 try{
 let q=capture9();q.file.name=name.value.trim()||kind||'Practice';q.file.note=note.value
 flush9();await saveChain9
 let x=await cloud9({action:'get',sid})
 if(kind){await cloud9({...q,action:'save',kind,rev:x.rev,register:x.register});x=await cloud9({action:'get',sid})}
 list.replaceChildren()
 node('small',list,x.files.length+' boards · '+x.limits.games+' games / '+x.limits.studies+' studies')
 for(let f of x.files)btn(list,f.name+' · '+f.at.slice(0,10),()=>{
 if(sid!==profile||!eligible9()||!confirm(tr('Replace the current board?','載入此棋盤？')))return
 let g=new Chess(f.fen),moves=f.moves.map(s=>g.move(s));if(moves.some(m=>!m))return say('Invalid game')
 flush9();stop();el('mode').value='both';game=g;stack=moves;start=f.fen;art=structuredClone(f.art);selected=anchor='';review8=null;best8='';name.value=f.name;note.value=f.note;refresh()
 })
 }catch(e){say(e.message)}
 }
 btn(box,tr('Save game','儲存棋局'),()=>load('games'))
 btn(box,tr('Save study','儲存研習'),()=>load('studies'))
 btn(box,tr('Show saved boards','查看棋盤'),()=>load())
 box.ontoggle=()=>{if(box.open)load()}
 if(location.hash==='#library'){box.open=true;box.scrollIntoView({block:'center'})}
}
