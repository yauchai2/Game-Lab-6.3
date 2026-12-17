// Simulate a standard-mapping device at the Gamepad API, including reconnect.
'use strict'
const path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url')
const pw=require(process.env.PW||'playwright')
async function verify(){
 const browser=await (process.env.WEBKIT?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  const p=await browser.newPage({viewport:{width:1200,height:676}}),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{
   const raf=requestAnimationFrame
   window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn)
  })
  await p.goto(pathToFileURL(path.resolve(process.env.SRC||path.join(__dirname,'index.html'))).href)
  await p.waitForFunction('typeof initialized!=="undefined"&&initialized')
  await p.evaluate(()=>{
   const pad={mapping:'standard',connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false}))}
   Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]})
   prefs.audio=false;prefs.motion=false
   const check=(v,hint)=>{if(!v)throw Error(hint+' '+JSON.stringify({effort:Stride.effort,modal,id:anim.id,pad:usingPad,x:padMenu.x,y:padMenu.y,target:padMenu.hover?.outerHTML.slice(0,80)}))}
   const tick=(buttons=[],frames=1,move=0)=>{
    for(let i=0;i<17;i++)pad.buttons[i].pressed=buttons.includes(i)
    pad.axes[0]=move
    for(let n=0;n<frames;n++){pollGamepad(1/60);if(!modal)update(1/60)}
   }
   const tap=n=>{tick([n]);tick()}
   tick();tick([7],36,1)
   check(Stride.effort===1&&usingPad&&anim.id==='A02','city sprint')
   tick([],2,1)
   check(!Stride.effort&&anim.id==='C01','return to walk')
   tap(9);check(modal==='compass','compass')
   tap(1);check(!modal,'back to square')
   tap(3);tick()
   check(modal==='outfit','outfit')
   check(document.activeElement?.dataset.slot==='2-2','first open cell')
   tap(15);tap(15);tap(15);tap(13)
   check(document.activeElement?.dataset.slot==='5-3','D-pad reaches potion')
   tick([0]);tick([0,13]);tick([0]);tick()
   check(at(5,4)?.id==='C01'&&!at(5,3)&&!Pouch.holdingPad,'move a potion exactly one row')
   tick([0]);tick([0,14]);tick([0,1]);tick()
   check(modal==='outfit'&&at(5,4)?.id==='C01'&&!Pouch.holdingPad,'cancel drag')
   tap(1);tap(5)
   check(phase==='fight'&&!modal&&at(5,4)?.id==='C01','enter field')
   tick([0],1,1);check(hero.dash>0&&anim.id==='C08','first frame dodge')
   tick([0],35,1);check(Stride.effort===1&&anim.id==='A02'&&hero.dash>0,'dodge into run')
   tick([],3,1);check(anim.id==='C01'&&hero.dash>0,'brake')
   hero.dash=0
   tick([0],2,1);tick([],1,1)
   check(hero.dash>0&&anim.id==='C08','short press dodge')
   tick([0],25,1);pad.connected=false;tick()
   check(!Stride.effort&&!usingPad&&modal==='guide','lost controller should pause')
   pad.connected=true;tick();tap(1)
   check(!modal&&phase==='fight'&&!Stride.effort,'resume')
   finishWave();tick()
   check(TrailUI.active()&&!Pouch.visible(),'arrive at drops')
   tap(15);tap(15);tap(15)
   check(document.querySelector('[data-loot="2"]').ariaPressed==='true'&&!bought,'preview support')
   tap(0);check(bought===offers[2]&&!bagOpen,'take')
   tap(1);check(!bought&&TrailUI.active(),'undo drops')
   tap(3);check(Pouch.visible(),'arrange after fight')
   tap(1);check(TrailUI.active(),'return to drops')
   tap(14);tap(0);check(bought===offers[3],'take last')
   tap(5);check(phase==='fight'&&wave===2,'go on')
  })
  assert.deepEqual(errors,[])
  console.log('OK standard gamepad, town, compass, drag, cancel, loadout, departure, run, dodge, disconnect, resume, loot, undo and departure')
 }finally{await browser.close()}
}
verify().catch(e=>{console.error(e.stack.slice(0,600));process.exitCode=1})

