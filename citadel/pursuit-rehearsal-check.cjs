// Test logical shapes and the rendering pass together. No delayed event or
// collision may escape a rehearsal into the real encounter.
'use strict'
const assert=require('node:assert/strict')
require('./scene-fixture.cjs')(async p=>{
 const report=await p.evaluate(()=>{
  const check=(v,msg)=>{if(!v)throw Error(msg)}
  profile=blankSky();home=false;job='ranger';prefs.selectedChapter=0
  reset(false,0);journey.seed=16273;start()
  Object.assign(hero,toGame(destination()));finishWave()
  chooseShop(offers.indexOf('S01'))
  commitPlacement(storeItem,TrailUI.plan(offers.indexOf('S01')).q)
  start();Object.assign(hero,toGame(destination()));finishWave()
  world3D.snap=true;paintField();TrailUI.frame()
  const origin=loc(hero),marks=[{x:origin.x+111,y:origin.y-17},{x:origin.x-15,y:origin.y-82},{x:origin.x+88,y:origin.y+78}]
  const stable=()=>JSON.stringify([loc(hero),hero.hp,hero.shield,hero.inv,inventory,stash,perks,offers,run,skillSlot,skills.map(g=>g.cd),gold,nextId,stageStats,bolts.length,tasks.length])
  const before=stable(),rows={}
  for(let n=1;n<=27;n++){
   const id='G'+String(n).padStart(2,'0')
   const q={id,uid:-n,x:20,y:20,r:0,l:1},bag=[...inventory,q],s=stats(q,bag)
   const parts=Practice.spellPaths(s,origin,marks)
   check(parts.length&&parts.every(k=>[k.a.x,k.a.y,k.b.x,k.b.y,k.span,k.delay,k.width].every(Number.isFinite)),id+' invalid forecast')
   check(Practice.spellPaths({...s,echo:true},origin,marks).length===2*parts.length,id+' echo')
   if([5,7,8,11,12,17,26].includes(n))check(dist(parts[0].a,origin)<.01,id+' not self')
   if([2,6,14,20,23,24].includes(n))check(dist(parts[0].a,marks[0])<.01,id+' not ground target')
   if([21,27].includes(n))check(parts[1].kind==='dash'&&dist(parts[2].a,parts[1].b)<.01,id+' lost exit hit')
   if(n===18)check(dist(parts.at(-1).b,origin)<.01,'lost return flight')
   if(n===23)check(parts[0].width===s.r,'net radius')
   rows[id]=parts.map(o=>o.kind).join(' ')
   for(const motion of [false,true]){
    prefs.motion=motion
    check(Practice.tryDrop({q,bag,result:Techniques.resolve(bag)}),id+' trial')
    elapsed+=.42;Practice.draw();elapsed+=.48;Practice.draw()
    Practice.endPreview()
    check(before===stable(),id+' changed the encounter')
   }
  }
  return rows
 })
 assert.equal(report.G07,'guard')
 assert.equal(report.G08,'heal')
 assert.equal(report.G09,'ally ally')
 assert.equal(report.G16,'pulse pulse pulse')
 assert.equal(report.G23,'zone')
 assert.equal(report.G24,'pulse pulse pulse')
 console.log('OK · 27 spell shapes · movement on/off · charges, pack and drops unchanged')
}).catch(e=>{console.error(e);process.exitCode=1})
