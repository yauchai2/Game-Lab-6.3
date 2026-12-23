'use strict'
// Click-through and fixed-step checks of the independent city. All targets
// are reached via Town.tap + simulation. Never move the character in a fixture.
const path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url')
const pw=require(process.env.PW||'playwright')
async function main(){
 const browser=await (process.env.WEBKIT?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 const url=pathToFileURL(path.resolve(process.env.SRC||path.join(__dirname,'index.html'))).href
 try{
  const p=await browser.newPage({viewport:{width:1200,height:676}}),errors=[]
  p.on('pageerror',e=>errors.push(e.stack?.slice(0,340)))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,280))})
  await p.addInitScript(()=>{
    const raf=requestAnimationFrame
    window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn)
  })
  const ready=async()=>{await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&Town.map')}
  await p.goto(url)
  await ready()
  const s=src=>p.evaluate(src),key=k=>p.keyboard.press(k),click=id=>p.locator(id).first().click({timeout:3600})
  assert.equal(await s('!!world3D.data.city&&atHome()&&job==="knight"'),true)
  await s('prefs.motion=false;frameStep=1/60;prefs.minimal=false;profile.clears=18;profile.completed=7;renderUI();paintField()')
  await key('f')
  await p.waitForFunction(()=>mixer&&mixer.active==='town',{},{timeout:5000})
  await click('#town-guild')
  await click('button[data-role="ranger"]')
  await key('3');await key('Enter')
  assert.equal(await s('job+"/"+discipline().id'),'ranger/crossbow')
  await click('#town-shop')
  assert(await s('modal==="outfit"&&atHome()&&inventory.every(o=>canWear(o.id))'))
  await key('b');await click('#town-stars')
  assert.equal(await s('modal'),'stars')
  const checkpoint=await s('JSON.stringify(snapshot())')
  await click('#tryTrail')
  assert(await s('!!trial&&world3D.data===terrain&&phase==="fight"'))
  await key('Escape')
  await click('#moreOptions');await click('#journeyOptions')
  await click('#restart')
  assert.equal(await s('modal'), 'stars')
  assert(await s('!trial&&world3D.data.city&&atHome()'))
  assert.equal(await s('JSON.stringify(snapshot())'),checkpoint)
  await key('Escape')
  const campaign=await s('JSON.stringify(snapshot())')
  const visit=async id=>p.evaluate(id=>{
   const gem=CityMap.gems[id],start=Town.where
   const w=Town.map.walk
   w.way.find(gem.x,gem.z)
   if(w.way.length(start.x,start.z)<0)throw Error('Unreachable '+gem.name)
   Town.tap({...toGame(gem),screen:world3D.project(gem.x,gem.z,1.119)})
   const steps=[]
   let i=0
   for(;i<60*19;i++){
    const prev=Town.where
    update(1/60)
    const a=Town.where
    if(i%60===0)steps.push([+(a.x-100).toFixed(3),+(a.z-90).toFixed(3)])
    if(!w.canWalk(a.x,a.z,.374)||Math.hypot(a.x-prev.x,a.z-prev.z)>.115)throw Error('Invalid walking step '+JSON.stringify({prev,a}))
    if(profile.shards&(1<<id))break
   }
   if(!(profile.shards&(1<<id)))throw Error('Missed '+gem.name+' '+JSON.stringify(steps))
   for(let j=0;j<12;j++)update(1/60)
   world3D.snap=true;paintField()
   return [gem.name,Math.round(i/6)/10,profile.shards]
  },id)
  for(let n of [0,1,2,3,4]){
   console.log(await visit(n))
   if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'-star'+n+'.jpg',quality:90})
  }
  assert.equal(await s('JSON.stringify(snapshot())'),campaign)
  assert.equal(await s('profile.keys'),1)
  await p.reload();await ready()
  assert(await s('profile.keys===1&&profile.shards===31&&Town.map.d.stars.every(p=>p.hidden)&&job==="ranger"'))
  await key('n')
  await s('light("west")')
  await key('Escape')
  assert(await s('capacity()===41&&profile.keys===0'))
  await key('l')
  assert(await s('!!lab&&!world3D.data.city'))
  await key('Escape')
  assert(await s('!lab&&world3D.data.city&&atHome()'))
  await key('m');await key('c')
  await click('.turnRealm')
  await click('[data-realm="2"]')
  await click('.destinations button.green')
  assert(await s('journey.chapter===2&&!atHome()&&phase==="fight"&&world3D.data===terrain'))
  await key('p');await click('#confirmReturn')
  assert(await s('atHome()&&world3D.data.city&&job==="ranger"'))
  assert(await s('pausedJourney.journey.chapter===2'))
  await key('y');await click('button[data-role="knight"]');await key('Enter')
  assert(await s('job==="knight"&&journey.chapter===0&&capacity()===41&&profile.shards===31'))
  assert(await s('inspectArchive(makeArchive())?.realms.length===0&&profile.stances.ranger===2&&guildMap().ranger===2'))
  await key('Enter')
  assert(await s('phase==="fight"&&!home&&world3D.data===terrain&&modal==="recover"&&job==="ranger"'))
  await click('#recoverGo')
  await s('for(let i=0;i<45;i++)update(1/60);paintField()')
  assert.deepEqual(await s('mixer.loadErrors'),[])
  assert.deepEqual(errors,[])
  console.log('OK town walk, shards, key, role+stance+chapter, archive, city score, workshop and departure')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e.stack?.slice(0,1350));process.exitCode=1})
