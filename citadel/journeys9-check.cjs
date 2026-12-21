const pw=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await(process.env.WK?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  for(const touch of [false,true]){
   const page=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:720},hasTouch:touch,isMobile:touch})
   page.setDefaultTimeout(90000)
   const errors=[]
   page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
   const ask=s=>page.evaluate(s),shot=name=>process.env.SHOTS?page.screenshot({path:path.join(process.env.SHOTS,name+(touch?'M':'D')+'.png')}):null
   const click=async s=>{console.log(s);await page.locator(s).first().click({timeout:60000})}
   await page.addInitScript(()=>{const raf=requestAnimationFrame;window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn)})
   await page.goto(process.env.URL||pathToFileURL(path.resolve(__dirname,'index.html')).href)
   await page.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero')
   await ask("prefs.motion=false;prefs.audio=false;paintField()")
   await page.keyboard.press("Shift+h")
   assert.equal(await page.locator('.school9').count(),2)
   await shot('paths')
   await click('#moreSchools')
   assert.equal(await page.locator('.school9').count(),5)
   await click('.school9[data-school="3"]')
   await click('#moreSchools')
   assert.equal(await ask("document.querySelector('.school9[aria-pressed=true]').dataset.school"),"3")
   await click('.road9 .green')
   assert.equal(await ask('Schools.at()'),3)
   await ask('start();finishWave();start();finishWave();bagOpen=true;renderUI();paintField()')
   assert.equal(await ask('hero.school.id'),'knight3')
   await click('#meetOnTrail')
   await shot('chance')
   assert.ok(await ask("document.querySelectorAll('.encounter .choices button').length>0&&[...document.querySelectorAll('.encounter .choices button')].every(el=>el.scrollWidth<=el.clientWidth+2)"))
   await click('.encounter .choices button')
   assert.ok(await ask("run.road9.wave===3&&Road.event()===-1&&validate(snapshot())"))
   assert.ok(await ask('!document.querySelector("dialog[open]")'))
   await ask('saveGame()')
   await page.reload()
   await page.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero')
   assert.ok(await ask("phase==='shop'&&wave===3&&run.road9?.wave===3&&Road.event()===-1"))
   const checks=await ask(`(()=>{
    const results=[]
    renderUI=saveGame=saveSettings=()=>{}
    for(let j=0;j<7;j++){
     profile=blankSky();home=true;job='knight';modal='';prefs.selectedChapter=0
     Voyage.set(job,0);reset(false,0);start();finishWave();start();finishWave()
     run.lastShelves=[['C02','C03','C04','C07'].filter(id=>db[id])]
     run.skipped15=run.lastShelves[0].slice(0,3).map(id=>({id,grade:3,myth:0}))
     stash[0]=make('A01');for(const id of (j===1?['C01']:j===3?['C07']:[])){
      if(active(id))continue
      const item=make(id),pos=vacancy(item)
      if(!pos)throw Error('test setup '+id)
      inventory.push(Object.assign(item,pos))
     }
     for(journey.seed=1;journey.seed<=500&&Road.event()!==j;journey.seed++){}
     const l=handPiece().l
     if(!Road.take(j,0)||Road.take(j,0)||Road.event()!==-1)throw Error('encounter '+j)
     if(![handPiece().l===l+1,run.friend9,Road.activeRoad(2),!active('C07'),run.hunt9==='W',run.skipped15.some(v=>v.id===offers[3])&&run.roll11[3].id===offers[3]&&run.roll11[3].grade===3,owned().some(support)][j])throw Error('outcome '+j)
    }
    for(const k of Object.keys(Schools.list))for(let n=0;n<5;n++){
     profile=blankSky();home=true;job=k;modal='';prefs.selectedChapter=0;profile.schools9={[k]:n}
     Voyage.set(k,0);reset(false,0);start()
     if(hero.school.id!==k+n)throw Error(k+n+' wrong path')
     Object.assign(hero,toGame(destination()));enterClearing()
     remaining=0;landings=[];mobs=[];hazards=[]
     for(let j=0;j<3;j++){
      const m=mob(2,hero.x+38+j*16,hero.y)
      m.practice=true;m.hp=m.max=1e6;mobs.push(m)
     }
     hero.rollStart=loc(hero)
     Schools.roll();Schools.cast()
     for(let j=0;j<6;j++){Schools.attack({main:true,heavy:j===4},mobs[0]);for(let i=0;i<8;i++)update(.025)}
     for(let i=0;i<155;i++)update(.025)
     if(!Number.isFinite(stageStats.damage)||!stageStats.damage&&!(hero.school.wall||hero.shield||hero.school.id==='knight4'))throw Error(k+n+' effect missing')
     results.push([k,n,stageStats.damage])
    }
    return results
   })()`)
   assert.equal(checks.length,25)
   console.log('25 effects verified',touch?'touch':'desktop')
   assert.deepEqual(errors,[]);await page.close()
  }
 }finally{await browser.close()}
})().then(()=>process.exit(0)).catch(e=>{console.error(e);process.exit(1)})
