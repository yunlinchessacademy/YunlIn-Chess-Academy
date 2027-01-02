const $=q=>document.querySelector(q),main=$('main'),dlg=$('dialog'),e=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
let lang=localStorage.ycalang||'zh',role='guest',editing=false,doc,version=0,historyList=[],index=0,undoList=[],redoList=[],dirty=false
const t=(zh,en)=>lang==='zh'?zh:en
const block=(kind,zh,en,zt,et,zp,ep)=>({kind,audience:'public',zh:{label:zh,title:zt,body:zp},en:{label:en,title:et,body:ep}})
function original(){
let blocks=[
block('hero','','','動動腦，\n一起下西洋棋！','Think. Plan.\nMove.','Think. Plan. Move.','Chess classes in English for children in Douliu.'),
block('strip','','','','','每週二 16:30–18:00\n斗六鎮西社區活動中心\n全英語授課・歡迎初學者','Tuesdays 16:30–18:00\nZhenxi Community Center, Douliu\nIn English · Beginners welcome'),
block('text','課程介紹','Classes','孩子能學到什麼？','What will my child learn?','孩子從認識棋子開始，練習觀察對手的威脅、保護自己的棋子，並在下棋前說出自己的計畫。','Children learn how the pieces move, how to spot a threat and how to protect a piece. Before playing a move, they practise explaining their plan.'),
block('text','教學方式','Our method','先觀察，再行動','Look before you move','教練先示範，再讓孩子在棋盤上練習。每次學會一項技巧，教練就會在學習護照上記錄進度。','The coach demonstrates one idea. Children practise it on a board, then try a new position on their own. Their learning passport records each skill.'),
block('text','體驗課','Trial class','來試試看！','Try a class','週二下午 4 點可預約 30 分鐘體驗課。八堂課共新台幣 1,200 元，費用用於教材及場地。請先與教練確認名額。','Book a 30-minute trial on Tuesday at 4 pm. Eight classes cost NT$1,200 for materials and room hire. Please confirm availability with the coach.')]
blocks.forEach((b,i)=>b.id='b'+i);Object.assign(blocks[0],{image:'play.webp',url:'#b4',ctaZh:'預約體驗課',ctaEn:'Try a class'})
Object.assign(blocks[4],{url:'https://www.facebook.com/profile.php?id=61582925182045',ctaZh:'聯絡我們',ctaEn:'Contact the academy'})
return {theme:{accent:'#ffcc41',paper:'#fffaf0',radius:12,font:'classic',name:'雲林西洋棋學院',nameEn:'Yunlin Chess Academy',footer:'Yunlin Chess Academy · Douliu, Taiwan'},blocks}}
const safeUrl=s=>/^(https:\/\/|mailto:|tel:|#)[^\s<>"]+$/i.test(s||'')?e(s):'',pic=s=>s==='play.webp'||/^[/]api[/]front19[?]image=[a-f0-9]{64}$/.test(s)||/^data:image\/(webp|jpeg|png);base64,[a-z0-9+/=]+$/i.test(s)?s:'',color=(s,f)=>/^#[a-f0-9]{6}$/i.test(s)?s:f

const pageModel=(slug,zh,en,blocks)=>({slug,zh,en,blocks,audience:'public',menu:'yes',style:{}})
function product(id,zh='新商品',en='New product',z='',a='',price='',symbol='♞'){
 return {...block('product','','',zh,en,z,a),id,price,symbol,stock:'Available',email:'',order:''}
}
function shopPage(samples=false){
 let intro={...block('text','','','學院商店','Academy shop','選擇商品，查看價格與訂購方式。','Choose an item to see how to order.'),id:'welcome',align:'center'}
 let p=pageModel('shop','商店','Shop',[intro])
 p.shop=true
 if(samples){
 p.blocks.push(product('book','將死練習本','Checkmate workbook','練習找出一步將死。','Find mate in one with pencil-and-board exercises.',350,'♛'),product('set','入門西洋棋組','Starter chess set','在家練習，附棋盤與棋子。','A board and pieces for practice at home.',650,'♞'),{...product('cards','戰術練習卡','Tactics cards','練習雙重攻擊與牽制。','Practise forks and pins in short rounds.',180,'♜'),stock:'Sold out'})
 }else p.audience='hidden'
 return p
}
function addShop(){
 change(()=>{doc.pages.push(shopPage());pi=doc.pages.length-1;index=0;tab='Sections'})
}
function addProduct(){
 change(()=>{page().blocks.push(product('p'+crypto.randomUUID()));index=page().blocks.length-1;tab='Edit section'})
}
const validPrice=b=>/^\d{1,8}$/.test(String(b.price))&&+b.price>0
function validEmail(b){
 const mail=b.email||''
 return /^[a-z0-9_+-]+(?:\.[a-z0-9_+-]+)*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(mail)&&mail.length<=254
}
function orderURL(b){
 const raw=b.order||''
 if(!/^https:\/\/[^/]/i.test(raw)||/[\s\\<>"\u0000-\u001f]/.test(raw))return ''
 try{
  let url=new URL(raw)
  if(url.username||url.password||!url.hostname.includes('.')||url.hostname.split('.').some(part=>!part||part.startsWith('-')||part.endsWith('-')))return ''
  return safeUrl(url.href)
 }catch{return ''}
}
function openShop(){
 const i=doc.pages.findIndex(p=>p.slug==='shop'||p.shop)
 if(i===-1)addShop()
 else selectPage(i)
}
function card(b,i){
 let v=b[lang],im=pic(b.image),sold=b.stock==='Sold out',link=orderURL(b)
 let photo=im?'<img loading="lazy" decoding="async" '+variants19(b)+' src="'+asset(im)+'" alt="'+e(b.alt)+'">':'<span aria-hidden="true">'+e(b.symbol||'♞')+'</span>'
 let action=sold?'<b class=empty>'+t('已售完','Sold out')+'</b>':!validPrice(b)?'':link?'<a class=cta href="'+link+'">'+t('前往訂購 ↗','Order online ↗')+'</a>':validEmail(b)||demo?button(t('詢問訂購','Enquire about this item'),'enquire('+i+')',''):'<small>'+t('即將開放','Coming soon')+'</small>'
 return '<article class=goods><div class=photo>'+photo+'</div><div class=info><h2>'+e(v.title)+'</h2><p>'+e(v.body)+'</p><strong>'+(validPrice(b)?'NT$'+Number(b.price).toLocaleString('en-US'):'')+'</strong>'+action+(role==='member'&&!sold&&validPrice(b)?button(t('向學院訂購','Request order'),'order6('+i+')'):'')+'</div></article>'
}
function enquire(i){
 const b=liveDoc.pages.find(p=>p.slug===current())?.blocks[i]
 if(!b||b.kind!=='product'||b.stock==='Sold out'||!validPrice(b))return
 const name=b[lang].title
 modal(name,'<label>'+t('數量','Quantity')+'<input name=qty type=number value=1 min=1 max=99 required oninput="this.form.querySelector(\'output\').textContent=this.validity.valid?Number(this.value*'+Number(b.price)+').toLocaleString(\'en-US\'):\'—\'"></label><p>'+t('商品小計','Subtotal')+' · NT$<output>'+Number(b.price).toLocaleString('en-US')+'</output></p><p>'+t('請透過電子郵件確認庫存、運費及付款方式。','Confirm stock, shipping and payment with the academy by email.')+'</p>',demo?t('預覽訊息','Preview message'):t('開啟電子郵件','Open email app'),async f=>{
 let qty=Number(f.qty)
 if(!Number.isInteger(qty)||qty<1||qty>99)return
 let body=t('您好，我想詢問以下商品：','Hello, I am interested in')+' '+name+' × '+qty+' (NT$'+(qty*b.price).toLocaleString('en-US')+'). '+t('請確認庫存、運費和付款方式。','Please confirm availability, delivery costs and payment options.')
 let href='mailto:'+b.email+'?subject='+encodeURIComponent(t('商店詢問','Academy shop enquiry'))+'&body='+encodeURIComponent(body)
 modal(t('訂購詢問','Order enquiry'),'<p>'+e(body)+'</p>'+(demo?'<b>'+t('僅供預覽，尚未寄出。','Preview only. Nothing was sent.')+'</b>':'<p>'+e(b.email)+'</p><a class=cta href="'+e(href)+'">'+t('再次開啟信箱','Reopen mail app')+'</a>'))
 if(!demo&&validEmail(b))location.href=href
 })
}
function productFields(){
 return '<p class=hint>Enter an email for enquiries or an HTTPS order link. The link takes priority. Your contact email will be public.</p>'+field('block','price','Price in NT$ · whole dollars','number')+pick('block','stock','Stock',['Available','Sold out'])+field('block','email','Public sales email','email')+field('block','order','Order link · https://…')+['zh','en'].map(k=>'<hr><b>'+(k==='zh'?'繁體中文':'English')+'</b>'+field(k,'title','Product name')+field(k,'body','Description','area')).join('')+media('block','image')+field('block','alt','Image description')+pick('block','symbol','Without a photo',['♞','♛','♜','♟'])
}

function starter(){
let d=original(), [hero,strip,classes,method,trial]=d.blocks
Object.assign(hero,{url:'#/trial',alt:'Two children playing chess in Yunlin',kicker:'DOULIU  /  TAIWAN'})
Object.assign(classes,{url:'#/classes',ctaZh:'探索課程',ctaEn:'Explore classes'})
Object.assign(d.theme,{accent:'#ffca27',paper:'#fffaf1',ink:'#191d19',radius:18,font:'modern',spacing:44,size:66,bodySize:18,width:1190,brandSize:106})
let detail=(id,zh,en,zt,et)=>({...block('text','','',zh,en,zt,et),id})
return {theme:d.theme,blocks:[],pages:[
pageModel('home','首頁','Home',[hero,strip,classes]),
pageModel('classes','課程','Classes',[{...classes,id:'lesson',url:'#/trial',ctaZh:'預約體驗課',ctaEn:'Try a class'},detail('begin','初學者','First moves','認識棋子、走法與安全格。','Learn how each piece moves, then find safe squares for your king.'),detail('finish','將死練習','Checkmate practice','練習用雙車、后和王、單車和王將死。','Start with two rooks. Then practise checkmate with a queen and king, or a rook and king.')]),
pageModel('method','教學方式','Our method',[{...method,image:'play.webp',alt:'Two children practising chess'},detail('think','先看，再想，最後走棋。','Think. Plan. Move.','先找出對手的威脅，再決定下一步。','What did your opponent just change? Point to the threat, describe your plan, then test the move on the board.')]),
pageModel('trial','體驗課','Trial class',[trial,{...strip,id:'when'}]),shopPage(demo)]}
}
function normal(d){
 if(!d)return starter()
 if(Array.isArray(d.pages))return d
 return {theme:d.theme,blocks:[],pages:[pageModel('home','首頁','Home',d.blocks)]}
}
const allowed=(x,member=false,now=Date.now())=>(x.audience==='public'||(member&&['members','active'].includes(x.audience)))&&(!x.start||Date.parse(x.start)<=now)&&(!x.end||Date.parse(x.end)>now)
const visible=(d,member=false)=>({...d,pages:d.pages.filter(p=>allowed(p,member)).map(p=>({...p,blocks:p.blocks.filter(b=>allowed(b,member))}))})
const num=(n,a,b,f)=>Number.isFinite(+n)&&n!==''?Math.min(b,Math.max(a,+n)):f
const asset=k=>window.demoAssets?.[k]||window.static19?.[k]||k
const logo=h=>pic(h.logo)||asset('logo.webp')
const current=()=>location.hash.startsWith('#/')?location.hash.slice(2):'home'
const catalog6='Yunlin Original|Golden Knight|Modern Academy|Royal Chess|European Academy|Minimalist Chess|Little Champions|Chess Adventure|Young Genius|Happy Pawns|Chess Explorers|Calm Learning|Grandmaster|Executive Academy|Ivory and Ebony|Modern Editorial|Heritage Chess|Midnight Knight|Chess Arena|Championship|Rapid Chess|Victory|Team Academy|Tournament Live|Chess Bookstore|Author Edition|New Book Launch|Educational Resources|Academy Shop|Digital Library|Join Our Academy|Free Trial|Summer Chess Camp|Winter Chess Camp|School Partnership|Special Event'.split('|')
const fonts6='Inter|Roboto|Open Sans|Lato|Montserrat|Poppins|Ubuntu|Nunito|Manrope|Work Sans|Raleway|Rubik|Outfit|DM Sans|Source Sans 3|Playfair Display|Merriweather|Lora|Cinzel|Libre Baskerville|Cormorant Garamond|EB Garamond|Crimson Pro|Spectral|Bodoni Moda|Fredoka|Baloo 2|Quicksand|Comfortaa|Lexend|Atkinson Hyperlegible|Comic Neue|Schoolbell|Patrick Hand|Bubblegum Sans|Bebas Neue|Anton|Oswald|Barlow Condensed|Teko|Russo One|Archivo Black|Black Ops One|Noto Sans TC|Noto Serif TC|LXGW WenKai TC|Zen Maru Gothic|Chiron Hei HK|Chiron Sung HK|Iansui'.split('|')
const palettes6='fffaf1:191d19:ffca27 191914:fff6da:e8be60 f6faff:152749:89caff 102746:fff7dc:fcd784 eef6ec:15352d:9cdfad 481626:fff1dd:ffd198 fffef6:23221a:e5ddbc e5faff:07394b:72dbed e1f6ec:113c34:62d8b3 fff0e0:472617:ffae67 f4efff:302351:cbb4ff f2fbff:12314e:87dfff fff8ef:452d4f:f6abba fef5d5:183237:84e0da edfff9:144639:9bdfbd 151927:fffdfa:cecfff fff5dd:372b20:e7bf81 f4ebe1:332518:e7b990 211b1a:fff3ee:ff9687 21272f:ffffff:c8d5df f4fae8:223521:bfda76 38281d:fff4df:ffcc85 f9f7f1:343732:dfdace ffffff:000000:ffde00'.split(' ').map(x=>{let [paper,ink,accent]=x.split(':').map(v=>'#'+v);return {paper,ink,accent}})
const layouts6='Flow|Wide|Reading|Boxed|Two columns|Three columns|Four columns|Left rail|Right rail|Journal|Cards|Alternating|Split|Gallery|Showcase|Dashboard|Timeline|Catalogue|Landing|Course'.split('|')
const template6=i=>({...palettes6[[0,1,2,3,4,23,12,13,11,9,14,22,1,2,6,16,21,15,18,3,19,0,4,15,17,6,1,14,16,22,0,7,9,11,4,10][i]],font:fonts6[[4,18,8,15,20,0,25,26,27,28,29,30,24,2,16,22,17,12,35,36,37,39,40,41,19,21,23,10,11,1,3,5,6,7,9,13][i]],layout:layouts6[[0,3,10,11,2,1,10,12,4,11,16,2,14,9,1,7,3,8,14,12,15,10,5,9,17,2,14,19,13,5,18,12,10,11,7,3][i]],radius:[16,2,24,8][i%4],header:i%3===1?'stacked':'inline',size:46+6*(i%5),spacing:30+8*(i%4)})
function new6(i){
const chinese='雲林西洋棋學院|金色騎士|現代學院|皇家西洋棋|歐洲學院|簡約棋藝|小小冠軍|棋盤冒險|小小思考家|快樂小兵|棋藝探索|靜心學習|大師之路|專業培訓|黑白棋藝|學院專欄|經典棋藝|午夜騎士|棋藝競技場|冠軍賽|快棋賽|榮耀時刻|校隊培訓|比賽快訊|西洋棋書店|作者專區|新書介紹|教學資源|學院商店|數位圖書館|加入學院|體驗課|暑期西洋棋營|寒假西洋棋營|校園合作|特別活動'.split('|')
let subject=Math.floor(i/6)
let copy=[
['Learn chess in Douliu.','在斗六學西洋棋。','Meet the coach','認識教練','How classes work','課程介紹','Visit us','來訪資訊'],
['One small challenge at a time.','一步一步挑戰自己。','Find the king','找出國王','Protect a piece','保護棋子','Try a new position','嘗試新局面'],
['Discover the thinking behind the moves.','探索每一步背後的思考。','Teaching philosophy','教學理念','Our programme','課程規劃','Learning milestones','學習里程碑'],
['Get ready for the next round.','準備迎接下一輪。','Schedule and venue','時間與地點','Levels and rules','分組及規則','Results','比賽結果'],
['Bring the chessboard home.','把棋盤帶回家。','Featured selection','精選推薦','Inside the book','書籍試閱','Ordering and collection','訂購與取貨'],
['Find your place at the board.','歡迎加入棋局。','Who can join?','適合對象','Times and fees','時間與費用','How to register','報名方式']
][subject]
let hero={...block('hero','','',chinese[i],catalog6[i],copy[1],copy[0]),id:'intro',image:i%3===2?'':'play.webp',side:i%3?'left':'right',alt:'Chess · 西洋棋',align:i%3===2?'center':'left'}
let parts=[2,4,6].map((j,n)=>({...block(n===2&&i%2?'faq':'text','','',copy[j+1],copy[j],'請在發布前填寫內容。','Add details before publishing.'),id:'part-'+n}))
let slug='design-'+(doc.pages.length+1);while(doc.pages.some(p=>p.slug===slug))slug+='a'
let p=pageModel(slug,chinese[i],catalog6[i],[hero,...parts]);p.style=template6(i);p.audience='hidden'
change(()=>{doc.pages.push(p);pi=doc.pages.length-1;index=0;tab='Sections'});flash('New hidden page. Edit both languages before sharing.')
}

function library6(){
return '<p>Choose a style for this page. Your words, menu and pictures stay in place. Undo to go back.</p>'+button('Use on every page','global6()')+button('Save my design','keep6()')+saved6().map((x,i)=>button(x.name,'use6('+i+')')).join('')+catalog6.map((x,i)=>{let h=template6(i);return (i%6?'':'<h3>'+['Academy','Children','Premium','Competition','Books & shop','Events'][i/6]+'</h3>')+'<button class=sw6 style="background:'+h.paper+';color:'+h.ink+';border-left:12px solid '+h.accent+'" onclick="change(()=>Object.assign(page().style,template6('+i+')))">'+x+'<small>'+h.layout+' · '+h.font+'</small></button>'+button('+ New hidden page','new6('+i+')')}).join('')}
function global6(){if(confirm('Replace all page design overrides with the current design?'))change(()=>{Object.assign(doc.theme,page().style);doc.pages.forEach(p=>p.style={})})}
function saved6(){return JSON.parse(localStorage.ycaStyles6||'[]')}
function keep6(){let name=prompt('Name this design on this device');if(name){let style={...doc.theme,...page().style};for(let k of Object.keys(style))if(!['font','textFace','zhFace','layout','ink','paper','accent','size','width','radius','spacing','header','bodySize'].includes(k))delete style[k];localStorage.ycaStyles6=JSON.stringify([...saved6(),{name,style}]);drawEditor(false)}}
function use6(i){change(()=>Object.assign(page().style,saved6()[i].style))}
function type6(h){
let keys=[h.font,h.textFace,lang==='zh'?h.zhFace:null]
return [...new Set(keys.filter(k=>fonts6.includes(k)))].map(k=>'<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family='+encodeURIComponent(k)+'&amp;display=swap">').join('')}
function tools6(s){return pick(s,'layout','Page structure',layouts6)+pick(s,'textFace','Reading font',['System',...fonts6])+pick(s,'zhFace','Chinese font',['System',...fonts6.slice(43)])+field(s,'leading','Line height · 1 to 2','number')+field(s,'tracking','Letter spacing · 0–5 px','number')+pick(s,'sticky','Keep menu visible',['No','Yes'])+'<details><summary>24 colour sets</summary>'+palettes6.map((h,i)=>'<button type=button style="margin:3px;color:'+h.ink+';background:'+h.paper+';border-bottom:6px solid '+h.accent+'" onclick="change(()=>Object.assign(obj(&quot;'+s+'&quot;),palettes6['+i+']))">Aa '+(i+1)+'</button>').join('')+'</details>'}
function media6(){
let list=doc.pages.flatMap(p=>p.blocks).filter(b=>pic(b.image))
return '<p>Reuse an image in the current section. Check publication rights before copying from a private page. Files count toward the 4 MB website limit.</p>'+(!section()?'Choose a section first.':list.map((b,i)=>'<button class="sw6 quiet" onclick="image6('+i+')"><img width=110 alt="" src="'+asset(pic(b.image))+'">'+e(b.alt||b.en.title)+'</button>').join('')||'Choose Edit section to upload a picture.')}
function image6(i){let b=doc.pages.flatMap(p=>p.blocks).filter(b=>pic(b.image))[i];if(b&&section()&&confirm('Permission confirmed for this page?'))change(()=>{section().image=b.image;section().imageSizes19=b.imageSizes19;section().imageWidth19=b.imageWidth19;section().alt=b.alt||'';tab='Edit section'})}
function copy6(){let j=Number($('#target6').value);if(doc.pages[j])change(()=>{doc.pages[j].blocks.push({...structuredClone(section()),id:crypto.randomUUID(),audience:'hidden'});pi=j;index=page().blocks.length-1;tab='Edit section'})}
function reuse6(){return '<label>Copy as hidden section to<select id=target6>'+doc.pages.map((p,i)=>'<option value="'+i+'">'+e(p.en)+'</option>').join('')+'</select></label>'+button('Copy section','copy6()')}

function theme(h){
 let font=({classic:'Georgia,serif',modern:'system-ui,sans-serif',rounded:'ui-rounded, Trebuchet MS, sans-serif'})[h.font]||'system-ui,sans-serif'
 if(fonts6.includes(h.font))font="'"+h.font+"',sans-serif"
 let zh=lang==='zh'&&fonts6.includes(h.zhFace)?"'"+h.zhFace+"',":""
 let face=fonts6.includes(h.textFace)?"'"+h.textFace+"',system-ui":"system-ui"
 font=zh+font
 return 'font-family:'+zh+face+';line-height:'+num(h.leading,1,2,1.55)+';letter-spacing:'+num(h.tracking,0,5,0)+'px;--accent:'+color(h.accent,'#ffca27')+';--paper:'+color(h.paper,'#fffaf1')+';--ink:'+color(h.ink,'#191d19')+';--round:'+num(h.radius,0,50,14)+'px;--space:'+num(h.spacing,12,110,42)+'px;--max:'+num(h.width,620,1560,1190)+'px;--heading:'+num(h.size,28,100,66)+'px;--body:'+num(h.bodySize,16,26,18)+'px;--brand:'+num(h.brandSize,66,156,106)+'px;--title:'+font+';color:var(--ink);background:var(--paper)'
}
function picture19(src,img){
 if(src!=='play.webp'||window.demoAssets)return '<picture class="art19">'+img+'</picture>'
 return '<picture class="art19"><source type="image/avif" sizes="(max-width:760px) 94vw, (max-width:1250px) 48vw, 620px" srcset="'+[320,640,1024,1402].map(w=>asset('scene'+w+'.avif')+' '+w+'w').join(', ')+'">'+img+'</picture>'
}
function variants19(b){
 if(window.demoAssets)return ''
 let v=b.image==='play.webp'?{320:'scene320.webp',640:'scene640.webp',1024:'scene1024.webp',1402:'scene1402.webp'}:b.imageSizes19
 if(!v)return ''
 let list=Object.entries(v).filter(([k,x])=>/^\d{2,4}$/.test(k)&&(b.image==='play.webp'||pic(x))).map(([k,x])=>asset(x)+' '+k+'w')
 if(b.imageWidth19&&b.image!=='play.webp'&&Number.isInteger(b.imageWidth19))list.push(b.image+' '+b.imageWidth19+'w')
 return list.length?' srcset="'+list.join(', ')+'" sizes="(max-width:760px) 94vw, (max-width:1250px) 48vw, 620px"':''
}
function site(d,slug='home',asMember=role!=='guest'){
 d=normal(d);let p=d.pages.find(x=>x.slug===slug),h={...d.theme,...p?.style}
 let links=d.pages.filter(x=>x.menu!=='no').map(x=>'<a '+(x===p?'aria-current="page"':'')+' href="#/'+e(x.slug)+'">'+e(x[lang])+'</a>').join('')
 if(!asMember)links+='<a data-enrol14 href="/desk.html#register">'+t('報名','Register')+'</a>'
 links+='<a data-school14 href="/contact.html#school">'+t('學校合作','Schools')+'</a><a href="/contact.html">'+t('聯絡我們','Contact')+'</a>'
 let brand='<a class=brand href="#/home"><img class=crest src="'+logo(h)+'" alt="Yunlin Chess Academy"><span>'+e(h.name)+'<small>'+e(h.nameEn)+'</small></span></a>'
 let header='<div class="line '+(h.header==='stacked'?'stacked':'')+'"><header>'+brand+'<nav>'+links+(asMember&&staff()?'<a href="/classroom.html">'+t('西洋棋教室','Chess Studio')+'</a>':'')+'</nav><div class=actions><a class="academy17" href="/desk.html">'+t('我的學院','My Academy')+'</a><button class=quiet onclick="language()">'+t('EN','中文')+'</button><button class=dark onclick="account()">'+(!asMember?(typeof getSession==='function'&&getSession()?t('申請進度','Application status'):t('會員登入','Sign in')):t('我的帳戶','My account'))+'</button></div></header></div>'
 let content=p?p.blocks.map((b,i)=>{
 if(b.kind==='product')return (p.blocks[i-1]?.kind==='product'?'':'<section class=products>')+card(b,i)+(p.blocks[i+1]?.kind==='product'?'':'</section>')
 let v=b[lang],title=e(v.title),body=e(v.body),image=pic(b.image),label=e(lang==='zh'?b.ctaZh:b.ctaEn),url=safeUrl(b.url)
 if(b.gallery19==='Yes'&&b.kind==='text'&&image){
 const start=!p.blocks[i-1]?.image||p.blocks[i-1]?.gallery19!=='Yes'||p.blocks[i-1]?.kind!=='text'
 const end=!p.blocks[i+1]?.image||p.blocks[i+1]?.gallery19!=='Yes'||p.blocks[i+1]?.kind!=='text'
 return (start?'<section class="gallery19">':'')+'<figure id="'+e(b.id)+'"><img loading="lazy" decoding="async" src="'+asset(image)+'"'+variants19(b)+' alt="'+e(b.alt||'')+'" style="object-position:center '+num(b.focus,0,100,50)+'%"><figcaption><b>'+title+'</b><br>'+body+'</figcaption></figure>'+(end?'</section>':'')
 }
 let style='background:'+color(b.bg,'transparent')+';color:'+color(b.ink,'inherit')+';text-align:'+(['left','right','center'].includes(b.align)?b.align:'inherit')
 let cta=label&&url?'<a class=cta href="'+url+'">'+label+'</a>':''
 if(b.kind==='strip')return '<div class=strip id="'+e(b.id)+'" style="background:'+color(b.bg,'var(--accent)')+';color:'+color(b.ink,'#191d19')+'"><section>'+body.split('\n').map(line=>'<span>'+line+'</span>').join('')+'</section></div>'
 let txt=b.kind==='faq'?'<details><summary>'+title+'</summary><p>'+body+'</p>'+cta+'</details>':(b.kind==='hero'?'<span class=kicker>'+e(b.kicker??'DOULIU, TAIWAN')+'</span><h1>'+title+'</h1>':'<h2>'+title+'</h2>')+'<p>'+body+'</p>'+cta
 const primary=b.kind==='hero'&&image&&h.skin19!=='Original'
 const left=primary&&h.position191&&h.position191!=='Section setting'?h.position191==='Left':b.side==='left'
 const size191=({Small:'small',Large:'large'})[h.photo191]||'regular'
 const space191=({Compact:'tight',Airy:'airy'})[h.space191]||'standard'
 const width191=({Narrow:'narrow',Wide:'wide'})[h.copy191]||'balanced'
 return '<div class="unit6 '+(b.kind==='hero'?'lead6 ':'')+(['Desktop','Phone'].includes(b.device)?b.device:'')+'" style="--pad6:'+num(b.pad,0,120,num(h.spacing,12,110,42))+'px;--edge6:'+num(b.edge,0,10,0)+'px;'+style+'"><section id="'+e(b.id)+'" class="'+(b.kind==='hero'?'hero':image?'feature':'text')+(!image?' full':'')+(left?' reverse':'')+(primary?' split191 '+size191+' '+space191+' '+width191:'')+'"><div>'+txt+'</div>'+(image?picture19(image,'<img decoding="async" '+(i===0?'fetchpriority="high"':'loading="lazy"')+variants19(b)+' style="object-position:center '+num(b.focus,0,100,50)+'%" src="'+asset(image)+'" alt="'+e(b.alt||'')+'">'):'')+'</section></div>'
 }).join(''):'<section class=text>'+t('此頁面目前無法瀏覽。','This page is unavailable.')+'</section>'
 return (typeof low19==='function'&&low19(h)?'':type6(h))+'<div class="website '+(h.skin19==='Original'?'':'academy19 ')+(h.sticky==='Yes'?'stick6':'')+'" style="'+e(theme(h))+'">'+header+(demo&&p?.shop?'<div class=sample>'+t('展示商品與參考價，無法下單。','Demo shop · Example products and prices only. No orders are placed.')+'</div>':'')+ '<div class="grid6 g'+Math.max(0,layouts6.indexOf(h.layout))+'">'+content+'</div><footer class=row><a href="/desk.html#terms20">'+t('規則與條款','Rules &amp; Policies')+'</a><span>'+e(h.footer)+'</span><button class=quiet onclick="account()">'+t('會員中心','Member area')+'</button></footer></div>'
}
let liveDoc
let flags17,flagsUntil17=0
function publicFlags17(){
 if(!flags17||Date.now()>=flagsUntil17){
  flagsUntil17=Date.now()+15000
  flags17=fetch('/api/contact').then(r=>r.ok?r.json():null).catch(()=>null)
 }
 return flags17
}
function showSite(d){liveDoc=normal(d);if(cfg.key&&!staff()&&(typeof low19!=='function'||!low19(liveDoc.theme))&&liveDoc.pages.some(p=>p.slug===current()&&p.audience==='public'))rpc('view6',{slug6:current()}).catch(()=>{});document.documentElement.lang=lang==='zh'?'zh-Hant':'en';let p=liveDoc.pages.find(p=>p.slug===current());document.title=[p?.[lang],liveDoc.theme.nameEn].filter(Boolean).join(' · ');main.innerHTML=site(liveDoc,current());if(typeof present19==='function')present19(liveDoc.theme);
 if(typeof fetch==='function'&&main.querySelector)publicFlags17().then(c=>{
 if(!c)return
 const a=main.querySelector('[data-enrol14]')
 if(a&&c.mode==='Closed')a.remove()
 else if(a&&c.mode==='Waiting'){a.href='/contact.html#waiting';a.textContent=t('候補','Waiting list')}
 if(!c.school)main.querySelector('[data-school14]')?.remove()
 }).catch(()=>{});$('#staff').innerHTML=staff()?toolbar():''}
window.addEventListener('hashchange',()=>{if(!editing&&liveDoc){showSite(liveDoc);if(location.hash.startsWith('#/'))window.scrollTo(0,0);else document.getElementById(location.hash.slice(1))?.scrollIntoView()}})
function staff(){return role==='admin'||role==='designer'}
function language(){lang=lang==='zh'?'en':'zh';localStorage.ycalang=lang;editing?drawEditor(false):liveDoc?showSite(liveDoc):loadSite()}
function notice(s){$('#notice').textContent=s}
async function loadSite(){try{role=getSession()?await rpc('role'):'guest';let live=getSession()||typeof guest19!=='function'?await rpc('site'):await guest19();showSite(live||{theme:starter().theme,blocks:[block('text','','','網站準備中','Opening soon','歡迎回來！請使用會員登入。','Sign in above to access your account.')]});notice('')}catch(err){role='guest';showSite({theme:starter().theme,blocks:[]});notice('Could not load the website. Check your connection and the Supabase settings. '+err.message)}}
function button(text,fn,cls='quiet'){return '<button type=button class="'+cls+'" onclick="'+e(fn)+'">'+e(text)+'</button>'}
function modal(title,content,submit,task){
dlg.innerHTML='<div class=row><img width=70 height=70 alt="Academy" src="'+logo(liveDoc?.theme||{})+'"><h2>'+e(title)+'</h2>'+button('×','dlg.close()')+'</div><form>'+content+'<p role=alert id=error></p>'+(submit?'<button class=dark type=submit>'+e(submit)+'</button>':'')+'</form>'
dlg.querySelector('form').onsubmit=async ev=>{ev.preventDefault();if(!task)return;let s=ev.submitter;if(s)s.disabled=true;try{await task(Object.fromEntries(new FormData(ev.target)))}catch(err){$('#error').textContent=err.message}finally{if(s)s.disabled=false}}
if(!dlg.open)dlg.showModal()}
function feedback(msg){modal(t('通知','Notice'),'<p>'+e(msg)+'</p>'+button(t('返回登入','Return to sign in'),'account()'))}
function application6(selected='Trial',detail=''){
 let opts=['Trial','Registration','Order','Event','Contact','Correction','Close account']
 modal(t('提出申請','Request desk'),'<label>'+t('類別','Category')+'<select name=category>'+opts.map((x,i)=>'<option value="'+x+'" '+(selected===x?'selected':'')+'>'+t(['體驗課','報名','訂購','活動','聯絡','修改資料','關閉帳號'][i],x)+'</option>').join('')+'</select></label><label>'+t('請填寫需求，勿提供信用卡或敏感資料。','Describe your request. Leave out payment details and sensitive information.')+'<textarea required minlength=2 maxlength=800 name=description>'+e(detail)+'</textarea></label>',t('提交','Submit request'),async f=>{await rpc('apply6',f);modal(t('已送出','Request received'),'<p>'+t('請等候確認。尚未收費。','Wait for confirmation. No payment was taken.')+'</p>')})
}
function order6(i){let b=liveDoc.pages.find(p=>p.slug===current())?.blocks[i];if(b&&b.kind==='product')application6('Order',b[lang].title+' · NT$'+b.price+' × 1')}
function details13(kind){
 const mail=kind==='email'
 const label=mail?t('變更電子郵件','Change email'):t('變更密碼','Change password')
 modal(label,mail?'<p>'+t('請先聯絡教練。變更信箱後須重新驗證並由教練重新連結學生。','Contact the coach first. You will need to verify the new address and have your coach review and relink your students.')+'</p><input type=email required name=value autocomplete=email>':'<input required type=password name=value minlength=12 autocomplete=new-password>',label,async f=>{
 try{
 const key=await access()
 if(!key)throw Error('Sign in again')
 await auth('user',{[kind]:f.value},key,'PUT')
 dlg.close()
 alert(mail?t('請查收確認郵件，並在完成驗證後重新登入。','Check both inboxes for verification, then sign in again.'):t('密碼已變更。','Password updated.'))
 }catch(err){feedback(err.message)}
 })
}
async function security6(enroll=false){
try{
 let token=await access(),u=await auth('user',null,token,'GET')
 let factor=u.factors?.find(f=>f.factor_type==='totp'&&f.status==='verified')
 if(!factor&&role==='verify')return feedback('Contact the owner for verified staff account recovery.');if(!factor&&!enroll)return modal('Authenticator','<p>Use your own authenticator app. Ask the owner to confirm a recovery plan first. An account without an enrolled factor needs a trusted first sign-in.</p>'+button('Set up authenticator','security6(true)'))
 if(!factor)factor=await auth('factors',{factor_type:'totp',friendly_name:'Academy '+Date.now()},token)
 let intro=factor.totp?'<p>Add a time-based account in your authenticator app using this private setup key. Never send it to anyone.</p><code style="overflow-wrap:anywhere">'+e(factor.totp.secret)+'</code>':''
 modal('Verify sign-in',intro+'<label>Six-digit code<input required name=code inputmode=numeric pattern="[0-9]{6}" autocomplete=one-time-code></label>','Verify',async f=>{
 let base='factors/'+encodeURIComponent(factor.id)
 let c=await auth(base+'/challenge',{},token)
 let result=await auth(base+'/verify',{challenge_id:c.id,code:f.code},token)
 if(!result.user)result.user=u
 await remember(result);await loginRecord121();location.replace(await rpc('role')==='admin'?'/coach.html':'/')
 })
}catch(err){feedback(err.message)}}

async function loginRecord121(){
 try{
 const browser=localStorage.ycaBrowser121||crypto.randomUUID()
 localStorage.ycaBrowser121=browser
 await fetch('/api/desk',{method:'POST',headers:{Authorization:'Bearer '+await access(),'Content-Type':'application/json'},body:JSON.stringify({op:'login',browser}),signal:AbortSignal.timeout(4500)})
 }catch{}
}
function account(mode='login'){
if(getSession()){
if(role==='guest'){location.assign('/desk.html');return}
modal(t('我的帳戶','My account'),'<p>'+e(getSession().email)+'</p><nav style="display:flex;gap:8px;flex-wrap:wrap;margin:14px 0"><a class="btn" href="/desk.html">'+t('我的學院','My Academy')+'</a>'+(staff()?'<a class="btn" href="/family.html">'+t('續課與學習報告','Renewals & reports')+'</a><a class="btn" href="/learn">'+t('西洋棋基礎冒險','Learn chess')+'</a><a class="btn" href="/chess.html">'+t('下棋','Play chess')+'</a><a class="btn" href="/classroom.html#lessons">'+t('我的課程','My lessons')+'</a><a class="btn" href="/chess.html#live">'+t('會員對戰與比賽','Member games & cups')+'</a>':'')+'</nav><div class=actions>'+button(t('家庭專區','My family'),'myFamily()','')+button(t('收件匣','Inbox'),'inbox()','')+(role==='member'?button(t('報名與申請','Request desk'),'application6()'):'')+((staff()||role==='verify')?button('Authenticator','security6()'):'')+(role==='admin'?button('Send message','sendMail()')+'<a href="coach.html">Manage academy</a>':'')+(staff()?button('Admin panel','dlg.close();editor()'):'')+button(t('變更密碼','Change password'),"details13('password')")+(role==='member'?button(t('變更電子郵件','Change email'),"details13('email')"):'')+button(t('登出','Sign out'),'signout()','dark')+'</div>');return}
if(mode==='signup')return location.assign('/desk.html#register')
if(mode==='resend')return modal(t('重寄驗證信','Resend verification'),'<label>Email<input type=email name=email required></label>',t('寄出','Send'),async f=>{await auth('resend',{type:'signup',email:f.email});feedback(t('請查看信箱','Check your inbox if verification is pending.'))})
let forgot=mode==='forgot',signup=mode==='signup',title=forgot?t('忘記密碼','Forgot password'):signup?t('建立帳戶','Create account'):t('會員登入','Sign in')
modal(title,'<label>'+t('電子郵件','Email')+'<input name=email type=email required autocomplete=email></label>'+(forgot?'<p>'+t('我們會將重設連結寄到您的信箱。','We’ll email a password reset link.')+'</p>':'<label>'+t('密碼','Password')+(signup?' (12+)':'')+'<input name=password type=password '+(signup?'minlength=12 autocomplete=new-password':'autocomplete=current-password')+' required></label>')+'<div class=actions>'+(signup?'<label>'+t('確認密碼','Confirm password')+'<input type=password required name=repeat autocomplete=new-password></label><p>'+t('驗證信箱後，填寫家庭資料，等待審核。','Verify your email, then complete your family application for approval.')+'</p>':'')+(mode==='login'?'<label><input style="width:auto" type=checkbox name=stay> '+t('私人裝置記住登入（閒置15分鐘後登出）','Remember on a private device (15 min idle limit)')+'</label>'+button(t('忘記密碼？','Forgot password?'),"account('forgot')")+button(t('註冊','Register'),"account('signup')")+button(t('重寄驗證信','Resend verification'),"account('resend')"):button(t('返回登入','Back to sign in'),"account()"))+'</div>',forgot?t('寄送連結','Send reset link'):title,async f=>{
if(forgot){await auth('recover',{email:f.email});feedback(t('如果帳戶存在，請查收電子郵件與垃圾郵件。','If the account exists, check your email and spam folder.'));return}
if(signup&&f.password!==f.repeat)throw Error(t('密碼不一致','Passwords do not match'))
let a=await auth('token?grant_type=password',{email:f.email,password:f.password})
if(a.access_token){await remember(a,!!f.stay);let r=await rpc('role');if(['guest','member','admin'].includes(r))await loginRecord121();let next=sessionStorage.getItem('next12');sessionStorage.removeItem('next12');location.replace(r==='verify'?'/#security6':['admin','member'].includes(r)&&/^\/learn(?:\/[a-z]+(?:\/\d{2}(?:\/\d{2})?)?)?\/?$/.test(next)?next:r==='admin'?'/coach.html':r==='designer'?'/':r==='member'&&/^\/(chess|family|classroom|desk)\.html(#[a-z0-9-]*)?$/i.test(next)?next:'/desk.html')}else feedback(t('請先點選電子郵件中的確認連結，再登入。','Confirm the email link, then sign in.'))})}
async function inbox(mark=null){try{let a=await rpc('inbox',{mark});modal(t('收件匣','Inbox'),a.length?a.map(m=>'<article><strong>'+e(m.subject)+'</strong><br><small>'+e(new Date(m.sent).toLocaleString())+'</small><p>'+e(m.body)+'</p>'+(m.opened?'':button(t('標為已讀','Mark read'),'inbox('+Number(m.id)+')'))+'</article>').join(''):'<p>'+t('目前沒有訊息。','No messages yet.')+'</p>')}catch(err){alert(err.message)}}
function sendMail(){modal('New website message','<label>Confirmed member email<input type=email name=address required></label><label>Subject<input name=title maxlength=160 required></label><label>Message<textarea name=message rows=6 maxlength=5000 required></textarea></label><small>Delivered inside this website only.</small>','Send to inbox',async f=>{if(!confirm('Send to '+f.address+'?'))return;await rpc('send',f);modal('Delivered','<p>Message saved to the member inbox.</p>')})}
function reset(hash,token){
modal(t('重設密碼','Reset password'),'<label>'+t('新密碼（至少 12 個字元）','New password (12+ characters)')+'<input name=p type=password minlength=12 autocomplete=new-password required></label><label>'+t('再次輸入密碼','Repeat password')+'<input name=q type=password required autocomplete=new-password></label>',t('儲存新密碼','Save new password'),async f=>{
if(f.p!==f.q)throw Error(t('密碼不一致','Passwords do not match'))
if(!token)token=(await auth('verify',{type:'recovery',token_hash:hash}))?.access_token
if(!token)throw Error(t('請重新申請重設連結。','Request a new reset link.'))
await auth('user',{password:f.p},token,'PUT')
await auth('logout',null,token).catch(()=>{});token=null;await clear12();feedback(t('密碼已更新，請重新登入。','Password updated. Sign in again.'))})}
async function boot(){let h=new URLSearchParams(location.hash.slice(1))
if(h.has('activate')){
 const key=h.get('activate')
 history.replaceState(null,'',location.pathname)
 await loadSite()
 if(getSession())return feedback(t('請先登出，再重新開啟驗證連結。','Sign out first, then open the verification link again.'))
 return modal(t('啟用學院帳戶','Activate Academy account'),'<p>'+t('請僅驗證您本人申請的帳戶。驗證後將通知教練。','Only activate an account you requested. Your coach will be notified after verification.')+'</p>',t('啟用我的帳戶','Activate my account'),async()=>{
 const result=await auth('verify',{type:'email',token_hash:key})
 if(!result?.access_token||!result?.refresh_token)throw Error('Please sign in. 請登入。')
 await remember(result)
 location.replace('/desk.html#verified')
 })
}
if(['access_token','reset','error','error_description'].some(k=>h.has(k))){
history.replaceState(null,'',location.pathname);await clear12()
if(h.get('type')==='signup'&&h.get('access_token')&&h.get('refresh_token')){
try{
const a=h.get('access_token'),u=await auth('user',null,a,'GET')
if(u.email_confirmed_at&&confirm("Continue as · 確認登入 "+u.email+"?")){await remember({access_token:a,refresh_token:h.get('refresh_token'),user:u});location.replace('/desk.html#verified');return}}catch{feedback('Please sign in to confirm your account. 請重新登入。');return}
}
if(h.get('reset')||(h.get('type')==='recovery'&&h.get('access_token')))reset(h.get('reset'),h.get('access_token'))
else feedback(h.has('error')||h.has('error_description')?t('連結失效，請重新申請。','Link expired. Request a fresh link.'):t('電子郵件已確認，請登入。','Email confirmed. Please sign in.'))}
await loadSite();if(location.hash==='#account12'&&getSession())return account();if(location.hash==='#signin'&&!getSession())return account();if(location.hash==='#register'&&!getSession())return account('signup');if(role==='verify'||location.hash==='#security6'&&staff())return security6();if(location.hash==='#inbox11'&&role!=='guest')return inbox();if(location.hash==='#edit-site'&&staff())await editor()}

let pi=0,tab='Pages',device='Desktop',view='Draft',publishing=false,toastTimer
const demo=!!window.demoAssets
const page=()=>doc.pages[pi],section=()=>page().blocks[index]
function toolbar(){
let status=demo?'Offline preview':role==='admin'?'Administrator':'Website designer'
let title=editing?'Admin panel':status
return '<div class="staffbar row"><b><img class=mark alt="" src="'+asset('logo.webp')+'">'+title+' <small id="status">'+(editing?(dirty?'Unsaved changes':status):'')+'</small></b><div class=actions>'+
(editing?button('View website','exitEditor()','')+button('Save draft',"commit('save')",'')+button(demo?'Publish locally':'Publish website',"commit('publish')",''):button('Website editor','editor()',''))+
(!demo&&role==='admin'?'<a href="coach.html">Manage academy</a>':'')+(demo?'':button('My account','account()',''))+'</div></div>'}
function flash(msg){notice(msg);clearTimeout(toastTimer);toastTimer=setTimeout(()=>notice(''),3700)}
async function editor(){
 if(!staff()||editing)return
 try{let a=await rpc('edit',{action:'load'});doc=normal(a.doc);version=a.version;historyList=a.history||[];editing=true;index=0;pi=Math.max(0,doc.pages.findIndex(p=>p.slug===current()));tab='Pages';undoList=[];redoList=[];dirty=false;notice('');drawEditor()}catch(err){alert(err.message)}}
async function exitEditor(){if(publishing||dirty&&!confirm('Leave without saving the latest changes?'))return
 let slug=page().slug;dirty=false;editing=false;document.body.classList.remove('admin');notice('');history.replaceState(null,'','#/'+slug);await loadSite();window.scrollTo(0,0)}
function audit(d,draft=false){
 let errors=[],warnings=[],names=new Set(),bytes=new TextEncoder().encode(JSON.stringify(d)).length
 if(bytes>3950000)errors.push('Site exceeds the safe 4 MB limit. Remove large photos.')
 if(bytes>3000000)warnings.push('Site size is close to the limit.')
 if(!d.pages.some(p=>p.slug==='home'&&p.audience==='public'&&!p.start&&!p.end))errors.push('Keep Home public.')
 for(let p of d.pages){
 let label=p.en||p.slug
 if(!/^[a-z0-9-]{1,60}$/.test(p.slug)||names.has(p.slug))errors.push(label+' · Use a unique address with lowercase letters, numbers or hyphens.')
 names.add(p.slug)
 if(!p.en.trim()||!p.zh.trim())errors.push('Add both menu names for '+label)
 if(p.shop&&p.audience!=='hidden'&&!p.blocks.some(b=>b.kind==='product'&&b.audience!=='hidden'))warnings.push(label+' · no visible product listings')
 if(!p.blocks.length)warnings.push(label+' · no sections')
 for(let item of [p,...p.blocks]){
 if(item.start&&item.end&&Date.parse(item.start)>=Date.parse(item.end))errors.push(label+' · end must follow start')
 if(item===p)continue
 if(!draft&&item.gallery19==='Yes'&&item.audience!=='hidden'&&(!pic(item.image)||!item.alt))errors.push(label+' · Gallery photos require an image and a description.')
 if(item.kind==='product'){
 if(item.email&&!validEmail(item)&&orderURL(item))warnings.push(label+' · check the optional sales email')
 let issues=action=>((draft||p.audience==='hidden'||item.audience==='hidden'||demo)?warnings:errors).push(label+' · '+item.en.title+' · '+action)
 if(!item.zh.title.trim()||!item.en.title.trim())issues('Enter both names')
 if(!validPrice(item))issues('Enter a positive whole NT$ price')
 if(item.order&&!orderURL(item))issues('Check the HTTPS order link')
 if(item.stock!=='Sold out'&&!orderURL(item)&&!validEmail(item)&&!demo)issues('Add a sales email or order link')
 }
 if(item.en?.body==='Add details before publishing.'||item.zh?.body==='請在發布前填寫內容。')(draft||p.audience==='hidden'?warnings:errors).push(label+' · Replace template instructions before publishing')
 if(item.url&&!safeUrl(item.url))errors.push(label+' · use a valid https://, mailto:, tel: or # link')
 if(item.url?.startsWith('#/')&&!d.pages.some(x=>'#/'+x.slug===item.url))errors.push(label+' · missing destination '+item.url)
 if(item.image&&!item.alt)warnings.push(label+' · describe the image for screen readers')
 if(!item.zh.body||!item.en.body)warnings.push(label+' · check both translations')
 }
 let style={...d.theme,...p.style}
 let light=c=>{let a=c.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4);return a[0]*.2126+a[1]*.7152+a[2]*.0722}
 let contrast=(a,b)=>{let x=light(a),y=light(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
 if(contrast(color(style.ink,'#191d19'),color(style.paper,'#fffaf1'))<4.5)warnings.push(label+' · low contrast between text and background')
 if(contrast('#191d19',color(style.accent,'#ffca27'))<4.5)warnings.push(label+' · use a lighter button colour')
 }
 return {errors,warnings,bytes}
}
async function commit(action){
 if(publishing)return
 let a=audit(doc,action==='save')
 if(a.errors.length){switchTab('Checks');alert(a.errors[0]);return}
 if(action==='publish'&&!confirm((demo?'Update only this browser’s local preview?':'Publish this entire website now?')+(a.warnings.length?' Review '+a.warnings.length+' warning(s) under Checks.':'')))return
 publishing=true
 try{let sent=JSON.stringify(doc),r=await rpc('edit',{action,expected:version,doc:JSON.parse(sent)});version=r.version;historyList=r.history||[];dirty=sent!==JSON.stringify(doc);drawEditor(false);flash((action==='publish'?'Published':'Draft saved')+(demo?' on this device':'')+(dirty?' · newer edits unsaved':''))}catch(err){alert(err.message)}finally{publishing=false}}
function mark(){dirty=true;if($('#status'))$('#status').textContent='Unsaved changes'}
function snapshot(){undoList.push(JSON.stringify(doc));if(undoList.length>14)undoList.shift();redoList=[];mark()}
function change(fn){snapshot();fn();drawEditor(false)}
function revert(back){let from=back?undoList:redoList,to=back?redoList:undoList;if(!from.length)return;to.push(JSON.stringify(doc));doc=JSON.parse(from.pop());mark();drawEditor(false)}
async function restore(id){if(!confirm('Replace your working copy with this saved version? Publish separately to make it live.'))return;try{let item=await rpc('edit',{action:'restore',expected:id});if(item)change(()=>{doc=normal(item);pi=index=0;tab='Pages'})}catch(err){alert(err.message)}}
function switchTab(name){tab=name;drawEditor()}
function selectPage(i,name='Sections'){pi=i;index=0;switchTab(name)}
function move(list,i,j){if(j<0||j>=list.length||i===j||!list[i])return
 change(()=>{list.splice(j,0,list.splice(i,1)[0]);if(list===doc.pages){pi=j;index=0}else index=j})}
function addPage(copy=false){
 let n=doc.pages.length+1;while(doc.pages.some(x=>x.slug==='page-'+n))n++
 let p=copy?structuredClone(page()):pageModel('','新頁面 '+n,'New page '+n,[{...block('text','','','標題','Heading','請輸入內容','Add your text here.'),id:'body'}])
 p.slug='page-'+n;p.audience='hidden';if(copy){p.en+=' copy';p.zh+=' 副本'}
 change(()=>{doc.pages.push(p);pi=doc.pages.length-1;index=0;tab='Page settings'});flash('New page is hidden until you choose its audience.')}
function deletePage(){if(page().slug==='home'||!confirm('Remove this page and its sections?'))return
 change(()=>{doc.pages.splice(pi,1);pi=index=0;tab='Pages'})}
function addSection(copy=false){let b=copy?structuredClone(section()):block('text','','','標題','Heading','請輸入內容','Add your text here.');b.id='s'+crypto.randomUUID();change(()=>{page().blocks.push(b);index=page().blocks.length-1;tab='Edit section'})}
const obj=s=>s==='theme'?doc.theme:s==='page'?page():s==='style'?page().style:s==='block'?section():section()[s]
function update(s,k,v){if((k==='start'||k==='end')&&v)v=v.slice(0,16)+':00+08:00';obj(s)[k]=v;mark();preview()}
function field(s,k,label,type='text',choices=[]){
 let val=obj(s)[k]??'';if(k==='back19'&&!val)val='#10382f';if(type==='datetime-local')val=val.slice(0,16)
 let attr=' onfocus="delete this.dataset.touched" oninput="if(!this.dataset.touched){snapshot();this.dataset.touched=1}update(\''+s+'\',\''+k+'\',this.value)"'
 return '<label>'+e(label)+(choices.length?'<select'+attr+'>'+choices.map(x=>'<option '+(val===x?'selected':'')+'>'+e(x)+'</option>').join('')+'</select>':type==='area'?'<textarea rows=4'+attr+'>'+e(val)+'</textarea>':'<input type="'+type+'" value="'+e(val)+'"'+attr+'>')+'</label>'}
const pick=(s,k,label,choices)=>field(s,k,label,'text',choices)
function dates(s){return pick(s,'audience','Audience',['public','members','active','hidden'])+field(s,'start','From · Taiwan time','datetime-local')+field(s,'end','Until · Taiwan time','datetime-local')}
async function upload(el,s,key){
 let f=el.files[0],dest=obj(s);if(!f)return
 if(f.size>8000000||!['image/jpeg','image/webp','image/png'].includes(f.type))return alert('Choose PNG, JPEG or WebP under 8 MB.')
 if(!confirm('Do you have permission to publish this image? Staff history keeps previous versions.'))return
 try{
 const img=await createImageBitmap(f)
 if(img.width*img.height>36000000||!img.width||!img.height){img.close();throw Error()}
 const quality=doc.theme.quality19,max=key==='logo'?720:quality==='Detail'?2560:quality==='Economy'?1024:1600
 const encode=w=>{
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=Math.max(1,Math.round(w*img.height/img.width))
 const ctx=canvas.getContext('2d');ctx.imageSmoothingQuality='high';ctx.drawImage(img,0,0,canvas.width,canvas.height)
 const src=canvas.toDataURL('image/webp',quality==='Detail'?.91:quality==='Economy'?.73:.84)
 if(!pic(src))throw Error()
 return src
 }
 const w=Math.max(1,Math.floor(img.width*Math.min(1,max/Math.max(img.width,img.height)))),src=encode(w),sizes={}
 if(key==='image')for(const width of [320,640,1024,1600])if(width<w*.9)sizes[width]=encode(width)
 img.close()
 if(dest===obj(s))change(()=>{dest[key]=src;if(key==='image'){dest.imageSizes19=sizes;dest.imageWidth19=w}})
 }catch{alert('Use a smaller JPEG, PNG or WebP up to 36 megapixels.')}}
function media(s,k){let image=k==='logo'?logo(obj(s)):asset(pic(obj(s)[k]));return (image?'<img src="'+image+'" alt="Current '+k+'">':'')+'<label>Choose '+k+'<input type=file accept="image/png,image/jpeg,image/webp" onchange="upload(this,\''+s+'\',\''+k+'\')"></label>'+(obj(s)[k]?button(k==='logo'?'Restore original logo':'Remove image',"change(()=>{const b=obj('"+s+"');b."+k+"='';delete b."+k+"Sizes19;delete b."+k+"Width19})"):'')}
function design(s){return tools6(s)+field(s,'paper','Page background','color')+field(s,'ink','Text colour','color')+field(s,'accent','Buttons and information strip','color')+pick(s,'font','Heading type',['modern','classic','rounded',...fonts6])+field(s,'size','Heading size · 28–100','number')+field(s,'bodySize','Body size · 16–26','number')+field(s,'radius','Corner radius · 0–50','number')+field(s,'spacing','Section spacing · 12–110','number')+field(s,'width','Maximum width · 620–1560','number')+pick(s,'header','Navigation layout',['inline','stacked'])+field(s,'footer','Footer text')}
function rows(pages){
 let list=pages?doc.pages:page().blocks,target=pages?'doc.pages':'page().blocks'
 return list.map((x,i)=>'<div class="card '+(i===(pages?pi:index)?'chosen':'')+'" draggable=true ondragstart="event.dataTransfer.setData(\'text/plain\','+i+')" ondragover="event.preventDefault()" ondrop="event.preventDefault();move('+target+',Number(event.dataTransfer.getData(\'text/plain\')),'+i+')">'+button((i+1)+'   '+(pages?x.en:x.en.title||x.kind).slice(0,36),pages?'selectPage('+i+')':"index="+i+";switchTab('Edit section')",'wide quiet')+'<p class=sub>'+e(pages?'#/'+x.slug:x.kind)+' · '+e(x.audience)+'</p><div class=actions>'+(pages?button('Settings',"selectPage("+i+",'Page settings')"):'')+(i?button('Up','move('+target+','+i+','+(i-1)+')'):'')+(i<list.length-1?button('Down','move('+target+','+i+','+(i+1)+')'):'')+'</div></div>').join('')
}
function panel(){
 if(tab==='Chess Challenges')return control20()
 let p=page(),b=section(),s='block'
 if(tab==='Pictures')return media6()
 if(tab==='Templates')return library6()
 if(tab==='Pages')return '<p class=hint>Select a page to edit its sections. Drag cards to change the menu order.</p>'+button('+ Add page','addPage()','')+(doc.pages.some(x=>x.slug==='shop')?'':button('+ Add shop','addShop()',''))+rows(true)
 if(tab==='Page settings')return field('page','zh','Chinese menu name')+field('page','en','English menu name')+pick('page','menu','Show in menu',['yes','no'])+(p.slug==='home'?'<p class=hint>Home is always accessible.</p>':field('page','slug','Address after #/ · lowercase, digits, hyphens')+dates('page'))+button('Edit sections',"switchTab('Sections')",'')+button('Duplicate page','addPage(true)')+(p.slug!=='home'?button('Delete page','deletePage()','bad quiet'):'')
 if(tab==='Sections')return (p.shop?'<p class=hint>Set the price and a sales email or order link for each item. '+(p.audience==='hidden'?'Shop is hidden. Open Page settings to change Audience before publishing.':'Shop audience · '+e(p.audience))+'</p>':'')+'<div class=actions>'+button('+ Add product','addProduct()','')+button('+ Add section','addSection()','')+button('Page settings',"switchTab('Page settings')")+'</div>'+rows(false)
 if(tab==='Edit section'&&b)return '<div class=actions>'+button('All sections',"switchTab('Sections')")+button('Duplicate','addSection(true)')+button('Remove',"if(confirm('Delete this section?'))change(()=>{page().blocks.splice(index,1);tab='Sections'})")+'</div>'+reuse6()+(b.kind==='product'?productFields():pick(s,'kind','Layout',['hero','text','strip','faq'])+(b.kind==='text'?pick(s,'gallery19','Gallery photo',['No','Yes']):'')+dates(s)+field(s,'kicker','Hero eyebrow')+['zh','en'].map(k=>'<hr><strong>'+(k==='zh'?'繁體中文':'English')+'</strong>'+field(k,'title','Heading','area')+field(k,'body','Text · for strips use one line per item','area')+field(s,k==='zh'?'ctaZh':'ctaEn','Button label')).join('')+field(s,'url','Button link · #/trial or https://…')+'<small>Strip uses text only. FAQ shows the heading as a question.</small><hr>'+media(s,'image')+field(s,'alt','Image description')+pick(s,'side','Image position',['right','left'])+pick(s,'device','Display on',['Both','Desktop','Phone'])+field(s,'pad','Vertical padding · px','number')+field(s,'edge','Border · px','number')+field(s,'focus','Vertical crop · 0–100','number')+pick(s,'align','Text alignment',['left','center','right'])+field(s,'bg','Section background','color')+field(s,'ink','Section text','color')+button('Use page colours',"change(()=>{delete section().bg;delete section().ink})"))
 if(tab==='Appearance')return appearance19()
 if(tab==='Brand')return '<p class=hint>These defaults apply across the site. A page can have its own design.</p>'+media('theme','logo')+field('theme','name','Academy name')+field('theme','nameEn','English name')+field('theme','brandSize','Logo size · 66–156','number')+design('theme')
 if(tab==='Page design')return Object.keys(p.style).length?button('Restore global design',"change(()=>page().style={})")+design('style'):'<p class=hint>This page follows the site design. Copy the current colours, fonts, layout and footer to edit them independently.</p>'+button('Customise this page',"change(()=>{let {logo,name,nameEn,brandSize,...other}=doc.theme;page().style={ink:'#191d19',spacing:44,size:66,bodySize:18,width:1190,...other}})",'')
 if(tab==='History')return '<p class=hint>Restore a snapshot of all pages, then publish when ready. The newest 25 saves appear here.</p>'+ (historyList.map(h=>'<div class=card>'+button((h.live?'Publication ':'Draft ')+h.id,'restore('+Number(h.id)+')')+'<br><small>'+e(new Date(h.created).toLocaleString())+'</small></div>').join('')||'No saved versions yet.')
 let a=audit(doc);return '<p class=hint>'+doc.pages.length+' pages · '+Math.round(a.bytes/1000)+' KB<br>'+a.errors.length+' errors · '+a.warnings.length+' warnings</p>'+[...a.errors,...a.warnings].map(x=>'<p class=card>'+e(x)+'</p>').join('')+'<small>Checks names, page links, dates, size, image descriptions and basic theme contrast. Review translations and links manually.</small>'
}

function preview(){
 let f=$('iframe');if(!f)return
 let d=view==='Draft'?doc:visible(doc,view==='Member')
 f.style.maxWidth=({Desktop:'100%',Tablet:'768px',Phone:'390px'})[device]
 let style=window.demoCSS?'<style>'+window.demoCSS+'</style>':'<link rel="stylesheet" href="style.css">'
 f.srcdoc='<!doctype html><html lang="'+(lang==='zh'?'zh-Hant':'en')+'"><meta charset=utf-8>'+style+'<style>a,button{pointer-events:none}</style><body>'+site(d,page().slug,view==='Member')+'</body></html>'
}
function drawEditor(reset=true){
 let top=reset?0:$('.rail')?.scrollTop||0
 pi=Math.min(Math.max(pi,0),doc.pages.length-1);index=Math.max(0,Math.min(index,page().blocks.length-1));if(!page().style)page().style={}
 if(tab==='Edit section'&&!section())tab='Sections'
 document.body.classList.add('admin');$('#staff').innerHTML=toolbar()
 let menu=['Appearance','Chess Challenges','Templates','Pictures','Pages','Sections','Page design','Brand','History','Checks']
 let tabs=button('Shop','openShop()',page().shop?'on':'quiet')+menu.map(k=>button(k,"switchTab('"+k+"')",tab===k?'on':'quiet')).join('')
 let controls=(list,val,key)=>list.map(k=>button(k,key+"='"+k+"';drawEditor(false)",val===k?'on':'quiet')).join('')
 main.innerHTML='<div class=studio><div class=rail><div class=tabs>'+tabs+'</div><hr><div class=row>'+button('Undo','revert(true)')+button('Redo','revert(false)')+'</div><label>Current page<select onchange="selectPage(Number(this.value),tab===\'Edit section\'?\'Sections\':tab)">'+doc.pages.map((x,i)=>'<option value="'+i+'" '+(i===pi?'selected':'')+'>'+e(x.en)+'</option>').join('')+'</select></label><h2>'+e(tab)+'</h2>'+panel()+'</div><div class=canvas><div class=row><div class=actions>'+controls(['Desktop','Tablet','Phone'],device,'device')+'</div><div class=actions>'+controls(['Draft','Visitor','Member'],view,'view')+button(lang==='zh'?'English':'繁體中文','language()','')+'</div></div><small>'+(view==='Draft'?'Draft shows all sections, including hidden content.':'Simulated audience at the current time.')+' Use View website for live navigation.</small><iframe sandbox="" title="Page preview"></iframe></div></div>'
 $('.rail').scrollTop=top;preview()
}
window.addEventListener('beforeunload',ev=>{if(dirty){ev.preventDefault();ev.returnValue=true}})
async function myFamily(){
 try{
 const a=await rpc('family')
 const price=x=>'NT$'+Number(x).toLocaleString('en-US')
 let html=a.map(s=>'<section class=family5><h2>'+e(s.name)+' · '+e(s.level)+'</h2><b>'+e(s.left)+t(' 堂剩餘',' classes left')+' · '+t('應付 ','Due ')+price(Math.max(0,s.due))+'</b><p>'+(s.active?t('可使用課程','Active'):t('僅可查看紀錄','History only'))+(s.until?' · '+t('有效日期 ','Valid through ')+e(s.until):'')+'</p>'+
 '<h3>'+t('課程與進度','Lessons & progress')+'</h3>'+(s.lessons||[]).map(l=>'<details><summary>'+e(l.date)+' · '+e(l.title)+'</summary><p>'+e(l.status||'')+'</p>'+(l.skills||[]).map((k,i)=>'<div>'+e(k)+' · '+(l.scores?.[i]>=0?e(l.scores[i])+'/4':'—')+'</div>').join('')+'<p>'+e(l.feedback)+'</p><p>'+e(l.task)+'</p></details>').join('')+
 '<h3>'+t('繳費紀錄','Payment history')+'</h3>'+(s.payments||[]).map(p=>'<p>'+e(p.date)+' · '+price(p.amount)+' · +'+e(p.count)+t(' 堂',' classes')+'<br><small>'+e(p.id)+'</small></p>').join('')+
 '<h3>'+t('證書','Diplomas')+'</h3>'+(s.awards||[]).map(p=>'<div class=dip5><b>'+e(p.school)+'</b><h3>'+e(s.name)+'</h3>'+e(p.chapter)+'<br>'+e(p.coach)+' · '+e(p.date)+'<br>'+e(p.id)+'</div>').join('')+'</section>').join('')
 modal(t('家庭專區','My family'),a.length?html+button(t('列印紀錄','Print family report'),'print()',''):t('請聯絡教練連結帳號。','No visible records. Ask the coach to verify your family link.'))
 }catch(err){alert(err.message)}
}

boot()

