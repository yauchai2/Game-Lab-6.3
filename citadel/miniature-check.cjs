'use strict'
// Check what the map actually plots, including paths from off-road starts.
// No browser, save, terrain replacement or test-only routing is involved.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const assert=require('node:assert/strict')
for(const id of ['atlas','paths','town-survey','city-map','town-projection','town-course']){
 const file=path.join(__dirname,id+'.js')
 vm.runInThisContext(fs.readFileSync(file,'utf8'),{filename:file})
}
const city=CityMap.create(),field=city.walk.field(true),area=city.walk.field(true)
const districts=TownCourse.points,goals=[...districts,...TownCourse.doors]
const decks=TownProjection.bridges.map(arch=>Array.from({length:90},(_,j)=>arch(j/89))).flat()
const sample=process.argv.includes('--full')?1:27
const spans=new Set(),crossings=new Set()
const near=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<.002
const onLand=point=>districts.some(o=>TownCourse.inside(point,o.region))
function grounded(x,z){
 if(((x-44.28)/3.72)**2+((z-37.62)/2.24)**2<1&&Math.abs(z-36.16)>1.13)return false
 return onLand([x,z])||decks.some(([a,b])=>(a-x)**2+(b-z)**2<1.65)
}
function span(a,b){
 const d=Math.hypot(a[0]-b[0],a[1]-b[1])
 if(d<.0001)return
 if(!(d<7))throw Error('Broken trail '+[a,b])
 const k=a[0]+','+a[1]+'>'+b[0]+','+b[1]
 if(spans.has(k))return
 spans.add(k)
 if(!TownProjection.clear(a,b))throw Error('Dotted trail crossed a foundation '+k)
 for(let i=0;i<d;i+=.19){
  const x=a[0]+(b[0]-a[0])*i/d,z=a[1]+(b[1]-a[1])*i/d
  if(!grounded(x,z))throw Error('Dotted trail over water '+[x,z]+' on '+k)
 }
}
let routes=0,checked=0,cells=0
function check(p){
 const {origin,trip}=TownCourse.plan(city,p,field)
 if(!grounded(...origin.at)||!TownProjection.clear(origin.at))throw Error('Unsafe origin '+JSON.stringify({p,origin}))
 for(const goal of goals){
  const {length,target,steps,sequence}=trip(goal)
  if(!(length>=0)||!steps.length||!near(steps[0],origin.at)||!near(steps.at(-1),goal.at))
   throw Error('Unreachable '+JSON.stringify({p,origin,goal,sequence}))
  assert.ok(city.walk.canWalk(target.x,target.z,.41))
  for(let i=1;i<steps.length;i++)span(steps[i-1],steps[i])
  // The two short decks meet broad grass ramps. A route may leave the
  // centreline well before its final sample. Count a crossing only when
  // the golden points follow the full arch in the corresponding direction.
  for(const {i,start,end} of sequence){
   const side=+(start>end),arch=TownProjection.bridges[i]
   if(steps.some((v,j)=>near(v,arch(side))&&steps[j+36]&&near(steps[j+36],arch(1-side))))
    crossings.add(i+':'+side)
  }
  routes++
 }
 checked++
}
area.find(CityMap.spawn.x,CityMap.spawn.z)
for(let i=0;i<city.walk.packed.length;i++){
 if(!city.walk.packed[i])continue
 const p=Footpaths.node(i)
 if(area.length(p.x,p.z)<0)continue
 const pos=TownCourse.locate(p)
 if(pos.bridge==null)assert.ok(TownCourse.inside(pos.at,pos.region))
 assert.ok(TownProjection.clear(pos.at))
 for(const tall of [true,false]){
  const b=TownCourse.companions(pos,pos,tall)
  assert.ok(grounded(...b.at)&&TownProjection.clear(b.at),'A companion left the island at '+pos.at)
  assert.ok(Math.hypot(pos.at[0]-b.at[0],pos.at[1]-b.at[1])>1.65,'Characters obscured at '+pos.at)
 }
 if(cells++%sample===0)check(p)
}
const gridRoutes=routes
check(CityMap.spawn)
check({x:111.759,z:114.194})
for(const point of goals){
 const pos=TownCourse.locate(point.to)
 assert.ok(near(pos.at,point.at),point.name+' anchor shifted')
 check(point.to)
}
assert.equal(goals.length,12)
assert.equal(crossings.size,TownSurvey.links.length*2)
assert.ok(cells>4800)
console.log('Windcross',JSON.stringify({cells,sample,checked,gridRoutes,routes,crossings:crossings.size,spans:spans.size}))
