'use strict'
// Browser frame pacing and CPU submission, including controller polling,
// drawing, overlays and transitions. No forced GC, artificial sleeps or fps cap.
const scene=require('./scene-fixture.cjs')
const seconds=Number(process.env.SECONDS19||30)
const viewport=(process.env.VIEW19||'1280x720').split('x').map(Number)
scene(async p=>{
 await p.setViewportSize({width:viewport[0],height:viewport[1]})
 await p.exposeFunction('record19',q=>console.log(JSON.stringify(q)))
 await p.evaluate(async({seconds,detail})=>{
  const set=(i=0)=>{
   const job=jobs[Math.floor(i/2)%5],mode=i%2?'shoal':'boss'
   TidePanel.menu({job,mode,stance:TideRelay.kits[job].slot})
   // Clicking the visible job and mode option keeps menu state in sync on restart.
   document.querySelector('.tideJobs [data-role="'+job+'"]').click()
   document.querySelectorAll('.tideMode button')[mode==='boss'?0:1].click()
   document.querySelector('.tideWatch').click()
   if(!lab?.tide?.auto||lab.tide.job!==job||lab.tide.mode!==mode)throw Error('unable to start '+job)
  }
  prefs.audio=false;prefs.motion=true;prefs.detail=detail
  world3D.resize(renderDensity())
  set()
  const gl=world3D.gl
  const ctx=gl.getContext()
  const check=ctx.getExtension('EXT_disjoint_timer_query_webgl2')
  await record19({viewport:[innerWidth,innerHeight],backing:[gl.domElement.width,gl.domElement.height],
   seconds,detail,gpuTimer:!!check,antialias:ctx.getContextAttributes().antialias,userAgent:navigator.userAgent})
  const stats=()=>({frames:0,peak:0,paused:0,calls:0,triangles:0,lights:0,vertices:0,heap:0,geo:0,texture:0,pacing:[],cpu:[],gpu:[]})
  const summary=s=>{
   const row={...s}
   for(const q of ['cpu','pacing','gpu']){
    const v=s[q].sort((a,b)=>a-b)
    row[q]=v.length?[.5,.95,.99,1].map(p=>+v[Math.ceil(v.length*p)-1].toFixed(3)):[]
   }
   return row
  }
  const pending=[],first=performance.now()
  let lastFrame,each=first,s=stats(),all=stats(),i=0,rounds=0
  await new Promise((resolve,reject)=>{
   function frame(t){
    try{
     const enter=performance.now()
     if(check){
      while(pending.length&&ctx.getQueryParameter(pending[0],ctx.QUERY_RESULT_AVAILABLE)){
       const q=pending.shift(),ns=ctx.getQueryParameter(q,ctx.QUERY_RESULT)
       if(!ctx.getParameter(check.GPU_DISJOINT_EXT))for(const r of [s,all])r.gpu.push(ns/1e6)
       ctx.deleteQuery(q)
      }
     }
     const q=check&&pending.length<4&&all.frames%15===0?ctx.createQuery():null
     if(q)ctx.beginQuery(check.TIME_ELAPSED_EXT,q)
     loop(t)
     if(q){ctx.endQuery(check.TIME_ELAPSED_EXT);pending.push(q)}
     const cost=performance.now()-enter
     if(ctx.isContextLost())throw Error('Context lost')
     const {render,memory}=gl.info
     for(const r of [s,all]){
      if(lastFrame)r.pacing.push(t-lastFrame)
      r.frames++
      r.cpu.push(cost)
      r.peak=Math.max(r.peak,mobs.length)
      r.calls=Math.max(r.calls,render.calls)
      r.triangles=Math.max(r.triangles,render.triangles)
      r.lights=Math.max(r.lights,world3D.uniform.uSpellCount.value)
      r.vertices=Math.max(r.vertices,SpellStage.vertices)
      r.heap=Math.max(r.heap,Math.ceil((performance.memory?.usedJSHeapSize||0)/1048576))
      r.geo=Math.max(r.geo,memory.geometries);r.texture=Math.max(r.texture,memory.textures)
      if(modal||lab.tide.pause&&!lab.tide.result)r.paused++
     }
     lastFrame=t
     const elapsed=(t-first)/1000
     if(t-each>30000||lab.tide.result){
      record19({section:job+' '+lab.tide.mode,elapsed:+elapsed.toFixed(2),clear:lab.tide.result?.clear,...summary(s)})
      s=stats();each=t
     }
     if(lab.tide.result){rounds+=Number(lab.tide.result.clear);set(++i)}
     if(elapsed>=seconds){
      resolve()
      return
     }
     requestAnimationFrame(frame)
    }catch(e){reject(e)}
   }
   requestAnimationFrame(frame)
  })
  await record19({total:true,rounds,completed:i,elapsed:(lastFrame-first)/1000,...summary(all)})
  if(all.paused)throw Error('unexpected pause')
 },{seconds,detail:process.env.DETAIL||'auto'})
}).catch(e=>{console.error(String(e).slice(0,460));process.exitCode=1})
