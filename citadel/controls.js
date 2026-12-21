'use strict'
const list=Object.keys(model.moves).sort()
const view={id:'A02',dir:'SE',t:0,play:true,slow:false,anchors:false}
const groups=actionGroupNames
groups.forEach((name,k)=>$('group').add(new Option(name,String.fromCharCode(65+k))))
const arrows=['→','↘','↓','↙','←','↖','↑','↗']
for(let d of ['NW','N','NE','W','','E','SW','S','SE']){
 const b=document.createElement(d?'button':'span')
 if(d){
  b.dataset.dir=d;b.textContent=arrows[compass.indexOf(d)];b.title=b.ariaLabel='朝'+['右','右下','下','左下','左','左上','上','右上'][compass.indexOf(d)];b.onclick=()=>choose(view.id,d)
 }else b.textContent='朝向'
 $('directions').append(b)
}
function choose(id,dir=view.dir){
 view.dir=resolveDir(id,dir);view.id=id;view.t=0
 $('group').value=id[0];$('action').replaceChildren()
 for(let k of list)if(k[0]===id[0])$('action').add(new Option(actionName(k,job,discipline().id),k))
 $('action').value=id
 const m=model.moves[id]
 for(let btn of $('directions').querySelectorAll('button')){
  btn.classList.toggle('active',btn.dataset.dir===view.dir)
  btn.setAttribute('aria-pressed',btn.dataset.dir===view.dir)
  btn.disabled=!(btn.dataset.dir in m.dirs)
 }
 $('frame').max=m.n
}
$('group').onchange=e=>choose(e.target.value+'01')
$('action').onchange=e=>choose(e.target.value)
$('next').onclick=()=>choose(list[(list.indexOf(view.id)+1)%list.length])
$('prev').onclick=()=>choose(list[(list.indexOf(view.id)+list.length-1)%list.length])
function stopPlay(play){view.play=play;$('play').textContent=play?'暫停':'播放'}
$('play').onclick=()=>stopPlay(!view.play)
$('slow').onclick=()=>{$('slow').classList.toggle('active',view.slow=!view.slow);$('slow').setAttribute('aria-pressed',view.slow)}
$('anchors').onclick=()=>{$('anchors').classList.toggle('active',view.anchors=!view.anchors);$('anchors').setAttribute('aria-pressed',view.anchors);$('motionDetails').hidden=!view.anchors}
$('frame').oninput=()=>{stopPlay(false);view.t=(Number($('frame').value)-1)/20}
function paintViewer(){
 const m=model.moves[view.id],index=bound(Math.floor(view.t*20+.0001),0,m.n-1)
 const width=['E07','H01','H06','H08','F02'].includes(view.id)?514:586
 dot(ctx,333,486,210,79,'#21160340')
 dot(ctx,333,486,213,80,'#ffecafab',2)
 const points=knightAt(333,486,view.id,view.dir,index,width,view.anchors,view.play?view.t*20-index:0)
 if(!view.anchors){
  poseGlints(view.id,index,points,1.8)
  const [tip,base,shield,chest]=points
  if(['B02','B03','E03'].includes(view.id)){
   dot(ctx,shield.x,shield.y,85,85,'#64f1ff22')
   dot(ctx,shield.x,shield.y,85,85,'#ceffffaa',3)
  }
  if(['D02','D03','E01','E04','E05','E06'].includes(view.id))shine(ctx,tip.x,tip.y,19+7*Math.sin(view.t*16),'#ffc837')
  if(['D08','A04','A05','D01','D04','D07'].includes(view.id)){
   const strike=Object.keys(m.events).map(Number).find(k=>index>=k&&index<k+4&&m.events[k].includes('hit'))
   if(strike!=null){
    const x=333,y=394,angle=Math.atan2((tip.y-y)/.8,tip.x-x)
    ctx.save();ctx.globalAlpha=.7
    arc({x,y,angle,reach:Math.hypot((tip.y-y)/.8,tip.x-x)/.62,type:view.id==='D08'?'spin':view.id==='A05'?'reverse':'slash',color:'#ff9e13'},(index-strike)/4)
    ctx.restore()
   }
  }
  if(view.id[0]==='G'||view.id==='A08'||view.id==='E08'){
   const event=Number(Object.keys(m.events)[0]),pulse=1-Math.abs(index-event)/5
   if(pulse>0)shine(ctx,chest.x,chest.y,pulse*52,'#ffb314')
  }
 }
 if(view.anchors)label(ctx,view.id+'  '+actionName(view.id,job,discipline().id)+'  ·  '+view.dir,333,66,29,'#fffbdf','#4d2b15',5)
 const msg=view.anchors?'綠色 · 雙足　藍色 · 副手　粉色 · 徽飾　黃色 · 主手':''
 if(msg)label(ctx,msg,333,618,16,'#fff7df','#41290d',4)
 $('frame').value=index+1;$('counter').textContent=(index+1)+' / '+m.n
 const cue=Object.keys(m.events).map(Number).filter(n=>n<=index).pop()
 $('event').textContent=cue==null?'':(view.anchors?'第 '+(cue+1)+' 幀　':'')+m.labels[cue]
}
let backTo='',touchId=null
function openModal(which){
 if(modal==='recover')return
 if(!prep()&&phase!=='fight'&&!(ended()&&(!which||which==='stats')))return
 if(demo)dropDemo()
 dismissArchive()
 Pouch.cancel()
 if(which&&!modal)backTo=''
 if(which==='guide'&&modal!=='viewer')Settings.reset()
 if(modal==='guide'&&which==='viewer')backTo='guide'
 modal=which;freeHand();touchId=null;resetChoice();restarting=false;plannerGhost=null
 if(which==='atlas')chartStart()
 if(which==='stats'){detailTab=ended()?2:0;historyIndex=-1}
 if(which==='viewer'){choose(view.id);stopPlay(true)}
 $('toast').hidden=true
 document.activeElement?.blur()
 renderUI();paintField()
}
function leave(){openModal(modal==='viewer'?backTo:'')}
$('head').onclick=()=>phase==='fight'&&!trial?action('KeyR',touchMode()&&!usingPad?touchAim():undefined):atHome()?GuildHall.open():openModal('viewer')
$('inspect').onclick=()=>openModal('viewer')
$('resume').onclick=$('exit').onclick=$('closeBook').onclick=$('closeGuide').onclick=leave
$('wave').onclick=$('pause').onclick=$('help').onclick=()=>openModal('guide')
$('toggle').onclick=()=>openModal('backpack')
$('boardStats').onclick=()=>openModal('stats')
$('tryLab').onclick=enterLab
$('labButton').onclick=()=>lab?exitLab():enterLab()
$('restart').onclick=()=>{
 if(trial){returnTrail(false,true);return}
 if(lab){if(phase==='fight')labResult(false,true);else{leave();labLoadout(-1)};return}
 if(restarting){pausedJourney=null;reset()}
 else{restarting=true;renderGuide()}
}
function syncScreen(){
 const el=$('fullscreen')
 el.hidden=!document.fullscreenEnabled||!document.documentElement.requestFullscreen
 el.textContent=document.fullscreenElement?'離開全螢幕':'全螢幕'
}
document.addEventListener('fullscreenchange',syncScreen)
$('fullscreen').onclick=async()=>{
 try{
  if(document.fullscreenElement)await document.exitFullscreen()
  else await document.documentElement.requestFullscreen()
 }catch{say('此視窗未能切換全螢幕')}
 syncScreen()
}
syncScreen()
function syncLens(){
 const ratio=Math.round(100/prefs.zoom)
 $('framing').value=ratio;Settings.meter('framing')
}
$('framing').oninput=e=>{
 prefs.zoom=bound(100/Number(e.target.value),.7,1.59);syncLens()
}
$('framing').onchange=saveSettings
$('restoreZoom').onclick=()=>{adjustZoom(0);syncLens()}
$('detail').onchange=e=>{
 prefs.detail=e.target.value;saveSettings()
 if(world3D)world3D.resize(renderDensity())
}
$('audio').onclick=()=>{prefs.audio=!prefs.audio;initSound();saveSettings();mixSound();sound('coin');renderGuide()}
for(const k of ['music','effects','ambience']){
 $(k).oninput=()=>{prefs[k]=Number($(k).value)/100;prefs.audio=true;initSound();mixSound();saveSettings();Settings.meter(k);Settings.switchValue('audio',true)}
 $(k).onchange=()=>sound('drop')
}
for(const k of ['minimal','numbers'])$(k).onclick=()=>{prefs[k]=!prefs[k];saveSettings();renderUI()}
$('tips').onclick=()=>{prefs.tips=!prefs.tips;saveSettings();renderUI()}
$('motion').onclick=()=>{prefs.motion=!prefs.motion;saveSettings();renderUI()}
$('go').onclick=()=>{
 if(modal==='backpack')leave()
 else if(!modal&&prep())start()
 $('go').blur()
}
const field=$('field')
const fieldFingers=new Map()
let pinch=null
function fingerSpan(){
 const [a,b]=fieldFingers.values()
 return Math.max(12,Math.hypot(a.x-b.x,a.y-b.y))
}
// A pinch can start on a floating waypoint. Capture both touches on the
// field, and only dispatch the original button if the gesture stays a tap.
for(const bar of [$('townSigns'),$('sites')])bar.addEventListener('pointerdown',e=>{
 const button=e.target.closest('button')
 if(button&&e.pointerType==='touch'&&initialized&&!drag&&atCamp()&&!modal)landscapeDown(e,button)
})
function landscapeDown(e,sign=null){
 e.preventDefault()
 field.setPointerCapture(e.pointerId)
 const r=main.getBoundingClientRect(),left=e.clientX-r.left<r.width*.57
 fieldFingers.set(e.pointerId,{x:e.clientX,y:e.clientY,left,sign,ox:e.clientX,oy:e.clientY})
 if(fieldFingers.size===2){
  pinch={zoom:prefs.zoom,span:fingerSpan()}
  stickId=stickCenter=stick=null;Stride.touch(0);restStick()
 }else if(fieldFingers.size===1&&phase==='fight'&&left&&stickId===null)touchStart(e)
}
function landscapeDrag(e){
 const p=fieldFingers.get(e.pointerId)
 if(!p)return
 p.x=e.clientX;p.y=e.clientY
 if(pinch&&fieldFingers.size===2){
  prefs.zoom=bound(pinch.zoom*pinch.span/fingerSpan(),.7,1.59)
  journey.zoomAt=elapsed
 }else if(!pinch){
  if(atCamp()&&!p.sign&&stickId===null&&Math.hypot(p.x-p.ox,p.y-p.oy)>10){
   touchStart({pointerId:e.pointerId,clientX:p.ox,clientY:p.oy})
   p.walked=true;goal=null
  }
  if(e.pointerId===stickId)touchMove(e)
 }
}
// A tap is resolved here on pointerup so we can distinguish a sign, a pinch
// and a walk. Some browsers subsequently hit-test the compatibility click
// against the NEW scene. Consume only that click. A fresh press, keyboard
// activation, a screen reader and the explicit sign.click() still work.
let resolvedTap=null
document.addEventListener('pointerdown',()=>{resolvedTap=null},true)
document.addEventListener('click',e=>{
 const tap=resolvedTap
 if(!tap||!e.isTrusted||!e.detail)return
 resolvedTap=null
 if(performance.now()-tap.at<650&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<20){
  e.preventDefault();e.stopImmediatePropagation()
 }
},true)
function landscapeUp(e){
 // Opening a panel during a long press clears fieldFingers. The browser
 // can still deliver a click over a newly exposed menu item on release.
 if(e.type==='pointerup')resolvedTap={at:performance.now(),x:e.clientX,y:e.clientY}
 const p=fieldFingers.get(e.pointerId)
 if(!p)return
 fieldFingers.delete(e.pointerId)
 if(pinch){
  if(!fieldFingers.size){pinch=null;saveSettings()}
 }else if(e.type==='pointerup'&&!modal&&!p.walked){
  if(p.sign){
   if(Math.hypot(p.ox-e.clientX,p.oy-e.clientY)<18&&!p.sign.hidden)p.sign.click()
   return
  }
  const pos=picker(point(e,'field'))
  if(atCamp()){
   if(atHome()){Town.tap(pos);return}
   if(TrailUI.walkTap(pos.screen))return
   if(!brushScene(pos,true)){constrain(pos);goal=pos;rustle(pos.x,pos.y);sound('leaf',pos.x)}
  }else if(phase==='fight'){
   if(Wander.onHero(pos.screen)&&Math.hypot(p.ox-p.x,p.oy-p.y)<12&&!leg.danger)TravelMenu.open()
   else if(Math.hypot(p.ox-p.x,p.oy-p.y)<12&&TrailUI.resume(pos.screen))return
   else if(!p.left)action('KeyJ',nearbyAim()||viewAim(pos.screen))
  }
 }
}
$('worldMap').onclick=()=>openModal('atlas')
$('mix').onclick=()=>openModal('guide')
$('map').onclick=()=>visitSky()
$('returnCamp').onclick=()=>showBag(false)
;['visit','depart','vendor'].forEach((id,j)=>{
 const b=$(id)
 b.onpointerenter=()=>{campHover=j;sound('hover')}
 b.onpointerleave=()=>{campHover=-1}
 b.onclick=()=>{campHover=-1;b.blur();visitSite(j)}
})
main.addEventListener('pointerover',e=>{
 const b=e.target.closest('button')
 if(b&&!b.disabled&&!b.contains(e.relatedTarget)&&!drag&&phase!=='fight')sound('hover')
})
main.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(b&&!b.disabled&&phase!=='fight'&&!b.classList.contains('site'))sound('tap')
})
field.oncontextmenu=e=>e.preventDefault()
const secondary=e=>e.button===2||e.button===0&&e.ctrlKey
field.onpointerdown=e=>{
 if(secondary(e)&&(modal||phase!=='fight'))return
 if(drag||!initialized)return
 if(modal==='backpack'){leave();return}
 if(modal)return
 if(e.pointerType==='touch'&&(atCamp()||phase==='fight')){landscapeDown(e);return}
 const pos=picker(point(e,'field'))
 if(prep()){
  if(atCamp()){
   if(atHome()){if(e.button===0)Town.tap(pos);return}
   if(e.button===0&&!TrailUI.walkTap(pos.screen)&&!brushScene(pos,true)){constrain(pos);goal=pos;rustle(pos.x,pos.y);sound('leaf',pos.x)}
  }else clearSelection()
  return
 }
 if(phase!=='fight')return
 e.preventDefault()
 if(e.button===0&&!e.ctrlKey&&TrailUI.resume(pos.screen))return
 field.setPointerCapture(e.pointerId)
 cursor=pos.screen
 combatMouse(secondary(e)?2:e.buttons||[1,4,2][e.button]||0,true)
}
// Pointer Events deliver additional mouse buttons as pointermove while a button
// is held. Only accept a new chord on this field's own captured pointer.
function combatMouse(buttons,accept){
 const cast=Object.keys(mouseKeys).find(k=>k.startsWith('cast'))
 if(!(buttons&1))delete mouseKeys.KeyJ
 if(!(buttons&2)&&cast)delete mouseKeys[cast]
 if(!(buttons&4))delete mouseKeys.KeyL
 if(!accept)return
 if((buttons&4)&&!mouseKeys.KeyL){mouseKeys.KeyL=true;action('KeyL',manualAim())}
 if((buttons&1)&&!mouseKeys.KeyJ){mouseKeys.KeyJ=true;action('KeyJ',manualAim())}
 if((buttons&2)&&!cast){mouseKeys['cast'+skillSlot]=true;action(skillSlot,manualAim())}
}
const townHover=new WeakMap()
field.onpointermove=e=>{
 if(!initialized||modal)return
 if(e.pointerType==='touch'){landscapeDrag(e);return}
 if(atHome()&&atCamp()){
  const pt=point(e,'field'),hit=Town.hit(pt,true,true)
  Waywind.hover(pt)
  field.style.cursor=hit?'pointer':''
  townHover.set(e,hit)
  return
 }
 if(atCamp()){
  const pt=point(e,'field')
  field.style.cursor=Waywind.hover(pt)||Wander.onHero(pt)?'pointer':''
  brushScene(picker(pt));return
 }
 if(phase!=='fight')return
 cursor={...point(e,'field'),screen:true}
 field.style.cursor=Waywind.hover(TrailUI.safeRoad()?cursor:null)?'pointer':''
 combatMouse(e.ctrlKey&&e.buttons===1?2:e.buttons,field.hasPointerCapture(e.pointerId))
}
field.onpointerleave=e=>{Town.unhover();Waywind.hover(null);field.style.cursor='';if(e.pointerType!=='touch'&&!e.buttons)cursor=null}
field.onpointerup=field.onpointercancel=field.onlostpointercapture=e=>{
 if(e.pointerType==='touch')landscapeUp(e)
 releaseThumb(e)
 if(e.pointerType!=='touch')combatMouse(e.type==='pointerup'?e.buttons:0,false)

}
field.onwheel=e=>{
 if(modal||showingPanel()||!e.deltaY)return
 e.preventDefault()
 if(e.shiftKey&&phase==='fight')cycleSkill(Math.sign(e.deltaY))
 else adjustZoom(Math.max(-.12,Math.min(.12,e.deltaY*.00126)))
}
const moveCodes=['KeyA','KeyD','KeyS','KeyW','ArrowLeft','ArrowUp','ArrowRight','ArrowDown']
const attackCodes=['KeyR','KeyJ','KeyK','KeyL','KeyQ','KeyE','KeyF','Space']
onkeydown=e=>{
 if(modal==='recover')return
 const code=e.code
 if(!initialized||e.isComposing||e.metaKey||e.ctrlKey||e.altKey)return
 if(Pouch.key(e)||TrailUI.key(e))return
 if(code==='KeyH'&&e.shiftKey&&prep()&&!modal&&!drag&&!e.repeat){e.preventDefault();Road.menu();return}
 if(atHome()&&!modal&&!drag&&code==='KeyJ'&&!showingPanel()&&!e.repeat){e.preventDefault();Lodge.open();return}
 if(modal==='guide'&&code==='Tab'){Settings.tab(e);return}
 if(code==='Escape'){
  e.preventDefault();if(e.repeat)return
  if(lab?.practice&&!modal)exitLab()
  else if(modal==='guide')Settings.back()
  else if(modal==='compass')TravelMenu.back()
  else if(modal==='atlas'&&chart.expanded)foldChart(false)
  else if(modal)leave()
  else if(drag)cancelDrag()
  else if(selected||storeItem)clearSelection()
  else if(prep()&&lab)exitLab()
  else if(prep()&&bagOpen)showBag(false)
  else if(prefs.minimal&&!trial&&!lab&&!ended())TravelMenu.open()
  else openModal('guide')
  return
 }
 if(!modal&&!showingPanel()&&['Minus','Equal','NumpadAdd','NumpadSubtract','Backquote'].includes(code)){
  e.preventDefault();adjustZoom(code==='Backquote'?0:code==='Minus'||code==='NumpadSubtract'?.085:-.085);return
 }
 if(modal==='compass'){TravelMenu.hotkey(e);return}
 if(modal==='relics'){Spring.keys(e);return}
 if(!modal&&!lab&&!trial&&!drag&&prep()&&code==='KeyI'&&!e.repeat){e.preventDefault();Spring.open();return}
 if(modal==='outfit')return
 if(!modal&&!trial&&!lab&&code==='KeyP'&&!e.repeat&&phase==='fight'){e.preventDefault();openModal('returnTrip');return}
 if(modal==='guild'){GuildHall.keydown(e);return}
 if(!modal&&code==='KeyP'&&!e.repeat&&prep()&&(!atHome()||atCamp())){e.preventDefault();Town.back();return}
 if(!modal&&code==='KeyL'&&!e.repeat&&atHome()&&atCamp()){e.preventDefault();enterLab();return}
 if(!modal&&code==='KeyY'&&!e.repeat&&atHome()){e.preventDefault();GuildHall.open();return}
 if(handleGridKey(e))return
 if(!e.repeat&&code==='KeyR'&&prep()&&!modal){e.preventDefault();rotateItem();return}
 if(drag)return
 if(!e.repeat){
  const target={KeyC:'book',KeyV:'viewer',KeyB:'backpack',KeyT:'stats',KeyH:'guide',KeyM:'atlas',KeyN:'stars'}[code]
  if(target){
   if(modal===target)leave()
   else if(!modal){
    if(target==='atlas'&&!trial&&!lab&&!showingPanel())openModal(target)
    if(target==='stars')visitSky()
    if(target==='book')openBook()
    if(target==='backpack'&&prep()&&!lab)showBag(!bagOpen)
    if(target==='stats'&&atCamp()&&!atHome())showBag(true)
    if(target==='viewer'||target==='guide'||target==='stats'&&(prep()||ended())||target==='backpack'&&phase==='fight')openModal(target)
   }
   return
  }
 }
 if(modal==='viewer'){
  if(e.target?.tagName==='SELECT'&&code.startsWith('Arrow'))return
  if(code==='Space'){e.preventDefault();if(!e.repeat)$('play').click()}
  if(moveCodes.includes(code)){
   e.preventDefault();keys[code]=true
   const {x,y}=axis();if(x||y)choose(view.id,facing(x,y))
  }
  return
 }
 if(modal==='backpack'&&code==='Enter'){e.preventDefault();if(!e.repeat)leave();return}
 if(modal)return
 if((code==='ShiftLeft'||code==='ShiftRight'||code==='KeyG')&&(phase==='fight'||atCamp())){
  if(!e.repeat)keys[code]=true
  return
 }
 if(code==='Space'&&(phase==='fight'||atCamp())){
  if(e.target?.tagName==='BUTTON'&&e.target.matches(':focus-visible')&&!moveCodes.some(k=>keys[k]))return
  e.preventDefault()
  if(!e.repeat)Stride.begin('keyboard')
  return
 }
 if(prep()){
  if(atCamp()&&moveCodes.includes(code)){keys[code]=true;e.preventDefault()}
  if(atHome()&&atCamp()&&code==='KeyU'&&!e.repeat){e.preventDefault();Town.toggleMail()}
  if(atCamp()&&code==='KeyF'&&!e.repeat)visitSite(closestSite())
  if(!atCamp()&&code==='KeyZ'&&!e.repeat){e.preventDefault();undo()}
  if(code==='Enter'&&!e.repeat&&e.target?.tagName!=='BUTTON'){e.preventDefault();start()}
  return
 }
 if(phase!=='fight')return
 if(code==='Enter'&&!e.repeat&&e.target?.tagName!=='BUTTON'&&TrailUI.resume()){e.preventDefault();return}
 if(code==='Space'||code.startsWith('Arrow')||code==='Tab')e.preventDefault()
 keys[code]=true
 if(e.repeat)return
 if(code==='KeyZ')activate('C02')
 if(code==='KeyX')activate('C04')
 if(code==='Tab')cycleSkill(e.shiftKey?-1:1)
 if(/^Digit[0-9]$/.test(code))action((Number(code[5])+9)%10)
 if(attackCodes.includes(code))action(code)
}
onkeyup=e=>{delete keys[e.code];if(e.code==='Space')Stride.end('keyboard')}
onblur=()=>{
 if(initialized)FieldTools.save()
 freeHand();cancelDrag()
 if(!modal&&phase==='fight')openModal('guide')
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)onblur();mixSound()})
let last=0,lastUI=0
function loop(now){
 const dt=Math.max(0,Math.min(.08,(now-last)/1000));last=now
 if(document.querySelector("dialog.road9[open]")){FieldNotes.frame(now);requestAnimationFrame(loop);return}
 if(StarStudio.active){requestAnimationFrame(loop);return}
 TravelMenu.frame()
 if(modal!=='recover')pollGamepad(dt)
 FieldTools.tick(dt,now)
 FieldNotes.frame(now)
 if(!modal){
  frameStep=dt
  let t=dt
  while(t>.000001){const k=Math.min(t,1/60);update(k);t-=k}
 }else if(modal==='viewer'&&view.play){
  view.t=(view.t+dt*(view.slow?.5:1))%(model.moves[view.id].n/20)
 }
 if(!modal||modal==='viewer')paintField()
 if(modal==='guild')GuildHall.draw(dt)
 if(ended()&&!modal&&prefs.motion)paintFinale()
 if(demo)paintDemo(now)
 if(!modal&&phase==='fight'&&now-lastUI>37){clearPanel();updateCombatButtons();lastUI=now}
 else if(TableArrival.pending())clearPanel()
 requestAnimationFrame(loop)
}
Promise.all([...pending,window.farbound?.ready]).then(()=>{
 document.querySelectorAll('img[data-icon]').forEach(im=>im.src=images[im.dataset.icon].src)
 loadRivals()
 bootWorld();initialized=true;loadGame()
 if(window.skillLab){window.skillLab.init();return}
 if(window.farbound){
  prefs.audio=window.farbound.audio;saveSettings();initSound();mixSound()
 }
 FieldTools.restore()
 $('status').dataset.arrived=atHome()?'歡迎來到風渡城':prep()?'回到第 '+wave+' 區營地':'繼續旅程'
 $('status').hidden=true;paintField();last=performance.now();requestAnimationFrame(loop)
}).catch(e=>{
 const status=$(window.skillLab?'spellRoomMsg':'status')
 status.hidden=false
 status.textContent='3D 場景載入失敗。請使用支援 WebGL 2 的瀏覽器。'+e.message
 console.error(e)
})

// A checkpoint is one atomic write. The outer record remains playable by older
// builds. Encode shared references once so owners, marks and cooldowns stay linked.
const FieldTools=(()=>{
 let bot=false,debug=false,stage='',age=0,next=0,frames=0,lastSave=0,lastSpot='',lastInfo=0,fps=0
 function pack(root){
  const ids=new Map(),table=[]
  function ref(v){
   if(!v||typeof v!=='object')return v
   if(!ids.has(v)){
    const id=table.length
    ids.set(v,id)
    const row=[Array.isArray(v)?'a':v instanceof Map?'m':v instanceof Set?'s':'o',[]]
    table.push(row)
    const entries=v instanceof Map?v.entries():Object.entries(v instanceof Set?[...v]:v)
    for(const [key,value] of entries)row[1].push([ref(key),ref(value)])
   }
   return {id:ids.get(v)}
  }
  ref(root)
  return table
 }
 function unpack(table){
  const list=table.map(([k])=>k==='a'?[]:k==='m'?new Map():k==='s'?new Set():{})
  const ref=v=>v&&typeof v==='object'?list[v.id]:v
  table.forEach(([,pairs],i)=>{
   const dest=list[i]
   for(const [key,value] of pairs){
    const k=ref(key),v=ref(value)
    if(dest instanceof Map)dest.set(k,v)
    else if(dest instanceof Set)dest.add(v)
    else if(!['__proto__','constructor','prototype'].includes(k))dest[k]=v
   }
  })
  return list[0]
 }
 let lastStable=-2
 function save(force=true){
  if(!initialized||lab||trial||!hero||drag||StarStudio.active||modal==='recover')return
  if(prep()){
   const pos=home?Town.where:toMetres(hero)
   const spot=[home,pos.x,pos.z].join(',')
   if(lastSpot!==spot){saveGame();lastSpot=spot}
   return
  }
  // Deferred spell callbacks are closures. Prefer a settled frame, but bound
  // the rollback for sustained channelling or repeated attacks.
  if(phase!=='fight'||hero.hp<=0)return
  if(!force&&tasks.length&&elapsedFight-lastStable<1.45)return false
  try{
   const base=JSON.parse(localStorage.getItem(storageKey))
   if(base?.run?.seed!==run.seed||base.wave!==wave||base.home||!['ready','shop'].includes(base.phase))return
   base.live=pack({version:1,hero,mobs,landings,coins,skills,remaining,spawn,anim,combo,elapsedFight,
    hazards,waveSize,stageStats,enemyIndex,bossWave,clearing,leg,elapsed,skillSlot,bolts,droplets,
    gold,inventory,stash,run,materials,nextId,profile,route:journeySave(),loot:Relics.packField()})
   localStorage.setItem(storageKey,JSON.stringify(base))
   lastStable=elapsedFight;saveOK=true
  }catch{saveOK=false}
  Paper.saveNotice()
 }
 function restore(held=null){
  sync()
  if(home||!prep())return
  let base
  try{
   base=held||JSON.parse(localStorage.getItem(storageKey))
   if(!base?.live)return
   const v=unpack(base.live)
   if(v.version!==1||v.run.seed!==run.seed||v.route.seed!==journey.seed||
    !journeyValid(v.route)||!goodSky(v.profile)||!model.moves[v.anim.id]||
    !Number.isFinite(v.hero.x)||!Number.isFinite(v.hero.y)||!(v.hero.hp>0)||
    !Array.isArray(v.mobs)||!Array.isArray(v.skills)||!v.loot)throw Error()
   if(held){v.profile=profile;v.gold=profile.wallet||0}
   WayCamp.pack()
   journeyRestore(v.route)
   ;({hero,mobs,landings,coins,skills,remaining,spawn,anim,combo,elapsedFight,hazards,waveSize,
     stageStats,enemyIndex,bossWave,clearing,leg,elapsed,skillSlot,bolts,droplets,gold,inventory,
     stash,run,materials,nextId,profile}=v)
   Relics.unpackField(v.loot)
   phase='fight';bagOpen=false;historyStack=[];tasks=[];fx=[];hero.pending=null
   if(!hero.school)Schools.begin()
   else hero.school.kit=Weave.equip()
   const p=destination()
   walkmap.way.find(p.x,p.z);walkmap.hunt.find(hero.x/METRE,hero.y/METRE)
   leg.interval=0;Contact.reset();FirstSteps.start();freeHand();renderUI()
   $('recoverTitle').textContent=terrain.book.name+' · 第 '+wave+' 區'
   $('recoverText').textContent=profession().name+'　生命 '+Math.ceil(hero.hp)+' / '+hero.max+'　擊倒 '+stageStats.kills
   if(held)save()
   modal='recover'
   $('recover').showModal()
  }catch{
   if(!base?.live)return
   profile=base.profile||profile;modal='';reset(false);applySnapshot(base);renderUI()
   say('戰況無法載入，已回到出發前')
  }
 }
 $('recover').oncancel=e=>e.preventDefault()
 $('recoverGo').onclick=()=>{
  $('recover').close();modal='';last=performance.now();hero.inv=Math.max(hero.inv,.8)
  renderUI();mixSound()
 }
 function sync(){
  $('autoPlay').hidden=$('pilotNote').hidden=!!(trial||lab)
  $('slotSwap').hidden=!!(trial||lab)
  $('slotSwap').textContent=rookieSlot?'切回原有存檔':'切到新手試玩存檔'
  $('autoPlay').setAttribute('aria-checked',String(bot))
  $('diagnostics').setAttribute('aria-checked',String(debug))
  $('fieldTools').hidden=!bot&&!debug
  $('takeOver').hidden=!bot
  $('telemetry').hidden=!debug
 }
 function stop(){
  bot=false;autoStride=null;stage='';sync()
 }
 $('slotSwap').onclick=()=>{
  save()
  const url=new URL(location.href)
  if(rookieSlot)url.searchParams.delete('slot')
  else url.searchParams.set('slot','rookie')
  location.assign(url.href)
 }
 $('diagnostics').onclick=()=>{debug=!debug;sync()}
 $('autoPlay').onclick=()=>{if(bot)stop();else{bot=true;sync()}}
 $('takeOver').onclick=stop
 for(const event of ['pointerdown','keydown'])window.addEventListener(event,e=>{
  if(bot&&!modal&&e.target!==$('takeOver'))stop()
 },true)
 window.addEventListener('pagehide',()=>save())
 let provision=null,lastHit=0,lastTotal=0
 function drive(dt){
  if(!bot||modal||drag)return
  if(padMove||padAim){stop();return}
  if(ended()||trial||lab){stop();return}
  const key=phase+wave
  if(stage!==key){
   stage=key;age=0;next=0;autoStride=null;lastHit=0;lastTotal=0
   if(phase==='shop'){
    if(Adventure8.routes())Adventure8.select(Number(hero.hp>hero.max*.8))
    Road.chooseAI()
    const j=Schools.choice()
    if(j>=0){
     const host=Adventure8.host(offers[j])
     chooseShop(j)
     if(storeItem)socketGem(storeItem,host)
    }
   }
   provision=phase==='shop'?Quartermaster.camp():null
   $('takeOver').textContent=provision?'AI 整備 · 接手':'AI 遊玩中 · 接手'
  }
  age+=dt
  if(phase==='blessing'){if(age>3)chooseBoon(Quartermaster.boon());return}
  if(prep()){
   if(provision){
    if(age<Math.max(.8,next))return
    const note=provision()
    if(note){
     $('takeOver').textContent=note+'　· 接手'
     next=age+(profile.clears<4?1.35:.95)
     return
    }
    provision=null
   }
   if(age>(home?1.4:4))start()
   return
  }
  if(phase!=='fight'||clearing){autoStride=null;return}
  if(age<next)return
  next=age+.09
  const m=nearest()[0],d=m?dist(m,hero):Infinity
  const target=m&&(leg.active||d<380)&&clearShot(hero,m,.13)
  const a=target?direction(m.x-hero.x,m.y-hero.y,d):null
  if(stageStats.damage!==lastTotal){lastTotal=stageStats.damage;lastHit=age}
  const reach=age-lastHit>10?62:hero.moon?245:({axe:131,maul:137,fist:84,lance:151,buckler:211,stars:210,wand:224,orb:225,codex:245,longbow:268,shortbow:217,crossbow:250})[discipline().id]||78
  const p=toMetres(hero),q=leg.guide||destination()
  autoStride=a?d>reach?a:null:leg.active?m?direction(m.x-hero.x,m.y-hero.y):null:direction(q.x-p.x,q.z-p.z)
  if(!a)return
  if(hero.ray){hero.ray.a=a;return}
  if(!hero.dash&&hazards.some(o=>exposed(hero,o)&&o.life-o.t<.35)){
   autoStride={x:a.y,y:-a.x};action('Space',autoStride);return
  }
  if(!readyMove())return
  const n=Quartermaster.castIndex(d)
  if(run.radiance>=maxEnergy)action('KeyR',a)
  else if(n>=0&&d<300&&(!FirstSteps.opening()||stageStats.damage))action(n,a)
  else if(d<reach+32)action('KeyJ',a)
 }
 function tick(dt,now){
  if(modal==='recover')return
  drive(dt)
  if(phase!=='fight')lastStable=-2
  if(!modal&&now-lastSave>=850){lastSave=save(false)===false?now-760:now}
  if(!debug)return
  frames++
  if(now-lastInfo<450)return
  fps=Math.round(frames*1000/(now-lastInfo));frames=0;lastInfo=now
  const p=home?Town.where:toMetres(hero)
  $('telemetry').textContent=(rookieSlot?'試玩':'正式')+' · '+fps+' FPS · '+(home?'主城':'第 '+wave+' 區')+' · '+(saveOK?'存檔正常':'存檔失敗')+'\n位置 '+p.x.toFixed(1)+' / '+p.z.toFixed(1)+' · '+anim.id+' · 敵人 '+mobs.length+' · 傷害 '+Math.round(stageStats?.damage||0)
 }
 return {sync,save,restore,tick,get playing(){return bot&&!modal}}
})()

// Render in viewport coordinates so small game scales never shrink text or clip actions.
;(()=>{
 const pop=node('aside',document.body,null,'pointerCard')
 pop.hidden=true
 let pinned=false,anchor=null,token='',timer,priorTitle,phaseKey
 const state=()=>modal+'|'+phase+'|'+wave
 function close(){
  clearTimeout(timer)
  if(demo?.el?.parentElement===pop)dropDemo()
  if(anchor&&priorTitle&&!anchor.hasAttribute('title'))anchor.title=priorTitle
  priorTitle=null
  anchor=null;token='';pinned=false;pop.hidden=true
  pop.replaceChildren()
 }
 function place(x,y){
  const w=pop.offsetWidth,h=pop.offsetHeight
  pop.style.left=Math.max(6,x+w+22<innerWidth?x+14:x-w-12)+'px'
  pop.style.top=Math.max(6,Math.min(y+12,innerHeight-h-7))+'px'
 }
 function item(i,status,action){
  const k=db[i.id]
  const tip=gear(i)?equipmentText(i):k.effect
  return {title:k.name+(i.l>1?' · '+i.l+' 階':''),body:[tip,i.mods?Foundry.lines(i):i.stamp?Relics.lines(i):''].filter(Boolean).join('　'),
   foot:[status,k.area+' 格',action].filter(Boolean).join('  ·  ')}
 }
 function info(b,e){
  if(b===field){
   if(!modal&&atCamp()&&atHome()&&!showingPanel()){
    const hit=townHover.has(e)?townHover.get(e):Town.hit(point(e,'field'),false,true)
    if(hit)return {...hit,foot:prefs.minimal?'':'左鍵'+hit.label+' · 右鍵查看'}
   }
   return null
  }
  if(b.id==='bag'){
   const [x,y]=gridPoint(point(e)),i=at(x,y)
   if(i)return {...item(i,'背包',modal?'右鍵查看':'右鍵操作'),piece:i}
   if(inBag(x,y)&&!openCell(x,y))return {title:'尚未解鎖',foot:'右鍵查看解鎖方式',locked:[x,y]}
   return selected||storeItem?{title:'空格',foot:'左鍵放置 · 右鍵取消'}:null
  }
  if(b.matches('.deal')&&!lab&&!b.disabled){
   const j=deals.indexOf(b)
   if(db[offers[j]])return {...item({id:offers[j],l:1},'四選一','右鍵查看'),shop:j}
  }
  if(b.matches('.slot')){
   const i=stash[+b.dataset.n]
   if(i)return {...item(i,'暫存中','右鍵操作'),piece:i}
  }
  if(b.matches('#spells [data-number]')){
   const s=skills[+b.dataset.number]
   if(s)return {title:nameOf(s.i),body:statLine(s),foot:skillSlot===+b.dataset.number?'目前右鍵技能':'右鍵設為施法技能',spell:+b.dataset.number}
  }
  if(b.matches('.wishTile,[data-id]')){
   const id=b.dataset.itemId||b.dataset.id
   const ownedItem=b.dataset.collectionKey&&profile.vault?.find(v=>v.key===+b.dataset.collectionKey)
   if(ownedItem)return {title:Foundry.title(ownedItem),body:Foundry.lines(ownedItem),foot:Voyage.slot(id)+' · '+db[id].area+' 格 · 右鍵查看'}
   if(db[id])return item({id,l:1},b.matches('.wishTile')?'收藏':'試排','右鍵查看')
  }
  if(b.matches('[data-role]')&&guild[b.dataset.role]){
   const k=guild[b.dataset.role]
   return {title:k.name,body:k.title,foot:'右鍵預覽'}
  }
  if(b.matches('.heroCanvas'))return {title:'角色預覽',foot:'左鍵試招 · 拖動轉身 · 右鍵轉一格'}
  if(b.id==='journeyMap')return {title:b.dataset.tip||'旅程地圖',foot:'右鍵清除標記並返回當前區域'}
  if(b.matches('.citySign,.site'))return {title:b.ariaLabel||b.textContent,foot:'右鍵查看地點'}
  const title=b.title||priorTitle&&anchor===b&&priorTitle||b.ariaLabel
  return title&&title.trim()!==b.textContent.trim()?{title}:null
 }
 function show(b,e,q,actions){
  close()
  anchor=b;phaseKey=state();pinned=!!actions
  pop.classList.toggle('interactive',pinned)
  pop.setAttribute('role',pinned?'dialog':'tooltip')
  pop.ariaLabel=q.title
  node('strong',pop,q.title)
  if(q.body)node('div',pop,q.body)
  if(q.spell!=null&&skills[q.spell]){
   const s=skills[q.spell]
   if(extraLine(s))node('small',pop,extraLine(s))
   if(pinned)Pouch.sketch(pop,null,s)
  }
  if(q.shop!=null){
   const id=offers[q.shop],p=Adventure8.pair(id)
   if(p&&Voyage.ready('cuts'))node('small',pop,'可合成「'+p.name+'」 · '+cuts[p.out][2])
   if(cuts[id])node('small',pop,'可鑲嵌 · '+cutDescription(id))
  }
  if(q.shop!=null&&pinned===false&&!storeItem&&!selected){
   const id=offers[q.shop],form=cuts[id]?id:Voyage.ready('cuts')&&Adventure8.pair(id)?.out
   if(form)openDemo(pop,form)
  }
  if(!pinned&&q.foot)node('small',pop,q.foot)
  if(pinned){
   const row=node('footer',pop)
   for(const [label,run,disabled] of actions){
    const opt=button(row,label,()=>{
     const valid=phaseKey===state()&&anchor?.isConnected
     close()
     if(valid)run()
    })
    opt.disabled=!!disabled
   }
   if(!actions.length&&q.foot)node('small',row,q.foot)
   const x=button(pop,'×',close,'pointerClose');x.ariaLabel='關閉'
   pop.hidden=false;place(e.clientX,e.clientY)
   ;(row.querySelector('button:enabled')||x).focus({preventScroll:true})
  }else{
   token=[q.title,q.foot,q.body].join('|')
   priorTitle=b.title
   if(priorTitle)b.removeAttribute('title')
   const {clientX:x,clientY:y}=e
   timer=setTimeout(()=>{
    if(phaseKey!==state()||!b.isConnected||!b.getClientRects().length)return close()
    pop.hidden=false
    if(demo?.el?.parentElement===pop)paintDemo(performance.now())
    place(x,y)
    if(q.spell!=null&&skills[q.spell])timer=setTimeout(()=>{
     if(phaseKey!==state()||anchor!==b||!b.isConnected||!b.getClientRects().length)return close()
     Pouch.sketch(pop,null,skills[q.spell]);place(x,y)
    },635)
   },145)
  }
 }
 pop.addEventListener('keydown',e=>e.stopPropagation())
 pop.addEventListener('focusout',e=>{
  if(pinned&&e.relatedTarget&&!pop.contains(e.relatedTarget))close()
 })
 const target=e=>e.target.closest('button,#field,#bag,.heroCanvas,#journeyMap')
 document.addEventListener('pointermove',e=>{
  if(pinned||e.pointerType==='touch'||e.buttons||!initialized||drag)return
  const b=target(e)
  if(!b||!main.contains(b)){if(anchor)close();return}
  if(anchor===b&&!b.matches('#field,#bag,#journeyMap'))return
  const q=info(b,e)
  if(!q){if(anchor)close();return}
  if(anchor===b&&token===[q.title,q.foot,q.body].join('|'))return
  show(b,e,q)
 })
 document.addEventListener('pointerout',e=>{
  if(!pinned&&anchor&&!anchor.contains(e.relatedTarget))close()
 })
 document.addEventListener('pointerdown',e=>{
  if(pop.contains(e.target))return
  if(anchor)close()
  // A secondary press must never start a purchase, drag, or primary attack.
  if(secondary(e)&&e.target!==field&&main.contains(e.target))e.stopPropagation()
 },true)
 document.addEventListener('keydown',e=>{
  if(!anchor)return
  if(pinned&&e.key==='Escape'){
   const b=anchor;close();b.focus({preventScroll:true});e.preventDefault();e.stopImmediatePropagation()
  }else if(!pinned||!['Tab','Enter',' '].includes(e.key))close()
 },true)
 for(const event of ['resize','blur'])window.addEventListener(event,close)
 document.addEventListener('scroll',e=>{if(anchor&&!pop.contains(e.target))close()},true)
 function buttons(selector){
  return [...document.querySelectorAll(selector)].filter(b=>b.textContent.trim()&&!b.hidden)
   .map(b=>[b.textContent.trim(),()=>{if(b.isConnected)b.click()},b.disabled])
 }
 document.addEventListener('contextmenu',e=>{
  e.preventDefault()
  if(e.defaultPrevented&&e.target.closest('.pouch,.finds'))return
  if(!initialized||e.pointerType==='touch'||modal==='recover')return
  close()
  if(drag){rotateItem();return}
  if(e.target===field){
   if(!modal&&atCamp()&&!showingPanel()){
    const pos=picker(point(e,'field'))
    if(atHome()){
     const hit=info(field,e)
     if(hit)show(field,e,hit,[[hit.label,hit.run]])
     else Town.tap(pos)
    }
    else if(!TrailUI.walkTap(pos.screen)&&!brushScene(pos,true)){constrain(pos);goal=pos}
   }
   return // Combat casting is handled on pointerdown.
  }
  const b=target(e)
  if(!b||!main.contains(b)||b.disabled||b.matches('.heroCanvas,#journeyMap'))return
  const q=info(b,e)
  if(q?.locked)pocketHint(...q.locked)
  else if(q?.piece||q?.shop!=null){
   if(modal&&modal!=='backpack'||!modal&&!prep())return

   if(q.shop!=null)chooseShop(q.shop)
   else {resetChoice();selected=q.piece}
   renderUI()
   if(!modal)show(b,e,q,buttons('#card footer button,#card .cutline button,#card .pick8 button'))
  }else if(b.id==='bag'&&!modal)clearSelection()
  else if(q?.spell!=null&&phase==='fight'&&!modal)cycleSkill(q.spell-skillSlot)
  else if(b.matches('.wishTile,[data-role]'))b.click()
  else if(b.matches('.citySign,.site'))show(b,e,q,[[b.id==='town-gate'?'出發':'前往',()=>b.click()]])
  else if(q?.body||q?.foot)show(b,e,q,[])
 },true)
})()
