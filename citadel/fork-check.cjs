const assert=require('node:assert/strict')
require('./scene-fixture.cjs')(async(p,capture)=>{
 const result=await p.evaluate(()=>{
  const fail=[],ok=(v,n)=>{if(!v)fail.push(n)}
  home=false;job='ranger';profile=blankSky();profile.completed=31;profile.clears=30
  window.fork15=(c,w=2,select=null)=>{
   prefs.selectedChapter=c
   reset(false,0);journey.seed=713;phase='shop';wave=w
   Object.assign(hero,toGame(terrain.zones[w-1]))
   if(select!=null)Adventure8.select(select)
   start()
  }
  for(let c=1;c<=4;c++)for(const k of [0,1]){
   fork15(c)
   ok(leg.options15?.length===2,'two markers '+c)
   const q=leg.options15[k]
   ok(walkmap.way.length(q.x,q.z)>0,'reachable')
   goal=toGame(q)
   for(let i=0;i<450&&leg.post8;i++){
    advance(.016);moveHero(.016);elapsed+=.016;elapsedFight+=.016;journeyStep(.016)
   }
   ok(!leg.post8&&run.encounter.path===k&&run.encounter.signed15,'chose by walking '+c+' '+k)
   Object.assign(hero,toGame(destination()));enterClearing()
   ok(landings[0].enemy.elite===!!k,'elite '+c+' '+k)
   finishWave()
   ok(offers.some(id=>k?/^W/.test(id):/^[GS]/.test(id)),'compatible reward family '+c+' '+k+' '+offers)
   fork15(c,2,k)
   ok(!leg.options15&&run.encounter.path===k,'respect button '+k)
  }
  // Travel from a real camp. The spring draws from the three left behind
  // and preserves the old inscription. Undo must put the whole shelf back.
  prefs.selectedChapter=1;reset(false,0);phase='shop';journey.seed=11
  start();finishWave()
  const previous=JSON.parse(JSON.stringify(run.roll11))
  const i=offers.findIndex((id,j)=>!isCut({id})&&Finds.usable(id))
  chooseShop(i);autoPlace(storeItem)
  ok(bought===previous[i].id,'taken')
  start()
  ok(run.skipped15.length===3&&run.skipped15.every(v=>v.id!==bought),'only missed offers')
  finishWave()
  while(phase==='blessing')chooseBoon(run.choices[0])
  const copy=()=>JSON.stringify([offers,run.roll11,costs,run.shelf])
  const before=copy()
  const keep=run.protected15
  run.protected15=[3]
  ok(!Road.plans(5).length,'preserve recipe')
  run.protected15=keep
  for(let seed=11;seed<500;seed++){
   journey.seed=seed
   if(Road.event()===5)break
  }
  const spring=Road.event()===5&&Road.take(5,0)
  ok(spring,'spring')
  if(spring){
   ok(run.skipped15.some(v=>JSON.stringify(v)===JSON.stringify(run.roll11[3])),'restore old grade')
   ok(offers.length===4&&new Set(offers).size===4&&run.roll11[3].id===offers[3]&&costs[3]===costOf(offers[3])&&validate(snapshot()),'valid deal')
   undo();ok(before===copy(),'undo')
  }
  return {fail}
 })
 assert.deepEqual(result.fail,[])
 await p.evaluate(()=>{
  fork15(1)
  const [a,b]=leg.options15
  hero.x=(a.x+b.x)*METRE/2;hero.y=(a.z+b.z)*METRE/2+137
  world3D.snap=true;paintField();elapsed+=3;paintField();paintField()
 })
 await capture('fork')
 console.log('PASS 8 walk-through forks, 8 explicit paths, spring, undo')
}).catch(e=>{console.error(e);process.exitCode=1})
