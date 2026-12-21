// Kill the page while the new geometry and combat callbacks are active.
// Reload the shipped entry point rather than copying variables between frames.
const assert=require('node:assert/strict')
require('./scene-fixture.cjs')(async p=>{
 const reload=async expr=>{
  await p.evaluate(()=>{
   FieldTools.save()
   if(!saveOK||!JSON.parse(localStorage.getItem(storageKey)).live)throw Error('live checkpoint missing: '+Checkpoints.reason)
  })
  const before=await p.evaluate(expr)
  await p.reload()
  if(process.env.URL)await p.click('#venture')
  await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero&&!document.querySelector("#arrival")')
  assert.equal(await p.evaluate('modal'),'recover')
  assert.deepEqual(await p.evaluate(expr),before)
  await p.click('#recoverGo')
  await p.evaluate(()=>{prefs.audio=false})
 }
 const check=async expr=>assert.ok(await p.evaluate(expr),expr)
 // A wave has wetted the same foe as well as the hero. Reopening is not
 // a second contact, and the slowdown Map must still be the original Map.
 await p.evaluate(()=>{
  prefs.selectedChapter=1;home=false;profile=blankSky()
  profile.clears=30;profile.completed=31;job='knight'
  reset(false,0);journey.seed=713;start()
  Object.assign(hero,toGame(destination()));enterClearing()
  landEnemies(2);hero.inv=0;Wilds.tick(.01)
  const g=Landplay.read()
  Object.assign(mobs[0],{x:g.x,y:g.y})
  elapsedFight=run.encounter.origin+3.625;Wilds.tick(.016)
 })
 await check('hero.chill>0&&mobs[0].wet>0')
 const terrain='[stageStats.land,run.encounter,elapsedFight,hero.x,hero.y,hero.chill,leg.active,journey.seed]'
 await reload(terrain)
 await check('Landplay.read().swept&&mobs[0].rates instanceof Map&&Landplay.read().list===stageStats.land.list')
 await p.evaluate(()=>{
  if(hero.inv<.8)throw Error("recovery grace missing")
  hero.inv=0;hero.chill=0;Wilds.tick(.016)
  if(hero.chill||stageStats.land.tide!==1)throw Error('repeated contact')
  prefs.selectedChapter=3;reset(false,0);journey.seed=713;start()
  Object.assign(hero,toGame(destination()));enterClearing()
  landEnemies(2);hero.inv=0;Wilds.tick(.01)
  const g=Landplay.read(),pillar=run.encounter.nodes[0]
  Object.assign(pillar,Landplay.world(g,-45,0));Object.assign(hero,Landplay.world(g,48,0))
  anim.aim={x:-g.dx,y:-g.dy};slash(33,164,1.3,'heavy')
 })
 await check('run.encounter.nodes[0].gone&&stageStats.land.broken>0')
 await reload(terrain)
 await check('run.encounter.nodes[0].gone&&stageStats.land.broken>0')
 await p.evaluate(()=>{
  const g=Landplay.read()
  hero.inv=0;elapsedFight=run.encounter.origin+4.22;Wilds.tick(.016)
  if(!hero.chill)throw Error('a destroyed pillar still blocked the ice')
  prefs.selectedChapter=0;job='ranger';reset(false,0);journey.seed=713;start();finishWave()
  const j=offers.indexOf('S01')
  if(j<0)throw Error('missing split')
  chooseShop(j)
  if(!commitPlacement(storeItem,Finds.socket(storeItem).spot,-1))throw Error('no placement')
  start();Object.assign(hero,toGame(destination()));enterClearing()
  const mid=toGame(destination())
  landings=[];mobs=[];tasks=[];bolts=[]
  Object.assign(hero,{x:mid.x-188,y:mid.y,school:null,moon:false,chargePips:0,paths:{}})
  mobs=[[190,0],[445,-133],[445,133]].map(([x,y])=>
   Object.assign(mob(2,hero.x+x,hero.y+y),{hp:5000,max:5000,practice:true}))
  Techniques.begin();elapsedFight=2;hitPause=0;playMove('A01','E')
  playAimed('A04',direction(1,0,190))
  for(let i=0;i<90&&stageStats.technique.casts<1;i++){
   elapsedFight+=1/60;advance(1/60);updateSkills(1/60)
  }
 })
 await check('stageStats.technique.casts===1&&stageStats.technique.hits===0&&bolts.filter(b=>b.event?.art).length===2')
 await reload('[stageStats.technique,elapsedFight,mobs.map(m=>m.hp),hero.steps15.plan,bolts.map(b=>[b.x,b.y])]')
 await check('(()=>{const [a,b]=bolts.filter(b=>b.event?.art);return a.event.targets===b.event.targets&&a.event.targets instanceof Set&&a.event.targets.has(mobs[0].uid)})()')
 await p.evaluate(()=>{for(let i=0;i<80;i++){elapsedFight+=1/60;advance(1/60);updateSkills(1/60)}})
 await check('stageStats.technique.hits===2&&stageStats.technique.casts===1&&mobs.filter(m=>m.hp<5000).length===3')
 console.log('PASS live reload on wetted targets, broken ice cover and two in-flight arrows sharing one hit budget')
}).catch(e=>{console.error(e);process.exitCode=1})
