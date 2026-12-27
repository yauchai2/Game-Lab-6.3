'use strict'
// Verify the shipped recordings and the actual native media path. The silent
// test double below only models resource lifetimes. It produces no samples.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const assert=require('node:assert/strict')
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8')
const players=[]
let now=1000
const document={hidden:false}
class TestPlayer{
 constructor(src){this.src=src;this.paused=true;this.currentTime=0;players.push(this)}
 play(){this.paused=false;return Promise.resolve()}
 pause(){this.paused=true}
}
const fx=vm.runInNewContext(read('foley.js')+'\nFoley',{Audio:TestPlayer,performance:{now:()=>now},document})
const entries=Object.entries(fx.cues)
const ids=new Set([...fx.beds,...entries.flatMap(([,v])=>v.samples)])
const files=fs.readdirSync(path.join(__dirname,'foley')).filter(f=>f.endsWith('.mp3')).sort()
assert.deepEqual([...ids].map(id=>id+'.mp3').sort(),files)
assert.ok(entries.length>=200&&ids.size>=151&&fx.beds.length>=8)
for(const [id,v] of entries){
 assert.ok(v.samples.length>0&&v.gain>0&&v.gain<=1&&v.gap>0&&v.priority>=0,id)
}
for(const id of ids){
 assert.match(id,/^[a-z0-9-]+$/)
 const b=fs.readFileSync(path.join(__dirname,fx.source(id)))
 // MPEG-1 Layer III, 48 kHz. Reject mono before packaging.
 let h=0
 if(b.toString('ascii',0,3)==='ID3')h=10+((b[6]<<21)|(b[7]<<14)|(b[8]<<7)|b[9])
 assert.ok(b[h]===255&&(b[h+1]&254)===250&&((b[h+2]>>2)&3)===1&&(b[h+3]>>6)!==3,id)
}
for(const file of ['sound.js','score.js','foley.js','element-sound.js','spell-sound.js','web/receiver.js','tide-sound.js','title/screen.js','title/chase.js']){
 assert.doesNotMatch(read(file),/\b(?:AudioContext|webkitAudioContext|createOscillator|createBufferSource|createPeriodicWave|OscillatorNode)\b/,file)
}
const failures=[]
const p=fx.pool(2,id=>failures.push(id))
assert.equal(p.play('step-grass'),'grass1')
assert.equal(p.play('step-grass'),undefined)
now+=180
assert.equal(p.play('step-grass'),'grass2')
const late=players[0].onended
assert.equal(p.play('win'),'treasure')
assert.ok(players[0].paused)
late()
assert.equal(p.count,2)
p.play('lose')
assert.equal(p.count,2)
now+=180
assert.equal(p.play('step-grass'),undefined)
p.set(.6)
assert.ok(players.filter(a=>!a.paused).every(a=>a.volume>0&&a.volume<.6))
p.set(0)
assert.ok(players.every(a=>a.paused))
assert.equal(p.play('tap'),undefined)
p.set(1)
document.hidden=true
assert.equal(p.play('tap'),undefined)
document.hidden=false
p.play('tap')
players.find(a=>!a.paused&&a.src.endsWith('/tap.mp3')).onerror()
assert.deepEqual(failures,['tap'])
assert.equal(p.count,0)
p.play('heavy')
now+=500
players.find(a=>!a.paused).onplaying()
assert.equal(p.count,0)
now+=500
assert.equal(p.play('tide-bell'),'bell')
assert.equal(p.play('coin'),'coin')
p.stop('tide-')
assert.equal(p.count,1,'leaving the harbour should only stop its own sounds')
p.stop()
assert.equal(p.count,0)
console.log('PASS',entries.length,'cues,',ids.size,'stereo sources, rate limits, priority, staleness, volume and interruption')
require('./scene-fixture.cjs')(async page=>{
 const details=await page.evaluate(async (list)=>{
  const load=id=>new Promise((resolve,reject)=>{
   const a=new Audio()
   const finish=err=>{
    clearTimeout(timer)
    a.onloadedmetadata=a.onerror=null
    a.removeAttribute('src');a.load()
    if(err)reject(Error(id+' '+err));else resolve()
   }
   const timer=setTimeout(()=>finish('metadata timeout'),12000)
   a.preload='metadata'
   a.onloadedmetadata=()=>finish(Number.isFinite(a.duration)&&a.duration>0?null:'duration')
   a.onerror=()=>finish('error '+a.error?.code)
   a.src=Foley.source(id)
  })
  for(let j=0;j<list.length;j+=5)await Promise.all(list.slice(j,j+5).map(load))
  return {events:Object.keys(Foley.cues).length,surface:footfall()}
 },[...ids])
 assert.equal(details.events,entries.length)
 assert.ok(fx.cues[details.surface],details.surface)
 await page.evaluate(()=>{
  prefs.audio=false;mixSound()
  prefs.audio=true;prefs.music=0;prefs.ambience=.45;prefs.effects=.35
  document.addEventListener('pointerdown',()=>{initSound();mixSound();sound('slash')},{once:true})
 })
 await page.mouse.click(12,12)
 await page.waitForFunction(()=>mixer?.lastCue?.id==='slash'&&mixer.clips.meadow?.started)
 const result=await page.evaluate(()=>{
  const player=mixer.clips.meadow.player
  const active=player.loop&&!player.paused&&player instanceof HTMLAudioElement
  prefs.effects=0;mixSound();sound('win')
  const quiet=mixer.effects.count===0&&mixer.lastCue.id==='slash'
  prefs.audio=false;mixSound()
  return {active,quiet,stopped:Object.values(mixer.clips).every(t=>t.player.paused),errors:mixer.loadErrors}
 })
 assert.deepEqual(result,{active:true,quiet:true,stopped:true,errors:[]})
 console.log('PASS',process.env.WK?'WebKit':'Chrome','native metadata for all files, live footfall, ambience, effects and mute')
}).catch(e=>{console.error(e.stack?.slice(0,500));process.exitCode=1})
