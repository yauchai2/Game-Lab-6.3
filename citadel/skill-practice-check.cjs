'use strict'
// Drive the regular game through the Lodge, not the separate film sampler.
// Exercise actual equipment and the disposable rehearsal checkpoint.
const pw=require('playwright'),assert=require('node:assert/strict'),path=require('path')
const file=name=>require('url').pathToFileURL(path.resolve(name)).href
;(async()=>{
const b=await(process.env.WK?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
try{
 const p=await b.newPage({viewport:{width:1152,height:648}})
 const errors=[]
 p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,200))})
 p.on('pageerror',e=>{console.log(e.message.slice(0,180));errors.push(e.message)})
 p.setDefaultTimeout(45000)
 const ev=s=>p.evaluate(s)

 await p.addInitScript(()=>{const raf=requestAnimationFrame;window.requestAnimationFrame=f=>f.name==='loop'?0:raf(f)})
 await p.goto(process.env.URL||file(path.join(__dirname,'index.html')))
 if(await p.locator('#venture').count())await p.click('#venture')
 await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero&&!document.querySelector("#arrival")')
 await ev("prefs.audio=false;prefs.motion=true;frameStep=1/60;profile.completed=31;profile.clears=25;prefs.selectedChapter=0;home=false;modal='';")
 for(let index=1;index<=27;index++){
  const id='G'+String(index).padStart(2,'0')
  const result=await p.evaluate(id=>{
   job=jobs.find(key=>guild[key].signature.includes(id))||
    (id==='G07'?'warrior':['G08','G09','G10'].includes(id)?'ranger':'mage')
   Voyage.set(job,0)
   reset(false);start();finishWave()
   const a=Voyage.arrange([Voyage.arm(job,0),id,'C07'])
   if(!a)throw Error('no place for '+id)
   inventory=a.map(({x,y,id,r})=>({...make(id,x,y),r}))
   hero.max=maxLife();hero.hp=hero.max-13;prepareLife()
   bought=offers[0];renderUI();paintField()
   window.snapshotPractice=()=>JSON.stringify([job,inventory,stash,hero.hp,hero.max,run,gold,bought,offers,wave,profile.wallet])
   window.prior=snapshotPractice()
   Lodge.rehearse()
   if(!lab?.practice||mobs.length!==3||skills[0].i.id!==id)throw Error('not practicing '+id)
   for(let j=0;j<42;j++){update(1/60);if(j%4===0)paintField()}
   const t=mobs[0],d=direction(t.x-hero.x,t.y-hero.y,id==='G27'?188:dist(hero,t))
   const origin=loc(hero)
   action(0,d)
   const key={G02:29,G03:14,G05:25,G07:102,G08:27,G11:34,G01:13,G04:14,G06:51,G12:34,G24:44,G27:28,
    G09:21,G10:21,G13:21,G14:35,G15:21,G16:33,G17:25,G18:23,G19:26,G20:34,G21:25,G22:21,G23:43,G25:21,G26:35}[id]
   let mirror=false,light=0
   for(let i=0;i<key;i++){
    update(1/60);paintField()
    mirror||=!!world3D.players.reflection?.visible
    light=Math.max(light,world3D.uniform.uSpellCount.value)
   }
   const s=skills[0]
   if(id==='G07'&&(hero.hp!==hero.max||hero.shield+s.absorbed!==s.v))throw Error('test hit pierced the ward')
   return {id,casts:s.casts,damage:s.damage,healed:s.healed,absorbed:s.absorbed,travel:dist(origin,hero),mirror,light,render:world3D.gl.getContext().getError()}
  },id)
  console.log(JSON.stringify(result))
  assert.equal(result.casts,1)
  assert(result.light>0&&result.render===0)
  if(id==='G27')assert(result.mirror&&result.travel>0&&result.travel<=188.00001)
  if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,'practice-'+(process.env.WK?'wk':'ch')+id+'.jpg'),quality:95})
  const after=await p.evaluate(()=>{
   for(let j=0;j<95;j++)update(1/60)
   const s=skills[0],damage=s.damage
   if(s.i.id==='G08'||s.i.id==='G07'){
    const previous=s.absorbed+s.healed
    // Advance past cooldown and any temporary effects, then try it again.
    for(let j=0;j<900&&s.cd>0;j++)update(1/60)
    if(s.cd>0)throw Error('cooldown did not finish')
    action(0,{x:1,y:0,range:182})
    for(let j=0;j<138;j++)update(1/60)
    if(s.casts!==2||s.absorbed+s.healed<=previous)throw Error('second rehearsal '+s.i.id)
    paintField()
   }
   exitLab();paintField()
   return [damage,prior===snapshotPractice(),world3D.players.reflection?.visible||false,world3D.uniform.uSpellCount.value]
  })
  console.log(id,'damage, restored, ghost, lights',after)
  assert((id==='G08'?result.healed>0:id==='G07'?result.absorbed>0:after[0]>0)&&after[1]&&!after[2]&&!after[3])
 }
 assert.deepEqual(errors,[])
 console.log('PASS all 27 equipped spells, repeated support tests and full practice restoration')
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
