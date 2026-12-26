'use strict'
// Render the same poses twice. A roof, leaf or off-camera shadow dropped by
// the fine pass will show up in the framebuffer (including scene entry).
const assert=require('node:assert/strict')
require('./scene-fixture.cjs')(async p=>{
 const count=await p.evaluate(()=>{
  const w=world3D
  prefs.audio=false;profile.completed=31
  prefs.detail='low';w.resize(.87)
  const ctx=w.gl.getContext()
  const buf=()=>new Uint8Array(ctx.drawingBufferWidth*ctx.drawingBufferHeight*4)
  const uncut=buf(),tight=buf()
  const measure=(label,frame)=>{
   w.snap=true;w.frameAt(frame,1/60)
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
    w.dirty=true;w.cull();w.animateProps();w.render()
    ctx.readPixels(0,0,ctx.drawingBufferWidth,ctx.drawingBufferHeight,ctx.RGBA,ctx.UNSIGNED_BYTE,dst)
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
     rows.push(measure(label+'/'+k+'/'+span,{...last,x,z,time:t,span,slice:i<3?1:i===3?.52:.35,zoom:1,motion:true}))
    }
   }
  }
  frameStep=1/60;paintField();shots('town',spots)
  for(let n=0;n<5;n++){
   home=true;phase='shop';modal='';pausedJourney=null;beginChapter(n);paintField()
   if(w.data.city||w.data.chapter!==n)throw new Error('scene '+n)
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
