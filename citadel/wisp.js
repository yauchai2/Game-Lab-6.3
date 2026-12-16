'use strict'
// Small, fully modelled guide. Each surface is shaded once in toy-space. It is
// intentionally independent of the shadow-camera pass and has no hit volume.
const Postbird=(()=>{
 let root,left,right,eyes,body,time=0,life=0,mode='',target=null
 const T=THREE
 function pearl(parent,geo,color){
  const a=geo.getAttribute('normal'),b=new Float32Array(a.count*3)
  const c=new T.Color(color),lit=new T.Color(),sun=new T.Color('#fff2bd')
  for(let i=0;i<a.count;i++){
   const light=Math.min(1,Math.max(0,.31-.31*a.getX(i)+.6*a.getY(i)+.55*a.getZ(i)))
   lit.copy(c).multiplyScalar(.41+.69*light).lerp(sun,light**4*.39).toArray(b,i*3)
  }
  geo.setAttribute('color',new T.BufferAttribute(b,3))
  const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true}))
  parent.add(mesh)
  return mesh
 }
 function sculpt(w){
  root=new T.Group();root.name='mailfinch';root.visible=false;w.scene.add(root)
  time=life=0;mode='';target=null
  body=new T.Group();root.add(body)
  const part=(p,c,x,y,z,u,v,t,r=0)=>{
   const m=pearl(p,new T.SphereGeometry(1,12,8),c)
   m.position.set(x,y,z);m.scale.set(u,v,t);m.rotation.z=r;return m
  }
  // Mail finch. The cap, neckerchief and two little tail feathers remain
  // legible at the normal walking camera. The facing rig follows the route.
  part(body,'#087985',0,.015,0,.302,.29,.234)
  part(body,'#fff3bf',0,-.064,.091,.245,.211,.162)
  part(body,'#12969c',0,.128,.073,.284,.211,.162)
  part(body,'#e8432f',0,-.118,.084,.265,.069,.222,-.068)
  part(body,'#ffbc2e',0,-.121,.303,.057,.058,.032)
  part(body,'#ff6848',.238,-.144,.027,.179,.048,.059,.213)
  part(body,'#6eaf22',-.068,.325,.025,.065,.149,.07,.806)
  part(body,'#a8d72c',.045,.334,.013,.062,.12,.074,-.46)
  part(body,'#db6522',0,.004,.261,.063,.058,.063)
  part(body,'#ffac22',0,.027,.259,.084,.042,.079)
  eyes=new T.Group();body.add(eyes);eyes.position.y=.069
  for(const d of [-1,1]){
   part(body,'#fff5d8',d*.108,.057,.19,.108,.117,.066)
   part(eyes,'#302121',d*.107,0,.253,.038,.063,.024)
   part(eyes,'#fffeed',d*.107-.012,.029,.277,.013,.016,.009)
   part(body,'#fa8656',d*.166,-.011,.241,.045,.026,.017)
   part(body,'#ffad1f',d*.087,-.258,.074,.063,.055,.09)
   part(body,'#055f6a',d*.126,-.23,-.094,.074,.129,.06,d*.35)
   const g=new T.Group();body.add(g);g.position.set(d*.251,.011,-.021)
   if(d<0)left=g;else right=g
   part(g,'#128898',d*.105,.029,.011,.174,.077,.084,d*.32)
   part(g,'#1abdb3',d*.113,.086,0,.19,.058,.073,d*.397)
   part(g,'#fef2ba',d*.116,-.043,0,.139,.05,.047,d*.167)
  }
 }
 function paint(w,goal,dt){
  if(!w||!w.data)return
  if((!root||root.parent!==w.scene)&&!goal)return
  if(!root||root.parent!==w.scene)sculpt(w)
  if(!goal&&life===0)return
  if(!modal)time+=dt
  life=prefs.motion?bound(life+(goal?3.45:-4.45)*dt,0,1):Number(!!goal)
  root.visible=life>0
  if(!root.visible){mode='';target=null;return}
  if(goal&&mode!==goal.mode){
   mode=goal.mode
   if(!target)target={...goal}
  }
  const t=prefs.motion?time:0
  if(goal&&target){
   const u=1-Math.exp(-dt*7.5)
   for(const k of ['x','z','h'])target[k]+=(goal[k]-target[k])*u
  }
  const {x,z,h}=target
  root.position.set(x,w.data.height(x,z)+h+.126*Math.sin(t*3.144)+.5*(1-life),z)
  root.quaternion.copy(w.camera.quaternion)
  const drive=goal?bound((goal.x-x)*.14,-.35,.35):0
  body.rotation.set(.09+.05*Math.sin(t*3.87),drive+.18*Math.sin(t*2.16),-.056-drive+.09*Math.cos(t*2.38))
  const wing=.21+.5*Math.sin(t*13.98)
  left.rotation.z=-wing;right.rotation.z=wing
  eyes.scale.y=Math.min(1,.075+Math.abs(t%3.4-2.86)*19)
  const k=life*life*(3-2*life)+.138*Math.sin(life*Math.PI)
  root.scale.setScalar(k*(.94+.04*Math.sin(t*4.7))*(narrow?.896:1))
  w.shadowFoot(x,z,.51,.36,.54*k)
 }
 return {paint,get visible(){return !!root?.visible&&root.parent===world3D?.scene}}
})()

