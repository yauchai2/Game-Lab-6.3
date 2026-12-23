// Run against the built offline game or the hosted edition, with a fresh profile.
const pw=require('playwright'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
;(async()=>{
 const touch=!!process.env.WK
 const browser=await(touch?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  const page=await browser.newPage({hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  page.setDefaultTimeout(60000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const press=async selector=>touch?page.tap(selector):page.click(selector)
  const ready=()=>page.waitForFunction(()=>typeof initialized!=='undefined'&&initialized&&hero&&!document.getElementById('farbound')&&!document.getElementById('arrival'))
  await page.goto(process.env.URL||pathToFileURL(path.resolve(__dirname,'../Wanderers.html')).href)
  await page.waitForSelector('#venture')
  assert.equal(await page.evaluate(async()=>(await document.fonts.load('800 16px Travel','背包 HP 123')).length),2)
  await page.evaluate(()=>document.fonts.ready)
  assert.ok(await page.evaluate(()=>document.fonts.check('800 16px Travel')&&
   ['body','#venture span','#arrivalCue','kbd'].every(selector=>getComputedStyle(document.querySelector(selector)).fontFamily.startsWith('Travel'))))
  assert.equal(await page.title(),'FARBOUND')
  assert.equal(await page.getAttribute('#farbound','aria-label'),'FARBOUND')
  for(const [width,height] of [[1672,941],[844,390],[768,1024],[320,568],[390,844]]){
   await page.setViewportSize({width,height})
   await page.waitForTimeout(180)
   await page.evaluate(()=>Promise.all([...document.querySelectorAll('#farbound img[src]')].map(i=>i.decode())))
   assert.equal(await page.locator('#farbound .failure').count(),0)
   const logo=page.locator('[data-brand="FARBOUND"]')
   assert.ok(await logo.isVisible())
   assert.equal(await page.locator('#farbound.wind canvas.chase').count(),1)
   assert.equal(await page.locator('#farbound img[src]').count(),0)
   assert.ok(await logo.evaluate(el=>el.tagName==='CANVAS'&&el.width>0&&el.height>0))
   for(const id of ['#venture','#volume']){
    const box=await page.locator(id).boundingBox()
    assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=width&&box.y+box.height<=height)
   }
   if(process.env.SHOTS)await page.screenshot({path:path.join(process.env.SHOTS,'title'+width+'.png')})
  }
  await press('#volume')
  assert.equal(await page.getAttribute('#volume','aria-pressed'),'false')
  await press('#venture');await ready()
  assert.equal(await page.evaluate(()=>prefs.audio),false)
  await page.evaluate(()=>{start();finishWave();saveGame()})
  await page.reload()
  assert.equal(await page.getAttribute('#volume','aria-pressed'),'false')
  await press('#volume')
  if(touch)await press('#venture')
  else{await page.focus('#venture');await page.keyboard.press('Enter')}
  await ready()
  assert.ok(await page.evaluate(()=>prefs.audio&&wave===2&&phase==='shop'&&!document.querySelector('main').inert))
  // A lost 3D device can still display the authored illustration with working controls.
  const classic=new URL(page.url())
  classic.searchParams.set('cover','classic')
  await page.goto(classic.href)
  await page.waitForSelector('#venture img')
  assert.ok(await page.locator('#venture img:visible').count()>0)
  assert.ok(await page.locator('[data-brand="FARBOUND"]').evaluate(el=>el.querySelector('img').src===document.querySelector('#venture img').src))
  assert.equal(await page.locator('#farbound .chase,#farbound .failure').count(),0)
  await press('#venture')
  await ready()
  assert.deepEqual(errors,[])
  console.log('PASS',touch?'WebKit touch':'Chromium', 'resize, sound, start, save and resume')
 }finally{await browser.close()}
})().then(()=>process.exit(0)).catch(e=>{console.error(e);process.exit(1)})
