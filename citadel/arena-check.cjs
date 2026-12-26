'use strict'
// Directional training fixtures. Run npm run test:journey for whole chapters with the pilot.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'),pw=require(process.env.PW||'playwright')
async function check(){
 const browser=await (process.env.WEBKIT?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  const p=await browser.newPage(),errors=[]
  p.on('pageerror',e=>errors.push(e.stack?.slice(0,550)))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,245))})
  await p.addInitScript(()=>{
   const raf=requestAnimationFrame
   window.requestAnimationFrame=f=>f.name==='loop'?0:raf(f)
  })
  await p.goto(pathToFileURL(path.resolve(process.env.SRC||path.join(__dirname,'index.html'))).href)
  await p.waitForFunction('typeof initialized!=="undefined"&&initialized')
  const vals=await p.evaluate(()=>{
   prefs.audio=false;profile.clears=5
   if(Voyage.ready('lab'))throw Error('unlocked rehearsal before first chapter')
   profile.completed=1
   const data=[],bonds=[]
   for(const j of jobs){
    home=true;moveToRole(j,0)
    const guildStart=JSON.stringify(snapshot())
    enterLab()
    if(!lab)throw Error('missing rehearsal after first chapter')
    const practice=(branch)=>{
     run.stance=branch;wave=2
     start()
     const a={x:1,y:0,range:167}
     remaining=1e3;spawn=1e3
     mobs=[71,158,224].map(dx=>mob(1,hero.x+dx,hero.y))
     mobs.forEach(m=>{m.hp=m.max=25000;m.frozen=50})
     return {a,targets:mobs.slice()}
    }
    const advanceFrames=n=>{for(let f=0;f<n;f++)update(1/60)}
    for(let b=0;b<3;b++){
     labLoadout(-1)
     const {a,targets}=practice(b)
     advanceFrames(12)
     if(stageStats.damage>0)throw Error('attacked without input')
     action('KeyJ',a)
     advanceFrames(24)
     paintField();advanceFrames(67)
     const vals=targets.map(m=>Math.round(m.max-m.hp))
     if(!vals[discipline().id==='codex'?1:0])throw Error(j+' '+discipline().id+' missed '+vals)
     data.push([j,discipline().id,...vals])
     virtualAim=a;keys.KeyK=true;action('KeyK',a);advanceFrames(65);keys.KeyK=false;advanceFrames(90)
     for(const code of ['KeyQ','KeyE','KeyF','Space']){action(code,a);advanceFrames(93)}
     if(!Number.isFinite(stageStats.damage))throw Error('Non-finite damage')
     labResult(false,true)
    }
    for(let k=0;k<2;k++){
     labLoadout(k)
     const {a}=practice(run.stance)
     action(0,a);advanceFrames(65);action(1,a);advanceFrames(25)
     paintField();advanceFrames(99)
     const line=[j,skills[0].i.id+'+'+skills[1].i.id,stageStats.combos,Math.round(stageStats.damage)]
     if(!stageStats.combos||!Number.isFinite(stageStats.damage))throw Error('invalid pair '+line.join(' '))
     bonds.push(line)
     labResult(false,true)
    }
    exitLab()
    if(guildStart!==JSON.stringify(snapshot()))throw Error('test wrote to adventure')
   }
   return {data,bonds}
  })
  console.table(vals.data);console.table(vals.bonds)
  assert.deepEqual(errors,[])
  assert.equal(vals.data.length,15);assert.equal(vals.bonds.length,10)
  const ranger=vals.data.filter(([k])=>k==='ranger')
  assert(ranger[0][4]>0&&ranger[1][3]===0&&ranger[2][3]>0)
  console.log('OK manual attacks, K/Q/E/F/space, new bonds, rehearsal restore')
 }finally{await browser.close()}
}
check().catch(e=>{console.error(e.stack?.slice(0,1300));process.exitCode=1})
