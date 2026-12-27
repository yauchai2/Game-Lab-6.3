'use strict'
// Source rectangles in the supplied enemy layer, with the ground origin of each cutout.
const actors=[
 [405,0,144,177,477,151,3], [294,53,74,72,332,111,2],
 [228,92,71,75,270,153,1], [95,130,114,82,157,194,0],
 [334,176,98,104,377,259,2],[10,183,92,84,72,251,1],
 [438,255,105,80,478,320,0],[0,271,85,104,52,345,2],
 [336,324,101,110,384,405,2],[69,350,114,91,145,423,1],
 [294,53,74,72,332,111,4]
]
function playMove(id,dir=hero.dir){
 const d=resolveDir(id,dir)
 anim={id,dir:d,t:0,index:0}
 if(phase==='fight'||atCamp())hero.dir=d
 const key=model.moves[id].events[0]
 if(key)eventAt(key)
}
function shopAction(id){
 if(prep()){playMove(id);hero.dir=anim.dir}
}
function nearest(p=hero){return mobs.filter(m=>m.hp>0).sort((a,b)=>dist(a,p)-dist(b,p))}
function effect(type,x,y,life,opts={}){
 fx.push({type,x,y,t:0,life,...opts})
}
function dust(x,y){
 for(let j=0;j<5;j++)effect('dust',x+(Math.random()-.5)*16,y,.35+Math.random()*.25,{vx:Math.random()*36-18,vy:-Math.random()*36,r:4+Math.random()*5})
}
function sparkle(x,y,color='#ffbf31',n=9,limit=n){
 for(let j=0;j<n;j++){
  let a=Math.random()*TAU,v=50+180*Math.random()
  // Keep the original random sequence when a 3D technique replaces motes.
  const life=.18+.24*Math.random()
  if(j<limit)effect('spark',x,y,life,{vx:Math.cos(a)*v,vy:Math.sin(a)*v,color})
 }
}
function slash(power,reach,angle,mode='slash'){
 anim.committed=true
 if(!trial&&!lab)Landplay.attack(hero,anim.aim||vector(anim.dir),reach,angle,mode==='heavy'||anim.id==='D04')
 if(performArm(power,reach,angle,mode))return
 const h=hero,d=anim.aim||vector(anim.dir),victims=[]
 sound(mode,h.x);strikeScene(h,d,reach,angle)
 if(h.moon&&['slash','reverse','heavy'].includes(mode)){
  launchMoon(mode,power,d)
  afterStrike(mode,power,d,[])
  return
 }
 effect(mode,h.x,h.y-44,.29,{angle:Math.atan2(d.y,d.x),reach,action:anim.id,role:job,arm:discipline().id,spread:angle,rootY:h.y,color:mode==='spin'?'#52edf5':'#ffae16'})
 for(let m of nearest()){
  const delta=dist(m,h)
  if(delta<reach+(m.k===3?27:7)&&clearShot(h,m,.09)&&((m.x-h.x)*d.x+(m.y-h.y)*d.y>=delta*Math.cos(angle)-1)){
   victims.push(m);hit(m,power,'#ffb32a',0,null,undefined,{contact:true,heavy:mode==='heavy'||mode==='spin'||anim.id==='D07',from:h});m.stun=Math.max(m.stun,.125)
   if(m.k!==3){m.x+=d.x*11;m.y+=d.y*9;constrain(m)}
  }
 }
 if(victims.length)impact(mode==='heavy'||mode==='spin'?1.4:.75)
 afterStrike(mode,power,d,victims)
 if(typeof rustle==='function')rustle(h.x+d.x*87,h.y+d.y*87,1.6)
}
function socket(j){
 const sample=Knight.sample(anim.id,anim.dir,anim.index),t={points:sample.subarray(177),ox:sample[190],oy:sample[191],rise:sample[189]},k=heroWidth/512
 return {x:hero.x+(t.points[j*2]-256+t.ox)*k,y:hero.y+(t.points[j*2+1]-352+t.oy-t.rise)*k}
}
function eventAt(key){
 if(atHome()){
  if(key==='left_foot_contact'||key==='right_foot_contact')sound('step')
  return
 }
 const h=hero,dmg=hero.power
 if(['left_foot_contact','right_foot_contact','brake_dust','slide_land','step_down','ground_contact'].includes(key)){
  dust(h.x,h.y)
  if(typeof rustle==='function'&&(atCamp()||phase==='fight'))rustle(h.x,h.y,.65)
  if(atCamp()||phase==='fight')sound('step',h.x)
 }
 if(['forge_flash','skill_merge','socket_link','item_glow','equip_confirm','star_glint','heal_pulse','collect_item'].includes(key)){
  const p=socket(2);sparkle(p.x,p.y,'#ffe747',17)
 }
 if(phase!=='fight')return
 switch(key){
 case 'slash_hit':slash(dmg,148,1.65);break
 case 'return_hit':slash(dmg*1.12,143,1.8,'reverse');break
 case 'heavy_hit':slash(dmg*1.85,158,2,'heavy');break
 case 'lunge_hit':slash(dmg*1.75,172,1.15,'thrust');break
 case 'charge_hit':slash(dmg*(1.6+h.charge*2.1),180,1.9,'heavy');break
 case 'spin_hit_1':case 'spin_hit_2':slash(dmg*1.05,140,PI,'spin');break
 case 'slam_land':slash(dmg*2.6,158,PI,'spin');dust(h.x,h.y);break
 case 'shield_hit':slash(dmg*.9,118,1.4,'thrust');break
 case 'riposte_hit':slash(dmg*2.3,132,1.8);break
 case 'shield_spark':case 'parry_success':{let p=socket(2);sparkle(p.x,p.y,'#89ffff');sound(key==='parry_success'?'parry':'guard');break}
 case 'slide_land':afterRoll();break
 case 'charge_on':case 'charge_pulse':case 'tip_charge':{
  if(key==='tip_charge'&&SpellStage.owns(anim.spell))break
  const p=socket(0);sparkle(p.x,p.y);break
 }
 case 'star_charge':sound('charged',h.x);break
 case 'burst':if(anim.star)releaseUltimate();break
 case 'channel_ready':case 'spawn_bolt':case 'field_spawn':case 'ward_on':if(anim.spell)cast(anim.spell,anim.aim);break
 }
}
function advance(dt){
 if(!anim)return
 let a=anim,m=model.moves[a.id]
 // The animated footfall follows the walk or run, not the input repeat rate.
 const cadence=a.id==='C01'?((keys.KeyG) ? .76 : 1.115):a.id==='A02'?1.211:1
 a.t+=dt*cadence*(phase==='fight'?beatRate(a.id)*({A04:1.33,A05:1.33,D01:1.35,E01:1.55,E02:1.5,E03:1.5,C08:1.1,B01:1.5,B04:1.55,D04:1.2,E04:1.6,E06:1.4,E08:1.38}[a.id]||1):1)
 let index=Math.floor(a.t*20)
 // Fast weapons can cross more than one keyframe in a simulation step.
 // Emit intervening contacts once, including the last frame before recovery.
 if(phase==='fight'&&['A04','A05','D01','D04'].includes(a.id)){
  for(let j=a.index+1;j<Math.min(index,m.n);j++){
   a.index=j
   if(m.events[j])eventAt(m.events[j])
   if(anim!==a)return
  }
 }
 if(index>=m.n){
  if(m.loop){a.t%=m.n/20;index=0}
  else if(phase==='lose'||Duet.leadDown()){a.index=m.n-1;a.t=(m.n-1)/20;return}
  else if(atCamp()){
   if(a.id==='C02')playMove('A02')
   else playMove('A01')
   return
  }else if(phase!=='fight'){
   if(a.id==='B05'&&phase==='shop')playMove('A08','SE')
   else playMove('B06','E')
   return
  }else{
   if(a.id==='E04'){
    if(hero.ray&&holdingRay(hero.ray.slot))playAimed('E05',hero.ray.a)
    else playMove('E06')
   }
   else if(a.id==='D02'&&holding('KeyK')){playMove('D03');anim.aim=a.aim}
   else if(a.id==='D02')releaseCharge()
   else if(['B01','B03','D07','D06'].includes(a.id))playMove(holding('KeyL')?'B02':'B04')
   else if(a.id==='C02')playMove('A02')
   else playMove('A01')
   return
  }
 }
 if(index!==a.index){
  a.index=index
  if(m.events[index])eventAt(m.events[index])
 }
}
// Movement and aim are independent. No cursor position is ever taken from a monster.
let stick=null,padMove=null,padAim=null,cursor=null,virtualAim=null,padKeys={},mouseKeys={},touchKeys={}
let thumbStrike=null,autoStride=null
let hitPause=0,cameraKick=0,skillSlot=0,screenPulse=0
function holding(code){return keys[code]||padKeys[code]||mouseKeys[code]||touchKeys[code]}
function clearActions(keepWalk=false){
 if(keepWalk){
  for(const k of Object.keys(keys))if(!/^(Key[WASDG]|Arrow(Left|Right|Up|Down)|Shift(Left|Right)|Space)$/.test(k))delete keys[k]
  padKeys={};mouseKeys={};touchKeys={}
  padAim=cursor=virtualAim=thumbStrike=null
  hero.pending=null
  return
 }
 if(typeof fieldFingers!=='undefined'){
  fieldFingers.clear();pinch=null
  stickId=stickCenter=null
  $('joystick').hidden=true
 }
 Stride.clear()
 keys={};padKeys={};mouseKeys={};touchKeys={}
 stick=padMove=padAim=cursor=virtualAim=thumbStrike=goal=null
 if(hero)hero.pending=null
}
function axis(){
 if(lab?.tide?.auto)return TideRoom.steering()
 const x=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0),y=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0)
 return Stride.steer(x||y?{x,y}:stick||padMove||autoStride||{x:0,y:0})
}
function direction(dx,dy,range=300){
 const r=Math.hypot(dx,dy)
 return r<.001?{...vector(hero.dir),range}:{x:dx/r,y:dy/r,range}
}
function nearbyAim(){
 const m=nearest().find(m=>!m.crystal&&dist(hero,m)<=560&&clearShot(hero,m,.13))
 if(m)return direction(m.x-hero.x,m.y-hero.y,dist(hero,m))
}
function touchAim(){
 return virtualAim||thumbStrike?.aim||nearbyAim()||manualAim(true)
}
function manualAim(keyboard=false){
 const {x,y}=axis()
 if(virtualAim)return {...virtualAim}
 if(thumbStrike?.aim&&touchKeys.KeyJ)return {...thumbStrike.aim}
 if(touchKeys.KeyJ||touchKeys.KeyK||aimingTouch?.channel){
  const aim=nearbyAim()
  if(aim)return aim
 }
 if(padAim)return {...padAim}
 // A stationary keyboard strike has no pointer or stick distance. Pick a
 // visible foe, so a ground-targeted strike cannot fly past a nearby scout.
 if(keyboard&&keys.KeyJ&&!x&&!y){
  const aim=nearbyAim()
  if(aim)return aim
 }
 if(!keyboard&&cursor){
  if(cursor.screen)return viewAim(cursor)
  const dx=cursor.x-hero.x,dy=cursor.y+39-hero.y,r=Math.hypot(dx,dy)
  if(r>=4)return direction(dx,dy,bound(r,18,580))
 }
 return x||y?direction(x,y,235):{...vector(hero.dir),range:228}
}
function targetAt(a,origin=hero){
 const p=a.ground&&origin===hero?{...a.ground}:{x:origin.x+a.x*a.range,y:origin.y+a.y*a.range}
 constrain(p);return p
}
function impact(n){
 if(!SpellStage.moving()||Duet.actor())return
 hitPause=Math.max(hitPause,.031*n);cameraKick=Math.max(cameraKick,n)
}
function playAimed(id,a){
 playMove(id,facing(a.x,a.y));anim.aim={...a}
}
// A thumb may start moving a few frames after pressing attack. Keep the
// opening wind-up steerable, then lock the pose to the resolved trajectory.
function steerAttack(a){
 if(!a||phase!=='fight'||modal||!touchKeys.KeyJ)return
 if(hero.pending?.code==='KeyJ')hero.pending.a={...a}
 if(anim.committed||!['A04','A05','D01'].includes(anim.id))return
 anim.aim={...a}
 anim.dir=hero.dir=facing(a.x,a.y)
}
function comboHit(a){
 if(elapsedFight-(hero.lastSwing||0)>1.18/beatRate('A04'))combo=0
 hero.lastSwing=elapsedFight
 playAimed(['A04','A05','D01'][combo],a);combo=(combo+1)%3
}
function releaseCharge(){playAimed('D04',anim.aim||manualAim())}
const cancellable={E06:2,E08:21,A04:6,A05:7,D01:10,E01:7,E02:9,E03:8,B08:2,C08:7,A03:6,D08:12,D04:8,B04:2,A06:3,F01:6,E07:15,D06:6,D07:8}
function readyMove(){
 return walking.includes(anim.id)||anim.index>=cancellable[anim.id]
}
function action(code,aim,queued=false){
 if(window.Tide?.arena()&&!Tide.canAct()){if(code==='Space'||code==='KeyJ')TideCrab.skip();return}
 if(Duet.leadDown())return
 if(phase!=='fight'||modal||!anim||clearing||trial?.finish!=null)return
 leg.follow=false
 const h=hero,a=aim||manualAim(code==='KeyJ'&&keys.KeyJ)
 if(code==='Space'){
  if(anim.id==='E08'&&anim.index<14||anim.id==='E07'&&anim.index<13)return
  if(h.trace){foldBack();return}
  if(h.dash>0)return
  if(h.ray)stopRay()
  let {x,y}=axis()
  h.dash=h.dashTime;h.inv=.38;h.pending=null;h.rollStart={x:h.x,y:h.y}
  h.inDanger=hazards.some(o=>exposed(h,o));goal=null;sound('dash',h.x)
  Keepsakes.dodge(h,h.inDanger)
  FirstSteps.mark('roll')
  playAimed('C08',x||y?direction(x,y):a);return
 }
 if(code==='KeyR'&&(trial||!(run.radiance>=maxEnergy))){if(!trial&&!queued)say('蓄滿五格可發動奧義　'+(run.radiance||0)+' / 5');return}
 if(code==='KeyJ'&&['B02','C05','C06','C07'].includes(anim.id)){playAimed('D06',a);return}
 const s=typeof code==='number'?skills[code]:null
 if(s){
  skillSlot=code
  if(s.mine){detonate(s);return}
  if(s.cd>0){
   if(s.cd<.24&&!queued)h.pending={code,a,until:elapsedFight+.36}
   else if(!queued){s.warn=.19;sound('wait')}
   return
  }
  if(s.i.id==='G08'&&s.form!=='T05'&&!canHeal(s)){say('生命已滿');return}
 }
 if(!readyMove()&&anim.id!=='B02'){
  if(!queued&&anim.id in cancellable)h.pending={code,a,until:elapsedFight+.38}
  return
 }
 if(!s&&({KeyF:h.lunge,KeyQ:h.leap,KeyE:h.spin}[code]||0)>0){if(!queued)sound('wait');return}
 h.pending=null
 if(s){
  playAimed(s.form==='T09'?'E04':s.i.id==='G07'||s.i.id==='G08'?'E03':s.r?'E02':'E01',a)
  anim.spell=s
  sound(SpellStage.owns(s)?SpellSound.draw(s.i.id):'cast',h.x)
  return
 }
 switch(code){
  case 'KeyJ':comboHit(a);break
  case 'KeyR':
   run.radiance=0;if($('toast').textContent?.includes('奧義'))$('toast').hidden=true
   h.inv=Math.max(h.inv,.95);playAimed('E08',a);anim.star=true
   sound('cast',h.x);break
  case 'KeyL':h.blockTime=elapsedFight;playAimed('B01',a);break
  case 'KeyK':h.charge=0;playAimed('D02',a);break
  case 'KeyF':h.lunge=1.45;playAimed('A03',a);sound('dash',h.x);break
  case 'KeyQ':h.leap=4.5;h.inv=.7;playAimed('E07',a);sound('leap',h.x);break
  case 'KeyE':h.spin=2.6;playAimed('D08',a);break
 }
}
function moveHero(dt){
 if(Duet.leadDown())return
 const h=hero,camp=atCamp()
 let {x,y}=axis()
 if(!camp&&h.pending){
  const {code,until,a}=h.pending
  if(elapsedFight>until||code==='KeyL'&&!holding('KeyL'))h.pending=null
  else if(readyMove()&&!(typeof code==='number'&&skills[code]?.cd>0)){
   h.pending=null;action(code,a,true)
  }
 }
 if(x||y){goal=null;leg.follow=false}
 if(!camp&&leg.follow){
  if(leg.active||leg.danger||holding('KeyJ')||holding('KeyL'))leg.follow=false
  else{
   const p=toMetres(h),via=(leg.post8?Crossroads.guide():walkmap.way).steer(p.x,p.z,2)
   x=via.x-p.x;y=via.z-p.z
  }
 }
 if(goal){
  if(dist(goal,h)<6)goal=null
  else{const p=journey.next||goal;x=p.x-h.x;y=p.y-h.y}
 }
 const moving=!!(x||y),d=moving?facing(x,y):h.dir
 if(camp&&moving&&!walking.includes(anim.id))playMove('A01',d)
 if(camp&&typeof campIdle==='function')campIdle(moving,dt)
 const slow=keys.KeyG
 // Allow steering as soon as the forward foot touches the ground.
 if(!camp&&anim.id==='C08'&&anim.index>=8&&moving&&!holding('KeyJ')&&!holding('KeyL')){
  playMove(Stride.held()&&!slow?'A02':'C01',d)
 }
 const pace=Stride.walk(dt,moving,['A01','F07','C01','A02','C02','C03'].includes(anim.id)&&!holding('KeyJ')&&!holding('KeyL'))
 let speed=(slow?91:(camp?235:240))*(camp?1:h.speed*(h.fast>0?1+.25*count('A02'):1)*(h.chill>0?.52:1))
 speed*=pace
 if(moving&&!camp)speed*=Landplay.stride(x,y,dt)
 if((stick||padMove)&&!goal)speed*=Math.min(1,Math.hypot(x,y))
 if(['E04','E05'].includes(anim.id))speed*=.47
 if(anim.id==='D03'&&!holding('KeyK'))releaseCharge()
 if(anim.id==='D02'||anim.id==='D03'){
  h.charge=Math.min(1,h.charge+dt);speed*=.35
  const a=manualAim();anim.aim=a;anim.dir=h.dir=facing(a.x,a.y)
 }
 if(anim.id==='B02'&&!holding('KeyL'))playMove('B04')
 if(walking.includes(anim.id)||anim.id==='B02'){
  const guard=!camp&&holding('KeyL')
  if(guard&&!['B02','C05','C06','C07'].includes(anim.id))action('KeyL')
  if(guard&&['B02','C05','C06','C07'].includes(anim.id)){
   speed*=.53
   const face=manualAim(),side=x*face.y-y*face.x
   const id=!moving?'B02':x*face.x+y*face.y<-.3?'C05':side>0?'C06':'C07'
   if(anim.id!==id)playAimed(id,face)
   else{anim.dir=h.dir=facing(face.x,face.y);anim.aim=face}
  }else if(!camp&&!guard&&holding('KeyJ')){
   comboHit(manualAim(!!keys.KeyJ))
  }else if(moving&&!guard){
   Stride.gait(d)
  }else if(!guard){
   if(['A02','C01','C02'].includes(anim.id))playMove('C03')
   if(['C05','C06','C07'].includes(anim.id))playMove('B04')
   if(anim.id==='A01'&&h.hp<h.max*.3)playMove('F07')
   if(!camp&&(cursor||padAim||virtualAim)&&['A01','F07'].includes(anim.id)){
    const a=manualAim();anim.dir=h.dir=facing(a.x,a.y)
   }
  }
 }
 if(['C08','A03','E07'].includes(anim.id)){
  const v=anim.aim||vector(anim.dir);x=v.x;y=v.y
  if(anim.id==='C08'){
   // Integrate roll distance independently of frame rate. Keep the invulnerability window.
   const progress=t=>{const u=bound(t/.36,0,1);return .29*u+.71*u*u*(3-2*u)}
   const travel=progress(anim.t),before=anim.travel||0
   if(prefs.motion&&Math.floor(travel*5)>Math.floor(before*5))dust(h.x,h.y)
   speed=230*(travel-before)/Math.max(.00001,dt);anim.travel=travel
  }else speed=anim.id==='A03'?(anim.index>=2&&anim.index<=4?655:0):anim.index>=3&&anim.index<12?278:0
 }else if(!walking.includes(anim.id))speed*=discipline().id==='shortbow'&&['A04','A05','D01'].includes(anim.id)?1:.77
 const r=Math.hypot(x,y)||1
 const moved=walkmap.slide(h.x/METRE,h.y/METRE,x/r*speed*dt/METRE,y/r*speed*dt/METRE)
 h.x=moved.x*METRE;h.y=moved.z*METRE
 if(camp&&typeof avoidCart==='function')avoidCart(h)

 return moving
}
