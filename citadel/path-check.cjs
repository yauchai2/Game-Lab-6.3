'use strict'
// Sample the guidance field and apply the same walking capsule and sliding
// constraints used in play. Navigation must never depend on dodge or dash.
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path')
const {Atlas,Islands,Footpaths}=new Function('module',['atlas','islands','paths'].map(f=>fs.readFileSync(path.join(__dirname,f+'.js'),'utf8')).join('\n')+'; return {Atlas,Islands,Footpaths}')()
const trouble=[
 [1,151.10925016779595,115.94301928157364,5],
 [4,38.85938623489,23.35413527858,10],
 [4,125.74003948624939,35.54079482705604,12],
 [3,157,60.82575,9]
]
let cases=0,steps=0
const gap=(p,q)=>Math.hypot(q.x-p.x,q.z-p.z)
for(let ch=0;ch<5;ch++){
 const s=Atlas.survey(ch),m=Footpaths.network(s,Islands.build(s))
 const track=(start,to,tag)=>{
  const {way}=m
  way.find(to.x,to.z)
  assert(way.length(start.x,start.z)>0,s.book.name+' disconnected '+tag)
  // Include normal pace at 60 Hz, sprint and a slower frame rate.
  for(const step of [.092,.135,.224]){
   const label=s.book.name+' '+tag+' step '+step
   let p={x:start.x,z:start.z},slow=0
   const count=Math.ceil((way.length(p.x,p.z)+12)*2/step)
   for(let i=0;i<count&&gap(p,to)>1.25;i++){
    const next=way.steer(p.x,p.z,5)
    const t=Math.min(1,step/Math.max(.00001,gap(next,p)))
    const q=m.slide(p.x,p.z,(next.x-p.x)*t,(next.z-p.z)*t)
    const delta=gap(p,q)
    slow=delta<.0001?slow+1:0
    if(slow>12||delta>step+.041||!m.canWalk(q.x,q.z,.395))throw Error(label+' blocked '+JSON.stringify({p,q,delta,slow,next}))
    p=q;steps++
   }
   assert(gap(to,p)<=1.25,label+' stalled '+JSON.stringify(p))
   cases++
  }
 }
 for(let i=1;i<s.zones.length;i++)track(s.zones[i-1],s.zones[i],'main '+i)
 for(const side of s.shrines){
  track(s.zones[side.from],side,'detour '+side.i)
  track(side,s.zones[side.from+1]||s.zones[side.from],'rejoin '+side.i)
 }
 for(const [k,x,z,end] of trouble)if(ch===k)track({x,z},s.zones[end],'bank '+end)
 console.log(s.book.name,cases,steps)
}
console.log('PASS',cases,'routes,',steps,'steps')

