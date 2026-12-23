'use strict'
// Under the same tree, 2P must get the same cut through the foreground as
// the leader. Compare pixels from a visible and a hidden rig with all
// props intact and the time, lighting and camera fixed.
const assert=require('node:assert/strict')
require('./scene-fixture.cjs')(async(p,shot)=>{
 await p.evaluate(()=>{
  prefs.motion=false
  Duet.start('couch','ranger')
  window.sightPair=(x,z,a,b,swap)=>{
   const first={x,z},second={x:a,z:b},here=swap?first:second,there=swap?second:first
   if(![here,there].every(o=>Town.map.walk.canWalk(o.x,o.z,.42)))throw Error('Off the path')
   Town.arrive(here);Object.assign(Duet.actor(),toGame(there))
   for(let i=0;i<30;i++)update(1/60)
   paintField()
   const w=world3D,gl=w.gl.getContext()
   const q=w.project(x,z,1.3),r=w.units*.9
   const f=gl.drawingBufferWidth/1200
   const size=Math.floor(r*2*f)
   const copy=()=>{
    w.render()
    const pix=new Uint8Array(size*size*4)
    gl.readPixels(Math.round((q.x-r)*f),Math.round((676-q.y-r)*f),size,size,gl.RGBA,gl.UNSIGNED_BYTE,pix)
    return pix
   }
   const near=copy()
   const hide=swap?w.uniform.uHero:w.uniform.uCompanion
   const old=hide.value.clone()
   hide.value.x=-1000
   const covered=copy()
   hide.value.copy(old)
   let diff=0
   for(let j=0;j<near.length;j+=4){
    const d=Math.abs(near[j]-covered[j])+Math.abs(near[j+1]-covered[j+1])+Math.abs(near[j+2]-covered[j+2])
    if(d>45)diff++
   }
   paintField()
   return Math.round(diff/(size*size)*100)
  }
 })
 const sightings=[]
 for(const [id,...coords] of [['orchard',75.66,81.3,70.66,77.3],['kiln',99.4,59.02,94.4,59.02],['beacon',129.87,85.84,124.87,87.84]]){
  for(const lead of [false,true]){
   const pixels=await p.evaluate(args=>sightPair(...args),[...coords,lead])
   assert(pixels>23,id+' '+(lead?1:2)+'P sightline clipped '+pixels+'%')
   sightings.push(pixels)
   await shot('sight-'+id+'-'+(lead?1:2))
  }
 }
 assert(await p.evaluate(()=>{Duet.stop();paintField();return world3D.uniform.uCompanion.value.w===0}))
 console.log('Sightlines, 2P then 1P, changed foreground percentages',sightings)
})
