'use strict'
// Real game actions. Only the clock is stepped by the test. No damage,
// hit, spawning or input overrides, no hero teleportation.
const scene=require('./scene-fixture.cjs'),assert=require('node:assert/strict')
const all=process.argv.includes('--all'),modes=process.env.MODES?.split(',')||['boss','shoal']
const rates=(process.env.RATES||'60').split(',').map(Number)
const count=Number(process.env.SEEDS||(all?10:1))
scene(async p=>{
 const initial=await p.evaluate(()=>[JSON.stringify(snapshot()),localStorage.getItem(storageKey),home,JSON.stringify(profile)])
 const list=await p.evaluate(()=>jobs)
 const simulate=async options=>p.evaluate(o=>{
  prefs.motion=o.motion
  if(!TideRoom.launch({...o,auto:true}))throw Error('failed to launch')
  const t=lab.tide,p=Tide.arena(),b=p.boss,r=TideRelay.state(),beforePack=inventory.map(i=>i.id)
  const go=1/o.hz,max=(b?218:52)*o.hz
  if(!o.basic&&(!r.paired||!r.mod&&!o.off||!r.active&&!o.off||!inventory.every(i=>fits(i,i))))throw Error('invalid kit '+JSON.stringify([o,beforePack,r]))
  const weapon=handPiece()?.id
  if(!weapon)throw Error('no equipped weapon '+JSON.stringify(o))
  let n=0,cap=0,single=0,kills=0,activation=0,seen=false,elites=0,start=0
  const timeline=[],breaks=[]
  for(;n<max&&!t.result;n++){
   const a=b?.act
   update(go)
   if(b&&b.act!==a)timeline.push(+elapsedFight.toFixed(2))
   if(p.pack){
    cap=Math.max(cap,mobs.length+landings.length)
    elites=Math.max(elites,mobs.filter(m=>m.elite).length)
    if(cap>20)throw Error('roster overflow')
    if(!start&&mobs.length)start=elapsedFight
   }
   if(r.track){
    if(r.track.count>24||r.track.ids.length>18||Object.values(r.track.receipts).some(h=>h.amount>2.95+1e-8))throw Error('relay overflow')
    single=Math.max(single,r.track.ids.length)
    if(r.track.k>=activation){activation=r.track.k+1;breaks.push(+r.track.at.toFixed(4))}
    seen=true
   }
   kills=Math.max(kills,stageStats.kills)
  }
  if(breaks.some((v,i)=>i&&v-breaks[i-1]<2.3999))throw Error('cooldown violation')
  if(o.off&&(seen||r.count))throw Error('disabled relay triggered')
  if(b&&t.result?.clear&&(b.broke.length!==5||b.left.some(n=>n>0)))throw Error('lost progress')
  return {...o,clear:!!t.result?.clear,weapon,discipline:discipline().id,sec:+elapsedFight.toFixed(3),
   active:+(elapsedFight-start).toFixed(3),hp:hero.hp,cap,elites,kills,relay:r.count,points:r.hits,hit:single,
   chain:r.best,last:breaks.at(-1),damage:Math.round(r.amount),press:skills.map(s=>s.casts),
   ...(b?{timeline,actions:b.attacks,crushed:b.crushed,echo:b.returns,parts:b.broke.map(u=>u.method)}:{})}
 },options)
 for(const mode of modes)for(const job of list)for(const hz of rates){
  const boss=mode==='boss',stances=boss&&all?[0,1,2]:[undefined]
  for(const stance of stances)for(const layout of (boss?['split']:['line','split','bend']))
   for(const basic of (boss?[false,true]:[false]))for(const off of (boss||!all?[false]:[false,true]))
    for(let i=0;i<(boss?1:count);i++){
     const row=await simulate({job,mode,hz,seed:4327+101*i,layout,stance,basic,off,motion:!process.env.REDUCED})
     console.log(JSON.stringify(row))
    }
 }
 await p.evaluate(()=>TideRoom.close())
 assert.deepEqual(await p.evaluate(()=>[JSON.stringify(snapshot()),localStorage.getItem(storageKey),home,JSON.stringify(profile)]),initial)
}).catch(e=>{console.error(String(e).slice(0,450));process.exitCode=1})
