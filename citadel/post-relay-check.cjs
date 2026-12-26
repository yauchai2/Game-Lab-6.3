'use strict'
const pw=require('playwright'),assert=require('node:assert/strict'),path=require('node:path')
const {pathToFileURL}=require('node:url')

function tools(){
 prefs.audio=prefs.motion=false
 prefs.tips=prefs.minimal=true
 window.must=(ok,msg)=>{if(!ok)throw Error(msg+' at '+[phase,journey.chapter,wave,modal])}
 window.begin=(c,tour=true)=>{
  if(Duet.mode)Duet.stop()
  pausedJourney=null;profile=blankSky();profile.completed=31;profile.clears=36;profile.routes={}
  profile.routes[c]=Dungeons.restore(c,{mode:tour?2:0})
  prefs.selectedChapter=c;job='ranger';home=true;modal='';reset(false)
  if(tour)Longway.embark(c,profile.routes[c],82971)
  else beginChapter(c)
 }
 window.arrive=()=>{
  Object.assign(hero,toGame(destination()));hero.inv=80
  if(!leg.active)enterClearing()
  for(let i=0;i<23;i++)update(1/60)
  world3D.snap=true;frameStep=.09;paintField()
  return leg.post18
 }
 window.send=()=>{
  const q=leg.post18
  if(q.boat){
   for(let i=0;i<274&&!q.done;i++){Object.assign(hero,loc(q.boat));Postroad.step(1/60)}
  }else for(const p of q.spots){
   Object.assign(hero,loc(p))
   if(q.kind===4)playMove('C08','SE')
   Postroad.step(1/60)
   if(q.kind===0)for(let i=0;i<41;i++)Postroad.step(1/60)
  }
  must(q.done,'missing delivery')
 }
 window.proceed=()=>{
  mobs=[];landings=[];hazards=[];droplets=[];remaining=0;finishWave()
  if(phase==='blessing')chooseBoon(run.choices[0])
  if(phase==='shop'){bagOpen=false;resetChoice();start()}
  must(saveOK,'unable to save')
 }
 window.checkRelay=(c,team)=>{
  const q=leg.post18,r=q.relay
  must(r&&r.kind===c&&!r.sent,'missing letter')
  must(!Dungeons.out(r.x,r.y)&&walkmap.canWalk(r.x/METRE,r.y/METRE,.55),'unreachable reply')
  must(q.spots.every(o=>dist(o,r)>=137),'obscured')
  if(team)must(Duet.start('couch','mage'),'unable to invite')
  const a=team?Duet.actor():hero
  Object.assign(a,loc(r))
  a.roll=0;playMove('A01','SE')
  const pins=[]
  for(let i=0;i<30&&pins.length<3;i++){
   const p={x:r.x+Math.sin(i*1.12)*75,y:r.y+Math.cos(i*1.12)*75}
   if(walkmap.canWalk(p.x/METRE,p.y/METRE,.46)&&clearShot(r,p,.12)&&pins.every(m=>clearShot(m,p,.12)&&dist(m,p)>9)){
    pins.push(Object.assign(mob(1,p.x,p.y),{hp:999,max:999}))
   }
  }
  must(pins.length===3,'insufficient paths')
  mobs=pins.slice();landings=[]
  hazards=[{...loc(r),r:35},{...loc(r),r:31,start:loc(r),end:loc(r)},{x:r.x+540,y:r.y,r:75}]
  Postroad.step(1/60)
  must(!r.sent,'triggered without a roll')
  hero.chill=.4;hero.dash=1;hero.shield=0
  if(team)a.roll=.13
  else playMove('C08','NE')
  Postroad.step(1/60)
  must(r.sent>0&&stageStats.relay18.by===(team?2:1),'wrong sender')
  if(c===0)must(pins.every(m=>m.stun>.3),'pollen')
  if(c===1)must(pins.every(m=>m.wet>1)&&hazards.length===2&&!!hazards[0].start,'unsafe wave')
  if(c===2)must(pins.every(m=>m.hp<999),'broken chain')
  if(c===3)must(hero.shield>=23&&!hero.chill&&(!team||a.ward>0),'hearth')
  if(c===4)must(pins.every(m=>m.breakUntil>elapsedFight)&&!hero.dash,'no opening')
  const time=r.sent,health=pins.map(m=>m.hp)
  for(let i=0;i<5;i++)Postroad.step(1/60)
  must(r.sent===time&&pins.every((m,i)=>health[i]===m.hp),'double claim')
  hazards=[];FieldTools.save()
  must(saveOK&&JSON.parse(localStorage.getItem(storageKey)).live,'save')
 }
}
;(async()=>{
 const b=await(process.env.WK?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  const p=await b.newPage({viewport:{width:1366,height:768}})
  const errors=[];p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{
   const raf=requestAnimationFrame
   window.requestAnimationFrame=f=>f.name==='loop'?0:raf(f)
  })
  const ev=s=>p.evaluate(s)
  const url=process.env.URL||pathToFileURL(path.join(__dirname,'index.html')).href
  async function open(){
   await p.goto(url)
   if(await p.locator('#venture').count())await p.click('#venture')
   await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero&&!document.querySelector("#arrival")')
   await p.evaluate(tools)
  }
  await open()
  await ev('begin(0);arrive();proceed();must(!arrive().relay,"unearned")')
  for(const c of [0,1,2,3,4])for(const pair of [true,false]){
   await p.evaluate(([c,pair])=>{
    begin(c);must(!arrive().relay,'gift on first wave');send();proceed();arrive();checkRelay(c,pair)
   },[c,pair])
  }
  await open()
  assert.deepEqual(await ev('[modal,wave,leg.post18?.relay?.by,stageStats?.relay18?.kind]'),['recover',2,1,4])
  await p.click('#recoverGo')
  await ev('playMove("C08","NE");const sent=leg.post18.relay.sent;Postroad.step(1/60);must(leg.post18.relay.sent===sent,"regift after reload")')
  const result=await ev(`(()=>{
   begin(1,false);const start=arrive()
   must(!start.relay,'ordinary chapter')
   Object.assign(hero,loc(start.boat))
   Postroad.step(.03)
   // Delay first contact beyond the former eight-second expiry.
   start.age=19
   const labels=[],fill=ctx.fillText
   ctx.fillText=function(s,...a){labels.push(s);return fill.call(this,s,...a)}
   try{
    world3D.snap=true;frameStep=.08;paintField()
    const aided=labels.includes('伴船同行')
    labels.length=0;prefs.tips=false;paintField()
    const hidden=!labels.includes('伴船同行')
    prefs.tips=true
    send();proceed();must(!arrive().relay,'ordinary route changed')
    return [aided,hidden]
   }finally{ctx.fillText=fill}
  })()`)
  assert.deepEqual(result,[true,true])
  await ev(`begin(3,false);const fire=arrive()
   must(Duet.start('couch','warrior'),'fire partner')
   const peer=Duet.actor()
   Object.assign(hero,toGame(destination()));Object.assign(peer,loc(fire.spots[0]))
   Postroad.step(.02);must(fire.coal===2,'wrong fire holder')
   Object.assign(peer,toGame(destination()));Postroad.step(.02)
   must(fire.coal===3,'relay missing')
   Object.assign(hero,loc(fire.spots[1]));Postroad.step(.02)
   must(fire.done&&stageStats.site18.helpers===3,'coop credit')
   FieldTools.save()`)
  await open()
  assert(await ev("modal==='recover'&&leg.post18.done&&stageStats.site18.helpers===3"))
  await p.click('#recoverGo')
  // A damaged live snapshot must still leave a playable departure record.
  await ev('leg.post18.stage=0;FieldTools.save()')
  await open()
  assert(await ev("phase==='ready'&&!modal&&!home&&journey.chapter===3&&wave===1"))
  await ev("start();arrive();send();proceed();must(!!profile.post18[3],'failed fallback')")
  assert.deepEqual(errors,[])
  console.log('PASS 5 relay skills x solo & partner, no repeats after reload, optional hints, shared flame, damaged save fallback')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
