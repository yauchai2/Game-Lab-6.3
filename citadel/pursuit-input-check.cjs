// Interact with the same four finds in the published bridge exercise at
// several aspect ratios. The in-game loop runs normally, including hovering
// and resize. A menu, a demonstration or a held finger must never buy gear.
'use strict'
const assert=require('node:assert/strict'),pw=require('playwright')
;(async()=>{
 const touch=!!process.env.WK
 const b=await(touch?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  const p=await b.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:720},hasTouch:touch,isMobile:touch})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  const capture=async name=>{
   if(process.env.CAPTURE)await p.screenshot({path:process.env.CAPTURE+'/input-'+name+(touch?'-wk':'')+'.png'})
  }
  const url=new URL(process.env.URL||require('node:url').pathToFileURL(__dirname+'/index.html'))
  url.searchParams.set('bridge','duel')
  const use=selector=>touch?p.tap(selector):p.click(selector)
  p.setDefaultTimeout(17000)
  await p.goto(url.href)
  if(process.env.URL)await use('#venture')
  await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&TrailUI.active()&&!document.querySelector("#arrival")')
  await p.evaluate(()=>{prefs.audio=false})
  const items=()=>p.evaluate(()=>JSON.stringify({offers,roll:run.roll11,materials,inventory,stash,perks,gold,uid:nextId,bought,hearts:hero.hp,
   extra:run.flourish,seed:journey.seed,choice:run.offer16}))
  const before=await items(),bow='[data-loot="0"]',net='[data-loot="1"]'
  await p.waitForSelector('.takeOne')
  if(process.env.CAPTURE)await p.waitForTimeout(1100)
  await capture('choice')
  const check=async shape=>{
   const cut=await p.evaluate(()=>[...document.querySelectorAll('.fieldDrop,.pickInfo,.takeDrop,.lootTools button,.fieldBag,.branches>button,.pathNote,.gearHint')]
    .filter(b=>b.getClientRects().length).flatMap(b=>{
     const r=b.getBoundingClientRect(),ok=r.width>0&&r.height>0&&r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1
     return ok?[]:[[b.className,Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)]]
    }))
   assert.deepEqual(cut,[],shape+' '+JSON.stringify(cut))
  }
  if(!touch){
   await p.hover(net)
   await p.waitForSelector('.gearHint:visible')
   assert.ok((await p.locator('.gearHint').innerText()).includes('短弓'))
   if(process.env.CAPTURE)await p.waitForTimeout(185)
   await capture('hover')
   await p.click(net,{button:'right'})
   await p.hover(bow)
   await p.waitForSelector('.otherEffect')
   await capture('compare')
   await p.keyboard.press('Escape')
   await p.keyboard.press('Escape')
  }else{
   await use(net)
   // Playwright offers real taps but not a WebKit touch hold. Send the
   // hold through the same pointer handlers and include a synthesized click.
   await p.locator(net).dispatchEvent('pointerdown',{button:0,pointerType:'touch',isPrimary:true})
   await p.waitForSelector('.gearHint:visible')
   await capture('hold')
   await p.locator(net).dispatchEvent('pointerup',{button:0,pointerType:'touch',isPrimary:true})
   await p.locator(net).dispatchEvent('click',{button:0,detail:1})
   assert.equal(await items(),before)
   await p.keyboard.press('Escape')
  }
  for(const [width,height] of [[320,568],[844,390],[768,1024],[1440,900],[390,844],[1280,720]]){
   await p.setViewportSize({width,height})
   await p.waitForFunction(()=>window.TrailUI.active()&&document.querySelector('.fieldDrop').offsetWidth>=60)
   const shape=width+'x'+height
   for(const j of [0,1,2,3]){
    const sel='[data-loot="'+j+'"]'
    if(touch)await use(sel)
    else await p.keyboard.press(String(j+1))
    await p.waitForSelector(sel+'[aria-pressed="true"]')
    await check(shape+'/'+j)
    if(j===1){
     await use('.tryDrop')
     await p.waitForFunction(()=>Practice.playing||document.querySelector('.dropEffect svg'))
     await p.waitForTimeout(390)
     if(width===390||width===1280||width===844)await capture('try-'+width)
     await check(shape+' try')
    }
   }
   assert.equal(await items(),before)
   await p.keyboard.press('Escape')
  }
  if(touch)await p.setViewportSize({width:390,height:844})
  if(touch){await use(net);await use(net)}
  else{await p.keyboard.press('2');await p.keyboard.press('Enter')}
  await p.waitForSelector('.pursuitPath')
  await check('path')
  assert.ok(await p.evaluate('bought==="G23"&&!Pursuit.ticket().go'))
  await use('.pursuitPath:last-child')
  assert.ok(await p.evaluate('Pursuit.ticket().go'))
  await p.waitForTimeout(1080);await capture('trail')
  await use('.unpick')
  assert.equal(await items(),before)
  // The road bends at the pond. A visible leaf used to trigger the
  // nearby straw target after the player had already chosen to pursue.
  await p.setViewportSize({width:390,height:844})
  if(touch){await use(net);await use(net)}
  else{await p.keyboard.press('2');await p.keyboard.press('Enter')}
  await use('.pursuitPath:last-child')
  await p.waitForFunction('Pursuit.ticket()?.go&&Waywind.visible&&elapsed-island.range15[0].unwrapped>.55')
  const tap=(x,y)=>touch?p.touchscreen.tap(x,y):p.mouse.click(x,y)
  const bullseye=await p.evaluate(()=>{
   const target=island.range15[0],r=$('field').getBoundingClientRect()
   const q=world3D.project(target.x,target.z,.92)
   if(target.hidden||Waywind.hit(q))throw Error('Practice covers the way forward')
   return [r.left+q.x*r.width/1200,r.top+q.y*r.width/1200]
  })
  await tap(...bullseye)
  await p.waitForFunction('Practice.playing&&phase==="shop"')
  await p.waitForFunction(()=>{
   const a=point({clientX:292,clientY:381},'field')
   return Waywind.hit(a)&&Practice.hit(a)<0
  })
  await tap(292,381)
  await p.waitForFunction('phase==="fight"&&leg.follow&&wave===3')
  assert.ok(await p.evaluate('Pursuit.ticket()?.go&&run.flourish===2'))
  assert.deepEqual(errors,[])
  console.log('OK · '+(touch?'WebKit':'Chrome')+' · 24 previews, rehearsal, fork, undo and leaf departure')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
