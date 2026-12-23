'use strict'
// Check the packaged game in new browser profiles. No extra flags in a player's game.
const { chromium, webkit }=require('playwright')
const assert=require('node:assert/strict')
const { pathToFileURL }=require('node:url')
const path=require('node:path')
const url=new URL(process.env.URL||pathToFileURL(path.resolve(__dirname,'../Wanderers.html')))
url.searchParams.set('slot','rookie')
url.searchParams.set('lang','en')
const touch=!!process.env.WK

async function test(){
 const browser=await (touch?webkit.launch():chromium.launch({channel:'chrome'}))
 try{
  const p=await browser.newPage({viewport:{width:1280,height:720},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  const problems=[],requests=[]
  p.setDefaultTimeout(40000)
  p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(new URL(r.url()).pathname)})
  p.on('pageerror',e=>problems.push(e.message))
  p.on('console',m=>{if(/Multiple instances of Three|SHADER ERROR|GL_INVALID_OPERATION/.test(m.text()))problems.push(m.text().slice(0,140))})
  await p.addInitScript(()=>{
   const clicks=[],probe=window.titleProbe={clicks,frames:0,disposed:0}
   Object.defineProperty(window,'WindChase',{configurable:true,set(lib){
    const mount=lib.mountCover
    lib.mountCover=(element,settings)=>{
     const react=settings.reaction
     const cover=mount(element,{...settings,reaction:who=>{clicks.push(who);react(who)}})
     const dispose=cover.dispose
     cover.dispose=()=>{probe.disposed++;dispose()}
     probe.cover=cover
     return cover
    }
    Object.defineProperty(window,'WindChase',{value:lib,writable:true,configurable:true})
   }})
   const raf=window.requestAnimationFrame.bind(window)
   window.requestAnimationFrame=work=>raf(time=>{
    if(work.name==='paint')probe.frames++
    work(time)
   })
  })
  const canvas='#farbound canvas.chase',ready=()=>p.waitForFunction(()=>typeof initialized!=='undefined'&&initialized&&hero&&!document.querySelector('#farbound,#arrival'))
  const tap=(x,y)=>touch?p.touchscreen.tap(x,y):p.mouse.click(x,y)
  await p.goto(url.href)
  await p.waitForSelector(canvas)
  assert.equal(await p.locator('#venture span').textContent(),touch?'Tap to Start':'Click to Start')
  assert.equal(await p.evaluate(()=>titleProbe.cover.reduced),true)
  assert.equal(await p.evaluate(()=>titleProbe.frames),0)
  assert.equal(requests.some(s=>/\/(?:title_\w+\.|city\.)/.test(s)),false)
  const loops=await p.evaluate(()=>{
   const target=document.createElement('canvas')
   const scene=WindChase.createStage(THREE,target,{light:true,stills:true})
   // Check the projecting boot and folded map at the first pose. Missing
   // either target treats a tap as a request to leave the cover.
   target.getBoundingClientRect=()=>({left:0,top:0,width:1280,height:720})
   const gl=target.getContext('webgl2'),log=[]
   try{
    scene.resize(640,360)
    scene.draw(0,0)
    if(scene.hit(333,621)!=='knight'||scene.hit(915,574)!=='slime'||scene.hit(992,208)!=='')
     throw Error('Cover tap regions')
    scene.blur()
    for(const [w,h] of [[640,360],[360,640],[460,460],[660,306]]){
     scene.resize(w,h)
     function capture(t){
      scene.draw(t,t)
      const pixels=new Uint8Array(w*h*4)
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
      return pixels
     }
     const a=capture(0),b=capture(3.144),c=capture(8)
     let moving=0,error=0
     for(let i=0;i<a.length;i++){
      if(Math.abs(a[i]-b[i])>27)moving++
      error+=Math.abs(a[i]-c[i])
     }
     log.push({moving,error,draws:scene.stats.calls,gl:gl.getError()})
    }
    // A 1 px resize crosses between two different step counts. Compare
    // just the boots at the moment where a hard switch would swap feet.
    function feet(w){
     scene.resize(w,1000)
     scene.draw(3.25,3.25)
     const pixels=new Uint8Array(340*220*4)
     gl.readPixels(110,70,340,220,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
     return pixels
    }
    const wide=feet(946),tall=feet(945)
    let changed=0
    for(let i=0;i<wide.length;i+=4){
     if(Math.abs(wide[i]-tall[i])>40)changed++
    }
    if(changed>1200)throw Error('Cover stride discontinuity '+changed)
   }finally{scene.dispose()}
   return log
  })
  for(const loop of loops){
   assert.equal(loop.gl,0)
   assert.equal(loop.error,0)
   assert(loop.moving>4000&&loop.draws>=20)
  }
  await p.locator('#volume').click()
  assert.equal(await p.evaluate(()=>window.farbound.audio),false)
  await tap(812,528)
  assert.deepEqual(await p.evaluate(()=>titleProbe.clicks),['slime'])
  assert(await p.evaluate(()=>farbound.waiting&&!farbound.context))
  // The first finger can stay still throughout a pinch. It must not
  // release as a tap on the background and accidentally start the game.
  await p.mouse.move(160,120)
  await p.mouse.down()
  await p.locator(canvas).dispatchEvent('pointerdown',{isPrimary:false,pointerId:11,pointerType:'touch'})
  await p.mouse.up()
  assert(await p.evaluate(()=>farbound.waiting))
  await p.mouse.down()
  await p.setViewportSize({width:568,height:320})
  await p.waitForFunction(()=>document.querySelector('.chase').getBoundingClientRect().width===568)
  await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
  await p.mouse.up()
  assert(await p.evaluate(()=>farbound.waiting))
  const clear=await p.evaluate(()=>{
   const box=document.getElementById('venture').getBoundingClientRect()
   const c=document.querySelector('.chase').getBoundingClientRect()
   // In this wide pose the boots reach about 205 units below a helmet
   // at y=418. Include the whole stride, not just the paused frame.
   const helmet=c.height*titleProbe.cover.stars[0][1]
   return box.bottom<=c.bottom&&box.top>c.top+helmet*(1+205/418)+4
  })
  assert(clear)
  await p.setViewportSize({width:1280,height:720})
  await p.emulateMedia({reducedMotion:'no-preference'})
  await p.waitForFunction(()=>titleProbe.frames>5)
  await p.mouse.move(484,471)
  await p.mouse.down()
  await p.mouse.move(842,361,{steps:4})
  await p.mouse.up()
  assert.deepEqual(await p.evaluate(()=>titleProbe.clicks),['slime'])
  await p.waitForTimeout(910)
  await tap(486,438)
  assert.deepEqual(await p.evaluate(()=>titleProbe.clicks),['slime','knight'])
  await p.setViewportSize({width:390,height:844})
  await p.waitForFunction(()=>document.querySelector('.chase').height>document.querySelector('.chase').width)
  assert.equal(await p.locator('#venture span').textContent(),touch?'Tap to Start':'Click to Start')
  await p.waitForTimeout(930)
  await p.keyboard.press('KeyF')
  assert.deepEqual(await p.evaluate(()=>titleProbe.clicks),['slime','knight','slime'])
  assert.equal(await p.evaluate(()=>document.querySelector('main').inert),true)
  await tap(180,105)
  await ready()
  assert.deepEqual(await p.evaluate(()=>[atHome(),rookieSlot,prefs.audio,titleProbe.disposed]),[true,true,false,1])
  const last=await p.evaluate(()=>titleProbe.frames)
  await p.waitForTimeout(187)
  assert.equal(await p.evaluate(()=>titleProbe.frames),last)
  await p.reload()
  await p.waitForSelector(canvas)
  await p.evaluate(()=>document.querySelector('.chase').dispatchEvent(new Event('webglcontextlost',{cancelable:true})))
  await p.waitForSelector('#venture img')
  assert.equal(await p.locator(canvas).count(),0)
  await p.keyboard.press('Enter')
  await ready()
  assert.deepEqual(problems,[])
  console.log('PASS',touch?'WebKit':'Chromium','loop endpoints, portrait, gestures, quiet mode, classic recovery and renderer handoff')
 }finally{await browser.close()}
}
test().then(()=>process.exit(0)).catch(e=>{console.error(e);process.exit(1)})
