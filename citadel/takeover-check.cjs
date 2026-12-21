// Exercise the same window in which a player can tap "take over" at camp.
// Freeze the main loop, leaving browser input, layout and frame callbacks live.
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const pw=require('playwright')
;(async()=>{
 const touch=!!process.env.WK
 const b=await(touch?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  const p=await b.newPage({viewport:touch?{width:390,height:844}:{width:1366,height:768},hasTouch:touch,isMobile:touch})
  p.setDefaultTimeout(12000)
  const failures=[]
  p.on('pageerror',e=>failures.push(e.message))
  await p.addInitScript(()=>{
   const raf=requestAnimationFrame
   window.requestAnimationFrame=f=>f.name==='loop'?0:raf(f)
  })
  await p.goto(process.env.URL||pathToFileURL(__dirname+'/index.html').href)
  const hit=s=>touch?p.tap(s):p.click(s)
  if(await p.locator('#venture').count())await hit('#venture')
  await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero')
  const state=()=>p.evaluate(()=>JSON.stringify({bought,offers,marketRoll,inventory,stash,gold,seed:run.seed,crafts:run.crafts,
   stats:report,items:run.haul,uses:journey.used,history:historyStack.length,flourish:run.flourish}))
  const field=()=>p.evaluate(()=>[FieldTools.playing,$('finds').hidden,$('carry').hidden,bagOpen,TrailUI.active(),$('finds').querySelectorAll('[data-loot]').length])
  const resume=()=>p.evaluate(()=>{openModal('guide');$('autoPlay').click();leave()})
  await p.evaluate(()=>{
   prefs.audio=false
   moveToRole('ranger',0)
   start()
   $('autoPlay').click()
   Object.assign(hero,toGame(destination()))
   finishWave()
   FieldTools.tick(1/60,performance.now())
   paintField()
  })
  assert.deepEqual((await field()).slice(0,3),[true,true,true])
  const first=await state()
  await hit('#takeOver')
  assert.deepEqual(await field(),[false,false,true,true,true,4],'unclaimed drops reappear immediately')
  assert.equal(await state(),first)
  // The key that stops the pilot can itself be the first preview.
  await resume()
  await p.keyboard.press('3')
  assert.equal(await p.locator('[data-loot="2"]').getAttribute('aria-pressed'),'true')
  assert.equal(await state(),first)
  await p.keyboard.press('r')
  assert.match(await p.locator('.dropEffect').innerText(),/分叉/)
  await resume()
  await p.evaluate(()=>{
   for(let i=0;i<100&&!bought;i++)FieldTools.tick(1/60,performance.now())
  })
  assert.ok(await p.evaluate(()=>bought&&historyStack.length))
  const taken=await state()
  // On a real playthrough the page has been open much longer than
  // the 3.7 s undo hint. Its clock must start at handoff.
  await p.waitForFunction('performance.now()>3900')
  await hit('#takeOver')
  assert.deepEqual(await field(),[false,false,true,false,false,0],'already claimed stays claimed, road reopens')
  assert.ok(await p.isVisible('.unpick'),'undo is reachable on late handoff')
  assert.ok(await p.isVisible('.fieldBag'),'bag is reachable on late handoff')
  assert.equal(await state(),taken)
  await p.evaluate(()=>{for(let i=0;i<360;i++)FieldTools.tick(1/60,performance.now())})
  assert.equal(await state(),taken,'no delayed bot actions after takeover')
  await p.keyboard.press('z')
  assert.deepEqual(await field(),[false,false,true,true,true,4])
  assert.equal(await state(),first,'undo returns the same loot')
  await p.keyboard.press('3')
  await p.keyboard.press('r')
  await p.keyboard.press('Enter')
  assert.ok(await p.evaluate(()=>bought==='S01'&&Techniques.resolve().form==='edge'))
  await p.keyboard.press('Enter')
  assert.deepEqual(await p.evaluate(()=>[phase,wave,FieldTools.playing]),['fight',2,false])
  const badge=await p.evaluate(()=>{
   $('diagnostics').click()
   FieldTools.tick(1/60,performance.now()+1000)
   return $('telemetry').textContent.split(' · ')[0]
  })
  const channel=await p.evaluate(()=>document.querySelector('meta[name="farbound-channel"]')?.content)
  const label=channel==='beta'?'Beta':channel==='dev'?'開發':'正式'
  assert.equal(badge,label+(new URL(p.url()).searchParams.get('slot')==='rookie'?'新手':''))
  assert.deepEqual(failures,[])
  console.log('PASS',touch?'WebKit':'Chrome','takeover before and after claim, keyboard, undo and next area')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
