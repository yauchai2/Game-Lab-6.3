const assert=require('node:assert/strict')
require('./scene-fixture.cjs')(async(p,capture)=>{
 const counts=await p.evaluate(()=>{
  job='ranger';home=false;profile=blankSky();prefs.selectedChapter=0
  reset(false,0);journey.seed=713;start()
  Object.assign(hero,toGame(destination()));finishWave()
  chooseShop(2)
  const pickup=Finds.socket(storeItem)
  if(!pickup||!commitPlacement(storeItem,pickup.spot))throw Error('pick split')
  resetChoice();start()
  Object.assign(hero,toGame(destination()));enterClearing();landings=[]
  const state=()=>JSON.stringify([stageStats,inventory,hero.hp,hero.charge,hero.steps15,fx,
   mobs.map(m=>[m.x,m.y,m.uid,m.hp]),bolts,run,journey.seed,island.trinkets.map(t=>t.broken)])
  const d=direction(1,0,325),r=[]
  hero.x-=168
  hero.charge=.9;playAimed('D03',d)
  mobs=[[183,0],[351,-97],[351,97]].map(([x,y])=>Object.assign(mob(2,hero.x+x,hero.y+y),{hp:5000,max:5000}))
  const arm=hero.steps15
  const before=state()
  for(let i=0;i<10;i++)Sight.survey(d)
  if(before!==state())throw Error('preview caused side effects')
  const count=v=>r.push([v.paths.length,v.marks.length])
  count(Sight.survey(d))
  count(Sight.survey(direction(0,-1,325)))
  if(!Sight.survey(d).marks.some(q=>dist(q.point,mobs[0])<.01))throw Error('wrong contact')
  const prev=run.flourish
  run.flourish=3;count(Sight.survey(d))
  run.flourish=prev
  for(const id of ['maul','lance','crossbow']){
   hero.steps15={...arm,plan:{id,form:'edge'}}
   const q=Sight.survey(d)
   if(!q?.paths.length||q.paths.some(s=>!Number.isFinite(s.b.x+s.b.y)))throw Error(id)
   if(id==='crossbow'&&dist(q.marks.at(-1).point,mobs[0])===0)throw Error('blast on first target')
  }
  hero.steps15=arm
  frameStep=.02;world3D.snap=true;elapsed+=5;elapsedFight=2
  renderUI();paintField();elapsed+=1.6;paintField()
  if(!Sight.draw())throw Error('no charge guide')
  paintField()
  return r
 })
 assert.deepEqual(counts,[[3,1],[1,0],[11,1]])
 await capture('sight15')
 assert.deepEqual(await p.evaluate(()=>{
  prefs.motion=false;paintField()
  const visible=Sight.draw()
  releaseCharge()
  const hidden=!Sight.draw()
  for(let i=0;i<100;i++){elapsedFight+=1/60;advance(1/60);updateSkills(1/60)}
  return [visible,hidden,stageStats.technique.casts,stageStats.technique.hits]
 }),[true,true,1,2])
 console.log('Aim shows the first contact only, misses have no fork, releases clear it and hit both wings.')
}).catch(e=>{console.error(e);process.exitCode=1})
