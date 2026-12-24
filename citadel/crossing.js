'use strict'
// Opening patrols and the scarlet guardian. All positions use combat units.
// The leg and the enemies hold the timers, so resuming cannot repeat a wave.
const Crossing=(()=>{
 const opening=()=>!lab&&Techniques.enabled()&&journey.chapter===0&&Dungeons.size()===4&&wave<=4
 // The same beats, warning times and rewards for new and returning players.
 // The first clearing stays quiet. Each later room reuses a tell from the last.
 const grove={
  pairs:[0,0,2,3],breath:[0,0,1.95,1.76],patrolLife:[1,1,1.15,1.18],guardianLife:3.15,escortHeal:12,restFloor:.82,
  watch:1.5,wind:1,lock:.35,swing:.85,fire:1.32,fireFast:1.20,
  radius:104,damage:21,rest:.90,cadence:4.10,fastCadence:3.38
 }
 const reversed=()=>!!(profile.completed&1)&&Adventure8.dice(702)()<.5
 function gateway(){
  if(!opening())return false
  stageStats.gate={lines:0,rush:0,evaded:0,wall:0,sweeps:0,breaks:0,burst:0}
  leg.patrol=0
  if(wave===1){
   line('pair')
   spawn=2.1
  }else if(wave===2){
   const reverse=reversed()
   leg.lines15=reverse?['rear','front']:['front','rear']
   line(leg.lines15[0])
   spawn=2.5
  }else if(wave===3){
   line('vanguard')
   spawn=2.85
  }else{
   spawnEnemy(true)
   const m=landings.at(-1)?.enemy
   if(m){
    m.guardian15=true;m.watch15=grove.watch;m.sprint=0;m.cast=99
    m.nextSeal=elapsedFight+grove.cadence
    m.next15='rush'
   }
   leg.reserve15=Math.min(2,remaining)
   spawn=3.8
  }
  return true
 }
 function spot(origin,d,a,b){
  const q={x:origin.x+a*d.x-b*d.y,y:origin.y+a*d.y+b*d.x}
  constrain(q)
  if(dist(q,hero)<99||!walkmap.canWalk(q.x/METRE,q.y/METRE,.48)||!clearShot(origin,q,.28))return spawnPoint()
  return q
 }
 function line(kind){
  const p=toGame(destination()),v=direction(p.x-hero.x,p.y-hero.y)
  const group=Vanguard.group(kind)
  stageStats.gate.lines++
  for(const [a,b,type] of group){
   if(!remaining)break
   const q=spot(hero,v,a,b)
   spawnEnemy(false,q.x,q.y,false,type)
   const m=landings.at(-1).enemy
   m.line15=kind
   if(kind==='vanguard'){
    m.elite=true;m.hp=m.max=Math.round(m.max*1.85)
    m.sprint=.15;m.chargeLesson=true;m.cast=99
   }
   if(kind==='front'&&type===3){
    m.preview=true;m.hp=m.max=Math.round(m.max*1.72)
   }
   if(kind==='flanks'){
    const a=landings.at(-1)
    a.warning=.95
    a.entry15=castSpot(m,{x:v.x,y:v.y},123)
   }
   if(kind==='rear'&&type===10){m.stand15=1.15;m.cast=1.18}
  }
 }
 function reinforce(){
  if(!opening())return false
  if(leg.lines15&&stageStats.gate.lines<2){
   if(mobs.length+landings.length>1){spawn=.28;return true}
   line(leg.lines15[1]);spawn=2.38;return true
  }
  // Swap a few isolated spawns for predictable, avoidable formations.
  // Draw from the existing budget. Never wait behind a surviving scout.
  if(!Number.isInteger(leg.patrol))leg.patrol=0 // Resumed from a previous edition.
  if(leg.patrol<grove.pairs[wave]&&remaining>=3&&remaining<=(wave===2?12:20)-leg.patrol*6&&mobs.length+landings.length<=3){
   const kind=wave===2?(leg.patrol?'rear':'front'):['flanks','front','rear'][leg.patrol]
   leg.patrol++;line(kind);spawn=grove.breath[wave];return true
  }
  if(wave===4){
   const m=mobs.find(o=>o.guardian15)||landings.find(o=>o.enemy.guardian15)?.enemy
   if(!m||m.hp<=0){leg.reserve15=0;remaining=0;return true}
   if(leg.reserve15&&m.hp<=m.max*.5){leg.reserve15=0;line('flanks');spawn=2.7;return true}
   if(remaining<=leg.reserve15||mobs.length+landings.length>3){spawn=.22;return true}
   spawnEnemy(false,undefined,undefined,false,enemyIndex%4===0?10:2);spawn=1.18;return true
  }
  return false
 }
 function pillars(a){
  if(!opening()||wave<3)return
  const p=toGame(destination()),d=direction(p.x-hero.x,p.y-hero.y)
  a.nodes=[-1,1].map(sign=>{
   const o=spot(p,d,-115,sign*150)
   return {...o,r:42,cool:0,low:true}
  })
 }
 function posture(m,amount=1){
  if(!m.guardian15||m.hp<=0||m.rest15>elapsedFight)return
  m.chip15=elapsedFight
  m.cracks15=(m.cracks15||0)+amount
  if(m.cracks15<3){sparkle(m.x,m.y-61,'#ffda81',3);return}
  m.cracks15=0;m.breakUntil=elapsedFight+1.65;m.rest15=elapsedFight+6
  m.stun=Math.max(m.stun,1.65);m.wind=m.flow=m.charge=null
  m.open15=m.breakUntil;m.chase15=0;m.sealUntil=0;m.chant=0
  m.nextSeal=Math.max(m.nextSeal||0,m.open15+1.5)
  hazards=hazards.filter(a=>a.m!==m)
  droplets=droplets.filter(p=>p.m!==m)
  stageStats.gate.breaks++
  effect('combo',m.x,m.y-127,.78,{str:'破防',color:'#ffe763'});sound('stagger')
 }
 function aim(m){
  const h=Duet.aim(m)
  const start=loc(m),d=direction(h.x-m.x,h.y-m.y)
  const end=castSpot(start,d,Math.min(m.guardian15?371:279,dist(m,h)+80))
  return {start,end,aim:d}
 }
 function lock(m,c){
  if(!c.lesson||c.locked)return
  Object.assign(c,aim(m))
  if(c.t>=c.wind-grove.lock){
   c.locked=true
   if(prefs.motion){
    sparkle(m.x,m.y-60,'#ffc465',3)
    for(const side of [-1,1])dust(m.x-c.aim.x*21+c.aim.y*side*14,m.y-c.aim.y*21-c.aim.x*side*14)
   }
   sound('snap',m.x)
  }
 }
 function wall(m){
  if(!m.guardian15&&!m.chargeLesson)return
  stageStats.gate.wall++
  m.stun=1.6;m.next15='sweep';m.open15=elapsedFight+1.6
  posture(m)
 }
 function recover(m,seconds){
  m.cool=seconds;m.stun=Math.max(m.stun,seconds);m.open15=Math.max(m.open15||0,elapsedFight+seconds)
 }
 function seal(m,h){
  // Lock once to the ground. The guardian stands still during the read,
  // then exposes its guard. No invisible follow-up or tracking during rolls.
  const [tone,rim,color]=Seasons.palette.flame
  const life=m.enraged?grove.fireFast:grove.fire
  const mark={m,el:'flame',ice:false,tone,rim,color,t:0,life,inner:0,damage:grove.damage,r:grove.radius}
  hazards.push({...mark,...loc(h)})
  if(m.enraged){
   const v=direction(h.x-m.x,h.y-m.y)
   for(const sign of [-1,1]){
    const x=h.x+sign*155*v.x,y=h.y+sign*155*v.y
    if(walkmap.canWalk(x/METRE,y/METRE,.15))hazards.push({...mark,x,y,r:83})
   }
  }
  m.chant=life;m.sealUntil=elapsedFight+life;m.nextSeal=elapsedFight+(m.enraged?grove.fastCadence:grove.cadence)
  stageStats.gate.seals=(stageStats.gate.seals||0)+1
  sound('alert',m.x)
 }
 function guard(m,dt){
  const h=Duet.aim(m)
  if(m.stand15>0){m.stand15-=dt;return true}
  if(m.chargeLesson&&!m.taught15&&!m.charge&&!m.wind){
   if(dist(m,h)>112&&dist(m,h)<294&&clearShot(m,h,.3)){
    m.taught15=true;startRush(m);return true
   }
  }
  if(!m.guardian15)return false
  if(!Number.isFinite(m.nextSeal))m.nextSeal=elapsedFight+grove.cadence
  if(m.watch15>0){m.watch15-=dt;return true}
  if(!m.enraged&&m.hp<=m.max*.5){
   m.enraged=true;spawn=0
   m.nextSeal=Math.max(m.nextSeal||0,elapsedFight+1.25)
   sparkle(m.x,m.y-72,'#ff8c42',11)
  }
  if(m.sealUntil){
   if(m.sealUntil>elapsedFight)return true
   m.sealUntil=0;recover(m,grove.rest);m.next15='rush';return true
  }
  if(m.charge){moveRush(m,dt);return true}
  if(m.wind){
   if((m.wind.left-=dt)<=0){
    const a=m.wind.aim,r=dist(m,h)
    m.wind=null
    if(r<touchRange(m)+16&&clearShot(m,h,.13)&&(h.x-m.x)*a.x+(h.y-m.y)*a.y>=r*Math.cos(1.18)){
     if(h!==hero)Duet.hurt(m)
     else if(attackPlayer(m)==='perfect')posture(m)
    }else stageStats.gate.evaded++
    recover(m,1.2);m.next15='rush'
   }
   return true
  }
  const r=dist(m,h)||1
  if(elapsedFight>=m.nextSeal&&m.cool<=0&&r<470&&clearShot(m,h,.14)&&!hazards.some(a=>a.t<a.life&&a.m!==m)){
   seal(m,h);return true
  }
  if(r<=touchRange(m)&&m.cool<=0){
   m.visible15=null;m.swing15=grove.swing;m.wind={left:grove.swing,duration:grove.swing,pair:h!==hero,aim:direction(h.x-m.x,h.y-m.y)}
   stageStats.gate.sweeps++
  }else if(r>112&&r<380&&m.cool<=0&&(m.next15==='rush'||m.chase15>1.8)&&clearShot(m,h,.3)){
   m.chase15=0;startRush(m)
  }else if(r>touchRange(m)){
   m.chase15=(m.chase15||0)+dt;m.walk=(m.walk+dt*17)%12
   walkEnemy(m,h,dt*80*(m.slow>0?1-Math.min(.33,m.rate):1)/r,r)
   constrain(m)
  }
  return true
 }
 function stagger(m,e){
  if(!m.guardian15||!e?.charge||!e.main||e.counted15||!(m.open15>elapsedFight))return
  e.counted15=true;posture(m)
 }
 function finish(m){
  if(!m.guardian15)return
  remaining=0
  leg.reserve15=0
  hazards=[];droplets=[];landings=[]
  // The escort retreats. No credit, coin or secondary on-kill reaction.
  for(const o of mobs){
   o.wind=o.charge=o.draw=o.flow=null
   if(o===m||o.hp<=0)continue
   if(prefs.motion)effect('vanish',o.x,o.y,.26,{body:o})
   o.hp=0
  }
  mobs=[]
  if(hero.steps15)hero.steps15.queue=[]
  hero.inv=Math.max(hero.inv,1.1)
 }
 return {grove,opening,reversed,gateway,reinforce,pillars,posture,lock,wall,recover,guard,stagger,finish}
})()
