'use strict'
// Test position continuity and tolerance of geometry changes without
// accessing a real player's profile. Only the walk clock is stepped.
const {strict:assert}=require('node:assert'),pw=require('playwright')
const url=process.env.URL||require('node:url').pathToFileURL(__dirname+'/index.html').href
;(async()=>{
 const browser=await(process.env.WK?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  const p=await browser.newPage({viewport:{width:1366,height:768}})
  const errors=[],run=s=>p.evaluate(s)
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{
   const old=requestAnimationFrame
   window.requestAnimationFrame=f=>f.name==='loop'?0:old(f)
  })
  async function open(){
   await p.goto(url)
   if(await p.locator('#venture').count())await p.click('#venture')
   await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&Town.map&&!document.getElementById("arrival")')
  }
  await open()
  const grid=await run(`(()=>{
   const {walk}=Town.map,{way}=walk
   const {arrival,spawn}=CityMap
   way.find(spawn.x,spawn.z)
   let preserved=0,corrected=0,back=0
   for(let i=0;i<walk.packed.length;i++){
    if(!walk.packed[i])continue
    const point=Footpaths.node(i),{x,z}=arrival(walk,point)
    if(way.length(x,z)<0||!walk.canWalk(x,z,.41))throw Error('Unsafe arrival '+[point.x,point.z,x,z])
    if(way.length(point.x,point.z)>=0){
     if(x!==point.x||z!==point.z)throw Error('Changed position '+[x,z])
     preserved++
    }else{
     corrected++
     if(x===spawn.x&&z===spawn.z)back++
    }
   }
   for(const q of [{x:'65',z:88},{x:Infinity,z:-1},null,[],{x:0,z:0},{x:1e30,z:1e300}]){
    const {x,z}=arrival(walk,q)
    if(x!==spawn.x||z!==spawn.z)throw Error('Invalid arrival')
   }
   return {preserved,corrected,back}
  })()`)
  assert(grid.preserved>4800&&grid.corrected>=1)
  for(const i of [0,1,2,3]){
   const before=await run(`(()=>{
    const [x,z]=TownSurvey.districts[`+i+`].spot
    Town.aim({x:x+100,z:z+90})
    for(let n=0;n<1350;n++)update(1/60)
    if(Math.hypot(Town.where.x-100-x,Town.where.z-90-z)>.2)throw Error('Walk stalled')
    FieldTools.save()
    return {...Town.where}
   })()`)
   await open()
   assert.deepEqual(await run('Town.where'),before,'reload district '+i)
   await p.keyboard.press('p')
  }
  const archive=await run(`(()=>{
   Town.aim({x:104.5,z:114.5})
   for(let j=0;j<650;j++)update(1/60)
   const copy=inspectArchive(makeArchive()),old={...Town.where}
   if(!copy||old.z<113)throw Error('Missing archive')
   Town.back()
   openModal('guide');Settings.go('files');pendingArchive=copy;acceptArchive()
   const restored={...Town.where}
   return {old,restored,saveOK}
  })()`)
  assert(archive.saveOK)
  assert.deepEqual(archive.restored,archive.old)
  await run(`openModal('');profile.wallet=35;Town.halt()
   Object.assign(Town.where,{x:89,z:89})
   saveGame();FieldTools.save()`)
  await open()
  assert(await run(`(()=>{
   const p=Town.where,a=Town.map.walk.way
   a.find(100,92.57)
   return saveOK&&profile.wallet===35&&a.length(p.x,p.z)>=0&&Math.hypot(p.x-89,p.z-89)<4.9
  })()`),'safely relocate an old courtyard save')
  await run('Town.aim(CityMap.spawn);for(let j=0;j<600;j++)update(1/60)')
  assert(await run('Math.hypot(Town.where.x-100,Town.where.z-92.57)<.31'))
  assert.deepEqual(errors,[])
  console.log('PASS arrival from four walks, archive, old courtyard and invalid coordinates',grid)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
