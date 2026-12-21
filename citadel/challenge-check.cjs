// Fixed-seed challenge replays use standard equipment, an isolated slot,
// and stable encounter, inscription, blessing and reward streams.
const assert=require('node:assert/strict')
require('./scene-fixture.cjs')(async(p,capture)=>{
 const ready=async()=>{
  if(process.env.URL)await p.click('#venture')
  await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero&&!document.querySelector("#arrival")')
 }
 const original=await p.evaluate(()=>{
  profile.wallet=67;gold=67;saveGame()
  return [storageKey,localStorage.getItem(storageKey),job,profile.wallet]
 })
 const code='W9-1-ranger-0-8539-0-0-1-3'
 const url=new URL(p.url());url.searchParams.set('challenge',code)
 await p.goto(url.href);await ready()
 const check=async expr=>assert.ok(await p.evaluate(expr),expr)
 await check('Lodge.isolated()&&phase==="fight"&&wave===1&&gold===0&&Schools.at()===3')
 const key=await p.evaluate('storageKey')
 assert.notEqual(key,original[0])
 await p.evaluate(()=>{
  finishWave()
  const idx=offers.findIndex(id=>!isCut({id})&&Finds.usable(id))
  chooseShop(idx);autoPlace(storeItem)
  Adventure8.select(1);start()
 })
 await check('Adventure8.state()?.path===1&&wave===2&&Lodge.best().zone===1')
 const entry=await p.evaluate('JSON.stringify([run.encounter,run.lastShelves,run.skipped15,run.dry11])')
 // Simulate interruption before a live checkpoint is available.
 await p.evaluate(()=>{
  const s=JSON.parse(localStorage.getItem(storageKey));delete s.live
  localStorage.setItem(storageKey,JSON.stringify(s))
  home=false;reset(false);loadGame(true)
  if(phase!=="shop")throw Error("no preparation recovered")
  start()
 })
 assert.equal(await p.evaluate('JSON.stringify([run.encounter,run.lastShelves,run.skipped15,run.dry11])'),entry)
 const route=()=>p.evaluate(()=>{
  const data=[]
  for(let w=1;w<=6;w++){
   if(phase!=='fight'||wave!==w)throw Error('expected fight '+w)
   // Deliberately consume cosmetic entropy between cycles.
   for(let i=0;i<elapsed+4;i++)Math.random()
   elapsed+=.8;elapsedFight=4.1+w
   Object.assign(hero,toGame(destination()));enterClearing()
   const {pack,layout,path,rare}=run.encounter
   const foes=landings.map(x=>[x.enemy.type,x.enemy.hp,x.enemy.elite])
   finishWave()
   data.push({pack,layout,path,rare,foes,offers:[...offers],runes:structuredClone(run.roll11),boons:[...run.choices]})
   if(w===6)break
   if(phase==='blessing')chooseBoon(run.choices[1])
   const choices=offers.map((id,j)=>({id,j,...TrailUI.plan(j)}))
   const q=choices.find(i=>i.host||i.q||i.quick)||choices[0]
   chooseShop(q.j)
   const ok=q.quick?Finds.takeQuick(storeItem):q.host?socketGem(storeItem,q.host):q.q||q.slot>=0?commitPlacement(storeItem,q.q,q.slot):salvageReward(storeItem)
   if(!ok)throw Error('failed choice '+q.id)
   if(Adventure8.routes())Adventure8.select(0)
   start()
  }
  return data
 })
 const retry=async()=>{
  await p.locator('#finish').getByRole('button',{name:'再試同題'}).click()
  await check('phase==="fight"&&wave===1&&Lodge.isolated()&&gold===0&&run.seconds===0')
 }
 await p.evaluate('Lodge.challenge(challenge8)')
 const a=await route()
 assert.equal(a[2].boons.length,3)
 await check('phase==="victory"&&Lodge.best().zone===6&&Lodge.best().seconds===46')
 await capture('challenge15')
 await retry()
 assert.deepEqual(await route(),a)
 await p.reload();await ready()
 await check('phase==="victory"&&Lodge.isolated()&&Lodge.best().zone===6')
 await retry()
 await p.evaluate(()=>{
  inventory=inventory.filter(i=>!i.id.startsWith('C'))
  hero.hp=1;hero.guard=hero.shield=hero.inv=0;run.rescue=true
  const m=mob(2,hero.x+18,hero.y);m.cool=0
  attackPlayer(m)
 })
 await check('phase==="lose"&&Lodge.best().zone===6')
 assert.equal(await p.evaluate(k=>localStorage.getItem(k),original[0]),original[1])
 await p.locator('#finish').getByRole('button',{name:'返回原旅程'}).click()
 await p.waitForURL(url=>!url.searchParams.has('challenge'))
 await ready()
 assert.deepEqual(await p.evaluate('[storageKey,job,profile.wallet]'),[original[0],...original.slice(2)])
 console.log('PASS same challenge twice, immediate interruption, deterministic blessings, best score, defeat and isolated return')
}).catch(e=>{console.error(e);process.exitCode=1})
