// The browser context is disposable. Advance only the trip clock when testing terrain.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  const errors=[]
  p.setDefaultTimeout(18000)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  const ev=s=>p.evaluate(s)
  await p.goto(process.env.URL||require('node:url').pathToFileURL(__dirname+'/index.html').href)
  if(await p.locator('#venture').count())await p.tap('#venture')
  await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero&&!document.querySelector("#arrival")')
  await ev('start();finishWave();renderUI();paintField()')
  const c=await p.context().newCDPSession(p)
  const touch=(type,x,y)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y}]:[]})
  await p.tap('.fieldDrop')
  const slot=await p.locator('.fieldDrop').first().boundingBox()
  await touch('touchStart',slot.x+slot.width/2,slot.y+slot.height/2)
  await p.waitForSelector('.gearHint:visible')
  await touch('touchEnd')
  assert.ok(await ev('TrailUI.active()&&!bought&&flourishRank()===0&&!document.querySelector(".gearHint").hidden'))
  console.log('PASS long press a pinned reward without spending')
  await p.tap('.takeDrop')
  assert.equal(await ev('run.flourish'),1)
  await p.keyboard.press('z')
  assert.equal(await ev('flourishRank()'),0)
  await p.tap('.fieldDrop')
  await p.tap('.takeDrop')
  await touch('touchStart',60,480)
  await touch('touchMove',160,480)
  await p.waitForFunction('Stride.effort>.9&&["C02","A02"].includes(anim.id)')
  await touch('touchEnd')
  await p.waitForFunction('stick===null&&!Stride.held()')
  console.log('PASS camp touch run and release')
  await p.keyboard.press('b')
  const cell=await ev("(()=>{const i=inventory.find(o=>!keepActive(o)),[x,y]=cells(i)[0];return [i.uid,x,y]})()")
  const b=p.locator('#carry [data-slot="'+cell[1]+'-'+cell[2]+'"]')
  await b.hover()
  await p.waitForSelector('.gearHint:visible')
  const r=await b.boundingBox()
  await p.mouse.move(r.x+r.width/2,r.y+r.height/2)
  await p.mouse.down()
  await p.mouse.move(389,40,{steps:6})
  await p.mouse.up()
  assert.ok(await ev('stash.some(i=>i?.uid==='+cell[0]+')'))
  assert.ok(await ev('validate(JSON.parse(localStorage.getItem(storageKey)))'))
  console.log('PASS hover and outside drag')
  await ev('undo();TrailUI.reopen()')
  await p.keyboard.press('Enter')
  await p.waitForFunction('phase==="fight"&&leg.follow')
  await p.keyboard.down('d')
  await p.waitForFunction('!leg.follow')
  await p.keyboard.up('d')
  const volleys=await ev(`[[1,false,false],[2,true,false],[3,true,false],[3,false,true],[4,false,false],[6,true,false],[8,false,false],[9,true,false]].map(([rank,third,charge])=>{
   const start=bolts.length
   flourish({from:hero,third,charge,type:'longbow',color:'#ffe4b3'},{x:1,y:0},100,rank)
   const shots=bolts.splice(start)
   return [new Set(shots.map(b=>b.angle)).size,shots[0].piercing,shots[0].returns,Math.round(flourishTempo(rank)*100)]
  })`)
  assert.deepEqual(volleys,[
   [2,false,false,100],[2,false,false,126],[10,true,false,126],[10,true,false,126],
   [2,true,false,126],[14,true,false,145],[2,true,true,160],[14,true,false,178]
  ])
  console.log('PASS spread, finisher, charge, pierce, return and tempo')
  const result=await ev(`(()=>{
   const results=[]
   prefs.audio=false;prefs.motion=false
   const key=code=>TrailUI.key(new KeyboardEvent("keydown",{code}))
   for(let chapter=0;chapter<5;chapter++){
    // On seed 4 the first weapon after clearing area 6 needs a safe shift.
    // Use the player's pickup path, including the review for lossy edits.
    profile=blankSky();profile.completed=31;profile.clears=30
    home=false;prefs.selectedChapter=chapter;reset(false);journey.seed=chapter+1;start()
    for(let j=1;j<Dungeons.size();j++){
     const q=destination()
     Object.assign(hero,toGame(walkmap.push(q.x,q.z)))
     finishWave()
     if(phase==='blessing')chooseBoon(run.choices[0])
     const first=offers[0],edit=TrailUI.plan(0).edit
     key('Digit1');key('Enter')
     if(edit&&!edit.kept)document.querySelector('.fitAndTake')?.click()
     if(bought!==first||flourishRank()!==j)throw Error('Unexpected reward '+first+' at '+chapter+'/'+j)
     if(chapter===3&&j===6&&(!edit?.kept||!inventory.some(i=>i.id===first)))throw Error('Expected safe repack at 3/6')
     key('Enter')
     if(phase!=='fight'||!leg.follow)throw Error('Could not follow the road at '+chapter+'/'+j)
     let ticks=0
     while(!leg.active&&ticks++<1350){advance(1/30);moveHero(1/30);journeyStep(1/30)}
     results.push([chapter,j,ticks,leg.active,edit?.move.length||0])
    }
   }
   return results
  })()`)
  console.log('paths',result.length,'failed',result.filter(a=>!a[3]),'repacked',result.filter(a=>a[4]))
  assert.ok(result.length===31&&result.every(a=>a[3]))
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
