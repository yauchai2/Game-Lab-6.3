'use strict'
// Unmodified browser frame loop. Use an isolated local build and a fresh profile.
const pw=require('playwright'),assert=require('node:assert/strict')
const server=process.argv[2]?require('./kit-fixture.cjs')(process.argv[2],{rooms:false}):null
const mobile=!!process.env.MOBILE
const wide={width:844,height:390},tall={width:390,height:844}
const length=Number(process.env.SECONDS_TO_TEST||7200)
if(!Number.isInteger(length)||length<15)throw Error('Set a run time of at least 15 seconds')
;(async()=>{
 const base=server?(await server.listen(0))[0]:'http://127.0.0.1:18963/beta/'
 const b=await (process.env.WK?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  const p=await b.newPage({viewport:mobile?tall:{width:1280,height:720},isMobile:mobile,hasTouch:mobile})
  let orientation=0
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(base+'?slot=rookie')
  if(mobile)await p.tap('#venture')
  else await p.click('#venture')
  await p.waitForFunction(()=>!document.querySelector('#arrival')&&initialized&&hero)
  await p.evaluate(rotate=>{
   prefs.audio=false
   window.rt={runs:0,frames:0,times:[],last:performance.now(),age:0,key:''}
   $('autoPlay').click()
   // Observe the shipping RAF loop. Only direct the next departure and
   // the second player's seven buttons. No progress or health is granted.
   rt.completed=[];rt.zones=0;rt.previous=''
   function depart(){
    rt.completed.push([journey.chapter,job,!!Duet.mode,phase,wave,!!run.tour18])
    rt.runs++
    if(Duet.mode)Duet.stop()
    home=true
    const c=rotate?Dungeons.sizes.findIndex((_,i)=>!(profile.completed&1<<i)):0
    const solved=c<0,pick=solved?rt.runs%6:c
    const n=rotate?rt.runs%jobs.length:0
    if(rotate){job=jobs[n];Voyage.set(job,rt.runs%3);prefs.selectedChapter=pick%5}
    reset(false);renderUI()
    if(rotate&&rt.runs%2)Duet.start('couch',jobs[(n+1)%jobs.length])
    if(!FieldTools.playing)$('autoPlay').click()
    if(solved&&pick===5)Longway.embark(0,Dungeons.restore(0,{mode:2}))
   }
   function ally(){
    const v=Duet.actor()
    if(!v)return
    if(!v.hp||modal||phase!=='fight'||clearing)return Duet.read(0)
    const foe=leg.active&&nearest(v).find(m=>m.hp>0&&!m.crystal&&clearShot(m,v,.13))
    const target=Duet.leadDown()||!foe?hero:foe
    const dx=target.x-v.x,dy=target.y-v.y,d=Math.hypot(dx,dy)
    let bits=0
    if(d>(target===hero?42:Math.min(172,Duet.styles[Duet.role].reach*.6))){
     bits|=(Math.abs(dx)>d*.37?dx<0?1:2:0)|(Math.abs(dy)>d*.37?dy<0?4:8:0)
    }
    if(foe&&dist(foe,v)<Duet.styles[Duet.role].reach)bits|=v.ability<=0?64:16
    if(hazards.some(h=>exposed(v,h)&&h.life-h.t<.29)&&!v.dash)bits|=32
    Duet.read(bits)
   }
   function frame(now){
    rt.frames++
    if(now>rt.last)rt.times.push(now-rt.last)
    rt.last=now
    if(ended())depart()
    if(rotate)ally()
    const key=[rt.runs,home,phase,wave].join('/')
    if(phase==='fight'&&rt.previous!==key){rt.zones++;rt.previous=key}
    if(rt.key!==key){rt.key=key;rt.age=now}
    requestAnimationFrame(frame)
   }
   requestAnimationFrame(frame)
  },process.env.ROTATE==='1')
  const start=performance.now()
  while(performance.now()-start<length*1000){
   await p.waitForTimeout(Math.min(30000,Math.max(1000,length*1000-(performance.now()-start))))
   const row=await p.evaluate(()=>{
    const a=rt.times.splice(0).sort((x,y)=>x-y)
    return {runs:rt.runs,zones:rt.zones,chapter:journey.chapter,role:job,duo:!!Duet.mode,key:rt.key,frames:rt.frames,samples:a.length,p50ms:a[Math.floor(.5*a.length)],p95ms:a[Math.floor(.95*a.length)],heap:performance.memory?.usedJSHeapSize,age:performance.now()-rt.age,modal,saveOK,hidden:document.hidden,...world3D.gl.info.memory}
   })
   const seconds=(performance.now()-start)/1000
   console.log(JSON.stringify({seconds,...row,engine:b.browserType().name(),viewport:p.viewportSize()}))
   if(mobile&&seconds<length-1&&seconds>=180*(orientation+1)){
    await p.setViewportSize(++orientation%2?wide:tall)
    await p.waitForFunction(w=>innerWidth===w, p.viewportSize().width)
   }
   assert.deepEqual(errors,[])
   assert.ok(row.samples>0&&!row.hidden&&!row.modal&&row.saveOK&&row.age<240000)
  }
  console.log('PASS',length,JSON.stringify(await p.evaluate(()=>rt.completed)))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server?.close())
