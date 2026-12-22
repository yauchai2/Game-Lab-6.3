'use strict'
let bolts=[]
// Segment-to-circle intersections prevent tunnelling at low frame rates.
function along(p,a,b){
 const dx=b.x-a.x,dy=b.y-a.y,k=bound(((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1),0,1)
 return Math.hypot(p.x-a.x-k*dx,p.y-a.y-k*dy)
}
// Clip cast paths, not just the final position. The first pot or crate a
// projectile meets can shatter. Aiming is always read-only (stopAtWall).
function clipCast(from,p,margin=.13){
 if(!stopAtWall(from,p,margin))return false
 if(!trial&&!lab){
  const {x,z}=toMetres(p)
  for(const o of island.nearby(x,z)){
   if(o.prop&&!o.prop.broken&&o.tag!=='chest'&&Math.hypot(x-o.x,z-o.z)<o.r+margin+.225)crack(o.prop)
  }
 }
 return true
}
function relay(s,m,scale,context,passed){
 const color=magicColors[s.i.id]
 const chain=new Set(passed)
 let n=0
 while(m&&n<s.b+context.extra){
  const next=nearest(m).find(o=>o!==m&&!chain.has(o.uid)&&dist(o,m)<245&&clearShot(m,o,.1))
  if(!next)return
  if(s.i.id==='G04')SpellStage.link(m,next,n+1,scale)
  else effect('bolt',m.x,m.y-37,.23,{tx:next.x,ty:next.y-37,color})
  shot(s,next,scale,context);chain.add(next.uid);m=next;n++
 }
}
function shoot(s,scale,context,a){
 const id=s.i.id,color=magicColors[id],orbit=s.form==='T02',returns=s.form==='T01'||id==='G18'&&!s.form
 context.extra=0
 for(let j=0;j<s.p;j++){
  const angle=Math.atan2(a.y,a.x)+(orbit?j*TAU/s.p:(j-(s.p-1)/2)*.22)
  const x=hero.x,y=hero.y,vx=Math.cos(angle),vy=Math.sin(angle)
  const p={s,id,color,x,y,angle,vx,vy,orbit,returns,back:false,t:0,travel:0,scale,context,
   radius:bound(a.range,72,126),max:returns?bound(a.range,80,555):650,passed:new Set(),trail:[]}
  if(id==='G04'&&!orbit){
   const end={x:x+vx*563,y:y+vy*563}
   stopAtWall(hero,end,.12)
   const hitList=nearest().filter(m=>along(m,hero,end)<(m.k===3?62:39)&&clearShot(hero,m,.1))
   const first=hitList[0],to=first||end
   elementLine(id,hero,to,s)
   SpellStage.link(hero,to,0,scale,!!first)
   if(first){shot(s,first,scale,context);relay(s,first,scale,context,[first.uid])}
  }else{
   if(SpellStage.projectile(p))SpellStage.launch(p,j)
   bolts.push(p)
  }
 }
}
function updateBolts(dt){
 for(const p of bolts){
  const prev={x:p.x,y:p.y}
  p.t+=dt
  if(p.orbit){
   const k=p.angle+p.t*5.4,r=p.radius*Math.min(1,p.t*7,Math.max(0,(2.4-p.t)*5))
   const angle=k+Math.PI/2
   p.vx=Math.cos(angle);p.vy=Math.sin(angle)
   p.x=hero.x+Math.cos(k)*r;p.y=hero.y+Math.sin(k)*r
   clipCast(hero,p,.09)
   if(p.t>=2.4)p.done=true
  }else{
   if(p.back){
    const a=direction(hero.x-p.x,hero.y-p.y)
    p.vx=a.x;p.vy=a.y
   }
   if(p.arm==='crossbow'&&p.event?.follow15?.limit)p.max=p.event.follow15.limit
   const length=p.back?dist(hero,p):p.max-p.travel
   const step=Math.min(dt*(p.back?895:p.speed|| (p.id==='G03'?975:744)),length)
   p.x+=p.vx*step;p.y+=p.vy*step;p.travel+=step
   if(p.t>2)p.done=true
   if(clipCast(prev,p,p.moon?.18:.12)||length<=step){
    if(p.returns&&!p.back)p.turn=true
    else p.done=true
   }
  }
  if(SpellStage.projectile(p))SpellStage.track(p)
  p.trail.push(prev);if(p.trail.length>8)p.trail.shift()
  if(p.arm){if(!Techniques.move(p,prev))moveDart(p,prev);continue}
  if(p.moon){sweepMoon(p,prev);continue}
  if(p.done||p.id==='G03'&&pondAt(p)>=0||p.id==='G04'&&p.orbit)elementAt(p.id,p,37,p.s)
  if(!trial&&!lab&&p.id!=='G04')for(const t of island.trinkets)if(!t.broken&&t.key!=='chest'&&Math.abs(t.x*METRE-p.x)<39&&Math.abs(t.z*METRE-p.y)<39)crack(t)
  for(const m of nearest(prev)){
   if(p.passed.has(m.uid)||along(m,prev,p)>(m.k===3?53:32)||!clearShot(p.orbit?hero:prev,m,.075))continue
   p.passed.add(m.uid)
   if(p.back&&!p.golden){
    p.golden=true;p.color='#ffd66b';run.returns=(run.returns||0)+1
    if(!p.context.chimed){p.context.chimed=true;sound('focus',p.x)}
   }
   if(SpellStage.projectile(p))SpellStage.strike(p,m)
   const power=p.scale*(p.orbit?.78:p.back?.85:1)
   shot(p.s,m,power*(p.id==='G22'?1+Math.min(3,p.passed.size-1)*.15:1),p.context);relay(p.s,m,power,p.context,p.passed)
   if(p.orbit)later(.72,()=>p.passed.delete(m.uid))
   if(!p.orbit&&!p.returns&&!['G15','G22'].includes(p.id)){p.done=true;break}
  }
  if(p.turn){
   p.back=true;p.turn=false;p.passed.clear()
   sparkle(p.x,p.y-38,p.color,6);sound('turn',p.x)
  }
  if(p.done&&SpellStage.projectile(p))SpellStage.finish(p)
  if(p.done&&!p.orbit)sparkle(p.x,p.y-38,p.color,4)
 }
 bolts=bolts.filter(p=>!p.done)
}
function procPath(id,pos){
 const info=paths[id]
 if(!info||elapsedFight<(hero.notices[id]||0))return
 hero.notices[id]=elapsedFight+1.4
 effect('combo',pos.x,Math.max(98,pos.y-128),.78,{str:info[0],color:info[4]})
 stageStats.paths++;sound('path',pos.x)
}
function afterStrike(mode,power,d,victims,viaArm=false){
 const h=hero,from={x:h.x,y:h.y}
 if(mode==='heavy'&&victims.length)gainEnergy()
 if(anim.id==='D01'&&victims.length&&talent('focus'))for(const s of skills)s.cd=Math.max(0,s.cd-.65)
 for(const s of skills){
  if(s.form==='T03'&&s.mine)detonate(s)
  if(s.form==='T06'&&s.zone){
   const pet=s.zone.pets[0]
   if(pet.hp>0){
    const origin={x:h.x+d.x*96,y:h.y+d.y*96}
    stopAtWall(h,origin,.22);pet.x=origin.x;pet.y=origin.y;pet.reach=.24
    burst(s,origin,96,s.v*s.n*1.25*(s.frenzy>elapsedFight?1.25:1),magicColors[s.i.id])
   }
  }
 }
 if(!viaArm&&h.shade&&mode==='heavy'){
  effect('ghost',h.x,h.y,.63,{d,id:anim.id,dir:anim.dir,index:anim.index})
  later(.36,()=>{
   effect('reverse',from.x,from.y-40,.26,{angle:Math.atan2(d.y,d.x),reach:175,color:'#ff67c3'})
   sound('slash',from.x)
   for(const m of nearest(from))if(dist(from,m)<184&&clearShot(from,m,.09)&&(m.x-from.x)*d.x+(m.y-from.y)*d.y>0)hit(m,power*.7,'#fca2fb',0,null,'幻鋒')
  })
 }
 resolveElements(mode,victims)
 if(!viaArm&&h.paths.grove&&anim.id==='D01'&&allies().length){
  healPlayer(6);procPath('grove',h)
  for(const p of allies()){p.hp=Math.min(p.max,p.hp+6);p.x=h.x;p.y=h.y}
 }
 if(anim.id==='A03'&&h.paths.tide&&h.undertow>0){
  h.undertow=0;procPath('tide',h)
  for(const o of nearest())if(o.wet>0&&dist(h,o)<385&&o.k!==3){
   const v=direction(o.x-h.x,o.y-h.y)
   o.x=h.x+v.x*52;o.y=h.y+v.y*52;o.stun=.31;constrain(o)
  }
  effect('burst',h.x,h.y,.39,{r:175,color:paths.tide[4]})
 }
}
function afterRoll(){
 Techniques.roll()
 Schools.roll()
 if(job==='assassin'||job==='ranger')focusGain(2)
 const h=hero
 if(!trial&&h.fold&&h.rollStart)h.trace={...h.rollStart,expires:elapsedFight+1.2}
 if(h.inDanger&&!hazards.some(o=>exposed(h,o))){
  h.riposteUntil=elapsedFight+1.3
  effect('combo',h.x,h.y-95,.58,{str:'閃身反擊',color:'#8affed'});sound('evade',h.x)
  if(job==='warrior'){focusGain();extendShield(12,Math.max(h.guard,2.4))}
  if(Relics.has('rime'))extendShield(18,Math.max(h.guard,3))
  if(talent('current'))h.dash=Math.max(0,h.dash-h.dashTime*.5)
  gainEnergy()
 }
 if(h.rupture){
  const p={x:h.x,y:h.y}
  const wave=()=>{
   effect('burst',p.x,p.y,.42,{r:112,color:'#ffd867'});sound('crash',p.x)
   for(const o of nearest(p))if(dist(o,p)<112){
    const v=direction(o.x-p.x,o.y-p.y)
    if(o.k!==3){o.x+=v.x*34;o.y+=v.y*34;constrain(o)}
    hit(o,h.power*.52,'#ffce67',0,null,'裂地')
   }
  }
  wave();if(h.inDanger)later(.23,wave)
 }
 if(h.charged){
  h.charged=false;procPath('storm',h)
  const color=paths.storm[4],p=h.rollStart
  effect('bolt',p.x,p.y-31,.53,{tx:h.x,ty:h.y-31,color})
  for(const o of nearest())if(along(o,p,h)<80)hit(o,67,color,0,null,'踏雷行者')
 }
}
function afterParry(perfect){
 if(perfect)Techniques.parry()
 if(hero.school)hero.school.counter=true
 FirstSteps.mark('guard')
 for(const s of skills)if(s.form==='T05'&&s.mine)detonate(s,perfect)
 if(perfect){
  if(hero.school?.id==='knight0')Schools.pulse(hero,178,1.88,'push')
  impact(1.3);stageStats.parries++;gainEnergy(2)
  if(job==='knight')focusGain()
  if(talent('heart')&&elapsedFight>=(hero.nextHeal||0)){healPlayer(8);hero.nextHeal=elapsedFight+2}
  if(hero.paths.aegis){
   procPath('aegis',hero)
   extendShield(15,Math.max(3,hero.guard))
   for(const s of skills)if(s.i.id==='G07')s.cd=0
  }
 }
}

function resolveElements(mode,victims){
 const h=hero
 for(const m of victims){
  if(h.paths.cinder&&m.fire>0){
   m.fire=0;procPath('cinder',m);burst({slow:0,damage:0,source:'餘燼之舞'},m,103,44,paths.cinder[4])
  }
  if(h.paths.glacier&&mode==='heavy'&&m.slow>0&&m.immune<=0){
   for(const o of nearest(m))if(dist(o,m)<132&&o.immune<=0){o.frozen=1;o.immune=4}
   effect('burst',m.x,m.y,.45,{r:132,color:paths.glacier[4]});procPath('glacier',m)
  }
 }
}
function launchMoon(mode,power,d){
 const {x,y}=hero
 bolts.push({moon:mode,third:anim.id==='D01',x,y,start:{x,y},vx:d.x,vy:d.y,t:0,travel:0,max:47*7.5,
  power:power*.76,passed:new Set(),color:mode==='heavy'?'#ffbd45':'#7474ff',trail:[]})
 sound('moon',x)
}
function sweepMoon(p,prev){
 const width=p.moon==='heavy'?78:56
 const victims=[]
 for(const m of nearest(prev)){
  if(p.passed.has(m.uid)||along(m,prev,p)>width+(m.k===3?19:0)||!clearShot(prev,m,.075))continue
  if((m.x-p.start.x)*p.vx+(m.y-p.start.y)*p.vy<0)continue
  if(!p.passed.size){
   if(p.event)learnContact(p.event,m)
   else if(p.moon==='heavy')gainEnergy()
  }
  p.passed.add(m.uid);victims.push(m)
  hit(m,p.power,p.color,0,null,'弦月')
  m.stun=Math.max(m.stun,.058)
 }
 if(victims.length){impact(.5);resolveElements(p.moon,victims)}
 if(p.done)sparkle(p.x,p.y-38,p.color,6)
}
function foldBack(){
 const h=hero,p=h.trace
 if(!p||trial||p.expires<=elapsedFight||h.dash<=0)return
 if(h.ray)stopRay()
 h.trace=null;h.pending=null;h.inv=Math.max(h.inv,.16)
 effect('fold',p.x,p.y-43,.33,{tx:h.x,ty:h.y-43})
 sparkle(h.x,h.y-52,'#a55eff',10)
 h.x=p.x;h.y=p.y;playMove('C04',h.dir)
 sparkle(h.x,h.y-52,'#7ffff9',12);sound('fold',h.x)
}
