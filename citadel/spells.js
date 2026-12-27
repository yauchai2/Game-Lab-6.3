'use strict'
// Timers advance with the simulation. Pausing freezes delayed spells, including echoes.
const magicColors={
 G01:'#ff741f',G02:'#ff7024',G03:'#50caff',G04:'#b264ff',G05:'#33f5da',G06:'#ff5896',
 G07:'#59b9ff',G08:'#81ec32',G09:'#aee027',G10:'#419aff',G11:'#4bddff',G12:'#90fcff'
}
function later(delay,fn){tasks.push({delay,fn})}
// Ward points are consumed oldest first. Only reserve a claim for points
// a spell actually added. Passive, terrain and starting points leave gaps.
// Field checkpoints preserve each claim's reference to the skill record.
function trackWard(from,source){
 if(!hero.wards15||!source||hero.shield<=from)return
 const prev=hero.wards15.at(-1)
 if(prev?.source===source&&prev.end===from)prev.end=hero.shield
 else hero.wards15.push({from,end:hero.shield,source})
}
function useWard(n){
 if(!n)return
 const h=hero
 if(h.wards15){
  for(const q of h.wards15){
   q.source.absorbed+=Math.max(0,Math.min(n,q.end)-q.from)
   q.from=Math.max(0,q.from-n);q.end-=n
  }
  h.wards15=h.wards15.filter(q=>q.end>0)
 }else if(h.shieldFrom)h.shieldFrom.absorbed+=n
 h.shield=Math.max(0,h.shield-n)
}
function spellWard(amount,time,s){
 const from=hero.shield
 schoolShield(amount,time,s);trackWard(from,s)
}
function grantShield(value,life,source=null,stack=false){
 if(hero.wards15&&!stack)hero.wards15=[]
 const from=stack?hero.shield:0
 hero.shieldFrom=source
 hero.shield=hero.shieldMax=value;hero.guard=life
 trackWard(from,source)
 if(source?.i?.id==='G07')SpellStage.elements.wardStart()
 else sparkle(hero.x,hero.y-55,'#85eaff',14)
}
function expireShield(h){
 if(h.shield>0&&h.shieldFrom?.i?.id==='G07')SpellStage.elements.wardEnd()
 h.shield=0;h.shieldFrom=null
 if(h.wards15?.length)h.wards15=[]
}
function extendShield(amount,life){grantShield(hero.shield+amount,life,null,true)}
function healPlayer(value,s){
 if(hero.hp>=hero.max)return 0
 if(!hero.firstHeal){value+=count('R03')*12;hero.firstHeal=true}
 const actual=gainHealth(value)
 stageStats.healed+=actual
 if(s)s.healed+=actual
 effect('text',hero.x,hero.y-80,.75,{str:'+'+Math.round(actual),color:'#65df46'})
 return actual
}
function related(s){
 return s.pair&&skills.find(other=>other.i.uid===s.i.mate)
}
function proc(s,pos){
 stageStats.combos++;Chronicle.observe(s.pair)
 const name=skillPairs.find(p=>p.key===s.pair)?.name
 if(elapsedFight-(s.notice??-3)>1.2){
  s.notice=elapsedFight
  effect('combo',pos.x,Math.max(131,pos.y-116),1.08,{str:name,color:'#ffac28'})
  sparkle(pos.x,pos.y-40,'#ffd460',14);sound('skill')
 }
}
function inZone(p,s){
 return fieldCenters(s).some(z=>dist(p,z.center)<=z.r)
}
function burst(s,p,r,v,color,visual=true){
 if(visual)effect('burst',p.x,p.y,.42,{r,color})
 for(const m of nearest(p))if(dist(p,m)<=r)hit(m,v,color,s.slow,s)
}
function fieldCenters(s){
 return s?.zones?.filter(z=>z.life>0)||[]
}
// Track a moving target up to the same instant that the impact is simulated.
// The last few frames fade at the impact position, including after a kill.
function missile(from,m,color,style,onImpact){
 const tx=m.x,ty=m.y-37
 const flight=bound(Math.hypot(tx-from.x,ty-from.y)/1250,.085,.24)
 const trail={type:'missile',x:from.x,y:from.y,t:0,life:flight+.09,flight,lock:m,tx,ty,style,color,lift:m===hero?38:style==='star'?50:style==='G03'?42:31}
 fx.push(trail)
 later(flight,()=>{
  trail.tx=m.x;trail.ty=m.y-37;trail.lock=null
  onImpact()
 })
}
function shot(s,m,scale,context){
 const id=s.i.id,color=magicColors[id],mate=related(s)
 if(m.hp<=0)return
 elementAt(id,m,51,s)
 hit(m,s.v*scale,color,s.slow,s)
 schoolContact(s,m,scale)
 if(!mate)return
 if(id==='G01'&&inZone(m,mate)&&!context.used&&elapsedFight>=(s.nextCombo||0)){
  s.nextCombo=elapsedFight+1;context.used=true;proc(s,m)
  burst(s,m,1.5*47,30,'#ff8422')
 }
 if(id==='G03'&&inZone(m,mate)&&m.immune<=0&&!context.used){
  context.used=true;m.frozen=.8;m.immune=4;proc(s,m)
 }
 if(id==='G04'&&mate.i.id==='G02'&&inZone(m,mate)&&!context.used){
  context.used=true;proc(s,m);burst(s,m,1.8*47,48,'#bd7dfe')
 }
 if(id==='G04'&&mate.i.id==='G11'&&m.wet>0&&!context.used){
  context.used=true;context.extra=1;proc(s,m)
 }
}
function pulse(s,center,scale=1,r=s.r,lane=0,beat=0){
 const id=s.i.id,mate=related(s),color=magicColors[id]
 elementAt(id,center,r,s)
 classPulse(s,center,r)
 if(id==='G05'&&hero.paths.zephyr){
  let caught=false
  for(const m of nearest(center)){
   const d=dist(m,center)
   if(m.k===3||d>r+1.5*47||d<18)continue
   const f=Math.min(1,78/d)
   m.x+=(center.x-m.x)*f;m.y+=(center.y-m.y)*f;constrain(m);caught=true
  }
  if(caught){effect('pull',center.x,center.y,.46,{r:r+70});procPath('zephyr',center)}
 }
 if(id==='G12')SpellStage.area.frost(center,r,scale,lane,beat)
 else if(id==='G02'||id==='G05'||id==='G11')SpellStage.elements.pulse(id,center,r,scale,lane,beat)
 else if(s.t&&prefs.motion&&!['G14','G20','G23','G26'].includes(id))effect('fieldPulse',center.x,center.y,.62,{r,color})
 for(const m of nearest(center)){
  if(dist(m,center)>r)continue
  hit(m,s.v*scale,color,s.slow,s)
  if(id==='G11'){
   if(mate||hero.paths.tide)m.wet=3
   if(hero.paths.tide)hero.undertow=3
   const d=dist(center,m)||1,x=m.x,y=m.y
   m.x+=(m.x-center.x)*47/d;m.y+=(m.y-center.y)*47/d;constrain(m)
   SpellStage.elements.push(m,x,y,d/r,scale)
  }
 }
 if(id==='G06'&&inZone(center,mate)){
  proc(s,center)
  for(let j=0;j<4;j++){
   const a=elapsedFight+j*PI/2
   const z=fieldCenters(mate).find(z=>dist(center,z.center)<=z.r)
   const star={x:z.center.x+Math.cos(a)*z.r,y:z.center.y+Math.sin(a)*z.r}
   const target=nearest(star)[0]
   if(!target)break
   missile({x:star.x,y:star.y-50},target,'#ffca65','star',()=>hit(target,15,'#ffca65',0,s))
  }
 }
}
function allies(){
 return skills.flatMap(s=>s.zone?.pets||[]).filter(p=>p.hp>0)
}
function canHeal(s){
 const other=related(s)
 return hero.hp<hero.max||allies().some(p=>p.hp<p.max&&dist(p,hero)<=s.r)||
  other&&hero.guard>0&&hero.shield>0&&hero.shield<hero.shieldMax
}
function magic(s,scale=1,anchor,context={used:false},a=manualAim()){
 const id=s.i.id,mate=related(s),color=magicColors[id]
 if(classAbilities[id]&&specialCast(s,scale,anchor,context,a))return
 if(id==='G07'){grantShield(s.v,s.t,s);return}
 if(id==='G08'){
  const remainder=Math.max(0,hero.hp+s.v-hero.max)
  const healed=[]
  if(healPlayer(s.v,s)>0)healed.push(hero)
  for(const pet of allies())if(dist(pet,hero)<=s.r){
   const before=pet.hp
   pet.hp=Math.min(pet.max,pet.hp+s.v)
   if(pet.hp>before)healed.push(pet)
  }
  if(mate&&remainder>0&&hero.guard>0&&hero.shield>0&&hero.shield<hero.shieldMax){
   const n=Math.min(remainder,20,hero.shieldMax-hero.shield)
   const from=hero.shield
   hero.shield+=n;trackWard(from,s);proc(s,hero)
  }
  SpellStage.elements.mend(healed,s.r,scale);return
 }
 if(s.n){
  const giant=s.form==='T06',max=(id==='G10'?65:24)*(giant?s.n:1)
  s.zone={life:s.t,tick:0,color,pets:Array.from({length:giant?1:s.n},(_,j)=>({x:hero.x,y:hero.y,hp:max,max,born:elapsed+j*.048,flap:j*3,reach:0,hit:0,a:j*TAU/s.n+(id==='G10'?PI/2:0),id,giant}))}
  if(id==='G10'&&mate){
   const buds=skills.filter(x=>x.i===mate.i&&x.zone?.pets.some(p=>p.hp>0))
   if(buds.length){for(const bud of buds)bud.frenzy=elapsedFight+4;proc(s,hero)}
  }
  return
 }
 if(id==='G06'){
  const mark=anchor||targetAt(a)
  const delay=.55
  const flight=SpellStage.area.meteor(mark,s.r,delay,scale)
  later(delay,()=>{
   pulse(s,mark,scale)
   SpellStage.area.crash(mark,s.r,scale,flight)
   impact(1)
  })
  return
 }
 if(s.r){
  if(s.form==='T04'){
   const start={x:hero.x,y:hero.y},end={x:start.x+a.x*172,y:start.y+a.y*172}
   stopAtWall(start,end);constrain(end)
   if(scale===1){
    hero.glide={start,end,t:0};hero.inv=Math.max(hero.inv,.24)
    context.path={start,end};sound('dash')
   }
   for(let k=0;k<4;k++){
    const o=context.path||{start,end},f=k/3
    const center={x:o.start.x*(1-f)+o.end.x*f,y:o.start.y*(1-f)+o.end.y*f}
    later(.06*k,()=>areaSpell(s,center,scale*.55,s.r*.6,color,scale===1,k))
   }
   return
  }
  const center=anchor||(['G02','G14','G20','G23'].includes(id)?targetAt(a):id==='G26'?loc(hero):hero)
  areaSpell(s,center,scale,s.r,color,scale===1)
  return
 }
 shoot(s,scale,context,a)
}
function areaSpell(s,center,scale,r,color,persistent,lane=0){
 if(s.t&&persistent){
  // Recasts refresh overlapping copies. The four simultaneous trail marks
  // occupy separate lanes so they can overlap on one slide.
  s.zones=s.zones.filter(z=>z.lane!==lane||dist(z.center,center)>r+z.r)
  s.zones.push({life:s.t,tick:1,color,center,r,scale,lane})
 }
 else if(!['G02','G05','G11','G12'].includes(s.i.id))burstVisual(center,r,color)
 pulse(s,center,scale,r,lane)
}
function burstVisual(p,r,color,motif='',beat=0){
 effect('burst',p.x,p.y,.45,{r,color,motif,beat,facing19:motif?hero.dir:undefined})
 sparkle(p.x,p.y-20,color,15,motif?0:15)
}
function cast(s,a=manualAim()){
 if(s.cd>0||s.mine)return
 let cd=s.c
 if(!hero.firstSpell&&active('A04'))cd*=1-Math.min(.8,.4*count('A04'))
 if(!hero.watch&&s.c>=5&&active('R06')){cd-=count('R06');hero.watch=true}
 s.cd=Math.max(.2,cd-(hero.quick15?1.5:0));hero.quick15=false;s.casts++;hero.firstSpell=true
 if(window.Tide?.flight())TideRelay.cast(s,a)
 Chronicle.cast(s)
 FirstSteps.mark('spell');FirstSteps.echo(s)
 const id=s.i.id
 Schools.cast()
 prepareMagic(s,a)
 if(id==='G04'&&hero.paths.storm)hero.charged=true
 if(s.form==='T09'){beginRay(s,typeof virtualAim==='object'&&virtualAim?virtualAim:a);return}
 if(['T03','T05'].includes(s.form)){
  s.mine={life:6,a,center:s.form==='T05'?hero:targetAt(a)}
  sound('socket',s.mine.center.x);sparkle(s.mine.center.x,s.mine.center.y-30,magicColors[id])
  return
 }
 const center=['G06','G02','G14','G20','G23','G24'].includes(id)?targetAt(a):null
 unleash(s,center,a)
}
function unleash(s,center,a){
 const context={used:false}
 if(hero.paths.spring&&s.i.id==='G08'){
  hero.bloom={p:{x:hero.x,y:hero.y},s,life:4,tick:1}
  procPath('spring',hero)
 }
 if(hero.paths.aurora&&hero.cometUntil>elapsedFight&&tagged(s.i,'奧術')){
  const star=targetAt(a)
  procPath('aurora',star)
  effect('meteor',star.x,star.y,.46,{r:78,color:'#ffcf45'})
  later(.46,()=>burst(s,star,78,66,'#ffcf45'))
 }
 SpellSound.release(s.i.id,hero.x)
 magic(s,1,center,context,a)
 if(s.echo)later(.4,()=>magic(s,.4,center,context,a))
}
function detonate(s,perfect=false){
 if(!s.mine)return
 const {a,center}=s.mine;s.mine=null
 if(s.form==='T05'){
  unleash(s,null,a)
  burst(s,hero,155,s.v*(perfect?2:1),'#8afdcf')
 }else unleash(s,center,a)
}
function tickZone(s,dt){
 if(s.mine&&(s.mine.life-=dt)<=0){sparkle(s.mine.center.x,s.mine.center.y,magicColors[s.i.id],5);s.mine=null}
 for(const z of s.zones){
  z.life-=dt;z.tick-=dt
  if(!z.lane&&z.life<=.00001){
   if(s.i.id==='G12')sound('iceClose',z.center.x)
   if(s.i.id==='G02'||s.i.id==='G05')SpellStage.elements.fade(s.i.id,z.center,z.r)
  }
  if(z.life>.00001&&z.tick<=.00001){z.tick+=1;pulse(s,z.center,z.scale,z.r,z.lane,Math.round(s.t-z.life))}
 }
 s.zones=s.zones.filter(z=>z.life>.00001)
 const z=s.zone
 if(!z)return
 z.life-=dt;z.tick-=dt
 if(z.life<.00001){s.zone=null;return}
 for(const pet of z.pets){
  pet.flap+=dt*(pet.giant?16:19);pet.reach-=dt;pet.hit-=dt
  const radius=pet.id==='G09'?83:63
  if(pet.giant){
   const a=vector(hero.dir)
   pet.x+=dt*10*(hero.x+a.x*61-pet.x);pet.y+=dt*10*(hero.y+a.y*61-pet.y)
  }else{
   pet.a+=dt*(pet.id==='G09'?1.7:-1.45)
   pet.x=hero.x+Math.cos(pet.a)*radius;pet.y=hero.y+Math.sin(pet.a)*radius*.76
  }
  stopAtWall(hero,pet,.18)
 }
 if(z.tick>.00001)return
 z.tick+=s.frenzy>elapsedFight?.8:1
 for(const pet of z.pets){
  if(pet.hp<=0||pet.giant)continue
  const m=nearest(pet).find(m=>dist(pet,m)<375&&clearShot(pet,m,.1))
  pet.target=m
  if(m){pet.reach=.16;missile({x:pet.x,y:pet.y-31},m,z.color,pet.id,()=>hit(m,s.v,z.color,0,s))}
 }
}
function updateSkills(dt){
 tickRay(dt)
 if(hero.bloom){
  const b=hero.bloom
  b.life-=dt;b.tick-=dt
  if(b.tick<=.00001){
   b.tick+=1
   if(dist(hero,b.p)<=106)healPlayer(6,b.s)
   for(const pet of allies())if(dist(pet,b.p)<=106)pet.hp=Math.min(pet.hp+6,pet.max)
   effect('fieldPulse',b.p.x,b.p.y,.65,{r:106,color:'#a5fa68'})
  }
  if(b.life<=.00001)hero.bloom=null
 }
 const ready=[]
 for(const item of tasks){item.delay-=dt;if(item.delay<=.00001)ready.push(item)}
 tasks=tasks.filter(i=>i.delay>.00001)
 for(const item of ready)item.fn()
 for(const s of skills){
  const cool=s.cd
  s.cd=Math.max(0,s.cd-dt);s.warn=Math.max(0,(s.warn||0)-dt)
  if(cool>0&&s.cd<=0)s.bright=.38
  s.bright=Math.max(0,(s.bright||0)-dt)
  tickZone(s,dt)
 }
 if(hero.glide){
  const g=hero.glide,t=Math.min(1,(g.t+=dt)/.18)
  hero.x=g.start.x+(g.end.x-g.start.x)*t;hero.y=g.start.y+(g.end.y-g.start.y)*t
  if(t>=1)hero.glide=null
 }
 updateBolts(dt)
}
