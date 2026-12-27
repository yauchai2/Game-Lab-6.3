'use strict'
// Drive the real joint palette and intercept the ground mask before it is
// uploaded. A planted toe must stay inside a dark contact patch even when
// the centre of a running boot has already lifted away from the ground.
const assert=require('node:assert/strict')
require('./scene-fixture.cjs')(async p=>{
 const report=await p.evaluate(()=>{
  const w=world3D,a=w.players.hero,stamp=w.shadowFoot,patches=[]
  const state={...w.state,actors:[],motion:false,sites:null,city:null,partner:null,ghosts:[],merchant:null}
  const ground=w.data.height(state.x,state.z)
  const q=new THREE.Quaternion(),point=new THREE.Vector3()
  let poses=0,planted=0,dim=0,missed=0,missing=0
  try{
   w.shadowFoot=(x,z,rx,rz,alpha,angle=0)=>patches.push({x,z,rx,rz,alpha,angle})
   for(const role of ['knight','warrior','mage','ranger','assassin'])for(const id of ['A01','A02','C01']){
    const clip=model.moves[id]
    for(const dir of Object.keys(clip.dirs))for(let n=0;n<3*clip.n;n++){
     patches.length=0
     state.hero={id,role,dir,angle:.37,index:Math.floor(n/3),t:n/60,branch:discipline(role,0).id}
     w.players.place(state)
     const joints=a.material.uniforms.joint.value
     let next=1 // the broad ambient shadow precedes the individual soles
     for(const bone of [4,12]){
      const k=bone*8,tip=Tailor.sole(role,bone,q.fromArray(joints,k+4))
      point.fromArray(joints,k).add(tip)
      point.set(point.x,point.z,-point.y).multiply(a.scale).applyQuaternion(a.quaternion).add(a.position)
      const height=point.y-ground
      if(!Number.isFinite(height))throw Error('invalid ankle transform')
      if(height>=.34)continue
      const patch=patches[next++]
      if(height>.042)continue
      planted++
      if(!patch){missing++;continue}
      const dx=point.x-patch.x,dz=point.z-patch.z,c=Math.cos(patch.angle),s=Math.sin(patch.angle)
      const distance=Math.hypot((c*dx+s*dz)/patch.rx,(c*dz-s*dx)/patch.rz)
      if(!(distance<.86))missed++
      if(!(patch.alpha>.8&&patch.alpha<=1))dim++
     }
     poses++
    }
   }
  }finally{w.shadowFoot=stamp}
  return {poses,planted,dim,missed,missing}
 })
 console.log('Boot contacts',report)
 assert.ok(report.poses>=6240&&report.planted>0)
 assert.equal(report.missing+report.dim+report.missed,0)
})
