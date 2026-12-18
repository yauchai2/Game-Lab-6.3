'use strict'
const pw=require(process.env.PW||'playwright'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await (process.env.WEBKIT?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  const page=await browser.newPage({viewport:{width:1200,height:676}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,180))})
  await page.addInitScript(()=>{
   const raf=requestAnimationFrame
   window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn)
  })
  await page.goto(pathToFileURL(path.resolve(process.env.SRC||path.join(__dirname,'index.html'))).href)
  await page.waitForFunction('typeof initialized!=="undefined"&&initialized&&Town.map')
  page.setDefaultTimeout(30000)

  const read=s=>page.evaluate(s),key=k=>page.keyboard.press(k),click=id=>page.locator('#'+id).click()
  const wait=s=>page.waitForFunction(s)
  const unique=await read('makeArchive()')
  await key('h')
  const measure=async()=>{
   const report=await page.evaluate(async()=>{
    await document.fonts.ready
    await Promise.all($('guide').getAnimations({subtree:true}).map(a=>a.finished.catch(()=>{})))
    const rows=[$('guide'),...[...$('guide').querySelectorAll('button,select,input')].filter(e=>e.offsetWidth&&e.offsetHeight)]
    return rows.filter(el=>{
     const r=el.getBoundingClientRect()
     return r.left < -1||r.top < -1||r.right>innerWidth+1||r.bottom>innerHeight+1||el.scrollWidth>el.clientWidth+1&&!el.matches('#guide,.settingCircle')
    }).map(e=>e.id||e.textContent.slice(0,14))
   })
   assert.deepEqual(report,[])
  }
  for(const [width,height] of [[898,1751],[390,844],[320,568],[844,390],[667,375],[1024,768],[1280,720]]){
   await page.setViewportSize({width,height})
   await wait('narrow===(document.documentElement.clientHeight>document.documentElement.clientWidth*1.15)')
   await wait('Math.abs(parseFloat(main.style.getPropertyValue("--whole-width"))*scale-document.documentElement.clientWidth)<.01&&Math.abs(parseFloat(main.style.getPropertyValue("--whole-height"))*scale-document.documentElement.clientHeight)<.01')
   await measure()
   assert.equal(await read('Settings.view'),'settings')
   await click('manual')
   await measure()
   await page.locator('[data-topic="gear"]').click()
   assert.equal(await read('Settings.topic'),'gear')
   assert(await read(`$('weaponLesson').textContent.includes(discipline().name)
    && $('weaponSteps').querySelectorAll('svg.rehearsal').length===2
    && [1,3].every(n=>$('weaponSteps').innerText.includes(flourishShape(discipline().id,n,true).key))
    && $('manualBody').scrollWidth<=$('manualBody').clientWidth+1`))
   await key('Escape');await click('moreOptions')
   await measure()
   await click('journeyOptions');await measure()
   await click('restart');await wait('restarting')
   await key('Escape');assert(await read('!restarting&&Settings.view==="files"'))
   await click('settingBack')
   await key('Escape')
   assert.equal(await read('makeArchive()'),unique)
   console.log('OK',width,height,'settings, guide, navigation, cancellable reset and screen bounds')
  }
  assert.equal(await read('$("ratio").innerText'),'100%')
  await page.locator('#framing').press('ArrowRight')
  assert(await read('prefs.zoom<1'))
  await click('restoreZoom')
  assert(await read('prefs.zoom===1&&$("ratio").textContent==="100%"'))
  await page.locator('#detail').selectOption('low')
  await page.locator('#music').press('ArrowRight')
  await page.locator('#effects').press('ArrowLeft')
  await page.locator('#ambience').press('End')
  assert(await read('!prefs.numbers&&prefs.motion'))
  await click('numbers');await click('motion')
  const state='prefs.music===.61&&prefs.effects===.79&&prefs.ambience===1&&prefs.numbers&&!prefs.motion&&prefs.detail==="low"'
  assert(await read(state))
  await page.locator('#resume').focus();await key('Tab')
  assert(await read('document.activeElement===$("closeGuide")'))
  await key('Shift+Tab')
  assert(await read('document.activeElement===$("resume")'))
  await click('resume')
  assert(await read('!modal'))
  await page.reload()
  await wait('typeof initialized!=="undefined"&&initialized')
  assert(await read(state))
  await key('h');await click('moreOptions');await click('inspect')
  assert.equal(await read('modal'),'viewer')
  await key('Escape')
  assert(await read('modal==="guide"&&Settings.view==="more"'))
  await click('closeGuide')
  assert(await read('!modal'))
  console.log('OK focus loop, nested viewer, live percentages, quality, audio, persistence')
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(String(e.stack||e).slice(0,620));process.exitCode=1})

