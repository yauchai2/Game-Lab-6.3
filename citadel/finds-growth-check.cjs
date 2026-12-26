'use strict'
const scene=require('./scene-fixture.cjs'),assert=require('node:assert/strict')

function setup(){
 prefs.audio=prefs.motion=false;prefs.tips=prefs.minimal=true
 window.expect=(v,why)=>{if(!v)throw Error(why+' at '+[job,run.stance,wave,phase,modal])}
 window.playerState=()=>JSON.stringify([inventory,stash,profile,offers,materials,run,historyStack,bought,hero.hp,nextId])
 window.press=code=>window.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true,cancelable:true}))
 window.arrive=()=>{
  hero.inv=300;Object.assign(hero,toGame(destination()))
  if(!leg.active)enterClearing()
  for(let i=0;i<6;i++)update(1/60)
  world3D.snap=true;frameStep=.09;paintField()
 }
 window.finish=()=>{
  mobs=[];landings=[];hazards=[];droplets=[];remaining=0;finishWave()
  if(phase==='blessing')chooseBoon(run.choices[0])
  for(let i=0;i<8;i++)update(1/60)
  frameStep=.09;paintField()
  expect(TrailUI.active(),'missing four finds')
 }
 window.create=(k,n,fresh=false)=>{
  home=true;job=k;modal='';profile=blankSky()
  if(!fresh){profile.completed=prefs.crowns=31;profile.clears=36}
  else prefs.crowns=0
  prefs.selectedChapter=0;Voyage.set(k,n);reset(false,n);renderUI();start();arrive();finish()
 }
 window.shelf=(rank=1,id='A05')=>{
  if(rank>1){run.flourish=rank-1;run.lastPick=rank}
  else{delete run.flourish;delete run.lastPick}
  wave=rank+1
  offers=[id,'A01','C07','C01'];costs=offers.map(costOf)
  marketRoll++;TrailUI.sync();TrailUI.frame()
 }
}
function previewAll(){
 const seen=new Set()
 for(const k of jobs)for(let n=0;n<3;n++){
  create(k,n)
  for(const rank of [1,2,3]){
   shelf(rank)
   const before=playerState(),id=discipline().id
   press('Digit1')
   const trial=document.querySelector('#finds .tryDrop')
   expect(trial?.textContent.includes('試普攻'),'boots do not preview common attack')
   const plan=Techniques.resolve()
   const line=document.querySelector('#finds .gain18')?.textContent
   if(plan.form==='base')expect(line?.includes(rank===1?evolution[id][0]:rank===2?'出手加快':evolution[id][1]),'preview mismatch '+line)
   press('KeyK')
   expect(Practice.playing||document.querySelector('.dropEffect svg'),'no preview')
   expect(playerState()===before,'preview changed save or bag')
   seen.add(id+'-'+rank)
   press('Escape');Practice.endPreview()
  }
 }
 return seen.size
}

scene(async(p,capture)=>{
 const ev=s=>p.evaluate(s),key=k=>p.keyboard.press(k)
 await ev(setup)
 assert.equal(await ev(previewAll),45)
 await ev('create("knight",0,true);shelf()')
 await key('1')
 const prior=await ev('playerState()')
 await key('k')
 assert.equal(await ev('playerState()'),prior)
 await ev('Practice.endPreview()')
 await key('Enter')
 assert.deepEqual(await ev('[bought,run.flourish,saveOK]'),['A05',1,true])
 await key('z')
 assert.deepEqual(await ev('[!!bought,flourishRank(),saveOK]'),[false,0,true])
 await key('1');await key('Enter')
 await ev(`bagOpen=false;resetChoice();start();arrive()
  const q=leg.post18;Object.assign(hero,loc(q.spots[0]))
  for(let i=0;i<61;i++)update(1/60)
  finish();shelf(2);TrailUI.frame()`)
 assert.equal(await ev('!!report.stamp18&&!document.querySelector(".sentReceipt").hidden'),true)
 await capture('sent-receipt')
 for(const [width,height] of [[1280,720],[360,760],[780,360],[320,568]]){
  await p.setViewportSize({width,height});await p.waitForTimeout(135)
  await ev('frameStep=.09;paintField();TrailUI.frame()')
  await key('1')
  await ev('TrailUI.frame()')
  const ok=await ev(`[...document.querySelectorAll('#finds .takeDrop,#finds .tryDrop')].map(b=>{
   const r=b.getBoundingClientRect()
   return r.width>0&&r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1
  })`)
  assert.deepEqual(ok,[true,true],'clipped at '+width+'x'+height)
  await capture('boots-'+width)
 }
 await ev('prefs.tips=false;TrailUI.sync()')
 assert.equal(await p.locator('#finds .gain18').count(),0)
 await p.waitForTimeout(1910)
 await ev('TrailUI.frame();TrailUI.sync();TrailUI.frame()')
 assert.ok(await p.locator('.sentReceipt').isHidden(),'receipt reappeared')
 await ev(`create('mage',0)
  const target=inventory.find(skill)
  if(!Object.keys(cuts).some(id=>accepts(id,target))){
   const alt=inventory.find(i=>i.id==='G01')
   if(!alt)inventory.push({...make('G01'),...vacancy({id:'G01',r:0})})
  }
  const id=Object.keys(cuts).find(id=>inventory.some(i=>skill(i)&&accepts(id,i)))
  expect(id,'no compatible cut')
  shelf(1,id);press('Digit1')
  const state=playerState()
  press('KeyK')
  expect(Practice.playing||document.querySelector('.dropEffect svg'),'no cut preview')
  expect(state===playerState(),'preview equipped a cut')`)
 console.log('Finds · 45 attack previews, passive loot, undo, receipt, skill socket and four viewports passed')
}).catch(e=>{console.error(e);process.exitCode=1})
