'use strict'
// Exercise the on-field four-choice system with all five jobs and three kits.
// The archived tutorial used a shop and a haul button that no longer exist.
const pw=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await pw.chromium.launch({channel:'chrome'})
 try{
  const p=await b.newPage({viewport:{width:1360,height:800}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{const raf=requestAnimationFrame;window.requestAnimationFrame=f=>f.name==='loop'?0:raf(f)})
  await p.goto(require('node:url').pathToFileURL(__dirname+'/index.html').href)
  await p.waitForFunction(()=>typeof initialized!=='undefined'&&initialized&&hero)
  const jobs=await p.evaluate('Object.keys(guild)')
  assert.equal(jobs.length,5)
  for(const role of jobs)for(let stance=0;stance<3;stance++){
   const before=await p.evaluate(([role,n])=>{
    prefs.audio=false;prefs.motion=false;prefs.selectedChapter=0
    profile=blankSky();modal='';home=true;job=role;pausedJourney=null
    Voyage.set(role,n);reset(false);start();finishWave();renderUI();paintField()
    return [run.stance,new Set(offers).size,offers.findIndex((id,i)=>TrailUI.plan(i).link),profile.wallet,offers[2],JSON.stringify(inventory)]
   },[role,stance])
   assert.deepEqual(before.slice(0,3),[stance,4,2])
   await p.keyboard.press('3')
   assert.equal(await p.evaluate('JSON.stringify(inventory)'),before[5])
   await p.click('.takeDrop')
   assert.deepEqual(await p.evaluate('[profile.wallet,bought,saveOK]'),[before[3],before[4],true])
   await p.click('.unpick')
   assert.equal(await p.evaluate('JSON.stringify(inventory)'),before[5])
   await p.click('[data-loot="2"]');await p.click('.takeDrop')
   assert.ok(await p.evaluate(`(()=>{
    const saved=JSON.parse(localStorage.getItem(storageKey))
    if(!validate(saved)||!saved.bought||saved.bought!==offers[2])return false
    start()
    return phase==='fight'&&wave===2&&skills.some(s=>s.links.length>0)
   })()`),role+' '+stance)
  }
  assert.deepEqual(errors,[])
  console.log('PASS 15 opening kits, preview, undo, wallet, durable single pick and active linked skill')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
