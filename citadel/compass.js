'use strict'
// The brass compass is a single permanent surface in quiet mode. Its quick
// actions call the same handlers as travel, city sites and keyboard controls.
const TravelMenu=(()=>{
 const badge=$('travelButton'),page=$('compass')
 const menuKey=()=>atHome()?'星環城':phase==='fight'?'戰鬥暫停':'旅人營地'
 function open(){
  if(modal||drag||lab||trial||showingPanel()||ended())return
  openModal('compass');sound('tap')
 }
 badge.onclick=open
 function show(){
  page.replaceChildren()
  const bar=node('header',page)
  const h=node('div',bar)
  node('h2',h,menuKey())
  node('small',h,atHome()?profession().name+'　·　'+discipline().name+'　·　背包 '+capacity()+' 格':terrain.book.name+'　第 '+wave+' 波　·　'+Math.ceil(hero.hp)+' / '+hero.max)
  closeIcon(bar,leave)
  const options=node('div',page,null,'compassOptions')
  function add(id,name,key,go,cls){
   const b=button(options,'',()=>{leave();go()},cls||'')
   if(id==='portrait'){
    b.append(GuildHall.bust(job,48))
   }else icon(b,id)
   node('b',b,name)
   if(!touchMode()&&!usingPad)node('kbd',b,key)
   b.dataset.travel=key
  }
  const town=atHome(),fight=phase==='fight'
  if(town)add('portrait','星環公會','Y',()=>GuildHall.open())
  add('C07',town?'出發旅裝':'背包','B',()=>fight?openModal('backpack'):showBag(true))
  add('W10','五境旅圖','M',()=>openModal('atlas'))
  if(!fight&&(town?Spring.ready():run.haul?.length))add('R01',town?'星願池':'戰利品 '+run.haul.length,'I',()=>Spring.open())
  if(!fight&&Voyage.ready('stars'))add('M02','天賦星圖','N',()=>visitSky())
  if(!fight&&Voyage.ready('craft'))add('R02','合成表','C',()=>openBook())
  if(!fight&&Voyage.ready('lab'))add('W05','試排工房','L',()=>enterLab())
  if(!town&&!fight)add('S12','戰力與戰報','T',()=>openModal('stats'))
  if(town&&(profile.shards||0)!==31)add('M01','尋找願星','F',()=>Town.hint())
  add('A01','操作與設定','H',()=>openModal('guide'))
  if(!town)add('A05','回星環城','P',()=>openModal('returnTrip'))
  const footer=node('footer',page)
  const g=Voyage.growth()
  const prompt=town&&g.next?'下一波　'+g.next[5]:fight?'收起選單繼續戰鬥':terrain.book.name+'　·　第 '+wave+' 波'
  node('span',footer,prompt)
  button(footer,fight?'繼續':'啟程',()=>{leave();if(!fight)start()},'green','next')
 }
 function sync(){
  const active=prefs.minimal&&!lab&&!trial&&!showingPanel()&&!modal&&(atCamp()||phase==='fight')
  badge.hidden=!active
  if(active){
   badge.ariaLabel=menuKey()+'選單'
   for(const n of ['help','pause','mix','toggle','worldMap','wave'])$(n).hidden=true
   if(atCamp())$('head').hidden=true
  }
  if(prefs.minimal)$('wave').hidden=true
  page.hidden=modal!=='compass'
  if(!page.hidden)show()
 }
 function hotkey(e){
  const id=e.code.slice(3)
  const target=page.querySelector('[data-travel="'+id+'"]')
  if(target&&!e.repeat){e.preventDefault();target.click()}
 }
 let seenAt=0
 function hud(){
  if(!prefs.minimal||trial||showingPanel()||lab)return 1
  if(atCamp()||phase!=='fight')return 0
  if(leg.danger||hero.hp<hero.max||hero.dash>0||hero.shield>0||hero.chill>0||run.radiance>=fullStar||hero.chargePips||mobs.length||landings.length)seenAt=elapsed
  return bound(1-(elapsed-seenAt-1.32)*3.8,0,1)
 }
 function frame(){
  if(!prefs.minimal||!initialized||modal)return
  if(phase==='fight'&&!trial&&!lab){
   const lit=hud()>.05
   if($('head').hidden===lit)$('head').hidden=!lit
   const tray=$('spells')
   tray.classList.toggle('hush',!lit&&!touchMode()&&hero.aimHint<elapsedFight&&!skills.some(s=>s.cd>0))
  }
 }
 return {sync,show,open,hotkey,hud,frame}
})()
