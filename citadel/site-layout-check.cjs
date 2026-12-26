'use strict'
// Replay the actual terrain generator with a party approaching each clearing
// from the preceding one. Check geometry independently of combat or balance.
const assert=require('node:assert/strict')
const scene=require('./scene-fixture.cjs')
function runScenario({chapter:c,mode,variant,seeds}){
 prefs.audio=prefs.motion=prefs.tips=false
 home=false;modal='';job='knight';profile=blankSky();profile.completed=31;profile.clears=36
 const route=Dungeons.restore(c,{mode,variant})
 profile.routes={[c]:route};prefs.selectedChapter=c
 reset(false,0)
 const [x,z]=Atlas.chapters[c].zones[0]
 journeyRestore({chapter:c,route,at:{x,z},rest:{x,z},seed:1425,broken:[],used:[],seen:[0],totems:0})
 phase='fight';elapsedFight=.005
 const stats={total:0,stations:0,spots:0,vessels:0,missing:0,inaccessible:0,overlap:0,partial:0,blocked:0,crossings:0,relays:0,skipped:0,intersections:0}
 const bad=[]
 function record(type,info){
  if(bad.filter(t=>t[0]===type).length<2)bad.push([type,c,mode,variant,wave,journey.seed,leg.post18?.kind,info])
  stats[type]++
 }
 function check(p){
  return !Dungeons.out(p.x,p.y)&&walkmap.canWalk(p.x/METRE,p.y/METRE,.46)
 }
 for(let s=0;s<seeds;s++){
  journey.seed=[4327,19121,307,998531][s]||11321*s+13
  delete run.encounter
  for(let k=0;k<route.size*2;k++){
   wave=k+1
   if(k>=route.size)run.return18=0
   else delete run.return18
   const d=destination(),o=toGame(d)
   wave=k;journey.rest=terrain.zones[stageNumber()];wave=k+1
   leg={active:true,start:journey.rest}
   Object.assign(hero,o)
   run.record=k?[{wave:k,site18:{kind:k%5,done:true}}]:[]
   bossWave=isBoss();stageStats={};mobs=[];hazards=[];fx=[];landings=[]
   Adventure8.enter();Postroad.prepare()
   Wilds.tick(1/60);Postroad.step(1/60)
   const q=leg.post18,enc=Adventure8.state()
   // Walk time through each future terrain change. A free patch in the
   // first frame can still be occupied by an ice pillar or a mushroom later.
   const nodes=[...enc.nodes]
   const g=enc.ground15
   if(g){
    const time=elapsedFight
    for(let j=1;j<g.list.length;j++){
     elapsedFight=enc.origin+j*Landplay.period+.01
     Wilds.tick(1/60);nodes.push(...enc.nodes)
    }
    elapsedFight=time
   }
   if(enc.well&&!enc.well.done)nodes.push(enc.well)
   if(!q)throw Error('missing '+[c,mode,wave])
   stats.total++
   if(q.kind===5)continue
   stats.stations++
   if(!q.spots.length){record('missing');continue}
   for(const p of q.spots){
    stats.spots++
    if(!check(p))record('inaccessible',p)
    if(!walkmap.direct(o.x/METRE,o.y/METRE,p.x/METRE,p.y/METRE,.44))record('blocked',p)
    if(nodes.some(a=>dist(a,p)<a.r+24))record('overlap',p)
   }
   if(q.boat){
    stats.vessels++
    for(let j=0;j<=30;j++){
      const a=Postroad.course(q,j/30)
      if(!check(a)){record('partial',j);break}
      if(nodes.some(v=>dist(v,a)<v.r+24)){record('crossings',j);break}
    }
   }
   if(k>=route.size){
    stats.relays++
    if(!q.relay)record('skipped')
    else if(!check(q.relay))record('inaccessible',q.relay)
    else if(nodes.some(v=>dist(v,q.relay)<v.r+24))record('intersections',q.relay)
   }
  }
 }
 return {stats,bad}
}
scene(async p=>{
 const result={},bad=[],seeds=process.env.FULL?12:1
 for(let chapter=0;chapter<5;chapter++)for(let mode=0;mode<3;mode++)for(let variant=0;variant<3;variant++){
  if(!chapter&&mode===1)continue
  const r=await p.evaluate(runScenario,{chapter,mode,variant,seeds})
  for(let k in r.stats)result[k]=(result[k]||0)+r.stats[k]
  bad.push(...r.bad)
 }
 console.log('42 routes, outward and return',result)
 assert.equal(result.total,672*seeds)
 assert.equal(result.relays,336*seeds)
 assert.deepEqual(bad.slice(0,8),[])
}).catch(e=>{console.error(e);process.exitCode=1})
