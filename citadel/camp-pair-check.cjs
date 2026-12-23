'use strict'
// Exercise the short walk beside a drop, independently of combat balance.
// Keep actual navigation, clearing, pairing and practice focus.
const {pathToFileURL}=require('node:url')
const path=require('node:path'),assert=require('node:assert/strict'),pw=require('playwright')
function routes(){
 const result={zones:0,placements:0,walks:0,blocked:0}
 const must=(v,n)=>{if(!v)throw Error(n+' at '+[journey.chapter,wave,phase])}
 prefs.audio=false;prefs.motion=true
 for(let c=0;c<5;c++){
  if(Duet.active())Duet.stop()
  pausedJourney=null;profile=blankSky();profile.completed=31;profile.clears=36
  profile.routes={[c]:Dungeons.restore(c,{mode:0})}
  prefs.selectedChapter=c;home=true;modal='';reset(false);beginChapter(c)
  for(let n=1;n<Dungeons.size();n++){
   if(n>1){
    if(phase==='blessing')chooseBoon(run.choices[0])
    must(phase==='shop','no choices')
    bagOpen=false;resetChoice();start()
   }
   must(phase==='fight'&&wave===n,'wrong zone')
   const q=destination()
   Object.assign(hero,toGame(q));hero.inv=60
   enterClearing();result.zones++
   mobs=[];landings=[];hazards=[];droplets=[];remaining=0
   for(const ratio of [0,.78]){
    const origin=walkmap.push(q.x+q.r*ratio,q.z,.54)
    if(!walkmap.canWalk(origin.x,origin.z,.54))continue
    Object.assign(hero,toGame(origin))
    for(const angle of [.1,.7,1.25,1.57,1.85,2.25,2.83,3.21,-1.2]){
     const spot=walkmap.push(origin.x+Math.cos(angle)*3,origin.z+Math.sin(angle)*3,.46)
     const startPos=toGame(spot)
     if(!walkmap.canWalk(spot.x,spot.z,.415)||Dungeons.out(startPos.x,startPos.y))continue
     must(Duet.start('couch','ranger'),'join failed')
     Duet.tick(1/60) // apply a saved guest seat before setting the test position
     const p=Duet.actor()
     Object.assign(p,startPos)
     const before=loc(hero),hp=p.hp
     clearing=.67
     for(let t=0;t<40;t++){
      const last=loc(p)
      Duet.tick(1/60)
      if(dist(p,last)<.001)continue
      must(dist(p,last)<=METRE*.126,'teleport '+[ratio,angle,t,dist(p,last)])
      must(!Dungeons.out(p.x,p.y)&&walkmap.canWalk(p.x/METRE,p.y/METRE,.414),'walked off ground')
      must(walkmap.direct(last.x/METRE,last.y/METRE,p.x/METRE,p.y/METRE,.39),'crossed a solid')
     }
     must(before.x===hero.x&&before.y===hero.y&&hp===p.hp,'moved lead or hurt companion')
     if(dist(p,startPos)>1)result.walks++
     if(!ratio&&Math.abs(angle-1.57)<.01&&Math.abs(p.x-hero.x)<1.38*METRE&&p.y>hero.y+.45*METRE){
      result.blocked++
      ;(result.overlap??=[]).push([c,n,Math.round(q.x),Math.round(q.z),...Object.values(toMetres(p)).map(v=>+v.toFixed(2)),Math.round(dist(p,startPos)),walkmap.direct(origin.x,origin.z,spot.x,spot.z,.41)])
     }
     clearing=0;Duet.stop();result.placements++
    }
   }
   Object.assign(hero,toGame(q))
   finishWave()
  }
 }
 return result
}
;(async()=>{
 const b=await(process.env.WK?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  const p=await b.newPage({viewport:{width:1440,height:810}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{
   const raf=requestAnimationFrame
   window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn)
  })
  const url=process.env.URL||pathToFileURL(path.join(__dirname,'index.html')).href
  async function open(){
   await p.goto(url)
   if(await p.locator('#venture').count())await p.click('#venture')
   await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero&&!document.querySelector("#arrival")')
  }
  await open()
  // A portrait crop once cut the second target off on the side opposite
  // the guest. Keep both bullseyes available after a real pickup, including
  // reduced motion, and keep the rehearsal off the partner's name tag.
  await p.evaluate(()=>{
   prefs.audio=false
   window.advancePair=t=>{
    for(let i=0;i<t;i++){
     frameStep=1/60;update(frameStep)
     if(i%6===5){frameStep=.1;paintField();TrailUI.frame()}
    }
   }
   Duet.start('couch','ranger');start()
   Object.assign(hero,toGame(destination()))
   advancePair(18)
   Object.assign(Duet.actor(),toGame({x:destination().x,z:destination().z+3.4}))
   mobs=[];landings=[];remaining=0;finishWave();renderUI()
   advancePair(90)
  })
  assert(await p.evaluate(()=>TrailUI.active()&&Math.abs(hero.x-Duet.actor().x)>1.5*METRE))
  await p.keyboard.press('ArrowRight');await p.keyboard.press(',')
  await p.evaluate(()=>advancePair(6))
  assert.equal(await p.evaluate(()=>Duet.agreed),0)
  await p.keyboard.press('1');await p.keyboard.press('Enter')
  await p.evaluate(()=>{
   advancePair(90)
   const first=island.range15[0]
   Object.assign(Duet.actor(),toGame({x:first.x,z:first.z+.55}))
   Practice.hide();advancePair(60)
  })
  for(const [width,height] of [[1440,810],[390,844],[360,900],[844,390]]){
   await p.setViewportSize({width,height})
   await p.waitForFunction('narrow===(innerHeight>innerWidth*1.15)')
   const shot=await p.evaluate(()=>{
    prefs.motion=false;advancePair(24)
    const pair=island.range15.filter(r=>!r.hidden)
    const before=JSON.stringify([profile,inventory,run,hero.hp,Duet.actor().hp])
    const canvas=$('field').getBoundingClientRect(),pt=pos=>projectPoint(pos,.92)
    const pixels=[...pair.map(toGame),hero,Duet.actor()].map(pos=>{
     const c=pt(pos)
     return [canvas.left+c.x*canvas.width/1200,canvas.top+c.y*canvas.height/676]
    })
    const ports=pair.map(r=>Practice.hit(pt(toGame(r))))
    const test=Practice.demo(1);advancePair(36)
    const after=JSON.stringify([profile,inventory,run,hero.hp,Duet.actor().hp])
    prefs.motion=true
    return {pixels,ports,test,clean:before===after}
   })
   assert(shot.test&&shot.clean,JSON.stringify(shot))
   assert.deepEqual(shot.ports,[0,1])
   for(const [x,y] of shot.pixels)assert(x>12&&y>12&&x<width-12&&y<height-12,JSON.stringify([width,height,shot]))
  }
  await p.evaluate(()=>{Duet.stop();pausedJourney=null;home=true;reset(false)})
  const row=await p.evaluate(routes)
  console.log(JSON.stringify(row))
  assert(row.zones===31&&row.placements>250&&row.walks>140&&!row.blocked)
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack?.slice(0,700)||e);process.exitCode=1})

