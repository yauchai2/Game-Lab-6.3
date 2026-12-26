'use strict'
// Clear only the enemies in fixtures so every stage, checkpoint and
// optional object is tested on real terrain without a lengthy balance run.
const pw=require('playwright'),assert=require('node:assert/strict'),path=require('node:path')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const b=await(process.env.WK?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  const p=await b.newPage({viewport:{width:1366,height:768}})
  const errors=[];p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
  await p.addInitScript(()=>{
   const raf=requestAnimationFrame
   window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn)
   let seed=9876
   Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  })
  const url=process.env.URL||pathToFileURL(path.join(__dirname,'index.html')).href
  const ev=t=>p.evaluate(t)
  async function open(){
   await p.goto(url)
   if(await p.locator('#venture').count())await p.click('#venture')
   await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero&&!document.querySelector("#arrival")')
   await ev(`prefs.audio=false;prefs.motion=false
   window.fr=n=>{for(let j=0;j<n&&!modal;j++)update(1/60);frameStep=.09;paintField()}
   window.visit=()=>{
    if(phase!=='fight'||modal)throw Error('Expected journey '+phase+' '+modal)
    const t=destination(),map=journey.chapter,save=validate(JSON.parse(JSON.stringify({...snapshot(),phase:'ready'})))
    if(!walkmap.way.landing(t.x,t.z)||!Number.isFinite(walkmap.way.length(hero.x/METRE,hero.y/METRE)))throw Error('route')
    hero.inv=59;Object.assign(hero,toGame(t));fr(72)
    const q=leg.post18
    if(!q?.laid||q.c!==map)throw Error('No route event '+[map,wave])
    if(q.kind<5&&(!q.spots.length||!q.spots.every(p=>walkmap.canWalk(p.x/METRE,p.y/METRE,.7)&&!Dungeons.out(p.x,p.y))))throw Error('Site placement '+[map,wave])
    const peer=Duet.actor()
    if(q.kind===1){
     for(let j=0;j<300&&!q.done;j++){
      Object.assign(hero,q.boat)
      if(peer)Object.assign(peer,q.boat)
      update(1/60)
     }
    }else for(const pos of q.spots){
     Object.assign(hero,loc(pos))
     if(q.kind===4)playMove('C08','SE')
     Postroad.step(1/60)
     if(q.kind===0)fr(50)
    }
    if(q.kind<5&&!q.done)throw Error('Site not completed '+[map,wave,q.kind])
    // Export the current station through Settings, including relay, boat,
    // boss and guest state. These archives must use the regular resume path.
    if(typeof battleArchive==='function'){
     openModal('guide');Settings.go('files')
     const copy=battleArchive(),file=copy&&inspectArchive(copy.data)
     if(!copy?.live||!file?.paused?.live||file.paused.wave!==wave||
        file.paused.journey.chapter!==map||file.paused.run.seed!==run.seed)
      throw Error('Missing field archive '+[map,wave,q.kind,saveOK,$('saveState').textContent])
     leave()
    }
    const data=[map,wave,q.kind,q.done,stageStats.site18?.helpers,bossWave,q.given,save]
    mobs=[];landings=[];hazards=[];droplets=[];remaining=0;finishWave()
    if(phase==='blessing')chooseBoon(run.choices[0])
    if(!saveOK||!(ended()?validate({...snapshot(),profile}):checkPreparation(snapshot(),profile)))throw Error('Invalid save at '+[map,wave])
    fr(2)
    return data
   }
   window.take=()=>{
    bagOpen=true
    chooseShop(0)
    if(storeItem)autoPlace(storeItem)
    if(!bought&&storeItem){const index=stash.indexOf(null);if(index>=0)commitPlacement(storeItem,null,index)}
    bagOpen=false;modal='';resetChoice();start()
   }`)
  }
  await open()
  const count=await ev('Dungeons.sizes')
  assert.deepEqual(count,[4,6,8,8,10])
  async function interrupt(kind,group=false){
   const origin=await ev(`(()=>{
    Object.assign(hero,toGame(destination()));hero.inv=80;fr(45)
    const q=leg.post18
    if(!q?.spots?.length||q.kind!==${kind})throw Error('unexpected site '+q?.kind)
    if(q.boat){Object.assign(hero,q.boat);fr(26)}
    else if(!q.done){Object.assign(hero,q.spots[0]);fr(2)}
    FieldTools.save()
    if(!JSON.parse(localStorage.getItem(storageKey)).live)throw Error('no live data')
    return [wave,hero.x,hero.y,q.kind,q.lit,q.stage,journey.chapter,run.tour18?.leg||0]
   })()`)
   await open()
   const after=await ev('[phase,modal,wave,hero.x,hero.y,leg?.post18?.kind,leg?.post18?.lit,leg?.post18?.stage,journey.chapter,run.tour18?.leg||0,!!Duet.mode]')
   assert.deepEqual(after,['fight','recover',...origin,false])
   await p.click('#recoverGo')
   if(group)await ev('Duet.start("couch","warrior")')
  }
  const tally=[]
  for(let c=0;c<5;c++){
   if(!c)await ev('beginChapter(0)')
   else{
    assert(await ev('atHome()&&journey.chapter==='+c+'&&prefs.selectedChapter==='+c))
    if(c===1){
     await open()
     assert(await ev('atHome()&&journey.chapter===1&&profile.vault.length===1'))
     await p.keyboard.press('m')
     assert(await ev('TownGuide.active'))
     await p.keyboard.press('c')
     assert(await ev('chart.chapter===1&&!TownGuide.active'))
     await p.keyboard.press('Escape')
    }
    await p.keyboard.press('Enter')
    assert(await ev('phase==="fight"&&journey.chapter==='+c+'&&wave===1'))
   }
   for(let w=1;w<=count[c];w++){
    if(w>1)await ev('take()')
    if(c===1&&w===1||c===2&&w===2)await interrupt(c)
    const entry=await ev('visit()')
    assert.deepEqual(entry.slice(0,2),[c,w])
    tally.push(entry)
   }
   assert(await ev('phase==="victory"&&report.home18==='+c+'&&report.first18&&!!(profile.completed&1<<'+c+')'))
   assert(await ev('document.querySelector("#finish h2").innerText===Postroad.stops[journey.chapter][0]'))
   assert(await ev('document.querySelector(".kept18").textContent.includes(db["H0"+(journey.chapter+1)].name)'))
   await p.locator('#finish footer button').filter({hasText:'回城'}).first().click()
   assert.equal(await ev('Homecoming.active'),c===4)
   if(c===4){
    await ev('Homecoming.tick(1)')
    await p.keyboard.press('Escape')
    assert(await ev("atHome()&&!modal&&!Homecoming.active&&profile.completed===31"))
    await ev('Duet.start("couch","mage");prefs.motion=true;Lodge.open()')
    assert.equal(await p.locator('.letters18 section').count(),5)
    await p.click('.letters18 summary')
    await p.click('#replay18')
    await ev('for(let j=0;j<25;j++)Homecoming.tick(.31)')
    assert(await ev('Homecoming.active&&world3D.state.city.people.length===4&&!world3D.state.partner'))
    await ev('for(let j=0;j<10;j++)Homecoming.tick(.31)')
    assert(await ev('!Homecoming.active&&atHome()&&Duet.active()&&saveOK'))
    await ev('Duet.stop();prefs.motion=false')
   }
   await ev('fr(3)')
  }
  assert.equal(tally.length,36)
  assert.equal(tally.filter(a=>a[5]).length,10)
  assert.deepEqual([...new Set(tally.filter(a=>a[3]).map(a=>a[2]))].sort(),[0,1,2,3,4])
  console.log('Campaign 5 chapters, 36 zones, '+tally.filter(t=>t[3]).length+' deliveries, '+tally.filter(t=>t[6]).length+' keepers')
  assert(await ev('profile.completed===31&&profile.visits18===31&&Voyage.validProfile(profile)&&Postroad.uniform()'))
  const courier=await ev('profile.post18[1]^=16;fr(8);(()=>{const r=field.getBoundingClientRect(),{x,z}=Homecoming.courier,p=world3D.project(x,z,.59);return [r.x+p.x*r.width/1200,r.y+p.y*r.width/1200]})()')
  await p.mouse.move(...courier)
  assert.equal(await ev('field.style.cursor'),'pointer')
  await p.mouse.click(...courier)
  assert(await p.locator('dialog.inn8 .letters18[open]').isVisible())
  await p.locator('.post18Go').click()
  await p.waitForFunction(()=>document.querySelector('#chartFocus')?.textContent.includes('送船過淺灘'))
  assert.deepEqual(await ev('[chart.chapter,chart.section,chartRoute(1).size,chart.expanded,Postroad.uniform()]'),[1,3,4,false,false])
  await p.locator('#atlas .destinations .green').click()
  assert(await ev('phase==="fight"&&journey.chapter===1&&Dungeons.size()===4'))
  for(let w=1;w<=4;w++)await ev((w>1?'take();':'')+'visit()')
  assert(await ev('Postroad.uniform()&&!Longway.inspect({post18:[1,0,0,0,0]})'))
  await ev('Town.back(true);fr(3)')
  console.log('PASS: preview a missing stamp, replay a short route, keep all 31 on return')
  await ev('saveGame()')
  const check=await ev(`(()=>{
   const events=[]
   for(const id of ['H01','H02','H03','H04','H05']){
    if(!Voyage.stock().includes(id))throw Error('Missing '+id)
    Outfit.open(id);Outfit.quick();leave()
    const arch=makeArchive()
    if(!inspectArchive(arch))throw Error('archive '+id)
    const bogus=JSON.parse(arch)
    bogus.adventure.profile.completed=0
    if(inspectArchive(JSON.stringify(bogus)))throw Error('unexpected entitlement '+id)
    const picks=inventory.filter(i=>i.id[0]==='H')
    if(picks.length!==1||picks[0].id!==id||!validate({...snapshot(),profile}))throw Error('slot '+id)
    start();Object.assign(hero,toGame(destination()));enterClearing()
    landings=[];mobs=[];remaining=3
    const a=hero.reply18,t=mob(2,hero.x+24,hero.y)
    t.hp=t.max=30000;mobs.push(t)
    const hitMain=()=>hit(t,1,'#eeddcc',0,null,'試招',{main:true})
    const hitSpell=()=>hit(t,1,'#eeddcc',0,skills[0],db[skills[0].i.id].name)
    if(id==='H01')action('Space',{x:1,y:0})
    if(id==='H02'){hitSpell();hitMain()}
    if(id==='H03'){
     const m=mob(2,hero.x+24,hero.y+20)
     mobs.push(m);hit(m,9999);hitMain()
    }
    if(id==='H04')Keepsakes.dodge(hero,true)
    if(id==='H05'){hitMain();hitSpell();hitMain()}
    elapsedFight+=.8;Keepsakes.tick()
    const credit=stageStats.sources[db[id].name]
    if(!Number.isFinite(credit)||credit<=0||a.queue.length)throw Error(id+' effect '+JSON.stringify([a,credit]))
    events.push([id,stageStats.keepsake18,Math.round(credit)])
    phase='victory';Town.back(true)
   }
   return events
  })()`)
  assert.equal(check.length,5)
  console.log('Keepsake fixtures (id, procs, damage)',check)
  await ev('saveGame()')
  await open()
  await ev('Duet.start("couch","warrior");openModal("atlas");foldChart(true)')
  await p.locator('select[aria-label="路線"]').selectOption('3')
  await p.locator('select[aria-label="路線變化"]').selectOption('2')
  const plan=await ev('Longway.previewRoute(chart.chapter,chartRoute(chart.chapter))')
  await p.locator('#journeyMap').focus();await p.keyboard.press('ArrowLeft')
  assert(await ev('document.getElementById("routeHint").textContent.includes("逆風郵鯨")'))
  await p.getByText('啟航 · 12 區',{exact:true}).click()
  const itinerary=await ev('run.tour18.stops')
  assert.deepEqual(itinerary,plan.stops)
  assert.equal(await ev('journey.seed'),plan.seed)
  await ev('openModal("atlas")')
  await p.click('.turnRealm')
  assert(await ev('chart.ocean18&&document.getElementById("chartFocus").textContent.includes("1–2")'))
  await p.click('.turnRealm')
  assert(await ev('!chart.ocean18'))
  await ev('leave()')
  assert.equal(itinerary[0],itinerary.at(-1));assert.equal(new Set(itinerary).size,5)
  const ids=[]
  for(let w=1;w<=12;w++){
   if(w!==1)await ev('take()')
   if(w===5)await interrupt(itinerary[2],true)
   if(w===12){
    const stamp=await ev(`(()=>{
     hero.inv=120;Object.assign(hero,toGame(destination()))
     for(let i=0;i<700&&!Postwhale.mail();i++)fr(1)
     const h=Postwhale.mail()
     if(!h||!h.stamps18.length||bossName()!==Postwhale.title)throw Error('missing postmark')
     const pos=h.stamps18[0]
     fr(14);FieldTools.save()
     return [pos.x,pos.y,h.t,h.m.uid]
    })()`)
    await open()
    assert.deepEqual(await ev(`(()=>{const h=Postwhale.mail(),p=h?.stamps18[0]
     return [wave,modal,bossName(),p?.x,p?.y,h?.t,h?.m.uid]})()`),[12,'recover','逆風郵鯨',...stamp])
    await p.click('#recoverGo')
    const echoes=await ev(`(()=>{
     const h=Postwhale.mail(),m=h.m,here=loc(h)
     Object.assign(hero,h.stamps18[0])
     playMove('C08','SE');Postwhale.step()
     if(Postwhale.mail()||!m.stun||stageStats.senders18!==1)throw Error('missed return')
     Duet.start("couch","warrior");fr(1)
     const ally=Duet.actor()
     if(!ally)throw Error('rejoin')
     Object.assign(hero,here);Object.assign(ally,here)
     m.charge=m.wind=null
     m.enraged=true
     const regions=[]
     for(let j=1;j<=5;j++){
      hazards=[]
      Seasons.tell(m)
      regions.push(hazards[0]?.el)
      hazards=[]
      Seasons.tell(m)
      const letter=Postwhale.mail()
      if(!letter?.stamps18.length)throw Error('second letter')
      letter.t=.35;playMove('A01','S')
      Object.assign(ally,letter.stamps18[0]);ally.dash=0
      Duet.read(32);Duet.tick(1/60);Duet.read(0);Duet.tick(1/60)
      Postwhale.step()
      if(Postwhale.mail()||stageStats.senders18!==3)throw Error('ally missed seal')
     }
     fr(2)
     return [regions,stageStats.returns18]
    })()`)
    assert.deepEqual(echoes,[itinerary.slice(0,5).reverse().map(c=>['flame','surf','spore','ice','solar'][c]),6])
    console.log('PASS: restored an active storm, both players returned mail, echoes in reverse order')
   }
   const entry=await ev('visit()')
   assert.deepEqual(entry.slice(0,2),[itinerary[Math.floor((w-1)/2)],w])
   if(entry[2]===1)assert.equal(entry[4],3)
   ids.push(entry[0])
   if(w===4){
    assert(await ev('(()=>{const x=snapshot();x.run.tour18.stops[2]=77;return !Longway.valid(x)&&!validate(x)})()'))
    await open()
    assert(await ev('phase==="shop"&&wave===5&&Longway.active()&&Longway.valid(snapshot())'))
    await ev('Duet.start("couch","warrior")')
   }
  }
  assert.deepEqual(await ev('[phase,profile.rounds18,profile.marks18,report.tour18.n,report.tour18.gift,Longway.valid(snapshot())]'),['victory',1,12,12,4,true])
  assert(await ev('saveOK&&validate({...snapshot(),profile})'))
  assert.deepEqual(errors,[])
  console.log('PASS: interactive route board, five realms, 12 sends, 3 bosses, checkpoint, malformed route rejection, complete return',ids.join(''))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
