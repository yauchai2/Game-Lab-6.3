'use strict'
// A second orthographic view, sharing the game's single WebGL renderer. All
// destinations, selection areas and labels use the same camera projection.
const TownModel=(()=>{
 const T=THREE,{Z,S,C,W,H}=TownProjection
 const {sin,cos,hypot,PI,min,max}=Math
 function beads(clock){
  return new T.ShaderMaterial({uniforms:{uTime:clock},vertexShader:`
   attribute vec4 ink;
   uniform float uTime;
   varying vec3 vInk;
   void main(){
    vec3 pos=position;
    float glint=pow(max(0.,cos(uTime*3.16-ink.w*.62)),5.);
    pos.y+=step(.01,ink.w)*glint*.062;
    vInk=ink.rgb+vec3(.015,.096,.198)*glint;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
   }`,fragmentShader:`
   varying vec3 vInk;
   void main(){ gl_FragColor=vec4(vInk,1.); }`})
 }
 function compile(world){
  const scene=new T.Scene(),markers=new T.Scene()
  const studio=TownLagoon.studio(scene,world.noise)
  const dynamic=[],{contact}=TownCoast.coast(studio)
  TownCoast.walks(studio)
  const orient=TownFacades.village(studio,contact,dynamic)
  TownGardens.grove(studio,contact)
  TownGardens.corn(studio,contact)
  TownTide.spring(studio,contact,dynamic)
  TownTide.harbour(studio,dynamic)
  TownTide.flight(studio,dynamic)
  studio.finish()
  function pedestal(base,rim,top){
   const ring=new Sculpt.Form(16)
   ring.rod([0,-.054,0],[0,.015,0],1.745,base,38)
   ring.ring(0,.036,0,1.742,.136,rim,38,7)
   ring.ring(0,.067,0,1.764,.082,top,38,7)
   const disc=studio.item(ring,studio.porcelain,false)
   markers.add(disc)
   return disc
  }
  const plinth=pedestal('eaac57','fffae5','ffffff')
  const mint=pedestal('157f87','23d8c4','a3fff6')
  mint.visible=plinth.visible=false
  const lamp=beads(studio.time)
  const view=new T.OrthographicCamera(-42,42,H/2,-H/2,.1,260)
  const project=([x,v,y=0])=>{
   const p=new T.Vector3(x,y,Z(v)).project(view)
   return [(p.x+1)*.5,(1-p.y)*.5]
  }
  // Intersect the grass plane in this frame's camera, including during
  // the flyover. A tap anywhere on a district works in either orientation.
  const ray=new T.Vector3(),v=new T.Vector3()
  function ground(u,w){
   v.set(u*2-1,1-w*2,0).unproject(view)
   ray.set(0,0,-1).transformDirection(view.matrixWorld)
   v.addScaledVector(ray,-v.y/ray.y)
   return [v.x,v.z*S]
  }
  let body,path,heading=1.1,camAngle=0,isTall=false,pawnSize=1,width=W,height=H
  let buddy,lead,other,together
  function takeOff(pawn){
   if(!pawn)return
   markers.remove(pawn);pawn.material.dispose()
  }
  function position(point,mate){
   takeOff(body);takeOff(buddy)
   plinth.visible=true
   lead=point
   body=Players3D.miniature(world)
   markers.add(body)
   buddy=other=together=null
   mint.visible=!!mate
   if(mate){
    buddy=Players3D.miniature(world,mate)
    other=TownCourse.locate(toMetres(mate))
    together=TownCourse.companions(lead,other,isTall)
    markers.add(buddy)
   }
  }
  function seat(pawn,seat,point,size){
   const [x,v]=point.at
   seat.scale.setScalar(size*pawnSize)
   seat.position.set(x,point.h,Z(v))
   pawn.position.copy(seat.position);pawn.position.y+=.139
   pawn.rotation.set(-.119,heading,0,'XYZ')
   pawn.scale.setScalar(1.186*size*pawnSize)
  }
  function placePair(){
   if(!buddy)return seat(body,plinth,lead,1)
   seat(body,plinth,lead,together?.823:1)
   seat(buddy,mint,together||other,together?.756:.85)
  }
  function plot(trip){
   if(path){markers.remove(path);path.geometry.dispose();path=null}
   const points=trip.steps
   if(!points.length||trip.length<.65)return
   const b=new Sculpt.Form(119)
   let d=0,next=2.41*pawnSize,count=0
   for(let j=1;j<points.length;j++){
    const [a,v,h]=points[j-1],[x,y,H]=points[j]
    const dist=hypot(x-a,y-v)
    if(dist<.002)continue
    if(d<.001){
     const p=points.find(q=>hypot(q[0]-a,q[1]-v)>1.51)||points.at(-1)
     heading=Math.atan2(p[0]-a,Z(p[1]-v))
    }
    for(;next<d+dist;next+=1.356*pawnSize){
     const f=(next-d)/dist,X=a+f*(x-a),Y=h+f*(H-h),D=Z(v+f*(y-v))
     const R=.331*pawnSize
     b.orb(X+.03,Y+.031,D+.054,R*1.064,.057,R*1.014,()=>[.652,.313,.048],10,4)
     b.orb(X,Y+R*.806,D,R,R*.81,R,(u,w,z)=>{
      const shine=max(0,-.48*u+w*.829-.07*z),bright=shine**8
      return [1,.669+.24*w+.109*shine+.158*bright,.026+.229*shine+.741*bright]
     },12,8,0,++count)
    }
    d+=dist
   }
   if(b.size){
    path=new T.Mesh(b.mesh(),lamp)
    markers.add(path)
   }
  }
  function compose(ratio,square,tall,zoom){
   // Centre views on the island group and the seven counters, respectively.
   camAngle=tall?PI/2:0
   if(isTall!==tall){
    isTall=tall;orient(camAngle);studio.invalidate()
    if(buddy)together=TownCourse.companions(lead,other,isTall)
   }
   const k=tall?.911:S,c=tall?Math.sqrt(1-k*k):C
   const full=tall?max(56.3,93.58*ratio):max(83.91,47.25*ratio)
   const close=tall?max(33.01,40.01*ratio):max(38.24,28.27*ratio)
   width=(full+(close-full)*square)*zoom
   height=width/ratio
   // Keep the leader at the same screen coordinate while revealing the
   // islands. Rotation and reverse projection both use this one camera.
   const ax=42+(22.13-42)*square,az=Z(H/2+(28.13-H/2)*square)
   const keep=lead?(1-zoom)*(1-square):0
   const cx=ax+((lead?.at[0]??ax)-ax)*keep,cz=az+(Z(lead?.at[1]??0)-az)*keep
   view.left=-width*.5;view.right=width*.5;view.top=height*.5;view.bottom=-height*.5
   view.position.set(cx+118*c*sin(camAngle),118*k,cz+118*c*cos(camAngle))
   view.lookAt(cx,0,cz);view.updateProjectionMatrix();view.updateMatrixWorld()
   pawnSize=(1-.242*square)*(tall?1.187:1)
   return {width,height}
  }
  function draw(gl,t){
   studio.time.value=t
   for(const f of dynamic)f(t)
   if(body)placePair()
   const auto=gl.autoClear
   try{
    gl.info.reset()
    studio.bake(gl)
    gl.setRenderTarget(null)
    gl.autoClear=true;gl.render(scene,view)
    gl.autoClear=false;gl.clearDepth();gl.render(markers,view)
   }finally{gl.autoClear=auto}
  }
  function dispose(){
   // Body geometry belongs to Tailor. The miniature owns only its shader.
   body?.material.dispose();buddy?.material.dispose()
   const set=new Set()
   for(const root of [scene,markers])root.traverse(m=>{
    if(m.geometry&&m!==body&&m!==buddy)set.add(m.geometry)
   })
   for(const g of set)g.dispose()
   lamp.dispose();studio.dispose();studio.invalidate()
  }
  return {draw,compose,plot,position,project,ground,dispose,invalidate:studio.invalidate,get span(){return [width,height]}}
 }
 return {compile}
})()
