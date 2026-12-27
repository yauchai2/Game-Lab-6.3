'use strict'
// Use two separate Chrome processes. No room server, logging, external
// signalling or shared player data. Restrict both candidates to loopback.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const prepare=require('./tide-fixture.cjs')
const url=process.env.URL||pathToFileURL(__dirname+'/index.html').href
// Also exercise the packaged Beta on the private kit server. Never allow
// a public signalling endpoint or a selectable remote host in this test.
const pageURL=new URL(url)
if(pageURL.protocol!=='file:'&&!/^http:\/\/127\.0\.0\.1:\d+\/$/.test(url))throw Error('Use the local game build')
async function boot(browser,guest){
 const viewport=guest?{width:390,height:844}:{width:1280,height:720}
 const p=await browser.newPage({viewport,hasTouch:guest})
 p.setDefaultTimeout(22000)
 await p.addInitScript(()=>{
  const RTC=RTCPeerConnection
  window.RTCPeerConnection=class extends RTC{
   constructor(opt){super({...opt,iceServers:[]})}
   setRemoteDescription(d){
    const sdp=d.sdp.replace(/^(a=candidate:\S+ \d+ udp \d+ )\S+( \d+ typ host.*)$/gmi,'$1127.0.0.1$2')
    return super.setRemoteDescription({...d,sdp})
   }
  }
 })
 await p.goto(url)
 if(await p.locator('#venture').count())await p.click('#venture')
 await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero&&!document.querySelector("#arrival")')
 await p.evaluate(()=>{prefs.audio=false})
 return p
}
const click=(p,name)=>p.locator('[data-pair='+name+']').click()
async function link(a,b){
 for(const p of [a,b]){
  if(!await p.locator('#together[open]').count())await p.keyboard.press('o')
  if(await p.locator('[data-pair=retry]').count())await click(p,'retry')
  await click(p,'connect')
 }
 await click(a,'host');await click(b,'join')
 for(const [from,to] of [[a,b],[b,a]]){
  await from.waitForFunction(()=>document.querySelector('textarea[readonly]')?.value?.startsWith('FB18'))
  const code=await from.locator('textarea[readonly]').inputValue()
  await to.locator('textarea:not([readonly])').fill(code)
  await click(to,'send')
 }
 await Promise.all([a.waitForFunction('Duet.mode==="host"'),b.waitForFunction('Pairing.guest&&(Ferry.display.videoWidth>0||Ferry.display.naturalWidth>0)')])
}
const open=()=>chromium.launch({channel:'chrome',args:['--allow-loopback-in-peer-connection']})
;(async()=>{
 const a=await open(),b=await open(),errors=[]
 try{
  const [host,guest]=await Promise.all([boot(a,false),boot(b,true)])
  for(const p of [host,guest])p.on('pageerror',e=>errors.push(e.name))
  await link(host,guest)
  await prepare(host,'knight')
  await host.waitForFunction(()=>TideCrab.cur()?.live)
  const max=await host.evaluate(()=>{
   const b=TideCrab.cur()
   if(!b.duo||!world3D.state.partner)throw Error('Partner did not land')
   Object.assign(hero,Tide.here(-7,1.35))
   Object.assign(Duet.actor(),Tide.here(6.23,-.66))
   return b.max
  })
  console.log('Both characters arrived')
  await guest.keyboard.down('j')
  await host.waitForFunction(()=>TideCrab.cur().left[1]<TideCrab.cur().max[1])
  await guest.keyboard.up('j')
  assert(await host.evaluate(()=>world3D.state.partner&&dist(hero,Duet.actor())>11*METRE))
  await guest.waitForFunction(()=>document.querySelectorAll('.guestKey:not([hidden])').length>=3)
  const widthNeeded=await host.evaluate(()=>Math.max(...[hero,Duet.actor()].map(a=>Math.abs(projectPoint(a).x-600)+46))*2)
  await guest.waitForFunction(w=>{const r=Ferry.display.getBoundingClientRect();return 676*r.width/r.height>=w},widthNeeded)
  console.log('Guest shows both sides')
  if(process.env.CAPTURE)await guest.screenshot({path:process.env.CAPTURE+'/pair-portrait.png'})
  await guest.setViewportSize({width:844,height:390})
  const x=await host.evaluate(()=>Duet.actor().x)
  await guest.keyboard.down('a')
  await host.waitForFunction(x=>Duet.actor().x<x-31,x)
  await guest.keyboard.up('a')
  await host.evaluate(()=>{
   Object.assign(Duet.actor(),{...loc(hero),hp:1,inv:0,roll:0,ward:0})
   Duet.hurt(mobs[0],400)
  })
  await host.waitForFunction(()=>Duet.actor().hp<=0&&Duet.rescue>0)
  await host.waitForFunction(()=>Duet.actor().hp>0)
  await host.evaluate(()=>{Duet.down(mobs[0],100,false,null,'S')})
  await host.waitForFunction(()=>Duet.leadDown()&&Duet.rescue>0)
  await host.waitForFunction(()=>!Duet.leadDown()&&hero.hp>1)
  if(process.env.CAPTURE)await guest.screenshot({path:process.env.CAPTURE+'/pair-landscape.png'})
  const start=await host.evaluate(()=>TideCrab.cur().left)
  console.log('Both rescues passed')
  await guest.close({runBeforeUnload:true})
  await host.waitForFunction(()=>!Duet.active())
  assert.deepEqual(await host.evaluate(()=>TideCrab.cur().left),start)
  console.log('Progress preserved on disconnect')
  const again=await boot(b,true)
  await host.waitForFunction(()=>modal==='pair')
  await link(host,again)
  assert.deepEqual(await host.evaluate(()=>[TideCrab.cur().max,TideCrab.cur().left]),[max,start])
  assert.deepEqual(errors,[])
  console.log('OK • loopback • host + touch viewer • split positions • assist • rescue both ways • disconnect and rejoin')
 }finally{await Promise.all([a.close(),b.close()])}
})().catch(e=>{console.error(e.name,e.stack.split('\n').find(l=>l.includes('tide-pair-check')));process.exitCode=1})
