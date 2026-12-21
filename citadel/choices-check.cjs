// Exercise the same item plans that the HUD displays, without rolling a new
// campaign until the saved choices and their undo rights have been checked.
const assert=require('node:assert/strict')
require('./scene-fixture.cjs')(async p=>{
 const first=await p.evaluate(()=>{
  const check=(ok,msg)=>{if(!ok)throw Error(msg)}
  const next=()=>{Object.assign(hero,toGame(destination()));finishWave()}
  const seen=[],two=[]
  for(const role of Object.keys(guild))for(let stance=0;stance<3;stance++){
   profile=blankSky();home=false;job=role;modal='';prefs.selectedChapter=0
   reset(false,stance);journey.seed=713;start();next()
   const form=Techniques.resolve(),plans=offers.map((_,j)=>TrailUI.plan(j))
   check(plans.length===4&&new Set(offers).size===4&&plans.every(t=>t.q||t.host||t.quick),role+' options')
   check(offers.includes('C07')===Finds.chestAhead(),role+' key')
   check(new Set(offers.filter(Finds.usable).map(Finds.purpose)).size>=2,role+' variety')
   if(form.id==='wand'){
    check(!plans.some(z=>z.arm||z.alt),'wand requires a vortex')
    chooseShop(2);autoPlace(storeItem);start();next()
    check(offers.includes('G20'),'no opportunity to find the vortex')
    chooseShop(offers.indexOf('G20'));autoPlace(storeItem);start();next()
    check(offers.includes(form.gem)&&TrailUI.plan(offers.indexOf(form.gem)).alt,'no follow-up for the wand')
    seen.push(form.id)
    continue
   }
   const n=plans.findIndex(q=>q.dual)
   check(n>=0&&offers[n]===form.gem,form.id+' both uses')
   const q=plans[n]
   const state=()=>JSON.stringify({offers,bag:inventory,bought,seed:journey.seed,tracked:run.wish15,
    wallet:profile.wallet,gold,materials,stash,rank:flourishRank(),roll:run.roll11})
   const before=state()
   chooseShop(n)
   check(commitPlacement(storeItem,q.q),form.id+' cast socket')
   resetChoice()
   check(Techniques.resolve().form==='base'&&inventory.some(g=>supports(inventory.find(i=>i.id===form.gem),g)),form.id+' skill')
   undo()
   check(state()===before,form.id+' undo')
   chooseShop(n)
   check(commitPlacement(storeItem,q.alt.spot),form.id+' arm socket')
   resetChoice()
   check(Techniques.resolve().form==='edge'&&flourishRank()===1,form.id+' changed arm')
   undo()
   check(state()===before,form.id+' undo twice')
   seen.push(form.id);two.push(form.id)
  }
  return [new Set(seen).size,new Set(two).size]
 })
 assert.deepEqual(first,[15,14])
 const reload=async()=>{
  await p.reload()
  if(process.env.URL)await p.click('#venture')
  await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero&&!document.querySelector("#arrival")')
  await p.evaluate(()=>{prefs.audio=false})
 }
 // No space during the first offer. Only the next eligible natural
 // deal may spend the 50% chance. A pin keeps the exact inscription.
 const offer=()=>p.evaluate(()=>[offers,run.roll11,run.wish15,run.tracked,marketRoll,run.lock,gold])
 await p.evaluate(()=>{
  profile=blankSky();job='ranger';home=false;prefs.selectedChapter=0;reset(false,0)
  journey.seed=741;run.tracked='W19+W26';start()
  Object.assign(hero,toGame(destination()));finishWave()
  if(run.wish15!=null||Finds.usable('W26'))throw Error('unavailable roll spent')
  chooseShop(2);autoPlace(storeItem);start()
  Object.assign(hero,toGame(destination()));finishWave()
  Lodge.lock(1)
 })
 const initial=await offer()
 assert.equal(initial[2].miss,true)
 assert.ok(!initial[0].includes('W26'))
 await reload()
 assert.deepEqual(await offer(),initial)
 await p.evaluate(()=>{refresh()})
 const changed=await offer()
 assert.deepEqual(changed[2],initial[2])
 assert.deepEqual(changed[1][1],initial[1][1])
 assert.equal(changed[4],1)
 assert.equal(changed[6],initial[6])
 await reload()
 assert.deepEqual(await offer(),changed)
 await p.evaluate(()=>{
  chooseShop(2);autoPlace(storeItem);start()
  Object.assign(hero,toGame(destination()));finishWave()
 })
 const promised=await offer()
 assert.ok(promised[0].includes('W26'))
 assert.equal(promised[2].miss,false)
 assert.ok(await p.evaluate('run.protected15.includes(offers.indexOf("W26"))'))
 // No free backpack cells and no free reserve slots. Both alternatives
 // must still be usable. Undo the first, reload, use the second once.
 await p.evaluate(()=>{
  profile=blankSky();job='ranger';home=false;reset(false,0);journey.seed=713;start()
  Object.assign(hero,toGame(destination()));finishWave()
  for(let y=0;y<rows;y++)for(let x=0;x<columns;x++)if(openCell(x,y)&&!at(x,y))inventory.push(make('C01',x,y))
  for(let j=0;j<slots;j++)stash[j]=make('C01')
  roll();resetChoice();changed()
 })
 const full=()=>p.evaluate(()=>JSON.stringify({offers,bag:inventory,bought,seed:journey.seed,
  wallet:profile.wallet,gold,materials,stash,rank:flourishRank(),roll:run.roll11}))
 const base=await full()
 const use=async id=>assert.ok(await p.evaluate(id=>{
  if(!offers.includes(id))return false
  const j=offers.indexOf(id)
  if(!TrailUI.plan(j).quick)return false
  chooseShop(j)
  return Finds.takeQuick(storeItem)&&flourishRank()===1&&run.supply15===id
 },id))
 await use('C02')
 await reload()
 await p.evaluate(()=>undo())
 assert.equal(await full(),base)
 await use('C04')
 assert.equal(await p.evaluate(`(()=>{
  start()
  if(run.supply15||!hero.resist15)return false
  Object.assign(hero,toGame(destination()));enterClearing()
  return hero.immune>=3&&!hero.resist15
 })()`),true)
 console.log('15 loadouts, 14 opening skill/weapon choices, vortex unlock, wish, pin, redraw, full bag, saves and undo passed.')
}).catch(e=>{console.error(e);process.exitCode=1})
