// Verify interactions on the actual map. Isolated browser contexts only.
// Use URL for a packaged build, or run next to index.html for development.
'use strict'
const pw=require('playwright'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'),path=require('node:path')

async function landscape(){
 const webkit=process.env.WK||process.env.WEBKIT
 const browser=await (webkit?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(12000)
  const ev=source=>p.evaluate(source)
  const ready=expr=>p.waitForFunction(expr)
  const pt=expr=>ev('(()=>{const q='+expr+',r=$("field").getBoundingClientRect();return [r.left+q.x*r.width/1200,r.top+q.y*r.height/676]})()')
  const touch=async expr=>p.touchscreen.tap(...await pt(expr))
  const reach=expr=>touch('((a)=>world3D.project(a.x,a.z,a.h))('+expr+')')
  const tap=sel=>p.tap(sel)
  const boot=async()=>{
   if(await p.locator('#venture').count())await tap('#venture')
   await ready('typeof initialized!=="undefined"&&initialized&&!$("arrival")&&Town.map')
  }
  await p.goto(process.env.URL||pathToFileURL(path.resolve(__dirname,'index.html')).href)
  await boot()
  assert.ok(await ev('prefs.minimal&&prefs.tips&&atHome()'))
  await ready('Waywind.visible')
  await touch('Wander.avatar(.91)')
  await p.waitForSelector('#kitDone')
  assert.equal(await p.locator('#outfit .kitCell:visible').count(),12)
  await tap('#kitDone')
  await ready('!modal')
  const center=await pt('Wander.avatar(.91)')
  if(webkit){
   await p.mouse.move(...center)
   await p.mouse.down()
   await p.waitForSelector('#compass')
   await p.mouse.up()
  }else{
   const input=await p.context().newCDPSession(p)
   await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:center[0],y:center[1]}]})
   await p.waitForSelector('#compass')
   await input.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
   await input.detach()
  }
  assert.ok(await ev('modal==="compass"&&!Pouch.visible()'))
  assert.ok(await ev(`(()=>{const x=document.querySelector('#compass header .icon svg')
    return getComputedStyle(x).color===getComputedStyle(x.parentElement).color})()`),'pause close icon should keep its light ink on the dark scene')
  await tap('#compass [data-travel="M"]')
  await p.waitForSelector('#atlas')
  await p.keyboard.press('Escape')
  await ready('!modal&&Waywind.hit(((q)=>world3D.project(q.x,q.z,q.h))(Town.guide()))')
  await reach('Town.guide()')
  await ready('Town.guide().mode==="gate"')
  await touch('world3D.project(CityMap.gate.x,CityMap.gate.z+.8,3.12)')
  await ready('phase==="fight"&&profile.rangBell')

  async function clearHeldMenu(){
   await p.mouse.move(...await pt('Wander.avatar(.91)'))
   await p.mouse.down()
   await p.waitForSelector('#compass')
   await p.mouse.up()
   await tap('#compass [data-travel="P"]')
   await p.waitForSelector('#confirmReturn')
   await p.keyboard.press('Escape')
   await ready('!modal&&TrailUI.active()&&!bought')
  }
  // Jump to results to make input tests independent of battle duration.
  const clear=async()=>{
   await ev('collectCoin();finishWave();renderUI();paintField()')
   await p.waitForSelector('.fieldDrop')
  }
  const take=async j=>{
   await tap('[data-loot="'+j+'"]')
   assert.ok(await ev('!bought'))
   await tap('.takeDrop')
   await ready('!!bought&&!bagOpen')
  }
  await clear()
  await touch('Wander.avatar(.91)')
  await p.waitForSelector('#carry .kitBench')
  await tap('#packDone')
  await ready('TrailUI.active()&&!bought')
  await clearHeldMenu()
  await take(2)
  await p.keyboard.press('Enter')
  await clear()
  await ev('materials.M03=2;renderUI()')
  const pack=()=>ev('JSON.stringify({inventory,materials,nextId,stash})')
  const initial=await pack()
  await p.keyboard.press('c')
  await tap('#book button.green')
  await p.waitForSelector('dialog.stitch[open] .compare .target')
  await tap('dialog.stitch .soft')
  assert.equal(await pack(),initial)
  await tap('#book button.green')
  await tap('dialog.stitch[open] .green')
  assert.ok(await ev('materials.M03===0&&inventory.filter(q=>q.id==="C01").length===2&&TrailUI.active()'))
  assert.equal(await ev('nextId'),JSON.parse(initial).nextId+1)
  await take(0)
  await p.keyboard.press('Enter')
  await clear()
  await take(0)
  await p.keyboard.press('Enter')
  await ev('finishWave();renderUI();paintField()')
  await tap('#finish button.green')
  await ready('atHome()&&Waywind.atForge')
  await touch('world3D.project(CityMap.source.x,CityMap.source.z,2.28)')
  await p.waitForSelector('#relics .forgeDetail')
  assert.ok(await ev('profile.vault.length===1&&modal==="relics"'))
  await p.keyboard.press('Escape')
  await ready('!modal')

  // Use the next chapter to exercise forks in full mode.
  await ev('prefs.minimal=false;prefs.tips=false;prefs.selectedChapter=1;start()')
  await clear()
  await take(0)
  assert.equal(await p.locator('.branches button:visible').count(),2)
  await p.keyboard.down('ArrowRight')
  assert.ok(await ev('keys.ArrowRight&&run.fork!==1'))
  await p.keyboard.up('ArrowRight')
  await p.locator('.branches button:first-child').focus()
  await p.keyboard.press('ArrowRight')
  assert.equal(await ev('run.fork'),1)
  await p.keyboard.press('1')
  assert.equal(await ev('run.fork'),0)
  await p.keyboard.press('2')
  assert.equal(await ev('run.fork'),1)
  await tap('.branches button:first-child')
  assert.equal(await ev('run.fork'),0)
  await p.keyboard.press('p')
  await tap('#confirmReturn')
  await ready('atHome()&&!!pausedJourney')
  // Quota failure must be visible without discarding a known good save.
  assert.ok(await ev(()=>{
   const original=Storage.prototype.setItem,record=localStorage.getItem(storageKey)
   try{
    Storage.prototype.setItem=()=>{throw Error('storage fixture')}
    profile.wallet=(profile.wallet||0)+1 // Unchanged saves skip the storage write.
    saveGame()
    return !saveOK&&!document.querySelector('.saveWarning').hidden&&localStorage.getItem(storageKey)===record
   }finally{Storage.prototype.setItem=original}
  }))
  await ev('saveGame()')
  await p.waitForSelector('.saveWarning',{state:'hidden'})

  // Every starting discipline can preview and immediately use a linked
  // support. Re-create a fresh profile for each case in this context.
  const cases=await ev(()=>{
   const cases=[];prefs.minimal=true;prefs.motion=false
   for(const k of jobs)for(let n=0;n<3;n++){
    profile=blankSky();modal='';job=k;home=true;pausedJourney=null;Voyage.set(k,n);prefs.selectedChapter=0
    reset(false);start();finishWave();renderUI()
    const plans=offers.map((id,i)=>TrailUI.plan(i))
    const support=plans.findIndex(p=>p.link)
    const j=support<0?0:support
    $('finds').querySelector('[data-loot="'+j+'"]').click()
    $('finds').querySelector('.takeDrop').click()
    const linked=inventory.some(i=>inventory.some(o=>supports(i,o)))
    const saved=JSON.parse(localStorage.getItem(storageKey))
    cases.push([k,n,support,!!bought,validate(saved),run.stance,linked])
   }
   return cases
  })
  assert.equal(cases.length,15)
  for(const [role,stance,lane,received,valid,played,linked] of cases)
   assert.deepEqual([lane,received,valid,played,linked],[2,true,true,stance,true],role+' / '+stance)
  assert.deepEqual(errors,[])
  console.log('PASS mobile town, pack, hold, wind, bell, craft, return, workshop, forks, storage and 15 disciplines')
 }finally{await browser.close()}
}
landscape().catch(e=>{console.error(e);process.exitCode=1})
