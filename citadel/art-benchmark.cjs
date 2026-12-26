'use strict'
// Run against a packaged build on loopback. Each scene has its own warmup.
// Measure the real browser clock. GPU times are absent when timing is blocked.
// node art-benchmark.cjs ../dist/routes/beta [desk|mobile] [repeats] > run.jsonl
const assert=require('node:assert/strict')
const pw=require('playwright')
const site=require('./kit-fixture.cjs')(process.argv[2],{rooms:false})
const mobile=process.argv[3]==='mobile',repeats=Number(process.argv[4]||3)
const width=mobile?390:1440,height=mobile?844:810
const seconds=Number(process.env.SAMPLE_SECONDS||15)
assert(seconds>=1&&repeats>=1)
function stats(values){
 if(!values.length)return null
 values.sort((a,b)=>a-b)
 const at=p=>+values[Math.min(values.length-1,Math.floor(values.length*p))].toFixed(2)
 return [at(.5),at(.95),at(.99),at(1)]
}
async function measure(b,url,pass){
 const p=await b.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(()=>{
  let seed=9876
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const raf=window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame=fn=>fn.name!=='loop'?raf(fn):raf(now=>{
   const row=window.traceArt
   if(!row)return fn(now)
   const {gl,ext,pending}=row
   let query
   if(ext){
    if(gl.getParameter(ext.GPU_DISJOINT_EXT)){
     for(const q of pending)gl.deleteQuery(q)
     pending.length=0;row.disjoint++
    }
    while(pending.length&&gl.getQueryParameter(pending[0],gl.QUERY_RESULT_AVAILABLE)){
     const q=pending.shift()
     const ns=gl.getQueryParameter(q,gl.QUERY_RESULT)
     if(ns>0)row.gpu.push(ns/1e6)
     gl.deleteQuery(q)
    }
    if(!(row.cpu.length%8)&&pending.length<16){
     query=gl.createQuery()
     gl.beginQuery(ext.TIME_ELAPSED_EXT,query)
    }
   }
   const start=performance.now()
   fn(now)
   row.cpu.push(performance.now()-start)
   if(query){gl.endQuery(ext.TIME_ELAPSED_EXT);pending.push(query)}
   if(row.last&&now>row.last)row.raf.push(now-row.last)
   row.last=now
  })
 })
 const start=performance.now()
 await p.goto(url+'?slot=rookie',{waitUntil:'domcontentloaded'})
 await p.locator('#venture').waitFor({state:'visible'})
 const cover=performance.now()-start
 await p.click('#venture')
 const go=performance.now()
 await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&hero&&!document.querySelector("#arrival")')
 const town=performance.now()-go
 await p.evaluate(()=>{prefs.audio=false})
 console.log(JSON.stringify({pass,width,height,cover:Math.round(cover),town:Math.round(town),engine:b.browserType().name()}))
 // Repeat both editions in alternating order for a separate start-up test.
 if(process.env.COLD_ONLY==='1'){
  assert.deepEqual(errors,[])
  return p.close()
 }
 for(const name of ['town','brook','forest','pair']){
  if(name==='brook'){
   // B freezes a single world image under the outfit panel. Include its
   // submission cost in the separate snapshots, never as zero-cost frames.
   await p.keyboard.press('b')
   await p.waitForFunction(()=>modal==='outfit')
   await p.keyboard.press('Escape')
  }
  if(name!=='town')await p.evaluate(scene=>{
   const pair=scene==='pair'
   if(FieldTools.playing)$('autoPlay').click()
   pausedJourney=null;profile=blankSky();profile.completed=31;profile.clears=36
   const c=scene==='forest'?2:+pair
   prefs.crowns=31;profile.routes={[c]:Dungeons.restore(c,{mode:0})}
   prefs.selectedChapter=c;job=pair?'ranger':'knight';home=true;modal='';reset(false,0)
   Voyage.set(job,0)
   if(pair)Duet.start('couch','mage')
   beginChapter(c);hero.inv=60
   Object.assign(hero,toGame(destination()))
   if(pair)Object.assign(Duet.actor(),{x:hero.x+120,y:hero.y+72,inv:60})
   world3D.snap=true;renderUI()
   $('autoPlay').click()
  },name)
  await p.waitForTimeout(2100)
  await p.evaluate(()=>{
   const gl=world3D.gl.getContext()
   window.traceArt={cpu:[],raf:[],gpu:[],last:0,disjoint:0,gl,ext:gl.getExtension('EXT_disjoint_timer_query_webgl2'),pending:[]}
  })
  await p.waitForTimeout(seconds*1000)
  const row=await p.evaluate(()=>{
   const {cpu,raf,gpu,pending,gl,disjoint}=window.traceArt
   window.traceArt=null
   for(const q of pending)gl.deleteQuery(q)
   const {memory,render}=world3D.gl.info
   return {cpu,raf,gpu,disjoint,phase,modal,home,bag:!!bagOpen,hidden:document.hidden,duo:!!Duet.mode,
    dpr:world3D.dpr,slice:world3D.slice,geo:memory.geometries,tex:memory.textures,calls:render.calls,tris:render.triangles}
  })
  const {cpu,raf,gpu,...state}=row
  const fps=1000*raf.length/raf.reduce((a,b)=>a+b,0)
  console.log(JSON.stringify({pass,name,frames:raf.length,fps:+fps.toFixed(2),raf:stats(raf),cpu:stats(cpu),gpu:stats(gpu),long:raf.filter(v=>v>50.1).length,...state}))
  assert(!state.hidden&&!state.modal&&raf.length>0)
  assert.equal(state.home,name==='town')
  assert.equal(state.duo,name==='pair')
  assert.deepEqual(errors,[])
 }
 await p.close()
}
;(async()=>{
 const [url]=await site.listen(0)
 const b=await(process.env.WK?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{for(let i=1;i<=repeats;i++)await measure(b,url,i)}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>site.close())
