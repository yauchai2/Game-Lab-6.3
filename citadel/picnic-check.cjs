'use strict'
// Walk the actual routes from the invitation. Do not relocate the hero to a
// pickup or assume that a decorative object's centre has a walkable floor.
const scene=require('./scene-fixture.cjs'),assert=require('node:assert/strict')

function setup(){
 prefs.motion=true;prefs.audio=false
 window.fr=n=>{
  for(let i=0;i<n;i++)update(1/60)
  frameStep=.091;paintField()
 }
 window.bagBefore=()=>JSON.stringify([profile.vault,profile.serial,profile.amber,profile.wallet,profile.keys,profile.stars,inventory,run.kills,profile.post18])
 window.assertPicnicModels=()=>{
  const seen=new Set()
  const inspect=(id,make,x,z,y,s=1,yaw=0,roll=0,stretch=1)=>{
   if(![x,z,y,s,yaw,roll,stretch].every(Number.isFinite))throw Error('bad pose for '+id)
   if(seen.has(id))return
   seen.add(id)
   const model=new Sculpt.Form(371)
   make(model)
   for(const data of [model.pos,model.nor,model.ink]){
    if(!data.length||!data.every(n=>Number.isFinite(n)&&Math.abs(n)<8))throw Error('invalid vertex '+id)
   }
  }
  Picnic.place(inspect,0,true)
  for(let i=0;i<107;i++)Picnic.serve(inspect,i/10)
  return [...seen].length
 }
 window.slotStatus=()=>[profile.picnic18||0,saveOK,!!inspectArchive(makeArchive())]
 profile=blankSky();home=true;reset(false);renderUI();fr(4)
}

scene(async(p,capture)=>{
 const ev=s=>p.evaluate(s),key=k=>p.keyboard.press(k),errors=[]
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,110))})
 await ev(setup)
 assert.equal(await ev('Picnic.next()'),undefined)
 await ev('prefs.crowns=31;profile.completed=31;profile.post18=[...Postroad.masks];profile.clears=36;reset(false);renderUI();fr(10)')
 const meshes=await ev('assertPicnicModels()')
 assert(meshes>=12)
 const names=await ev('Picnic.invites.map(o=>o.title)')
 const bag=await ev('bagBefore()')
 for(const i of [0,1,2,3]){
  const width=[1280,390,320,1366][i]
  await p.setViewportSize({width,height:[720,844,568,768][i]})
  await ev('Town.arrive(CityMap.spawn);fr(12);Homecoming.visit()')
  await p.click('.lunchNote18 summary')
  assert((await p.locator('.lunchNote18').textContent()).includes(names[i]))
  await p.click('.lunchGo18')
  await p.waitForSelector('#townPlan')
  assert.equal(await p.locator('#atlas .spot18').getAttribute('data-target'),['mill','orchard','harbor','pond'][i])
  await key('Enter')
  await ev('fr(985)')
  const gap=await ev(`Math.hypot(Town.where.x-TownCourse.points[${i}].to.x,Town.where.z-TownCourse.points[${i}].to.z)`)
  assert(gap<.25,'wrong walk '+i+' '+gap)
  await capture('outing'+i)
  if(i===1||i===2){
   const [x,y]=await ev(`(()=>{
    const o=Picnic.invites[${i}],a=world3D.project(o.x,o.z,o.h),r=field.getBoundingClientRect()
    return [r.x+a.x*r.width/1200,r.y+a.y*r.height/676]
   })()`)
   await p.mouse.move(x,y)
   await p.mouse.click(x,y)
  }else{
   await ev('Town.aim(Picnic.invites['+i+']);fr(180)')
   assert.equal(await ev('TownLife.action()?.title'),names[i])
   await key('f')
  }
  await ev('fr(47)')
  assert.deepEqual(await ev('slotStatus()'),[(1<<(i+1))-1,true,true],'pickup '+i)
  assert.equal(await ev('bagBefore()'),bag,'cosmetic only')
  await ev('Picnic.take(Picnic.invites['+i+'])')
  assert.deepEqual(await ev('slotStatus()'),[(1<<(i+1))-1,true,true])
 }
 assert.equal(await ev('Picnic.ready()'),true)
 assert.equal(await ev('[-1,16,31,1.5,"1",{},null].some(picnic18=>Longway.inspect({...profile,picnic18}))'),false)
 assert.equal(await ev('Longway.inspect({...profile,completed:1,picnic18:2})'),false)
 assert.equal(await ev('const earlier={...profile,picnic18:5};mergeMilestones(earlier,{...profile,picnic18:10});earlier.picnic18'),15)
 await p.reload()
 if(await p.locator('#venture').count())await p.click('#venture')
 await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero&&!document.querySelector("#arrival")')
 await ev('prefs.audio=false')
 assert.deepEqual(await ev('[Picnic.ready(),profile.picnic18,saveOK]'),[true,15,true])
 for(const [j,k] of (await ev('jobs')).entries()){
  await p.setViewportSize(j%2?{width:390,height:844}:{width:1440,height:810})
  await ev(`prefs.motion=${j!==3};job='${k}';reset(false);Town.ensure();renderUI();Homecoming.visit()`)
  const state=await ev('makeArchive()')
  await p.click('.lunchNote18 summary');await p.click('#picnic18')
  await ev('Homecoming.tick(2.15);Homecoming.tick(2.9);Homecoming.tick(2.85)')
  assert.equal(await ev('Homecoming.active&&Homecoming.picnicTime>0'),true)
  await capture('picnic-'+k)
  if(j%2)await key('Escape')
  else await ev('Homecoming.tick(3)')
  assert.deepEqual(await ev('[Homecoming.active,Homecoming.picnicTime,modal,home]'),[false,-1,'',true])
  assert.equal(await ev('makeArchive()'),state,'film changed adventure')
 }
 assert.deepEqual(errors,[])
 console.log('Windcross picnic · four playable island routes, '+meshes+' finite models, five casts, reload, import, skip, reduced motion')
}).catch(e=>{console.error(e);process.exitCode=1})
