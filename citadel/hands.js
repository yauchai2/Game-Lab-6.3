'use strict'
let touchMode=()=>narrow||matchMedia('(pointer:coarse)').matches
let aimingTouch=null,stickId=null,stickCenter=null,gamepadSeen=false,heldPad=[]
const manoeuvres=[
 ['KeyJ','主攻','J','','W03'],['KeyK','蓄力','K','','W18'],['KeyL','格擋','L','','W09'],
 ['KeyQ','躍擊','Q','leap','W05'],['KeyE','迴旋','E','spin','W13'],['KeyF','突進','F','lunge','W04'],['Space','翻滾','␣','dash','A05']
]
const maxCooldown={lunge:1.45,spin:2.6,leap:4.5,dash:1.8}
function cycleSkill(n){
 if(!skills.length)return
 skillSlot=(skillSlot+n+skills.length)%skills.length
 hero.aimHint=elapsedFight+1.1
 sound('pick');updateCombatButtons()
}
function syncLesson(){FirstSteps.sync()}
function addTouch(b,code){
 b.onpointerdown=e=>{
  if(modal||phase!=='fight'||e.button!==0)return
  if((code==='KeyJ'&&thumbStrike)||(typeof code==='number'&&aimingTouch))return
  e.preventDefault();b.setPointerCapture(e.pointerId)
  b.classList.add('held')
  if(typeof code==='number'){
   skillSlot=code
   aimingTouch={id:e.pointerId,x:e.clientX,y:e.clientY,code,dragged:false,b}
   if(skills[code]?.form==='T09'){
    touchKeys['cast'+code]=true
    aimingTouch.channel=true
    action(code,touchAim())
   }
  }else{
   if(code==='KeyJ')thumbStrike={id:e.pointerId,x:e.clientX,y:e.clientY,aim:null}
   touchKeys[code]=true
   if(code==='Space')Stride.begin('touch',manualAim(true))
   else action(code,touchAim())
  }
 }
 b.onpointermove=e=>{
  if(code==='KeyJ'&&thumbStrike?.id===e.pointerId){
   const x=e.clientX-thumbStrike.x,y=e.clientY-thumbStrike.y,r=Math.hypot(x,y)
   // Turning the attacking thumb never redirects the movement stick.
   thumbStrike.aim=r>7?direction(x,y,bound((r-5)*5.2,50,580)):null
   if(thumbStrike.aim){
    steerAttack(thumbStrike.aim)
    b.style.setProperty('--heading',Math.atan2(y,x)+'rad')
   }
   b.classList.toggle('steering',!!thumbStrike.aim)
   return
  }
  const start=aimingTouch
  if(!start||start.id!==e.pointerId)return
  const x=e.clientX-start.x,y=e.clientY-start.y,r=Math.hypot(x,y)
  if(r<7){virtualAim=null;start.b.classList.toggle('withdrawing',start.dragged&&!start.channel);return}
  start.b.classList.remove('withdrawing');start.dragged=true
  virtualAim=direction(x,y,bound((r-6)*4.8,24,564))
 }
 b.onlostpointercapture=b.onpointercancel=b.onpointerup=e=>{
  if(code==='KeyJ'){
   if(thumbStrike&&thumbStrike.id!==e.pointerId)return
   thumbStrike=null
  }
  b.classList.remove('held','withdrawing','steering')
  if(aimingTouch?.id===e.pointerId){
   delete touchKeys['cast'+code]
   if(!aimingTouch.channel&&e.type==='pointerup'&&(!aimingTouch.dragged||virtualAim))action(code,touchAim())
   virtualAim=aimingTouch=null
  }else if(typeof code!=='number'){
   if(code==='Space')Stride.end('touch')
   delete touchKeys[code]
  }
 }
 b.onclick=e=>{if(!e.detail)action(code)}
}
function makeAction(parent,code,title,caption,id){
 const b=button(parent,null,()=>{});b.ariaLabel=b.title=title+' '+caption
 icon(b,id);node('small',b,caption);node('strong',b,'')
 addTouch(b,code)
 return b
}
function showCooldown(b,cd,total){
 const f=cd>0?Math.ceil(cd*100/total):0
 const v=cd>0?(cd<1?cd.toFixed(1):Math.ceil(cd).toString()):''
 if(b.lastChild.textContent!==v)b.lastChild.textContent=v
 if(b.dataset.frac!==String(f)){
  b.dataset.frac=f;b.style.setProperty('--cool',f+'%')
  b.classList.toggle('cool',f>0)
 }
}
// Keep large touch targets. Wheel, number keys or bumpers follow the selected
// spell across pages. Page changes never cast a spell.
let spellPageSize=10,turnPage=null
function spellPager(tray){
 const touch=touchMode()
 spellPageSize=touch&&skills.length>6?5:touch?6:10
 turnPage=null
 if(skills.length<=spellPageSize)return
 turnPage=button(tray,null,()=>{
  if(aimingTouch||modal)return
  skillSlot=spellPageSize*(Math.floor(skillSlot/spellPageSize)+1)
  if(skillSlot>=skills.length)skillSlot=0
  hero.aimHint=elapsedFight+1.1
  sound('pick');updateCombatButtons()
 },'turnPage')
 turnPage.ariaLabel=turnPage.title='切換技能頁'
 node('b',turnPage,'›')
 node('small',turnPage,'')
}
// Keep advanced commands reachable from the first encounter. The extra
// row remembers an explicit choice. Keep the roll and primary strike in the
// same places through the first boss. Never move a button mid-gesture.
function arrangeTechniques(bar){
 bar.classList.remove('learning','parrying')
 if(!touchMode()||usingPad||trial||lab||!prefs.minimal)return
 let techniquesOpen=prefs.touchBar==='full'||prefs.touchBar!=='compact'&&(!FirstSteps.enabled()||profile.clears>=4)
 const toggle=button(bar,null,()=>{
  if(Object.keys(touchKeys).length||aimingTouch||modal||phase!=='fight')return
  techniquesOpen=!techniquesOpen
  prefs.touchBar=techniquesOpen?'full':'compact'
  saveSettings();arrange()
  sound('pick')
 },'techniques')
 toggle.id='techniques'
 const glyph=node('b',toggle),caption=node('small',toggle)
 function arrange(){
  const guard=profile.clears>=2||!FirstSteps.enabled()
  for(const item of bar.querySelectorAll('[data-key]')){
   const k=item.dataset.key
   item.hidden=!techniquesOpen&&k!=='KeyJ'&&k!=='Space'&&!(guard&&k==='KeyL')
  }
  bar.classList.toggle('learning',!techniquesOpen)
  bar.classList.toggle('parrying',!techniquesOpen&&guard)
  toggle.setAttribute('aria-expanded',String(techniquesOpen))
  toggle.ariaLabel=toggle.title=techniquesOpen?'收起其他招式':'展開全部招式'
  glyph.textContent=techniquesOpen?'−':'⋯'
  caption.textContent=techniquesOpen?'收起':'招式'
 }
 arrange()
}
function updateCombatButtons(create=false){
 const bar=$('fightButtons'),tray=$('spells')
 if(create){
  bar.replaceChildren();tray.replaceChildren()
  for(const [code,t,key,cool,item] of manoeuvres){
   const k=profession(),n=['KeyQ','KeyE','KeyF'].indexOf(code),title=n>=0?k.utility[n]:code==='KeyJ'?discipline().name:t
   const id=n>=0&&job!=='knight'?k.signature[n]:code==='KeyJ'?handPiece()?.id||discipline().items[0]:code==='KeyK'?discipline().items.at(-1):code==='KeyL'&&job!=='knight'?'S09':item
   const hint=usingPad?({KeyJ:'X',KeyL:'LT',KeyK:'↓',KeyE:'Y',KeyF:'B',KeyQ:'↑',Space:'A'})[code]:touchMode()?title:key
   const b=makeAction(bar,code,title,hint,id)
   b.dataset.key=code;b.dataset.cool=cool
  }
  for(const [id,key] of [['C02','Z'],['C04','X']]){
   if(!active(id))continue
   const b=button(bar,null,()=>activate(id),'supply '+id);icon(b,id)
   node('small',b,usingPad?id==='C02'?'←':'→':touchMode()?id==='C02'?'魔力':'薄荷':key);b.ariaLabel=db[id].name
  }
  for(const [j,s] of skills.entries()){
   const name=db[s.i.id].name+(s.form?' · '+db[s.form].name:'')
   const b=makeAction(tray,j,name,touchMode()?db[s.i.id].name:j<9?String(j+1):j===9?'0':'·',s.i.id)
   b.dataset.number=j
   b.style.setProperty('--tint',magicColors[s.i.id])
   if(s.form){const im=icon(null,s.form,'form');b.insertBefore(im,b.lastChild)}
  }
  spellPager(tray)
  arrangeTechniques(bar)
 }
 for(const b of bar.children){
  const key=b.dataset.cool
  if(key==='dash'){
   const returning=!!hero.trace
   b.classList.toggle('returning',returning)
   if(returning!==!!b.returning){
    b.returning=returning
    b.querySelector('img').src=images[returning?'T12':'A05'].src
    b.querySelector('small').textContent=usingPad?'A':returning?(touchMode()?'折返':'␣'):touchMode()?'翻滾':'␣'
    b.ariaLabel=b.title=returning?'返回起點':'翻滾'
   }
   showCooldown(b,returning?0:hero.dash,hero.dashTime)
  }else if(key)showCooldown(b,hero[key],maxCooldown[key])
 }
 const page=Math.floor(skillSlot/spellPageSize)
 if(turnPage){
  const label=(page+1)+' / '+Math.ceil(skills.length/spellPageSize)
  if(turnPage.lastChild.textContent!==label)turnPage.lastChild.textContent=label
 }
 for(const [j,b] of Array.from(tray.children).entries()){
  const s=skills[j]
  if(!s)continue
  const hidden=Math.floor(j/spellPageSize)!==page
  if(b.hidden!==hidden)b.hidden=hidden
  if(hidden)continue
  if(usingPad){
   const caption=b.querySelector('small'),hint=skillSlot===j?'RT':String(j+1)
   if(caption.textContent!==hint)caption.textContent=hint
  }
  b.classList.toggle('chosen',skillSlot===j)
  b.classList.toggle('warning',s.warn>0)
  b.classList.toggle('fresh',s.bright>0)
  b.classList.toggle('armed',!!s.mine)
  const windowLeft=(related(s)?.weaveUntil||0)-elapsedFight
  b.classList.toggle('linkedSpell',windowLeft>0)
  if(windowLeft>0)b.style.setProperty('--arcTime',Math.min(360,windowLeft*90)+'deg')
  showCooldown(b,s.mine?0:s.cd,s.c)
 }
 if(phase==='fight'&&!trial){
  const tip=(run.radiance||0)>=maxEnergy?'發動奧義（R）':'奧義 '+(run.radiance||0)+' / 5（R）'
  if($('head').title!==tip)$('head').title=$('head').ariaLabel=tip
 }
}
function restStick(){
 const joy=$('joystick')
 joy.hidden=prefs.minimal||!narrow||phase!=='fight'||!!modal
 joy.style.left='119px';joy.style.top=active('C02')||active('C04')?'1287px':'1255px';joy.firstChild.style.transform='none'
}
function releaseThumb(e){
 if(e.pointerId===stickId){stickId=stickCenter=stick=null;Stride.touch(0);restStick()}
}
$('thumbZone').onpointerdown=e=>{
 if(stickId!==null||phase!=='fight'||modal)return
 e.preventDefault();$('thumbZone').setPointerCapture(e.pointerId);touchStart(e)
}
$('thumbZone').onpointermove=e=>{if(e.pointerId===stickId)touchMove(e)}
$('thumbZone').onpointerup=$('thumbZone').onpointercancel=$('thumbZone').onlostpointercapture=releaseThumb
function touchStart(e){
 stickId=e.pointerId;stickCenter={x:e.clientX,y:e.clientY,zoom:scale}
 const origin=main.getBoundingClientRect()
 const joy=$('joystick')
 joy.style.left=(e.clientX-origin.left)/scale+'px';joy.style.top=(e.clientY-origin.top)/scale+'px'
 joy.firstChild.style.transform='none';joy.hidden=false
}
function touchMove(e){
 const zoom=stickCenter.zoom||scale
 const dx=(e.clientX-stickCenter.x)/zoom,dy=(e.clientY-stickCenter.y)/zoom
 const r=Math.max(46,Math.hypot(dx,dy))
 Stride.touch(r)
 stick={x:dx/r,y:dy/r}
 $('joystick').firstChild.style.transform='translate('+(stick.x*43)+'px,'+(stick.y*43)+'px)'
}
// A rotated layout may lose the old pointer without a cancel event.
function cancelTouchLayout(){
 fieldFingers.clear();pinch=null
 stickId=stickCenter=stick=aimingTouch=virtualAim=thumbStrike=null
 touchKeys={}
 Stride.touch(0);Stride.end('touch')
 restStick()
}
function freeHand(){
 fieldFingers.clear();pinch=null
 stickId=stickCenter=stick=aimingTouch=virtualAim=null
 $('joystick').hidden=true;clearActions()
}
let padApiBlocked=false
// The browser leaves a hole in getGamepads() when a pad goes away.
// Lock both seats once two pads have been used. A replacement can have
// any index. A fresh keyboard + single pad party always uses pad 2P.
const CouchPads=(()=>{
 let lead=null,second=null,paired=false,leadPad=null
 function clear(){lead=second=leadPad=null;paired=false}
 function sample(list){
  const controller=id=>id===null?null:list.find((p,i)=>(p.index??i)===id)
  const lost=lead!==null&&!controller(lead)||second!==null&&!controller(second)
  const prev=lead
  if(!list.length)clear()
  else if(!paired){
   if(list.length===1)second=list[0].index??0
   else{lead=list[0].index??0;second=list[1].index??1;paired=true}
  }else{
   if(!controller(lead))lead=null
   if(!controller(second))second=null
   for(let i=0;i<list.length;i++){
    const id=list[i].index??i
    if(id===lead||id===second)continue
    if(lead===null)lead=id
    else if(second===null)second=id
    else break
   }
  }
  leadPad=controller(lead)
  if(lost||prev!==lead||!leadPad&&gamepadSeen){
   gamepadSeen=false;heldPad=[];padMove=padAim=null;padKeys={}
   if(!leadPad)dropPadPointer()
   if(lost){
    freeHand();Pairing.release()
    if(phase==='fight'&&!modal)openModal('guide')
   }
  }
  return controller(second)
 }
 return {sample,clear,get primary(){return leadPad}}
})()
function pollGamepad(dt){
 if(padApiBlocked||!navigator.getGamepads)return
 let p
 try{p=Duet.mode==='couch'&&Duet.active()?CouchPads.primary:
  Array.from(navigator.getGamepads()).find(g=>g?.connected&&g.mapping==='standard')}
 catch{padApiBlocked=true}
 if(!p){
  if(gamepadSeen){dropPadPointer();Stride.clear();heldPad=[];gamepadSeen=false;padMove=padAim=null;padKeys={};if(phase==='fight'&&!modal)openModal('guide')}
  return
 }
 const pressed=p.buttons.map(b=>b.pressed),first=n=>pressed[n]&&!heldPad[n]
 if(!gamepadSeen){gamepadSeen=true;heldPad=pressed;syncLesson();return}
 const axes=n=>{
  const x=p.axes[n]||0,y=p.axes[n+1]||0
  return Math.hypot(x,y)>.22?{x,y}:null
 }
 if(pressed.some(Boolean)||p.axes.some(a=>Math.abs(a)>.25))setPadMode()
 if(window.Paper?.dialogPad(first)||window.Pouch?.pad(first,pressed,axes)||window.TrailUI?.pad(first)){heldPad=pressed;return}
 if(window.TownGuide?.pad(first,axes)){heldPad=pressed;return}
 if(first(10)&&!modal&&!lab&&!trial){TownGuide.open();heldPad=pressed;return}
 if(first(9)){
  if(drag)cancelDrag()
  else if(modal)leave()
  else if(!$('travelButton').hidden)TravelMenu.open()
  else openModal('guide')
 }else if(modal||!atCamp()&&phase!=='fight'){
  menuPad(dt,pressed,first,axes)
 }else if(atCamp()){
  hidePadPointer()
  padMove=axes(0)
  if(first(7))Stride.begin('campPad')
  if(!pressed[7])Stride.end('campPad')
  if(first(0))visitSite(closestSite())
  else if(first(3)||first(8))showBag(true)
  else if(first(2))visitSky()
  else if(first(5))start()
 }else if(phase==='fight'){
  if(!pressed[7])Stride.end('campPad')
  hidePadPointer();padMove=axes(0)
  const a=axes(2)
  padAim=a?direction(a.x,a.y,Math.min(438,Math.hypot(a.x,a.y)*347)):null
  if(first(8)){openModal('backpack');heldPad=pressed;return}
  if(first(14))activate('C02')
  if(first(15))activate('C04')
  if(first(4))cycleSkill(-1)
  if(first(5))cycleSkill(1)
  if(!pressed[7])for(const k of Object.keys(padKeys))if(k.startsWith('cast'))delete padKeys[k]
  if(first(7)){padKeys['cast'+skillSlot]=true;action(skillSlot)}
  if(first(11))action('KeyR')
  for(const [k,code] of [[0,'Space'],[1,'KeyF'],[2,'KeyJ'],[3,'KeyE'],[6,'KeyL'],[12,'KeyQ'],[13,'KeyK']]){
   padKeys[code]=pressed[k]
   if(code==='Space'){
    if(first(k))Stride.begin('pad')
    if(!pressed[k])Stride.end('pad')
   }else if(first(k))action(code)
  }
 }
 heldPad=pressed
}
