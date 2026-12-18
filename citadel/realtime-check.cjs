'use strict'
// Unmodified browser frame loop. Use an isolated local build and a fresh profile.
const pw=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await pw.chromium.launch({channel:'chrome'})
 try{
  const p=await b.newPage({viewport:{width:1280,height:720}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto('http://127.0.0.1:18963/beta/?slot=rookie')
  await p.click('#venture')
  await p.waitForFunction(()=>!document.querySelector('#arrival')&&initialized&&hero)
  await p.evaluate(()=>{
   prefs.audio=false
   window.rt={runs:0,frames:0,times:[],last:performance.now(),age:0,key:''}
   $('autoPlay').click()
   function frame(now){
    rt.frames++
    if(now>rt.last)rt.times.push(now-rt.last)
    rt.last=now
    if(ended()){
     rt.runs++;home=true;reset(false);renderUI()
     if(!FieldTools.playing)$('autoPlay').click()
    }
    const key=[rt.runs,home,phase,wave].join('/')
    if(rt.key!==key){rt.key=key;rt.age=now}
    requestAnimationFrame(frame)
   }
   requestAnimationFrame(frame)
  })
  const start=performance.now()
  while(performance.now()-start<7200000){
   await p.waitForTimeout(30000)
   const row=await p.evaluate(()=>{
    const a=rt.times.splice(0).sort((x,y)=>x-y)
    return {runs:rt.runs,key:rt.key,frames:rt.frames,samples:a.length,p95ms:a[Math.floor(.95*a.length)],heap:performance.memory?.usedJSHeapSize,age:performance.now()-rt.age,modal,saveOK,hidden:document.hidden,...world3D.gl.info.memory}
   })
   console.log(JSON.stringify({seconds:(performance.now()-start)/1000,...row}))
   assert.deepEqual(errors,[])
   assert.ok(row.samples>0&&!row.hidden&&!row.modal&&row.saveOK&&row.age<240000)
  }
  console.log('PASS two hours')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
