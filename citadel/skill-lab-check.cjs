'use strict'
// Build with python3 -B build.py --skill-lab --out <folder>, then run
// node skill-lab-check.cjs <folder>/FARBOUND-Twelve.html. WK=1 selects WebKit.
const pw=require('playwright'),assert=require('node:assert/strict'),path=require('path')
const file=name=>require('url').pathToFileURL(path.resolve(name)).href
;(async()=>{
const b=await (process.env.WK?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
try{
 const p=await b.newPage({viewport:{width:1280,height:720},reducedMotion:'no-preference'})
 const errors=[]
 p.on('console',e=>{if(e.type()==='error'){console.log(e.text().slice(0,350));errors.push(e.text().slice(0,120))}})
 p.on('pageerror',e=>{console.log(e.stack.slice(0,500));errors.push(e.message)})
 p.on('request',e=>{if(e.url().startsWith('http'))errors.push(e.url().slice(0,80))})
 p.setDefaultTimeout(48000)
 const ev=s=>p.evaluate(s)
 const url=file(process.argv[2]||path.join(__dirname,'../FARBOUND-Twelve.html'))
 await p.goto(url)
 await p.waitForSelector('#tryFire',{state:'visible'})
 await p.waitForTimeout(540)
 const state=()=>ev('[phase,modal,anim.id,skills[0].i.id,skills[0].casts,skills[0].damage,mixer?.a.state,mixer?.loadErrors,localStorage.length,world3D.gl.getContext().getError()]')
 const shot=n=>process.env.SHOTS&&p.screenshot({path:path.join(process.env.SHOTS,(process.env.WK?'wk':'ch')+n+'.jpg'),quality:93})
 console.log(await state())
 assert.equal((await state())[3],'G02')
 assert.equal(await p.locator('#spellRoomNav [data-id]').count(),12)
 await shot('idle')
 await p.click('#tryFire');await p.waitForFunction('skills[0].damage>0');console.log(await state());assert.equal((await state())[5],40)
 await p.keyboard.press('s')
 await p.keyboard.press('2')
 await p.waitForFunction('skills[0].i.id==="G04"&&skills[0].damage>0')
 await p.waitForTimeout(215);await shot('lightning');console.log(await state());assert.equal((await state())[5],105)
 await p.keyboard.press('s')
 await p.click('#tryRock')
 await p.waitForFunction('skills[0].i.id==="G06"&&skills[0].damage===220')
 assert.equal(await ev('job'),'mage')
 console.log('G06',await state())
 await shot('impact')
 await p.keyboard.press('4')
 await p.waitForFunction('skills[0].i.id==="G12"&&skills[0].damage>0')
 const left=await ev('hero.x')
 await p.waitForFunction('skills[0].zones.length===1&&skills[0].zones[0].life<3.7')
 assert(await ev('hero.x')>left)
 assert(await ev('skills[0].zones[0].center===hero'))
 await shot('ice')
 console.log('G12',await state())
 await p.click('#tryRain')
 await p.waitForFunction('skills[0].i.id==="G24"&&skills[0].damage===288')
 assert.equal(await ev('job'),'ranger')
 console.log('G24',await state())
 await shot('rain')
 await p.keyboard.press('s')
 await p.keyboard.press('6')
 await p.waitForFunction('skills[0].i.id==="G27"&&skills[0].damage===94')
 assert.equal(await ev('job'),'assassin')
 console.log('G27',await state())
 await shot('step')
 await p.keyboard.press('s')
 assert(await ev("['mirrorDraw','mirrorSlip','mirrorLand'].every(k=>mixer.last[k]>=0)"))
 assert.equal(await ev('mixer.loadErrors.length'),0)
 assert(await ev("['fallingRock','rockHit','iceOpen','iceRipple0','skyBow','gust0','gust1','gust2'].every(k=>mixer.last[k]>=0)"))
 await p.keyboard.press('7')
 await p.waitForFunction('skills[0].i.id==="G02"&&skills[0].damage===144')
 assert(await ev("skills[0].zones[0].center!==hero&&hero.x<skills[0].zones[0].center.x-6*METRE"))
 await shot('hearth')
 await p.keyboard.press('8')
 await p.waitForFunction('skills[0].i.id==="G03"&&skills[0].damage===32')
 assert(await ev('mobs[0].slow>0&&mobs[0].rate===.25&&!mobs[1].slow&&mobs[1].hp===1200'))
 await shot('shatter')
 await p.keyboard.press('9')
 await p.waitForFunction('skills[0].i.id==="G05"&&skills[0].damage===120')
 assert(await ev('skills[0].zones[0].center===hero'))
 await shot('whirl')
 await p.keyboard.press('0')
 await p.waitForFunction('skills[0].i.id==="G07"&&skills[0].absorbed>0')
 assert(await ev('job==="warrior"&&hero.hp===60&&hero.shield+skills[0].absorbed===55&&SpellStage.elements.guarded()'))
 await shot('ward')
 await p.waitForFunction('hero.shield===0&&mixer.last.wardPop>=0')
 await p.keyboard.press('-')
 await p.waitForFunction('skills[0].i.id==="G08"&&skills[0].healed===26')
 assert(await ev('job==="ranger"&&hero.hp===86&&allies().length===2&&allies().every(m=>m.hp===24)'))
 await shot('mend')
 await p.keyboard.press('=')
 assert.equal(await ev('document.activeElement.id'),'tryTide')
 await p.waitForFunction('skills[0].i.id==="G11"&&skills[0].damage===114')
 await p.waitForTimeout(215);await shot('tide')
 assert(await ev("['hearth0','hearth1','hearth2','hearth3','shardCast','crystalBreak','whirl0','whirl1','whirl2','wardRise','wardTap','wardPop','springHarp','waveBreak'].every(k=>mixer.last[k]>=0)"))
 assert.equal(await ev('mixer.loadErrors.length'),0)
 await p.click('#trySound')
 await p.setViewportSize({width:390,height:844})
 await p.waitForTimeout(500);await shot('mobile')
 await p.click('#tryMirror');await p.waitForFunction('skills[0].damage===94')
 assert.equal(await ev('prefs.audio'),false)
 await p.click('#tryFire');await p.waitForFunction('skills[0].damage===40')
 await p.keyboard.press('b')
 const second=await p.evaluate(()=>{
  const ids=[]
  for(let i=0;i<1770;i++){
   skillLab.step(1/60)
   if(ids.at(-1)!==skills[0].i.id)ids.push(skills[0].i.id)
  }
  if($('tryBatch').getAttribute('aria-pressed')!=='false')throw Error('second playlist did not end')
  return ids
 })
 assert.deepEqual(second,['G02','G03','G05','G07','G08','G11'])
 await p.keyboard.press('a')
 const playlist=await p.evaluate(()=>{
  const events=[],last=[]
  for(let i=0;i<3480;i++){
   skillLab.step(1/60)
   const s=skills[0]
   if(last.at(-1)!==s.i.id){last.push(s.i.id);events.push([s.i.id,0])}
   events.at(-1)[1]=s.damage
   if(i%63===0)skillLab.draw()
  }
  if($('tryAll').getAttribute('aria-pressed')!=='false')throw Error('playlist did not end')
  return events
 })
 console.log('all',playlist)
 assert.deepEqual(playlist.map(([id])=>id),['G01','G04','G06','G12','G24','G27','G02','G03','G05','G07','G08','G11'])
 assert.deepEqual(playlist.filter(a=>a[0]!=='G12').map(([,d])=>d),[40,105,220,288,94,144,32,120,0,0,114])
 assert(playlist[3][1]>=160&&playlist[3][1]<300)
 for(const [width,height] of [[320,568],[390,844],[430,932],[768,1024],[568,320],[844,390],[1024,620],[1200,680],[1440,900]]){
  await p.setViewportSize({width,height})
  const layout=await p.evaluate(()=>{
   const buttons=[...document.querySelectorAll('#spellRoom button')]
   const bad=buttons.filter(b=>{
    const r=b.getBoundingClientRect()
    if(r.left<0||r.right>innerWidth+.5||r.bottom>innerHeight+.5||r.top<0||b.scrollWidth>b.clientWidth+1)return true
    return !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
   })
   return bad.map(b=>[b.id,b.clientWidth,b.scrollWidth])
  })
  assert.deepEqual(layout,[],width+'x'+height+' '+JSON.stringify(layout))
  if(width===320||width===568)await shot(String(width))
 }
 await p.setViewportSize({width:760,height:370})
 await p.waitForTimeout(180)
 await shot('wide')
 await p.keyboard.press('a')
 await p.keyboard.press('5')
 assert.equal(await ev("$('tryAll').getAttribute('aria-pressed')"),'false')
 await p.waitForFunction('skills[0].damage===288')
 assert.equal(await ev('world3D.gl.getContext().getError()'),0)
 console.log(await state())
 assert.equal(await ev('localStorage.length'),0)
 // Interruption and replay must clear the reflected character immediately.
 await p.evaluate(()=>{
  prefs.audio=false
  skillLab.setScene('G27')
  skillLab.trigger()
  for(let i=0;i<22;i++)skillLab.step(1/60)
  skillLab.draw()
  if(!world3D.players.reflection?.visible)throw Error('missing afterimage')
  skillLab.setScene('G01')
  skillLab.draw()
  if(world3D.players.reflection.visible||!world3D.players.hero.visible||world3D.uniform.uSpellCount.value)throw Error('stale afterimage')
 })
 // The OS motion preference can change while the sampler is open.
 // Existing MediaQueryLists update at a rendering opportunity in WebKit.
 await p.evaluate(()=>{
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  window.reducedApplied=false
  motion.addEventListener('change',e=>{window.reducedApplied=e.matches},{once:true})
 })
 await p.emulateMedia({reducedMotion:'reduce'})
 await p.waitForFunction('window.reducedApplied===true')
 const quieter=await p.evaluate(()=>{
  skillLab.setScene('G27')
  skillLab.trigger()
  let peak=0,ghost=false
  for(let j=0;j<32;j++){
   skillLab.step(1/60)
   if(j%3!==0)continue
   skillLab.draw()
   ghost||=!!world3D.players.reflection?.visible
   peak=Math.max(peak,world3D.uniform.uSpellCount.value)
  }
  return [skills[0].damage,peak,ghost,localStorage.length]
 })
 assert.deepEqual(quieter,[94,0,false,0])
 assert.deepEqual(errors,[])
 console.log('PASS twelve casts, sound, playlist, interruption, reduced motion and isolated storage')
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
