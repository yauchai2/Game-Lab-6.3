'use strict'
// Modern campaign contract. The archived relic test assumes ground equipment.
const pw=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await pw.chromium.launch({channel:'chrome'})
 try{
  const p=await browser.newPage()
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{const raf=requestAnimationFrame;window.requestAnimationFrame=f=>f.name==='loop'?0:raf(f)})
  await p.goto(require('node:url').pathToFileURL(__dirname+'/index.html').href)
  const ready=()=>p.waitForFunction(()=>typeof initialized!=='undefined'&&initialized&&hero)
  await ready()
  const result=await p.evaluate(()=>{
   prefs.audio=false;start()
   const gear=()=>JSON.stringify([inventory,stash,profile.vault])
   const before=gear()
   for(let i=0;i<15;i++){
    const m=mob(1,hero.x+90,hero.y)
    hit(m,m.hp+1000)
   }
   const kills=stageStats.kills,drops=coins.length
   const startGold=gold
   collectAll()
   const collected=gold-startGold
   const noGear=!Relics.ground.length&&!Relics.secured.length&&gear()===before
   finishWave()
   return {kills,drops,collected,noGear,choices:[...offers],wallet:profile.wallet,noPick:!bought&&!run.haul.length&&!report.prize,saveOK}
  })
  assert.ok(result.noGear&&result.noPick&&result.saveOK)
  assert.equal(result.kills,15)
  assert.ok(result.drops>0)
  assert.equal(result.collected,result.drops)
  assert.equal(new Set(result.choices).size,4)
  await p.reload();await ready()
  assert.deepEqual(await p.evaluate('[wave,offers,profile.wallet,!!bought]'),[2,result.choices,result.wallet,false])
  assert.deepEqual(errors,[])
  console.log('PASS coin collection, no early permanent rewards, four offers persist across reload')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
