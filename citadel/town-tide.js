'use strict'
// Moving details have a single clock, frozen by Reduce motion. Keep a visible
// source for the cascade and a real mooring for the launch at the end of the pier.
const TownTide=(()=>{
 const {Form,V,transform,tint}=Sculpt,{Z,sea}=TownProjection
 const {PI,sin,cos}=Math,TAU=2*PI
 function spring(studio,contact,dynamic){
  const b=new Form(4911),white='eeffff'
  const p=studio.paint
  contact(50.3,19.86,2.442,1.645,.503)
  for(const [r,c] of [[1.597,'#fcd376'],[1.46,'#658b42'],[1.328,'#1096a1'],[1.142,'#10ced1']]){
   p.fillStyle=c;p.beginPath();p.ellipse(50.51,19.612,r,1.078*r,-.381,0,TAU);p.fill()
  }
  for(const [x,v,r] of [[49.11,19.727,.394],[49.64,18.65,.508],[50.45,18.42,.334],[50.91,18.44,.251],[51.65,18.97,.364],[52.02,19.93,.403]]){
   b.orb(x,.18*r,Z(v),r,.874*r,r,'b5a786',8,5,.21)
  }
  // Water curls out over the lip, then accelerates down into the sea.
  const flow=t=>{
   const f=Math.max(0,(t-.545)/.455)
   return [50.527+.153*t,.048+.044*t+(sea-.091)*f*f,Z(19.67+2.94*(1-Math.pow(1-t,2.18)))]
  }
  const path=Array.from({length:17},(_,j)=>flow(j/16))
  for(let i=0;i<=20;i++){
   const u=(i-10)/10,color=tint('20c5df',b.rand(.931,1.095))
   for(let j=0;j<path.length;j++){
    const [x,y,z]=path[j],t=j/16
    const a=b.pt(V(x+u*(1.051+.146*cos(t*6.283)),y+.021*sin(i*1.87),z),V(.19*sin(i),1-t,.09+t*t*3.66),color)
    if(j&&i)b.quad(a-18,a-17,a,a-1)
   }
  }
  const [x,y,z]=path.at(-1)
  for(let j=0;j<30;j++){
   const v=b.rand(-.59,.61)
   const r=b.rand(.104,.421)
   b.orb(x+b.rand(-1.31,1.31),sea+b.rand(.02,.286),z+v,r,r,r,j%3?white:'a0f3eb',9,5,.043)
  }
  const water=studio.item(b,studio.porcelain,false)
  const spray=new Form(392)
  spray.tube([[0,0,0],[.005,-.141,.13],[0,-.321,.222]],[.012,.046,.018],white,5)
  const moving=studio.item(spray,studio.porcelain,false)
  for(let j=0;j<11;j++){
   const particle=j?moving.clone():moving
   if(j)water.parent.add(particle)
   dynamic.push(t=>{
    const f=(.969+j*.287+t*1.296)%1
    const [X,Y,D]=flow(.415+.478*f)
    particle.position.set(X+.86*sin(j*2.27),Y+.057,D+.086)
    particle.scale.setScalar(Math.min(1,Math.sin(PI*f)*1.46))
   })
  }
 }
 function harbour(studio,dynamic){
  const ship=new Form(2864)
  // A double-ended wood dinghy, the little raised gunwale, two benches,
  // one fixed mast and two overlapping linen sails.
  ship.tube([[-1.89,.409,0],[-1.36,.167,0],[0,.099,0],[1.365,.202,0],[2.093,.452,0]],[.061,.521,.686,.404,.051],'a35421',10,0,1.482)
  ship.orb(0,.657,0,1.622,.079,.824,'8a4c21',12,5)
  for(const s of [-1,1]){
   ship.tube([[-1.866,.543,0],[-1.289,.674,s*.672],[0,.764,s*.883],[1.212,.707,s*.604],[2.02,.658,0]],[.121,.084,.083,.08,.081],'ffc27a',7)
   ship.box(s*.81,.712,0,.259,.114,1.272,'e4a363',.046)
  }
  ship.rod([.11,.624,0],[.106,3.94,0],.087,'96521f',8,.057)
  ship.orb(.106,3.915,0,.118,.118,.117,'ffc337')
  for(const s of [-1,1]){
   const h=s>0?2.07:2.716
   for(let j=0;j<=7;j++){
    const t=j/7
    for(let i=0;i<6;i++){
     const u=i/5,r=(1-t)*u
     const w=ship.pt(V(.105+s*(.116+1.49*r),1.116+h*t+.151*u*(1-t),.36*sin(PI*u)*(1-t)+s*.08),V(-.35*sin(TAU*u),.48,1),s<0?'fff6de':'e0eff4')
     if(i&&j)ship.quad(w-7,w-6,w,w-1)
    }
   }
  }
  const sail=studio.item(ship,undefined,false)
  dynamic.push(t=>{
   sail.rotation.set(.053*sin(1.67*t),.428+.054*sin(t*.765),.043*cos(t*1.57))
   sail.position.set(76.46+.119*sin(.618*t),sea-.051+.111*sin(t*1.86),Z(17.576+.097*sin(t*.826)))
  })
  const wake=new Form(1864)
  for(const sign of [-1,1]){
   wake.tube([[-1.936,.022,sign*.321],[-.832,.02,sign*1.031],[.143,.02,sign*1.062],[1.457,.02,sign*.549]],[.015,.066,.049,.01],'97efe6',6)
  }
  const eddy=studio.item(wake,studio.porcelain,false)
  dynamic.push(t=>{
   eddy.position.copy(sail.position);eddy.position.y=sea+.035
   eddy.rotation.y=sail.rotation.y;eddy.scale.setScalar(1.056+.056*sin(t*2.29))
  })
 }
 function flight(studio,dynamic){
  // Fish and gulls stay over the open channels, well away from destinations.
  const fish=new Form(3229)
  for(const [x,z,r] of [[0,0,.93],[1.746,.238,1.081],[.431,1.684,.745],[-1.643,.844,.948]]){
   fish.at(x,0,z,.392+fish.rand(-.11,.11),()=>{
    fish.orb(0,0,0,r*.694,.036,r*.21,'05576f',8,4)
    fish.tube([[-.34*r,0,0],[-.813*r,0,0]],[.052,.182*r],'085774',6,0,1.42)
   })
  }
  const school=studio.item(fish,studio.porcelain,false)
  dynamic.push(t=>school.position.set(25.41+1.2*sin(.37*t),sea+.031,Z(3.96-.394*sin(.37*t))))
  const pod=school.clone();school.parent.add(pod)
  dynamic.push(t=>pod.position.set(67.5+1.01*sin(.479*t),sea+.036,Z(39.02-.481*sin(.479*t))))
  const gull=new Form(3223)
  gull.orb(0,.009,0,.527,.207,.193,'fffbdf')
  gull.orb(.42,.112,0,.205,.203,.183,'fffbed')
  gull.rod([.537,.118,0],[.838,.066,0],.105,'f79e06',7,.015)
  gull.rod([-.236,.052,0],[-.683,.185,0],.092,'f8eece',6,.151)
  const bird=studio.item(gull,studio.porcelain,false)
  for(let i=0;i<2;i++){
   const body=i?bird.clone():bird
   if(i)bird.parent.add(body)
   body.scale.setScalar(i?.828:.964)
   for(const s of [-1,1]){
    const wing=new Form(4624)
    wing.tube([[.02,0,0],[-.084,.223,s*.665],[-.348,.331,s*1.002],[-.666,.263,s*1.488]],[.14,.16,.103,.023],(k,t)=>t>.83?'466579':'fffefb',7,0,1.786)
    const flap=studio.item(wing,studio.porcelain,false)
    body.add(flap)
    dynamic.push(t=>flap.rotation.x=s*.31*sin(3.349*t-.647*i))
   }
   dynamic.push(t=>{
    body.position.set(72.46+3.64*i+.962*sin(.642*t+i*.297),1.003+.21*cos(1.41*t),Z(36.99-1.651*i+.46*cos(t*.922)))
    body.rotation.y=-.72+.213*sin(.652*t+.071*i)
   })
  }
 }
 return {spring,harbour,flight}
})()
