'use strict'
// Run against a packaged build on loopback. Each scene has its own warmup.
// Measure the real browser clock. GPU times are absent when timing is blocked.
// node art-benchmark.cjs ../dist/routes/beta [desk|mobile] [repeats] > run.jsonl
const assert=require('node:assert/strict')
const pw=require('playwright')
const site=require('./kit-fixture.cjs')(process.argv[2],{rooms:false})
const mobile=process.argv[3]==='mobile',repeats=Number(process.argv[4]||3)
const width=Number(process.env.CW||(mobile?390:1440)),height=Number(process.env.CH||(mobile?844:810))
assert(Number.isInteger(width)&&Number.isInteger(height)&&width>=256&&height>=256)
const scale=Number(process.env.DPR||1)
assert(Number.isFinite(scale)&&scale>=1&&scale<=4)
const walk=process.env.TOWN_WALK==='1'
const seconds=Number(process.env.SAMPLE_SECONDS||15)
assert(seconds>=1&&repeats>=1)
function stats(values){
 if(!values.length)return null
 values.sort((a,b)=>a-b)
 const at=p=>+values[Math.min(values.length-1,Math.floor(values.length*p))].toFixed(2)
 return [at(.5),at(.95),at(.99),at(1)]
}
async function measure(b,url,pass){
 const p=await b.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:scale})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(()=>{
  let seed=9876
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const raf=window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame=fn=>fn.name!=='loop'?raf(fn):raf(now=>{
   const row=window.traceArt
   if(!row)return fn(now)
   // A quick clear can enter the loot screen before the timed sample
   // ends. Keep the wall-clock run, and report active combat separately.
   const fighting=row.field&&phase==='fight'
   if(!row.field&&(!atHome()||showingPanel()||document.hidden||modal))row.obscured++
   const {gl,ext,pending}=row
   let query
   if(ext){
    if(gl.getParameter(ext.GPU_DISJOINT_EXT)){
     for(const {q} of pending)gl.deleteQuery(q)
     pending.length=0;row.disjoint++
    }
    while(pending.length&&gl.getQueryParameter(pending[0].q,gl.QUERY_RESULT_AVAILABLE)){
     const {q,active}=pending.shift()
     const ns=gl.getQueryParameter(q,gl.QUERY_RESULT)
     if(ns>0){row.gpu.push(ns/1e6);if(active)row.combat.push(ns/1e6)}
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
   if(fighting)row.fights++
   if(row.trail){
    const t=row.trail
    t.distance+=Math.hypot(Town.where.x-t.x,Town.where.z-t.z)
    t.x=Town.where.x;t.z=Town.where.z
    if(Stride.effort>.9)t.frames++
   }
   if(query){gl.endQuery(ext.TIME_ELAPSED_EXT);pending.push({q:query,active:fighting})}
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
 await p.evaluate(()=>{prefs.audio=false;Lodge.seed=()=>82971})
 console.log(JSON.stringify({pass,width,height,scale,cover:Math.round(cover),town:Math.round(town),engine:b.browserType().name()}))
 // Repeat both editions in alternating order for a separate start-up test.
 if(process.env.COLD_ONLY==='1'){
  assert.deepEqual(errors,[])
  return p.close()
 }
 for(const name of walk||process.env.TOWN_ONLY==='1'?['town']:['town','brook','forest','pair']){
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
  await p.evaluate(({moving,field})=>{
   const gl=world3D.gl.getContext()
   window.traceArt={field,cpu:[],raf:[],gpu:[],combat:[],fights:0,obscured:0,last:0,disjoint:0,
    trail:moving?{x:Town.where.x,z:Town.where.z,distance:0,frames:0}:null,gl,ext:gl.getExtension('EXT_disjoint_timer_query_webgl2'),pending:[]}
  },{moving:walk,field:name!=='town'})
  // Run the real input and camera code. Walk a small square with a fixed
  // duration per leg so a slow frame does not stretch the test itinerary.
  if(walk){
   const dirs=['d','s','a','w']
   const start=performance.now()
   await p.keyboard.down('Shift')
   for(let i=0;i*680<seconds*1000;i++){
    const key=dirs[i%4]
    await p.keyboard.down(key)
    await p.waitForTimeout(Math.max(0,start+Math.min(seconds*1000,(i+1)*680)-performance.now()))
    await p.keyboard.up(key)
   }
   await p.keyboard.up('Shift')
  }else await p.waitForTimeout(seconds*1000)
  const row=await p.evaluate(()=>{
   const trace=window.traceArt
   const {cpu,raf,gpu,combat,fights,pending,gl,disjoint,trail}=trace
   window.traceArt=null
   for(const {q} of pending)gl.deleteQuery(q)
   const {memory,render}=world3D.gl.info
   return {cpu,raf,gpu,combat,fights,disjoint,obscured:trace.obscured,travel:trail&&Math.round(trail.distance),running:trail?.frames,buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],phase,modal,home,bag:!!bagOpen,hidden:document.hidden,duo:!!Duet.mode,
    dpr:world3D.dpr,slice:world3D.slice,geo:memory.geometries,tex:memory.textures,calls:render.calls,tris:render.triangles}
  })
  const {cpu,raf,gpu,combat,...state}=row
  const fps=1000*raf.length/raf.reduce((a,b)=>a+b,0)
  console.log(JSON.stringify({pass,name,frames:raf.length,fps:+fps.toFixed(2),samples:gpu.length,raf:stats(raf),cpu:stats(cpu),gpu:stats(gpu),combatGPU:stats(combat),combatSamples:combat.length,long:raf.filter(v=>v>50.1).length,...state}))
  assert(!state.hidden&&!state.modal&&raf.length>0)
  if(name==='town')assert(!state.bag&&!state.obscured,'the town must be visible throughout the sample')
  else assert(state.fights>0,'field sample never entered combat')
  if(walk)assert(state.travel>seconds*3&&state.running>raf.length/4,'character must actually run during the town benchmark')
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
