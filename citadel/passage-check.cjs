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
  await p.goto(process.env.URL||'http://127.0.0.1:8112')
  await boot()
  await p.evaluate(()=>{start();finishWave();renderUI()})
  await p.waitForSelector('#reward13[open]')
  const record=()=>p.evaluate(()=>JSON.stringify({offers,bought,inventory,gold,nextId,stash}))
  const initial=await record()
  for(const [width,height] of [[320,568],[844,390],[768,1024],[1280,720],[390,844]]){
   await p.setViewportSize({width,height})
   for(let j=1;j<=4;j++){
    const s='.rack13 button:nth-child('+j+')'
    if(touch)await hit(s)
    else await p.hover(s)
    assert.equal(await p.getAttribute(s,'aria-pressed'),'true')
    assert.ok(await p.evaluate(()=>{const d=document.querySelector('#reward13');return d.scrollWidth<=d.clientWidth+1}))
   }
   assert.equal(await record(),initial)
  }
  const split='.rack13 button:nth-child(3)'
  if(touch)await hit(split)
  else await p.keyboard.press('3')
  assert.equal(await p.getAttribute(split,'aria-pressed'),'true')
  await hit('.take13')
  assert.ok(await p.evaluate(()=>bought==='S01'&&inventory.some(i=>i.id===bought)&&validate(JSON.parse(localStorage.getItem(storageKey)))))
  await hit('.rack13 button')
  // Undo restores the equipment and currency. Allocated item IDs stay monotonic.
  assert.deepEqual({...JSON.parse(await record()),nextId:null},{...JSON.parse(initial),nextId:null})
  await hit(split);await hit('.take13')
  const paid=await record()
  await p.reload();await boot()
  assert.equal(await record(),paid)
  assert.equal(await p.locator('#reward13[open]').count(),0)
  await p.evaluate(()=>{start();finishWave();renderUI()})
  await hit('.take13')
  await hit('.take13')
  assert.ok(await p.evaluate(()=>wave===3&&phase==='fight'))
  await p.evaluate(()=>{finishWave();renderUI()})
  if(touch)await hit('#reward13 footer button:first-child')
  else await p.click('.rack13 button',{button:'right'})
  assert.ok(await p.evaluate(()=>!$('reward13').open&&bagOpen&&!bought))
  assert.deepEqual(errors,[])
  console.log('PASS',touch?'WebKit':'Chrome','20 previews, confirm, undo, reload, continue, advanced')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
