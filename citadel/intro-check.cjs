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
  const matrix=await page.evaluate(()=>{
   prefs.audio=false;prefs.motion=false
   const cases=[]
   for(const role of Object.keys(guild))for(const n of [0,1,2]){
    profile=blankSky();home=true;modal='';job=role
    Voyage.set(role,n);reset(false);start()
    const first=skills[0].i.id
    const check=(pass,note)=>{if(!pass)throw Error([role,n,first,note].join(' / '))}
    check(capacity()===12&&inventory.length===3&&phase==='fight','starter kit')
    finishWave()
    check(capacity()===16&&offers.length===4&&wave===2&&phase==='shop','market')
    const assist=offers[2],plan=FirstSteps.suggestion({id:assist,uid:-1,r:0,l:1})
    check(plan&&plan.skillItem.id===first&&fits(plan.spot),assist+' should have a legal preview')
    const saved=JSON.stringify(snapshot()),fee=payable(2),balance=gold,starter=JSON.stringify(inventory)
    check(fee<=gold,'affordable')
    chooseShop(2);renderUI()
    check($('buyLink')&&$('card').innerText.includes(plan.description)&&JSON.stringify({...snapshot(),nextId:JSON.parse(saved).nextId})===saved,'preview mutation')
    $('buyLink').click()
    const last=inventory.at(-1)
    check(JSON.stringify(inventory.slice(0,-1))===starter&&last.id===assist&&last.x===plan.spot.x&&last.y===plan.spot.y,'wrong slot')
    check((profile.lessonBits&64)&&gold===balance-fee&&bought===assist,'single purchase')
    undo()
    check(deals[2].classList.contains('firstGem')&&gold===balance&&!bought,'undo lost the preview')
    chooseShop(2);renderUI();$('buyLink').click()
    check(validate({...snapshot(),profile}),'invalid save')
    start()
    check(skills[0].links.includes(assist),'no effect in wave two')
    for(let i=0;i<9;i++)hit(mob(1,hero.x+90,hero.y),1000)
    finishWave();$('openHaul').click();$('inscribe').click();clearSelection()
    check(deals[1].classList.contains('firstGem'),'missing partner hint')
    chooseShop(1)
    const companion=storeItem
    autoPlace(companion)
    const recipe=findCrafts(0,companion).find(e=>!e.reason)
    check(recipe&&recipe.rule.weave,'no legal bond '+JSON.stringify([inventory,findCrafts(0,companion).map(e=>e.reason),companion,gold]))
    performCraft(recipe)
    check(fusion(companion)?.key===recipe.rule.key&&materials.M02===0,'failed to weave')
    undo()
    check(!byId(companion.uid).mate,'cannot undo bond')
    cases.push([role,n,first,assist,plan.description])
   }
   return cases
  })
  console.log(matrix.length,'new starting kits,',new Set(matrix.map(x=>x[3])).size,'support patterns')
  assert.equal(matrix.length,15)
  const results=await page.evaluate(()=>{
   const log=[],ok=(pass,id)=>{if(!pass)throw Error(id);log.push(id)}
   function fresh(n=0){
    profile=blankSky();home=true;job='knight';modal='';prefs.selectedChapter=n
    reset(false);start()
   }
   function takeDrops(){
    for(let i=0;i<9;i++)hit(mob(1,hero.x+90,hero.y),1000)
   }
   function lose(){
    hero.inv=0;attackPlayer({x:hero.x+48,y:hero.y,k:1,cool:0},10000)
   }
   fresh();takeDrops();finishWave()
   ok(run.haul.length===1&&run.haul[0].stamp==='edge','opening reward')
   chooseShop(2);renderUI()
   $('buyLink').click()
   const cost=gold,pack=JSON.stringify(inventory)
   start()
   takeDrops()
   const second=JSON.stringify(Relics.ground.map(o=>o.q)),roll=run.seed
   consumeItem('C01');gold+=15
   lose()
   ok(phase==='lose'&&WayCamp.available()&&!!$('returnToCamp'),'beginner camp')
   loadGame()
   ok(phase==='lose'&&WayCamp.available(),'save on defeat')
   const bad=run.campReturn
   run.campReturn={...bad,wave:3}
   ok(!WayCamp.available(),'refuse unrelated camp')
   run.campReturn=bad
   $('returnToCamp').click()
   ok(wave===2&&phase==='shop'&&run.campUsed&&gold===cost&&run.seed===roll&&JSON.stringify(inventory)===pack&&run.record.length===1&&profile.clears===1&&Relics.balance()===1,'restore exact kit, payment and progress')
   ok(!!inspectArchive(makeArchive()),'portable retry')
   loadGame();start();takeDrops()
   ok(JSON.stringify(Relics.ground.map(o=>o.q))===second,'same rewards')
   finishWave()
   ok(profile.clears===2&&Relics.balance()===3&&run.haul.length===3&&$('openHaul').classList.contains('firstAward'),'second shelf')
   const oldHp=hero.max
   $('openHaul').click()
   ok(modal==='relics'&&!!$('inscribe'),'find matching weapon')
   $('inscribe').click();clearSelection()
   ok(hero.max===oldHp+20&&run.haul.length===2&&$('recap').innerText.indexOf('同款武器')===-1,'claim life affix once')
   start();lose();loadGame()
   ok(!WayCamp.available()&&!$('returnToCamp'),'one retry per outing')
   fresh();lose()
   ok(!WayCamp.available(),'no rewind on wave one')
   fresh(3)
   for(let i=0;i<3;i++){takeDrops();finishWave();start()}
   lose()
   ok(!!$('returnToCamp')&&wave===4,'boss camp')
   $('returnToCamp').click();start();takeDrops();finishWave()
   ok(phase==='blessing'&&wave===5,'after boss')
   chooseBoon(run.choices[0]);start();lose()
   ok(!WayCamp.available()&&!$('returnToCamp'),'no second rewind past first boss')
   fresh()
   for(let i=0;i<6;i++){
    takeDrops();finishWave()
    if(phase==='blessing')chooseBoon(run.choices[0])
    if(i<5)start()
   }
   // Returning with low life and no potion recommends brewing. Leaving
   // preview must not take herbs. Starting at low health uses one dose.
   consumeItem('C01');materials.M03=2;materials.M01=3;hero.hp=21;prepareLife();renderUI()
   ok($('tryLesson')?.textContent.includes('紅莓藥水'),'prefer usable supplies')
   $('tryLesson').click()
   ok($('recipes').firstElementChild.dataset.recipe==='brew'&&materials.M03===2,'preview potion first')
   leave()
   ok(materials.M03===2&&!active('C01'),'leave without payment')
   $('tryLesson').click()
   $('recipes').querySelector('[data-recipe="brew"] .craftAction .green').click()
   ok(materials.M03===0&&active('C01'),'brew into pack')
   clearSelection();start()
   ok(hero.potion&&hero.hp===56&&!active('C01')&&stageStats.healed===35,'heal at departure')
   takeDrops();finishWave();start();lose();loadGame()
   ok(wave===8&&WayCamp.available(),'second boss camp')
   WayCamp.restore();start();takeDrops();finishWave();chooseBoon(run.choices[0])
   ok(profile.clears===8&&wave===9,'second boss')
   // Starting another expedition after graduation must not re-arm a retry.
   home=true;reset(false);start();takeDrops();finishWave();start();lose()
   ok(!WayCamp.available()&&!$('returnToCamp'),'graduate')
   return log
  })
  console.log(results.join(' · '))
  // Stress the optional move set with the longest visible row of spells
  // and both supplies. Measure the actual scaled buttons including portrait.
  await page.evaluate(()=>{
   prefs.touchBar='auto';prefs.tips=prefs.minimal=true
   touchMode=()=>true;profile=blankSky();job='knight';home=true;reset(false);start()
   inventory.push(make('C02'),make('C04'))
   skills=Array.from({length:7},()=>({...skills[0]}))
  })
  for(const [width,height] of [[390,844],[320,568],[844,390],[1024,768]]){
   await page.setViewportSize({width,height})
   await page.evaluate(()=>{onresize();renderUI()})
   for(const level of [0,2,3,4]){
    await page.evaluate(n=>{profile.clears=n;prefs.touchBar='auto';renderUI();restStick()},level)
    for(let pass=0;pass<2;pass++){
     const measured=await page.evaluate(handle=>{
      const show=el=>el.getClientRects().length
      const els=[...document.querySelectorAll('#fightButtons button,#spells button,#joystick')].filter(show)
      const name=el=>el.id||el.dataset.key||el.dataset.number||el.className
      const issues=[],bounds=els.map(el=>el.getBoundingClientRect())
      for(const [i,b] of bounds.entries()){
       if(b.left<0||b.top<0||b.right>innerWidth||b.bottom>innerHeight)issues.push('offscreen '+name(els[i]))
       for(let j=0;j<i;j++){
        const a=bounds[j],dx=Math.min(a.right,b.right)-Math.max(a.left,b.left),dy=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)
        if(dx>1&&dy>1)issues.push(name(els[i])+'/'+name(els[j])+' '+Math.round(dx)+'x'+Math.round(dy))
       }
      }
      const count=els.filter(el=>el.dataset.key).length
      $('techniques').click()
      return {issues,count}
     })
     const full=level===4?!pass:!!pass
     assert.equal(measured.count,full?7:level<2?2:3)
     assert.deepEqual(measured.issues,[],width+'px level '+level+' expanded '+full+' '+JSON.stringify(measured.issues))
    }
   }
  }
  console.log('Verified 32 combat touch layouts')
  // Reload real saved departure states. Keep steering independent of walking
  // and verify a direction change cannot turn an already-resolved strike.
  const replay=await page.evaluate(()=>{
   profile=blankSky();job='knight';home=true;modal='';reset(false);start()
   loadGame();FirstSteps.frame(world3D)
   const ready=$('lesson').textContent
   start()
   touchKeys.KeyJ=true
   comboHit(direction(1,0));steerAttack(direction(0,-1))
   const turn=anim.aim.y===-1&&anim.dir===facing(0,-1)
   eventAt('slash_hit')
   steerAttack(direction(-1,0))
   const locked=anim.aim.y===-1&&anim.committed
   touchKeys.KeyJ=false
   finishWave()
   start();loadGame();FirstSteps.frame(world3D)
   const market=$('lesson').textContent
   showBag(true)
   const hidden=$('lesson').hidden
   return {ready,market,turn,locked,hidden}
  })
  assert.match(replay.ready,/第 1 波/)
  assert.match(replay.market,/第 2 波/)
  assert(replay.hidden&&replay.turn&&replay.locked,JSON.stringify(replay))
  console.log('Verified field and market resume, attack wind-up and contact lock')
  // The first purchase should never cover the next action, even on the
  // smallest portrait screen or with a live gem demonstration in the card.
  for(const [width,height] of [[1280,720],[390,844],[320,568],[844,390]]){
   await page.setViewportSize({width,height})
   const plan=await page.evaluate(()=>{
    onresize();prefs.tips=prefs.minimal=true;prefs.motion=false
    function market(role){
     home=true;profile=blankSky();job=role;modal=''
     Voyage.set(role,0);reset(false);start();finishWave()
    }
    function check(note){
     const rect=el=>el.getBoundingClientRect()
     const tip=rect($('toast'))
     if(!tip.width||tip.left<0||tip.right>innerWidth||tip.top<0||tip.bottom>innerHeight)throw Error(note+' toast bounds')
     for(const el of document.querySelectorAll('#card,#workbench,#recap,#returnCamp,#go,#head,#help')){
      if(getComputedStyle(el).visibility==='hidden')continue
      const r=rect(el)
      if(Math.min(tip.right,r.right)>Math.max(tip.left,r.left)&&Math.min(tip.bottom,r.bottom)>Math.max(tip.top,r.top))throw Error(note+' hides '+el.id)
     }
     const card=$('card'),demo=card.querySelector('.demoView')
     if(card.hidden)return
     const footer=rect(card.querySelector('footer:last-child'))
     if(footer.bottom>rect(card).bottom+1||demo&&footer.top<rect(demo).bottom)throw Error(note+' obscured controls')
    }
    for(const role of Object.keys(guild)){
     market(role)
     chooseShop(2);renderUI();$('buyLink').click();check(role+' linked')
     undo();check(role+' undo')
     chooseShop(0);renderUI();$('card').querySelector('button.green').click();check(role+' auto')
    }
    market('knight')
    for(const id of Object.keys(cuts)){
     offers[2]=id;chooseShop(2);renderUI()
     say('棋盤沒有合適的空位，請先整理')
     check(id)
    }
    market('knight')
    const {x,y}=FirstSteps.suggestion({id:offers[2],uid:-1,r:0,l:1}).spot
    return {x,y,id:offers[2],balance:gold,fee:payable(2)}
   })
   // Drag with a captured pointer rather than calling commitPlacement.
   const slot=page.locator('.deal').nth(2),bag=await page.locator('#bag').boundingBox()
   await slot.hover()
   await page.mouse.down()
   await page.mouse.move(bag.x+bag.width*(plan.x+.5)/8,bag.y+bag.height*(plan.y+.5)/7,{steps:3})
   const hint=await page.locator('#hint').boundingBox()
   const bench=await page.locator('#workbench').boundingBox()
   assert(hint&&hint.y>=0&&hint.y+hint.height<=bench.y,width+'px drag preview')
   await page.mouse.up()
   assert.deepEqual(await page.evaluate(()=>[bought,gold,at(selected.x,selected.y)?.id]),[plan.id,plan.balance-plan.fee,plan.id])
   await page.locator('#undo').click()
   assert(await page.evaluate(before=>!bought&&before===gold,plan.balance))
  }
  console.log('Verified first shop, drag and undo, purchase feedback and gem previews on 4 screens')
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(String(e.stack||e).slice(0,620));process.exitCode=1})

