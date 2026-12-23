'use strict'
// Direct shortcuts remain available even when their page isn't unfolded.
const TravelMenu=(()=>{
 const badge=$('travelButton'),page=$('compass')
 const title=()=>atHome()?'風渡城':phase==='fight'?'暫停':terrain.book.name
 let second=false,shortcuts
 function open(){
  if(modal||drag||lab||trial||ended())return
  second=false;openModal('compass');sound('tap')
 }
 badge.onclick=open
 function more(){
  second=!second;show()
  page.querySelector('.turnLeaf')?.focus({preventScroll:true})
 }
 function show(){
  page.replaceChildren()
  const town=atHome(),fight=phase==='fight',unclaimed=!town&&!fight&&!bought
  const bar=node('header',page),copy=node('div',bar)
  const name=profession().name+'　'+discipline().name
  node('small',copy,town?name:terrain.book.name+'　/　'+Dungeons.label(unclaimed?report?.wave:wave))
  node('h2',copy,second?'旅途':town||fight?title():unclaimed?'戰利品':'休息')
  closeIcon(bar,leave)
  const options=node('nav',page,null,'compassOptions')
  options.ariaLabel='旅人捷徑';shortcuts=new Map()
  function add(id,name,key,go,extra=false){
   const action=()=>{leave();go()}
   shortcuts.set(key,action)
   if(extra!==second)return
   const b=button(options,'',action)
   glyph(b,id)
   node('b',b,name)
   if(!touchMode()&&!usingPad)node('kbd',b,key)
   b.dataset.travel=key
  }
  add('bag',town?'旅裝':'背包','B',()=>{
   if(fight)openModal('backpack')
   else if(TrailUI.active())TrailUI.pack()
   else showBag(true)
  })
  add('map','地圖','M',()=>TownGuide.open())
  if(town)add('group','公會','Y',()=>GuildHall.open())
  if(!fight&&(town?Spring.ready():run.haul?.length))add(town?'fountain':'chest',town?'收藏':'收穫','I',()=>Spring.open(),!town)
  if(!town&&!fight)add('chart','戰報','T',()=>openModal('stats'))
  if(!town)add('house','回城','P',()=>openModal('returnTrip'))
  if(town||fight||Duet.mode)add('link',Duet.mode?'旅伴':'雙人同行','O',()=>Pairing.open())
  add('gear','設定','H',()=>openModal('guide'))
  if(!fight){
   add('skills','流派','Shift+H',Road.menu,true)
   if(town)add('house','旅人小屋','J',Lodge.open,true)
   if(Voyage.ready('stars'))add('skills','天賦','N',()=>visitSky(),true)
   if(Voyage.ready('craft'))add('book','合成','C',()=>openBook(),true)
   if(Voyage.ready('lab'))add('hammer','試裝','L',()=>enterLab(),true)
   if(town&&(profile.shards||0)!==31)add('mail',Town.tracking?'停止帶路':'遺失的信','U',Town.toggleMail,true)
   const leaf=button(options,'',more,'turnLeaf',second?'back':'next')
   node('b',leaf,second?'返回':'更多')
  }
  const ft=node('footer',page)
  if(!town)node('small',ft,'生命 '+Math.ceil(hero.hp)+' / '+hero.max)
  else if(pausedJourney)node('small',ft,Atlas.chapters[pausedJourney.journey.chapter].name+'　'+Dungeons.label(pausedJourney.wave,pausedJourney))
  else node('small',ft,terrain.book.name)
  button(ft,fight||unclaimed?'繼續':town?pausedJourney?'續程':'啟程':'下一區',()=>{
   leave();if(!fight&&!unclaimed)start()
  },'green','next')
 }
 function sync(){
  const active=prefs.minimal&&!lab&&!trial&&!showingPanel()&&!modal&&(atCamp()||phase==='fight')
  badge.hidden=!active;badge.classList.toggle('notched',active)
  if(active){
   badge.ariaLabel=title()+'選單'
   for(const n of ['help','pause','mix','toggle','worldMap','wave'])$(n).hidden=true
   if(atCamp())$('head').hidden=true
  }
  if(prefs.minimal)$('wave').hidden=true
  page.hidden=modal!=='compass'
  if(!page.hidden)show()
 }
 function hotkey(e){
  const key=(e.shiftKey?'Shift+':'')+e.code.slice(3)
  const go=shortcuts.get(key)
  if(go&&!e.repeat){e.preventDefault();go()}
  else if(e.code==='ArrowRight'&&!second&&phase!=='fight'||e.code==='ArrowLeft'&&second){e.preventDefault();more()}
 }
 function hud(){return prefs.minimal&&!lab&&!trial?0:1}
 function frame(){if(initialized&&!modal)Wander.frame()}
 return {sync,show,open,hotkey,hud,frame,back(){if(second)more();else leave()}}
})()
