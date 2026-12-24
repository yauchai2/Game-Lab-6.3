'use strict'
// Exercise live rules with every legacy preference, then move actual heroes
// through the exact warning shapes, without a roll, boost or damage override.
const assert=require('node:assert/strict')
require('./scene-fixture.cjs')(async(p,capture)=>{
 const result=await p.evaluate(()=>{
  const check=(v,s)=>{if(!v)throw Error(s)}
  home=false;profile=blankSky();prefs.selectedChapter=0
  reset(false,0)
  let checks=0,links=0
  for(const role of jobs)for(let c=0;c<5;c++)for(let mode=0;mode<3;mode++)for(let variant=0;variant<3;variant++){
   job=role
   const base=Dungeons.restore(c,{mode,variant})
   journey.chapter=c
   let reference
   for(const level of [0,1,2,3]){
    const route={...base,level}
    profile.routes={[c]:route}
    profile.clears=level*10
    profile.completed=level?31:0
    run.bird=level===3;run.hardWaves=level*4;run.heavyWaves=level
    check(JSON.stringify(Dungeons.select(c))===JSON.stringify(base),'saved route leaked a level')
    // Simulate a stale in-memory object in addition to deserializing saves.
    journey.route=route
    const summary=[]
    for(wave=1;wave<=base.size;wave++){
     check(Dungeons.level()===1,'level not pinned')
     summary.push([Dungeons.foes(),Dungeons.power(),Dungeons.vitality(0),Dungeons.vitality(3),Dungeons.boss(),Dungeons.opening()])
     checks++
    }
    const code='W9-'+c+'-'+job+'-1-4327-'+mode+'-'+level+'-'+variant+'-2'
    for(const value of mode===2?[code,code.replace('W9','F18')]:[code]){
     const slot=saveSlot('?challenge='+value)
     check(slot.suffix==='.Challenge.'+value,'old save slot lost')
     check(Dungeons.restore(c,{level:+slot.challenge8[6],mode,variant}).level===1,'route not normalized')
     links++
    }
    reference??=JSON.stringify(summary)
    check(JSON.stringify(summary)===reference,'combat varies by profile')
   }
  }
  profile=blankSky();job='knight';wave=1;reset(false,0)
  check(Dungeons.foes()===12&&Dungeons.vitality(0)===1.16&&Dungeons.power()===1.15,'first wave')
  check(!('levels' in Dungeons),'difficulty menu data')
  return {checks,links}
 })
 assert.equal(result.links,1200)
 console.log('PASS one curve, all classes, modes, variants and chapters',result)
 const room=async(role,second)=>p.evaluate(({role,second})=>{
  home=false;job=role;profile=blankSky();prefs.selectedChapter=0;reset(false,0)
  phase='shop';wave=4
  const pos=toGame(destination())
  Object.assign(hero,pos);hero.x-=165
  start();enterClearing();Wilds.tick(.01)
  landEnemies(1.3)
  const m=mobs.find(v=>v.guardian15)
  run.encounter.nodes=[]
  // An enemy restored from a previous save has no ground-fire timer.
  delete m.nextSeal
  m.watch15=.5
  Crossing.guard(m,1/60)
  if(m.nextSeal!==elapsedFight+Crossing.grove.cadence||hazards.length)throw Error('stale boss timer')
  Object.assign(m,{x:hero.x+207,y:hero.y,watch15:0,cool:0,stun:0,nextSeal:0,enraged:second})
  updateEnemy(m,1/60)
  return hazards.map(h=>({x:h.x,y:h.y,r:h.r,life:h.life}))
 },{role,second})
 for(const second of [false,true])for(const role of ['knight','warrior','mage','ranger','assassin']){
  const marks=await room(role,second)
  assert.equal(marks.length,second?3:1)
  assert.ok(marks[0].life>=1.15)
  if(role==='knight'&&process.env.CAPTURE){
   await p.evaluate(()=>{
    for(const h of hazards)h.t=h.life*.58
    elapsed+=3;elapsedFight+=.6;frameStep=1/20
    for(let i=0;i<15;i++)paintField()
    frameStep=0
   })
   await capture(second?'seal-ridge':'seal')
  }
  const escaped=await p.evaluate(()=>{
   const origin=loc(hero),c=hazards[0],boss=c.m
   if(!exposed(hero,c))throw Error('not initially targeted')
   // A normal walk after a 450 ms reaction, perpendicular to the line.
   keys.KeyS=true
   for(let i=0;i<Math.floor((c.life-.45)*60);i++){advance(1/60);moveHero(1/60)}
   delete keys.KeyS
   if(c.x!==origin.x||c.y!==origin.y)throw Error('retargeted')
   const safe=hazards.every(h=>!exposed(hero,h))
   elapsedFight=boss.sealUntil+.01
   updateEnemy(boss,1/60)
   if(boss.open15<=elapsedFight)throw Error('no counter window')
   for(let i=0;i<3;i++)Crossing.posture(boss)
   if(hazards.length)throw Error('interrupted spell can still hit')
   return {safe,metres:dist(hero,origin)/METRE}
  })
  assert.equal(escaped.safe,true,role+' sidestep '+JSON.stringify(escaped))
 }
 console.log('PASS opening fire, safe exits, counter and interrupt')
}).catch(e=>{console.error(e);process.exitCode=1})
