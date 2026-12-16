'use strict'
// Teach by doing, not by elapsed account time. Resolve one cue at a time.
// Input flags only advance on a completed action and persist with the party.
const FirstSteps=(()=>{
 const flags={walk:1,sprint:2,attack:4,spell:8,roll:16,burst:32,join:64,loot:128,guard:256,forge:512}
 const mark=k=>{
  if(!lab&&!trial&&profile.clears<6)profile.lessonBits=(profile.lessonBits||0)|flags[k]
 }
 const done=k=>!!(profile.lessonBits&flags[k])
 const enabled=()=>prefs.tips&&!lab&&!trial&&profile.clears<5
 const opening=()=>!lab&&!trial&&profile.clears===0&&wave===1
 const controls=(desktop,touch,pad)=>usingPad?pad:touchMode()?touch:desktop
 const el=$('lesson')
 let last='',since=0,seen=0,cityAt=0,chapter=null,quiet=0,roadAt=null
 function show(cue,key,copy){
  const all=cue+'|'+key+'|'+copy
  if(all===last&&!el.hidden)return
  if(!cue){
   if(!last)return
   if(!el.hidden){
    if(prefs.motion)el.animate([{opacity:1},{opacity:0}],{duration:180,fill:'forwards'}).onfinish=()=>{if(!last)el.hidden=true}
    else el.hidden=true
   }
   last=''
   return
  }
  if(!el.hidden&&last&&elapsed-since<1.42&&cue!=='roll'&&cue!=='burst'&&cue!=='spring')return
  last=all;since=elapsed;el.hidden=false;el.dataset.cue=cue
  for(const animation of el.getAnimations())animation.cancel()
  el.replaceChildren()
  if(key)node('kbd',el,key)
  node('span',el,copy)
  if(prefs.motion)el.animate([{opacity:0,translate:'0 6px'},{opacity:1,translate:'0 0'}],{duration:244})
 }
 function hide(){
  last='';el.hidden=true
  for(const a of el.getAnimations())a.cancel()
 }
 function start(){
  chapter=journey
  seen=0;quiet=0;cityAt=0;roadAt=null
  hide()
 }
 // The opening scout stops within reach. The player can take a first swing
 // without reading under attack, or simply run past to meet the full patrol.
 function waiting(m,r){
  return m.greeter&&opening()&&!leg.active&&!stageStats.damage&&!done('attack')&&
   r<=86&&Math.hypot(hero.x/METRE-leg.start.x,hero.y/METRE-leg.start.z)<6.3
 }
 function route(){
  if(!leg.guide||leg.active&&!leg.guide.site||leg.danger||clearing)return null
  const p=toMetres(hero),q=leg.guide
  const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz)
  if(d<.9)return null
  const r=Math.min(d,2.81+.29*Math.sin(world3D.clock*2.1))/d
  return {x:p.x+dx*r,z:p.z+dz*r,h:1.16,mode:'road'}
 }
 function city(p){
  const wish=Spring.ready()&&Relics.balance()>=Relics.price&&!Relics.read(profile).kept.length&&Relics.pool().length
  if(!cityAt)cityAt=elapsed||.001
  const t=elapsed-cityAt
  if(wish&&t<11){
   show('spring',controls('I','廣場噴泉','選單'),'琥珀足夠了，去許願池選一件旅裝')
   const f=CityMap.source
   return {x:f.x,z:f.z,h:2.94,mode:'spring'}
  }
  if(profile.clears!==0||t>12){show();return null}
  if(Math.hypot(p.x-CityMap.spawn.x,p.z-CityMap.spawn.z)>.55)mark('walk')
  if(!done('walk')&&t<6.2)show('walk',controls('WASD','點地面','左搖桿'),controls('移動　·　點選同伴更換角色','移動，點同伴換角色','移動　·　A 與同伴互動'))
  else if(t<10&&!done('sprint'))show('townRun',controls('按住空白鍵','點拱門','按住 RT'),controls('奔跑，往拱門啟程','帶上旅裝出發','奔跑　·　RB 啟程'))
  else show()
  if(t<9&&!done('walk'))return {x:p.x+1.44,z:p.z-.38,h:1.61,mode:'town'}
  return null
 }
 function combat(){
  const foes=mobs.filter(m=>m.hp>0&&!m.crystal)
  const closest=foes.reduce((n,m)=>Math.min(n,dist(m,hero)),Infinity)
  const h=hero
  const step=Math.hypot(hero.x/METRE-leg.start.x,hero.y/METRE-leg.start.z)
  if(step>.87)mark('walk')
  if(closest<345&&!seen)seen=elapsed
  if(!roadAt||dist(hero,roadAt)>.26*METRE||foes.length){roadAt=loc(hero);quiet=elapsed}
  if(profile.clears>1&&done('roll')&&done('spell')&&done('burst')){show();return}
  if(!done('attack')&&closest<332){
   const far=closest>133&&!['mage','ranger'].includes(job)&&!['buckler','stars'].includes(discipline().id)
   show('attack',controls('左鍵',discipline().name,'按住 X'),far?controls('接近敵人，再按住連擊','靠近敵人再出招','右搖桿瞄準，靠近再攻擊'):controls('指向敵人，按住連擊','拖向敵人連擊','右搖桿瞄準連擊'))
   return
  }
  if(!done('roll')&&h.dash<=0&&(foes.some(m=>m.wind&&dist(m,h)<120)||hazards.some(a=>exposed(h,a))||leg.active&&closest<197&&stageStats.kills>=2)){
   show('roll',controls('空白鍵','翻滾','A'),'避開攻擊，按住接續奔跑');return
  }
  if(!done('burst')&&run.radiance===maxEnergy&&foes.length){show('burst',controls('R','點頭像','按下右搖桿'),'接近敵人，釋放奧義');return}
  if(!done('spell')&&skills.length&&closest<355&&done('attack')&&elapsed-seen>2.2){
   const s=skills[skillSlot]||skills[0]
   show('spell',controls('右鍵','拖動技能','RT'),'瞄準施放「'+nameOf(s.i)+'」');return
  }
  if(!leg.active&&!foes.length&&profile.clears<2){
   if(!done('sprint')&&step>1.1)show('run',controls('按住 Shift','搖桿推到底','按住 A'),controls('直接奔跑，跟著引路鳥走','加速，跟著引路鳥走','翻滾後接續奔跑'))
   else if(step<1.5&&elapsedFight<2&&opening())show('road',controls('WASD','左側滑動','左搖桿'),'跟著引路鳥走')
   else if(leg.scouted&&elapsed-quiet>4.5&&elapsed-quiet<10)show('road',controls('M','羅盤','左搖桿'),controls('開啟旅圖，跟著引路鳥走到戰場','開啟旅圖，跟著引路鳥走到戰場','跟著引路鳥前進'))
   else show()
   return
  }
  if(!done('guard')&&profile.clears>=2&&foes.some(m=>m.draw||m.charge)&&stageStats.parries===0){
   show('guard',controls('L','按格擋','LT'),'攻擊到達前格擋，可反彈飛彈');return
  }
  show()
 }
 function frame(w,place=null){
  const valid=enabled()&&!showingPanel()&&!modal&&(atCamp()||phase==='fight')&&!clearing
  if(Stride.effort>=.91)mark('sprint')
  let target=null
  if(valid){
   if(place)target=city(place)
   else if(phase==='fight'&&chapter===journey){
    combat()
    if(profile.clears<2)target=route()
   }else show()
  }else if(!el.hidden)hide()
  if(place&&Town.tracking&&!modal&&!showingPanel()){
   if(!el.hidden)hide()
   target=Town.postRoute()
  }
  Postbird.paint(w,target,frameStep)
 }
 function hintShelf(){
  const b=deals[2]
  if(!b)return
  const guide=enabled()&&profile.clears===1&&phase==='shop'&&bagOpen&&!bought&&!modal&&
   !done('join')&&offers[2]?.[0]==='S'&&!selected&&!storeItem&&payable(2)<=gold
  b.classList.toggle('firstGem',!!guide)
 }
 function recap(box){
  if(!enabled())return
  const link=inventory.some(i=>support(i)&&inventory.some(g=>supports(i,g)))
  if(link)mark('join')
  if(done('join')&&link&&profile.clears===1){
   const g=inventory.find(g=>skill(g)&&inventory.some(i=>supports(i,g)))
   textLine(box,'已連接　·　下一波試試「'+nameOf(g)+'」','trailTip')
  }else if(!bought&&!done('join')&&profile.clears===1&&offers[2]?.[0]==='S'&&payable(2)<=gold){
   textLine(box,'試把「'+db[offers[2]].name+'」拖到技能旁的光點','trailTip')
  }else if(!done('loot')&&run.haul?.length&&profile.clears===1){
   textLine(box,'打開「戰利品」，把戒指放進背包','trailTip')
  }
 }
 function sync(){
  if(modal||!enabled()||showingPanel())hide()
  hintShelf()
 }
 return {mark,start,opening,waiting,frame,sync,recap,enabled}
})()

