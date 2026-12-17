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
  page.setDefaultTimeout(4800)
  const s=q=>page.evaluate(q)
  const tick=frames=>page.evaluate(n=>{
   frameStep=1/60
   for(let i=0;i<n;i++){
    update(1/60)
    if(i+16>=n)paintField()
   }
  },frames)
  const press=x=>page.keyboard.press(x)
  await s('prefs.audio=false;prefs.motion=true')
  await tick(10)
  assert(await s('prefs.minimal&&$("lesson").hidden&&Postbird.visible'))
  await tick(285)
  assert(await s('!$("lesson").hidden&&$("lesson").dataset.cue==="discover"'))
  assert(await s('capacity()===12&&Voyage.growth().max===3&&FirstSteps.enabled()'))
  await press('h')
  assert(await s('modal==="guide"&&$("lesson").hidden'))
  await press('Escape')
  await press('Enter')
  await tick(240)
  await tick(480)
  assert(await s('phase==="fight"&&!leg.active&&stageStats.damage===0&&stageStats.taken===0&&hero.hp===hero.max'))
  assert(await s('mobs.length===1&&mobs[0].greeter&&dist(mobs[0],hero)<=86'))
  assert.equal(await s('$("lesson").dataset.cue'),'attack')
  assert.equal(await s('!!(profile.lessonBits&4)'),false)
  await press('j')
  await tick(59)
  assert(await s('stageStats.damage>0&&(profile.lessonBits&4)'))
  if(await s('mobs.some(m=>m.hp>0)')){
   await press('j')
   await tick(58)
  }
  await tick(305)
  await tick(50)
  const road=await s('({active:leg.active,kills:stageStats.kills,danger:leg.danger,star:Postbird.visible,cue:$("lesson").dataset.cue,enemies:mobs.map(m=>m.hp)})')
  assert(!road.active&&road.kills===1&&!road.danger&&road.star,JSON.stringify(road))
  await page.waitForFunction('$("lesson").hidden')
  assert(await s('Postbird.visible'))
  await page.keyboard.down('d');await page.keyboard.down('Space')
  assert(await s('anim.id==="C08"&&hero.dash>0&&hero.inv>0'))
  await tick(36)
  assert(await s('Stride.effort===1&&(profile.lessonBits&16)&&(profile.lessonBits&2)'))
  await page.keyboard.up('d');await page.keyboard.up('Space')
  await tick(25)
  await s('prefs.tips=false;FirstSteps.sync()')
  await tick(60)
  assert(await s('$("lesson").hidden&&!Postbird.visible'))
  assert.deepEqual(errors,[])
  console.log('New game, menu, idle scout, manual hits, route, roll, run and disabling tips OK')
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(String(e.stack||e).slice(0,620));process.exitCode=1})

