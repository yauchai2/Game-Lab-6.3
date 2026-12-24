// Touch input and checkpoint regression in an isolated browser context.
const pw=require(process.env.PW||'playwright'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'),path=require('node:path')
;(async()=>{
 const b=await(process.env.WK?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
 const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 const err=[];p.on('pageerror',e=>err.push(e.message))
 await p.addInitScript(()=>{const raf=requestAnimationFrame;window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn)})
 const run=s=>p.evaluate(s)
 const url=process.env.URL||pathToFileURL(path.resolve(__dirname,'index.html')).href
 async function loaded(){
  // Packaged games start at the cover, including reloads and slot switches.
  if(await p.locator('#venture').count())await p.locator('#venture').tap()
  await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero&&!document.querySelector("#arrival")')
  await p.waitForTimeout(180)
 }
 await p.goto(url);await loaded()
 await run('prefs.music=.19;saveSettings();Object.assign(Town.where,Town.map.walk.push(103,93));FieldTools.save()')
 const town=await run('[Town.where.x,Town.where.z,prefs.music]')
 await p.goto(url+'?slot=rookie');await loaded()
 assert.equal(await run('prefs.music'),.6)
 await run('prefs.audio=false;start()')
 const setup=()=>run(`mobs=[mob(2,hero.x-69,hero.y),mob(2,hero.x+97,hero.y)];playMove('A01','E');renderUI();paintField()`)
 for(const selector of ['#fightButtons [data-key=KeyJ]','#spells [data-number="0"]']){
  await setup()
  await p.locator(selector).tap({timeout:3500})
  console.log(selector,await run('[hero.dir,anim.id,anim.aim]'))
  assert.ok(await run('anim.aim.x<-.99&&anim.aim.range===69'))
  assert.ok(await run('for(let i=0;i<55;i++)update(1/60);stageStats.damage>0'))
 }
 const roll=await run(`(()=>{
  const all=[]
  for(const hz of [30,60,120]){
   Object.assign(hero,toGame(destination()));hero.dash=0
   const h={...hero}
   action('Space',direction(1,0))
   for(let i=0;i<hz*.55;i++)update(1/hz)
   all.push(dist(h,hero))
  }
  return all
 })()`)
 console.log('roll',roll)
 assert.ok(roll.every(d=>Math.abs(d-230)<1))
 await run("home=true;reset(false);openModal('guide');Settings.go('more')")
 await p.locator('.tools13 summary').tap()
 await p.locator('#diagnostics').tap();await p.locator('#autoPlay').tap();await p.locator('#resume').tap()
 const step=n=>run(`(()=>{for(let i=0;i<${n};i++){FieldTools.tick(1/60,elapsed*1000);if(!modal)update(1/60)}return [phase,wave,stageStats?.kills,Math.round(hero.hp),saveOK,run.cleared]})()`)
 console.log(await step(410))
 await p.locator('#takeOver').tap()
 assert.equal(await run('autoStride'),null)
 const state='[phase,wave,hero.x,hero.y,hero.hp,stageStats?.kills,mobs.map(m=>[m.uid,m.hp,m.x,m.y]),remaining,elapsedFight,run.seed,gold,skills.map(s=>s.cd)]'
 const before=await run(state);assert.equal(before[0],'fight')
 await p.reload();await loaded()
 assert.deepEqual(await run(state),before)
 await p.keyboard.press('Escape');assert.equal(await run('modal'),'recover')
 await p.locator('#recoverGo').tap()
 await run("prefs.audio=false;openModal('guide');Settings.go('more');$('autoPlay').click();leave()")
 for(let i=0;i<30;i++){
  const info=await step(1200)
  if(['lose','victory'].includes(info[0]))break
 }
 console.log('AI',await run('[phase,wave,run.cleared]'))
 assert.ok(await run('run.cleared>=4'))
 await p.goto(url);await loaded()
 assert.deepEqual(await run('[Town.where.x,Town.where.z,prefs.music]'),town)
 assert.deepEqual(err,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
