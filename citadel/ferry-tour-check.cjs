'use strict'
// Long, wall-clock cross-engine session. Separate browser processes, real
// display and network loop; 2P sends key events through the shipped receiver.
// No fixed invites, remote servers, telemetry or credentials.
const assert=require('node:assert/strict')
const pw=require('playwright')
const path=require('node:path')
const direct=process.env.PAIR_TEST_NETWORK==='1'
const relay=process.env.PAIR_TEST_RELAY==='plain'
if(process.env.PAIR_TEST_RELAY)assert(direct&&relay,'Tours use a continuous local relay')
const server=require('./kit-fixture.cjs')(path.resolve(process.argv[2]),{rooms:!direct})
const webkit=()=>pw.webkit.launch(),chrome=()=>pw.chromium.launch({channel:'chrome'})
const count=Number(process.env.CHAPTERS||6)
assert(Number.isInteger(count)&&count>=1&&count<=6)
let next=0,held=0,errors=[]
function watch(p){
 p.setDefaultTimeout(40000)
 p.on('pageerror',err=>errors.push(err.name))
}
function hostFrame(){
 // Use the same game and pilot a player can select. Never grant stats,
 // skip a fight or reposition either adventurer.
 const v=Duet.actor(),s={online:Ferry.online&&Duet.mode==='host',home:atHome(),stage:phase,zone:wave,book:journey.chapter,
  party:Duet.role,delivery:!!run.tour18,modal:modal||'',pilot:FieldTools.playing,cleared:profile.completed||0,bits:0,frames:seenFrames}
 if(!v||!v.hp||phase!=='fight'||modal||clearing)return s
 const target=leg.active&&!Duet.leadDown()&&nearest(v).find(m=>m.hp>0&&!m.crystal&&clearShot(m,v,.13))||hero
 const dx=target.x-v.x,dy=target.y-v.y,d=Math.hypot(dx,dy)
 const reach=Duet.styles[Duet.role].reach
 if(d>(target===hero?55:reach*.64)){
  s.bits|=(Math.abs(dx)>d*.38?dx<0?1:2:0)|(Math.abs(dy)>d*.38?dy<0?4:8:0)
 }
 if(target!==hero&&d<=reach)s.bits|=v.ability<=0?64:16
 if(!v.dash&&hazards.some(h=>exposed(v,h)&&h.life-h.t<.29))s.bits|=32
 if(Object.keys(stageStats.sources||{}).some(k=>k.startsWith('同行')))s.helped=true
 return s
}
function readStamps(){
 // profile.completed is a chapter bitset. Optional deliveries have their
 // own per-chapter bitsets and need not be complete on a winning trip.
 const rows=Postroad.masks.map((mask,index)=>{
  const {total,count}=Postroad.record(index)
  const marks=profile.post18?.[index]||0
  if((marks&mask)!==marks||count!==marks.toString(2).replace(/0/g,'').length)throw Error('Postmark mismatch '+index)
  return {marks,total,count}
 })
 return {chapters:profile.completed||0,rows,count:rows.reduce((n,r)=>n+r.count,0),total:rows.reduce((n,r)=>n+r.total,0)}
}
async function steer(p,bits){
 const keys=['a','d','w','s','j','Space','k']
 for(let i=0;i<keys.length;i++){
  if((held^bits)&(1<<i))await p.keyboard[bits&(1<<i)?'down':'up'](keys[i])
 }
 held=bits
}
async function play(host,guest,binding){
 const url=(await server.listen(0))[0]
 watch(host);watch(guest)
 await Promise.all([host.goto(url+'?slot=rookie'),guest.goto(url+'join.html')])
 await host.click('#venture')
 await host.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero&&!document.querySelector("#arrival")')
 await host.keyboard.press('o')
 await host.click('[data-pair=connect]')
 if(direct){
  await Promise.all([binding.enter(host),binding.enter(guest)])
  await host.click('[data-pair=host]');await guest.click('[data-pair=join]')
  for(const [sender,recipient] of [[host,guest],[guest,host]]){
   await sender.waitForFunction(()=>document.querySelector('textarea[readonly]')?.value?.startsWith('FB18'))
   const code=await sender.locator('textarea[readonly]').inputValue()
   await recipient.locator('textarea:not([readonly])').fill(code)
   await recipient.click('[data-pair=send]')
  }
  await guest.waitForFunction('Pairing.guest&&Ferry.online&&Ferry.display.videoWidth>0')
  assert(binding.hits>0)
 }else{
  await host.click('[data-pair=roomNew]')
  await guest.getByLabel('輸入 6 位房號').fill(await host.locator('.pairRoom').innerText())
  await guest.click('[data-pair=roomJoin]')
  await guest.waitForFunction('Pairing.guest&&Ferry.online&&(Ferry.pictures>0||Ferry.display.naturalWidth>0)')
 }
 await host.waitForFunction('!modal&&Duet.mode==="host"')
 await guest.evaluate(()=>{
  window.paints=0
  const feed=Ferry.display
  if(feed instanceof HTMLVideoElement){
   if(!feed.requestVideoFrameCallback)throw Error('Missing video frame counter')
   feed.requestVideoFrameCallback(function present(){paints++;feed.requestVideoFrameCallback(present)})
  }else feed.addEventListener('load',()=>paints++)
 })
 await host.evaluate(()=>{
  window.seenFrames=0;prefs.audio=false
  requestAnimationFrame(function see(){seenFrames++;requestAnimationFrame(see)})
  document.getElementById('autoPlay').click()
 })
 const start=performance.now(),helped=new Set(),seen=new Set(),won=[]
 let key='',since=start,lastPrint=0,last=0,painted=0,updated=start,swapped=false,losses=0
 const sec=()=>Math.round((performance.now()-start)/1000)
 for(;sec()<3600;){
  const frame=await host.evaluate(hostFrame)
  const now=performance.now()
  const view=await guest.evaluate(()=>({painted:Ferry.pictures||paints,connected:Pairing.guest&&Ferry.online,len:localStorage.length}))
  assert(view.connected&&frame.online,'room disconnected')
  assert.equal(view.len,0,'receiver stored progress')
  assert.deepEqual(errors,[])
  if(view.painted!==painted){painted=view.painted;updated=now}
  const place=[won.length,losses,frame.home,frame.zone,frame.stage,frame.modal].join('/')
  if(key!==place){key=place;since=now;updated=now}
  if(frame.stage==='fight'&&!frame.modal){
   seen.add(place)
   if(frame.helped)helped.add(place)
   assert(now-updated<6500,'receiver stopped painting in battle')
  }
  if(now-since>185000)throw Error('No progress '+key)
  if(now-lastPrint>30000){
   const duration=(now-(lastPrint||start))/1000
   console.log(JSON.stringify({sec:sec(),key,won:won.length,losses,legs:seen.size,helped:helped.size,painted,frames:frame.frames,fps:duration>1?Math.round((frame.frames-last)/duration):null}))
   lastPrint=now;last=frame.frames
  }
  if(!swapped&&frame.stage==='shop'&&won.length<2){
   await guest.setViewportSize(won.length?{width:844,height:390}:{width:390,height:844})
   swapped=true
  }
  if(frame.stage!=='shop')swapped=false
  await steer(guest,frame.bits)
  if(frame.stage==='shop'&&performance.now()-next>1250){
   await guest.keyboard.press(String(1+frame.zone%4))
   next=performance.now()
  }
  if(frame.stage==='victory'||frame.stage==='lose'){
   if(frame.stage==='victory'){
    const n=won.length
    if(n<5)assert.equal(frame.book,n)
    else assert(frame.delivery)
    won.push(frame.zone)
    console.log('Clear',won.length,frame.zone,sec(),'chapterMask',frame.cleared,'stamps',(await host.evaluate(readStamps)).count)
    if(won.length===count)break
    assert.equal(frame.cleared,(1<<won.length)-1)
   }else assert(++losses<7,'too many retries')
   await host.waitForTimeout(850)
   await host.click('#finish button.green')
   continue
  }
  if(!frame.modal&&!frame.pilot){
   await host.evaluate(tour=>{
    if(tour&&atHome())Longway.embark(0,Dungeons.restore(0,{mode:2}))
    if(!FieldTools.playing)$('autoPlay').click()
   },won.length===5)
  }
  await host.waitForTimeout(175)
 }
 assert.deepEqual(won,[4,6,8,8,10,12].slice(0,count))
 assert(painted>150&&helped.size>=won.length)
 const travel=await host.evaluate(readStamps)
 assert.equal(travel.chapters,(1<<Math.min(count,5))-1)
 assert.equal(travel.total,31)
 const seconds=sec()
 await guest.click('[data-pair=hangup]')
 await host.waitForFunction('!Ferry.online&&!Duet.mode')
 await host.reload({waitUntil:'domcontentloaded'})
 await host.click('#venture')
 await host.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero&&!document.querySelector("#arrival")')
 assert.deepEqual(await host.evaluate(readStamps),travel,'postmarks changed after reload')
 assert.equal(await host.evaluate(()=>saveOK),true)
 assert.deepEqual(errors,[])
 console.log('PASS',JSON.stringify({direct,relay,sec:seconds,won,losses,legs:seen.size,helped:helped.size,painted,frames:last,travel}))
}
;(async()=>{
 const a=await(process.env.WK?webkit():chrome())
 let b,binding
 try{
  b=await(process.env.WK?chrome():webkit())
  if(direct)binding=relay?await require('../tests/director/relay/check.cjs').start('plain'):await require('./ferry-binding.cjs')()
  await play(await a.newPage({viewport:{width:1280,height:720}}),await b.newPage({viewport:{width:844,height:390},hasTouch:true}),binding)
 }finally{
  binding?.close()
  await Promise.all([a.close(),b?.close()])
 }
})().catch(e=>{
 console.error(e.name,e.message.split('\n')[0].slice(0,100),(e.stack||'').split('\n').filter(l=>l.includes('ferry-tour-check.cjs')).join('\n'))
 process.exitCode=1
}).finally(()=>server.close())
