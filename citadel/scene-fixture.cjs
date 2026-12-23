// A fresh browser and disposable storage for one deterministic scene.
// Keep real models and rendering available for screenshot checks.
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const pw=require('playwright')
module.exports=async function scene(run){
 const browser=await(process.env.WK?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  const p=await browser.newPage({viewport:{width:1280,height:720}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.stack||e.message))
  p.setDefaultTimeout(16000)
  if(process.env.SINGLE_SAMPLE==='1')await p.addInitScript(()=>{
   const normal=HTMLCanvasElement.prototype.getContext
   HTMLCanvasElement.prototype.getContext=function(id,options){
    return normal.call(this,id,/^webgl2?$/.test(id)?{...options,antialias:false}:options)
   }
  })
  await p.addInitScript(()=>{
   const raf=requestAnimationFrame
   window.requestAnimationFrame=f=>f.name==='loop'?0:raf(f)
  })
  await p.goto(process.env.URL||pathToFileURL(__dirname+'/index.html').href)
  if(process.env.URL)await p.click('#venture')
  await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero&&!document.querySelector("#arrival")')
  await p.evaluate(()=>{prefs.audio=false})
  const capture=async name=>{
   if(!process.env.CAPTURE)return
   await p.screenshot({path:process.env.CAPTURE+'/'+name+(process.env.WK?'-wk':'')+'.png'})
  }
  await run(p,capture)
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
