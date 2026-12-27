let seat='coach'
const roster={coach:'Coach',a:'Student A',b:'Student B',c:'Student C',d:'Student D'},store={config:{online:true,timed:true}}
function local(q){
 const state=structuredClone(store)
 let res=simulator({state,profiles:{a:{first:'Anna',second:'Alex'}},me:seat,admin:seat==='coach',roster},q)
 if(res.save)Object.assign(store,state)
 return structuredClone(res.out)
}
local({action:'publish',serial:0,chapter:'01',title:'Corner mate · 一步將死',goal:'mate',note:'White to move · 白先',fen:'7k/8/5KQ1/8/8/8/8/8 w - - 0 1',max:1,art:[]})
local({action:'publish',serial:1,chapter:'02',title:'Safe squares · 標記',goal:'drawing',note:'Draw a green circle on e4. 用綠色圈出 e4。',fen:new Chess().fen(),max:1,art:[{t:'ring',a:'e4',b:'e4',c:'green'}]})
window.simRun=q=>{
 if(q.action==='engine'){local(q);return new Blob([document.getElementById('offlineEngine').textContent])}
 return local(q)
}
window.simSeats=bar=>{
 node('small',bar,'LOCAL DEMO')
 let s=select(bar,roster,seat,v=>{if(pending)return;release();seat=v;profile=undefined;data=null;update()})
 s.id='seat'
}
