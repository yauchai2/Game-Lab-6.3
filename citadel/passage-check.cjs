// State jumps are test setup only. Exercise the released UI with real browser inputs.
const pw=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const touch=!!process.env.WK
 const b=await(touch?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  const p=await b.newPage({hasTouch:touch,isMobile:touch,viewport:{width:390,height:844}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  const hit=s=>touch?p.tap(s):p.click(s)
  const boot=async()=>{
   await hit('#venture')
   await p.waitForFunction(()=>!document.querySelector('#arrival')&&initialized)
  }
  p.setDefaultTimeout(12000)
  await p.goto(process.env.URL||'http://127.0.0.1:8112')
  await boot()
  await p.evaluate(()=>{start();finishWave();renderUI();paintField()})
  const record=()=>p.evaluate(()=>JSON.stringify({offers,bought,inventory,gold,wallet:profile.wallet,nextId,stash}))
  const initial=await record()
  const drops='.fieldDrop',split='[data-loot="2"]'
  await p.waitForSelector(drops)
  assert.equal(await p.locator(drops+':visible').count(),4)
  assert.equal(await p.locator('dialog[open],#card:visible,.deal:visible,#carry:visible').count(),0)
  await p.reload();await boot()
  await p.waitForSelector(drops)
  assert.equal(await record(),initial)
  for(const [width,height] of [[320,568],[844,390],[768,1024],[1280,720],[390,844]]){
   await p.setViewportSize({width,height})
   await p.waitForFunction(()=>window.TrailUI?.active()&&document.querySelectorAll('.fieldDrop').length===4)
   for(let j=0;j<4;j++){
    const s='[data-loot="'+j+'"]'
    if(touch)await hit(s)
    else await p.hover(s)
    assert.equal(await p.getAttribute(s,'aria-pressed'),'true')
    const safe=await p.evaluate(()=>[...document.querySelectorAll('.fieldDrop,.takeDrop,.fieldBag,.pickInfo')].every(b=>{
     const r=b.getBoundingClientRect()
     return r.width>0&&r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&b.scrollWidth<=b.clientWidth+2
    }))
    assert.ok(safe,[width,height,j].join('/'))
   }
   assert.equal(await record(),initial)
  }
  if(touch)await hit(split)
  else await p.keyboard.press('3')
  assert.equal(await p.getAttribute(split,'aria-pressed'),'true')
  await hit('.takeDrop')
  assert.ok(await p.evaluate(()=>bought==='S01'&&inventory.some(i=>i.id===bought)&&validate(JSON.parse(localStorage.getItem(storageKey)))))
  await hit('.unpick')
  // Undo restores the equipment and currency. Allocated item IDs stay monotonic.
  assert.deepEqual({...JSON.parse(await record()),nextId:null},{...JSON.parse(initial),nextId:null})
  await hit(split);await hit('.takeDrop')
  const paid=await record()
  assert.equal(JSON.parse(paid).bought,'S01')
  await p.reload();await boot()
  assert.equal(await record(),paid)
  assert.equal(await p.locator('.fieldDrop:visible').count(),0)
  // The light described in the touch guide must still lead onward after reload.
  if(touch){
   const hint=await p.locator('.pathNote').innerText()
   assert.match(hint,/輕觸光點前進/)
   await p.keyboard.press('h')
   await hit('#manual');await hit('[data-topic="gear"]')
   assert.ok((await p.locator('#packHelp').innerText()).includes('輕觸光點前進'))
   await hit('#resume')
   assert.equal(await record(),paid,'reading help changed the claimed item')
  }
  await p.waitForFunction(()=>Waywind.visible)
  await p.waitForFunction(()=>{const a=TrailUI.onward();return a&&Waywind.hit(world3D.project(a.x,a.z,a.h))})
  const pt=await p.evaluate(()=>{
   const a=TrailUI.onward(),q=world3D.project(a.x,a.z,a.h),r=$('field').getBoundingClientRect()
   return [r.x+q.x*r.width/1200,r.y+q.y*r.height/676]
  })
  if(touch)await p.touchscreen.tap(...pt)
  else await p.mouse.click(...pt)
  await p.waitForFunction(()=>phase==='fight'&&wave===2)
  await p.evaluate(()=>{finishWave();renderUI();paintField()})
  await hit('[data-loot="0"]')
  await hit('.takeDrop')
  await p.keyboard.press('Enter')
  assert.ok(await p.evaluate(()=>wave===3&&phase==='fight'))
  await p.evaluate(()=>{finishWave();renderUI();paintField()})
  if(touch)await hit('.fieldBag')
  else{
   await p.click(drops,{button:'right'})
   assert.equal(await p.locator('.fieldDrop.comparing').count(),1)
   assert.ok(await p.evaluate(()=>TrailUI.active()&&!bought))
   await p.keyboard.press('b')
  }
  assert.ok(await p.evaluate(()=>!TrailUI.active()&&bagOpen&&!bought&&Pouch.visible()))
  assert.deepEqual(errors,[])
  console.log('PASS',touch?'WebKit':'Chrome','20 previews, confirm, undo, reload, continue, advanced')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
