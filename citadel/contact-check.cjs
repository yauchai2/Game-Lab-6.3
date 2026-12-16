'use strict'
const pw=require(process.env.PW||'playwright'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await (process.env.WEBKIT?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  const page=await browser.newPage({viewport:{width:1200,height:676}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,180))})
  await page.addInitScript(()=>{
   const raf=requestAnimationFrame
   window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn)
  })
  await page.goto(pathToFileURL(path.resolve(process.env.SRC||path.join(__dirname,'index.html'))).href)
  await page.waitForFunction('typeof initialized!=="undefined"&&initialized&&Town.map')
  page.setDefaultTimeout(4800)
  const s=q=>page.evaluate(q)
  await s('prefs.audio=false;prefs.motion=true')
  await page.keyboard.press('Enter')
  const check=await page.evaluate(()=>{
   const advance=n=>{for(let i=0;i<n;i++)update(1/60)}
   action('KeyJ',{x:0,y:1})
   let empty=0
   for(let i=0;i<33;i++){advance(1);empty=Math.max(empty,hitPause)}
   advance(264)
   const enemy=nearest()[0],p={x:enemy.x,y:enemy.y}
   const before=elapsedFight
   action('KeyJ',direction(enemy.x-hero.x,enemy.y-hero.y))
   let stop=0
   for(let i=0;i<38;i++){
    advance(1)
    if(stageStats.damage>0){stop=hitPause;break}
   }
   const hit={damage:stageStats.damage,flash:fx.some(x=>x.type==='contact'),
    delta:elapsedFight-before,offset:Contact.offset(),response:!!enemy.response,stop}
   const t=elapsedFight
   advance(1)
   const freeze=elapsedFight===t
   advance(25)
   const clear=Contact.offset()===null&&Contact.recoil(enemy)===null
   function reset(){
    Contact.reset();fx=[];cameraKick=hitPause=0
   }
   function impact(count=1,evt={main:true},amount=9,hp=200,k=0){
    const list=[]
    for(let i=0;i<count;i++){
     const actor={uid:i+2,k,x:hero.x+65,y:hero.y,hp}
     Contact.mark(actor,amount,'#fff',evt,null)
     list.push(actor)
    }
    const flash=fx.filter(f=>f.type==='contact')
    return {pause:hitPause,jolt:cameraKick,bursts:flash.length,offset:Contact.offset(),
      recoil:Contact.recoil(list[0]),weight:list[0].response.weight}
   }
   reset();const dot=impact(5,null,2)
   reset();const main=impact()
   reset();const boss=impact(1,{main:true},9,200,3)
   reset();const heavy=impact(19,{main:true,heavy:true},100)
   reset();const final=impact(1,{main:true},130,0,3)
   reset();Contact.defend({x:hero.x+40,y:hero.y},'perfect')
   const perfect=hitPause
   reset();Contact.defend({x:hero.x+40,y:hero.y},'guard')
   const blocked=hitPause
   reset();prefs.motion=false;const still=impact(9,{main:true,third:true},90)
   return {empty,hit,freeze,clear,dot,main,boss,heavy,final,perfect,blocked,still}
  })
  const {empty,hit,freeze,clear,dot,main,boss,heavy,final,perfect,blocked,still}=check
  assert.equal(empty,0)
  assert(hit.damage>0&&hit.flash&&hit.response&&hit.delta>0&&hit.stop>0&&freeze&&clear)
  assert(dot.pause===0&&dot.bursts===0&&dot.jolt===0)
  assert(main.offset[0]>0&&Math.abs(main.offset[1])<1e-5)
  assert(boss.weight<main.weight&&heavy.weight>main.weight)
  assert(heavy.pause>main.pause&&heavy.pause<=.052&&heavy.bursts<=6)
  assert(final.pause>heavy.pause&&final.pause<=.078)
  assert(perfect>blocked&&blocked>0)
  assert(still.pause===0&&still.bursts===0&&still.offset===null&&still.recoil===null&&still.jolt===0)
  console.log('Whiff, real hit, grouped 19-target strike, directional kick, boss, parry, DoT, motion off OK',hit.damage,hit.stop,final.pause)
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(String(e.stack||e).slice(0,620));process.exitCode=1})

