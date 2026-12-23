'use strict'
const assert=require('node:assert/strict')
require('./scene-fixture.cjs')(async(p,capture)=>{
 await p.evaluate(()=>{
  prefs.audio=false;prefs.motion=false
  window.play18=n=>{for(let i=0;i<n;i++)update(1/60);frameStep=1/60;paintField()}
  window.register18=()=>JSON.stringify([profile,inventory,stash,materials,nextId,job,hero.hp,hero.max,run,historyStack,localStorage.getItem(storageKey)])
  window.prepare18=(k,n,stance)=>{
   home=true;job=k;profile=blankSky()
   profile.completed=1;profile.clears=4;profile.schools9={[k]:n}
   prefs.selectedChapter=0;Voyage.set(k,stance);reset(false,stance);saveGame()
   play18(5);window.kit18=register18()
  }
 })
 const tests=await p.evaluate(()=>{
  let trials=0
  for(const k of jobs)for(let n=0;n<5;n++){
   prepare18(k,n,n%3);Lodge.rehearse({rehearsal18:true})
   if(!lab?.practice||!lab.rehearsal18||!Resonance.ready()||hero.school?.id!==k+n||!inventory.every(i=>fits(i,i)))throw Error('Invalid kit '+k+n)
   for(let h=0;h<3;h++)learnContact({main:true},mobs[0])
   play18(80)
   if(!(stageStats.sources[Resonance.current()[0]]>0))throw Error('no hit '+k+n)
   exitLab();document.querySelector('dialog.road9').close();document.querySelector('dialog.road9').remove()
   if(register18()!==kit18||!atHome())throw Error('Leaked practice '+k+n)
   trials++
  }
  return trials
 })
 assert.equal(tests,25)
 for(const [width,height] of [[1366,768],[390,844],[320,568]]){
  await p.setViewportSize({width,height})
  await p.evaluate('prepare18("ranger",1,0)')
  await p.keyboard.press('Shift+h')
  await p.click('.road9 .bond9 summary')
  await p.locator('#tryResonance').scrollIntoViewIfNeeded()
  await capture('resonance'+width)
  assert.equal(await p.evaluate('document.querySelector(".road9 article").scrollWidth<=document.querySelector(".road9 article").clientWidth+1'),true)
  await p.click('#tryResonance')
  await p.evaluate('play18(45)')
  await p.keyboard.down('j')
  await p.evaluate('play18(240)')
  await p.keyboard.up('j')
  await capture('training'+width)
  assert.equal(await p.evaluate('stageStats.sources["滿弓"]>0'),true)
  if(width>1000)await p.keyboard.press('Escape')
  else await p.click('#endPractice')
  assert(await p.evaluate('register18()===kit18&&atHome()&&!lab&&!!document.querySelector("dialog.road9[open]")'))
  await p.click('.road9 > .green')
  await p.waitForSelector('dialog.road9',{state:'detached'})
 }
 console.log(tests+' rehearsal kits, 3 real keyboard and pointer round trips')
})
