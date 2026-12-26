'use strict'
// Every reply and route is tested against the same map a player can open.
// Use a disposable browser profile. Do not touch the player's saves.
const pw=require('playwright'),assert=require('node:assert/strict'),path=require('node:path')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const b=await(process.env.WK?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  const p=await b.newPage({viewport:{width:1366,height:768},hasTouch:true})
  const errors=[]
  p.setDefaultTimeout(9000)
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{
   const raf=requestAnimationFrame
   window.requestAnimationFrame=f=>f.name==='loop'?0:raf(f)
  })
  const ev=s=>p.evaluate(s)
  await p.goto(process.env.URL||pathToFileURL(path.join(__dirname,'index.html')).href)
  if(await p.locator('#venture').count())await p.click('#venture')
  await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero&&!document.querySelector("#arrival")')
  await ev(`prefs.audio=false;prefs.motion=false
   profile=blankSky();profile.completed=31;prefs.crowns=31;profile.clears=5
   profile.post18=[0,0,0,0,0];reset(false);renderUI()
   window.mailState=()=>JSON.stringify([profile.post18,profile.routes,profile.completed,profile.amber,profile.clears])
   window.mailMap=()=>Postroad.layouts.flatMap((r,c)=>r.flatMap(([k,,,name],i)=>k===5?[]:[[c,i,k,name]]))`)
  const state=await ev('mailState()'),targets=await ev('mailMap()')
  assert.equal(targets.length,31)
  // Preview one after another. Selection never auto-departs, grants, or overwrites a preset.
  const visits=await ev(`mailMap().map(([c,i,k,name])=>{
   Homecoming.visit()
   const book=document.querySelector('.mailVisit .letters18')
   book.querySelectorAll('.postTabs button')[c].click()
   const sheet=book.querySelector('section:not([hidden])')
   sheet.querySelector('[data-stop="'+i+'"]').click()
   const label=sheet.querySelector('.postReply b').textContent
   const action=sheet.querySelector('.post18Go')
   const short=action.textContent.startsWith('短途')
   action.click()
   const r=chartRoute(c),dest=Postroad.plan(c,r,chart.section)
   const ok=!!(modal==='atlas'&&chart.chapter===c&&atHome()&&label===name&&dest[3]===name&&dest[0]===k&&r.mode===+short&&action.textContent.includes(' '+chart.section+' '))
   leave()
   return {name,ok,short}
  })`)
  assert.deepEqual(visits.filter(v=>!v.ok),[])
  assert.equal(visits.filter(v=>v.short).length,16)
  assert.equal(await ev('mailState()'),state)
  await ev('profile.post18=Postroad.masks.slice();Homecoming.visit()')
  const replies=await ev(`mailMap().map(([c,i])=>{
   const book=document.querySelector('.mailVisit .letters18')
   book.querySelectorAll('.postTabs button')[c].click()
   const sheet=book.querySelector('section:not([hidden])')
   sheet.querySelector('[data-stop="'+i+'"]').click()
   return sheet.querySelector('.postReply p').textContent
  })`)
  assert.equal(new Set(replies).size,31)
  assert(replies.every(t=>t.length>=8))
  assert.equal(await p.locator('.post18Go').count(),0)
  assert.equal(await p.locator('dialog.inn8 nav:visible').count(),0)
  for(const [width,height] of [[1366,768],[390,844],[320,568],[740,360]]){
   await p.setViewportSize({width,height})
   await p.locator('.postTabs button').last().tap()
   const sheet=p.locator('.letters18 section:visible')
   for(const idx of [0,9]){
    await sheet.locator('.postMarks button').nth(idx).tap()
    assert.equal(await sheet.locator('.postReply p').textContent(),replies[21+idx])
   }
   await sheet.locator('.mailGift summary').tap()
   await sheet.locator('.mailGift summary').tap()
   assert(await ev(`Array.from(document.querySelectorAll('dialog.inn8, .postMarks, .postTabs, .postReply')).every(a=>a.scrollWidth<=a.clientWidth+1)`))
  }
  // Folded pages can retain nonempty layout boxes in Chromium. A pad
  // should skip their links, then reach them as soon as the reader opens one.
  const walk=await ev(()=>{
   const note=document.querySelector('.lunchNote18')
   const tap=k=>Paper.dialogPad(n=>n===k)
   note.querySelector('summary').focus()
   tap(13)
   const forward=document.activeElement.textContent.startsWith('五境大航路')
   tap(12);tap(0);tap(13)
   const inside=note.open&&document.activeElement.matches('.lunchGo18')
   tap(12);tap(0);tap(13);tap(13)
   return [forward,inside,!note.open,document.activeElement.id]
  })
  assert.deepEqual(walk,[true,true,true,'replay18'])
  await p.keyboard.press('Escape')
  await p.locator('dialog.inn8').waitFor({state:'detached'})
  await ev('profile.post18=[0,0,0,0,0];profile.completed=1;Homecoming.visit()')
  assert.equal(await p.locator('.postTabs button').count(),1)
  await p.locator('.postMarks button').last().focus()
  await p.keyboard.press('Enter')
  assert.equal(await p.locator('.postReply b').textContent(),'蜂巢伏兵')
  await p.keyboard.press('Escape')
  assert(await ev("atHome()&&!modal&&!document.querySelector('dialog[open]')"))
  assert.deepEqual(errors,[])
  console.log('PASS 31 unique replies, 31 map targets (16 short), no accidental dispatch, locked chapters, touch, keyboard, 4 window sizes')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
