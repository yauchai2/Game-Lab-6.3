'use strict'
// A stopped, motion-reduced map must be painted again after GPU recovery.
// Compare presented pixels. Checking only DOM labels would miss a blank sea.
const assert=require('node:assert/strict'),pw=require('playwright'),sharp=require('sharp')
const {pathToFileURL}=require('node:url')
const url=process.env.URL||pathToFileURL(__dirname+'/index.html').href
const browser=process.env.WK?pw.webkit:pw.chromium

async function suspend(){
 const surface=$('mountains'),gl=world3D.gl.getContext()
 const lose=gl.getExtension('WEBGL_lose_context')
 if(!lose)throw Error('WebGL context loss simulation unavailable')
 return new Promise((resolve,reject)=>{
  const bail=setTimeout(()=>reject(Error('no context after 12s')),12000)
  surface.addEventListener('webglcontextlost',()=>setTimeout(()=>lose.restoreContext(),145),{once:true})
  surface.addEventListener('webglcontextrestored',()=>{
   clearTimeout(bail)
   requestAnimationFrame(()=>requestAnimationFrame(()=>{
    if(gl.isContextLost()||!$('status').hidden)reject(Error('incomplete recovery'))
    else resolve({modal,map:TownGuide.active,place:TownGuide.target,memory:{...world3D.gl.info.memory}})
   }))
  },{once:true})
  lose.loseContext()
 })
}
async function check(b,width,height){
 const p=await b.newPage({viewport:{width,height},reducedMotion:'reduce'})
 const failures=[]
 p.on('pageerror',e=>failures.push(e.message))
 p.on('console',entry=>{if(/INVALID_(OPERATION|VALUE|ENUM)|shader error/i.test(entry.text()))failures.push(entry.text().slice(0,120))})
 await p.addInitScript(()=>{
  const raf=requestAnimationFrame
  window.requestAnimationFrame=f=>f.name==='loop'?0:raf(f)
 })
 await p.goto(url)
 if(await p.locator('#venture').count())await p.click('#venture')
 await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&hero&&!document.querySelector("#arrival")')
 const ev=s=>p.evaluate(s),key=k=>p.keyboard.press(k)
 await ev('prefs.motion=false;prefs.audio=false;Duet.start("couch","mage");paintField()')
 async function read(){
  const data=await p.locator('#townPlan').screenshot({animations:'disabled'})
  return sharp(data).removeAlpha().raw().toBuffer()
 }
 await key('m')
 await p.evaluate(()=>document.fonts.ready.then(()=>true))
 for(const zoom of [0,1]){
  if(zoom)await key('z')
  await key('ArrowRight')
  await p.waitForTimeout(270)
  const before=await read(),point=await ev('TownGuide.target')
  const state=await p.evaluate(suspend)
  assert(state.map&&state.modal==='atlas'&&state.place===point)
  assert(state.memory.geometries>=12&&state.memory.textures>=3,'map not redrawn')
  const after=await read()
  assert.equal(after.length,before.length)
  let total=0
  for(let i=0;i<after.length;i++)total+=Math.abs(after[i]-before[i])
  console.log(width,height,point,state.memory,'mean pixel error',total/before.length)
  assert(total/before.length<.2,'lost colour, shadows, characters or path on map recovery')
 }
 await key('m')
 await ev('paintField()')
 assert.equal((await p.evaluate(suspend)).map,false)
 await ev('start();paintField()')
 const restored=await p.evaluate(suspend)
 assert.equal(restored.modal,'guide')
 await key('Escape')
 assert(await ev('for(let i=0;i<30;i++)update(1/60);paintField();phase==="fight"&&!modal&&Duet.active()&&!!world3D.gl.info.render.triangles'))
 assert.deepEqual(failures,[])
 await p.close()
}
;(async()=>{
 const b=await browser.launch(process.env.WK?{}:{channel:'chrome'})
 try{
  await check(b,1366,768)
  await check(b,390,844)
  console.log('PASS: double map loss, town and combat re-entry in both orientations')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
