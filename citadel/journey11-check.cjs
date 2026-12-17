const pw=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await(process.env.WK?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  for(const touch of [false,true]){
   const page=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:720},hasTouch:touch,isMobile:touch})
   page.setDefaultTimeout(90000)
   const errors=[]
   page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
   const ask=s=>page.evaluate(s),shot=name=>process.env.SHOTS?page.screenshot({path:path.join(process.env.SHOTS,name+(touch?'M':'D')+'.png')}):null
   const click=async s=>{console.log(s);await page.locator(s).first().click({timeout:60000})}
   await page.addInitScript(()=>{const raf=requestAnimationFrame;window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn)})
   await page.goto(process.env.URL||pathToFileURL(path.resolve(__dirname,'index.html')).href)
   await page.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero')
   await ask("prefs.motion=false;prefs.audio=false;paintField()")
   await ask('profile.completed=31;profile.wallet=100;Lodge.open()')
   await click('.village11 summary')
   await click('.village11 button')
   assert.ok(await ask('Village.has(0)&&profile.wallet===60'))
   await click('.oath11 summary')
   await click('.oath11 button:nth-of-type(2)')
   assert.equal(await ask('profile.oath11'),1)
   await click('.inn8 header button')
   await page.reload()
   await page.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero')
   assert.ok(await ask('Village.has(0)&&profile.wallet===60&&profile.oath11===1'))
   await ask("prefs.motion=false;start();Hollows.open()")
   const canvas=page.locator('.cave11 canvas')
   const flip=Number(await canvas.getAttribute('data-flip'))
   const before=await ask('materials.M01')
   await shot('vault')
   const box=await canvas.boundingBox()
   for(const [x,z,msg] of [[-4,-3,'1 / 2'],[4,2,'2 / 2'],[4,-3,'已開箱']]){
    const px=box.x+box.width*(.5+x*flip/13),py=box.y+box.height*(.5+z*.84/10.12)
    if(touch)await page.touchscreen.tap(px,py)
    else await page.mouse.click(px,py)
    await page.waitForFunction(m=>document.querySelector('.cave11 p').textContent.includes(m),msg)
   }
   assert.equal(await ask('materials.M01'),before+3)
   await click('.cave11 header button')
   await ask('finishWave();bagOpen=true;renderUI();paintField()')
   assert.ok(await ask('run.roll11.length===4&&validate(snapshot())'))
   await ask("run.dry11=4;Weave.deal()")
   assert.ok(await ask("run.roll11.some(q=>q.grade>=3)"))
   console.log('village, vault, draft verified',touch)
   assert.deepEqual(errors,[]);await page.close()
  }
 }finally{await browser.close()}
})().then(()=>process.exit(0)).catch(e=>{console.error(e);process.exit(1)})
