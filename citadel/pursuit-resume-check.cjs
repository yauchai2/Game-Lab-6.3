// Stop the real page, not just the simulation. The only frame jumps are
// preparing the first two camps and removing stragglers for the seal check.
'use strict'
const assert=require('node:assert/strict')
require('./scene-fixture.cjs')(async p=>{
 const key=k=>p.keyboard.press(k)
 const check=async v=>{
  if(!await p.evaluate(v))assert.fail(v+' '+JSON.stringify(await p.evaluate(()=>({phase,modal,bagOpen,bought,wave,
   active:TrailUI.active(),choice:offer,pack:!!Pouch.visible(),row:$('finds').innerText,held:!!Pursuit.ticket(),key:document.activeElement.tagName}))))
 }
 const state=()=>p.evaluate(()=>JSON.stringify({phase,wave,bought,offers,stash,inventory,materials,nextId,gold,
  growth:run.flourish,lock:run.lock,choice:run.offer16,ticket:run.hunt16,returned:run.return16,roll:run.roll11}))
 const roll=async live=>{
  await p.evaluate(()=>FieldTools.save())
  await check('saveOK&&!!JSON.parse(localStorage.getItem(storageKey)).live==='+live)
  const frame=()=>p.evaluate(()=>JSON.stringify([hero.hp,hero.x,hero.y,stageStats.pursuit,elapsedFight,
   leg.active,clearing,leg.trap16,remaining,enemyIndex,mobs.map(m=>[m.uid,m.hp,m.carrier]),landings.map(a=>[a.age,a.enemy.carrier]),
   droplets.map(o=>[o.x,o.y,o.owner.uid,o.scout]),run.roll11]))
  const before=await state(),combat=live&&await frame()
  await p.reload()
  if(process.env.URL)await p.click('#venture')
  await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero&&!document.querySelector("#arrival")')
  assert.equal(await state(),before)
  if(live){
   await check('modal==="recover"')
   assert.equal(await frame(),combat)
   await p.click('#recoverGo')
  }
  await p.evaluate(()=>{prefs.audio=false})
 }
 const advance=async phase=>p.evaluate(phase=>{
  for(let j=0;j<1280;j++){
   if(phase==='landing'?landings.some(a=>a.enemy.carrier&&a.age>a.warning):
      mobs.some(m=>m.carrier?.phase===phase))return
   update(1/60)
  }
  throw Error('did not reach '+phase+' '+JSON.stringify(stageStats.pursuit))
 },phase)
 await p.evaluate(()=>{
  home=false;profile=blankSky();job='ranger';prefs.selectedChapter=0
  reset(false,0);journey.seed=16273;start()
  Object.assign(hero,toGame(destination()));finishWave()
  chooseShop(2);commitPlacement(storeItem,TrailUI.plan(2).q)
  start();Object.assign(hero,toGame(destination()));finishWave();renderUI();paintField()
 })
 const raw=await state()
 await key('1');await key('k')
 assert.equal(await state(),raw)
 await roll(false)
 await key('1');await key('Enter')
 await check('bought==="W26"&&!Pursuit.ticket().go')
 await roll(false)
 await key('z')
 assert.equal(await state(),raw)
 await key('2');await key('k');await key('Enter')
 await check('bought==="G23"&&run.flourish===2')
 await key('2')
 await check('Pursuit.ticket().go&&!Pursuit.ticket().entered')
 await roll(false)
 await key('Enter')
 await check('phase==="fight"&&!leg.active')
 await key('1')
 await check('!Pursuit.ticket().go')
 await roll(true)
 await key('2')
 await check('Pursuit.ticket().go')
 await p.evaluate(()=>{leg.follow=true})
 await advance('landing');await roll(true)
 await advance('second')
 await check('stageStats.pursuit.shots===1&&Pursuit.ticket().entered')
 await roll(true)
 await p.evaluate(()=>{for(let k=0;k<31;k++)update(1/60)})
 await check('stageStats.pursuit.shots===2')
 await p.evaluate(()=>{
  prefs.motion=true;remaining=0;mobs=[];landings=[]
  sealField();update(.12)
 })
 await check('clearing>0');await roll(true)
 await p.evaluate(()=>{for(let k=0;k<60;k++)update(1/60)})
 await check('wave===4&&phase==="shop"&&run.lock===0&&offers[0]==="W26"&&run.record.length===3')
 await roll(false)
 const done=await state()
 const review=await p.evaluate(()=>{const e=TrailUI.plan(0).edit;return !!e&&!e.kept})
 await key('1')
 // A drop drifts underneath an idle pointer as the page is restored.
 await p.dispatchEvent('[data-loot="1"]','pointerenter',{pointerType:'mouse'})
 await check('document.querySelector(\'[data-loot="0"]\').getAttribute("aria-pressed")==="true"')
 await key('Enter')
 if(review){
  await check('bagOpen&&!bought')
  await p.click('.fitAndTake')
  if(await p.evaluate('bagOpen'))await p.click('#packDone')
 }
 await check('bought==="W26"&&!bagOpen&&active("W26")&&run.flourish===3')
 await roll(false)
 await key('z')
 assert.equal(await state(),done)
 console.log('PASS 9 page reloads across preview, take, switch, walk, landing, second arrow, seal, return and undo')
})
