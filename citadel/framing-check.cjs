'use strict'
// Render the same poses twice. A roof, leaf or off-camera shadow dropped by
// the fine pass will show up in the framebuffer (including scene entry).
const assert=require('node:assert/strict')
require('./scene-fixture.cjs')(async p=>{
 const count=await p.evaluate(()=>{
  const w=world3D
  prefs.audio=false;profile.completed=31
  prefs.detail='low';w.resize(renderDensity())
  const ctx=w.gl.getContext()
  const buf=()=>new Uint8Array(ctx.drawingBufferWidth*ctx.drawingBufferHeight*4)
  let uncut=buf(),tight=buf()
  const measure=(label,frame,drift)=>{
   w.snap=true;w.frameAt(frame,1/60)
   // A scene load can change density even with the same CSS viewport.
   // Comparing two buffers after a failed read would count a false match.
   if(uncut.length!==ctx.drawingBufferWidth*ctx.drawingBufferHeight*4){
    uncut=buf();tight=buf()
   }
   const draw=(dst,full)=>{
    w.slice=full?1:frame.slice
    if(full){
     w.projected=()=>2
     w.clipTerrain=()=>{
      for(const tile of w.tiles){
       tile.visible=true
       if(!tile.layers.isEnabled(2))tile.layers.enable(0)
      }
     }
    }else {delete w.projected;delete w.clipTerrain}
    w.dirty=true
    if(full){
     // Use a much wider anchor window too. Testing only the fine filter
     // misses a tree rejected before its crown is ever projected.
     const radii=w.pieces.map(p=>p.radius)
     for(const p of w.pieces)p.radius+=8
     w.cull()
     w.pieces.forEach((p,i)=>p.radius=radii[i])
    }else if(drift){
     // Reuse the cached list just before a rescan in a moving, zooming shot.
     // Draw with the real camera and sun matrices at the end of the step.
     const {x,y,z,width}=w
     w.width-=drift.width;w.x+=drift.x;w.y+=drift.y;w.z+=drift.z
     w.cull()
     Object.assign(w,{x,y,z,width})
     w.cull()
     if(w.lastWidth===width)throw new Error('framing test lost the cached shot')
    }else w.cull()
    w.animateProps()
    // The reference retains the main surface materials during the sun pass.
    // The optimised materials must leave the same visible shadows.
    const parts=w.depthParts
    if(full)w.depthParts=[]
    w.render()
    w.depthParts=parts
    ctx.readPixels(0,0,ctx.drawingBufferWidth,ctx.drawingBufferHeight,ctx.RGBA,ctx.UNSIGNED_BYTE,dst)
    const err=ctx.getError()
    if(err||ctx.isContextLost())throw new Error('cannot compare '+label+' (WebGL '+err+')')
    return w.gl.info.render.triangles
   }
   const a=draw(uncut,true),b=draw(tight,false)
   let changed=0,max=0
   const width=ctx.drawingBufferWidth,edge=Math.floor(width*(1-frame.slice)/2)
   if(w.gl.getScissorTest())throw new Error('viewport not restored')
   for(let y=0;y<ctx.drawingBufferHeight;y++){
    const end=(y*width+width-edge)*4
    for(let j=(y*width+edge)*4;j<end;j++)if(tight[j]!==uncut[j]){
     changed++;max=Math.max(max,Math.abs(tight[j]-uncut[j]))
    }
   }
   return {label,a,b,changed,max}
  }
  const rows=[],spots=[[100,91],[93,80],[110,96],[102,109],
    ...TownSurvey.districts.map(s=>[s.spot[0]+100,s.spot[1]+90])]
  function shots(label,points){
   const last=w.state
   for(let k=0;k<points.length;k++){
    const [x,z]=points[k]
    for(const [i,span] of [15.8,25.6,40.7,31.6,45.4].entries()){
     const t=47+k*3+i
     w.foundAt=t-(i===0?.19:1.1)
     const shot={...last,x,z,time:t,span,slice:i<3?1:i===3?.52:.35,zoom:1,motion:true}
     const name=label+'/'+k+'/'+span
     rows.push(measure(name,shot))
     if(i===1||i===3){
      const sign=k%2===0?1:-1
      rows.push(measure(name+'/pan',shot,{width:.64,x:i===1?.73:-.73,y:.34*sign,z:.73*sign}))
     }
    }
   }
  }
  frameStep=1/60;paintField();shots('town',spots)
  for(let n=0;n<5;n++){
   home=true;phase='shop';modal='';pausedJourney=null
   if(n===0){
    // Stable high-bank tree in the first clearing. Match the benchmark
    // route and the camera width between two consecutive culling scans.
    let seed=18585
    Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
    Lodge.seed=()=>82971
    profile=blankSky();profile.completed=31;profile.clears=36
    prefs.crowns=31;profile.routes={0:Dungeons.restore(0,{mode:0})}
    prefs.selectedChapter=0;job='knight';modal='';reset(false,0)
    Voyage.set('knight',0);seed=52734
   }
   beginChapter(n);paintField()
   if(w.data.city||w.data.chapter!==n)throw new Error('scene '+n)
   if(n===0){
    w.foundAt=40
    rows.push(measure('uphill-canopy',{...w.state,x:112,z:136,span:25.83748,slice:1,time:45,zoom:1,motion:true},
     {width:.31,x:0,y:0,z:0}))
   }
   const zones=w.data.zones
   shots(n,[zones[0],zones[1],zones[3],zones[Dungeons.size()]].map(v=>[v.x,v.z]))
  }
  return rows
 })
 const failures=count.filter(f=>f.changed)
 const total=k=>count.reduce((v,f)=>v+f[k],0)
 console.log('Compared',count.length,'poses,',total('a'),'->',total('b'),'triangles;',failures.length,'changed frames')
 assert.deepEqual(failures.slice(0,8),[])
 assert.ok(total('b')<.92*total('a'))
 for(const [width,height] of [[320,568],[430,932],[768,1024],[844,390],[1440,900]]){
  await p.setViewportSize({width,height})
  const {f,cover,panel}=await p.evaluate(()=>{
   onresize();paintField()
   const r=document.getElementById('mountains').getBoundingClientRect(),w=world3D.slice
   return {f:w,cover:r.left+r.width*(1-w)/2<=.5&&r.right-r.width*(1-w)/2>=innerWidth-.5,panel:fieldSlice(true)}
  })
  assert.equal(panel,1)
  assert.ok(width<height?f<.62&&cover:f===1,JSON.stringify({width,height,f,cover}))
 }
}).catch(e=>{console.error(e);process.exitCode=1})
