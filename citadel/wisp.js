'use strict'
// Small, fully modelled guide. Each surface is shaded once in toy-space. It is
// intentionally independent of the shadow-camera pass and has no hit volume.
const Waystar=(()=>{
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
  root=new T.Group();root.name='waystar';root.visible=false;w.scene.add(root)
  time=life=0;mode='';target=null
  body=new T.Group();root.add(body)
  const s=new T.Shape(),loop=[]
  for(let i=0;i<10;i++){
   const r=i%2?.164:.343,a=Math.PI*.5-i*Math.PI/5
   loop.push([r*Math.cos(a),r*Math.sin(a)])
  }
  for(let i=0;i<10;i++){
   const [x,y]=loop[i],[nx,ny]=loop[(i+1)%10],[px,py]=loop[(i+9)%10]
   const mix=i%2?.12:.217
   const a=x+mix*(px-x),b=y+mix*(py-y)
   if(!i)s.moveTo(a,b);else s.lineTo(a,b)
   s.quadraticCurveTo(x,y,x+mix*(nx-x),y+mix*(ny-y))
  }
  s.closePath()
  const geo=new T.ExtrudeGeometry(s,{curveSegments:6,steps:1,depth:.074,bevelThickness:.083,bevelSize:.038,bevelSegments:5})
  geo.translate(0,0,-.037)
  pearl(body,geo,'#ffb312')
  const part=(p,c,x,y,z,u,v,t,r=0)=>{
   const m=pearl(p,new T.SphereGeometry(1,12,8),c)
   m.position.set(x,y,z);m.scale.set(u,v,t);m.rotation.z=r;return m
  }
  eyes=new T.Group();body.add(eyes)
  for(const d of [-1,1]){
   part(eyes,'#512315',d*.077,.014,.123,.024,.055,.016)
   part(body,'#ff7c4a',d*.121,-.048,.119,.042,.026,.011)
   const g=new T.Group();body.add(g);g.position.set(d*.224,.015,-.036)
   if(d<0)left=g;else right=g
   part(g,'#ffe7bb',d*.114,.024,0,.19,.067,.046,d*.39)
   part(g,'#fff5cf',d*.091,-.062,0,.145,.055,.041,d*.15)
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
  eyes.scale.y=Math.min(1,.075+Math.abs(time%3.4-2.86)*19)
  const k=life*life*(3-2*life)+.138*Math.sin(life*Math.PI)
  root.scale.setScalar(k*(.94+.04*Math.sin(t*4.7))*(narrow?.896:1))
  w.shadowFoot(x,z,.51,.36,.54*k)
 }
 return {paint,get visible(){return !!root?.visible&&root.parent===world3D?.scene}}
})()

