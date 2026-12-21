const assert=require('node:assert/strict')
require('./scene-fixture.cjs')(async(p,capture)=>{
 const summary=await p.evaluate(()=>{
  const failures=[],results=[]
  const check=(q,s)=>{if(!q)failures.push(s)}
  home=false;job='ranger';profile=blankSky();prefs.selectedChapter=0;profile.clears=3
  window.room15=(w=4)=>{
   reset(false,0);phase='shop';wave=w
   const a=destination()
   Object.assign(hero,toGame(a));hero.x-=165
   start();enterClearing();Wilds.tick(.01)
   return loc(hero)
  }
  room15(3);landEnemies(1.4)
  const elite=mobs.find(m=>m.chargeLesson)
  check(elite?.elite,'lesson missing')
  updateEnemy(elite,1/60)
  check(elite?.charge?.lesson,'vanguard did not signal')
  for(const fps of [15,30,60,120]){
   const pos=room15()
   check(run.encounter.nodes.length===2,'no pillars')
   const w=landings.find(a=>a.enemy.guardian15)?.enemy
   if(!w)throw Error('missing guardian')
   landEnemies(1.3)
   for(let f=0;f<fps*1.4;f++)updateEnemy(w,1/fps)
   check(!w.wind&&!w.charge,'no watch')
   run.encounter.nodes=[]
   Object.assign(w,{x:pos.x+218,y:pos.y,watch15:0,cool:0,stun:0})
   updateEnemy(w,1/fps)
   const charge=w.charge
   check(charge?.wind===1,'no rush')
   hero.y+=32
   const cycle=()=>{elapsedFight+=1/fps;updateEnemy(w,1/fps)}
   while(w.charge&&!charge.locked)cycle()
   const vector={...charge.aim}
   check(Math.abs(vector.y)>.04,'no tracking')
   const hp=hero.hp
   hero.inv=0
   // Side-walk at ordinary running-free speed after the lock. No dodge button.
   let frames=0
   keys.KeyS=true
   while(w.charge&&frames++<fps){
    advance(1/fps);moveHero(1/fps);cycle()
   }
   delete keys.KeyS
   check(!w.charge&&hero.hp===hp&&stageStats.gate.evaded===1,'evade '+fps)
   check(charge.aim.x===vector.x&&charge.aim.y===vector.y,'late retarget')
   Object.assign(hero,pos);Object.assign(w,{x:pos.x+214,y:pos.y,stun:0,cool:0})
   run.encounter.nodes=[{x:pos.x+110,y:pos.y,r:42}]
   startRush(w)
   for(let i=0;i<fps*1.5&&w.charge;i++)cycle()
   check(run.encounter.nodes[0].gone&&w.stun>=1.59&&w.cracks15===1&&hero.hp===hp,'wall '+fps)
   const e={charge:true,main:true}
   Crossing.stagger(w,e);Crossing.stagger(w,e)
   check(w.cracks15===2,'repeat heavy')
   Crossing.stagger(w,{charge:true,main:true})
   check(stageStats.gate.breaks===1&&!w.cracks15,'posture')
   for(let j=0;j<5;j++)Crossing.posture(w)
   check(stageStats.gate.breaks===1&&!w.cracks15,'break protection')
   Object.assign(w,{stun:0,cool:0,x:pos.x+54,y:pos.y})
   updateEnemy(w,1/fps)
   check(w.wind?.duration===.85,'sweep telegraph')
   hero.x+=121
   for(let j=0;j<fps;j++)cycle()
   check(hero.hp===hp&&w.stun>0,'sweep back')
   w.hp=w.max*.49;Crossing.reinforce()
   check(landings.filter(a=>a.entry15).length===2,'flank lanes')
   const summoned=mob(2,w.x,w.y)
   mobs.push(summoned)
   hazards.push({m:summoned});droplets.push({m:summoned})
   hit(w,1e7)
   check(!mobs.length&&!remaining&&!landings.length&&!hazards.length&&!droplets.length,'pending attacks')
   check(stageStats.kills===1,'ghost rewards')
   for(let i=0;i<fps*.25&&!clearing&&phase==='fight';i++)update(1/fps)
   check(clearing>0||phase==='victory','stalled')
   results.push({fps,walk:hero.speed,...stageStats.gate})
  }
  return {failures,results}
 })
 console.table(summary.results)
 assert.deepEqual(summary.failures,[])
 for(const mode of ['track','lock','sweep']){
  await p.evaluate(mode=>{
   const pos=room15()
   landEnemies(1.3)
   const w=mobs.find(m=>m.guardian15)
   Object.assign(w,{x:pos.x+(mode==='sweep'?66:217),y:pos.y,watch15:0,cool:0,cracks15:2,chip15:0})
   elapsedFight=3;elapsed+=4
   updateEnemy(w,1/60)
   if(w.charge)moveRush(w,mode==='track'?.42:.78)
   if(w.wind)w.wind.left=.4
   for(let j=0;j<3;j++)paintField()
  },mode)
  await capture('guardian-'+mode)
 }
 console.log('PASS guardian, lock, ordinary walk, break, sweep, clean finish')
}).catch(e=>{console.error(e);process.exitCode=1})
