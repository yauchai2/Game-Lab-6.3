const scene=require('./scene-fixture.cjs'),assert=require('node:assert/strict')
scene(async p=>{
 const target=(...o)=>require('./tide-fixture.cjs')(p,...o)
 const labs=async()=>p.evaluate(()=>[job,wave,phase,Number(elapsedFight.toFixed(5)),Tide.arena()?.boss?.act,Tide.arena()?.boss?.left.map(Math.round),mobs.length,landings.length,!!TideRelay.state()?.track,run.tide19?.loan])
 const reload=async()=>{
  const before=await labs()

  const saved=await p.evaluate(()=>{FieldTools.save();const slot=JSON.parse(localStorage.getItem(storageKey));return [saveOK,slot?.live?.length,validate(slot)]})
  assert.ok(saved[0]&&saved[1]&&saved[2],JSON.stringify(saved))
  await p.reload()
  if(process.env.URL)await p.click('#venture')
  await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero&&!document.querySelector("#arrival")')
  const after=await labs()

  assert.deepEqual(before,after)
  assert.equal(await p.evaluate(()=>modal),'recover')
  await p.evaluate(()=>{$('recoverGo').click();paintField();for(let i=0;i<12;i++)update(1/60);paintField()})
 }
 const wait=async n=>p.evaluate(n=>{for(let i=0;i<n;i++)update(1/60);paintField()},n)
 for(const zone of [9,10,11]){
  console.log(await target('mage',zone,zone===9))
  const counts=await p.evaluate(()=>[waveSize,Dungeons.foes(),remaining,Tide.arena().pack.queue.reduce((s,c)=>s+c,0)])
  assert.equal(counts[0],counts[1])
  assert.equal(counts[2],counts[3])
  await wait(29);await reload()
  await wait(41);await reload()
 }
 console.log(await target('mage',12));await wait(34);await reload()
 await wait(188);await reload()
 await wait(51);await reload()
 // Inject damage only here to isolate and test intermediate checkpoints.
 // The timing, outcome and balance suites never call hit().
 for(const act of [2,3]){
  await p.evaluate(()=>{for(const m of mobs.slice())if(m.tidePart&&!m.alias)hit(m,60000,undefined,0,null,'checkpoint');update(1/60)})
  await wait(52);await reload()
  await wait(106);await reload()
  await wait(99);await reload()
 }
 console.log('OK')
}).catch(e=>{console.error(e);process.exitCode=1})
