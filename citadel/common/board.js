'use strict'
let salePending=null,markItems=[],plannerGhost=null
function drawOne(i){
 const pos=cell(i.x,i.y),rows=mask(i),w=53*rows[0].length,h=52*rows.length
 const d=db[i.id],skin=variants[i.skin]
 ui.save()
 ui.translate(pos.x+w/2,pos.y+h/2);ui.rotate(i.r*PI/2)
 const x=-(i.r%2?h:w)/2,y=-(i.r%2?w:h)/2
 if(!skin||i.skin==='book'){
  ui.shadowColor='#5b230866';ui.shadowBlur=7;ui.shadowOffsetY=5
  ui.drawImage(images[i.id],x,y,-2*x,-2*y)
 }else{
  if(i.skin==='emerald')crop(ui,8,[0,0,64,65],x-6,y-4)
  if(i.skin==='fire')crop(ui,8,[156,104,114,115],x-9,y-4)
  if(i.skin==='lightning')crop(ui,8,[270,55,56,142],x-1,y-1,54,139)
  if(i.skin==='jewel'){ui.save();ui.globalAlpha*=.5;crop(ui,8,[269,0,57,55],x-2,y-3);ui.restore()}
  ui.shadowColor='#50220c68';ui.shadowBlur=9;ui.shadowOffsetY=7
  crop(ui,11,skin[2],x+skin[3],y+skin[4])
 }
 ui.restore()
 const [mx,my]=cells(i)[0],p=cell(mx,my)
 if(i.stamp){
  const rare=Relics.rare(i)
  dot(ui,p.x+9,p.y+10,10,10,rare?'#8a3c19':'#10554d')
  dot(ui,p.x+9,p.y+10,9.5,9.5,rare?'#ffdc63':'#5fffea',1.8)
  shine(ui,p.x+9,p.y+10,8,rare?'#ffdc63':'#84ffea')
 }
 if(i.l>1||i.infused||i.star||i.mate){
  const status=i.l>1?['','Ⅰ','Ⅱ','Ⅲ'][i.l]:i.mate?'∞':'＋'
  dot(ui,p.x+42,p.y+8,11,10,i.mate&&!fusion(i)?'#976077':'#ca780d')
  label(ui,status,p.x+42,p.y+8,15,'#fff4b1','#913909',2)
 }
 if(i.cut){
  dot(ui,p.x+10,p.y+40,14,14,'#593221');dot(ui,p.x+10,p.y+40,13,13,'#ffde86')
  ui.drawImage(images[i.cut],p.x-4,p.y+26,28,28)
 }
 if(i.extra){
  dot(ui,p.x+40,p.y+39,16,16,'#ffdc63')
  ui.drawImage(images[i.extra],p.x+25,p.y+24,30,30)
 }
}
function outline(i,color){
 for(let [x,y] of cells(i)){
  let p=cell(x,y)
  ui.beginPath();ui.roundRect(p.x+2,p.y+2,49,48,10);ui.strokeStyle=color;ui.lineWidth=3;ui.stroke()
 }
}
function boardGuides(bag){
 const focus=drag?.active?drag.board&&drag.valid?drag.q:null:selected||storeItem
 const marked=markItems.length?markItems:focus&&bag.includes(focus)?[focus]:[]
 if(!focus&&!drag&&!['book','stats','backpack'].includes(modal))return
 const touched=marked.flatMap(cells)
 const axisLabel=(str,x,y,on)=>{
  if(on)rounded(ui,x-10,y-8,20,16,8,'#137f70')
  label(ui,str,x,y+1,13,on?'#fffced':'#955b2d','#fff5dd',on?0:1.4)
 }
 for(let x=0;x<columns;x++)axisLabel(String.fromCharCode(65+x),cell(x,0).x+26,50,touched.some(([j])=>j===x))
 for(let y=0;y<rows;y++)axisLabel(y+1,695,cell(0,y).y+26,touched.some(([,j])=>j===y))
 // A shared corner never counts. Show sockets where the actual tag and
 // resonance rules would activate, even for an object still in the store.
 const piece=drag?.i||focus
 if(!piece||!support(piece)||modal==='backpack'||!prep())return
 if(!drag&&FirstSteps.enabled()&&profile.clears===1&&inside(piece)&&inventory.some(g=>supports(piece,g)))return
 const others=inventory.filter(i=>i!==piece),gems=others.filter(skill)
 for(let y=0;y<rows;y++)for(let x=0;x<columns;x++){
  if(!openCell(x,y)||at(x,y,null,others)||inside(piece)&&x===piece.x&&y===piece.y)continue
  const test={...piece,x,y}
  const count=gems.filter(g=>supports(test,g,others)).length
  if(!count)continue
  const p=cell(x+.5,y+.5)
  if(FirstSteps.enabled()&&profile.clears<=1){
   rounded(ui,p.x-22,p.y-22,44,44,9,'#63d6c56b')
   dot(ui,p.x,p.y,16,16,'#00a699bb',2)
  }
  dot(ui,p.x,p.y,8,8,count>1?'#008e83':'#219db199')
  shine(ui,p.x,p.y,6,'#a7faff')
 }
}
function drawItems(){
 const moving=drag?.active,draft=moving&&drag.board?drag.q:null
 const exchange=moving&&drag.swap
 const bag=exchange?exchange.bag.filter(i=>i!==exchange.dest):moving?inventory.filter(i=>i!==drag.i):inventory
 const preview=exchange?exchange.bag:draft&&drag.valid?[...bag,draft]:bag
 drawLocks();Weave.paint();boardGuides(preview);FirstSteps.socket()
 for(const [index,i] of bag.entries()){
  if(!TableArrival.pending()){drawOne(i);continue}
  const m=mask(i),p=cell(i.x+m[0].length*.5,i.y+m.length*.5)
  ui.save();TableArrival.place(index,false,p.x,p.y);drawOne(i);ui.restore()
 }
 if(isCut(drag?.i||selected||storeItem))for(const host of cutHosts(drag?.i||selected||storeItem)){
  outline(host,drag?.host===host?'#ffb510':'#12bda3')
 }
 if(draft){
  ui.save();ui.globalAlpha=drag.valid?.88:.5;drawOne(draft);ui.restore()
  outline(draft,drag.valid?'#58c93f':drag.pendingSwap?'#ffa01d':'#f65336')
 }
 for(const [n,i] of preview.entries()){
  for(let j=n+1;j<preview.length;j++){
   const o=preview[j],p=edge(i,o)
   if(!p||Math.min(TableArrival.portion(j,false),TableArrival.portion(n,false))<.48)continue
   const connected=pathHint(i,o)||pathHint(o,i)||supports(o,i,preview)||supports(i,o,preview)||gearLink(o,i,preview)||gearLink(i,o,preview)
   const bonded=i.mate===o.uid
   const pair=pairKey(i.id,o.id)
   const ready=gear(i)&&gear(o)&&(i.id===o.id&&i.l===o.l&&i.l<3||gearPairs.some(r=>r.key===pair))||
    !i.mate&&!o.mate&&!i.extra&&!o.extra&&(skillPairs.some(r=>r.key===pair)||supportPairs.some(r=>r.key===pair)||cutPairs.some(r=>r.key===pair))
   if(connected){
    const crystal=i.skin==='jewel'?i:o,lightning=i===crystal?o:i
    if(crystal.skin==='jewel'&&lightning.skin==='lightning'&&lightning.x===crystal.x&&lightning.y===crystal.y+1&&!lightning.r){
     link(ui,{x:p.x,y:p.y-2},{x:p.x,y:p.y+51})
    }
    dot(ui,p.x,p.y,7,7,'#00a6c3')
    shine(ui,p.x,p.y,10,'#2eeeff')
   }
   if(ready||bonded){
    if(bonded)dot(ui,p.x,p.y,10,10,'#f89e00')
    shine(ui,p.x,p.y,bonded?17:14,'#ffa214')
   }
  }
 }
 if(exchange?.back)outline(exchange.back,'#169d9d')
 if(moving&&drag.pendingSwap&&!exchange&&!drag.swapSlot){
  const p=cell(drag.swapX+.5,drag.swapY+.5)
  const u=prefs.motion?bound((performance.now()-drag.holdStart)/swapDelay,0,1):1
  ui.save();dot(ui,p.x,p.y,20,20,'#4c301ddb')
  ui.beginPath();ui.arc(p.x,p.y,18,-PI/2,TAU*u-PI/2)
  ui.lineWidth=3;ui.strokeStyle='#ffda77';ui.stroke()
  label(ui,'⇄',p.x,p.y-1,24,'#ffefac','#70390b',0)
  ui.restore()
 }
 if(plannerGhost&&modal==='stats'){
  ui.save();ui.globalAlpha=.68;drawOne(plannerGhost);ui.restore()
  outline(plannerGhost,'#7db923')
 }
 if(!moving&&selected&&inside(selected))outline(selected,'#ffad0b')
 if(typeof drawGridCursor==='function')drawGridCursor()
 if(!moving)for(const i of markItems)if(inside(i))outline(i,'#149f88')
 if(moving&&!draft){
  const {x,y}=drag.pos,i=drag.q,d=db[i.id]
  const w=d.width,h=d.height,k=Math.min(80/w,80/h)
  ui.save();ui.globalAlpha=.92
  ui.translate(x,y);ui.rotate(i.r*PI/2)
  ui.shadowColor='#4b201384';ui.shadowBlur=18;ui.drawImage(images[i.id],-w*k/2,-h*k/2,w*k,h*k)
  ui.restore()
 }
}
function drawShop(){
 if(modal==='backpack'||reviewing()){
  const final=reviewing(),b=final?build():hero,r=final?run.record.at(-1):stageStats
  const metrics=[
   ['W03','主攻威力',round(b.power)],['A03','傷害減免',round(b.defense)],['S12','融合觸發',(r?.combos||0)+' 次'],['W17','本區擊退',(r?.kills||0)+' / '+(final?mobCount():waveSize)]
  ]
  metrics.forEach(([id,title,v],j)=>{
   const x=751+j*111
   ui.save();TableArrival.place(j,true,x,519)
   const d=db[id],k=Math.min(46/d.width,44/d.height)
   ui.drawImage(images[id],x-d.width*k/2,487-d.height*k/2,d.width*k,d.height*k)
   label(ui,title,x,520,14,'#965922','#fff2d4',1)
   label(ui,v,x,545,20,'#63300f','#fff2d4',2,90)
   ui.restore()
  })
  if(final){label(ui,'最後配置　·　唯讀',911,607,17,'#8f5525','#fff2d4',1);return}
  label(ui,'背包唯讀',886,607,16,'#8f5525','#fff2d4',1)
  label(ui,'?',988,607,21,'#8f5525','#fff1d2',2)
 }else if(lab)drawSamples()
 else if(phase==='ready')label(ui,'清場後免費選擇一件戰利品',914,503,20,'#965922','#fff2d4',1)
 else{
  const selectedIndex=bought?offers.indexOf(bought):offer
  for(let j=0;j<4;j++){
   const t=tileArt[j],x=751+j*111,price=payable(j)
   ui.save()
   TableArrival.place(j,true,x,516)
   ui.save()
   if(bought&&j!==selectedIndex)ui.globalAlpha*=.32
   crop(ui,9,t,694+t[0],448)
   if(j!==1){
    const g=ui.createLinearGradient(0,463,0,568);g.addColorStop(0,'#ffe7c900');g.addColorStop(1,'#ffe7c9c9')
    rounded(ui,700+j*111,455,103,111,15,g)
   }
   if(j===1&&selectedIndex!==1){
    ui.beginPath();ui.roundRect(811,454,105,114,15);ui.clip()
    crop(ui,9,[125,11,90,103],810,453,107,116)
   }
   if(originalDeals){
    const r=shopArt[j];crop(ui,11,r,700+r[0],60+r[1])
   }else{
    const d=db[offers[j]],s=Math.min(76/d.width,68/d.height)
    ui.save();ui.shadowColor='#64311159';ui.shadowBlur=8;ui.shadowOffsetY=5
    ui.drawImage(images[d.id],x-d.width*s/2,494-d.height*s/2,d.width*s,d.height*s)
    ui.restore()
   }
   if(bought&&j===selectedIndex)label(ui,'已選取',x,550,17,'#6e3b0a','#fff5c7',3)
   else{

    label(ui,db[offers[j]].name,x,548,Math.min(16,89/db[offers[j]].name.length),'#633d25','#fff4da',2)
   }
   ui.restore()
   if(!bought)Weave.draft(j,x)
   if(!bought&&offers[j]===wishedId()){
    rounded(ui,x-49,455,43,21,9,'#087d73')
    label(ui,'追蹤',x-27,466,13,'#fff8e0','#116755',1)
   }
   if(j===selectedIndex){
    ui.save();ui.shadowBlur=13;ui.shadowColor='#ffaa00';ui.beginPath();ui.roundRect(x-53,452,106,116,18)
    ui.lineWidth=4;ui.strokeStyle='#ffb32d';ui.stroke();ui.lineWidth=1;ui.strokeStyle='#fffedb';ui.stroke();ui.restore()
    crop(ui,10,[157,0,46,48],766+j*111,448)
   }
   ui.restore()
  }
 }
 if(lab&&modal!=='backpack')label(ui,'試排',758,608,21,'#884818','#fff2ce',2)
 else{
 coinStack(ui,700,577)
 label(ui,gold,783,608,gold>999?21:28,'#502808','#fff1cf',2)
 }
 if(lab&&modal!=='backpack')label(ui,'清空',989,607,15,'#884818','#fff2ce',2)
 else if(modal!=='backpack'){
  ui.save()
  if(!prep()||bought||gold<refreshFee())ui.globalAlpha=.4
  ui.filter='brightness(0.45) sepia(.85) saturate(1.9)'
  crop(ui,7,[944,579,40,42],962,591,27,29);ui.restore()
  label(ui,refreshFee()===0?'換':'—',1003,607,16,bought?'#b99274':'#76431b','#fff4de',2)
 }
}
const gridPoint=p=>[Math.floor((p.x-707)/53),Math.floor((p.y-59)/52)]
const slotButtons=[]
for(let j=0;j<slots;j++){
 const b=document.createElement('button')
 b.className='slot';b.dataset.n=j
 $('slots').append(b);slotButtons.push(b)
}
function slotAt(e){
 const t=document.elementFromPoint(e.clientX,e.clientY)?.closest('.slot')
 return t?Number(t.dataset.n):-1
}
function chooseShop(j){
 resetChoice();offer=j
 // An offer is not a live inventory instance until pay() commits it.
 storeItem={id:offers[j],x:0,y:0,skin:'',r:0,l:1,uid:-1};Weave.adorn(storeItem,j)
}
function beginDrag(e,i,dx,dy){
 if(!e.isPrimary||e.button!==0||!i||drag)return
 e.preventDefault();$('toast').hidden=true
 drag={i,dx,dy,origin:point(e),pos:point(e),id:e.pointerId,active:false,q:{...i},slot:-1}
 if(e.isTrusted)e.currentTarget.setPointerCapture(e.pointerId)
}
function placeFromOther(e,i){
 const [x,y]=offsets(i)[0]
 beginDrag(e,i,x,y)
}
function rotateItem(){
 if(!prep()||modal)return
 if(drag){
  const d=drag
  const h=mask(d.q).length
  ;[d.dx,d.dy]=[h-1-d.dy,d.dx]
  d.q.r=(d.q.r+1)%4
  d.active=true;previewDrag();return
 }
 const i=selected||storeItem
 if(!i)return
 if(!inside(i)){
  if(selected)checkpoint()
  i.r=(i.r+1)%4
  if(i===storeItem)renderUI()
  else changed()
  return
 }
 const q={...i,r:(i.r+1)%4}
 // Keep the item against the nearest wall when its extent changes.
 q.x=Math.min(q.x,columns-mask(q)[0].length);q.y=Math.min(q.y,rows-mask(q).length)
 if(fits(q,i))commitPlacement(i,q)
 else say('旋轉後會重疊，可拖起再按 R')
}
const swapDelay=320
function prepareExchange(d,x,y){
 const plan=!d.valid&&(d.board||d.slot>=0)?swapPlan(d.i,d.q,d.slot):null
 const tag=plan?[plan.other.uid,d.slot,d.board?x:'',d.board?y:'',d.q.r].join('/'):null
 d.swap=null;d.pendingSwap=plan;d.swapSlot=d.slot>=0
 if(d.holdTag!==tag){
  d.holdTag=tag;d.holdStart=performance.now();d.armed=false
  if(!plan)return
  const since=d.holdStart
  d.swapX=x;d.swapY=y
  const tick=t=>{
   if(drag!==d||since!==d.holdStart||d.holdTag!==tag||d.armed)return
   if(t-since>=swapDelay){
    d.armed=true;sound('hover');previewDrag()
   }else{
    if(prefs.motion&&!d.swapSlot)clearPanel()
    requestAnimationFrame(tick)
   }
  }
  requestAnimationFrame(tick)
 }
 if(!plan||!d.armed)return
 d.swap=plan;d.valid=true
}
function previewDrag(){
 const d=drag,[x,y]=gridPoint(d.pos)
 d.board=inBag(x,y)
 d.q.x=x-d.dx;d.q.y=y-d.dy
 d.host=d.board&&isCut(d.i)&&at(x,y,d.i)
 d.valid=d.board&&(d.host?accepts(d.i.id,d.host)&&d.host.cut!==d.i.id:fits(d.q,d.i))&&(d.i!==storeItem||buyAllowed())
 prepareExchange(d,x,y)
 const storable=d.slot>=0&&(!stash[d.slot]||stash.includes(d.i)||!!d.swap)
 slotButtons.forEach((b,j)=>{
  b.classList.toggle('accept',d.slot===j&&storable)
  b.classList.toggle('reject',d.slot===j&&!storable&&!d.pendingSwap)
  b.classList.toggle('waiting',d.slot===j&&!!d.pendingSwap&&!d.swap)
  b.classList.toggle('swapSource',!!d.swap&&d.swap.src===j)
 })
 $('lab').hidden=true;$('card').hidden=true;$('recap').hidden=true
 let msg
 if(d.pendingSwap){
  const other=d.pendingSwap.other
  const change=d.swap&&layoutDelta(topology(inventory),topology(d.swap.bag))
  msg=(d.swap?'放手交換':'稍停可交換')+'　'+nameOf(d.i)+' ⇄ '+nameOf(other)+(change?'　·　'+change:'')
 }else if(d.board){
  const bag=[...inventory.filter(i=>i!==d.i),d.q]
  const matches=bag.filter(i=>skill(i)&&(i===d.q||supports(d.q,i,bag)||gearLink(d.q,i,bag)))
  if(!d.valid)msg=d.i===storeItem&&!buyAllowed()?'本區已選取':d.host?d.host.cut===d.i.id?'已鑲上同款寶石':'適用於'+cutDescription(d.i.id):pocketMessage(cells(d.q))||'重疊或越界　·　按 R 旋轉'
  else if(d.host)msg=(d.host.cut?'換入':'鑲嵌')+nameOf(d.i)+'　→　'+nameOf(d.host)
  else if(isCut(d.i))msg='放下暫存，或直接疊到亮框的物品上鑲嵌'
  else if(matches.length)msg=matches.map(i=>{
   const s=stats(i,bag)
   return nameOf(i)+'　'+[statLine(s),extraLine(s)].filter(Boolean).join(' · ')
  }).join('　／　')
  else if(support(d.i))msg=parts(d.i).includes('S12')?'共鳴要同時貼住兩件技能，試試藍色標記':'放到相容技能上下左右的空格，藍光表示連接'
  else msg='放開即可上陣　·　按 R 旋轉'
  if(d.valid){
   const delta=!d.host&&layoutDelta(topology(inventory),topology(bag))
   msg=coords(d.q)+'　'+(delta||msg)
   const tile=x+8*y
   if(tile!==d.tile&&delta)sound('hover')
   d.tile=tile
  }
 }else msg=d.slot<0?'拖到棋盤或暫存格':storable?'放入暫存，戰鬥中不生效':'這一格已佔用'
 if(!d.pendingSwap&&!d.board&&storable&&inside(d.i))msg=layoutDelta(topology(inventory),topology(inventory.filter(i=>i!==d.i)))||msg
 $('hint').hidden=false;$('hint').textContent=msg
 clearPanel()
}
function movePointer(e){
 if(!drag||drag.id!==e.pointerId)return
 drag.pos=point(e);drag.slot=slotAt(e)
 if(!drag.active&&dist(drag.origin,drag.pos)<5)return
 drag.active=true;previewDrag()
}
function endPointer(e){
 if(!drag||drag.id!==e.pointerId)return
 movePointer(e)
 const d=drag;drag=null
 if(d.active){
  if(d.swap)exchange(d.i,d.q,d.slot,d.swap.other)
  else if(d.slot>=0)commitPlacement(d.i,d.q,d.slot)
  else if(d.board)commitPlacement(d.i,d.q)
  else say('已取消放置')
 }else if(lab&&lab.held===d.i)labInsert(d.i)
 renderUI()
}
function cancelDrag(){
 if(!drag)return
 drag=null;renderUI()
}
window.addEventListener('pointermove',movePointer)
window.addEventListener('pointerup',endPointer)
window.addEventListener('pointercancel',cancelDrag)
window.addEventListener('lostpointercapture',e=>{if(drag?.id===e.pointerId)cancelDrag()})
$('bag').onpointerdown=e=>{
 if((modal&&modal!=='backpack')||!e.isPrimary||e.button!==0||drag)return
 const [x,y]=gridPoint(point(e)),i=at(x,y)
 if(modal==='backpack'){selected=i;renderUI();return}
 if(!prep())return
 const prev=storeItem||selected
 if(!openCell(x,y)&&inBag(x,y)){pocketHint(x,y);return}
 if(i&&isCut(prev)&&accepts(prev.id,i)){socketGem(prev,i);return}
 if(!i&&prev){
  const [dx,dy]=offsets(prev)[0]
  commitPlacement(prev,{...prev,x:x-dx,y:y-dy})
  return
 }
 resetChoice();selected=i
 if(i)beginDrag(e,i,x-i.x,y-i.y)
 renderUI()
}
slotButtons.forEach((b,j)=>{
 b.onpointerdown=e=>{
  if(!prep()||modal||drag||!e.isPrimary||e.button!==0)return
  if(!stash[j]){
   const prev=storeItem||selected
   if(prev)commitPlacement(prev,null,j)
   return
  }
  resetChoice();selected=stash[j];placeFromOther(e,selected);renderUI()
 }
 b.onclick=e=>{if(!e.detail&&prep()&&!modal){
  if(stash[j]){resetChoice();selected=stash[j];renderUI()}
  else if(selected||storeItem)commitPlacement(selected||storeItem,null,j)
 }}
})
deals.forEach((b,j)=>{
 b.onpointerdown=e=>{
  if(lab&&e.isPrimary&&e.button===0)return labLoadout(j)
  if(!prep()||bought||modal||!e.isPrimary||e.button!==0||drag)return
  if(offer!==j)chooseShop(j)
  placeFromOther(e,storeItem);renderUI()
 }
 b.onclick=e=>{if(lab&&!e.detail)return labLoadout(j);if(!e.detail&&prep()&&!modal&&!bought){chooseShop(j);renderUI()}}
})
$('refresh').onclick=()=>modal==='backpack'?openModal('guide'):lab?labLoadout(-1):refresh()
$('undo').onclick=undo
// Pointer shortcuts are routed by controls.js, including rotation during a drag.

// Only repaint the transient glint while it is visible.
function ringPlacement(i,linked){
 if(window.Pouch?.owns())return Pouch.highlight(i,linked)
 if(!prefs.motion||!showingPanel())return
 const [x,y]=cells(i)[0],p=cell(x+.5,y+.5)
 const origin=performance.now(),life=linked?430:300
 function frame(time){
  if(modal||drag||!showingPanel()||selected!==i&&!(lab&&!selected&&inside(i))){clearPanel();return}
  const u=bound((time-origin)/life,0,1)
  clearPanel()
  if(u>=1)return
  ui.save();ui.globalAlpha=(1-u)**1.4
  for(const [x,y] of cells(i)){
   const b=cell(x,y),k=4*u
   ui.strokeStyle=linked?'#fff9b7':'#ffefc7';ui.lineWidth=3*(1-u)+1
   ui.beginPath();ui.roundRect(b.x+2-k,b.y+2-k,49+k*2,48+k*2,9+2*k);ui.stroke()
  }
  if(linked)for(let j=0;j<7;j++){
   const a=2*PI*j/7+.22+u*.3,r=17+31*Math.sin(u*PI/2)
   shine(ui,p.x+Math.cos(a)*r,p.y+Math.sin(a)*r-16*u,10-5*u,j%2?'#ffac0f':'#42ffee')
  }
  ui.restore();requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame)
}
