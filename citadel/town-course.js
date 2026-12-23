'use strict'
// Two coordinate systems, one choice of crossings. The walking grid dictates
// which bridges we take and in which order. On dry land simplify the half-metre
// steps into the paths carved on the miniature, including both sides of the pool.
const TownCourse=(()=>{
 const {stops,counters,trails,decks,bridges,rise,deck,shores,clear}=TownProjection
 const {hypot,min,max,PI,cos,sin}=Math
 const bounds=[[4,0],[4,1],[4,2],[4,3],[0,1],[3,2]]
 const inMetres=p=>({x:100+p[0],z:90+p[1]})
 const points=[...TownSurvey.districts,{key:'plaza',name:'中央廣場',spot:[0,2.57]}].map((d,i)=>({...d,region:i,at:stops[i],to:inMetres(d.spot)}))
 const doors=CityMap.sites.map((d,i)=>({key:d.id,name:d.id==='harbor'?'碼頭':d.name,region:4,at:counters[i],to:{x:d.x,z:d.z}}))
 const gap=(a,b)=>hypot(a[0]-b[0],a[1]-b[1])
 const regionCurves=[[1],[0],[2,3,14],[4,5],[6,7,8,9,10,11,12,13,15]]
 const coords=[
  [[-8.628,-27.831,49.27,13.56],[-15.53,-28.38,39,9],[-5.5,-31.9,50,7.7],[3,-29,55.1,11],[9.82,-25.2,58.87,16],[1.19,-22.15,43,18.07]],
  [[-27,-16.47,20.12,8.19],[-33.44,-11.27,13.04,7.19],[-34.91,-2,6.16,10.56],[-32.12,4.89,7.49,14.18],[-26.41,8.27,12.52,15.17],[-20.61,-4.3,18.3,12.05]],
  [[29.874,-1.615,75.57,9.66],[28.2,-9.57,75.71,6.95],[22.57,-3.6,69.3,13.18],[23.57,3.18,60.57,26.66],[25.16,6.9,58.69,27.18],[35.49,1.92,77.68,11.72],[33.16,5.155,70.61,23.97],[29.23,12.37,68.1,27.31],[28.08,1.66,68.69,16.55]],
  [[-4.45,25.46,44.28,37.62],[-4.45,22.32,44.21,35.93],[-10.48,25.46,39.69,37.88],[-4.45,29.32,44.35,40.59],[1.73,31.52,49.7,40.1],[10.64,27.47,58.99,37.48],[7.69,22.28,54.22,34.47],[4.11,26.34,53,37.13]],
  [[-14.54,-10.2,10.1,24.1],[-3,-15.58,21.51,19.72],[11.73,-9.82,31.04,21.53],[17.13,-1.05,33.54,25.82],[-8.72,14.91,18.9,39.24],[8.84,13.62,29.16,36.2],[-13.42,10.64,11.07,35.73],[.05,8.61,24.91,32.51],[5.91,-11.7,31.41,23.49],[.17,-5.27,23.85,25.08]]
 ]
 for(const d of [...points,...doors])coords[d.region].push([d.to.x-100,d.to.z-90,...d.at])
 for(const [i,pair] of bounds.entries())pair.forEach((part,k)=>{
  coords[part].push([...TownSurvey.links[i].nodes.at(-k),...decks[i].at(-k)])
 })
 // Fit the local affine transform to the neighbouring survey marks. Exact
 // control points include all twelve destinations, spawn and every bridgehead.
 function place(x,z,i){
  let w=0,u=0,v=0,s=0,t=0,xx=0,xz=0,zz=0,ux=0,uz=0,vx=0,vz=0
  for(const [a,b,X,Y] of coords[i]){
   const dx=a-x,dz=b-z,d=dx*dx+dz*dz
   if(d<.000001)return [X,Y]
   const k=1/(d*(1+.065*d))
   w+=k;s+=k*dx;t+=k*dz;u+=k*X;v+=k*Y
   xx+=k*dx*dx;xz+=k*dx*dz;zz+=k*dz*dz
   ux+=k*X*dx;uz+=k*X*dz;vx+=k*Y*dx;vz+=k*Y*dz
  }
  const D=xx*zz-xz*xz
  const a=(s*zz-t*xz)/D,b=(t*xx-s*xz)/D,f=w-a*s-b*t
  return [(u-a*ux-b*uz)/f,(v-a*vx-b*vz)/f]
 }
 function inside(p,i){
  let odd=false
  const [x,y]=p,ring=shores[i]
  for(let k=0,j=ring.length-1;k<ring.length;j=k++){
   const [a,b]=ring[k],[c,d]=ring[j]
   if((b>y)!==(d>y)&&x<a+(y-b)*(c-a)/(d-b))odd=!odd
  }
  return odd
 }
 let paths
 function streets(){
  const square=Array.from({length:25},(_,i)=>[20.47+2.931*cos(PI*i/12),28.49+2.35*sin(PI*i/12)])
  return regionCurves.map((indices,i)=>{
   const list=[]
   const lines=indices.map(k=>trails[k])
   if(i===4)lines.push(square)
   for(const path of lines){
    let last
    for(const point of Atlas.spline(path,.32)){
     const node={at:[point.x,point.z],all:[]}
     if(last)join(last,node)
     list.push(node)
     last=node
    }
   }
   function join(a,b){
    const d=gap(a.at,b.at)
    a.all.push([b,d]);b.all.push([a,d])
   }
   for(let j=0;j<list.length;j++)for(let k=0;k<j;k++){
    if(gap(list[j].at,list[k].at)<.75&&clear(list[j].at,list[k].at))join(list[j],list[k])
   }
   return list
  })
 }
 function near(a,i){
  paths??=streets()
  let n,d=Infinity
  for(const q of paths[i]){
   const l=gap(q.at,a)
   if(l<d){n=q;d=l}
  }
  return n
 }
 function locate(position){
  const x=position.x-100,z=position.z-90,d=deck(x,z)
  if(d&&d.d<1.67&&d.t>.014&&d.t<.986)return {at:[d.X,d.Y],h:d.h,bridge:d.i,t:d.t,region:bounds[d.i][+(d.t>=.5)]}
  const {shore,part}=TownSurvey.bank(x,z)
  const region=d&&d.d<1.66?bounds[d.i][+(d.t>=.5)]:shore<-.092?part:4
  let at=place(x,z,region)
  const road=near(at,region).at
  if(!inside(at,region)||!clear(at,road))at=road
  if(region===3&&hypot((at[0]-44.28)/3.82,(at[1]-37.63)/2.217)<1)at=road
  const h=level(at,region)
  return {at,h,region}
 }
 function level(p,i){
  if(i!==3||Math.abs(p[1]-36.16)>.95||Math.abs(p[0]-44.44)>3.32)return .097
  return .112+.798*sin(PI*(p[0]-41.14)/6.6)
 }
 // Keep the gold ring exactly at the start of the chosen path. A second
 // pawn can overlap it where the scale changes between street and model.
 // Use the nearest free shoulder of the same path or the same bridge.
 function companions(a,b,tall){
  const x=a.at[0],y=a.at[1],dx=b.at[0]-x,dy=b.at[1]-y
  const dist=(u,v)=>tall?hypot(u*.911,v/.79):hypot(u,v)
  if(dist(dx,dy)>=(tall?3.9:3.36))return null
  let best,score=Infinity
  function tryAt(at,h){
   const u=at[0]-x,v=at[1]-y,d=dist(u,v)
   if(d<2.14||!clear(at))return
   const s=hypot(u-dx,v-dy)*.59+Math.abs(d-(tall?3.17:2.85))*2.84+Math.abs(tall?u:v)*.44
   if(s<score){best={at,h};score=s}
  }
  if(a.bridge!=null){
   for(let i=0;i<=32;i++)tryAt(bridges[a.bridge](i/32),rise(a.bridge,i/32))
  }
  for(const p of [a,b]){
   if(p.bridge!=null)continue
   for(const len of [1,.8])for(let i=0;i<16;i++){
    const phi=i*PI/8
    const at=[x+(tall?3.48:2.85)*cos(phi)*len,y+(tall?2.51:2.85)*sin(phi)*len]
    if(!inside(at,p.region)||!clear(p.at,at))continue
    if(p.region===3&&hypot((at[0]-44.28)/3.82,(at[1]-37.63)/2.217)<1)continue
    if(p.region===4&&hypot((at[0]-20.47)/2.12,(at[1]-28.49)/1.77)<1)continue
    tryAt(at,level(at,p.region))
   }
   if(best)break
  }
  return best||b
 }
 function track(a,b,i){
  const n=near(a,i),end=near(b,i)
  const todo=new Set([end])
  for(const q of paths[i]){q.parent=null;q.cost=Infinity}
  end.cost=0
  while(todo.size){
   let u
   for(const q of todo)if(!u||q.cost<u.cost)u=q
   if(u===n)break
   todo.delete(u)
   for(const [q,d] of u.all)if(q.cost>u.cost+d){
    q.cost=u.cost+d;q.parent=u;todo.add(q)
   }
  }
  const line=[a]
  if(gap(a,b)>1.52||!clear(a,b))for(let q=n;q;q=q.parent)line.push(q.at)
  line.push(b)
  return line.map(a=>[...a,level(a,i)])
 }
 // Work on a private flow field. Hovering and cancelling must not replace
 // Town.aim's active path, a chamber marker or the player's letter hint.
 function plan(city,from,field=city.walk.field(true)){
  const origin=locate(from)
  function trip(goal){
   field.find(from.x,from.z)
   const target=field.landing(goal.to.x,goal.to.z)
   field.find(target.x,target.z)
   const path=field.path(from.x,from.z),length=field.length(from.x,from.z)
   const sequence=[]
   let last
   if(origin.bridge!=null){
    last={i:origin.bridge,start:origin.t,end:origin.t}
    sequence.push(last)
   }
   for(const p of path){
    const h=deck(p.x-100,p.z-90)
    if(!h||h.d>1.68)continue
    if(last?.i!==h.i){last={i:h.i,start:h.t};sequence.push(last)}
    last.end=h.t
   }
   const steps=[]
   let pos=origin.at,part=origin.region
   for(const {i,start,end} of sequence){
    const underway=origin.bridge===i&&!steps.length
    if(!underway&&(Math.abs(end-start)<.37||!bounds[i].includes(part)))continue
    const begin=underway?origin.t:+(part===bounds[i][1])
    const finish=underway?+(end>.5):1-begin
    if(!underway)steps.push(...track(pos,bridges[i](begin),part))
    for(let j=0;j<=36;j++){
     const t=begin+(finish-begin)*j/36
     steps.push([...bridges[i](t),rise(i,t)])
    }
    part=bounds[i][finish];pos=bridges[i](finish)
   }
   if(part!==goal.region)return {target,goal,length:-1,sequence,steps:[]}
   steps.push(...track(pos,goal.at,part))
   return {target,goal,length,sequence,steps}
  }
  return {origin,trip}
 }
 return {points,doors,plan,locate,inside,companions}
})()
