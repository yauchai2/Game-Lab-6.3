'use strict'
// Exercise the short walk beside a drop, independently of combat balance.
// Keep actual navigation, clearing, pairing and practice focus.
const {pathToFileURL}=require('node:url')
const path=require('node:path'),assert=require('node:assert/strict'),pw=require('playwright')
// Compare the rendered target face with a second draw at the same instant
// without that mesh. If the canopy covers it, the two images are identical.
function visibility(full){
 const w=world3D,gl=w.gl.getContext(),prop=w.pieces.find(g=>g.key==='strawTarget')
 const center={...journey.rest},mate=Duet.actor(),lead=loc(hero),friend=loc(mate)
 const motion=prefs.motion,scale=gl.drawingBufferWidth/1200
 prefs.motion=false
 let count=0,minimum=1
 try{
  const sites=[]
  for(let x=-4;x<=4;x++)for(let z=-4;z<=4;z++)for(const side of [-2,2]){
   if(full||z===-4&&x*side===-8)sites.push([center.x+x,center.z+z,side])
  }
  for(const [x,z,dx] of sites){
   if(!walkmap.canWalk(x,z,.54)||!walkmap.canWalk(x+dx,z-.36,.46))continue
   journey.rest={x,z}
   Object.assign(hero,toGame(journey.rest))
   Object.assign(mate,toGame({x:x+dx,z:z-.36}))
   Practice.hide();paintField()
   const straw=island.range15.filter(r=>!r.hidden)
   const radius=Math.ceil(w.units*.465*scale)
   function sample(){
    w.gl.render(w.scene,w.camera)
    return straw.map(o=>{
     const pt=w.project(o.x,o.z,.86)
     const pixels=new Uint8Array(radius*radius*16)
     gl.readPixels(Math.round(pt.x*scale-radius),Math.round((676-pt.y)*scale-radius),2*radius,2*radius,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
     return pixels
    })
   }
   const visible=sample()
   prop.mesh.visible=false
   const hidden=sample()
   prop.mesh.visible=true
   for(let i=0;i<straw.length;i++){
    const a=visible[i],b=hidden[i]
    let diff=0
    for(let k=0;k<a.length;k+=4){
     if(Math.abs(a[k]-b[k])+Math.abs(a[k+1]-b[k+1])+Math.abs(a[k+2]-b[k+2])>46)diff++
    }
    minimum=Math.min(minimum,diff/(4*radius*radius));count++
   }
  }
  return {count,minimum}
 }finally{
  prefs.motion=motion;journey.rest=center
  Object.assign(hero,lead);Object.assign(mate,friend)
  prop.mesh.visible=true
  Practice.hide();paintField()
 }
}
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
  const seen=await p.evaluate(visibility,!!process.env.FULL)
  console.log('Targets in view',JSON.stringify(seen))
  assert(seen.count>=(process.env.FULL?300:4)&&seen.minimum>.4,JSON.stringify(seen))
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
