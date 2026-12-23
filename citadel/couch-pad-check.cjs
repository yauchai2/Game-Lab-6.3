'use strict'
// A browser exposes stable Gamepad indices, with holes after a disconnect.
// Preserve both seat assignments while the surviving pad is still in use.
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict'),pw=require('playwright')
;(async()=>{
 const b=await(process.env.WK?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  const p=await b.newPage({viewport:{width:1280,height:720}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{
   const raf=requestAnimationFrame
   window.requestAnimationFrame=f=>f.name==='loop'?0:raf(f)
   window.pads=[]
   Object.defineProperty(navigator,'getGamepads',{value:()=>pads})
  })
  await p.goto(process.env.URL||pathToFileURL(__dirname+'/index.html').href)
  if(await p.locator('#venture').count())await p.click('#venture')
  await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero&&!document.querySelector("#arrival")')
  await p.evaluate(()=>{
   prefs.audio=false;prefs.motion=false
   const make=index=>({mapping:'standard',connected:true,index,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false}))})
   const frame=(n=1)=>{while(n-->0)loop(last+16.8)}
   const press=(i,k,down)=>pads[i].buttons[k].pressed=down
   const check=(v,hint)=>{if(!v)throw Error(hint+' '+JSON.stringify({effort:Stride.effort,modal,sticks:pads.map(x=>x?.index??'-'),dash:hero.dash,other:Duet.actor()?.dash}))}
   const connect=i=>{pads[i]=make(i)}
   const unplug=i=>{pads[i]=null;frame()}
   connect(0);connect(1);Duet.start('couch','ranger');frame(2);start();frame(10)
   check(phase==='fight'&&!modal,'field')
   press(0,0,true);frame(39)
   check(Stride.effort===1,'1P running')
   unplug(1)
   check(modal==='guide'&&!Stride.effort,'pause, release 1P on 2P disconnect')
   press(0,0,false);frame(3);leave();frame(2)
   hero.dash=Duet.actor().dash=0
   press(0,0,true);frame(1)
   check(hero.dash>0&&!Duet.actor().dash,'survivor remains 1P')
   press(0,0,false);frame(2)
   connect(2);frame(3)
   press(2,0,true);frame(1)
   check(Duet.actor().dash>0,'fresh pad fills seat 2')
   unplug(0)
   check(modal==='guide'&&!Stride.effort,'pause on 1P disconnect')
   press(2,0,false);frame(2)
   press(2,1,true);frame(1)
   check(modal==='guide','2P cannot dismiss 1P pause')
   press(2,1,false);press(2,0,true);frame(2)
   Duet.actor().dash=hero.dash=0
   leave();frame(3)
   check(!Duet.actor().dash&&!hero.dash,'button held across a pause must not spend a roll')
   press(2,0,false);frame(2);press(2,0,true);frame(2)
   check(!hero.dash&&Duet.actor().dash>0,'survivor remains 2P')
   press(2,0,false);frame(2)
   connect(3);frame(2)
   Duet.actor().dash=hero.dash=0
   press(3,0,true);frame()
   check(hero.dash>0&&!Duet.actor().dash,'new higher index fills seat 1')
   press(3,0,false);frame()
   // Result, homecoming and the next outing keep the same active party,
   // even though the result view temporarily hides the companion actor.
   phase='victory';Pairing.pad();phase='fight';frame(3)
   hero.dash=Duet.actor().dash=0
   press(3,0,true);frame()
   check(hero.dash>0&&!Duet.actor().dash,'seat assignments survive results')
   press(3,0,false);frame()
   unplug(2);check(modal==='guide','2P left again')
   unplug(3);leave();frame(2)
   connect(0);frame(3)
   Duet.actor().dash=hero.dash=0
   press(0,0,true);frame(2)
   check(!hero.dash&&Duet.actor().dash>0,'keyboard 1P, one controller 2P')
   unplug(0);check(modal==='guide','lone controller left')
   leave();Duet.stop();connect(1);frame(3)
   hero.dash=0;press(1,0,true);frame()
   check(hero.dash>0,'solo reacquires pad')
  })
  assert.deepEqual(errors,[])
  console.log('OK couch • both disconnect orders, two replacement indices, pause ownership, keyboard + pad, solo')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
