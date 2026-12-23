'use strict'
// All world hit tests share the original 1200 × 676 camera. The meter layer
// is separate so the glyphs stay crisp on tall phones and at reduced quality.
window.Wander=(()=>{
 let oldHP=0,lifeEnd=0,lastActor,lastArea,readyAt=0,lastPips=0,pipUntil=0
 let press=null,intent=0,mode='',since=0
 const portraitScale=()=>Math.max(1,innerHeight/(scale*1392))
 function screen(p){
  const k=2.06*portraitScale()
  return narrow?{x:320+(p.x-600)*k,y:696+(p.y-338)*k}:scenePosition(p)
 }
 function avatar(h=0){
  const p=atHome()?Town.where:toMetres(hero)
  return world3D.project(p.x,p.z,h)
 }
 function onHero(p){
  if(!world3D?.units)return false
  const a=avatar(.91)
  return Math.hypot(a.x-p.x,a.y-p.y)<world3D.units*.86
 }
 function vitals(c){
  if(modal||clearing||!world3D?.units)return
  const now=elapsed,rate=bound(hero.hp/Math.max(1,hero.max),0,1)
  if(lastActor!==hero||lastArea!==stageStats){
   lastActor=hero;lastArea=stageStats;oldHP=hero.hp;lifeEnd=0;pipUntil=0;lastPips=run.radiance
  }
  if(oldHP!==hero.hp){lifeEnd=now+1.6;oldHP=hero.hp}
  if(run.radiance!==lastPips){lastPips=run.radiance;pipUntil=now+1.05}
  const hp=rate<=.3?1:bound((lifeEnd-now)*4.5,0,1)
  const pips=run.radiance>0&&now<pipUntil,roll=hero.dash>0
  if(!hp&&!roll&&!pips&&!hero.chill)return
  const pos=screen(avatar()),k=narrow?1.34:1,w=76
  c.save();c.translate(pos.x,pos.y+14*k);c.scale(k,k)
  if(hp){
   c.globalAlpha=hp
   rounded(c,-w/2-2,-2,w+4,10,5,'#1c241fe8')
   if(rate>0)rounded(c,-w/2,0,Math.max(3,w*rate),6,3,rate<=.3?'#ff4736':'#ff8264')
   if(hero.shield>0)rounded(c,-w/2,-4,Math.max(4,w*Math.min(1,hero.shield/hero.max)),3,2,'#aafaff')
   c.globalAlpha=1;c.translate(0,9)
  }
  if(roll){
   const a=bound(1-hero.dash/Math.max(.01,hero.dashTime||.48),0,1)
   rounded(c,-20,1,40,4,2,'#0b362da6')
   rounded(c,-20,1,Math.max(2,a*40),4,2,'#9effee')
   c.translate(0,7)
  }
  if(pips)for(let i=0;i<maxEnergy;i++)dot(c,(i-(maxEnergy-1)*.5)*9,5,3,3,i<run.radiance?'#ffe083':'#362c2ca6')
  if(hero.chill&&!pips)label(c,'緩速',0,8,13,'#d6ffff','#143638',2)
  c.restore()
 }
 function sync(){
  if(!initialized)return
  const focus=prefs.minimal&&!trial&&!lab
  main.classList.toggle('wandering',focus)
  main.classList.toggle('grounded',!atHome()&&prep()&&!lab&&!trial)
  main.classList.toggle('scenePack',Pouch.owns())
  document.body.classList.toggle('lightSteps',!prefs.motion)
  if(!focus)return
  if(phase==='fight'){
   if(mode!=='fight'||since!==stageStats){readyAt=0;since=stageStats}
   $('head').hidden=true
  }
  if(!atHome()&&prep())$('home').hidden=$('help').hidden=true
  mode=phase
  frame()
 }
 function frame(){
  if(lab||trial||!prefs.minimal||modal)return
  if(phase==='fight'){
   const touch=touchMode()&&!usingPad
   const energy=run.radiance>=maxEnergy
   const b=$('head')
   if(!b.firstChild)b.innerHTML='<svg width="42" height="42" viewBox="0 0 48 48" aria-hidden="true"><path d="M25 4C21 17 8 20 10 32q3 13 17 11Q43 40 39 24l-4-6c0 7-5 8-6 8 4-8-1-18-4-22Z" fill="#ffc13f" stroke="#82461a" stroke-width="2"/><path d="M23 23c1 7-9 9-5 16q7 8 14-1c1-4-1-6-3-8l-2 4Z" fill="#fff9dc"/></svg>'
   if(b.hidden===energy)b.hidden=!energy
   const busy=leg.danger||mobs.some(x=>x.hp>0&&!x.crystal&&dist(hero,x)<410)
   if(busy||stickId!=null||aimingTouch||Object.keys(touchKeys).length)readyAt=elapsed+1.1
   const show=touch&&(prefs.touchBar==='full'||readyAt>elapsed)
   const bar=$('fightButtons'),tray=$('spells')
   bar.classList.toggle('atRest',!show)
   tray.classList.toggle('atRest',!show&&!skills.some(s=>s.cd>0)&&!(hero.aimHint>elapsedFight))
   if(tray.classList.contains('hush'))tray.classList.remove('hush')
  }
 }
 function guide(cue,key,copy){
  if(!prefs.minimal||trial||lab||!cue)return [cue,key,copy]
  if(['discover','bell','run','mastery','prize','rush15','break15'].includes(cue))return [cue,key,copy]
  if(['walk','depart','resume','sprint','route','go'].includes(cue))return []
  if(cue==='approach')return [cue,key,copy]
  if(cue==='attack'&&elapsedFight<1.65)return []
  const labels={attack:'按住連擊',spell:'施法',roll:'翻滾',escape:'離開紅圈',guard:'格擋',chain:'連招',spring:(profile.wallet||0)>=50?'強化裝備':'查看收藏',return:'繼續旅程',burst:'奧義'}
  if(!labels[cue])return []
  if(cue==='burst'&&touchMode())key='火焰'
  if(touchMode()&&!usingPad&&['attack','roll','chain','guard','spell','escape','burst'].includes(cue))return [cue,'',labels[cue]]
  return [cue,key,labels[cue]]
 }
 function stop(){clearTimeout(intent);press=null}
 // A long press belongs to the character. Movement, a second finger, a
 // pointer cancellation and leaving the current screen all cancel it.
 const field=$('field')
 const freeToInspect=()=>atCamp()||TrailUI.active()
 field.addEventListener('pointerdown',e=>{
  stop()
  if(!initialized||modal||!prefs.minimal||!e.isPrimary||e.button||e.ctrlKey||!freeToInspect()||!onHero(point(e,'field')))return
  // A foreground interaction can overlap the outer edge of the avatar.
  // Resolve the same target as the hover label before claiming the tap.
  if(atHome()&&Homecoming.hit(point(e,'field')))return
  // Walking has its own touch/pinch recogniser. While choosing drops
  // movement is suspended, but the same avatar gestures still work.
  if(e.pointerType!=='touch'||TrailUI.active()){
   e.preventDefault();e.stopImmediatePropagation();field.setPointerCapture(e.pointerId)
  }
  press={x:e.clientX,y:e.clientY,id:e.pointerId}
  intent=setTimeout(()=>{
   if(!press||modal||!freeToInspect())return
   stop();freeHand();TravelMenu.open()
  },430)
 },true)
 field.addEventListener('pointermove',e=>{
  if(press&&(e.pointerId!==press.id||Math.hypot(e.clientX-press.x,e.clientY-press.y)>13))stop()
 },true)
 field.addEventListener('pointerup',e=>{
  const tap=press&&e.pointerId===press.id&&Math.hypot(e.clientX-press.x,e.clientY-press.y)<13
  stop()
  if(!tap||modal)return
  if(TrailUI.active())TrailUI.pack()
  else if(e.pointerType!=='touch'&&atCamp())showBag(true)
 },true)
 for(const name of ['pointercancel','lostpointercapture'])field.addEventListener(name,stop,true)
 document.addEventListener('pointerdown',e=>{if(press&&e.pointerId!==press.id)stop()},true)
 window.addEventListener('blur',stop)
 return {sync,frame,screen,avatar,onHero,vitals,guide}
})()
