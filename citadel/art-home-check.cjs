'use strict'
// The winding-down beats have gameplay state nearby. Verify the actual
// in-frame rigs, not just the existence of the 3D model constructors.
const scene=require('./scene-fixture.cjs'),assert=require('node:assert/strict')
scene(async(p,capture)=>{
 const ev=s=>p.evaluate(s)
 const glErrors=[]
 p.on('console',m=>{if(m.type()==='error')glErrors.push(m.text().slice(0,200))})
 await ev(()=>{
  window.expect19=(t,m)=>{if(!t)throw Error(m)}
  window.frame19=(n=0)=>{for(let i=0;i<n;i++)update(1/60);frameStep=.083;paintField()}
  window.parcel19=k=>world3D.scene.getObjectByName('parcel/'+k)
  window.position19=(name)=>{
   const m=parcel19(name),a=new THREE.Matrix4()
   expect19(m?.count===1,'one '+name+' '+m?.count)
   m.getMatrixAt(0,a)
   expect19(a.elements.every(Number.isFinite),'matrix '+name)
   return new THREE.Vector3().setFromMatrixPosition(a)
  }
  home=true;prefs.motion=true;profile=blankSky()
  Object.assign(profile,{completed:31,clears:36,post18:Postroad.masks.slice(),picnic18:15})
  prefs.crowns=31;reset(false);renderUI();frame19(78)
  const rolled=[]
  for(const n of [1,2]){
   profile.rounds18=n;Town.arrive(Courtyard.places[5]);world3D.snap=true;frame19()
   const read=()=>{position19('weathervane18');return Array.from(parcel19('weathervane18').instanceMatrix.array.slice(0,16))}
   const initial=read()
   const trail=[initial]
   for(const dt of [14,18,18,18,18,18,54]){
    frame19(dt);trail.push(read())
   }
   const fixed=trail.at(-1)
   expect19(fixed.every((x,k)=>Math.abs(x-initial[k])<.001),'wind did not settle')
   let a=0
   for(let i=1;i<trail.length;i++){
    const at=r=>Math.atan2(r[8],r[10]),d=at(trail[i])-at(trail[i-1])
    a+=Math.atan2(Math.sin(d),Math.cos(d))
   }
   expect19(Math.abs(Math.abs(a)-Math.PI*2)<.01,'one gust '+n+' '+a)
   Town.arrive(CityMap.spawn);frame19(80)
   Town.arrive(Courtyard.places[5]);world3D.snap=true;frame19(41)
   expect19(fixed.every((x,k)=>Math.abs(x-read()[k])<.001),'camera restarted gust')
   rolled.push(a)
  }
  expect19(new Set(jobs.map(k=>Tailor.geometry(k,null))).size===5,'one wardrobe per job')
  const seals=new Set()
  for(let i=1;i<=5;i++){
   const g=ItemModels.geometry('P0'+i)
   expect19(g.boundingSphere.radius>0&&Object.values(g.attributes).every(a=>a.array.every(Number.isFinite)),'stamp '+i)
   seals.add(g)
  }
  expect19(seals.size===5,'five distinct reply meshes')
  for(const sign of [-1,1]){
   const m={castCount:sign>0?1:3},h={m,t:1.43,life:2.18},v=WhaleSculpt.wind(h,true)
   expect19(v.breathe>.9&&v.kick*sign>.8,'whale inhalation')
   h.t=2.018;expect19(WhaleSculpt.wind(h,true).kick*sign<0,'reverse')
   expect19(WhaleSculpt.wind(null,true).kick===0,'cancel')
  }
  Town.arrive(CityMap.spawn)
  frame19(20)
 })
 const roles=await ev('jobs')
 let checks=0
 for(const [width,height] of [[1440,810],[390,844]])for(const [i,role] of roles.entries()){
  await p.setViewportSize({width,height})
  const reduced=i===(width===390?2:3)
  await ev(`prefs.motion=${!reduced};job='${role}';reset(false);Town.ensure();renderUI();frame19(51);Homecoming.visit()`)
  const save=await ev('makeArchive()')
  await p.click('.lunchNote18 summary')
  await p.click('#picnic18')
  let at=0
  for(const t of [1.32,3.89,4.876,5.091,5.31,5.73,5.962,6.21,7.91]){
   await p.evaluate(dt=>{
    Homecoming.tick(dt)
    const when=Homecoming.picnicTime
    expect19(when>0&&world3D.players.hero.geometry===Tailor.geometry(job,null),'hands free '+job)
    expect19(!parcel19('picnic-dish0')?.count,'duplicate bread on rug')
    const serving=parcel19('picnic-serving')
    if(when<6.053){
     const b=position19('picnic-serving')
     if(when<=5.091){
      const k=world3D.players.hand(1,false)
      expect19(b.distanceTo(k)<.29,'detached bread '+job+' '+b.distanceTo(k))
     }
     if(when>5.9){
      const m=position19('picnic-postman')
      expect19(Math.abs(m.x-b.x)<.74&&b.z>m.z,'missed catch')
     }
    }else expect19(!serving?.count,'bread left after catch')
    const actor=position19('picnic-postman')
    if(parcel19('picnic-dish1')?.count){
     const orange=position19('picnic-dish1')
     expect19(actor.distanceTo(orange)>.891,'orange in the courier')
    }
   },t-at)
   at=t;checks++
   if(t===5.091||t===7.91)await capture('picnic-'+role+'-'+width+'-'+Math.round(t))
  }
  if(i%2)await p.keyboard.press('Escape')
  else await ev('Homecoming.tick(3)')
  assert.equal(await ev('makeArchive()'),save)
  assert.equal(await ev('!Homecoming.active&&Homecoming.picnicTime===-1&&world3D.players.hero.geometry!==Tailor.geometry(job,null)'),true)
 }
 assert.deepEqual(glErrors,[])
 console.log('Homecoming · two circuits, five seals, both wind directions, '+checks+' poses, catch, replay, skip, reduced motion and archive')
}).catch(e=>{console.error(e);process.exitCode=1})
