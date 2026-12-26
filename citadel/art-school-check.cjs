'use strict'
// One ordinary kit, the resonance kit, and an overlapping volley for each
// school. Replay a second packaged revision by passing its loopback URL.
// Use SNAP_ART for optional scene stills. RESULTS saves the gameplay side
// only, not timers, render counts or machine-specific paths.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
require('./scene-fixture.cjs')(async p=>{
 const comparisons=[]
 const out=process.env.SNAP_ART
 if(out)fs.mkdirSync(out,{recursive:true})
 await p.evaluate(()=>{
  prefs.audio=false;prefs.motion=true;prefs.minimal=true;prefs.tips=false
  let seed
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const drawn=new Set(),require19=typeof SchoolArt!=='undefined'
  if(require19){
   const original=SchoolArt.trace
   SchoolArt.trace=(b,f,t)=>{
    const painted=original(b,f,t)
    if(painted)drawn.add(f.motif)
    return painted
   }
  }
  window.review19=(k,n,mode,save)=>{
   const fail=m=>{throw Error([k,n,mode,m].join(' '))}
   seed=5201+n*37+mode
   if(lab)exitLab()
   for(const dialog of document.querySelectorAll('dialog.road9')){dialog.close();dialog.remove()}
   home=true;job=k;profile=blankSky();modal='';pausedJourney=null
   profile.completed=1;profile.clears=4;profile.schools9={[k]:n}
   prefs.selectedChapter=0;Voyage.set(k,mode);reset(false,mode)
   const kit=inventory.map(i=>i.id)
   Lodge.rehearse(mode?{rehearsal18:true}:{trialBag:inventory})
   const a=hero.school,id=k+n
   if(a?.id!==id)fail(a?.id+' kit')
   const near=mobs[0],origin=loc(hero)
   // Keep a direct and two bouncing targets even at a seam in the map.
   for(const [j,m] of mobs.entries())Object.assign(m,{x:hero.x+[83,136,107,34,-86][j],y:hero.y+[14,-49,104,-64,24][j]})
   hero.dir='E';playMove('A01','E')
   frameStep=.09;world3D.snap=true;paintField()
   for(let i=0;i<10;i++){frameStep=.09;paintField()}
   drawn.clear()
   const moves=()=>{
    a.ready=0
    Schools.cast()
    hero.rollStart={x:origin.x-70,y:origin.y-42}
    if(!['knight4','ranger3'].includes(id))Schools.roll()
    const force=id==='warrior2'?5:['knight4','warrior3','assassin4'].includes(id)?3:1
    for(let i=0;i<force;i++)learnContact({main:true,heavy:true},near)
    if(id==='knight4')Schools.roll()
    if(id==='ranger2')Schools.death(near)
   }
   const score=[]
   seed=55121+n*781
   moves()
   if(mode===2){
    // Counter a real enemy tell while firing another salvo.
    const o=mob(1,near.x+64,near.y)
    mobs.push(o);o.stun=1e6;o.hp=o.max=1e6
    Seasons.tell(o)
    for(let i=0;i<13;i++)dart({from:loc(hero),key:'重疊',type:'shortbow',suppress:true},
      turned({x:1,y:0},(i-6)*.156),8,'shortbow',{length:191,pierce:true})
   }
   let best=null
   for(let j=1;j<=207;j++){
    elapsed+=1/60;elapsedFight+=1/60
    for(const f of fx)f.t+=1/60
    fx=fx.filter(f=>f.t<f.life)
    if(mode===2&&j===24)moves()
    updateSkills(1/60);Schools.tick()
    if([3,10,17,29,36,46,68,104,167,207].includes(j)){
     const mark=fx.length
     frameStep=.04
     const before=stageStats.damage
     paintField()
     if(stageStats.damage!==before||fx.length!==mark)fail('render changed attack')
     if(world3D.gl.getContext().getError()!==0)fail('WebGL')
     if(save&&j===({knight1:10,knight2:17,knight4:10,warrior1:17,warrior3:10,warrior4:10,mage1:10,mage2:29,mage3:17,mage4:10,ranger2:10,ranger3:17,ranger4:10,assassin0:10,assassin1:29,assassin4:17}[id]||3))
      best=world3D.canvas.toDataURL('image/jpeg',.92)
     score.push([j,stageStats.damage,hero.shield,a.marks.length,...mobs.map(m=>[m.hp,Math.round(m.x),Math.round(m.y),m.toxic||0,m.wound||0,m.frozen>0])])
    }
   }
   if(require19&&!drawn.has(id))fail('no school motif '+[...drawn].join('/'))
   if(!score.every(r=>Number.isFinite(r[1])))fail('damage')
   return {id,mode,kit:mode?inventory.map(i=>i.id):kit,score,best,require19}
  }
 })
 for(const role of ['knight','warrior','mage','ranger','assassin']){
  for(let n=0;n<5;n++)for(let mode=0;mode<3;mode++){
   const {best,require19,...data}=await p.evaluate(([k,n,f,s])=>review19(k,n,f,s),[role,n,mode,!!out])
   if(best)fs.writeFileSync(path.join(out,data.id+'-'+mode+'.jpg'),Buffer.from(best.split(',')[1],'base64'))
   comparisons.push(data)
  }
  console.log('PASS',role,'5 schools × 3 conditions')
 }
 assert.equal(comparisons.length,75)
 if(process.env.RESULTS)fs.writeFileSync(process.env.RESULTS,JSON.stringify(comparisons))
 console.log('PASS 75 school replays, 750 gameplay probes')
}).catch(e=>{console.error(e);process.exitCode=1})
