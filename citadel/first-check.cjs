'use strict'
const pw=require(process.env.PW||'playwright'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await (process.env.WEBKIT?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  const page=await browser.newPage({viewport:{width:1200,height:676}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,180))})
  await page.addInitScript(()=>{
   const raf=requestAnimationFrame
   window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn)
  })
  await page.goto(pathToFileURL(path.resolve(process.env.SRC||path.join(__dirname,'index.html'))).href)
  await page.waitForFunction('typeof initialized!=="undefined"&&initialized&&Town.map')
  page.setDefaultTimeout(4800)
  const s=q=>page.evaluate(q)
  const tick=frames=>page.evaluate(n=>{
   frameStep=1/60
   for(let i=0;i<n;i++){
    update(1/60)
    if(i+16>=n)paintField()
   }
  },frames)
  const press=x=>page.keyboard.press(x)
  await s('prefs.audio=false;prefs.motion=true')
  await tick(10)
  assert(await s('prefs.minimal&&$("lesson").hidden&&Waywind.visible'))
  await s("prefs.motion=false")
  await tick(142)
  const depart='!$("lesson").hidden&&$("lesson").dataset.cue==="discover"&&$("lesson").textContent.includes("Enter")&&$("lesson").textContent.includes(terrain.book.name)'
  assert(await s(depart),'reduced motion must lead to chapter one before menus')
  await s("prefs.motion=true")
  await tick(143)
  assert(await s(depart),'first cue must still lead to the destination')
  await s("prefs.motion=false")
  await page.keyboard.down('s')
  await tick(8)
  await page.keyboard.up('s')
  assert(await s('$("lesson").hidden'),'hide as soon as the player moves')
  await s('prefs.motion=true')
  assert(await s('capacity()===12&&Voyage.growth().max===3&&FirstSteps.enabled()'))
  await press('h')
  assert(await s('modal==="guide"&&$("lesson").hidden'))
  await press('Escape')
  await press('Enter')
  await tick(240)
  await tick(480)
  assert(await s('phase==="fight"&&!leg.active&&stageStats.damage===0&&stageStats.taken===0&&hero.hp===hero.max'))
  assert(await s('mobs.length===1&&mobs[0].greeter&&dist(mobs[0],hero)<=86'))
  assert.equal(await s('$("lesson").dataset.cue'),'attack')
  assert.equal(await s('!!(profile.lessonBits&4)'),false)
  await press('j')
  await tick(59)
  assert(await s('stageStats.damage>0&&(profile.lessonBits&4)'))
  if(await s('mobs.some(m=>m.hp>0)')){
   await press('j')
   await tick(58)
  }
  await tick(305)
  await tick(50)
  const road=await s('({active:leg.active,kills:stageStats.kills,danger:leg.danger,star:Waywind.visible,cue:$("lesson").dataset.cue,enemies:mobs.map(m=>m.hp)})')
  assert(!road.active&&road.kills===1&&!road.danger&&road.star,JSON.stringify(road))
  await page.waitForFunction('$("lesson").hidden')
  assert(await s('Waywind.visible'))
  await page.keyboard.down('d');await page.keyboard.down('Space')
  assert(await s('anim.id==="C08"&&hero.dash>0&&hero.inv>0'))
  await tick(36)
  assert(await s('Stride.effort===1&&(profile.lessonBits&16)&&(profile.lessonBits&2)'))
  await page.keyboard.up('d');await page.keyboard.up('Space')
  await tick(25)
  await s('prefs.tips=false;FirstSteps.sync()')
  await tick(60)
  assert(await s('$("lesson").hidden&&!Waywind.visible'))
  assert.deepEqual(errors,[])
  // A right angle becomes two smoothed segments meeting at (3,1).
  // Independent phases may put a later light on the earlier segment.
  const drift=await page.evaluate(()=>{
   prefs.motion=true;modal=''
   const q={mode:'road',origin:{x:0,z:0},route:()=>[{x:0,z:0},{x:4,z:0},{x:4,z:4}]}
   const w={scene:new THREE.Scene(),data:{height:()=>0},gl:world3D.gl,units:32,project:(x,z)=>({x,y:z})}
   let worst=0,seen=0
   for(let frame=0;frame<240;frame++){
    Waywind.paint(w,q,1/60)
    const g=w.scene.getObjectByName('waylights').geometry
    for(let k=0;k<g.drawRange.count;k++){
     const x=g.attributes.position.getX(k),z=g.attributes.position.getZ(k)
     const a=bound((3*x+z)/10,0,1),b=bound((x-3+3*(z-1))/10,0,1)
     worst=Math.max(worst,Math.min(Math.hypot(x-3*a,z-a),Math.hypot(x-3-b,z-1-3*b)))
     seen++
    }
   }
   return {worst,seen}
  })
  assert(drift.seen>100&&drift.worst<.421,JSON.stringify(drift))
  // P2 starts to the right of P1. If the first practice enemy stops by P2
  // instead, a new player following the J prompt can miss every single shot.
  await s('prefs.tips=true;home=true;reset(false);Duet.start("couch","ranger")')
  const checkScout=await page.evaluate(()=>{
   const tick=n=>{for(let j=0;j<n;j++){frameStep=1/60;update(frameStep);if(j%10===0)FirstSteps.frame(world3D)}}
   const result=[]
   for(const name of Object.keys(guild))for(let i=0;i<guild[name].kit.length;i++){
    home=true;reset(false);moveToRole(name,i);profile.lessonBits=0;start();tick(500)
    const target=mobs[0],kit=discipline().id
    const waiting=!!Duet.actor()&&target?.greeter&&dist(hero,target)<=86&&Duet.aim(target)===hero
    const cue=$('lesson').textContent
    keys.KeyJ=keys.KeyA=true
    const left=manualAim(true).x<-.9
    keys.KeyA=false
    action('KeyJ');tick(59);keys.KeyJ=false
    result.push({kit,waiting,left,cue,hit:stageStats.damage>0})
   }
   return result
  })
  assert.equal(checkScout.length,15)
  for(const item of checkScout)assert(item.waiting&&item.left&&item.cue==='J按住連擊'&&item.hit,JSON.stringify(item))
  console.log('15/15 stationary first attacks connected with a second player present. Manual facing preserved.')
  console.log('New game, menu, idle scout, manual hits, route, roll, run and disabling tips OK')
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(String(e.stack||e).slice(0,620));process.exitCode=1})

