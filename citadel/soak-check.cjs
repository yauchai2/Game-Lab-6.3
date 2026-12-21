'use strict'
// Accelerated gameplay. Rendering is sampled, not a real-time GPU endurance run.
const pw=require('playwright'),assert=require('node:assert/strict')
const url=require('node:url').pathToFileURL(__dirname+'/index.html').href
;(async()=>{
 const b=await pw.chromium.launch({channel:'chrome'})
 try{
  const p=await b.newPage({viewport:{width:800,height:450}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{const raf=requestAnimationFrame;window.requestAnimationFrame=f=>f.name==='loop'?0:raf(f)})
  await p.goto(url)
  await p.waitForFunction(()=>typeof initialized!=='undefined'&&initialized&&hero)
  await p.evaluate(`prefs.audio=false;prefs.motion=false;window.soakStats={runs:0,last:'',age:0};$('autoPlay').click()`)
  for(let n=0;n<240;n++){
   const row=await p.evaluate(n=>{
    for(let j=0;j<1800;j++){
     if(ended()){
      soakStats.runs++;home=true;reset(false);renderUI()
      if(!FieldTools.playing)$('autoPlay').click()
     }
     if(modal||!FieldTools.playing||!saveOK)throw Error(JSON.stringify([modal,phase,wave,home,saveOK,soakStats]))
     frameStep=1/60
     FieldTools.tick(frameStep,1000+(1800*n+j)*1000/60)
     update(frameStep)
     const key=[home,phase,wave].join('/')
     if(key!==soakStats.last){soakStats.age=0;soakStats.last=key}
     if(++soakStats.age>180*60)throw Error('stalled '+JSON.stringify(soakStats))
    }
    paintField()
    return {...soakStats,...world3D.gl.info.memory}
   },n)
   if(n%10===0||n===239)console.log((n+1)*30,JSON.stringify(row))
   assert.deepEqual(errors,[])
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
