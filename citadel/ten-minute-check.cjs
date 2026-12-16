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
  // A ten-minute input rehearsal. The simulation clock includes time to
  // read, choose and shop. No teleports, forced kills, stat edits, or loot
  // injections. Movement and aim are reconsidered only ~4 times a second.
  for(const role of (process.argv.length>2?process.argv.slice(2):['knight','warrior','mage','ranger','assassin'])){
   const trace=await page.evaluate(({role,seed,slow})=>{
    let rand=seed
    Math.random=()=>{rand=(Math.imul(rand,1664525)+1013904223)>>>0;return rand/4294967296}
    profile=blankSky();home=true;job=role;modal=''
    prefs.selectedChapter=0;prefs.audio=false;prefs.minimal=prefs.tips=true
    reset(false);renderUI()
    const log=[],times={},fps=60,limit=fps*600
    let n=0,move=0,firstStruck=0,lastDodge=-100,lastMagic=-100,failures=0,tries=0,linked=false,imprinted=false
    const now=()=>Math.round(n/fps)
    const read=seconds=>{n=Math.min(limit,n+seconds*fps)}
    const mark=id=>{times[id]??=now()}
    const step=()=>{
     frameStep=1/fps;update(frameStep)
     if(n%10===0&&phase==='fight')FirstSteps.frame(world3D)
     n++
    }
    const nearestWall=walkmap.field()
    const decide=()=>{
     const p=toMetres(hero),m=nearest()[0],d=m?dist(hero,m):Infinity
     const ranged=['mage','ranger'].includes(job)
     const ready=d<(ranged?slow?235:319:slow?99:118)
     const free=m&&clearShot(hero,m,.34)
     let lead=leg.guide||destination()
     if(m&&(leg.active||d<415)){
      if(free)lead=toMetres(m)
      else{
       const t=toMetres(m)
       nearestWall.find(t.x,t.z);lead=nearestWall.steer(p.x,p.z,3)
      }
     }
     stick=!ready||!free?direction(lead.x-p.x,lead.z-p.z):null
     keys.ShiftLeft=!m&&!!firstStruck&&now()-firstStruck>8
     virtualAim=m?direction(m.x-hero.x+(slow?Math.sin(n*.07)*31:0),m.y-hero.y+(slow?Math.cos(n*.07)*31:0),d):null
     if(!firstStruck&&d<135)firstStruck=now()
     touchKeys.KeyJ=!!(ready&&free&&firstStruck&&now()-firstStruck>=2)
     if(!m||!firstStruck||now()-firstStruck<3)return
     const red=hazards.some(x=>exposed(hero,x))||m.wind&&d<96
     if(red&&!hero.dash&&now()-lastDodge>=(slow?12:6)){
      lastDodge=now()
      const a=virtualAim
      action('Space',{x:a.y,y:-a.x,range:150})
     }else if(readyMove()){
      if(!slow&&run.radiance>=maxEnergy&&d<(ranged?234:158))action('KeyR')
      else if(d<288&&now()-lastMagic>=(slow?8:4)){
       const slot=skills.findIndex(s=>s.cd<=0)
       if(slot>=0){action(slot,virtualAim);lastMagic=now()}
      }
     }
    }
    read(slow?39:22)
    while(n<limit&&tries<24){
     if(phase==='victory')break
     if(phase==='lose'){
      failures++
      if(!WayCamp.available())break
      read(18);WayCamp.restore()
     }
     if(phase==='blessing'){mark('blessing');read(23);chooseBoon(run.choices[0])}
     if(phase==='shop'){
      if(!validate({...snapshot(),profile}))throw Error('save at '+wave)
      if(wave===2&&!bought){
       read(14);chooseShop(2);renderUI()
       const b=$('buyLink')
       if(!b||b.disabled)throw Error('no first preview')
       read(8);b.click();clearSelection()
       linked=!!(profile.lessonBits&64);mark('join')
      }
      if(wave===3&&!imprinted){
       read(11);$('openHaul').click();read(10)
       const before=hero.max
       $('inscribe').click()
       imprinted=hero.max===before+20;mark('stamp');clearSelection()
      }
      if(wave===4)read(14)
      if(wave===5){
       if(!run.haul.some(q=>Relics.rare(q)))throw Error('missing boss reward')
       $('openHaul').click();read(8)
       if(!$('relics').querySelector('.wishDetail.golden'))throw Error('wrong focus on boss loot')
       const b=$('inscribe')||$('packLoot')
       if(b&&!b.disabled)b.click()
       else leave()
       clearSelection();mark('rare')
      }
      if(wave===6&&$('tryLesson')&&!currentDetour()){
       $('tryLesson').click()
       if(currentDetour()?.kind!=='trial')throw Error('detour failed')
       mark('pin')
      }
      if(wave===7&&$('tryLesson')){
       $('tryLesson').click();read(7)
       const button=$('recipes').querySelector('[data-recipe="infuse"] .craftAction .green')
       if(!button)throw Error('missed infusion')
       button.click()
       if(!inventory.some(i=>i.infused)||run.crafts!==1)throw Error('no craft')
       clearSelection();mark('craft')
      }
      if(!bought){
       const j=offers.findIndex(id=>!isCut({id})&&vacancy({id,r:0})&&costOf(id)<=gold)
       if(j>=0){chooseShop(j);autoPlace(storeItem);clearSelection()}
      }
      read(slow?41:wave<=4?18:24)
     }
     if(n>=limit)break
     tries++;start()
     if(phase!=='fight')throw Error('stuck in '+phase)
     if(wave===4)mark('bossRoad')
     const from=n
     move=n+fps*(wave===1?4:2)
     while(phase==='fight'&&n<limit){
      if(n-from>fps*150)throw Error('no progress at '+[job,wave,leg.guide?.meters,hero.hp,stageStats.kills].join(' / '))
      if(n>=move&&!clearing){decide();move=n+(slow?24:14)}
      step()
      if(stageStats.damage)mark('firstHit')
      if(stageStats.kills===1&&wave===1&&!times.path){mark('path');move=n+fps*6;stick=null;touchKeys.KeyJ=false}
      if(leg.isBoss)mark('boss')
      if(journey.totems)mark('trial')
     }
     log.push([now(),phase,run.cleared,Math.round(hero.hp),stageStats?.taken])
     if(phase==='shop')mark('shop')
     if(phase==='blessing')mark('blessing')
    }
    return {times,elapsed:now(),phase,failures,cleared:run.cleared,linked,imprinted,bits:profile.lessonBits,log}
   },{role,seed:Number(process.env.SEED||2671),slow:!!process.env.SLOW})
   console.log(role,JSON.stringify(trace))
   assert(trace.linked&&trace.imprinted)
   assert(trace.times.firstHit<60&&trace.times.shop<125)
   assert(trace.cleared>=3&&trace.times.boss<=600)
   if(trace.times.pin&&trace.cleared>=6)assert(trace.times.trial&&trace.times.craft)
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(String(e.stack||e).slice(0,620));process.exitCode=1})

