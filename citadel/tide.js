'use strict'
// A distinct, opt-in expedition, not an edit to Longway or an old challenge.
// Run carries the route. The live graph owns the encounter, including delayed strikes.
const Tide=window.Tide=(()=>{
 let boarding=null,dock=null
 const enabled=()=>!!run?.tide19&&wave<=12&&(!lab||!!lab.tide)&&!trial
 const flight=()=>phase==='fight'&&enabled()?stageStats?.tide19:null
 const arena=()=>flight()?.port
 const canAct=()=>!clearing&&(!arena()?.boss||!!arena().boss.live)
 const limits=()=>arena()?.boss?.act===2?[8.6,4.6]:arena()?.boss?.act===3?[8.5,4.25]:arena()?.boss?[10,4.3]:[10.15,5.2]
 const here=(x,z)=>({x:arena().x+x*METRE,y:arena().y+z*METRE})
 const at=p=>({x:(p.x-arena().x)/METRE,z:(p.y-arena().y)/METRE})
 function normal(p){
  if(!arena()){
   const dx=p.x-hero.x,dy=p.y-hero.y
   return Math.abs(dx)>Math.abs(dy)?{x:Math.sign(dx),y:0}:{x:0,y:Math.sign(dy)}
  }
  const l=limits(),v=at(p)
  if(arena().wall&&Math.abs(v.x)<.62&&v.z<1.37)return {x:Math.sign(v.x),y:0}
  return l[0]-Math.abs(v.x)<l[1]-Math.abs(v.z)?{x:Math.sign(v.x),y:0}:{x:0,y:Math.sign(v.z)}
 }
 const valid=v=>!!(v&&v.version===1&&typeof v.off==='boolean'&&
  (v.retries===undefined||Number.isSafeInteger(v.retries)&&v.retries>=0)&&
  (!v.finished||v.finished===true&&Number.isSafeInteger(v.clock)&&v.clock>0)&&
  ['','S01','S02','S04','S05','S07','none'].includes(v.mod)&&
  Number.isInteger(v.best)&&v.best>=0&&v.best<=1000&&Number.isSafeInteger(v.total)&&v.total>=0)
 function liveOK(v,base){
  const t=v.stageStats?.tide19
  if(!t)return base.wave>12&&v.run?.tide19?.finished&&base.run?.tide19?.finished||!v.run?.tide19&&!base.run?.tide19
  if(!valid(v.run?.tide19)||!v.run.tide19||!base.run?.tide19||v.run.tour18||base.journey?.chapter!==1||base.journey.route?.mode!==2)return false
  if(!TideKit.valid(v.run.tide19,v.inventory.concat(v.stash.filter(Boolean)),base.job,base.wave))return false
  const r=t.relay
  const point=p=>Number.isFinite(p?.x)&&Number.isFinite(p.y)
  if(!r||![r.events,r.history,r.recent].every(Array.isArray)||r.events.length>24||r.history.length>24||
     ![r.cooldown,r.count,r.best,r.hits,r.kills,r.amount].every(Number.isFinite)||r.events.some(a=>!point(a.p)))return false
  const track=r.track
  if(track&&(track.job!==base.job||!track.receipts||!Array.isArray(track.ids)||track.ids.length>18||track.count>24||
    !Number.isFinite(track.at+track.q+track.count)||!Array.isArray(track.lanes)||track.lanes.length>16||
    track.lanes.some(l=>!point(l.a)||!point(l.b)||l.started&&!point(l.head)||!Number.isFinite(l.begin+l.span+l.width)||
     !Array.isArray(l.passed)||l.passed.length>120)))return false
  const p=t.port
  if(!p)return !(v.leg?.active&&base.wave>=9&&base.wave<=12)
  if(!point(p)||!point(p.back)||!Number.isFinite(p.time)||!v.leg?.active||base.wave<9||base.wave>12||p.area!==base.wave)return false
  if(base.wave===12)return TideCrab.valid(p.boss,v.mobs,v.landings,base.journey.route.level)
  const k=p.pack
  return !p.boss&&k&&!k.drill&&Array.isArray(k.queue)&&k.queue.length<=3&&
   k.queue.every(n=>Number.isInteger(n)&&n>0&&n<=15)&&k.queue.reduce((s,n)=>s+n,0)===v.remaining&&
   Number.isInteger(k.wave)&&k.wave+k.queue.length===3&&v.mobs.length+v.landings.length<=20
 }
 function embark(route={}){
  if(!(profile.completed&16)||pausedJourney||!atHome()||lab||trial||Lodge.isolated())return false
  boarding=Dungeons.restore(1,{...route,mode:2})
  try{beginChapter(1)}finally{boarding=null}
  return !!run.tide19
 }
 function fresh(){return {version:1,off:false,mod:'',best:0,total:0}}
 function prepare(){
  if(!boarding||lab||trial||home||wave!==1)return
  const [x,z]=Atlas.chapters[1].zones[0]
  run.tide19=fresh();run.school9=TideRelay.kit().school
  journeyRestore({chapter:1,seed:journey.seed,route:boarding,at:{x,z},rest:{x,z},seen:[0],used:[],broken:[],totems:0})
 }
 function begin(){
  if(!enabled())return
  stageStats.tide19={relay:TideRelay.create(),flash:null}
 }
 function flash(text,duration=1.14){
  if(flight())flight().flash={text,at:elapsedFight,duration}
 }
 function mount(){
  const p=arena()
  if(!p||dock?.p===p)return
  leave()
  const terrainAtMount=terrain,ground=terrain.height,old=walkmap
  const flat=(x,z)=>0
  // The harbour is a separate walkable surface. Keep the island's field and
  // its precomputed paths intact so an old camp can be restored exactly.
  terrain.height=flat
  const origin={x:p.x/METRE,z:p.y/METRE}
  function canWalk(x,z,r=.05){
   const [w,h]=limits(),a=x-origin.x,b=z-origin.z
   return Math.abs(a)<=w-r&&Math.abs(b)<=h-r&&(!p.wall||Math.abs(a)>.14+r||b>1.02+r)
  }
  function push(x,z,r=.45){
   const [w,h]=limits()
   let a=bound(x-origin.x,r-w,w-r),b=bound(z-origin.z,r-h,h-r)
   if(p.wall&&Math.abs(a)<.15+r&&b<1.04+r)a=(a<0?-1:1)*(.15+r)
   return {x:origin.x+a,z:origin.z+b}
  }
  const slide=(x,z,dx,dz,r=.425)=>push(x+dx,z+dz,r)
  const direct=(x,z,ex,ez,r=.08)=>{
   if(!p.wall)return true
   const a=x-origin.x,b=ex-origin.x
   if(Math.min(a,b)>.14+r||Math.max(a,b)<-.14-r)return true
   const t=bound(a/(a-b||1),0,1)
   return z+(ez-z)*t-origin.z>1.02+r
  }
  walkmap={...old,canWalk,push,slide,direct}
  dock={old,p,ground,terrainAtMount}
  world3D.snap=true
 }
 function leave(){
  if(!dock)return
  const {old,ground,terrainAtMount}=dock
  terrainAtMount.height=ground
  if(terrainAtMount===terrain)walkmap=old
  dock=null
  TideStage.leave();TideSound.stop()
  world3D.snap=world3D.dirty=true
 }
 function placeHero(x,z){
  Object.assign(hero,here(x,z));hero.inv=Math.max(.75,hero.inv)
  const mate=Duet.actor()
  if(mate)Object.assign(mate,here(x+1.1,z))
  goal=null;journey.next=null;leg.follow=false
 }
 function clearSurface(){
  bolts=[];droplets=[];tasks=[];hazards=[];landings=[];mobs=[];fx=[];coins=[]
  hero.trace=hero.ray=hero.glide=hero.bloom=hero.pending=null
  for(const s of skills){s.zones=[];s.zone=null;s.mine=null;s.pets=[]}
  if(hero.school)Object.assign(hero.school,{marks:[],chords18:[],anchor:null,net:null,past:[],wall:null})
  const r=TideRelay.state()
  if(r){r.chord=null;r.receipt=null;r.track=null;r.step=null;r.events=[]}
  Contact.reset();SpellStage.reset()
 }
 function enter(){
  const a=flight()
  if(!a||wave<9||wave>12)return false
  const center=toGame(destination())
  const final=wave===12
  a.port={...center,area:wave,time:0,back:loc(hero),wall:lab?.tide?.layout==='bend'&&!final}
  clearSurface();mount()
  leg.danger=true;leg.isBoss=final;leg.active=true;leg.scouted=true
  leg.guide=null;journey.hint=null
  placeHero(final?0:-7.65,final?2.42:.12)
  if(final)TideCrab.begin(a.port)
  else beginPack(a.port)
  return true
 }
 const names=['引潮堤','分流碼頭','倒鐘灣','馱燈巨蟹']
 function title(zone=wave){return names[zone-9]||'大潮遠征'}
 function beginPack(p){
  const drill=lab?.tide?.mode==='shoal'
  // Dungeons owns the expedition count. The first four teach the landing
  // pattern, then the two piers share every remaining foe, including the
  // fixed campaign bonus. A stranded count would block both exits and saves.
  const rest=remaining-4
  const queue=drill?[16]:[4,Math.floor(rest/2),Math.ceil(rest/2)]
  p.pack={wave:0,at:0,queue,
   drill,layout:lab?.tide?.layout||'split',landed:0,wait:0,peak:0,stopped:0}
  if(drill)waveSize=remaining=16
  spawn=0
  group(p)
 }
 function group(p){
  const k=p.pack,n=Math.min(remaining,k.queue[0]||0,20-mobs.length-landings.length)
  if(n<=0)return
  const size=k.queue[0],group=k.wave
  for(let j=0;j<n;j++){
   const flank=j%4,row=Math.floor(j/4)
   let x,z
   if(k.drill){
    x=[-4.35,-2.54,.55,2.26][row];z=(flank-1.5)*1.27+(k.layout==='line'?0:row<2?-.6:.6)
    if(k.layout==='line')x=-4+row*1.84
    if(p.wall&&row>=2)x+=1
   }else{
    const side=group===0?-1:group===1?1:-1
    x=group===0?-3.5:group===1?1.35+row*1.32:5.1-row*1.29
    z=(flank-1.5)*1.28+side*(wave===10?1.42:.62)
    if(group===2&&at(hero).x>2.7)x-=7.35
    if(wave===11&&group>0)z+=Math.sin(row*1.5)*1.08
   }
   const seed=lab?.tide?.seed||0
   if(seed){
    x+=Math.sin(seed*97+j*7.12)*.14;z+=Math.cos(seed*13+j*3.7)*.135
   }
   const spot=here(x,z)
   spawnEnemy(false,spot.x,spot.y,false,[2,3,4,5,10,6,7,2][(j+group*2)%8])
   const a=landings.at(-1),m=a.enemy
   if(k.drill){
    m.elite=k.layout==='line'?row===3&&(flank===0||flank===3):j===4||j===15
    m.max=m.hp=m.elite?388:179
    m.omen=0;m.charge=null
   }
   m.tideGroup=group;m.wake19=.45;m.post19=loc(spot)
   a.age=-row*.12;a.warning=.7;a.show=.18
  }
  k.queue[0]-=n
  if(!k.queue[0]){k.queue.shift();k.wave++}
  k.at=p.time;k.spawned=true
 }
 function tickPack(p,dt){
  const k=p.pack
  k.landed=mobs.length
  k.dense=(k.dense||0)+(mobs.length>=8?dt:0)
  k.peak=Math.max(k.peak,mobs.length)
  if(!mobs.length&&landings.length)k.wait+=dt
  else{k.stopped=Math.max(k.wait,k.stopped);k.wait=0}
  if(remaining>0&&k.queue.length&&mobs.length+landings.length<20&&
   (!landings.length&&mobs.length<=5||p.time-k.at>=3))group(p)
  let near=0,far=0
  const ordered=nearest().sort((a,b)=>Number(!!b.wind||!!b.charge)-Number(!!a.wind||!!a.charge)||Number(b.elite)-Number(a.elite)||dist(a,hero)-dist(b,hero))
  for(const m of ordered){
   m.wake19=Math.max(0,m.wake19-dt)
   m.reserve19=m.wake19>0||(m.k===4?far++>=2:near++>=4)
   if(m.reserve19&&!m.wind&&!m.charge){
    m.cast=Math.max(m.cast,.24);m.sprint=Math.max(m.sprint,.28);m.cool=Math.max(m.cool,.24)
   }
  }
 }
 function tick(dt){
  const p=arena()
  if(!p)return
  p.time+=dt
  if(p.boss)TideCrab.tick(p,dt)
  else tickPack(p,dt)
 }
 function finish(won){
  const t=flight()
  if(!t||lab)return
  const r=t.relay,p=t.port,c=run.tide19
  c.best=Math.max(c.best,r.best);c.total+=r.count
  if(p){
   if(won&&p.boss&&!c.finished){
    c.finished=true
    const time=Math.max(1,Math.round(p.time*10))
    c.clock=time;c.methods=p.boss.broke.map(e=>e.method)
    if(!Lodge.isolated())profile.tideBell19={best:Math.min(profile.tideBell19?.best||1e8,time),
     visits:(profile.tideBell19?.visits||0)+1,methods:[...c.methods],
     clean:c.retries?profile.tideBell19?.clean||0:Math.min(profile.tideBell19?.clean||1e8,time),
     assisted:c.retries?Math.min(profile.tideBell19?.assisted||1e8,time):profile.tideBell19?.assisted||0}
   }
   if(won&&p.boss)TideKit.release()
   leave();Object.assign(hero,p.back)
   delete t.port
  }
 }
 return {enabled,flight,arena,limits,here,at,normal,canAct,valid,liveOK,embark,prepare,fresh,begin,enter,mount,leave,placeHero,clearSurface,flash,title,tick,finish}
})()
