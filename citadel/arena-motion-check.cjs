// Isolate movement at each arena centre. Cross-zone navigation is tested in traversal-check.
const pw=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await(process.env.WK?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  const p=await browser.newPage()
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{const raf=requestAnimationFrame;window.requestAnimationFrame=f=>f.name==='loop'?0:raf(f)})
  await p.goto(require('node:url').pathToFileURL(__dirname+'/index.html').href)
  await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero')
  const result=await p.evaluate(()=>{
   prefs.audio=false
   renderUI=saveGame=saveSettings=()=>{}
   world3D.load=function(s,d){this.data=s;this.islands=d}
   profile=blankSky();profile.completed=31;profile.clears=30
   start()
   const failures=[]
   let zones=0
   for(const mode of [0,2])for(let chapter=0;chapter<5;chapter++){
    const route=Dungeons.restore(chapter,{mode,variant:0})
    const [x,z]=Atlas.chapters[chapter].zones[0]
    journeyRestore({...classicPosition(1),chapter,route,at:{x,z},rest:{x,z}})
    for(wave=1;wave<=route.size;wave++){
     zones++
     const center=toGame(destination())
     Object.assign(hero,center)
     beginLeg();enterClearing()
     const measure=kind=>{
      clearActions();playMove('A01','E')
      Object.assign(hero,center,{dash:0,trace:null})
      keys.KeyD=true
      if(kind==='run')keys.ShiftLeft=true
      if(kind==='roll')Stride.begin('keyboard')
      const frames=new Set()
      for(let i=0;i<18;i++){
       advance(1/60);moveHero(1/60)
       if(anim.id===({walk:'C01',run:'C02',roll:'C08'})[kind])frames.add(anim.index)
      }
      if(kind==='roll')Stride.end('keyboard')
      return {distance:dist(hero,center),frames:frames.size}
     }
     const walk=measure('walk'),run=measure('run'),roll=measure('roll')
     if(!(walk.distance>10&&run.distance>walk.distance*1.2&&roll.distance>walk.distance&&
      [walk,run,roll].every(m=>m.frames>=3)))failures.push({mode,chapter,wave,walk,run,roll})
    }
   }
   return {zones,failures}
  })
  console.log(result.zones,'arenas',result.failures.length,'failures',result.failures.slice(0,2))
  assert.equal(result.zones,96)
  assert.equal(result.failures.length,0)
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
