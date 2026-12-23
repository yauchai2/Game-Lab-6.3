'use strict'
// Once per round trip the wind reverses. The last captain alternates
// between a returned letter and the places just visited, in reverse order.
// The return stamp is a piece of the attack, never a lock on progression.
const Postwhale=(()=>{
 const title='逆風郵鯨',hint='留在風眼能避開風暴，翻滾撞到信封可以反擊。'
 const active=()=>wave===12&&Longway.active()
 const here=m=>!!m&&m.k===3&&active()
 const books=new WeakMap()
 function attach(){
  // Atlas gives each expedition a separate survey. Never modify the atlas
  // itself, the saved route, or the captain on an ordinary expedition.
  if(!terrain?.book||terrain.book===Atlas.chapters[terrain.chapter])return
  const b=terrain.book
  if(active()&&!books.has(b)){
   books.set(b,b.boss)
   b.boss=[...b.boss.slice(0,2),title]
  }else if(!active()&&books.has(b)){
   b.boss=books.get(b);books.delete(b)
  }
 }
 const region=n=>run.tour18.stops[4-((n/2-1)%5)]
 function send(m){
  const n=++m.castCount
  if(n%2===0)return region(n)
  const target=Duet.aim(m),a=Math.atan2(target.y-m.y,target.x-m.x)+(n%4===1?1:-1)*PI*.47
  const radius=m.enraged?259:221,inner=m.enraged?72:88,life=m.enraged?1.92:2.18
  const points=[]
  // Pick a reachable patch on the ring. Two positions in the second
  // phase give a partner a choice of approach. A single return suffices.
  for(let k=0;k<16&&points.length<(m.enraged?2:1);k++){
   const t=a+PI*((k%2)+Math.floor(k/2)/8)
   const p={x:target.x+153*Math.cos(t),y:target.y+153*Math.sin(t)}
   if(Dungeons.out(p.x,p.y)||!walkmap.canWalk(p.x/METRE,p.y/METRE,.58)||!clearShot(target,p,.25))continue
   if(dist(p,m)<90||points.some(v=>dist(v,p)<190))continue
   points.push(p)
  }
  hazards.push({m,...loc(target),r:radius,inner,life,t:0,ice:false,el:'surf',damage:46+4*Dungeons.level(),
   tone:'#b42953',rim:'#fff8cd',color:'#ff6586',stamps18:points})
  m.chant=.76;m.cast=life+.71
  m.sprint=Math.max(m.sprint,life+.12)
  sound('pulseAlert',m.x)
  return -1
 }
 function mail(){return hazards.find(h=>h.stamps18&&h.m.hp>0)}
 function step(){
  if(!active()||phase!=='fight')return
  const h=mail()
  if(!h||h.t<.13)return
  const m=h.m,ally=Duet.actor()
  for(const p of h.stamps18){
   const close=a=>a&&a.hp>0&&dist(p,a)<84&&clearShot(p,a,.1)
   const sender=!Duet.leadDown()&&anim.id==='C08'&&close(hero)?hero:ally?.roll>0&&close(ally)?ally:null
   if(!sender)continue
   hazards=hazards.filter(a=>a!==h)
   m.wind=m.charge=m.flow=null;m.stun=1.04;m.chant=0
   m.cast=2.72;m.sprint=Math.max(1.98,m.sprint)
   m.breakUntil=Math.max(m.breakUntil||0,elapsedFight+2.95)
   const player=sender===hero?1:2
   stageStats.returns18=(stageStats.returns18||0)+1
   stageStats.senders18=(stageStats.senders18||0)|player
   stageStats.airmail18={from:loc(p),to:loc(m),at:elapsedFight}
   effect('nova',p.x,p.y,.27,{r:104,inner:64,color:'#adfff0'})
   effect('combo',m.x,m.y-159,.83,{str:'回信！',color:'#ffef9c'})
   sound('resonance',p.x)
   hit(m,Math.max(36,Math.round(m.max*.044)),'#ffe27f',.14,null,'回信',{from:loc(p),post18:true,duet:player===2})
   return
  }
 }
 function steer(){
  if(!active()||hero.hp<hero.max*.31||Duet.leadDown()||hero.dash>0||hero.ray||hero.trace||anim.id==='C08')return null
  const h=mail()
  if(!h||h.life-h.t<.38||h.t<.24)return null
  const p=h.stamps18.find(v=>dist(hero,v)<222&&clearShot(hero,v,.3))
  if(!p)return null
  const d=dist(p,hero)
  return {toward:direction(p.x-hero.x,p.y-hero.y),roll:d<152}
 }
 function valid(v,base){
  const letters=v.hazards.filter(h=>h?.stamps18!=null)
  if(!letters.length&&!v.stageStats.airmail18)return true
  if(base.wave!==12||!v.run.tour18||letters.length>1)return false
  const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>0&&p.y>0&&p.x<=200*METRE&&p.y<=180*METRE
  if(letters.some(h=>!h.m||h.m.k!==3||!point(h)||!Number.isFinite(h.t)||h.t<0||![2.18,1.92].includes(h.life)||
    !Array.isArray(h.stamps18)||h.stamps18.length>2||!h.stamps18.every(point)))return false
  const a=v.stageStats.airmail18
  return !a||point(a.from)&&point(a.to)&&Number.isFinite(a.at)&&a.at>=0&&a.at<=v.elapsedFight
 }
 function draw(){
  if(!active()||phase!=='fight'||modal||clearing)return
  const h=mail()
  if(!h)return
  const w=world3D,near=h.stamps18.slice().sort((a,b)=>dist(a,hero)-dist(b,hero))[0]
  ctx.save()
  for(const p of h.stamps18){
   const a=w.project(p.x/METRE,p.y/METRE,.024),r=w.units*78/METRE
   ctx.lineWidth=3;ctx.strokeStyle='#b6fff2'
   ctx.beginPath();ctx.ellipse(a.x,a.y,r,r*w.sn,0,0,TAU);ctx.stroke()
   if(near===p&&prefs.tips&&(!stageStats.returns18||!prefs.minimal)&&h.t<h.life-.27&&a.y>133)
    label(ctx,'翻滾回信',a.x,a.y-1.63*w.units,17,'#fffbdb','#193148',4)
  }
  ctx.restore()
 }
 return {title,hint,active,here,attach,send,step,steer,valid,draw,mail}
})()
