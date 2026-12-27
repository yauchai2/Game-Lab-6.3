'use strict'
// Real Studio, real dev build, private browser and inbox. No player imports.
const {startServer}=require('./server.cjs')
const path=require('node:path'),fs=require('node:fs'),os=require('node:os')
const assert=require('node:assert/strict'),pw=require('../citadel/node_modules/playwright')
;(async()=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'farbound-scene-'))
 const server=startServer(tmp)
 const base=await server.listen(0)
 try{
  for(const [group,options] of [['chromium',{channel:'chrome'}],['webkit',{}]]){
   const b=await pw[group].launch(options)
   try{
    const ctx=await b.newContext({viewport:{width:1366,height:768}})
    const errors=[]
    ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)))
    ctx.on('request',req=>{if(/^https?:/.test(req.url())&&!req.url().startsWith(base+'/'))errors.push('Unexpected external resource')})
    await ctx.addInitScript(()=>{
     // Detect writes even to unknown future save slots, including cleanup.
     window.sampleWrites=[]
     if(!location.search.includes('sample='))return
     for(const key of ['setItem','removeItem','clear']){
      const fn=Storage.prototype[key]
      Storage.prototype[key]=function(...args){
       window.sampleWrites.push(key)
       return fn.apply(this,args)
      }
     }
    })
    const p=await ctx.newPage()
    p.setDefaultTimeout(18000)
    await p.goto(base+'/?target=post:brook:1')
    await p.waitForFunction(()=>typeof S!=='undefined'&&S.cat&&S.online&&!S.busy&&document.getElementById('note-text'),null,{timeout:115000})
    const live=server.lib.data
    const play=base+'/play/'+live.stamp+'/'
    const button=name=>p.getByRole('button',{name,exact:true})
    const open=async name=>{
     const loaded=p.waitForEvent('popup',{timeout:125000})
     await button(name).click()
     const g=await loaded
     await g.waitForURL(u=>u.pathname===new URL(play).pathname,{waitUntil:'commit',timeout:125000})
     return g
    }
    // A regular, persistent play window and a separate scratch window
    // must coexist even after a report comes back or the sample reloads.
    const normal=await open('試玩')
    await normal.waitForSelector('#venture')
    assert.equal(new URL(normal.url()).searchParams.get('slot'),'rookie')
    assert(await normal.evaluate(()=>localStorage===window.localStorage))
    const savemark='StarKnight.Voyage.v11.Dev.Rookie'
    await normal.evaluate(k=>localStorage.setItem(k,'sentinel'),savemark)
    await button('試玩片段').click()
    const route=p.getByLabel('戰區',{exact:true}),role=p.getByLabel('起手架式',{exact:true})
    assert.equal(await route.inputValue(),'zone-2')
    const kits=await role.locator('option').evaluateAll(options=>options.map(o=>o.value))
    assert.equal(new Set(kits).size,15)
    await role.selectOption('ranger.1')
    await p.getByLabel('同行',{exact:true}).selectOption('mage')
    const sample=await open('開始試玩')
    const ready=async g=>{
     await g.waitForFunction(()=>!!document.documentElement.dataset.studioScene,null,{timeout:32000})
     return g.evaluate(()=>{
      if(document.documentElement.dataset.studioScene!=='ready')throw Error('Preparation failed '+location.search)
      if(!saveOK||localStorage===window.localStorage||sessionStorage===window.sessionStorage)throw Error('Invalid sample storage')
      if(!home){
       const pos=toMetres(hero),d=destination()
       if(phase!=='fight'||leg.active||!walkmap.canWalk(pos.x,pos.z,.41)||!Number.isFinite(walkmap.way.length(pos.x,pos.z)))throw Error('Unreachable entrance '+location.search)
       if(Math.hypot(pos.x-d.x,pos.z-d.z)<.726*d.r)throw Error('Fight started early')
      }
      saveGame()
      if(sampleWrites.length)throw Error('Browser storage accessed for writing '+sampleWrites)
      return {job,stance:run.stance,party:Duet.mode&&Duet.role,chapter:journey.chapter,mode:journey.route.mode,
       variant:journey.route.variant,wave,home,seed:journey.seed,loadout:inventory.map(i=>i.id),voyage:!!run.tour18}
     })
    }
    const first=await ready(sample)
    assert.equal(first.party,'mage')
    assert.equal(first.job,'ranger')
    assert.equal(first.stance,1)
    assert.equal(first.wave,2)
    await sample.reload()
    assert.deepEqual(await ready(sample),first,'same sample must open with the same equipment')
    await sample.keyboard.press('F8')
    await p.waitForFunction(()=>S.doc?.context?.device?.includes('試玩片段'))
    assert.equal(await p.evaluate(()=>Number(S.doc.context.wave)),2)
    assert.equal(await p.evaluate(()=>S.doc.media.length),1)
    assert.equal(await p.evaluate(()=>S.doc.target.id),'brook-0-0')
    await button('試玩片段').click()
    assert.equal(await role.inputValue(),'ranger.1')
    assert.equal(await route.inputValue(),'zone-2')
    await p.keyboard.press('Escape')
    await button('試玩').click()
    assert.equal(ctx.pages().length,3)
    assert(await p.evaluate(()=>!S.device.location.search.includes('sample=')))
    assert.equal(await normal.evaluate(k=>localStorage.getItem(k),savemark),'sentinel')
    console.log(group,'PASS isolated scene, normal tab, reload, replay gear, teammate, F8 and position')
    // Check every selectable route in full mode, including its final warden.
    const maps=live.maps.filter(m=>typeof m.chapter==='number')
    const set=process.env.FULL?maps:[maps[12],maps.at(-1)]
    const goto=async q=>{
     const result=await sample.goto(play+'?'+new URLSearchParams(q))
     assert(result.ok(),'Scene '+result.status()+': '+JSON.stringify(q))
     return ready(sample)
    }
    for(const [i,m] of set.entries()){
     const [job,n]=kits[i%kits.length].split('.')
     const z=m.spots.length-1,ally=i%2?'knight':''
     if(process.env.FULL)console.log(group,m.id,z)
     const v=await goto({sample:'route',chapter:m.chapter,mode:m.mode,variant:m.variant,zone:z,role:job,stance:n,ally})
     assert.deepEqual([v.chapter,v.mode,v.variant,v.wave,v.job,v.stance,v.party],[m.chapter,m.mode,m.variant,z,job,+n,ally])
    }
    const seed={role:'knight',stance:0}
    const whale=await goto({sample:'voyage',zone:12,...seed})
    assert(whale.voyage&&whale.wave===12)
    for(const zone of [9,10,11,12]){
     const v=await goto({sample:'tide',chapter:1,mode:2,variant:0,zone,...seed,ally:zone===12?'mage':''})
     assert.equal(v.wave,zone)
     assert.equal(await sample.evaluate(()=>Tide.enabled()&&!run.tour18&&!!run.tide19),true)
     if(zone===12)assert.equal(v.party,'mage')
    }
    await sample.keyboard.press('F8')
    await p.waitForFunction(()=>S.doc?.context?.mechanic==='boss:tide')
    assert.equal(await p.evaluate(()=>S.doc.context.zone),'馱燈巨蟹')
    await button('試玩片段').click()
    assert.equal(await route.inputValue(),'zone-12')
    assert.equal(await route.locator('option').count(),4)
    assert.match(await route.locator('option:checked').innerText(),/馱燈巨蟹/)
    await p.keyboard.press('Escape')
    const town=live.maps.find(m=>m.id==='survey')
    for(const spot of (process.env.FULL?town.spots:[town.spots.at(-1)])){
     const v=await goto({sample:'town',x:spot.x,z:spot.z,...seed})
     assert(v.home)
     const pos=await sample.evaluate(()=>Town.where)
     assert(Math.hypot(spot.x-pos.x,spot.z-pos.z)<3.5,spot.id)
    }
    for(let i=0;i<4;i++){
     await goto({sample:'town',picnic:i,...seed})
     assert.equal(await sample.evaluate(()=>Picnic.nearby()?.pic),i)
    }
    assert.equal(await normal.evaluate(k=>localStorage.getItem(k),savemark),'sentinel')
    await sample.goto(play+'?sample=route&role=knight&stance=0&chapter=8&mode=0&variant=1&zone=999')
    await sample.waitForFunction(()=>document.documentElement.dataset.studioScene==='failed')
    assert.deepEqual(await sample.evaluate(()=>sampleWrites),[])
    assert.deepEqual(errors,[])
    console.log(group,'PASS',set.length,'routes, whale, harbour 9–12, F8, town and all four picnic locations')
   }finally{await b.close()}
  }
 }finally{server.close();fs.rmSync(tmp,{recursive:true,force:true})}
})().catch(e=>{console.error(e.stack);process.exitCode=1})
