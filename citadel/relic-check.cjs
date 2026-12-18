'use strict'
// Verify permanence at the transition where the first boss reward is awarded.
const pw=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await pw.chromium.launch({channel:'chrome'})
 try{
  const p=await b.newPage()
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{const raf=requestAnimationFrame;window.requestAnimationFrame=f=>f.name==='loop'?0:raf(f)})
  await p.goto(require('node:url').pathToFileURL(__dirname+'/index.html').href)
  const ready=()=>p.waitForFunction(()=>typeof initialized!=='undefined'&&initialized&&hero)
  await ready()
  const prize=await p.evaluate(()=>{
   prefs.audio=false;prefs.motion=false
   for(let zone=1;zone<=4;zone++){
    start()
    if(wave!==zone||phase!=='fight'||profile.vault?.length)throw Error('premature permanent gear')
    finishWave();renderUI();paintField()
    if(zone<4){
     if(profile.vault?.length||report.prize||phase!=='shop')throw Error('early prize')
     document.querySelector('[data-loot="2"]').click()
     document.querySelector('.takeDrop').click()
     if(!bought)throw Error('missing field choice')
    }
   }
   if(phase!=='victory'||profile.vault?.length!==1||!saveOK)throw Error('missing boss reward')
   return profile.vault
  })
  await p.reload();await ready()
  assert.deepEqual(await p.evaluate('profile.vault'),prize)
  await p.evaluate(()=>{$('finish').querySelector('button.green').click();if(!atHome())throw Error('return failed');start()})
  assert.deepEqual(await p.evaluate('[wave,phase,profile.vault]'),[1,'fight',prize])
  assert.deepEqual(errors,[])
  console.log('PASS first boss awards one permanent item, reload and new expedition retain it once')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
