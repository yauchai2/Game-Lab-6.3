'use strict'
// Exercise real HTML media, including the time after the browser's transient
// activation expires. Do not treat a resolved play() as proof of advancement.
const assert=require('node:assert/strict'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const pw=require('playwright')
;(async()=>{
 const webkit=!!process.env.WK
 const browser=await(webkit?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 const page=await browser.newPage({viewport:{width:1280,height:720},hasTouch:webkit})
 const errors=[]
 const ev=(...args)=>page.evaluate(...args)
 const wait=(fn,arg,timeout=9200)=>page.waitForFunction(fn,arg,{timeout})
 const check=async name=>{
  try{await wait(id=>{
   const t=mixer.clips[id]
   return t?.started&&!t.player.paused&&t.player.currentTime>.075&&t.player.volume>0&&t.target>0
  },name)}catch{
   const status=await ev(id=>{
    const t=mixer?.clips[id]
    return [id,mixer?.scene,mixer?.active,mixer?.accent,t?.started,t?.player.currentTime,t?.player.paused,t?.blocked,mixer?.loadErrors]
   },name)
   throw Error('No playback '+JSON.stringify(status))
  }
 }
 page.on('pageerror',e=>errors.push(e.message.slice(0,140)))
 try{
  await page.addInitScript(()=>{
   const raf=requestAnimationFrame
   window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn)
   const play=HTMLMediaElement.prototype.play
   window.scoreLog=[]
   HTMLMediaElement.prototype.play=function(){
    if(window.farbound?.waiting&&this.loop)window.introPlayer=this
    if(typeof mixer!=='undefined'&&mixer){
     const item=Object.entries(mixer.clips).find(([,v])=>v.player===this)
     if(item)scoreLog.push(item[0])
    }
    return play.apply(this,arguments)
   }
  })
  const requests=[]
  page.on('request',r=>{if(r.url().endsWith('.mp3'))requests.push(r.url().split('/').pop())})
  await page.goto(process.env.URL||pathToFileURL(path.join(__dirname,'index.html')).href)
  if(await page.locator('#venture').count()){
   assert.equal(requests.length,0)
   await page.keyboard.press('f')
   await wait(()=>window.introPlayer?.currentTime>.1&&!introPlayer.paused)
   await page.click('#volume')
   assert(await ev(()=>introPlayer.paused&&farbound.audio===false))
   await page.click('#volume')
   await wait(()=>!introPlayer.paused)
   await page.click('#venture')
   console.log('PASS title gesture, loop, mute and resume')
  }
  await wait(()=>typeof initialized!=='undefined'&&initialized&&!!hero&&!document.querySelector('#arrival'),null,45000)
  if(!await ev(()=>!!mixer))await page.keyboard.press('F9')
  await check('town')
  await wait(()=>!window.introPlayer||introPlayer.paused||introPlayer.src!==farbound.titleSong)
  assert.deepEqual(await ev(()=>{
   const songs=Score.catalogue(Atlas.chapters)
   return [songs.length,new Set(songs.map(x=>Score.source(x.id))).size,songs.filter(x=>x.once).length,songs.filter(x=>x.remade).length]
  }),[22,22,4,7])
  await ev(()=>{prefs.music=.22;prefs.ambience=.09;prefs.effects=.13;mixSound()})
  await page.waitForTimeout(5250)
  await ev(()=>{home=false;phase='fight';modal='';leg.danger=true;leg.isBoss=false;mixSound();sound('forge')})
  await check('battle')
  await page.waitForTimeout(950)
  const time=await ev(()=>mixer.clips.battle.player.currentTime)
  await ev(()=>{leg.danger=false;mixSound()})
  await check('camp')
  await wait(()=>!mixer.clips.battle)
  await ev(()=>{leg.danger=true;mixSound()})
  await check('battle')
  assert(await ev(()=>mixer.clips.battle.player.currentTime)>=time,'Music went back to the first bar')
  await ev(()=>{leg.isBoss=true;mixSound()})
  await check('rival')
  assert(await ev(()=>mixer.clips.boss.player.paused))
  await ev(()=>{for(let i=0;i<6;i++){modal=i%2?'':'guide';mixSound()}})
  await check('boss')
  assert(await ev(()=>scoreLog.filter(k=>k==='rival').length===1&&!mixer.accent))
  await ev(()=>{leg.danger=false;mixSound();leg.danger=true;mixSound()})
  assert(await ev(()=>scoreLog.filter(k=>k==='rival').length===1))
  console.log('PASS idle transition, continuity between rooms, entrance once per boss')
  await ev(()=>{
   wave=12;run.tour18={stops:[0,1,2,3,4,0]};leg={...leg};mixSound()
  })
  await check('rival');await check('postwhale')
  assert(await ev(()=>mixer.active==='postwhale'&&scoreLog.filter(k=>k==='rival').length===2))
  await ev(()=>{phase='lose';leg.danger=false;mixSound()})
  await check('setback')
  await wait(()=>mixer.active==='camp'&&mixer.clips.camp?.started&&mixer.clips.camp.target<.05)
  await ev(()=>{phase='victory';mixSound()})
  await check('clear')
  await wait(()=>mixer.clearDone&&mixer.active==='camp',null,12500)
  await ev(()=>{mixSound();mixSound()})
  assert(await ev(()=>scoreLog.filter(s=>s==='clear').length===1))
  console.log('PASS return boss, defeat and victory reach their correct next scene')
  await ev(()=>{
   delete run.tour18;wave=1;profile.completed=31;profile.lastLetter18=true;Homecoming.back()
  })
  await check('homecoming')
  assert(await ev(()=>Homecoming.active&&mixer.active==='homecoming'))
  await ev(()=>{Homecoming.tick(.4);Homecoming.finish()})
  await check('town')
  await wait(()=>!mixer.clips.homecoming)
  await ev(()=>{prefs.music=0;mixSound()})
  await wait(()=>!mixer.clips.town)
  assert(await ev(()=>mixer.clips.meadow.started&&!mixer.clips.meadow.player.paused))
  await ev(()=>{prefs.music=.2;mixSound()})
  await check('town')
  assert.deepEqual(await ev(()=>{
   prefs.audio=false;mixSound()
   return [mixer.state,Object.values(mixer.clips).every(t=>t.player.paused),mixer.loadErrors,mixer.effects.stats.blocked]
  }),['paused',true,[],0])
  assert.deepEqual(errors,[])
  console.log('PASS ending, skip, independent music volume, mute, no media errors')
 }catch(e){
  if(errors.length)console.log('Page errors',errors.slice(0,3))
  throw e
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack?.slice(0,650));process.exitCode=1})
