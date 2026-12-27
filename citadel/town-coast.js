'use strict'
// Shaped shores and carved paths. Shore points follow clockwise on the map.
// Keep the insides of the harbours open when triangulating the concave tops.
const TownCoast=(()=>{
 const T=THREE,{Z,S,H,W,sea,shores,trails,decks,bridges,rise}=TownProjection
 const {Form,V,tint,transform,mix}=Sculpt
 const {PI,cos,sin,atan2,sqrt,hypot}=Math,TAU=2*PI
 const reefs=[[6.58,36.59,1.6],[15.09,43.52,.957],[24.3,42.47,1.05],[32.07,41.46,1.31],[34.09,37.18,.61],[55.46,42.7,1.29],[77.4,20.81,1.17],[80.86,15.68,.74],[69.52,3.41,.95],[61.42,6.22,1.34],[31.48,3.61,1.37],[27.57,13.51,.89],[3.43,21.85,1.03],[24.18,17.14,.576],[63.72,17.19,.816],[74.47,28.47,.68]]
 function coast(studio){
  const b=new Form(87524),land=new Form(1198),stone=new Form(7145)
  const {paint:p,shore:q}=studio
  const foam=new Path2D(),sand=new Path2D()
  function edge(nodes,k){
   const chain=[nodes.at(-1),...nodes,nodes[0],nodes[1]]
   const start=nodes[0],isStart=v=>hypot(v.x-start[0],v.z-start[1])<.0001
   const ring=Atlas.spline(chain,.4)
   const pts=ring.slice(ring.findIndex(isStart),ring.findLastIndex(isStart))
   const perimeter=pts.map((v,i)=>{
    const a=pts[(i+pts.length-1)%pts.length],r=pts[(i+1)%pts.length]
    const dx=r.x-a.x,dz=Z(r.z-a.z),h=hypot(dx,dz),X=dz/h,Y=-dx/h
    const wobble=.099*sin(v.s*3.144)+.123*cos(1.782*v.s+k)+.063*sin(v.s*6.23)
    return {x:v.x+wobble*X,z:Z(v.z)+wobble*Y,X,Y,s:v.s}
   })
   const n=pts.length
   const shape=perimeter.map(({x,z})=>new T.Vector2(x,z))
   const ids=perimeter.map(({x,z})=>land.pt(V(x,0,z),V(0,1,0),'ffffff'))
   for(const [a,d,e] of T.ShapeUtils.triangulateShape(shape,[]))land.tri(ids[e],ids[d],ids[a])
   let last
   for(const [r,y,angle,col] of [[0,0,0,'ffffff'],[.19,-.044,.35,'faffde'],[.34,-.137,.78,'dcea9f'],[.418,-.29,1.34,'9bc84c'],[.358,-.46,1.9,'64882e'],[.21,-.51,1.91,'656c31'],[.19,-.61,1.5,'ad814e'],[.3,-.88,1.29,'ffc281'],[.58,-1.42,1.23,'fcdfa4'],[.64,-1.71,1.16,'b29372']]){
    const a=land.size
    for(const pt of perimeter){
     const {x,z,X,Y,s}=pt
     const warp=Math.sin(2.01*s)*.08+.82+.09*Math.cos(4.88*s)
     land.pt(V(x+X*r,y*warp,z+Y*r),V(X*sin(angle),cos(angle),Y*sin(angle)),col)
    }
    if(last!=null)for(let i=0;i<n;i++)land.quad(last+i,last+(i+1)%n,a+(i+1)%n,a+i)
    last=a
   }
   foam.moveTo(perimeter[0].x,perimeter[0].z*S)
   let rock=0
   for(const {x,z,X,Y,s} of perimeter){
    foam.lineTo(x,z*S)
    if(s<rock)continue
    const d=stone.rand(.62,1.32),h=stone.rand(.62,.9)
    rock=s+d*1.35
    stone.at(x-.018*X,-.445-h,z-.018*Y,atan2(X,Y)+stone.rand(-.24,.24),()=>{
     stone.orb(0,0,0,d,h,.83,stone.pick(['deb89a','c8a787','e6c8a3','e6bf95','d2b399','c1a992']),8,5,.16,0,.64)
    })
   }
   foam.closePath()
  }
  for(const [i,list] of shores.entries())edge(list,i)
  for(const [x,v,r] of reefs){
   foam.moveTo(x+.84*r,v)
   foam.ellipse(x,v,.84*r,.62*r,-.31,0,TAU)
   foam.closePath()
   stone.scope(transform(x,sea+.037,Z(v),stone.rand(-.64,.78),.19,.41,r),()=>{
    stone.orb(0,0,0,1.14,1.29,.846,'b8bac0',8,5,.23,0,.76)
    stone.orb(-.876,-.09,.28,.728,.897,.59,'c3bfb5',7,5,.193,0,.74)
   })
  }
  q.fillStyle='#000';q.fillRect(0,0,W,H)
  q.lineJoin='round';q.lineCap='round'
  for(let i=71;i>=1;i--){
   const c=Math.round(255*(1-i/72))
   q.strokeStyle='rgb('+c+','+c+','+c+')'
   q.lineWidth=i*.109
   q.stroke(foam)
  }
  q.fillStyle='#fff';q.fill(foam)
  const field=p.createLinearGradient(12,5,36,H)
  field.addColorStop(0,'#92c039');field.addColorStop(.43,'#9bc941');field.addColorStop(1,'#88b32b')
  p.fillStyle=field;p.fillRect(0,0,W,H)
  p.lineJoin='round';p.lineCap='round'
  for(let i=0;i<8000;i++){
   const x=b.rand(0,W),v=b.rand(0,H),a=b.rand(.015,.071)
   p.strokeStyle=b.pick(['#51680835','#ffff9947','#44710c2a'])
   p.lineWidth=a
   p.beginPath();p.moveTo(x,v);p.lineTo(x+b.rand(-.1,.083),v-.151);p.stroke()
  }
  // Paths widen as they approach the landing, leaving continuous sand
  // underneath each ramp. A fine ochre edge sets them into the meadow.
  for(const path of [...trails,...decks]){
   sand.moveTo(...path[0])
   for(const a of Atlas.spline(path,.17))sand.lineTo(a.x,a.z)
  }
  for(const [w,c] of [[2.26,'#8db332'],[2.07,'#cba756'],[1.92,'#f5d788'],[1.62,'#ffda93']]){
   p.strokeStyle=c;p.lineWidth=w*.936;p.stroke(sand)
  }
  // Local contact shade painted into the same ground material as the path.
  function contact(x,v,rx,rz=rx*.74,d=.4){
   p.save();p.translate(x,v);p.scale(rx,rz)
   const g=p.createRadialGradient(0,0,0,0,0,1)
   g.addColorStop(0,'rgba(65,43,12,'+d+')')
   g.addColorStop(.48,'rgba(61,42,17,'+(d*.66)+')')
   g.addColorStop(1,'rgba(70,45,22,0)')
   p.fillStyle=g;p.fillRect(-1,-1,2,2);p.restore()
  }
  // The blue pool is a shallow carved inset surrounded by sedges and rocks.
  const [ax,av,rx,rz]=TownProjection.ponds[0]
  for(const [w,color] of [[1.184,'#b8d44b'],[1.116,'#669729'],[1.046,'#a88149'],[1.017,'#f3cc82'],[1,'#147d89'],[.92,'#00b4bf'],[.82,'#15ced0']]){
   p.beginPath();p.ellipse(ax,av,rx*w,rz*w,0,0,TAU);p.fillStyle=color;p.fill()
  }
  p.lineWidth=.067
  for(let i=0;i<17;i++){
   const t=b.rand(0,TAU),r=b.rand(.03,.85),x=ax+rx*cos(t)*r,v=av+rz*sin(t)*r
   p.strokeStyle='#b5ffeb91'
   p.beginPath();p.moveTo(x-.11,v);p.quadraticCurveTo(x,v+.073,x+.19,v-.03);p.stroke()
  }
  for(const [x,v,r] of [[40.97,38.68,.44],[41.4,39.01,.22],[46.23,39.6,.49],[47.13,39.07,.26],[47.92,36.85,.34],[11.65,22.69,.48],[7.2,8.76,.794],[6.52,9.18,.349],[65.71,26.18,.643],[66.62,16.59,.51],[77.66,7.36,.58],[34.27,25.95,.39],[23.17,39.61,.62]]){
   stone.orb(x,r*.1,Z(v),r,r*.84,r*.82,'c1b8a0',9,5,.183)
   contact(x+.1,v,r*1.71,r*1.14,.52)
  }
  studio.item(land,studio.grass)
  studio.item(stone)
  return {contact}
 }
 function planks(b,route,height,n,width,red=false){
  function at(t,fn){
   const [x,v]=route(t),[xx,vv]=route(Math.min(1,t+.0012)),[x0,v0]=route(Math.max(0,t-.0012))
   b.at(x,height(t),Z(v),atan2(xx-x0,Z(vv-v0)),fn)
  }
  for(let i=0;i<n;i++){
   const t=(i+.5)/n,[x,v]=route(i/n),[X,V]=route((i+1)/n)
   const rise=height((i+1)/n)-height(i/n)
   const span=hypot(X-x,Z(V-v)),len=hypot(span,rise)
   const wood=red?'ed6653':b.pick(['e8a868','cc8351','da904c','dfa46c','d28a53'])
   at(t,()=>b.scope(transform(0,0,0,0,-atan2(rise,span)),()=>{
    // Camber the deck with the arch. Toast the short ends of each board.
    b.box(0,-.087,0,width,.249,len*1.025,(p,n)=>tint(wood,.886+.087*n.y+.064*p.x/width),.058)
    for(const side of [-1,1])b.box(side*(width*.5-.36),-.341,0,.238,.354,len+.22,red?'a23b23':'8a4b2c',.046)
   }))
  }
  const m=red?5:Math.ceil(n/3)
  for(const side of [-1,1]){
   const rails=[]
   for(let j=0;j<=m;j++){
    const t=j/m
    at(t,()=>{
     const x=side*(width*.5-.065),color=red?'af281e':'985927'
     const h=red?.96:.75
     b.rod([x,-.41,0],[x,h,0],.148,color,10,.129)
     if(!red){
      const footing=-height(t)-1.82
      b.rod([x*.832,footing,0],[x*.832,-.126,0],.219,'734022',8,.172)
      if(side===1)b.box(0,-.264,0,width,.278,.367,'894923',.047)
     }
     b.rod([x,h-.03,0],[x,h+.052,0],.171,red?'ffd16a':'ffcb86',10,.162)
    })
   }
   for(let j=0;j<=n;j++){
    const t=j/n,[x,v]=route(t),[x0,v0]=route(Math.max(0,t-.002)),[x1,v1]=route(Math.min(1,t+.002))
    const a=atan2(x1-x0,Z(v1-v0)),dx=side*(width*.5-.065)
    rails.push([x+cos(a)*dx,height(t)+(red?.8:.56)-.071*Math.abs(sin(m*t*PI)),Z(v)-sin(a)*dx])
   }
   b.tube(rails,rails.map(()=>red?.115:.083),red?'f3583c':'a96236',7)
  }
 }
 function walks(studio){
  const b=new Form(447)
  for(const [i,path] of bridges.entries())planks(b,path,t=>rise(i,t),[13,13,30,13,27,21][i],i<4?2.6:2.28)
  planks(b,t=>[41.14+6.6*t,36.33-.21*sin(PI*t)],t=>.1+sin(PI*t)*.79,18,1.67,true)
  planks(b,t=>[73.46+1.24*t,12.29+3.83*t],t=>-.32*t,11,1.78)
  studio.item(b)
 }
 return {coast,walks}
})()
