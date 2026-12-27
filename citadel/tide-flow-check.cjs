'use strict'
// Use the actual menu buttons and audio path. Only progression and the
// pre-wave camp are fixtures. Neither uses a player's browser profile.
const assert=require('node:assert/strict')
const scene=require('./scene-fixture.cjs'),camp=require('./tide-fixture.cjs')

scene(async (p,capture)=>{
 const progress=async mask=>p.evaluate(done=>{
  profile.completed=done
  profile.clears=done?36:0
  prefs.audio=true
  renderUI()
  saveGame()
 },mask)
 const openRoutes=async()=>{
  await p.keyboard.press('Shift+KeyM')
  await p.locator('#atlas').waitFor()
  if(!await p.locator('.routeMenu select').first().isVisible())await p.click('.turnRealm')
  return p.locator('.routeMenu select').first()
 }
 await p.evaluate(()=>{for(let i=0;i<160;i++)update(1/60);paintField()})
 await progress(0)
 await p.keyboard.press('KeyJ')
 await p.locator('dialog.inn8').waitFor()
 assert.equal(await p.locator('#tryHarbour').count(),0)
 await p.click('.inn8 button[aria-label="關閉"]')
 await p.locator('dialog.inn8').waitFor({state:'detached'})
 await progress(7)
 await p.keyboard.press('KeyJ')
 await p.click('#tryHarbour')
 await p.click('.tideJobs [data-role="ranger"]')
 await p.click('.tideWatch')
 assert.deepEqual(await p.evaluate(()=>[job,!!lab.tide.auto,!!Tide.arena().boss]),['ranger',true,true])
 await p.click('.tideTop button:has-text("退出")')
 assert.equal(await p.evaluate(()=>atHome()&&!lab&&!TidePanel.showing()),true)
 await openRoutes()
 assert.equal(await p.locator('.routeMenu option[value="4"]').count(),0)
 await p.keyboard.press('Escape') // collapse the route drawer
 await p.keyboard.press('Escape') // leave the atlas
 await p.locator('#atlas').waitFor({state:'hidden'})
 await progress(31)
 const routes=await openRoutes()
 await routes.selectOption('4')
 await p.waitForFunction(()=>document.querySelector('#routeHint')?.textContent.includes('第 9 區進入燈港'))
 for(const zone of [9,10,11,12]){
  const [name,actual]=await p.evaluate(zone=>{
   chart.section=zone
   chartMap()
   return [Tide.title(zone),$('chartFocus').textContent]
  },zone)
  assert(actual.includes(name),actual)
 }
 await capture('harbour-chart')
 await p.click('#atlas button:has-text("出航")')
 assert.deepEqual(await p.evaluate(()=>[journey.chapter,journey.route.mode,Dungeons.size(),wave,!!run.tide19,!!run.tour18]),[1,2,12,1,true,false])
 console.log('OK • chapter gates, practice, audio, harbour map and departure')
 for(const [width,height] of [[1440,810],[390,844]]){
  await p.setViewportSize({width,height})
  await camp(p,'mage',9,false,false)
  await p.evaluate(()=>{
   inventory=inventory.filter(i=>i.id!==TideRelay.kit().mod)
   renderUI()
   for(let i=0;i<120;i++)update(1/60)
   paintField()
  })
  await p.click('#tideEquip')
  const lend=p.getByRole('button',{name:/^借用/})
  await lend.click()
  assert.equal(await lend.count(),0)
  await capture('harbour-gear-'+width)
  await p.keyboard.press('Escape')
  await p.waitForFunction(()=>!TideKit.open)
  const status=await p.evaluate(()=>{
   const saved=JSON.parse(localStorage.getItem(storageKey))
   return [!!run.tide19.loan,run.tide19.loan.uid===saved.run.tide19.loan.uid,
    validate(saved),owned().filter(TideKit.loaned).length,TideKit.borrow()]
  })
  assert.deepEqual(status,[true,true,true,1,false])
 }
 console.log('OK • desktop and narrow lockers, only one loan, save valid, keyboard close')
}).catch(e=>{console.error(e);process.exitCode=1})
