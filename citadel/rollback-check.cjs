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
   const root=process.env.URL||'http://127.0.0.1:18964/'
   assert.equal(new URL(root).hostname,'127.0.0.1','use isolated localhost fixtures')
   await p.goto(root+(next?'next/':'farbound/beta/')+slot)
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
  assert.ok(await p.evaluate('!Techniques.enabled()&&!run.rules15'),'keep old camp rules')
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
  // Finish that old trip before activating the new field rules. These
  // actions spend real rewards. No edits to the original account or save.
  for(let wave=2;wave<=4;wave++){
   assert.ok(await p.evaluate(()=>{
    if(phase==='blessing')chooseBoon(run.choices[0])
    const p=offers.map((_,j)=>TrailUI.plan(j)),j=p.findIndex(v=>v.q&&!v.host)
    chooseShop(j)
    if(j<0||!commitPlacement(storeItem,p[j].q))return false
    start()
    if(phase!=='fight'||Techniques.enabled())return false
    Object.assign(hero,toGame(destination()));finishWave()
    return !run.rules15
   }),'legacy camp '+wave)
  }
  assert.equal(await p.evaluate('phase'),'victory')
  await open(true,'?slot=rookie')
  await p.evaluate(()=>{
   moveToRole('ranger',0);start()
   Object.assign(hero,toGame(destination()));finishWave()
   const j=offers.indexOf('S01')
   const alt=TrailUI.plan(j).alt
   chooseShop(j)
   if(!alt||!commitPlacement(storeItem,alt.spot))throw Error('new pick')
   resetChoice();saveGame()
  })
  const pick=await state()
  await open(true,'?slot=rookie')
  assert.deepEqual(await state(),pick)
  assert.ok(await p.evaluate('Techniques.resolve().form==="edge"&&historyStack.length>0'))
  await open(false,'?slot=rookie')
  assert.deepEqual(await state(),pick)
  await open(true,'?slot=rookie')
  assert.deepEqual(await state(),pick)
  await open(true)
  assert.equal(await p.evaluate('phase'),'victory')
  assert.equal(await p.evaluate("window.localStorage.getItem('FARBOUND.play.StarKnight.Voyage.v11')"),'protected')
  assert.deepEqual(errors,[])
  console.log('PASS old Beta → candidate → rookie → old Beta → candidate. Camp, options, wallet and production sentinel preserved.')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
