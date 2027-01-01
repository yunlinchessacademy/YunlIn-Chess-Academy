'use strict'
const names={learn:'Learn Chess',Lesson:'My Lessons',Homework:'Homework',Exercise:'Exercises',engine:'Play against Stockfish',online:'Member vs Member',ai:'AI Coach',progress:'My Progress',awards:'Achievements',schedule:'Academy schedule',payments:'Membership & payments',line:'LINE notifications',reports:'Learning reports',events:'Tournaments'}
const scopes={global:'Academy defaults',groups:'Groups',students:'Students',templates:'Templates',preview:'Member preview',history:'History'}
const flags={pause:'Pause member sections',playOff:'Stop multiplayer and tournaments',aiOff:'Stop all member AI tools',registrationOff:'Pause new applications'}
const $=id=>document.getElementById(id),f=$('editor')
const esc=x=>String(x??'').replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';')
const opt=(k,n,v)=>'<option value="'+esc(k)+'" '+(k===v?'selected':'')+'>'+esc(n)+'</option>'
const dt=x=>x?new Date(x+28800000).toISOString().slice(0,16):''
const stamp=x=>dt(x).replace('T',' ')
let scope='global',data,dirty=false,busy=false,selected=''
function message(s){$('msg').textContent=s;window.scrollTo(0,0)}
async function api(q){
 const token=await access()
 if(!token){location.replace('/#signin');throw Error('Sign in as administrator')}
 const r=await fetch('/api/desk',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(q)})
 const h=await r.json();if(!r.ok)throw Error(h.error||'Check permissions');return h
}
function tick(k,n,v){return '<label><input type="checkbox" id="'+k+'" '+(v?'checked':'')+'>'+esc(n)+'</label>'}
function draw(){
 const {p,kids}=data
 dirty=false
 $('tabs').innerHTML=Object.entries(scopes).map(([k,n])=>'<button type="button" aria-pressed="'+(k===scope)+'" data-tab="'+k+'">'+n+'</button>').join('')
 if(scope==='history'){
  f.innerHTML='<section><h2>Last 60 changes · Taiwan time</h2>'+(p.history.map(r=>'<details><summary>'+esc(stamp(r.at)+' · '+r.actor+' · '+r.target+' · '+(r.reset?'Reset':'Saved')+' #'+r.rev)+'</summary><p>'+esc(r.ids.join(', '))+'</p>'+Object.entries(r.rules).map(([k,v])=>esc(names[k]+' — '+v.mode+(v.start?' '+stamp(v.start)+' to '+stamp(v.end):''))).join('<br>')+(r.flags?'<p>Active switches — '+esc(Object.values(flags).filter((_,i)=>r.flags[i]).join(', ')||'None')+'</p>':'')+'</details>').join('')||'No changes recorded yet.')+'</section>';return
 }
 const groups=[...new Set(kids.map(k=>k.group).filter(Boolean))].sort()
 const opts=scope==='templates'?[['','New template'],...Object.keys(p.templates).map(n=>[n,n])]:scope==='groups'?groups.map(g=>[g,g]):kids.map(k=>[k.id,k.name+' · '+(k.group||'Ungrouped')+' · '+k.id])
 if(scope!=='global'&&!opts.length){f.innerHTML='<section>No matching students or groups. Assign a group in Members first.</section>';return}
 if(!opts.some(([k])=>k===selected))selected=opts[0]?.[0]||''
 f.innerHTML=scope==='global'?'<section><h2>Master switches</h2><small>Check to pause. Clearing a switch restores the underlying settings. Admissions status at last load — '+esc(data.registration)+'</small>'+Object.entries(flags).map(([k,n])=>tick(k,n,p[k])).join('')+'</section>':'<section><label>'+scopes[scope]+'<select id="target">'+opts.map(([k,n])=>opt(k,n,selected)).join('')+'</select></label></section>'
 if($('target'))$('target').onchange=()=>{const id=$('target').value;if(dirty&&!confirm('Discard unsaved changes?')){$('target').value=selected;return}selected=id;draw()}
 if(scope==='preview'){
  const c=kids.find(k=>k.id===selected)
  f.insertAdjacentHTML('beforeend','<section><h2>'+esc(c.name)+'</h2><p>'+(!c.active?'Membership inactive. ':!c.studio?'Studio restricted. ':'Active membership. ')+'Saved access settings only. Other course requirements, linked siblings and service availability can still limit access.</p>'+Object.entries(c.effective).map(([k,v])=>'<div class="rule row"><b>'+names[k]+'</b><span class="status '+v+'">'+v+'</span></div>').join('')+'</section>');return
 }
 if(scope==='templates'&&!selected)f.insertAdjacentHTML('beforeend','<label>Template name<input id="newName" required maxlength="50"></label>')
 if(scope==='students')f.insertAdjacentHTML('beforeend','<details><summary>Apply the same full set of overrides to additional students</summary><section class="scope">'+kids.filter(c=>c.id!==selected).map(c=>'<label><input type="checkbox" name="extra" value="'+esc(c.id)+'">'+esc(c.name+' · '+c.group+' · '+c.id)+'</label>').join('')+'</section></details>')
 f.insertAdjacentHTML('beforeend','<section><h2>Section visibility</h2><small>Hidden removes the entry. Locked shows a padlock. Scheduled unlocks at the start and locks at the end, in Taiwan time. Awards require Learn Chess. Tournaments require multiplayer. Shared board controls respect the most restrictive active sibling.</small><p><select aria-label="Load template" id="preset">'+opt('','Load template…')+Object.keys(p.templates).map(n=>opt(n,n)).join('')+'</select></p><div id="rules"></div></section><footer class="row"><button class="save">Save changes</button>'+(scope==='global'||scope==='templates'&&!selected?'':'<button type="button" id="reset">'+(scope==='templates'?'Delete template':'Reset to inherited')+'</button>')+'</footer>')
 rules(scope==='global'?p.global:p[scope][selected]||{})
 $('preset').onchange=()=>{if($('preset').value){rules(p.templates[$('preset').value]);dirty=true}}
 if($('reset'))$('reset').onclick=()=>save(true)
}
function rules(r){
 $('rules').innerHTML=data.keys.map(k=>{
 const a=r[k]||{}
 return '<div class="row rule"><b>'+names[k]+'</b><select aria-label="'+names[k]+'" id="r'+k+'">'+Object.entries({...(scope!=='global'?{inherit:'Inherit'}:{}),on:'Enabled',locked:'Locked',hidden:'Hidden',scheduled:'Scheduled'}).map(([v,n])=>opt(v,n,a.mode)).join('')+'</select><div id="dates'+k+'" '+(a.mode==='scheduled'?'':'hidden')+'><label>From <input type="datetime-local" id="s'+k+'" value="'+dt(a.start)+'"></label><label>Until <input type="datetime-local" id="e'+k+'" value="'+dt(a.end)+'"></label></div></div>'
 }).join('')
 for(const k of data.keys)$('r'+k).onchange=()=>{$('dates'+k).hidden=$('r'+k).value!=='scheduled'}
}
async function save(reset=false){
 if(busy||['preview','history'].includes(scope))return
 const ids=scope==='global'?[]:[$('newName')?$('newName').value.trim():selected,...Array.from(f.querySelectorAll('[name=extra]:checked'),x=>x.value)]
 const q={op:'save18',rev:data.p.rev,scope,ids,rules:{},reset}
 if(scope==='global')for(const k in flags)q[k]=$(k).checked
 if(!reset)for(const k of data.keys){
  const mode=$('r'+k).value;if(mode==='inherit')continue
  const a=q.rules[k]={mode}
  if(mode==='scheduled'){
   a.start=Date.parse($('s'+k).value+':00+08:00');a.end=Date.parse($('e'+k).value+':00+08:00')
   if(!(a.end>a.start))return message('Check both dates for '+names[k])
  }
 }
 if(!confirm((reset?'Reset ':'Replace saved settings for ')+scopes[scope]+(ids.length?' ('+ids.length+')':'')+'?'))return
 busy=true;f.inert=true;$('tabs').inert=true
 try{data=await api(q);selected=reset?'':ids[0]||'';draw();message('Saved. Members see these settings on their next request.')}catch(e){message(e.message)}finally{busy=false;f.inert=false;$('tabs').inert=false}
}
$('tabs').onclick=ev=>{let k=ev.target.dataset.tab;if(!k||busy||dirty&&!confirm('Discard unsaved changes?'))return;scope=k;selected='';message('');draw()}
f.oninput=ev=>{if(ev.target.id!=='target')dirty=true}
f.onsubmit=ev=>{ev.preventDefault();save()}
api({op:'access18'}).then(h=>{data=h;draw()}).catch(e=>message(e.message))
