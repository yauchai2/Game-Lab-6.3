'use strict'
// The carrier borrows one already-budgeted reinforcement. Combat state lives
// with the enemy, projectiles and leg so a reload resumes the actual wind-up.
const Scout=(()=>{
 const patterns={
  W26:['bow','側走避箭，棘網可斷第二箭'],G23:['net','引敵踏網 · 翻滾脫身'],
  W19:['pierce','閃開直射線'],G22:['pierce','側移或找掩護'],
  W09:['disc','避開飛盾回程'],G13:['disc','切入飛盾內側'],G15:['fork','雙槍分岔，往外側閃'],
  W03:['blade','繞到劍後或格擋'],W05:['hammer','引鎚破障，側移避開'],W11:['blade','退一步避開重拳'],
  G18:['disc','向內切過回程'],G16:['hammer','裂痕亮起時側移'],
  W01:['cord','繞到掩體後切斷光線'],W16:['cord','光線停下時側移'],G19:['fan','避開扇形三道光'],
  G20:['whirl','引敵走入渦心'],W15:['moon','切入彎鐮內側'],G26:['smoke','讓斥候離開煙幕'],
  W13:['fan','穿過飛刃空隙'],G25:['pierce','避開毒鏢的直線'],
  W04:['pierce','槍芒鎖向後側走'],G14:['ward','把斥候引出聖印'],
  W14:['blade','斧落前繞到背後'],G17:['shout','退到吼聲圈外'],
  W10:['fan','拉開距離，穿過光隙'],G21:['blink','閃過落點再回身'],
  W07:['pierce','看準弩線再側移'],G24:['rain','離開三輪箭雨的落點'],
  W02:['blade','退開引出雙刃'],G27:['blink','避開影子的落點']
 }
 const hint=id=>id==='W26'&&!active('G23')?'側走避箭，靠近可阻止補射':patterns[id]?.[1]||'看準起手再閃開'
 function enlist(m){
  const r=stageStats.pursuit
  if(!r?.go||r.spawned||!leg.active||bossWave||m.k===3||m.greeter)return
  // The opening vanguard always teaches its charge first. Later arenas
  // keep all members of the previewed opening formation.
  if(r.front==null||enemyIndex<=r.front)return
  // At the brook the second member of the first group is the existing
  // veteran. Its companion screens the approach. No extra HP or spawns.
  if(Crossing.opening()&&enemyIndex===r.front+1&&remaining>1)return
  r.spawned=true
  const kind=patterns[r.id]?.[0]
  const phase=r.mode==='duel'&&kind?'wait':'done'
  m.carrier={id:r.id,kind,phase,t:0,started:elapsedFight,wait:.14}
  // Enter at the edge of the player's view, using the same landing and
  // enemy budget as before. Never relocate an enemy after it appears.
  const d=direction(toGame(destination()).x-hero.x,toGame(destination()).y-hero.y)
  let best=null,score=Infinity
  for(const turn of [0,.63,-.63,1.23,-1.23,1.82,-1.82,2.42,-2.42]){
   const q=ahead(hero,turned(d,turn),kind==='hammer'?153:kind==='blade'?133:222)
   if(Dungeons.out(q.x,q.y)||barrier(q,hero)||!clearShot(q,hero,.32)||
      !walkmap.canWalk(q.x/METRE,q.y/METRE,.78))continue
   const nearest=Math.min(220,...mobs.concat(landings.map(a=>a.enemy)).map(o=>dist(q,o)))
   const cost=Math.abs(q.x-hero.x)*.13+(q.y-hero.y)*.2-nearest
    +Math.max(0,64-Math.abs(q.x-hero.x))
   if(nearest>86&&cost<score){best=q;score=cost}
  }
  if(best)Object.assign(m,best)
 }
 // Only postpone the start of a second telegraph. An attack that has
 // already committed must always finish at the time the player saw.
 function coming(){
  return landings.find(a=>a.enemy.carrier&&a.age>=a.warning)
 }
 const primed=m=>m?.hp>0&&m.carrier&&['wind','step','second'].includes(m.carrier.phase)
 function foreground(){
  return stageStats.pursuit?.go&&(mobs.some(primed)||primed(coming()?.enemy))
 }
 const reach=k=>k==='blade'?141:k==='shout'?115:k==='hammer'?193:235
 function landing(a,dt){
  const m=a.enemy,s=m.carrier
  // Draw the bow in the air. The shot is visible throughout the descent.
  // Same arrival clock and no target, contact or release until grounded.
  if(!s||s.phase==='done'||a.age<=a.warning)return
  if(s.phase==='wait'&&!overlapping(m)&&dist(m,hero)<reach(s.kind)&&clearShot(m,hero,.24))begin(m,s)
  else if(s.phase==='wind')s.t=Math.min(s.t+dt,s.life-.34)
 }
 function barrier(a,b){
  const g=Landplay.read()
  return Adventure8.state()?.nodes?.find(p=>!p.gone&&(p.low||g?.kind===3)&&
   dist(p,a)>p.r*.8&&along(p,a,b)<p.r)
 }
 function clipped(a,b){
  const p=loc(a),target=loc(b)
  stopAtWall(a,target,.16)
  const block=barrier(p,target)
  if(block){
   const d=direction(target.x-p.x,target.y-p.y),r=Math.max(0,dist(p,block)-block.r*.84)
   return {x:p.x+d.x*r,y:p.y+d.y*r}
  }
  return target
 }
 const ahead=(p,d,r)=>({x:p.x+d.x*r,y:p.y+d.y*r})
 const lines=(d,kind)=>kind==='fork'?[-.205,.205].map(k=>turned(d,k)):
  kind==='fan'?[-.34,0,.34].map(k=>turned(d,k)):[d]
 function counter(m,why,stun=.72){
  if(!stageStats.pursuit||!m.carrier||m.hp<=0)return
  const s=m.carrier,r=stageStats.pursuit
  if(!r.counter)r.counter=why
  s.phase='done';s.t=0;m.cool=Math.max(m.cool,stun);m.cast=Math.max(1.26,m.cast)
  m.stun=Math.max(stun,m.stun)
  if(prefs.motion)sparkle(m.x,m.y-54,'#88fbe8',6)
  sound('socket',m.x)
 }
 function reset(m){
  const s=m.carrier
  s.phase='done';s.t=0;m.cool=Math.max(.77,m.cool);m.cast=Math.max(m.cast,1.25)
  m.sprint=Math.max(m.sprint,.9)
 }
 function safe(p,r){
  for(let j=0;j<8;j++){
   const end=ahead(hero,{x:Math.cos(j*PI/4),y:Math.sin(j*PI/4)},r+35)
   if(!Dungeons.out(end.x,end.y)&&dist(end,p)>r+12&&clearShot(hero,end,.38)&&walkmap.canWalk(end.x/METRE,end.y/METRE,.51))return true
  }
  return false
 }
 function previewSide(m,d){
  const sign=m.uid%2?-1:1
  for(const size of [105,72,48])for(const k of [sign,-sign]){
   const p=ahead(m,turned(d,k*PI/2),size)
   if(dist(hero,p)<92||Dungeons.out(p.x,p.y)||barrier(m,p)||!clearShot(m,p,.52)||!walkmap.canWalk(p.x/METRE,p.y/METRE,.56))continue
   return p
  }
 }
 function begin(m,s){
  const d=direction(hero.x-m.x,hero.y-m.y)
  s.aim=d;s.focus=loc(hero);s.origin=loc(m)
  s.t=0;s.phase='wind';s.life=.86
  s.finish=clipped(m,ahead(m,d,477))
  if(s.kind==='bow'){s.life=.75;s.side=previewSide(m,d)||null}
  if(['net','whirl','smoke','ward','shout','blink','rain'].includes(s.kind)){
   const lead=leg.motion16||{x:0,y:0}
   const self=['smoke','ward','shout'].includes(s.kind)
   s.focus=self?loc(m):clipped(hero,{x:hero.x+lead.x*.3,y:hero.y+lead.y*.3})
   s.r=({net:76,shout:132,blink:66,rain:84})[s.kind]||91;s.life=.9
   if(s.kind==='blink'){
    s.focus=clipped(m,ahead(m,d,Math.min(4*METRE,dist(m,hero)+25)))
    if(!walkmap.canWalk(s.focus.x/METRE,s.focus.y/METRE,.47)){reset(m);return}
   }
   if(!safe(s.focus,s.r)){reset(m);return}
  }
  if(s.kind==='hammer'||s.kind==='blade'){
   const hammer=s.kind==='hammer'
   s.life=hammer?1.06:.77
   s.finish=ahead(m,d,hammer?206:123)
   stopAtWall(m,s.finish,.22)
   s.width=hammer?48:38
  }
  if(s.kind==='disc'||s.kind==='moon'){
   s.apex=ahead(m,d,Math.min(375,dist(m,hero)+91))
   // Both halves of the arc are stationary once the hilt lights up.
   const f=s.kind==='moon'?67:0
   s.out=ahead(m,d,dist(m,s.apex)*.5)
   s.bend=ahead(s.out,turned(d,PI/2),f);s.back=ahead(s.out,turned(d,-PI/2),f)
  }
  if(s.kind==='cord')s.life=1.34
  m.visible15=null
  stageStats.pursuit.tell=elapsedFight
  sound('buzz',m.x)
 }
 function fire(m,s){
  for(const a of lines(s.aim,s.kind)){
   droplets.push({x:m.x,y:m.y,owner:m,a,t:0,left:477,speed:324,back:false,scout:s.id,start16:loc(m)})
   stageStats.pursuit.shots++
  }
  sound('nectar',m.x)
 }
 function collide(m){
  const r=stageStats.pursuit,old=hero.hp+hero.shield
  m.cool=0
  const result=attackPlayer(m)
  if(result==='perfect')counter(m,'格擋')
  if(old>hero.hp+hero.shield)r.hits++
  else r.avoided++
 }
 function deploy(m,s){
  const r=stageStats.pursuit
  switch(s.kind){
   case 'blink':case 'shout':case 'rain':
    if(s.kind==='blink'){
     if(barrier(m,s.focus)||!clearShot(m,s.focus,.38)){counter(m,'移形受阻');return}
     if(prefs.motion)effect('burst',m.x,m.y,.28,{r:46,color:'#8bd9e5'})
     Object.assign(m,s.focus);constrain(m)
    }
    r.shots++
    if(prefs.motion)effect('burst',s.focus.x,s.focus.y,.3,{r:s.r,color:'#ffb850'})
    sound(s.kind==='shout'?'heavy':'release-longbow',m.x)
    if(dist(hero,s.focus)<s.r&&clearShot(m,hero,.18))collide(m)
    else r.avoided++
    if(s.kind==='rain'&&s.phase!=='done'&&r.shots<3){
     s.t=0;s.life=.56;return
    }
    break
   case 'net':case 'whirl':case 'smoke':case 'ward':
    leg.trap16={...s.focus,r:s.r,kind:s.kind,uid:m.uid,t:0,left:2.5,caught:[],triggered:false}
    r.shots++;sound('leaf',m.x);break
   case 'hammer':case 'blade':
    r.shots++
    if(s.kind==='hammer'){
     const before=stageStats.land?.broken||0
     Landplay.attack(m,s.aim,dist(m,s.finish),.39,true)
     if(stageStats.land?.broken>before)counter(m,'借力破障')
    }
    if(along(hero,m,s.finish)<s.width+9&&clearShot(m,hero,.18))collide(m)
    else r.avoided++
    sound('heavy',m.x)
    if(prefs.motion)effect('burst',s.finish.x,s.finish.y,.3,{r:s.width,color:'#ffa842'})
    break
   case 'disc':case 'moon':
    s.phase='out';s.t=0;s.life=.76;s.point=loc(m);s.struck=false;r.shots++
    sound('slash',m.x);return
   case 'cord':
    r.shots++
    if(along(hero,s.origin,s.focus)<34)collide(m)
    else r.avoided++
    sound('socket',m.x);break
   default:
    fire(m,s)
    if(s.kind==='bow'&&s.phase==='wind'&&s.side){
     s.phase='step';s.t=0;s.life=.48;s.origin=loc(m);return
    }
  }
  reset(m)
 }
 function disc(m,s){
  const back=s.phase==='back',p=back?s.apex:s.origin,q=back?s.origin:s.apex,b=back?s.back:s.bend
  const t=Math.min(s.t/s.life,1),u=1-t
  const to={x:p.x*u*u+b.x*2*u*t+q.x*t*t,y:p.y*u*u+b.y*2*u*t+q.y*t*t}
  // Test the whole trajectory against cover, even across a very thin edge.
  if(barrier(s.point,to)||!walkmap.direct(s.point.x/METRE,s.point.y/METRE,to.x/METRE,to.y/METRE,.15)){
   counter(m,back?'回程撞障':'撞障',1.03);return
  }
  if(!s.struck&&along(hero,s.point,to)<29){
   collide(m);s.struck=true
   if(s.phase==='done')return
  }
  s.point=to
  if(t<1)return
  if(!back){s.phase='back';s.t=0;s.struck=false;return}
  if(!s.struck)stageStats.pursuit.avoided++
  reset(m)
 }
 function overlapping(m){
  if(hazards.some(a=>a.t<a.life&&a.life-a.t<.94)||droplets.some(p=>!p.back&&dist(p,hero)<237))return true
  const g=Landplay.read()
  if(g&&(g.kind===3&&g.phase%2.4>1.48||g.kind===2&&g.phase>=4.4&&g.phase<5.5))return true
  return mobs.some(o=>o!==m&&o.hp>0&&(o.charge||o.wind||o.draw||o.open15>elapsedFight||o.chargeLesson&&!o.taught15&&elapsedFight-leg.closedAt<4))
 }
 function tick(m,dt){
  const s=m.carrier
  if(!s||s.phase==='done')return false
  if(m.stun>0||m.frozen>0){counter(m,m.frozen>0?'冰封':hero.steps15?.trapped?.includes(m.uid)?'棘網截停':'截停',.65);return true}
  s.t+=dt
  if(s.phase==='wait'){
   if(s.t>4.9){reset(m);return false}
   const d=dist(hero,m),range=reach(s.kind)
   if(d>range||!clearShot(m,hero,.24)){
    const speed=124*Wilds.pace(m)*(m.slow>0?1-m.rate:1)
    walkEnemy(m,hero,dt*speed/Math.max(d,1),d)
    m.walk=(m.walk+dt*18)%12;constrain(m);return true
   }
   if(s.t<s.wait||overlapping(m))return true
   begin(m,s);return true
  }
  if(s.phase==='step'){
   if(!s.side||dist(m,hero)<66){counter(m,'逼近',.28);return true}
   const d=dist(m,s.side),amount=Math.min(d,dt*244*(m.slow>0?1-m.rate:1)*Wilds.pace(m))
   if(d>1){m.x+=(s.side.x-m.x)*amount/d;m.y+=(s.side.y-m.y)*amount/d;m.walk=(m.walk+dt*21)%12;constrain(m)}
   if(d>2&&s.t<s.life)return true
   if(!clearShot(m,hero,.16)||barrier(m,hero)){counter(m,'借柱掩護');return true}
   s.phase='second';s.t=0;s.life=.35;s.aim=direction(hero.x-m.x,hero.y-m.y)
   s.finish=clipped(m,ahead(m,s.aim,477));sound('buzz',m.x);return true
  }
  if(s.phase==='out'||s.phase==='back'){disc(m,s);return true}
  if(s.kind==='cord'){
   if(!clearShot(m,hero,.21)||barrier(m,hero)){counter(m,'切斷光線');return true}
   if(s.t<s.life-.51)s.focus=loc(hero)
  }
  if(s.t>=s.life)deploy(m,s)
  return true
 }
 function ground(dt){
  if(!leg.active||!stageStats.pursuit?.go)return
  const last=leg.last16
  if(last&&dt>0)leg.motion16={x:bound((hero.x-last.x)/dt,-165,165),y:bound((hero.y-last.y)/dt,-165,165)}
  leg.last16=loc(hero)
  const a=leg.trap16,r=stageStats.pursuit
  if(!a)return
  a.t+=dt;a.left-=dt
  const owner=mobs.find(o=>o.uid===a.uid&&o.hp>0)
  if(!owner||a.left<=0){
   if(!a.triggered)r.avoided++
   delete leg.trap16;return
  }
  if(a.kind==='smoke'||a.kind==='ward'){
   if(dist(owner,a)>a.r+19){counter(owner,a.kind==='ward'?'引離聖印':'引出煙幕');delete leg.trap16}
   return
  }
  if(dist(hero,a)<a.r&&hero.inv<=0&&hero.immune<=0){
   if(!a.triggered){r.hits++;a.triggered=true;sound('leaf',hero.x)}
   hero.chill=Math.max(hero.chill,.22)
  }
  for(const m of mobs){
   if(m===owner||m.hp<=0||m.k===3||dist(m,a)>a.r||a.caught.includes(m.uid))continue
   a.caught.push(m.uid);r.turned++
   r.counter=a.kind==='net'?'借網攔敵':'借渦聚敵'
   m.rates??=new Map();m.rates.set(.53,elapsedFight+1.24)
   m.rate=Math.max(m.rate,.53);m.slow=Math.max(m.slow,1.24)
   if(a.kind==='whirl')shove(m,a,-Math.min(62,dist(a,m)*.75),.22)
   if(prefs.motion)sparkle(m.x,m.y-19,'#92ffc4',7)
  }
 }
 function projectile(p,prev){
  if(!p.scout||p.back)return false
  const blocked=barrier(prev,p)||p.start16&&barrier(p.start16,p)||!walkmap.direct(prev.x/METRE,prev.y/METRE,p.x/METRE,p.y/METRE,.175)
  if(!blocked)return false
  counter(p.owner,'借柱掩護');stageStats.pursuit.avoided++
  return true
 }
 function valid(v,s){
  const r=v.stageStats.pursuit,a=v.leg.trap16
  const pt=o=>o&&Number.isFinite(o.x)&&Number.isFinite(o.y)
  const nat=n=>Number.isSafeInteger(n)&&n>=0
  if(!patterns[r.id]||![r.shots,r.hits,r.avoided,r.turned].every(nat)||typeof r.spawned!=='boolean'||
    typeof r.counter!=='string'||r.counter.length>24)return false
  if(a&&(!pt(a)||!Array.isArray(a.caught)||!a.caught.every(nat)||!(a.left>0&&a.left<=2.5)||
    !['net','whirl','smoke','ward'].includes(a.kind)||a.kind!==patterns[r.id][0]))return false
  if(!v.droplets.every(p=>!p.scout||p.scout===r.id&&pt(p)&&pt(p.a)&&p.owner?.carrier?.id===r.id))return false
  if(!s)return true
  if(s.id!==r.id||s.kind!==patterns[r.id][0]||!['wait','done','wind','step','second','out','back'].includes(s.phase)||
    !Number.isFinite(s.t)||s.t<0)return false
  if(s.phase==='wait'||s.phase==='done')return true
  if(!pt(s.aim)||!pt(s.origin)||!pt(s.focus)||!pt(s.finish)||!(s.life>0&&s.life<=2))return false
  if(s.phase==='step'&&!pt(s.side))return false
  if(['out','back'].includes(s.phase)&&!pt(s.point))return false
  return !['disc','moon'].includes(s.kind)||[s.apex,s.bend,s.back].every(pt)
 }
 return {hint,patterns,enlist,tick,ground,projectile,counter,barrier,lines,foreground,clipped,landing,coming,valid}
})()
