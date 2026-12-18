'use strict'
const pw=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await pw.chromium.launch({channel:'chrome'})
 try{
  const p=await b.newPage({viewport:{width:800,height:450}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{const raf=requestAnimationFrame;window.requestAnimationFrame=f=>f.name==='loop'?0:raf(f)})
  await p.goto(require('node:url').pathToFileURL(__dirname+'/index.html').href)
  await p.waitForFunction(()=>typeof initialized!=='undefined'&&initialized&&hero)
  await p.evaluate(()=>{prefs.audio=false;prefs.motion=false;home=false;profile.completed=31})
  for(let i=0;i<100;i++){
   const sample=await p.evaluate(i=>{
    prefs.selectedChapter=i%5;reset(false);renderUI()
    if(journey.chapter!==i%5)throw Error('chapter mismatch')
    for(let j=0;j<10;j++){
     const name=j%2?'guide':'stats'
     openModal(name)
     if(modal!==name)throw Error('failed to open '+name)
     leave()
     if(modal||drag)throw Error('lingering input lock')
    }
    paintField()
    return {...world3D.gl.info.memory,canvas:document.querySelectorAll('canvas').length}
   },i)
   if(i%10===9)console.log(i,sample)
   assert.deepEqual(errors,[])
  }
  const context=await p.evaluate(async()=>{
   start();paintField()
   const canvas=$('mountains'),gl=world3D.gl.getContext(),ext=gl.getExtension('WEBGL_lose_context')
   if(!ext)return 'unavailable'
   return new Promise((resolve,reject)=>{
    const timeout=setTimeout(()=>reject(Error('restore timeout')),12000)
    canvas.addEventListener('webglcontextlost',()=>setTimeout(()=>ext.restoreContext(),200),{once:true})
    canvas.addEventListener('webglcontextrestored',()=>{
     clearTimeout(timeout)
     if(modal!=='guide'||!$('status').hidden||gl.isContextLost())reject(Error('unexpected recovery'))
     leave();paintField();resolve('restored')
    },{once:true})
    ext.loseContext()
   })
  })
  assert.deepEqual(errors,[])
  console.log('100 chapter resets, 1000 modal cycles, context',context)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
