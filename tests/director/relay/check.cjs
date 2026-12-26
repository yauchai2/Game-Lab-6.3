'use strict'
// Optional local TURN fixture for ferry-check.cjs. Build the executable in
// dist/ as documented in docs/testing/BETA-19-1.md. Never used by the game.
const assert=require('node:assert/strict')
const {spawn}=require('node:child_process')
const {randomBytes}=require('node:crypto')
const {createInterface}=require('node:readline')
const path=require('node:path')
async function start(mode){
 const proc=spawn(path.resolve(__dirname,'../../../dist/test-relay'),[mode],{stdio:['pipe','pipe','ignore']})
 const u=randomBytes(12).toString('hex'),pw=randomBytes(18).toString('hex')
 let summary,ack
 const ready=new Promise((resolve,reject)=>{
  proc.once('error',reject)
  proc.once('exit',()=>reject(Error('Relay startup failed')))
  createInterface({input:proc.stdout}).on('line',line=>{
   const [flag,...rest]=line.split(' '),[tx,miss,bytes,changed,q]=rest.map(Number)
   if(flag==='COUNT')summary={tx,miss,bytes,changed,q}
   if(flag==='READY'&&tx>0&&tx<65536)resolve(tx)
   if(flag==='ACK')ack?.()
  })
 })
 proc.stdin.on('error',()=>{})
 proc.stdin.write(u+'\n'+pw+'\n')
 const port=await ready
 return {
  async enter(p){
   const {hostname}=new URL(p.url())
   assert(['localhost','127.0.0.1','[::1]'].includes(hostname),'Local QA builds only')
   await p.locator('#together details summary').click()
   await p.evaluate(([port,u,pw])=>{
    const [a,b,c]=document.querySelectorAll('#together details input')
    a.value='turn:127.0.0.1:'+port+'?transport=udp';b.value=u;c.value=pw
    for(const e of [a,b,c])e.dispatchEvent(new Event('input',{bubbles:true}))
   },[port,u,pw])
  },
  get lost(){return summary?.miss||0},get hits(){return summary?.tx||0},
  cut(off){
   return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error('No acknowledgement from relay')),3000)
    ack=()=>{clearTimeout(timer);ack=null;resolve()}
    proc.stdin.write(off?'cut\n':'on\n')
   })
  },
  close(){
   proc.stdin.end('end\n')
   if(mode==='delay'&&summary)console.log('NETWORK',summary)
  }
 }
}

// Stop forwarding only at the local relay. Do not override the negotiated
// candidates, browser connection state, ICE timers or in-game clock.
async function interrupt(mode,{host,guest,binding,click,invite,fill,waitCode,admit}){
 await host.evaluate(()=>{
  const read=Duet.read,reset=Duet.resetKeys
  const trace=window.flow91={reset:false,last:0,mode:0,received:0}
  Duet.read=(v)=>{
   trace.mode=v;trace.last=performance.now();trace.received++
   return read(v)
  }
  Duet.resetKeys=()=>{
   if(trace.mode&&!trace.reset)trace.reset=Math.round(performance.now()-trace.last)
   trace.mode=0
   return reset()
  }
 })
 // Do not change either browser's ICE state, timers, transport or game.
 // Suppress outbound packets at this loopback TURN fixture only.
 await guest.keyboard.down('d')
 await host.waitForFunction('flow91.mode===2')
 await binding.cut(true)
 const blackout=Date.now()
 await guest.keyboard.up('d')
 await host.waitForFunction('flow91.reset&&flow91.mode===0',null,{timeout:3500})
 const reset=await host.evaluate(()=>flow91.reset)
 assert(reset<1500)
 const before=await host.evaluate(()=>[Duet.actor().x,Duet.actor().y])
 await host.waitForTimeout(800)
 const after=await host.evaluate(()=>[Duet.actor().x,Duet.actor().y])
 assert(Math.hypot(after[0]-before[0],after[1]-before[1])<.5,'drift')
 if(mode==='long'){
  const both=await Promise.all([host,guest].map(async p=>{
   await p.waitForFunction('!Ferry.online&&!!document.querySelector("[data-pair=retry]")',null,{timeout:23000})
   return Date.now()-blackout
  }))
  assert(await host.evaluate(()=>!Duet.mode&&!Ferry.online&&!Duet.actor()&&atHome()))
  assert(await guest.evaluate(()=>!Pairing.guest&&!Ferry.online))
  await binding.cut(false)
  console.log('Released pending input after',reset,'ms, offered retry on both ends at',both,'ms. Packets held back',binding.lost)
  await click(guest,'retry');await click(host,'retry');await click(host,'connect')
  await invite(host,guest)
  await fill(guest,await waitCode(host));await click(guest,'send')
  await admit(host,guest)
  await guest.waitForFunction('Ferry.display.videoWidth>0')
 }else{
  const pause=4200
  await host.waitForTimeout(Math.max(0,pause-(Date.now()-blackout)))
  const count=await host.evaluate(()=>flow91.received)
  await binding.cut(false)
  await host.waitForFunction('flow91.received>'+count+'&&flow91.mode===0',null,{timeout:10000})
  const restored=Date.now()-blackout-pause
  await guest.keyboard.down('a')
  await host.waitForFunction('flow91.mode===1')
  await guest.keyboard.up('a')
  await host.waitForFunction('flow91.mode===0')
  assert(await host.evaluate(()=>!!Duet.actor()&&Ferry.online&&atHome()))
  console.log('Released pending input after',reset,'ms, interactive after',pause,'ms gap +',restored,'ms, packets held back',binding.lost)
 }
 assert(binding.lost>0)
 await guest.waitForTimeout(800)
}
module.exports={start,interrupt}
