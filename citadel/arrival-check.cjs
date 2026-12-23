'use strict'
// Freeze RAF and advance only the simulation. Exercise both sides of each
// arrival boundary including the last delayed body in a wave.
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
  const report=await page.evaluate(()=>{
   const checks=[],check=(v,name)=>{if(!v)throw Error(name);checks.push(name)}
   prefs.motion=true;prefs.audio=false
   const tick=(n=1,draw=true)=>{for(let j=0;j<n;j++)update(1/60);if(draw)paintField()}
   const width=()=>world3D.players.hero.scale.x
   const vendor=()=>world3D.players.pool[9].batch[0]
   const clerk=()=>Array.from(vendor().material.uniforms.pose.value)
   const moving=(u,v)=>u.some((k,i)=>Math.abs(v[i]-k)>.001)
   const age=()=>world3D.uniform.uSceneAge.value
   const sprout=width(),counter=vendor().scale.x
   const orbit=world3D.pieces.flatMap(p=>p.moving).map(row=>row[1]).find(p=>p.spin==='folio'||p.spin==='gleam')
   const dials=orbit.animated.elements.slice()
   tick(10)
   check(width()>sprout*4&&vendor().scale.x===counter&&age()>.1,'hero before counter')
   tick(55)
   check(vendor().scale.x>.94&&age()===1&&moving(dials,orbit.animated.elements),'stall, town props')
   const idle=clerk()
   Object.assign(Town.where,CityMap.company[0])
   tick(9)
   check(Town.people[0].id==='H04'&&Math.abs(Town.people[0].x-Town.where.x)>.3,'friend steps aside and greets')
   check(moving(idle,clerk())&&clerk().length===144,'merchant joints')
   Outfit.open()
   const shown=()=>$('outfit').querySelectorAll('.worn.unpacked').length
   check(shown()===inventory.length&&$('outfit').querySelector('.pact.connect'),'city kit and links appear')
   $('kitExpand').click()
   $('outfit').querySelector('[data-stock="C01"]').click()
   check(shown()===0,'focus does not restart the kit')
   leave()
   const settled=width()
   prefs.zoom=1.19;world3D.dirty=true;tick(1)
   check(age()===1&&Math.abs(width()-settled)<.00001,'no replay on zoom')
   prefs.zoom=1
   const firstLayout=Voyage.layout().map(q=>q.id==='C01'?{...q,id:'C07'}:q)
   check(Voyage.commit(firstLayout),'take key')
   start();paintField()
   check(width()<.09&&age()===0,'road entry')
   // Test a single last arrival near the hero, without permitting a new wave.
   remaining=1;leg.active=true
   spawnEnemy(false,hero.x+90,hero.y)
   tick(16)
   check(!mobs.length&&!clearing&&landings.length===1&&!makeFrame().actors.length,'no target, contact or payout during warning')
   tick(9)
   const body=makeFrame().actors[0],hp=hero.hp
   check(body.scale>0&&body.flying>.1&&!nearest().length&&landings.length===1,'incoming mob is visual only')
   const waited=landings[0].age
   openModal('compass');paintField()
   check(landings[0].age===waited&&modal==='compass','pause does not advance spawn')
   leave();tick(9)
   check(makeFrame().actors[0].squash>0,'landing squash')
   tick(7)
   check(landings.length===0&&mobs.length===1&&hero.hp===hp&&mobs[0].cool>0,'combat after landing grace')
   const box=terrain.shrines.find(a=>a.kind==='chest')
   const treasure=island.trinkets.find(t=>t.key==='chest'&&t.from===box.from)
   const where={x:hero.x,y:hero.y}
   Object.assign(hero,toGame(box));world3D.snap=true;paintField()
   const lid=()=>treasure.lid.animated.elements.slice()
   const closed=lid(),coinsBefore=gold
   inspectSites(box);tick(6)
   const key=treasure.sunkey,depart=key.animated.elements.slice()
   check(!key.hidden&&key.flight&&!moving(closed,lid()),'key before hinge')
   tick(27)
   const mid=lid()
   check(moving(depart,key.animated.elements)&&!key.hidden,'key turns at lock')
   tick(34)
   check(key.hidden&&!key.flight,'key retired')
   check(moving(closed,mid)&&moving(mid,lid())&&gold>coinsBefore&&!active('C07')&&treasure.broken,'chest hinge and key')
   const paid=gold
   inspectSites(box)
   check(gold===paid,'no duplicate chest award')
   Object.assign(hero,where);world3D.snap=true
   hit(mobs[0],999)
   check(hitPause>0&&hitPause<.085&&fx.some(f=>f.type==='contact'),'decisive contact before reward')
   tick(Math.ceil(hitPause*60)+2)
   check(phase==='fight'&&clearing>0&&fx.some(f=>f.type==='vanish'),'departure and reward delay')
   let clock=4000
   Object.defineProperty(performance,'now',{configurable:true,value:()=>clock})
   tick(50)
   const ground=()=>Array.from($('finds').querySelectorAll('.fieldDrop'))
   check(phase==='shop'&&profile.clears===1&&TrailUI.active()&&!$('finds').hidden&&$('carry').hidden,'land on field, no opening shop')
   const gifts=ground()
   const delay=b=>Math.round(parseFloat(getComputedStyle(b).animationDelay)*1000)
   check(gifts.length===4&&gifts.every((b,j)=>Number(b.dataset.loot)===j&&delay(b)===42*j&&getComputedStyle(b).animationName==='land'),'four staggered drops')
   clock+=800;TrailUI.frame();renderUI()
   check(gifts.every((b,j)=>ground()[j]===b),'settled drops stay put')
   const before=offers.slice()
   refresh()
   check(marketRoll===1&&ground().length===4&&ground().every((b,j)=>gifts[j]!==b&&!before.includes(offers[j])),'new stagger only for new finds')
   const again=ground()
   clock+=750;TrailUI.frame();again[1].focus();renderUI()
   check(again.every((b,j)=>ground()[j]===b),'selection does not restart motion')
   const n=offers.findIndex((id,j)=>!['W','T'].includes(id[0])&&!!TrailUI.plan(j).q)
   check(n!==-1,'first usable piece')
   TrailUI.pack(n)
   check(Pouch.owns()&&!$('carry').hidden&&$('finds').hidden,'pack only on request')
   const held=storeItem
   check(commitPlacement(held,TrailUI.plan(n).q)&&inventory.includes(held)&&bought,'take one')
   const old={...held},reserve=()=>$('carry').querySelector('[data-reserve="0"] img')
   check(!commitPlacement(handPiece(),null,0)&&!stash[0],'must keep last weapon')
   check(commitPlacement(held,null,0)&&reserve()?.classList.contains('unpacked'),'stash one piece')
   const face=reserve()
   face.parentNode.dispatchEvent(new PointerEvent('pointerenter',{pointerType:'mouse'}))
   check(reserve()===face&&face.classList.contains('unpacked'),'hover does not rebuild the reserve')
   renderUI()
   check(reserve()&&!reserve().classList.contains('unpacked'),'no stash replay on refresh')
   check(commitPlacement(held,old)&&$('carry').querySelectorAll('.worn.unpacked').length===1&&
    $('carry').querySelector('.worn.unpacked').dataset.uid===String(held.uid)&&$('carry').querySelector('.kitCell.landed'),'only changed item lands')
   prefs.motion=false;renderUI();tick()
   check(!$('carry').querySelector('.unpacked,.connect,.landed')&&Math.abs(width()-settled)<.00001&&world3D.players.pool[9].count===0,'motion disabled on the road')
   const file=makeArchive()
   check(!!inspectArchive(file),'chest snapshot')
   resetChoice();start()
   remaining=1;leg.active=true;spawnEnemy(true,hero.x,hero.y+157)
   tick(45)
   check(!mobs.length&&!clearing&&landings.length===1&&makeFrame().actors[0].flying===0,'reduced motion retains boss warning')
   tick(25)
   check(mobs.length===1&&!landings.length&&mobs[0].k===3,'boss enters once')
   return checks
  })
  assert.deepEqual(errors,[])
  console.log(report.length,'arrival checks OK · town, NPCs, landmarks, encounter, pause, chest, field drops, pack, reduced motion and boss')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

