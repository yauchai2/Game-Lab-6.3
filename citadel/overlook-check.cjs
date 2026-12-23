'use strict'
// Exercise the exclusive use of the shared WebGL canvas and the real map
// controls. Keep requestAnimationFrame for map flight, step only gameplay.
const assert=require('node:assert/strict'),pw=require('playwright')
const {pathToFileURL}=require('node:url')
const url=process.env.URL||pathToFileURL(__dirname+'/index.html').href
async function check(browser,phone){
 const p=await browser.newPage({viewport:phone?{width:390,height:844}:{width:1366,height:768},isMobile:phone,hasTouch:phone,reducedMotion:'reduce'})
 const errors=[],ev=f=>p.evaluate(f),key=k=>p.keyboard.press(k)
 const label=()=>p.locator('#atlas .spot18').getAttribute('data-target')
 const idle=()=>ev('new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok())))')
 const restore=async()=>assert.ok(await ev('!TownGuide.active&&!modal&&document.querySelectorAll("#mountains").length===1&&originalParent===world3D.canvas.parentNode&&world3D.canvas.width===Math.round(1200*world3D.dpr)'))
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,144))})
 await p.addInitScript(()=>{
  const raf=requestAnimationFrame
  window.requestAnimationFrame=f=>f.name==='loop'?0:raf(f)
 })
 await p.goto(url)
 if(await p.locator('#venture').count())await p.click('#venture')
 await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&Town.map&&!document.querySelector("#arrival")')
 await ev(`prefs.audio=false;prefs.motion=true
  window.originalParent=world3D.canvas.parentNode
  window.walk=n=>{for(let i=0;i<n;i++)update(1/60);frameStep=.074;paintField()}
  window.readGPU=()=>{const i=world3D.gl.info;return {...i.memory,programs:i.programs.length}}
  walk(40)`)
 // A click near the *road* should select the island, outside the roof button.
 await key('m');await idle()
 assert.equal(await label(),'mill')
 assert(await ev('document.querySelector("#townPlan>#mountains")===world3D.gl.domElement'))
 if(phone){
  await p.locator('[data-place=orchard]').tap()
  assert.equal(await label(),'orchard')
  await p.locator('.atlasZoom18').tap()
  await idle()
  await p.locator('[data-place=smith]').tap()
  assert.equal(await label(),'smith')
  await p.locator('.atlasBack18').tap()
  assert.equal(await label(),'orchard')
  await p.locator('.atlasGo18').tap()
  await restore()
  await ev('walk(900)')
  const arrived=await ev('TownCourse.points[1].to')
  const here=await ev('Town.where')
  assert(Math.hypot(here.x-arrived.x,here.z-arrived.z)<.2,JSON.stringify(here))
  await key('m')
  await p.locator('[data-place=orchard]').tap()
  assert.equal(await p.locator('.atlasGo18').isDisabled(),true)
  await p.locator('.atlasBack18').tap()
  await restore()
  assert.deepEqual(errors,[])
  await p.close()
  console.log('Touch, close-up, arrival and return OK')
  return
 }
 const road=[16.77*1366/84,13.74*768/47.25]
 assert(!await p.evaluate(([x,y])=>!!document.elementFromPoint(x,y).closest('button'),road))
 await p.mouse.move(...road)
 assert.equal(await label(),'orchard')
 await p.mouse.move(1,1)
 assert.equal(await label(),'mill')
 await p.mouse.click(...road)
 await p.mouse.move(2,2)
 assert.equal(await label(),'orchard')
 await p.locator('[data-place=pond]').hover()
 assert.equal(await label(),'pond')
 await p.mouse.move(2,2)
 assert.equal(await label(),'orchard')
 await p.mouse.wheel(0,-100)
 await p.waitForSelector('[data-place=smith]')
 await p.locator('[data-place=guild]').focus()
 await key('ArrowRight')
 assert.equal(await label(),'font')
 await p.mouse.click(4,4,{button:'right'})
 assert.equal(await label(),'orchard')
 await key('c')
 assert(await ev('modal==="atlas"&&!TownGuide.active&&!!document.querySelector("#journeyMap")&&world3D.canvas.parentNode===originalParent'))
 await key('Escape');await restore()
 // Selecting a fresh marker or cycling zoom must not mutate an errand.
 await ev('Town.aim(TownCourse.points[0].to);walk(15)')
 await key('m')
 await p.locator('[data-place=pond]').click()
 await key('z');await key('m');await restore()
 await ev('walk(870)')
 assert(await ev('Math.hypot(Town.where.x-94.3,Town.where.z-65.81)<.19'))
 await key('m')
 await key('ArrowLeft')
 assert.equal(await label(),'orchard')
 await key('Enter');await restore()
 assert.equal(await ev('Town.destination?.key'),'orchard')
 await ev('walk(40)')
 assert.equal(await ev('Town.postRoute()?.mode'),'stroll')
 await key('m')
 assert.equal(await label(),'orchard')
 await key('Escape')
 await p.keyboard.down('s');await ev('walk(8)');await p.keyboard.up('s')
 assert.equal(await ev('Town.destination'),undefined)
 const released=await ev('walk(10);({...Town.where})')
 await ev('walk(640)')
 assert.deepEqual(await ev('Town.where'),released)
 await key('p')
 await ev(`window.pad18={mapping:'standard',connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false}))}
  Object.defineProperty(navigator,'getGamepads',{value:()=>[pad18]})
  window.padTap=k=>{pad18.buttons[k].pressed=true;pollGamepad(1/60);pad18.buttons[k].pressed=false;pollGamepad(1/60)}
  pollGamepad(1/60);padTap(10)`)
 assert.equal(await label(),'mill')
 await ev('padTap(15)')
 assert.equal(await label(),'harbor')
 assert.equal(await p.locator('.atlasGo18 kbd').textContent(),'A')
 await ev('padTap(2);padTap(1);padTap(0)')
 await restore();await ev('walk(815);pad18.connected=false;pollGamepad(1/60)')
 assert(await ev('Math.hypot(Town.where.x-128.28,Town.where.z-93.52)<.2'))
 await key('p')
 // Wear each profession in turn. Check the buffers actually submitted by
 // the marker pass, not merely the value of the job in the save.
 const worn=await ev(`(()=>{
  const gl=world3D.gl,render=gl.render,seen=[]
  const names=Object.keys(guild)
  for(const k of names){
   moveToRole(k,0);walk(10)
   const outfit=Tailor.geometry(k,discipline().id)
   let match=false
   gl.render=function(s,c){if(TownGuide.active&&s.children.some(m=>m.geometry===outfit))match=true;return render.call(this,s,c)}
   try{TownGuide.open()}finally{gl.render=render}
   if(match)seen.push(k)
   leave()
  }
  return seen
 })()`)
 assert.equal(worn.length,5,worn.join(','))
 const pair=await ev(`(()=>{
  const gl=world3D.gl,render=gl.render,seen=[]
  for(const k of Object.keys(guild)){
   if(!Duet.start('couch',k))throw Error('Unreachable companion '+k)
   const outfit=Tailor.geometry(k,Duet.actor().branch)
   gl.render=function(s,c){
    if(TownGuide.active){
     const duo=s.children.filter(m=>m.setPose)
     if(duo.length===2&&duo[1].geometry===outfit&&duo[0].position.distanceTo(duo[1].position)>1.5)seen.push(k)
    }
    return render.call(this,s,c)
   }
   try{TownGuide.open()}finally{gl.render=render}
   leave();Duet.stop()
  }
  return seen
 })()`)
 assert.equal(new Set(pair).size,5,pair.join(','))
 await key('m')
 await idle()
 const baseline=await ev('readGPU()')
 for(let i=0;i<15;i++){
  await key('m')
  await restore()
  await key('m')
 }
 const after=await ev('readGPU()')
 assert.deepEqual(after,baseline,'WebGL resources accumulated on reopen')
 await key('m')
 await p.emulateMedia({reducedMotion:'no-preference'})
 await key('m')
 await key('z')
 await p.setViewportSize({width:390,height:844})
 await p.waitForTimeout(548)
 await p.setViewportSize({width:1280,height:720})
 await idle()
 await key('m')
 await restore()
 assert.deepEqual(errors,[])
 console.log('Overlook: 15 reopenings, interrupt, rotation, keys, pointer, virtual controller, five roles',JSON.stringify({baseline,after}))
 await p.close()
}
;(async()=>{
 const b=await(process.env.WK?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{for(const phone of [false,true])await check(b,phone)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
