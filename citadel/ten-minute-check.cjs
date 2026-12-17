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
  // read, collect, return and upgrade. No teleports, forced kills, stat edits, or loot
  // injections. Movement and aim are reconsidered only ~4 times a second.
  for(const role of (process.argv.length>2?process.argv.slice(2):['knight','warrior','mage','ranger','assassin'])){
   const trace=await page.evaluate(({role,seed,slow})=>{
    let rand=seed
    Math.random=()=>{rand=(Math.imul(rand,1664525)+1013904223)>>>0;return rand/4294967296}
    profile=blankSky();home=true;job=role;modal=''
    prefs.selectedChapter=0;prefs.audio=false;prefs.minimal=prefs.tips=true
    reset(false);renderUI()
    const log=[],times={},fps=60,limit=fps*600
    let n=0,move=0,firstStruck=0,lastDodge=-100,lastMagic=-100,failures=0,tries=0,linked=false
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
      if(!TrailUI.active()||!validate({...snapshot(),profile}))throw Error('no field choice at '+wave)
      const drops=[...document.querySelectorAll('#finds .fieldDrop')]
      if(drops.length!==4||$('finds').hidden||Pouch.visible())throw Error('expected four drops')
      const coins=profile.wallet
      // Read the first linked support, then favour compatible gear.
      const j=wave===2?2:offers.findIndex((id,k)=>{
       const p=TrailUI.plan(k)
       return p.host||p.link||p.q
      })
      const i=Math.max(0,j)
      read(slow?24:13)
      drops[i].click()
      if(bought||!document.querySelector('.takeDrop'))throw Error('no preview at '+wave)
      read(slow?16:9)
      document.querySelector('.takeDrop').click()
      if(!bought||bought!==offers[i]||profile.wallet!==coins||bagOpen)throw Error('could not collect '+offers[i])
      if(wave===2){
       linked=!!(profile.lessonBits&64)&&inventory.some(i=>inventory.some(o=>supports(i,o)))
       mark('join')
      }
      read(slow?8:5)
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
     if(phase==='shop')mark('loot')
     if(phase==='blessing')mark('blessing')
    }
    const cleared=run.cleared,endedAs=phase
    let improved=false,restarted=false
    if(phase==='victory'){
     mark('return');read(slow?26:14)
     if(!profile.completed||profile.vault.length!==1)throw Error('missing first boss reward')
     $('finish').querySelector('button.green').click()
     if(!atHome())throw Error('return to town')
     read(slow?34:18);Spring.open()
     const workshop=$('relics')
     const engrave=[...workshop.querySelectorAll('button')].find(b=>b.innerText==='強化')
     if(!engrave)throw Error('upgrade unavailable')
     engrave.click()
     const plus=workshop.querySelector('.forgeActions button.green')
     const wallet=profile.wallet
     if(!plus||plus.disabled)throw Error('cannot afford first upgrade '+wallet)
     read(slow?28:15);plus.click()
     improved=profile.vault[0].plus===1&&profile.wallet===wallet-50
     mark('upgrade');leave();read(slow?19:9)
     start();restarted=phase==='fight'&&wave===1
     mark('nextTrip')
    }
    return {times,elapsed:now(),phase:endedAs,failures,cleared,linked,improved,restarted,bits:profile.lessonBits,log}
   },{role,seed:Number(process.env.SEED||2671),slow:!!process.env.SLOW})
   console.log(role,JSON.stringify(trace))
   assert(trace.linked&&trace.times.firstHit<60&&trace.times.loot<125)
   assert(trace.cleared>=3&&trace.times.boss<=600)
   if(!process.env.SLOW)assert(trace.cleared===4&&trace.improved&&trace.restarted&&trace.times.nextTrip<600)
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(String(e.stack||e).slice(0,620));process.exitCode=1})

