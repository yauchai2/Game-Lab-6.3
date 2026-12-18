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
  const s=q=>page.evaluate(q)
  const tick=frames=>page.evaluate(n=>{
   frameStep=1/60
   for(let i=0;i<n;i++){
    update(1/60)
    if(i+16>=n)paintField()
   }
  },frames)
  const press=x=>page.keyboard.press(x)
  await s('prefs.audio=false;prefs.motion=true')
  assert.equal(await page.title(),'FARBOUND')
  assert.equal(await s('Object.keys(db).length'),110)
  const common=await s(`[...Object.values(db),...catalog.pairs].filter(o=>{
    if(['W09','G13','G14','G15'].includes(o.id))return false
    return /[星★☆]/.test(JSON.stringify(o).replaceAll('準星',''))
   }).map(o=>o.name)`)
  assert.deepEqual(common,[])
  assert.equal(await s('Town.map.d.souvenirs.every(m=>m.hidden)'),true)
  for(const n of [4,2,0,3,1]){
   const data=await page.evaluate(i=>{
    const before=commissionText(i)
    prefs.crowns|=1<<i;Town.ensure();paintField()
    const d=Town.map.d,after=commissionText(i)
    return {before,after,visible:d.souvenirs.map(p=>!p.hidden),earned:d.souvenirs.map((_,k)=>!!(prefs.crowns>>k&1)),mail:d.stars.every(p=>!p.hidden)}
   },n)
   assert.notEqual(data.before,data.after)
   assert(data.after.includes('風渡城噴泉'))
   assert.deepEqual(data.visible,data.earned)
   assert(data.mail)
  }
  assert.equal(await s('JSON.parse(makeArchive()).crowns'),31)
  await s('saveSettings();saveGame()')
  await page.reload()
  await page.waitForFunction('typeof initialized!=="undefined"&&initialized&&Town.map')
  await tick(15)
  assert(await s('prefs.crowns===31&&Town.map.d.souvenirs.every(p=>!p.hidden)'))
  await s('prefs.audio=false;prefs.motion=true')
  const roles=await s('jobs')
  assert.equal(roles.length,5)
  const unique=new Set()
  for(const role of roles.concat('river')){
   const override=role==='river',id=override?'knight':role
   const name=await page.evaluate(j=>{
    profile.clears=5
    phase='ready';home=true;moveToRole(j,0);start()
    return profession().finisher
   },id)
   if(!override)unique.add(name)
   // Let the entrance camera and hero reach their actual combat position.
   await page.evaluate(()=>{for(let n=0;n<300;n++)update(1/60)})
   await s(`
    leg.active=true;landings=[];stageStats.damage=0;fx=[];hazards=[];bolts=[];playMove('A01','E')
    remaining=spawn=1000
    mobs=(${override}?[78,190,296,427]:[76,254,390]).map(dx=>({...mob(1,hero.x+dx,hero.y),testRange:dx}))
    for(const m of mobs){m.stun=${override}?5:.65;m.hp=m.max=80000}
    resetTalent();hero.shield=0;hero.dash=3
    hero.river=${override}
    run.radiance=0;gainEnergy(4)
    virtualAim={x:1,y:0,range:420}
   `)
   await tick(2)
   await press('r')
   assert.equal(await s('run.radiance'),4)
   assert.equal(await s('stageStats.bursts'),0)
   await s('gainEnergy(4)')
   await tick(5)
   assert.equal(await s('run.radiance'),5)
   assert.equal(await s('stageStats.damage'),0)
   await press('r')
   await tick(1)
   assert.equal(await s('run.radiance'),0)
   const result=await page.evaluate(()=>{
    const moments=[]
    for(let f=0;f<103;f++){
     // Keep range fixtures in place even if the gate borders a cliff.
     for(const m of mobs){m.x=hero.x+m.testRange;m.y=hero.y}
     update(1/60)
     if(f%6===0)paintField()
     if(stageStats.damage!==(moments.at(-1)?.damage||0)){
      const m=mobs[0]
      moments.push({frame:f,damage:stageStats.damage,hits:mobs.map(m=>m.hp<m.max),
       shield:hero.shield,dash:hero.dash,pips:hero.chargePips,freeze:m.frozen,stun:m.stun,slow:m.rate})
     }
    }
    return moments
   })
   console.log(role,override?'天河':name,result.map(x=>[x.frame,Math.round(x.damage)]))
   assert.equal(await s('stageStats.bursts'),1)
   assert.equal(result.length,override?4:role==='assassin'?2:1)
   const contact=result[0]
   assert(contact.hits[0])
   if(override){assert.equal(contact.shield,0);continue}
   assert.equal(contact.hits[1],role==='ranger')
   assert(!contact.hits[2])
   if(role==='knight')assert.equal(contact.shield,24)
   if(role==='warrior')assert(contact.pips===3&&contact.stun>1)
   if(role==='mage')assert(contact.pips===1&&contact.freeze>1.5)
   if(role==='ranger')assert(contact.slow>=.44)
   if(role==='assassin')assert(contact.dash<=0&&contact.pips===1)
  }
  assert.equal(unique.size,5)
  assert(await s(`phase='victory';renderFinish();renderStats();$('stats').querySelector('.statTabs button:last-child').click();$('finish').ariaLabel==='通關'&&$('stats').textContent.includes(commissions[journey.chapter][2])`))
  assert.deepEqual(errors,[])
  console.log('Five professions, meter, manual activation, class effects and meteor override OK')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
