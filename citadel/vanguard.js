'use strict'
// One description of the opening line, shared by straw targets and the
// actual ambush. Distances are combat units, along/across the entrance.
// Later formations only reposition the first draw. Same roster, health,
// landing budget, drops, map and RNG sequence on both sides of the fork.
const Vanguard=(()=>{
 const columns={
  pair:['雙人並進',[244,-59,3],[244,59,3]],
  front:['三人橫排',[244,0,3],[244,-91,2],[244,91,2]],
  rear:['前鋒掩護兩翼',[252,0,2],[505,-147,10],[505,147,10]],
  vanguard:['前鋒直衝',[243,0,1]],
  flanks:['兩翼合圍',[272,-180,2],[272,180,2]],
  guard:['守衛衝鋒',[260,0]],
  column:['縱列逼近',[216,0],[307,0],[408,7]],
  cross:['左右交錯',[236,-96],[249,96],[399,0]],
  shield:['左先右後',[233,-70],[318,105],[366,-31]],
  sweep:['前排輪退',[230,0],[241,-97],[371,54]],
  bank:['斜列藏身',[210,-92],[339,20],[407,113]],
  trail:['後隊緊隨',[201,0],[289,0],[374,-50]],
  wide:['向兩側散開',[279,0],[309,-121],[309,121]],
  chase:['斜線追兵',[218,-43],[301,21],[392,83]],
  sidestep:['後排側移',[238,61],[319,-87],[392,38]],
  split:['一前兩後',[214,0],[371,-102],[371,102]],
  arc:['半圓合圍',[280,0],[224,-171],[224,171]],
  back:['前後緊貼',[218,0],[308,-54],[307,54]],
  cluster:['三人聚攏',[262,0],[303,-73],[329,51]],
  converge:['兩翼包抄',[250,-155],[250,155],[366,0]]
 }
 const style={sword:'column',lance:'cross',buckler:'shield',axe:'sweep',maul:'bank',fist:'trail',wand:'wide',
  orb:'chase',codex:'sidestep',longbow:'split',shortbow:'arc',crossbow:'column',daggers:'back',stars:'cluster',crescent:'converge'}
 function kind(){
  if(!Pursuit.enabled()||wave>Dungeons.size())return null
  if(Crossing.opening())return [null,'pair',Crossing.reversed()?'rear':'front','vanguard','guard'][wave]
  if(wave<3||isBoss())return null
  return style[discipline().id]||null
 }
 const group=key=>columns[key]?.slice(1)
 const caption=key=>columns[key]?.[0]
 const point=(p,d,a,b)=>({x:p.x+d.x*a-d.y*b,y:p.y+d.y*a+d.x*b})
 function room(p){
  return !Dungeons.out(p.x,p.y)&&walkmap.canWalk(p.x/METRE,p.y/METRE,.68)&&
   !(Adventure8.state()?.nodes||[]).some(o=>!o.gone&&o.r<=48&&dist(o,p)<o.r+28)
 }
 // Try the axis first, then make a small adjustment around real cover.
 // If the whole line cannot fit, keep the ordinary, legal spawn positions.
 function place(batch){
  const key=kind()
  if(!key||Crossing.opening()||batch.length<3)return
  const front=batch.slice(0,3).map(a=>a.enemy),other=batch.slice(3).map(a=>a.enemy)
  const centre=toGame(destination()),v=direction(centre.x-hero.x,centre.y-hero.y),coords=group(key)
  let axis,spots
  for(const angle of [0,.27,-.27,.54,-.54,.85,-.85]){
   const d=turned(v,angle)
   const marks=coords.map(([a,b])=>point(hero,d,a,b))
   if(marks.every(o=>room(o)&&clearShot(hero,o,.28)&&!other.some(m=>dist(o,m)<68))){
    axis=d;spots=marks;break
   }
  }
  if(!spots)return
  stageStats.formation16=key
  front.sort((a,b)=>(a.k===4)-(b.k===4))
  const fast=Dungeons.level()>0
  front.forEach((m,j)=>{
   Object.assign(m,spots[j])
   m.order16=key;m.seat16=j
   // No instant attack while joining the line. A committed warning,
   // freeze, weapon stagger or other interruption always takes priority.
   if(key==='shield'&&j>0||key==='trail'&&j===1||key==='back'&&j>0)
    m.stand15=fast?.32:.64
   if(key==='column'&&m.k===4)m.cast=1.48
   let aim,delay=.08,life=fast?.44:.64
   if(key==='cross'&&j<2)aim=point(hero,axis,125,j===0?43:-43)
   if(key==='converge'&&j<2)aim=point(hero,axis,22,j===0?-43:43)
   if(key==='wide'&&j>0)aim=point(hero,axis,216,j===1?-176:176)
   if(key==='arc'&&j>0)aim=point(hero,axis,74,j===1?-134:134)
   if(key==='sweep'&&j<2){aim=point(hero,axis,313,j===0?70:-131);delay=.5+j*.54}
   if(key==='sidestep'&&j===1){aim=point(hero,axis,282,-173);delay=.42}
   if(aim&&room(aim)&&clearShot(m,aim,.32))m.step16={...aim,left:life,delay}
  })
 }
 function step(m,dt){
  const q=m.step16
  if(!q)return false
  if(m.wind||m.charge||m.draw||m.immune>0||m.stun>0||m.frozen>0||!room(q)){delete m.step16;return false}
  if((q.delay-=dt)>0)return false
  const gap=dist(m,q)
  if(gap<3||q.left<=0||dist(hero,m)<60||!clearShot(m,q,.28)){delete m.step16;return false}
  const mix=Math.min(1,dt*Math.min(238,1.18*gap/q.left)*(m.slow>0?1-m.rate:1)*Wilds.pace(m)/gap)
  m.x+=(q.x-m.x)*mix;m.y+=(q.y-m.y)*mix;m.walk=(m.walk+dt*19)%12
  constrain(m);q.left-=dt;return true
 }
 return {kind,caption,place,step,group}
})()
