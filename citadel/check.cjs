'use strict'
// Geometry regression test for the same scripts used by the game and the field atlas.
const {readFileSync}=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const source=['atlas','islands','paths','world'].map(k=>readFileSync(path.join(__dirname,k+'.js'),'utf8')).join('\n')
const {Atlas,Islands,Footpaths,HillWorld}=new Function('module',source+'\nreturn {Atlas,Islands,Footpaths,HillWorld}')()
const hypot=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
function verify(ch){
 const s=Atlas.survey(ch),d=Islands.build(s),g=Footpaths.network(s,d),home=s.zones[0]
 const a=s.samples,{N,H,Q}=Atlas
 assert.equal(s.zones.length,13)
 assert.equal(s.routes.length,18)
 assert.equal(s.shrines.length,6)
 assert.deepEqual(s.zones.filter(v=>v.boss).map(v=>v.i),[4,8,12])
 const u=g.way
 u.find(home.x,home.z)
 for(const p of [...s.zones,...s.shrines])assert.ok(u.length(p.x,p.z)>=0,'Inaccessible '+(p.name||p.kind))
 let rise=0,road=0,grade=0,edge=99,spots=0,probes=0,peak=0,drop=0,open=Infinity
 for(let i=0;i<a.land.length;i++){
  const x=i%N,z=i/N|0
  assert(Number.isFinite(a.land[i]+a.floor[i]+a.ground[i]))
  if(x<1||z<1||x===N-1||z===H-1)edge=Math.min(edge,a.land[i])
  if(a.land[i]>-.35)continue
  spots++
  for(const j of [1,N])if(a.land[i+j]<-.35)rise=Math.max(rise,Q*Math.abs(a.floor[i]-a.floor[i+j]))
  if(a.deck[i]<-90)assert.ok(Math.abs(a.ground[i]-a.floor[i])<.301,'Missing ground')
 }
 const view=Object.assign(Object.create(HillWorld.prototype),{data:s,sn:Math.sin(38*Math.PI/180),cs:Math.cos(38*Math.PI/180)})
 for(const [i,path] of s.routes.entries()){
  const start=s.zones[path.from],goal=s.zones[path.to]
  u.find(goal.x,goal.z)
  const steps=u.path(start.x,start.z)
  assert.ok(steps.length>1)
  for(let j=1;j<steps.length;j++){
   const p=steps[j],q=steps[j-1],len=hypot(p,q)
   assert(g.canWalk(p.x,p.z,.4))
   assert(len>=.49&&len<=.708)
   grade=Math.max(grade,Math.abs(s.height(p.x,p.z)-s.height(q.x,q.z))/len)
   if(i<12)road+=len
  }
  for(let j=0;j<100;j++){
   const pt=path.at(j/100),target=path.at(Math.min(1,j/100+.082))
   assert(s.can(pt.x,pt.z,.4),'Unwalkable spline in '+i)
   drop=Math.max(drop,Math.abs(s.height(pt.x,pt.z)-pt.h))
   Object.assign(view,{x:pt.x,z:pt.z,y:s.height(pt.x,pt.z)+.82,units:1200/[19.8,26.4,29.7][j%3]})
   for(const h of [0,.81]){
    const pixel=view.project(target.x,target.z,h)
    const err=hypot(target,view.unproject(pixel.x,pixel.y,h))
    peak=Math.max(peak,err)
    probes++
   }
  }
 }
 for(const v of s.zones.slice(1)){
  let r=0
  while(r<v.r&&Array.from({length:36},(_,i)=>i*Math.PI/18).every(t=>g.canWalk(v.x+r*Math.cos(t),v.z+r*Math.sin(t),.43)))r+=.5
  open=Math.min(open,r)
 }
 assert.ok(peak<.008,'Lens drift '+peak)
 assert.ok(grade<.36&&rise<.61&&drop<.22&&edge>2)
 assert.equal(new Set(d.trinkets.map(p=>p.id)).size,d.trinkets.length)
 assert(d.trinkets.length<=256&&d.trinkets.length>0&&s.bridges.length>0)
 const fmt=n=>Number(n.toFixed(3))
 return {chapter:s.book.name,bridges:s.bridges.length,walkable_m2:Math.round(spots/Q**2),mainRoute_m:Math.round(road),minClearRadius_m:open,maxSlope:fmt(grade),edge_m:fmt(edge),heightError_m:fmt(drop),aimError_mm:fmt(peak*1000),probes}
}
if(require.main===module){
 console.table(Atlas.chapters.map((_,i)=>verify(i)))
 console.log('PASS  90 paths, 30 side stops. 9,000 terrain positions, 18,000 lens projections.')
}
module.exports={verify,Atlas,Islands,Footpaths,HillWorld}
