'use strict'
// Depth-tested against the terrain and actors. The separate light rig avoids
// modifying the terrain's shadow pass or its resource-disposal traversal.
const ItemStage=(()=>{
 const T=THREE,scene=ItemModels.studio(),pool=[]
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const moving=()=>prefs.motion&&!reduced.matches
 let used=0
 function place(id,x,y,z,scale,tilt,turn,roll){
  let m=pool[used]
  if(!m){m=ItemModels.create(id);pool.push(m);scene.add(m)}
  used++
  m.geometry=ItemModels.geometry(id);m.material=ItemModels.material(id);m.name=id
  m.position.set(x,y,z);m.scale.setScalar(scale)
  m.rotation.set(tilt,turn,roll,'XYZ')
 }
 function pose(o){
  const motion=moving(),t=motion?bound((elapsed-o.born)/.52,0,1):1
  const phase=world3D.clock*1.76+(o.spin||0)
  const bob=motion?Math.sin(phase*1.43):0
  return {t,bob,k:Math.min(1,t*4.4),h:33+43*Math.sin(PI*t)*(1-t*.54)+bob*3,
   yaw:motion?.49*Math.sin(phase)+1.05*(1-t):.28}
 }
 function flight(f){
  const t=bound(f.t/f.life,0,1),p=t*t*(3-2*t)
  return {t,p,h:33+37*p+58*Math.sin(PI*t)}
 }
 function render(w){
  used=0
  const tilt=-w.angle+.19
  if(phase==='fight')for(const o of Relics.ground){
   const {x,z}=toMetres(o),v=w.project(x,z)
   if(v.x< -80||v.x>1280||v.y< -80||v.y>820)continue
   const {t,bob,k,h,yaw}=pose(o)
   if(!k)continue
   place(o.q.id,x,w.data.height(x,z)+h/(METRE*w.cs),z,
    24*k*(1+.16*Math.sin(PI*t))/METRE,tilt+bob*.06,yaw,(1-t)*.46+bob*.052)
  }
  for(const f of fx)if(f.type==='fetch'){
   const {t,p,h}=flight(f),a=toMetres(f),b=toMetres(hero)
   const y=w.data.height(a.x,a.z)*(1-p)+w.data.height(b.x,b.z)*p+h/(METRE*w.cs)
   place(f.item.id,a.x+(b.x-a.x)*p,y,a.z+(b.z-a.z)*p,24*(1-p*.83)/METRE,
    tilt,moving()?.31+2.35*t:.28,moving()?.45*Math.sin(PI*t):0)
  }
  if(phase==='fight'&&leg?.active&&leg.post18?.relay){
   const r=leg.post18.relay,t=leg.post18.age
   // With reduced motion the letter is still until collected.
   const u=r.sent==null?0:moving()?bound((t-r.sent)*2.4,0,1):1
   if(u<1){
    const {x,z,h}=Postroad.paper(r,.78,w),s=moving()?bound(t*3.8,0,1):1
    const bob=moving()?Math.sin(t*3)*.056:0
    place('P0'+(r.kind+1),x,h+bob+1.6*u,z,
     .96*s*(1-u),tilt,-.11,bob-.1+u*.64)
   }
  }
  if(phase==='fight'&&leg?.active&&leg.post18?.seal18){
   const q=leg.post18,r=q.seal18
   const u=r.sent==null?0:moving()?bound((q.age-r.sent)*2.65,0,1):1
   if(u<1&&(u>0||Postroad.present(q))){
    const a=Postroad.paper(r,.83,w),b=u?toMetres(r.to):a
    const x=a.x+(b.x-a.x)*u,z=a.z+(b.z-a.z)*u
    const age=q.age-r.at
    const flip=moving()&&!u?Math.sin(PI*bound(age/.34,0,1)):0
    const grow=moving()&&!u?bound(Math.min(age*7,(r.life-age)*9),0,1):1
    const height=u?a.h*(1-u)+(w.data.height(b.x,b.z)+2.43)*u+Math.sin(PI*u):a.h+flip*.24
    place('P0'+(q.kind+1),x,height,z,.99*grow*(1-u*.8),tilt-.28*flip,-.13+.36*flip,.09-u*.81)
   }
  }
  ScoutArt.render(w,place)
  if(!used)return
  pool.forEach((m,i)=>m.visible=i<used)
  const gl=w.gl,clear=gl.autoClear
  gl.autoClear=false
  try{gl.render(scene,w.camera)}finally{gl.autoClear=clear}
 }

 // A single transparent renderer for the four DOM buttons. Copy only changed
 // poses, keeping the actual button targets, keyboard navigation and hints.
 let studio,gl,camera,failed=false
 function preview(button,id){
  if(failed)return icon(button,id)
  if(!gl){
   try{
    gl=new T.WebGLRenderer({alpha:true,antialias:true})
    gl.setSize(224,224,false)
    studio=ItemModels.studio()
    camera=new T.OrthographicCamera(-1.04,1.04,1.04,-1.04,.1,9)
    camera.position.z=4
   }catch(e){failed=true;return icon(button,id)}
  }
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=224
  canvas.setAttribute('aria-hidden','true')
  const m=ItemModels.create(id),c=canvas.getContext('2d')
  let last='',yaw=-.31,tick=0
  // Settle each model on the same invisible shelf, even for a wide
  // two-hand weapon. Do not move the button or its pointer bounds.
  const box=m.geometry.boundingBox
  button.style.setProperty('--seat',Math.max(0,(1-box.max.y)*.286).toFixed(3))
  canvas.pose=(time,active)=>{
   const phase=time*.00153+Number(button.dataset.loot)*1.56
   const goal=active?-.22+.335*Math.sin(phase):-.322+.165*Math.sin(phase)
   const glide=tick?Math.min(1,Math.max(0,time-tick)*.012):1
   tick=time
   yaw=moving()?yaw+(goal-yaw)*glide:-.271
   const turn=Math.round(yaw*56)/56
   if(turn===last)return
   last=turn
   m.rotation.set(.178,turn,-.058)
   studio.add(m);gl.render(studio,camera);studio.remove(m)
   c.clearRect(0,0,224,224);c.drawImage(gl.domElement,0,0)
  }
  canvas.pose(performance.now(),false)
  button.append(canvas)
  return canvas
 }
 function copy(button,id){
  const source=button.querySelector('canvas')
  if(!source)return icon(document.body,id,'flyHome')
  const fly=source.cloneNode()
  fly.className='flyHome';fly.getContext('2d').drawImage(source,0,0)
  document.body.append(fly)
  return fly
 }
 return {render,pose,flight,preview,copy}
})()
