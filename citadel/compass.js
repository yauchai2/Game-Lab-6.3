'use strict'
// The brass compass is a single permanent surface in quiet mode. Its quick
// actions call the same handlers as travel, city sites and keyboard controls.
const TravelMenu=(()=>{
 const badge=$('travelButton'),page=$('compass')
 const menuKey=()=>atHome()?'風渡城':phase==='fight'?'戰鬥暫停':'旅人營地'
 function open(){
  if(modal||drag||lab||trial||showingPanel()||ended())return
  openModal('compass');sound('tap')
 }
 badge.onclick=open
 function show(){
  page.replaceChildren()
  const bar=node('header',page)
  const h=node('div',bar)
  const town=atHome(),fight=phase==='fight'
  heading(h,town?'house':fight?'pause':'camp',menuKey())
  node('small',h,town?profession().name+'　·　'+discipline().name+'　·　背包 '+capacity()+' 格':terrain.book.name+'　第 '+wave+' 區　·　生命 '+Math.ceil(hero.hp)+' / '+hero.max)
  closeIcon(bar,leave)
  const options=node('nav',page,null,'compassOptions')
  options.ariaLabel='常用功能'
  function add(id,name,key,go){
   const b=button(options,'',()=>{leave();go()})
   glyph(b,id)
   node('b',b,name)
   if(!touchMode()&&!usingPad)node('kbd',b,key)
   b.dataset.travel=key
  }
  if(!fight&&!lab&&!trial)add('skills','戰鬥流派','Shift+H',Road.menu)
  if(town)add('house','旅人小屋','J',Lodge.open)
  if(town)add('group','冒險公會','Y',()=>GuildHall.open())
  add('bag',town?'出發旅裝':'背包','B',()=>fight?openModal('backpack'):showBag(true))
  add('map','世界地圖','M',()=>openModal('atlas'))
  if(!fight&&(town?Spring.ready():run.haul?.length))add(town?'fountain':'chest',town?'收藏工坊':'戰利品 '+run.haul.length,'I',()=>Spring.open())
  if(!fight&&Voyage.ready('stars'))add('skills','旅團天賦','N',()=>visitSky())
  if(!fight&&Voyage.ready('craft'))add('book','合成表','C',()=>openBook())
  if(!fight&&Voyage.ready('lab'))add('hammer','試裝工坊','L',()=>enterLab())
  if(!town&&!fight)add('chart','戰力與戰報','T',()=>openModal('stats'))
  if(town&&(profile.shards||0)!==31)add('mail',Town.tracking?'停止帶路':'郵差的委託','U',Town.toggleMail)
  if(!town)add('house','返回主城','P',()=>openModal('returnTrip'))
  add('gear','設定','H',()=>openModal('guide'))
  const footer=node('footer',page)
  const prompt=fight?'戰鬥已暫停':town?pausedJourney?'續程　'+Atlas.chapters[pausedJourney.journey.chapter].name+' · 第 '+pausedJourney.wave+' 區':terrain.book.name+' · '+Dungeons.size()+' 區':'第 '+wave+' 區　'+zoneTitle()
  node('span',footer,prompt)
  button(footer,fight?'繼續':town&&pausedJourney?'續程':'啟程',()=>{leave();if(!fight)start()},'green','next')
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
  if(leg.danger||hero.hp<hero.max||hero.dash>0||hero.shield>0||hero.chill>0||run.radiance>=maxEnergy||hero.chargePips||mobs.length||landings.length)seenAt=elapsed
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
