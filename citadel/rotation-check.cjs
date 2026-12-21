// Keep a pointer down across the layout switch, without relying on a UA pointercancel.
const pw=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await(process.env.WK?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{const raf=requestAnimationFrame;window.requestAnimationFrame=f=>f.name==='loop'?0:raf(f)})
  await p.goto(require('node:url').pathToFileURL(__dirname+'/index.html').href)
  await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero')
  await p.evaluate(()=>{prefs.audio=false;start();renderUI()})
  const drag=async()=>{
   const box=await p.locator('#thumbZone').boundingBox()
   assert.ok(box)
   await p.mouse.move(box.x+25,box.y+40)
   await p.mouse.down()
   await p.mouse.move(box.x+90,box.y+40,{steps:4})
   assert.ok(await p.evaluate(()=>stick?.x>.9&&Stride.held()))
  }
  await drag()
  await p.setViewportSize({width:844,height:390})
  await p.waitForFunction('!narrow')
  assert.ok(await p.evaluate(()=>stickId===null&&!stick&&!Stride.held()),'stale movement after rotation')
  await p.mouse.up()
  await p.setViewportSize({width:390,height:844})
  await p.waitForFunction('narrow')
  await drag()
  await p.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))})
  await p.mouse.up()
  assert.ok(await p.evaluate(()=>!stick&&!Stride.held()&&modal==='guide'&&JSON.parse(localStorage.getItem(storageKey)).live))
  await p.reload()
  await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&modal==="recover"')
  assert.ok(await p.evaluate(()=>wave===1&&!stick&&!Stride.held()))
  assert.deepEqual(errors,[])
  console.log('PASS portrait stick, rotation, reacquisition, hidden, reload')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
