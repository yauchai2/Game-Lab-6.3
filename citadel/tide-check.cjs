'use strict'
// Contract tests only. Injected contacts below isolate edge cases, never
// estimate player balance. See tide-drill-check and tide-route-check for play.
const assert=require('node:assert/strict'),scene=require('./scene-fixture.cjs'),camp=require('./tide-fixture.cjs')
scene(async (p,capture)=>{
 const ready=async()=>{
  if(await p.locator('#venture').count())await p.click('#venture')
  await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero&&!document.querySelector("#arrival")')
  await p.evaluate(()=>{prefs.audio=false})
 }
 const reload=async()=>{await p.reload();await ready()}
 const base=p.url()
 const progress=await p.evaluate(()=>[storageKey,localStorage.getItem(storageKey)])
 const codes=await p.evaluate(()=>{
  const args={job:'knight',c:1,seed:4327,stance:2,school:1,w:12,route:{size:12,mode:2,level:0,variant:0}}
  return [Lodge.travelCode(args),Lodge.travelCode({...args,tour18:true,origin18:1}),Lodge.travelCode({...args,tide19:true}),
   ...['T19-0-knight-0-6-2-0-1-2','T19-1-mage-1-6-1-0-1-2','T19-1-mage-1-6-2-0-1','T19-1-mage-1-4294967296-2-0-1-1'].map(s=>!!voyageCode(s))]
 })
 assert.deepEqual(codes.slice(3),[false,false,false,false])
 for(const [j,code] of codes.slice(0,3).entries()){
  const url=new URL(base);url.searchParams.set('challenge',code)
  await p.goto(url.href);await ready()
  const data=await p.evaluate(()=>[Lodge.isolated(),!!run.tide19,!!run.tour18,journey.seed,wave,job,Dungeons.size(),Schools.at()])
  assert.deepEqual(data,[true,j===2,j===1,4327,1,'knight',12,1],code+' '+JSON.stringify(data))
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),progress[0]),progress[1])
 }
 await p.goto(base);await ready()
 console.log('OK • W9 + F18 + T19 • isolated challenges and invalid codes')
 const same=await p.evaluate(()=>{
  const copy=()=>JSON.stringify([snapshot(),profile,localStorage.getItem(storageKey),home])
  const before=copy(),stats=[]
  for(const role of jobs.concat('orbit')){
   const who=role==='orbit'?'mage':role,mod=role==='orbit'?'':TideRelay.kits[who].other
   TideRoom.launch({job:who,mode:'shoal',orbit:role==='orbit',mod,auto:true,seed:5411})
   const r=TideRelay.state()
   for(let j=0;j<1500&&!lab.tide.result;j++)update(1/60)
   stats.push(!!(r.active&&r.count&&r.hits&&r.mod===(mod||'S02')&&lab.tide.result?.clear&&inventory.every(i=>fits(i,i))))
  }
  TideRoom.close()
  return [...stats,copy()===before]
 })
 assert(same.every(Boolean),JSON.stringify(same))
 await camp(p,'mage',9,true,false)
 const loan=await p.evaluate(()=>{
  const before=JSON.stringify(snapshot()),q=owned().find(TideKit.loaned)
  const good=validate(snapshot()),s=snapshot()
  s.run.tide19.loan.uid++
  const bad=validate(s)
  TideRoom.launch({job:'warrior',mode:'route',zone:11,auto:true})
  for(let i=0;i<150;i++)update(1/60)
  TideRoom.close()
  return [good,!bad,!!q,JSON.stringify(snapshot())===before,!!owned().find(TideKit.loaned)]
 })
 assert(loan.every(Boolean),'Loan persistence '+JSON.stringify(loan))
 console.log('OK • six alternatives • item masks • correct loan • rehearsal restores original inventory')
 const tests=await p.evaluate(()=>{
  const test={},frames=n=>{for(let i=0;i<n;i++)update(1/60)}
  TideRoom.launch({job:'knight',mode:'boss'})
  const b=TideCrab.cur();frames(168)
  test.start=b.live&&!b.sweep.length
  frames(77)
  const aim=loc(b.sweep[0].p)
  Object.assign(hero,Tide.here(-3.4,1))
  frames(28)
  test.locked=dist(aim,b.claws[0].p)<.01
  const both=mobs.filter(m=>m.tideSlot===0),ev={main:true}
  hit(both[0],20,undefined,0,null,'test',ev)
  const after=b.left[0]
  hit(both[1],20,undefined,0,null,'test',ev)
  test.alias=after===b.left[0]&&both.every(m=>m.hp===after)
  const another=mobs.find(m=>m.tideSlot===1)
  hit(another,20,undefined,0,null,'test',ev)
  test.distinct=b.left[1]<b.max[1]
  hit(both[0],60000)
  test.overflow=b.spill===580
  hit(another,1)
  test.transfer=b.spill===0
  hit(another,60000)
  let stale=false
  later(.7,()=>stale=true)
  hero.trace={x:200,y:500,expires:elapsedFight+8}
  skills[0].zones.push({center:loc(hero),life:3,tick:1})
  skills[0].cd=12
  frames(225)
  test.cross=!stale&&!hero.trace&&!skills[0].zones.length&&skills[0].cd>0&&b.act===2
  const grubs=mobs.filter(m=>m.leech===2)
  test.brood=grubs.length===8
  const [gold0,kills0,before]=[gold,run.kills,b.left[2]]
  hit(grubs[0],9999);hit(grubs[0],9999)
  test.once=b.left[2]===before*7/8&&!stageStats.coins&&gold===gold0&&run.kills===kills0
  for(const m of grubs.slice(1))hit(m,9999)
  test.unwound=b.left[2]===0&&b.left[3]===b.max[3]
  hit(mobs.find(m=>m.tideSlot===3),60000)
  test.direct=b.left[3]===0&&b.crushed===8
  frames(182)
  test.bell=b.act===3&&mobs.length===1&&b.live
  hit(mobs[0],60000)
  frames(220)
  test.ending=!!lab.tide.result?.clear&&b.solved===5&&b.left.every(n=>!n)
  TideRoom.close()
  return test
 })
 for(const [k,v] of Object.entries(tests))assert(v,k)
 console.log('OK • contact receipts • spill • both winch routes • no drops • surface isolation')
 await camp(p,'warrior',12,false,false)
 const pocket=()=>p.evaluate(()=>JSON.stringify([inventory,stash,materials,gold,hero.hp,run.seconds,run.cleared]))
 const before=await pocket()
 for(let n=1;n<=2;n++){
  await p.evaluate(()=>{
   start();Object.assign(hero,toGame(destination()));enterClearing()
   for(let i=0;i<220;i++)update(1/60)
   hero.hp=1;hero.inv=0;hero.guard=0;hero.shield=0
   attackPlayer(mobs[0],9999,false,false,{tide:'slam'})
  })
  await reload()
  assert.deepEqual(await p.evaluate(()=>[phase,!!WayCamp.available(),run.fellTo.tide]),['lose',true,'slam'])
  await p.evaluate(()=>WayCamp.restore())
  assert.equal(await pocket(),before)
  assert.equal(await p.evaluate(()=>run.tide19.retries),n)
 }
 await p.evaluate(()=>{
  start();Object.assign(hero,toGame(destination()));enterClearing()
  for(let i=0;i<1500&&phase==='fight';i++){
   for(const m of mobs.slice())if(m.hp>0&&m.tidePart&&!m.alias)hit(m,60000)
   update(1/60)
  }
 })
 const reward=()=>p.evaluate(()=>[phase,profile.tideBell19?.visits,profile.tideBell19?.clean,run.tide19?.retries,profile.wallet,profile.stars,gold,JSON.stringify(materials),run.record.length])
 const once=await reward()
 assert.deepEqual(once.slice(0,4),['victory',1,0,2])
 await capture('tide-victory')
 for(let n=0;n<2;n++){await reload();assert.deepEqual(await reward(),once)}
 console.log('OK • two loss resumes • original bag, gold, consumables and clock • one victory settlement')
}).catch(e=>{console.error(String(e).slice(0,620));process.exitCode=1})
