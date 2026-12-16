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
  const early=await page.evaluate(()=>{
   prefs.audio=false
   const marks=[],ok=(v,k)=>{if(!v)throw Error(k);marks.push(k)}
   const first=(instant)=>{
    const p={x:hero.x+250,y:hero.y}
    for(let i=0;i<11;i++){
     const m=mob(1,p.x,p.y)
     hit(m,m.hp)
     if(!instant&&Relics.ground.length)break
    }
   }
   start()
   first(false)
   const prize=Relics.ground[0]
   ok(prize.q.id==='R01'&&prize.q.stamp==='edge'&&!profile.relics,'ground not persistent')
   paintField()
   elapsed+=.7;Relics.tick();ok(!Relics.secured.length,'distant drop')
   Object.assign(prize,loc(hero));Relics.tick();paintField()
   ok(Relics.secured.length===1&&fx.some(f=>f.type==='fetch'),'suction and arc')
   const seed=run.seed
   loadGame()
   ok(!profile.relics&&run.seed===seed,'aborted wave')
   start();first(false)
   ok(Relics.ground[0].q.stamp===prize.q.stamp&&run.seed===seed,'stable reward')
   prefs.motion=false;sealField()
   ok(profile.clears===1&&Relics.balance()===1&&run.haul.length===1&&Relics.pool()[0]==='R01-edge','first clear')
   const $haul=()=>run.haul[0]
   Spring.open()
   const gold0=gold,base=build().power
   Spring.claim($haul(),'gold')
   ok(gold===gold0+4&&!run.haul.length,'salvage')
   undo();Spring.open()
   const id=$haul()
   Spring.claim(id,'hold')
   Spring.claim(id,'hold')
   ok(stash.filter(Boolean).length===1&&build().power===base,'no stash stats or repeat')
   undo();Spring.open();Spring.claim($haul(),'pack')
   ok(build().power===base+8&&Relics.balance()===1&&Relics.has('edge'),'equipped once')
   ok(inspectArchive(makeArchive()),'portable earned gear')
   loadGame()
   ok(!home&&Relics.has('edge')&&run.haul.length===0&&Relics.balance()===1,'saved gear')
   start();first(true);finishWave()
   ok(run.haul.length===2&&$haul().stamp==='heart'&&run.haul[1].id==='C07','second clear')
   ok(Relics.balance()===3&&Relics.draw()===null,'wallet only at home')
   Spring.open()
   const blade=inventory.find(i=>i.id===$haul().id),max=hero.max
   blade.l=2;blade.cut='T11'
   Spring.claim($haul(),'inscribe')
   ok(inside(blade)&&blade.cut==='T11'&&blade.l===2&&blade.stamp==='heart'&&hero.hp===max+20,'same base, keep tier and socket')
   const raw=makeArchive()
   ok(inspectArchive(raw),'validate snapshots')
   for(const [k,change] of [
    ['unknown affix',s=>s.inventory[0].stamp='arbitrary'],
    ['class restriction',s=>s.run.haul[0]={id:'W19',stamp:'edge',wave:1}],
    ['unknown supply',s=>s.run.haul[0]={id:'S12',wave:1}],
    ['non-item',s=>s.run.haul[0]={id:'R01',stamp:'heart.exploit',wave:1}],
    ['unfound result',s=>s.profile.relics.kept.push('R01-wind')],
    ['repeated pattern',s=>s.profile.relics.found.push('R01-edge')],
    ['wrong slot',s=>{const a=s.profile.relics;a.kept.push(a.found[1]);a.worn['ranger.1']=a.found[1]}],
    ['overdraw',s=>s.profile.relics.kept.push(...s.profile.relics.found)]]){
     const altered=JSON.parse(raw)
     change(altered.adventure)
     ok(!inspectArchive(JSON.stringify(altered)),k)
    }
   Town.back(true)
   ok(!inventory.some(i=>i.stamp)&&!run.haul&&Relics.balance()===3,'clear run keep collection')
   window.unspent=JSON.parse(makeArchive()).adventure.profile
   prefs.motion=true;paintField()
   return marks
  })
  console.log(early.join(', '))
  await page.keyboard.press('i')
  assert.equal(await page.locator('.wishTile').count(),2)
  await page.click('#wishOnce')
  await page.keyboard.press('Escape')
  await page.keyboard.press('i')
  assert.equal(await page.locator('.wishTile').count(),1)
  assert(await page.locator('#wishOnce').isDisabled())
  await page.click('[data-shelf="kept"]')
  await page.click('#wearWish')
  await page.click('#visitPack')
  await page.click('#kitDone')
  const other=await page.evaluate(()=>{
   const R=Relics,marks=[],ok=(v,k)=>{if(!v)throw Error(k);marks.push(k)}
   prefs.motion=false
   const first=R.equipped(),key=R.toKey(first)
   ok(first&&inventory.find(i=>i.id===first.id).stamp===first.stamp&&R.balance()===0,'one paid reveal')
   const reread=structuredClone(unspent)
   R.merge(reread,profile)
   ok(R.balance(reread)===0&&R.read(reread).kept.includes(key),'merge old wallet')
   loadGame()
   ok(R.toKey(R.equipped())===key&&goodSky(profile),'persistent carry')
   start()
   ok(inventory.filter(i=>i.stamp).length===1&&inventory.some(i=>R.toKey(i)===key),'reseed')
   openModal('returnTrip');Town.back(true)
   profile.relics.earned+=3
   Spring.open()
   const other=R.draw()
   ok(other!==key&&other&&!R.draw()&&R.pool().length===0,'no duplicate')
   ok(R.choose(other)&&inventory.filter(i=>i.stamp).length===1,'one imprint')
   ok(!R.choose('W19-edge')&&!R.preview('A05-wind'),'no foreign or unowned')
   const original=structuredClone(profile)
   profile.clears=5
   const lib=profile.relics
   for(const k of jobs)for(let n=0;n<3;n++){
    const sig=Voyage.arm(k,n)+'-wind.sun'
    lib.found.push(sig);lib.kept.push(sig);lib.earned+=3
    job=k;Voyage.set(k,n);reset(false,n);Spring.open()
    ok(R.choose(sig)&&inventory[0].stamp==='wind.sun'&&Voyage.validProfile(profile),k+'.'+n)
    leave()
   }
   ok(Object.keys(lib.worn).length===15&&!!inspectArchive(makeArchive()),'15 portable kits')
   job='knight';profile=original;profile.clears=5;reset(false)
   Spring.open();ok(R.choose(null)&&!inventory.some(i=>i.stamp),'remove imprint');leave()
   const basic=[make('W03'),make('G13')],bare=build(basic)
   const marked=[...basic,...['edge','edge','heart','wind','shell','gleam'].map(stamp=>({...make('R01'),stamp}))]
   const buffed=build(marked)
   ok(buffed.power===bare.power+8&&buffed.max===bare.max+20&&buffed.defense===bare.defense+2&&round(bare.dash-buffed.dash)===.12,'single prefixes')
   ok(round(stats(basic[1],marked).c/stats(basic[1],basic).c)===.92,'skill speed')
   start()
   const stone={...make('R01'),stamp:'edge.sun'}
   inventory.push(stone)
   const m=mob(1,hero.x+100,hero.y)
   m.hp=m.max=1000;m.elite=true;mobs=[m]
   hit(m,100);ok(m.hp===888,'sun')
   stone.stamp='edge.moon';run.radiance=0
   const s=skills[0];s.casts=1;hit(m,1,'white',0,s);hit(m,1,'white',0,s)
   ok(run.radiance===2,'moon once per cast')
   s.casts++;hit(m,1,'white',0,s);ok(run.radiance===3,'moon cooldown')
   stone.stamp='edge.rime';hero.inDanger=true;hero.shield=0;afterRoll()
   ok(hero.shield===18&&hero.guard===3,'rime')
   stone.stamp='edge.tide'
   const attack={main:true,third:true}
   const before=m.hp
   learnContact(attack,m);learnContact(attack,m)
   for(let i=0;i<6;i++)update(1/60)
   ok(before-m.hp===26,'tide once per pack')
   stone.stamp='edge.leaf';hero.hp=75
   hit(m,10000);hit(mob(1,m.x,m.y),10000)
   ok(hero.hp===81,'leaf cooldown')
   run.haul=Array.from({length:12},()=>({id:'C01',wave:1}))
   for(let x=0;x<8;x++)hit(mob(1,m.x,m.y),1000)
   finishWave()
   ok(run.haul.length===12&&report.treasure.recycled>0&&run.haul.every(i=>i.id==='C01'),'overflow keeps previous haul')
   inventory=[{...make('R01',1,0),stamp:'shell'},{...make('R01',1,1),stamp:'wind.leaf'}]
   materials.M01=30
   const forge=findCrafts(1).find(e=>e.rule.key==='level'&&!e.reason)
   performCraft(forge)
   ok(inventory.length===1&&inventory[0].l===2&&inventory[0].stamp==='wind.leaf','forge precedence')
   wave=4
   start()
   const b=mob(0,hero.x+240,hero.y)
   hit(b,100000)
   ok(R.ground.length===1&&R.rare(R.ground[0].q),'boss guarantee')
   finishWave()
   ok(phase==='blessing'&&report.treasure.amber>=2,'rare amber')
   return marks
  })
  console.log(other.join(', '),early.length+other.length,'checks')
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(String(e.stack||e).slice(0,620));process.exitCode=1})

