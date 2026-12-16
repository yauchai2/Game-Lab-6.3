'use strict'
const path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url')
const pw=require(process.env.PW||'playwright')
async function check(){
 const browser=await (process.env.WEBKIT?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  const p=await browser.newPage()
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{
   const raf=requestAnimationFrame
   window.requestAnimationFrame=f=>f.name==='loop'?0:raf(f)
  })
  await p.goto(pathToFileURL(path.resolve(process.env.SRC||path.join(__dirname,'index.html'))).href)
  await p.waitForFunction('typeof initialized!=="undefined"&&initialized')
  await p.evaluate(()=>{prefs.audio=false})
  const frames=n=>p.evaluate(n=>{
   const coord=()=>atHome()?Town.where.x:hero.x
   let v=0
   for(let j=0;j<n;j++){const x=coord();update(1/60);v=coord()-x}
   return {v,id:anim.id,effort:Stride.effort,dash:hero.dash,phase}
  },n)
  const key=p.keyboard
  for(const where of ['city','combat']){
   if(where==='combat')await key.press('Enter')
   await key.down('d')
   const walk=await frames(4)
   assert.equal(walk.id,'C01')
   await key.down('Shift')
   const run=await frames(14)
   assert.equal(run.id,'A02')
   assert.equal(run.dash,0)
   assert(walk.v>0)
   console.log(where,walk.v.toFixed(4),run.v.toFixed(4),'×'+(run.v/walk.v).toFixed(4))
   assert(Math.abs(run.v/walk.v-1.55)<.001)
   await key.up('Shift')
   const after=await frames(1)
   assert.equal(after.dash,0);assert.equal(after.id,'C01')
   await key.down('g')
   const fine=await frames(2)
   assert(fine.v<walk.v*.5)
   await key.up('g')
   await key.up('d')
   await key.down('a')
   await key.down('Space')
   if(where==='city'){
    const sprint=await frames(14)
    assert.equal(sprint.dash,0);assert.equal(sprint.id,'A02')
    assert(Math.abs(sprint.v/walk.v+1.55)<.001)
   }else{
    // No frame and no release between the key event and dodge acceptance.
    assert(await p.evaluate(()=>anim.id==='C08'&&hero.inv>0&&hero.dash>0&&anim.dir==='W'))
    const forward=await frames(3)
    assert(forward.v<0)
    await key.down('Space')
    const running=await frames(29)
    assert.equal(running.id,'A02');assert.equal(running.effort,1)
    assert(running.dash>0&&running.dash<forward.dash)
    await p.evaluate(()=>{hero.dash=.01})
    await frames(1);await key.down('Space')
    assert.equal((await frames(1)).dash,0)
   }
   await key.up('Space')
   assert.equal((await frames(1)).id,'C01')
   await key.up('a');await frames(2)
  }
  await key.down('Space')
  assert(await p.evaluate(()=>hero.dash>0&&anim.id==='C08'))
  await key.press('Escape')
  await key.up('Space');await key.press('Escape')
  assert(await p.evaluate(()=>!Stride.held()&&!Stride.effort))
  await p.evaluate(()=>{hero.dash=0;playMove('A01')})
  await key.press('Space')
  const evasion=await frames(1)
  assert(evasion.dash>0);assert.equal(evasion.id,'C08')
  await p.evaluate(()=>{
   Stride.clear();hero.dash=0;playMove('A01')
   touchStart({pointerId:9,clientX:62,clientY:311})
   touchMove({pointerId:9,clientX:62,clientY:311-76*scale})
  })
  assert.equal((await frames(10)).effort,1)
  await p.evaluate(()=>releaseThumb({pointerId:9}))
  assert.equal((await frames(1)).effort,0)
  assert.deepEqual(errors,[])
  console.log('OK sustained sprint, brief dodge, modal cancellation, long-band stick')
 }finally{await browser.close()}
}
check().catch(e=>{console.error(e);process.exitCode=1})
