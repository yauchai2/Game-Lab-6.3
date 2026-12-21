'use strict'
// Isolated localhost fixtures only. /farbound/beta/ retains its original base URL.
const pw=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await(process.env.WK?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  const p=await b.newPage({viewport:{width:1280,height:720}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{
   const raf=requestAnimationFrame
   window.requestAnimationFrame=f=>f.name==='loop'?0:raf(f)
  })
  const open=async(next,slot='')=>{
   await p.goto('http://127.0.0.1:18964/'+(next?'next/':'farbound/beta/')+slot)
   await p.click('#venture')
   await p.waitForFunction(()=>!document.querySelector('#arrival')&&initialized&&hero)
  }
  const state=()=>p.evaluate('[profile.wallet,prefs.music,wave,phase,offers,bought,inventory.map(i=>i.uid)]')
  await open(false)
  await p.evaluate(()=>{
   window.localStorage.setItem('FARBOUND.play.StarKnight.Voyage.v11','protected')
   prefs.music=.31;saveSettings();profile.wallet=455;start();finishWave();saveGame()
  })
  const before=await state()
  assert.equal(before[2],2)
  await open(true)
  assert.deepEqual(await state(),before)
  await p.evaluate(()=>{profile.wallet+=9;saveGame()})
  const after=await state()
  assert.equal(after[0],before[0]+9)
  await open(true,'?slot=rookie')
  assert.ok(await p.evaluate('!profile.wallet&&wave===1&&rookieSlot'))
  await open(false)
  assert.deepEqual(await state(),after)
  await open(true)
  assert.deepEqual(await state(),after)
  assert.equal(await p.evaluate("window.localStorage.getItem('FARBOUND.play.StarKnight.Voyage.v11')"),'protected')
  assert.deepEqual(errors,[])
  console.log('PASS old Beta → candidate → rookie → old Beta → candidate. Camp, options, wallet and production sentinel preserved.')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
