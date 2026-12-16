'use strict'
// Cross-fades only affect the display rig. Input, collision, skill events and
// trail timings keep using the player's current direction and authored keys.
const PoseBlend=(()=>{
 const T=THREE,axisZ=new T.Vector3(0,0,1)
 const norm=a=>Math.atan2(Math.sin(a),Math.cos(a))
 const rose=['E','SE','S','SW','W','NW','N','NE']
 const angle=d=>-rose.indexOf(d)*Math.PI*.25
 function blend(from,to,delta,t,role){
  const a=from,b=to,c=new Float32Array(196)
  const f=Math.max(0,Math.min(1,t)),u=f*f*(3-2*f)
  const before=new T.Quaternion().setFromAxisAngle(axisZ,delta*u)
  const after=new T.Quaternion().setFromAxisAngle(axisZ,delta*(u-1))
  const p=new T.Vector3(),q=new T.Vector3(),r=new T.Quaternion(),s=new T.Quaternion()
  for(let j=0;j<168;j+=8){
   p.fromArray(a,j).applyQuaternion(before)
   q.fromArray(b,j).applyQuaternion(after)
   p.lerp(q,u).toArray(c,j)
   c[j+3]=a[j+3]+(b[j+3]-a[j+3])*u
   r.fromArray(a,j+4).premultiply(before)
   s.fromArray(b,j+4).premultiply(after)
   r.slerp(s,u).normalize().toArray(c,j+4)
  }
  // Keep the forearms and legs connected while gripping a new target.
  for(let side=0;side<=8;side+=8){
   for(let j=5;j<=8;j++){
    const k=(j+side)*8,k2=((j===6?4:j===8?10:j+1)+side)*8
    p.fromArray(c,k)
    q.fromArray(c,k2).sub(p)
    const len=q.length()
    if(len>.001){
     r.fromArray(c,k+4)
     s.setFromUnitVectors(p.copy(axisZ).applyQuaternion(r),q.multiplyScalar(1/len))
     r.premultiply(s).normalize().toArray(c,k+4)
     c[k+3]=Math.max(.21,len/(j<7&&role!=='knight'?.379:.36))
    }
   }
  }
  for(let j=168;j<196;j++){
   const d=b[j]-a[j]
   c[j]=a[j]+u*(j===173?norm(d):d)
  }
  return c
 }
 function player(){
  let shown=null,item,action,direction,prev=-1,rot=0,fade=null
  return function pose(target,role,kit,id,dir,time,enabled=true){
   const next=angle(dir),dt=time-prev
   if(shown&&item===kit&&enabled&&dt>=0&&dt<.273){
    if(id!==action||dir!==direction){
     const seconds=(id==='A01'?.147:id==='A02'?.091:id==='C08'?.049:.074)
     fade={from:shown,begin:prev,seconds,rotation:rot}
    }
   }else fade=null
   item=kit;prev=time;action=id;direction=dir
   if(fade){
    const k=(time-fade.begin)/fade.seconds
    if(k<1){
     const delta=norm(next-fade.rotation)
     rot=fade.rotation+delta*(k*k*(3-2*k))
     return shown=blend(fade.from,target,delta,k,role)
    }
    fade=null
   }
   rot=next
   return shown=target
  }
 }
 return {player,blend,angle}
})()
