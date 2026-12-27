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
function openModal(which,street){
 if(modal==='recover')return
 if(!prep()&&phase!=='fight'&&!(ended()&&(!which||which==='stats')))return
 if(demo)dropDemo()
 dismissArchive()
 Pouch.cancel()
 if(which&&!modal)backTo=''
 if(which==='guide'&&modal!=='viewer')Settings.reset()
 if(modal==='guide'&&which==='viewer')backTo='guide'
 Pairing.release();modal=which;freeHand();touchId=null;resetChoice();restarting=false;plannerGhost=null
 if(which==='atlas'){
  chartStart()
  if(atHome()&&Number.isInteger(street)&&TownCourse.points[street]){
   chart.street=street;chart.stroll=true
  }
 }else PaperRoute.cancel()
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
   if(atHome()){Homecoming.tap(pos);return}
   if(TrailUI.walkTap(pos.screen))return
   if(!brushScene(pos,true)){constrain(pos);goal=pos;rustle(pos.x,pos.y);sound('leaf',pos.x)}
  }else if(phase==='fight'){
   if(Wander.onHero(pos.screen)&&Math.hypot(p.ox-p.x,p.oy-p.y)<12&&!leg.danger)TravelMenu.open()
   else if(Math.hypot(p.ox-p.x,p.oy-p.y)<12&&TrailUI.resume(pos.screen))return
   else if(!p.left)action('KeyJ',nearbyAim()||viewAim(pos.screen))
  }
 }
}
$('worldMap').onclick=()=>TownGuide.open()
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
   if(atHome()){if(e.button===0)Homecoming.tap(pos);return}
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
  const pt=point(e,'field'),hit=Homecoming.hit(pt,true)||Town.hit(pt,true,true)
  if(hit?.run===Homecoming.visit)Town.unhover()
  Waywind.hover(pt)
  field.style.cursor=hit?'pointer':''
  townHover.set(e,hit)
  return
 }
 if(atCamp()){
  const pt=point(e,'field')
  const prop=Practice.hit(pt,true)>=0
  field.style.cursor=TrailSigns.hover(pt)||Waywind.hover(pt)||Wander.onHero(pt)||prop?'pointer':''
  brushScene(picker(pt));return
 }
 if(phase!=='fight')return
 cursor={...point(e,'field'),screen:true}
 const pt=TrailUI.safeRoad()?cursor:null
 field.style.cursor=TrailSigns.hover(pt)||Waywind.hover(pt)?'pointer':''
 combatMouse(e.ctrlKey&&e.buttons===1?2:e.buttons,field.hasPointerCapture(e.pointerId))
}
field.onpointerleave=e=>{Homecoming.hit(null,true);Town.unhover();Waywind.hover(null);TrailSigns.hover(null);field.style.cursor='';if(e.pointerType!=='touch'&&!e.buttons)cursor=null}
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
 if(window.TideKit?.open)return
 if(window.TidePanel?.key(e)){e.preventDefault();return}
 if(initialized&&atHome()&&!modal){TownLife.unhover();Town.unhover()}
 if(Homecoming.key(e)||Pairing.key(e,true))return
 if(modal==='recover')return
 const code=e.code
 if(!initialized||e.isComposing||e.metaKey||e.ctrlKey||e.altKey)return
 if(TownGuide.key(e)||Pouch.key(e)||Practice.key(e)||TrailUI.key(e))return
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
    if(target==='atlas'&&!trial&&!lab&&!showingPanel()){if(e.shiftKey)openModal(target);else TownGuide.open()}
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
onkeyup=e=>{if(Pairing.key(e,false))return;delete keys[e.code];if(e.code==='Space')Stride.end('keyboard')}
onblur=()=>{
 Pairing.release()
 freeHand();cancelDrag()
 if(initialized)FieldTools.save()
 simulation.reset()
 if(lab?.tide?.ui){if(!lab.tide.pause)TidePanel.pause();return}
 if(!modal&&phase==='fight')openModal('guide')
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)onblur();mixSound()})
const simulation=simulationClock()
let last=0,lastUI=0
function gameTick(dt){
 update(dt)
 return !modal
}
function loop(now){
 const dt=Math.max(0,Math.min(.08,(now-last)/1000));last=now
 if(document.hidden||window.TidePanel?.dialog()||window.TideKit?.open){simulation.reset();requestAnimationFrame(loop);return}
 if(Homecoming.active){simulation.reset();Homecoming.tick(dt);Ferry.paint(now);requestAnimationFrame(loop);return}
 if(StarStudio.active||document.querySelector("dialog.road9[open]")){
  // Pause the world, not the controller. Modal buttons live above the
  // canvas, so Paper must still see D-pad and back/confirm transitions.
  simulation.reset();pollGamepad(dt)
  if(!StarStudio.active)FieldNotes.frame(now)
  requestAnimationFrame(loop);return
 }
 TravelMenu.frame()
 if(!Pairing.pad(dt))pollGamepad(dt)
 if(Pairing.guest){simulation.reset();requestAnimationFrame(loop);return}
 FieldTools.tick(dt,now)
 FieldNotes.frame(now)
 if(modal)simulation.reset()
 if(!modal){
  frameStep=dt
  simulation.advanceBy(lab?.tide?.slow?dt*.33:dt,gameTick)
 }else if(modal==='viewer'&&view.play){
  view.t=(view.t+dt*(view.slow?.5:1))%(model.moves[view.id].n/20)
 }
 if(!modal||modal==='viewer')paintField()
 Ferry.paint(now)
 if(lab?.tide?.ui)TidePanel.sync()
 if(modal==='guild')GuildHall.draw(dt)
 if(ended()&&!modal&&prefs.motion)paintFinale()
 if(demo)paintDemo(now)
 if(!modal&&phase==='fight'&&now-lastUI>37){clearPanel();updateCombatButtons();lastUI=now}
 else if(TableArrival.pending())clearPanel()
 requestAnimationFrame(loop)
}
Promise.all([...pending,window.farbound?.ready]).then(async()=>{
 document.querySelectorAll('img[data-icon]').forEach(im=>im.src=images[im.dataset.icon].src)
 loadRivals()
 bootWorld();readSettings();await Checkpoints.chooseLegacy()
 initialized=true;loadGame(true)
 if(window.skillLab){window.skillLab.init();return}
 if(window.farbound){
  window.farbound.handoff()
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
