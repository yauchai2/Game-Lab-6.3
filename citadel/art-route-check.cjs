'use strict'
// A 3D art fixture. Force encounters, then drive the real interactions and
// real cast/recovery state. No sampling of fake health or win probability.
const assert=require('node:assert/strict')
const scene=require('./scene-fixture.cjs')
scene(async(p,capture)=>{
 const issues=[]
 p.on('console',m=>{if(m.type()==='error')issues.push(m.text().slice(0,256))})
 await p.evaluate(()=>{
  prefs.motion=prefs.minimal=true
  prefs.tips=false
  const roles=['knight','warrior','mage','ranger','assassin']
  window.need=(t,label)=>{if(!t)throw Error(label+' · '+[journey.chapter,wave,journey.route.mode])}
  window.part=name=>world3D.scene.getObjectByName('parcel/'+name)?.count||0
  window.directions19=['E','SE','S','SW','W','NW','N','NE']
  window.go19=(c,mode)=>{
   if(Duet.mode)Duet.stop()
   pausedJourney=null;profile=blankSky();profile.completed=31;profile.clears=36
   profile.routes={[c]:Dungeons.restore(c,{mode})}
   prefs.selectedChapter=c;job=roles[c];home=false;modal='';reset(false,0)
   journey.seed=8912
   return mode===0?Array.from({length:Dungeons.size()},(_,j)=>1+j):journey.route.bosses
  }
  window.enter19=n=>{
   phase='shop';wave=n;start();hero.inv=90
   Object.assign(hero,toGame(destination()));enterClearing();Wilds.tick(.016)
   mobs=[];landings=[];hazards=[];spawn=12;remaining=0
   Postroad.step(.467);elapsedFight+=.69
   world3D.snap=true;frameStep=.06;paintField()
   const w=world3D,q=leg.post18
   need(q?.laid&&q.c===journey.chapter,'No current event')
   const el=destination()
   const court=w.uniform.uArenas.value.find(a=>a.x===el.x&&a.y===el.z)
   if(bossWave)need(court&&court.w===Dungeons.tier(),'wrong court')
   const pieces=['petalGold1','silkPennant','lampCrown','hearth','brassCup']
   if(q.kind<5){
    need(q.spots.length&&part(pieces[q.kind]),'absent model '+pieces[q.kind])
    const arr=q.boat?[q.boat]:q.spots
    const wells=w.uniform.uWells.value
    need(wells.filter(a=>a.z>0).length===arr.length,'stray glow')
    for(const [i,p] of arr.entries()){
     const a=wells[i]
     need(a.x===p.x/METRE&&a.y===p.y/METRE&&a.z===q.kind+1,'off-centre glow')
    }
   }else need(!w.uniform.uWells.value.some(p=>p.z>0),'light leaked')
   return [q.name,q.kind,!!bossWave]
  }
  window.switch19=()=>{
   const w=world3D,q=leg.post18,k=q.kind
   function touch(h){
    Object.assign(hero,loc(h))
    if(k===4)playMove('C08','SE')
    Postroad.step(.021);paintField()
   }
   if(k===1){
    touch(q.boat)
    need(q.lit>0&&part('bowFoam'),'boat did not move')
    const value=q.lit
    hero.x+=260;Postroad.step(.05);paintField()
    need(q.lit===value&&!part('bowFoam'),'boat moved alone')
    for(let i=0;i<290&&!q.done;i++){
     Object.assign(hero,loc(q.boat));Postroad.step(1/60)
    }
   }else if(k!==5){
    for(const [i,pos] of q.spots.entries()){
     touch(pos)
     if(k===0){
      need(pos.on&&part('outerBloom'),'flower underfoot')
      Postroad.step(.49);need(!q.done,'early pollen')
      Postroad.step(.15)
     }
     if(k===2){
      need(pos.on&&part('lampCrown'),'lit base')
      if(!i)need(!part('lampPleats')&&!part('lampHeart'),'light leaked before unfurl')
      Postroad.step(.154);paintField()
      need(part('lampPleats')>=i+1&&part('lampHeart')>=i+1,'missing 3D lantern '+i)
     }
     if(k===3&&i===0)need(q.coal&&part('fire'),'carried light')
     if(k===4)need(pos.on&&part('bellTongue'),'bell')
     playMove('A01','SE')
    }
   }
   need(k===5||q.done,'incomplete')
   Postroad.step(.449);paintField()
   if(k===3)need(!part('fire')&&part('hearth')>=2,'dropped fire')
   if(journey.route.mode===0){
    if(q.c===1&&wave===4)need(w.uniform.uReflection.value.z>0,'lighthouse')
    if(q.c===2&&wave===5)need(part('mossPane')===1,'apothecary')
    if(q.c===3&&wave===6)need(part('warmPane')>=2,'shutters')
    if(q.c===4&&wave===9)need(part('silkWeather'),'pennant')
   }
   const before=JSON.stringify(q)
   prefs.motion=false;paintField()
   need(w.uniform.uReflection.value.z===0&&!part('beeDust')&&!part('embers'),'reduced motion')
   prefs.motion=true;paintField()
   need(JSON.stringify(q)===before,'presentation mutated progress')
   return q.done
  }
  window.cast19=()=>{
   const w=world3D,d=toGame(destination())
   Object.assign(hero,d);mobs=[];hazards=[];fx=[]
   const m=mob(0,d.x+70,d.y-135)
   mobs=[m];m.hp=m.max*.78
   const n=3*journey.chapter+Dungeons.tier()
   need(m.k===3&&Bearing.read(m)==null,'unexpected initial posture')
   Seasons.tell(m)
   const tells=hazards.filter(h=>h.m===m)
   need(tells.length>0,'missing strike')
   for(const h of tells)h.t=.307
   m.chant=.223;world3D.snap=true;paintField()
   const rig=()=>w.players.pool[actorId(m)].batch[0]
   const bones=()=>Array.from(rig().material.uniforms.pose.value)
   const state=()=>rig().material.uniforms.bearing.value
   const up=bones()
   need(up.every(Number.isFinite)&&state().x===n&&state().y>0,'cast rig')
   const before=JSON.stringify([m,tells])
   prefs.motion=false;paintField()
   need(state().y>0&&bones().every(Number.isFinite),'motion off')
   prefs.motion=true;paintField()
   need(before===JSON.stringify([m,tells]),'pose changed a strike')
   m.breakUntil=elapsedFight+1
   paintField();need(state().y>0&&state().z>0,'overlapping hazards')
   hazards=[];m.chant=0;paintField()
   need(state().y===0&&state().z>0&&bones().some((x,i)=>Math.abs(x-up[i])>.09),'missing recovery')
   m.breakUntil=0;paintField()
   need(state().y===0&&state().z===0,'stuck pose')
   return n
  }
  window.depart19=()=>{
   mobs=[];hazards=[];remaining=0;fx=[];landings=[]
   sealField()
   const w=world3D,open=wave!==Dungeons.size()
   clearing*=.47;paintField()
   const {x,y,z}=w.uniform.uReflection.value
   if(open){
    const r=terrain.routes.find(a=>!a.side&&a.from===stageNumber()&&a.to===stageNumber(wave+1))
    need(z>0&&r&&r.line.some(p=>Math.hypot(p.x-x,p.z-y)<1.6),'wrong exit')
   }else need(z===0,'decorative exit')
   clearing=0;paintField()
  }
  window.fire19=()=>{
   const w=world3D,a=w.players.hero
   const {x,z}=w.state,y=w.data.height(x,z)
   let n=0
   for(const role of roles)for(const dir of directions19){
    a.setPose({role,branch:discipline(role,0).id,id:'A01',index:0,t:0,dir},x,y,z,elapsed,false)
    const p=w.players.carry(1,0),gap=Math.min(...[true,false].map(v=>w.players.hand(1,v).distanceTo(p)))
    need(gap>.11&&gap<.87&&a.material.uniforms.uSpark.value.w>0,'grip '+role+' '+dir)
    n++
   }
   return n
  }
 })
 const report=[],styles=new Set()
 let hands=0,tells=0
 for(let c=0;c<5;c++)for(const mode of [0,1,2]){
  const stages=await p.evaluate(([c,m])=>go19(c,m),[c,mode])
  for(const n of stages){
   const [name,kind,boss]=await p.evaluate(n=>enter19(n),n)
   if(mode===0)await capture('zone-'+(c+1)+'-'+n)
   if(!hands&&kind===3)hands=await p.evaluate(()=>fire19())
   const done=await p.evaluate(()=>switch19())
   if(boss){
    styles.add(await p.evaluate(()=>cast19()));tells++
   }
   await p.evaluate(()=>depart19())
   report.push({c,n,mode,kind,done,boss,name})
  }
 }
 // The contact texture is shared with shadows. Exercise actual boot poses,
 // keeping collision, storage and new draw submissions out of the test.
 const prints=await p.evaluate(()=>{
  go19(3,0);enter19(1)
  const w=world3D,c=w.foot,draw=c.ellipse,origin=toMetres(hero),s=w.data.samples
  const names=['knight','warrior','mage','ranger','assassin']
  const counts=[]
  let seen=0,peak=0
  c.ellipse=function(...a){
   if(a[0]===.087){
    const m=c.getTransform()
    need([m.e,m.f,m.a,m.b].every(Number.isFinite),'invalid print')
    seen++
   }
   return draw.apply(this,a)
  }
  let track
  for(let i=-30;i<30&&!track;i++){
   const start={x:origin.x-3,z:origin.z+i*.21}
   if(Array.from({length:135},(_,j)=>j).every(j=>{
    const a=Atlas.index(start.x+(j%45)*.141,start.z+Math.floor(j/45)*.34-.34)
    return s.deck[a]<-80&&s.stone[a]>.2&&s.water[a]>.2&&s.pool[a]>.2
   }))track=start
  }
  need(track,'missing test path')
  const paint=(k,mode,override={},floor)=>{
   const id=mode===0?'C01':'A02',index=(k*2)%(mode===0?16:12)
   seen=0
   const state={...makeFrame(null),...track,time:k*.093,actors:[],hero:{id,index,t:index/20,dir:'E'},...override}
   state.x+=k*.3
   if(floor){
    const m=w.data.samples
    // Substitute only the queried surface. Never write into the actual map.
    w.data.samples={...m,[floor]:new Proxy({},{get:()=>floor==='deck'?1:-1})}
    try{w.frameAt(state,.033)}finally{w.data.samples=m}
   }else w.frameAt(state,.033)
   peak=Math.max(peak,seen)
   return seen
  }
  try{
   for(const [i,name] of names.entries()){
    job=name
    paint(0,0,{motion:false})
    let total=0
    for(let k=0;k<19;k++)total+=paint(k,i%2)
    need(total>0,'missing steps '+name)
    counts.push(total)
    need(!paint(19,0,{motion:false}),'motion off')
    for(let k=0;k<18;k++)need(!paint(k,0,{},['deck','water','pool','stone'][k%4]),'incorrect snow material')
    need(!paint(90,0),'stale footprint')
   }
   need(peak<13,'unbounded footprint buffer')
   return counts
  }finally{c.ellipse=draw}
 })
 assert.equal(prints.length,5)
 await p.evaluate(()=>{
  go19(0,0);enter19(1)
  const w=world3D,wet=w.uniform.uRipples.value
  const [x,z]=terrain.book.pools[0],q=toGame({x,z})
  const r={time:0,motion:true,splashes:journey.splashes}
  rustle(q.x,q.y,1.3)
  need(r.splashes.length===1,'water contact')
  w.ripples(r)
  need(wet[0].w===1&&wet[0].x===x&&wet[1].w===0,'water position')
  r.splashes[0].t=.4
  w.ripples({...r,partner:{id:'A02',x:x-.3,z}})
  need(wet[0].w===1&&wet[1].w>.4&&wet[1].w<.52,'second water contact')
  w.ripples({...r,motion:false})
  need(wet[0].w===0,'reduced motion water')
  r.splashes[0].t=.79;w.ripples(r)
  need(wet[0].w===0,'no old wake')
  const deck=terrain.samples.deck,i=Atlas.index(x,z),was=deck[i]
  try{
   deck[i]=1;rustle(q.x,q.y)
   need(r.splashes.length===1,'no splash on the bridge')
  }finally{deck[i]=was}
  go19(3,0);enter19(1)
  const [x2,z2]=terrain.book.pools[0],n=journey.splashes.length
  rustle(x2*METRE,z2*METRE)
  need(journey.splashes.length===n,'no splash on ice')
 })
 assert.equal(report.length,56)
 assert.equal(report.filter(r=>r.mode===0&&r.done).length,31)
 assert.equal(styles.size,15)
 assert.equal(hands,40)
 assert.deepEqual(issues,[])
 console.log('PASS · 36 main sites, 31 deliveries, 20 short/expedition bosses,',tells,'casts and openings, 15 rigs, 40 wrists, 5 sets of snow prints')
}).catch(e=>{console.error(e);process.exitCode=1})
