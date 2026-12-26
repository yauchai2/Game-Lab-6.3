'use strict'
// Separate work per forced redraw from frame time (art-benchmark.cjs).
// The inventory normally holds one background frame. Capture the cost of
// redrawing it rather than counting the idle frames as free work.
const assert=require('node:assert/strict')
const pw=require('playwright')
const site=require('./kit-fixture.cjs')(process.argv[2],{rooms:false})
async function profile(browser,mobile,url){
 const viewport=mobile?{width:390,height:844}:{width:1440,height:810}
 const p=await browser.newPage({viewport,hasTouch:mobile,isMobile:mobile})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(()=>{
  const raf=requestAnimationFrame
  window.requestAnimationFrame=f=>f.name==='loop'?0:raf(f)
  let seed=9876
  window.reseed19=n=>{seed=n}
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 })
 await p.goto(url)
 await p.click('#venture')
 await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero&&!document.querySelector("#arrival")')
 await p.evaluate(()=>{
  Lodge.seed=()=>82971
  prefs.audio=false
  function advance(n){
   for(let i=0;i<n&&!modal;i++){
    update(1/60)
    if(i%12===0){frameStep=.04;paintField()}
   }
   frameStep=.042;paintField()
  }
  window.place19=(c,role,pair)=>{
   reseed19(18585+32*c)
   if(Duet.mode)Duet.stop()
   pausedJourney=null;profile=blankSky();profile.completed=31;profile.clears=36
   prefs.crowns=31;profile.routes={[c]:Dungeons.restore(c,{mode:0})}
   prefs.selectedChapter=c;job=role;home=true;modal='';reset(false,0)
   Voyage.set(role,0)
   if(pair)Duet.start('couch','mage')
   reseed19(52734+32*c)
   beginChapter(c)
   hero.inv=500
   Object.assign(hero,toGame(destination()))
   if(pair)Object.assign(Duet.actor(),{x:hero.x+120,y:hero.y+72})
   world3D.snap=true;advance(66);renderUI();advance(112)
  }
  advance(141)
 })
 for(const [name,chapter,role,pair] of [
  ['town'],['sack'],['brook',0,'knight'],['tide',1,'ranger'],
  ['forest',2,'mage'],['snow',3,'warrior'],['sky',4,'assassin'],['coop',1,'ranger',true]
 ]){
  if(name==='sack')await p.keyboard.press('b')
  if(name==='brook')await p.keyboard.press('Escape')
  const rows=await p.evaluate(([name,c,role,pair])=>{
   if(role)place19(c,role,pair)
   if((name==='sack')!==(modal==='outfit')||!!pair!==!!Duet.mode)throw Error('unexpected screen '+name)
   const w=world3D,g=w.gl,draw=g.render,info=g.info.render
   let frame
   g.render=function(scene,cam,...more){
    let tag=cam===w.sun?'shadow':cam===w.camera?'main':'extra'
    const calls=info.calls,tris=info.triangles,r=draw.call(g,scene,cam,...more)
    frame.push([tag,info.calls-calls,info.triangles-tris])
    return r
   }
   const sample=[]
   try{
    for(let i=0;i<32;i++){
     frame=[]
     for(let j=0;j<4;j++)if(!modal)update(1/60)
     frameStep=4/60;paintField()
     sample.push({frame,call:info.calls,tris:info.triangles,mobs:mobs.length,programs:g.info.programs.length,dpr:w.dpr,shadow:w.shadowSize,view:w.width,slice:w.slice,geo:g.info.memory.geometries,tex:g.info.memory.textures})
    }
   }finally{g.render=draw}
   return sample
  },[name,chapter,role,pair])
  assert.deepEqual(errors,[])
  assert.ok(rows.every(x=>x.call>0&&x.tris>0&&x.frame[0][0]==='shadow'&&x.frame[1][0]==='main'))
  console.log(JSON.stringify({viewport,name,rows}))
 }
 await p.close()
}
;(async()=>{
 const [url]=await site.listen(0)
 const b=await(process.env.WK?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  for(const mobile of [false,true])await profile(b,mobile,url)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>site.close())
