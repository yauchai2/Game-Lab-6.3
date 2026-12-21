'use strict'
// Rewards are projections over the same ground and camera as the fight.
// Merely inspecting a drop must never allocate an item, roll loot or save.
window.TrailUI=(()=>{
 const field=node('section',document.body,null,'finds')
 field.id='finds';field.hidden=true;field.ariaLabel='戰利品，四選一'
 const row=node('div',field,null,'groundDrops')
 const read=node('div',field,null,'pickInfo')
 read.setAttribute('aria-live','polite')
 const gearBag=button(field,'',()=>pack(index),'fieldBag','bag')
 gearBag.ariaLabel=gearBag.title='整理背包（B）'
 const actions=node('div',field,null,'findActions')
 const back=button(actions,'',()=>{undo();sync()},'unpick','back')
 back.ariaLabel=back.title='復原上一步（Z）'
 const branches=node('div',field,null,'branches')
 const pathNote=node('small',branches.parentNode,null,'pathNote')
 pathNote.hidden=true;pathNote.role='status'
 let pathEnd=0
 const noteRoute=j=>{
  if(!prefs.tips)return
  const ahead=Landplay.forecast()
  pathNote.textContent=(ahead?ahead+' · ':'')+(usingPad||touchMode()?'':(j+1)+' · ')+(j?'精英出沒 · 偏向武器':'平穩路線 · 偏向寶石')
  pathNote.hidden=false;pathEnd=performance.now()+2300
 }
 const trace=button(field,'',()=>Road.discover(),'trackEvent')
 trace.title='看看發生了甚麼（F）';trace.id='meetOnTrail'
 let pinned=-1,compareAt=-1,weaponAt=-1
 let previous,signature='',plans=[],index=-1,packing=false,picking=false,hover=-1
 let landed=0,picked=0,cache='',oldHeading=null,lastEdit
 const inField=()=>!trial&&!lab&&!atHome()&&phase==='shop'&&!!report&&!FieldTools.playing
 const choosing=()=>inField()&&!bought&&offers.length===4&&Voyage.ready('market')
 const active=()=>choosing()&&!packing
 const plan=j=>{
  const r=packing&&offer===j&&storeItem?.id===offers[j]?storeItem.r:0
  const i={id:offers[j],x:0,y:0,skin:'',r,l:1,uid:-1}
  const rune=Weave.roll(j)
  if(rune?.grade)i.rune11={...rune}
  const host=isCut(i)?Adventure8.host(i.id):null
  const alt=host?null:Finds.socket(i)
  const original=host?null:FirstSteps.suggestion(i,true)
  const useArm=alt&&(!original||weaponAt===j)
  const link=useArm?null:original
  const q=host?null:useArm?alt.spot:link?.spot||planMove([i])?.q
  const slot=!host&&!q?stash.indexOf(null):-1
  const quick=!host&&!q&&Techniques.enabled()?Finds.quick[i.id]:null
  return {i,q,link,host,slot,alt,arm:useArm?alt.plan:null,dual:!!(original&&alt),quick}
 }
 const effectOf=p=>p.quick||p.arm?.tip||(p.link?nameOf(p.link.skillItem)+'  '+p.link.description:
  (p.host?'鑲入'+nameOf(p.host)+' · ':'')+Pouch.detailsText(p.i).split('。')[0])
 function compare(j){
  if(!active()||!plans[j])return
  Pouch.hideHint();compareAt=compareAt===j?-1:j
  show(j)
 }
 function swapMode(){
  if(index<0||!plans[index]?.dual)return
  Pouch.hideHint();weaponAt=weaponAt===index?-1:index
  plans=offers.map((_,j)=>plan(j));show(index);sound('socket')
 }
 function show(j,preview=false){
  if(!plans[j]||bought||packing)return
  const {i,q,link,host,slot,arm,dual,quick}=plans[j]
  index=j
  if(!preview)pinned=j
  Array.from(row.children).forEach((b,k)=>{
   b.setAttribute('aria-pressed',String(j===k))
   b.classList.toggle('comparing',compareAt===k)
  })
  read.replaceChildren()
  const title=button(read,'',take,'takeDrop')
  const name=node('b',title,nameOf(i))
  const verb=quick?'當場用':host?'鑲入'+nameOf(host):q?'拾取':slot>=0?'暫存':'整理背包'
  title.ariaLabel=verb+' '+nameOf(i)
  node('span',title,verb)
  const current=plans[j],other=plans[compareAt]
  const line=effectOf(current)
  const hint=arm?arm.title+' · '+line:line
  textLine(read,hint,'dropEffect')
  if(other&&other!==current)
   textLine(read,nameOf(other.i)+' · '+effectOf(other),'otherEffect')
  else if(other)textLine(read,usingPad?'左右比較 · B 收起':touchMode()?'點另一件比較':'指向另一件比較 · Esc 收起','otherEffect')
  else{
   if(i.rune11)textLine(read,Weave.desc(i.rune11),'inscription')
   if(!host&&!q&&!quick)textLine(read,slot>=0?'暫存不生效':'放不下 · 可改取素材')
   const change=arm?arm.title:nextFlourish()
   if(change&&!dual)textLine(read,arm?'本趟 · 取代'+evolution[arm.id][0]:'本趟 · 任選皆得 '+change.replace('普攻 · ',''),'lifetime')
  }
  const tools=node('div',read,null,'lootTools')
  if(dual){
   const label=arm?'改貼技能':'改貼'+discipline().name
   const b=button(tools,(usingPad?'Y ':touchMode()?'':'R ')+label,swapMode)
   b.ariaPressed=String(!!arm);b.title=arm?'改為輔助技能':current.alt.plan.tip
  }
  const compareButton=button(tools,(usingPad?'LT ':touchMode()?'':'X ')+(other?'收起比較':'比較'),()=>compare(other?compareAt:j))
  compareButton.ariaPressed=String(!!other);compareButton.title='右鍵釘住一件，指向另一件比較'

  name.style.setProperty('--gleam',light(i))
  frame()
 }
 const light=i=>['#fff7be','#a2eeff','#ffe170','#e6adff','#ffad58'][i.rune11?.grade||0]
 function reset(){
  index=hover=pinned=compareAt=weaponAt=-1;read.replaceChildren()
  for(const b of row.children){b.setAttribute('aria-pressed','false');b.classList.remove('comparing')}
  if(plans.some(p=>p.dual&&p.arm)&&!bought)plans=offers.map((_,j)=>plan(j))
 }
 function spawn(){
  reset();row.replaceChildren();landed=performance.now();cache=''
  plans=offers.map((id,j)=>{
   const p=plan(j)
   const b=button(row,'',null,'fieldDrop')
   b.ariaLabel=db[id].name+'，第 '+(j+1)+' 件'
   b.dataset.loot=j;b.setAttribute('aria-pressed','false')
   b.style.setProperty('--gleam',light(p.i))
   b.style.setProperty('--step',j+'')
   node('i',b)
   ItemStage.preview(b,id)
   const preview=()=>{show(j,true);if(compareAt<0)Pouch.inspect(b,plans[j].i,'本趟有效',plans[j])}
   b.onfocus=()=>{if(Pouch.inspecting(b)&&active())preview()}
   b.onblur=Pouch.hideHint
   b.onpointerenter=e=>{
    if(e.pointerType==='mouse'&&active()){
     hover=j;preview()
    }
   }
   b.onpointerleave=e=>{
    if(e.pointerType!=='mouse')return
    Pouch.hideHint()
    if(hover!==j)return
    hover=-1
    if(pinned>=0&&pinned!==index)show(pinned)
   }
   b.oncontextmenu=e=>{
    e.preventDefault();e.stopPropagation()
    if(e.pointerType==='touch'||contact)return
    const blocked=!p.q&&!p.host&&!p.quick&&p.slot<0
    if(Techniques.enabled()&&!blocked&&compareAt!==j)compare(j)
    else{show(j);pack(j)}
   }
   // Take a snapshot before focus. A hover or keyboard focus before the
   // first press must not spend the choice on either a touch screen or a mouse.
   let confirmed=false,contact=null,studied=false
   b.onpointerdown=e=>{
    confirmed=e.button===0&&pinned===j;studied=false
    if(e.pointerType!=='touch'||!e.isPrimary||!active())return
    contact=e
    // Inspect in place. Releasing a long press, even on a pinned item,
    // must never spend a reward or send the gesture into the bag.
    Pouch.inspect(b,plans[j].i,'本趟有效',plans[j],()=>{
     if(contact!==e||!active())return false
     confirmed=false;studied=true;show(j,true)
     return true
    })
   }
   b.onpointermove=e=>{
    if(contact&&Math.hypot(e.clientX-contact.clientX,e.clientY-contact.clientY)>12){
     contact=null;confirmed=false;studied=true;Pouch.hideHint()
    }
   }
   b.onpointerup=()=>{contact=null}
   b.onpointercancel=()=>{contact=null;confirmed=false;Pouch.hideHint()}
   b.onclick=e=>{
    if((studied&&e.detail)||picking||!active())return
    if(e.detail?confirmed&&index===j:pinned===j)take()
    else show(j)
    confirmed=false
   }
   return p
  })
  gearBag.hidden=false
 }
 function pack(j=-1){
  if(!inField()||modal||picking)return
  packing=true
  if(!bought&&j>=0&&offers[j])chooseShop(j)
  else resetChoice()
  bagOpen=true;sound('bag');renderUI()
 }
 function reopen(){
  if(modal||!inField())return
  packing=false;signature='';resetChoice()
  bagOpen=!bought;renderUI();paintField()
 }
 function take(){
  if(!active()||previous!==report||modal||picking||index<0)return
  const p=plan(index)
  if(offers[index]!==plans[index]?.i.id)return
  if(!p.q&&!p.host&&!p.quick&&p.slot<0)return pack(index)
  const b=row.children[index],where=b.getBoundingClientRect()
  picking=true
  try{
   chooseShop(index)
   const ok=p.quick?Finds.takeQuick(storeItem):p.host?socketGem(storeItem,p.host):commitPlacement(storeItem,p.q,p.slot)
   if(!ok){packing=true;renderUI();return}
   if(prefs.motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    const fly=ItemStage.copy(b,p.i.id)
    const end=position(.82)
    Object.assign(fly.style,{left:where.x+'px',top:where.y+'px',width:where.width+'px',height:where.height+'px'})
    const jump=fly.animate([{transform:'scale(.83)'},{transform:'translateY(-21px) scale(1.09)',offset:.31},
     {transform:'translate('+(end.x-where.left-where.width/2)+'px,'+(end.y-where.top-where.height/2)+'px) scale(.11)',opacity:0}],
     {duration:390,easing:'ease-in-out'})
    jump.onfinish=jump.oncancel=()=>fly.remove()
   }
   sound('gateLift')
   bagOpen=false;resetChoice();clearActions()
   $('toast').hidden=true
   if(p.quick)say(p.quick)
   else if(p.slot>=0)say('暫存 · '+nameOf(p.i))
   else if(p.arm)say(p.arm.tip)
  }finally{picking=false;renderUI()}
 }
 function position(height=0){
  const p=Wander.avatar(height),w=$('field').getBoundingClientRect()
  return {x:w.left+p.x*w.width/1200,y:w.top+p.y*w.height/676}
 }
 function frame(){
  if(field.hidden)return
  const now=performance.now()
  if(bought){
   if(!pathNote.hidden&&(now>pathEnd||Practice.playing))pathNote.hidden=true
   actions.hidden=now-picked>3700||!historyStack.length
   gearBag.hidden=now-picked>3700
   return
  }
  if(!world3D?.units)return
  for(const b of row.children)b.querySelector("canvas")?.pose(now,b.getAttribute("aria-pressed")==="true")
  const w=innerWidth,h=innerHeight
  const step=Math.min(w*.226,h*(h<510?.174:.198),128)
  const center=position()
  const x=bound(Math.round(center.x),step*2+3,w-step*2-3)
  // Keep the flight and the floor label clear of the avatar and safe edge.
  // A hover must not move the item out from under the pointer.
  const gap=h<510?Math.max(145,read.offsetHeight+10):w<630?Math.max(157,read.offsetHeight+41):h<680?166:195
  const y=bound(Math.round(center.y+Math.min(step*.92,h*.152)),h*.34,h-gap-step*.56)
  const k=[x,y,step].join()
  if(cache!==k){
   cache=k;field.style.setProperty('--foot-x',x+'px');field.style.setProperty('--foot-y',y+'px')
   field.style.setProperty('--span',step+'px')
  }
  if(index===-1&&!read.hasChildNodes()&&now-landed>420){
   const first=prefs.tips&&wave===2&&!profile.completed
   textLine(read,first?
    usingPad?'方向鍵選擇 · A 拾取':touchMode()?'點選預覽 · 再點拾取':'1–4 預覽 · Enter 拾取':'選一件','takeOne')
   if(first)textLine(read,'戰利品限本趟 · 最終首領可掉落永久收藏','lifetime')
   else if(Chronicle.note(report,true))textLine(read,Chronicle.note(report,true),'lifetime')
   else if(nextFlourish())textLine(read,'任選皆得 · '+nextFlourish(),'lifetime')
  }
 }
 function onward(){
  if(!inField()||!bought)return null
  const p=toMetres(hero),dest=destination()
  walkmap.way.find(dest.x,dest.z)
  const q=walkmap.way.steer(p.x,p.z,4)
  const mag=Math.max(.001,Math.hypot(q.x-p.x,q.z-p.z))
  const dz=(q.z-p.z)/mag,dx=(q.x-p.x)/mag
  const r=Math.min(mag*.68,2.65)
  return {x:p.x+dx*r,z:p.z+dz*r,h:.25,mode:'road',origin:p,point:q,waiting:true}
 }
 // Resume only a safe, uninterrupted stretch. Never steal an attack or a
 // manual detour. Pressing any direction ends auto-walk in moveHero.
 function safeRoad(){
  return phase==='fight'&&!lab&&!trial&&!clearing&&!modal&&!drag&&!leg.active&&!leg.danger&&
   !currentDetour()&&!mobs.some(m=>m.hp>0&&!m.crystal)&&!landings.length&&!hazards.length&&!droplets.length
 }
 function resume(p){
  if(!safeRoad()||p&&!Waywind.hit(p))return false
  leg.follow=true
  return true
 }
 function depart(){
  start()
  if(phase==='fight'&&!currentDetour())leg.follow=true
 }
 function walkTap(p){
  if(!atCamp()||atHome()||modal||lab||trial)return false
  if(Wander.onHero(p)){showBag(true);return true}
  if(Practice.tap(p))return true
  if(bought&&Waywind.hit(p)){depart();return true}
  return false
 }
 function sync(){
  if(picking)return
  if(previous!==report||!inField()){
   previous=report;packing=false;signature='';picked=0;oldHeading=null;lastEdit=undefined
  }
  field.hidden=!inField()||!!modal||packing||!!bought&&bagOpen||!bought&&!choosing()
  if(field.hidden)return
  field.classList.toggle('taken',!!bought)
  row.hidden=read.hidden=!!bought;actions.hidden=!bought;gearBag.hidden=false
  branches.hidden=!bought
  const meeting=bought?-1:Road.event()
  trace.hidden=meeting<0
  if(meeting>=0){
   const [label,,img]=Road.events[meeting]
   trace.replaceChildren();icon(trace,img).alt='';node('span',trace,label)
  }
  if(!bought){
   pathNote.hidden=true
   const k=offers.join()+marketRoll+JSON.stringify(owned())
   if(signature!==k){signature=k;spawn()}
   else if(index>=0)show(index,index!==pinned)
   for(const [j,b] of Array.from(row.children).entries())b.classList.toggle('pinned',run.lock===j)
  }else{
   signature=''
   // Give touch players a full undo window on handoff, reload or a new
   // edit. Repainting the same state must still let the controls fade.
   const edit=historyStack.at(-1)
   if(oldHeading!==report||lastEdit!==edit){picked=performance.now();lastEdit=edit}
   // A hidden, still-focused accept button consumes the very next Enter
   // in Chromium. Return control to the world as soon as the item lands.
   if(row.childElementCount){row.replaceChildren();reset();plans=[]}
   if(oldHeading!==report){
    oldHeading=report;branches.replaceChildren();pathNote.hidden=true
    if(prefs.tips&&wave<=3&&!profile.completed){
     const paired=inventory.some(s=>support(s)&&inventory.some(g=>supports(s,g)))
     const walking=usingPad?'按 RB 出發':touchMode()?'輕觸金葉前進':'WASD 移動 · Enter 沿路走'
     pathNote.textContent=wave===3&&profile.clears===2?
      (usingPad?'Y 背包':touchMode()?'點自己':'B 背包')+' · 相鄰物品可試合成':
      paired&&profile.clears===1?'寶石相鄰生效 · '+(usingPad?'RB 出發':touchMode()?'輕觸金葉前進':'Enter 沿路走'):walking
     pathNote.hidden=false;pathEnd=performance.now()+4200
    }
    if(Adventure8.routes()){
     for(const [j,name] of Adventure8.names[journey.chapter].entries()){
      const b=button(branches,name,()=>{Adventure8.select(j);noteRoute(j)})
      const route=j?'險路，精英出沒，偏向武器':'平穩路線，偏向寶石'
      b.ariaLabel=name+'，'+route
      b.setAttribute('aria-keyshortcuts',String(j+1))
      b.onpointerenter=e=>{if(e.pointerType==='mouse')noteRoute(j)}
      b.onfocus=()=>{if(Pouch.inspecting(b))noteRoute(j)}
      const shape=j?'M4 20l5-5m-3-4 7 7M9 12l8-9h4v4l-9 8M3 18l3 3':'M6 5h12l4 6-10 10L2 11zM2 11h20M10 5l-2 6 4 10 4-10-2-6'
      b.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+shape+'"/></svg>')
     }
    }
   }
   Array.from(branches.children).forEach((b,k)=>b.setAttribute('aria-pressed',String(k===Number(run.fork===1))))
  }
  frame()
 }
 function focusDrop(j){
  const b=row.children[j],p=plans[j]
  if(!b||!p)return
  // Escape closes the preview without moving focus. The same digit
  // should open it again even when the browser fires no new focus event.
  if(document.activeElement===b&&compareAt<0)Pouch.inspect(b,p.i,'本趟有效',p)
  else b.focus({preventScroll:true})
  show(j)
 }
 function shift(step){
  focusDrop(index<0?(step>0?0:3):(index+step+4)%4)
 }
 function key(e){
  if(modal||!inField())return false
  const k=e.code
  if(bought&&!bagOpen&&k==='Enter'){
   e.preventDefault()
   if(!e.repeat)depart()
   return true
  }
  // Give movement keys back to the player immediately. Left/right only
  // select a fork if its controls have keyboard focus.
  const forkKey=['Digit1','Digit2'].includes(k)||branches.contains(document.activeElement)&&['ArrowLeft','ArrowRight'].includes(k)
  if(bought&&!bagOpen&&Adventure8.routes()&&forkKey){
   e.preventDefault()
   if(!e.repeat){
    const b=branches.children[Number(k==='Digit2'||k==='ArrowRight')]
    if(k.startsWith('Arrow'))b?.focus({preventScroll:true})
    b?.click()
   }
   return true
  }
  if(bought&&!bagOpen&&k==='KeyZ'&&!e.repeat){e.preventDefault();undo();return true}
  if(!active())return false
  if(['Tab','KeyC','KeyN','KeyI','KeyV'].includes(k))return false
  if((k==='Enter'||k==='Space')&&[gearBag,trace].includes(document.activeElement)){
   e.preventDefault();if(!e.repeat)document.activeElement.click();return true
  }
  e.preventDefault()
  if(e.repeat)return true
  if(/^Digit[1-4]$/.test(k)){
   focusDrop(+k.at(-1)-1)
  }
  else if(k==='ArrowLeft'||k==='KeyA')shift(-1)
  else if(k==='ArrowRight'||k==='KeyD')shift(1)
  else if(k==='Enter'||k==='Space')index>=0?take():shift(1)
  else if(k==='KeyR')swapMode()
  else if(k==='KeyX')compare(compareAt>=0?compareAt:index)
  else if(k==='KeyB')pack(index)
  else if(k==='KeyM')openModal('atlas')
  else if(k==='KeyF'&&Road.event()>=0)Road.discover()
  else if(k==='KeyH')e.shiftKey?Road.menu():openModal('guide')
  else if(k==='KeyT')openModal('stats')
  else if(k==='KeyZ')undo()
  else if(k==='KeyP')openModal('returnTrip')
  else if(k==='Escape'){
   Pouch.hideHint()
   if(compareAt>=0){compareAt=-1;show(index)}
   else index>=0?reset():TravelMenu.open()
  }
  return true
 }
 function pad(first){
  if(atCamp()&&!modal&&Techniques.enabled()&&(atHome()||bought)){
   if(first(12)&&Practice.demo())return true
   if(first(6)&&Practice.playing){Practice.swap();return true}
  }
  if(inField()&&bought&&!bagOpen&&!modal){
   if(first(1)&&historyStack.length){undo();return true}
   if(Adventure8.routes()&&(first(14)||first(15))){
    branches.children[Number(first(15))]?.click();return true
   }
  }
  if(!active()||modal)return false
  if(first(1)){
   if(compareAt>=0){compareAt=-1;show(index)}
   else index>=0?reset():TravelMenu.open()
  }
  else if(first(0))index>=0?take():shift(1)
  else if(first(6))compare(compareAt>=0?compareAt:index)
  else if(first(3)&&plans[index]?.dual)swapMode()
  else if(first(2)||first(3))pack(index)
  else if(first(5)&&Road.event()>=0)Road.discover()
  else if(first(14)||first(15))shift(first(14)?-1:1)
  else if(first(9))TravelMenu.open()
  return true
 }
 return {active,frame,sync,walkTap,safeRoad,resume,depart,reopen,onward,pack,key,pad,plan,get packing(){return packing}}
})()
