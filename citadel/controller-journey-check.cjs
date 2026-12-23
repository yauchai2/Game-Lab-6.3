'use strict'
// Exercise the real frame loop, including cases that return early instead
// of directly calling pollGamepad() below a frozen modal.
const assert=require('node:assert/strict')
const pw=require('playwright')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await(process.env.WK?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  const p=await browser.newPage({viewport:{width:1280,height:720}})
  const issues=[]
  p.on('pageerror',e=>issues.push(e.message))
  p.setDefaultTimeout(28000)
  await p.addInitScript(()=>{
   const buttons=Array.from({length:17},()=>({pressed:false}))
   const pad={mapping:'standard',buttons,connected:true,axes:[0,0,0,0]}
   Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]})
   const raf=requestAnimationFrame
   window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn)
   window.hold=i=>buttons.forEach((b,k)=>{b.pressed=k===i})
   hold(0) // Already down before the page appears.
  })
  const ev=text=>p.evaluate(text)
  async function enter(){
   if(process.env.URL){
    await p.waitForSelector('#venture')
    const frame=async i=>p.evaluate(k=>{
     hold(k)
     return new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok())))
    },i)
    await frame(0)
    assert(await ev("window.farbound.waiting"),'held A must not activate')
    await frame()
    await frame(12)
    assert(await ev("document.activeElement.id==='volume'"))
    await frame();await frame(13);await frame();await frame(0)
   }
   await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero&&!document.querySelector("#arrival")')
   await ev("prefs.audio=false;prefs.motion=false;window.frame18=k=>{hold(k);loop(last+16)};window.tap18=k=>{frame18(k);frame18()};frame18(0);frame18()")
  }
  await p.goto(process.env.URL||pathToFileURL(__dirname+'/index.html').href)
  await enter()
  assert(await ev('atHome()&&!modal'))
  assert(await ev('tap18(10);!!document.getElementById("townPlan")'))
  assert(await ev('tap18(10);!modal'))
  // Build sheet and photo studio are entered directly to target nested
  // focus handling. Their navigation and dismissal are pad-only.
  assert(await ev("Road.menu();tap18(13);document.activeElement.closest('dialog')?.open"))
  assert(await ev("tap18(1);!document.querySelector('dialog[open]')"))
  assert(await ev("StarStudio.open('knight');tap18(13);!!document.querySelector('dialog[open]').firstElementChild.shadowRoot.activeElement"))
  assert(await ev("tap18(1);!StarStudio.active"))
  assert(await ev("tap18(5);phase==='fight'&&!modal"))
  await ev("for(let n=0;n<110;n++)update(1/60);FieldTools.save()")
  await p.reload()
  await enter()
  assert(await ev("modal==='recover'&&$('recover').open"),'held A must not bypass restore')
  assert(await ev("tap18(1);modal==='recover'"),'cancel cannot discard the checkpoint')
  assert(await ev("tap18(0);!modal&&!$('recover').open&&phase==='fight'"))
  assert(await ev("!Stride.effort&&!hero.dash"),'confirm must not be passed to the fighter')
  assert.deepEqual(issues,[])
  console.log('Gamepad · '+(process.env.URL?'title, ':'')+'town map, school, studio, field, interrupt, reload and resume')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
