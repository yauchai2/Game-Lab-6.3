'use strict'
// Finish enemies explicitly to exercise map continuity, activities and
// settlement. This fixture does not measure player difficulty or duration.
const pw=require('playwright'),assert=require('node:assert/strict'),path=require('node:path')
const {pathToFileURL}=require('node:url')

function fixtures(){
 prefs.audio=prefs.motion=false
 window.must=(ok,msg)=>{if(!ok)throw Error(msg+' at '+[phase,journey.chapter,wave,modal,leg?.post18?.kind])}
 window.launch=(c,m,voyage)=>{
  if(Duet.mode)Duet.stop()
  pausedJourney=null;profile=blankSky();profile.completed=31;profile.clears=36;profile.routes={}
  profile.routes[c]=Dungeons.restore(c,{mode:m})
  prefs.selectedChapter=c;job='ranger';home=true;modal='';reset(false)
  if(voyage)Longway.embark(c,profile.routes[c],82971)
  else beginChapter(c)
 }
 window.takeTurn=()=>{
  if(phase==='blessing')chooseBoon(run.choices[0])
  must(phase==='shop'&&!modal,'suspect camp')
  const old=loc(hero)
  bagOpen=true;chooseShop(0)
  if(storeItem)autoPlace(storeItem)
  if(!bought&&storeItem){
   const slot=stash.indexOf(null)
   if(slot>=0)commitPlacement(storeItem,null,slot)
  }
  modal='';bagOpen=false;resetChoice();start()
  must(dist(old,hero)<.02&&!leg.active,'warped before leaving')
  const here=toMetres(hero),d=walkmap.way.length(here.x,here.z)
  must(d>0&&d<89,'unreachable or unexpected journey '+d)
  return d
 }
 window.centre=()=>{
  must(phase==='fight','expected fight')
  Object.assign(hero,toGame(destination()));hero.inv=80
  if(!leg.active)enterClearing()
  for(let i=0;i<4;i++)update(1/60)
 }
 window.releaseRoom=()=>{
  mobs=[];landings=[];hazards=[];droplets=[];remaining=0;finishWave()
  must(saveOK&&validate({...snapshot(),profile}),'invalid snapshot')
 }
 window.closing=()=>{
  const n=Dungeons.size()
  for(let i=1;i<=n;i++){
   if(i>1){
    if(phase==='blessing')chooseBoon(run.choices[0])
    must(phase==='shop','no choice')
    bagOpen=false;resetChoice();start()
   }
   centre();releaseRoom()
  }
  must(phase==='victory','finish')
 }
 window.sendLetter=()=>{
  const q=leg.post18
  if(q.boat){
   for(let i=0;i<270&&!q.done;i++){
    Object.assign(hero,q.boat)
    if(Duet.actor())Object.assign(Duet.actor(),q.boat)
    Postroad.step(1/60)
   }
  }else for(const p of q.spots){
   Object.assign(hero,loc(p))
   if(q.kind===4)playMove('C08','SE')
   Postroad.step(1/60)
   if(q.kind===0)for(let i=0;i<39;i++)Postroad.step(1/60)
  }
  must(q.done,'incomplete delivery')
  Object.assign(hero,toGame(destination()))
 }
 window.stamp=()=>[wave,stageNumber(),journey.seed,run.return18,profile.returnBest18,profile.amber,leg?.post18?.kind,hero.x,hero.y]
}
function circuit([c,mode]){
 launch(c,mode===3?2:mode,mode===3);closing()
 const n=Dungeons.size(),count=run.postCount18||0,post=JSON.stringify(profile.post18),amber=profile.amber
 const held=inventory.map(p=>p.uid).join()
 endless()
 must(phase==='shop'&&run.return18===0&&offers.length===4&&inventory.map(p=>p.uid).join()===held,'lost gear')
 let longest=0,last=n
 const types=new Set()
 for(let k=1;k<=2*n+1;k++){
  longest=Math.max(longest,takeTurn())
  const z=stageNumber()
  must(Math.abs(z-last)===1,'skipped a neighbour');last=z
  centre()
  const event=leg.post18
  must(event?.spots.length&&event.spots.every(p=>!Dungeons.out(p.x,p.y)),'missing site')
  if(k<=5)types.add(event.kind)
  if(k!==6)sendLetter()
  releaseRoom()
  const done=k-(k>=6?1:0)
  must(run.return18===done&&profile.returnBest18===k,'counter')
  must((run.postCount18||0)===count&&JSON.stringify(profile.post18)===post,'campaign progress altered')
  must(profile.amber===amber+Math.floor(done/3),'repeated payout')
 }
 must(types.size===5,'five interactions')
 return [c,mode,2*n+1,longest]
}
;(async()=>{
 const b=await(process.env.WK?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  const p=await b.newPage({viewport:{width:1366,height:768}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  const url=process.env.URL||pathToFileURL(path.join(__dirname,'index.html')).href
  await p.addInitScript(()=>{
   const raf=requestAnimationFrame
   window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn)
   let s=12083
   Math.random=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)
  })
  const ev=t=>p.evaluate(t)
  async function open(){
   await p.goto(url)
   if(await p.locator('#venture').count())await p.click('#venture')
   await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero&&!document.querySelector("#arrival")')
   await ev(fixtures)
  }
  await open()
  const rows=[]
  for(let c=0;c<5;c++)for(const m of [0,1,2,3]){
   if(m===3&&c!==2)continue
   if(!process.env.FULL&&!(c===0&&m===0||c===3&&m===1||c===4&&m===2||m===3))continue
   rows.push(await p.evaluate(circuit,[c,m]))
  }
  console.log('Routes, transitions, maximum distance',rows.length,rows.reduce((n,q)=>n+q[2],0),Math.max(...rows.map(q=>q[3])).toFixed(1))
  await ev('launch(1,2,true);closing()')
  await p.getByRole('button',{name:'無盡模式'}).click()
  await ev('Duet.start("couch","mage");takeTurn();centre();sendLetter();releaseRoom();takeTurn();centre();sendLetter();releaseRoom();takeTurn();centre()')
  await p.keyboard.press('m')
  await p.waitForFunction(()=>document.getElementById('chartFocus')?.textContent.includes('無盡 3'))
  await p.keyboard.press('Escape')
  const saved=await ev(()=>{
   sendLetter();FieldTools.save()
   must(JSON.parse(localStorage.getItem(storageKey)).live,'no live checkpoint')
   return stamp()
  })
  await open()
  assert.equal(await ev('modal'),'recover')
  assert.deepEqual(await ev('stamp()'),saved)
  await p.click('#recoverGo')
  assert(await ev('!Duet.active()&&Duet.start("couch","mage")&&!!leg.post18.done'))
  await ev('releaseRoom()')
  assert.deepEqual(await ev('[run.return18,profile.returnBest18,profile.amber,run.tour18.leg]'),[3,3,saved[5]+1,5])
  await open()
  assert.deepEqual(await ev('[phase,run.return18,profile.returnBest18,profile.amber]'),['shop',3,3,saved[5]+1])
  assert(await ev(()=>{
   const s={...snapshot(),profile}
   return [-1,4,1.5,'3'].every(return18=>!validate({...s,run:{...s.run,return18}}))
  }))
  const result=await ev(()=>{
   takeTurn();centre()
   const before=run.tour18.stops.join(',')
   loseEncounter({k:4,type:10},false,false,null,'S')
   must(phase==='lose'&&saveOK,'failed result')
   must(Longway.retry(),'failed retry')
   return [before===run.tour18.stops.join(','),wave,journey.seed,run.return18==null]
  })
  assert.deepEqual(result,[true,1,82971,true])
  // Continuing straight from the last chapter must not lose the story
  // ending. Also ensure a suspended run cannot replay it on every return.
  for(const lose of [false,true]){
   await ev('launch(4,0,false);profile.completed=15;closing()')
   assert(await ev('report.first18&&profile.completed===31'))
   await p.getByRole('button',{name:'無盡模式'}).click()
   assert(await ev('profile.lastLetter18&&Dungeons.label()==="無盡 1 區"&&Dungeons.label(report.wave)==="第 10 區"'))
   await open()
   await ev('takeTurn();centre();sendLetter();releaseRoom();takeTurn();centre()')
   if(lose){
    await ev("loseEncounter({k:4,type:10},false,false,null,'S')")
    await p.locator('#finish footer button').filter({hasText:'回城'}).click()
   }else{
    await ev("openModal('returnTrip')")
    await p.click('#confirmReturn')
   }
   assert(await ev('atHome()&&Homecoming.active&&!profile.lastLetter18&&saveOK'))
   await p.keyboard.press('Escape')
   await open()
   assert(await ev('atHome()&&!Homecoming.active&&!profile.lastLetter18'))
   if(!lose){
    assert(await ev('pausedJourney&&Dungeons.label(pausedJourney.wave,pausedJourney)==="無盡 2 區"'))
    await ev('resumeTrip()')
    await p.click('#recoverGo')
    await ev("openModal('returnTrip')")
    await p.click('#confirmReturn')
    assert(await ev('atHome()&&!Homecoming.active&&saveOK'))
   }
  }
  assert.deepEqual(errors,[])
  console.log('PASS: endless delivery, maps, reload, rejoin, payout, loss and same-seed replay')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
