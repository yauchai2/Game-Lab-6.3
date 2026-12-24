'use strict'
// Two runs and a reload use normal sharing, encounter and selection code.
// Advance fights at the enrolled encounter so this stays a protocol check.
const assert=require('node:assert/strict')
require('./scene-fixture.cjs')(async(p,capture)=>{
 const ev=t=>p.evaluate(t)
 const ready=async()=>{
  if(process.env.URL)await p.click('#venture')
  await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero&&!document.querySelector("#arrival")')
  await ev('prefs.audio=false;prefs.motion=false')
 }
 const root=new URL(p.url())
 const sample='F18-0-ranger-1-4294967295-2-0-1-4'
 const invalid=[sample.slice(0,-2),sample.replace('-2-0-','-1-0-'),sample.replace('-1-4','-1-5'),
  sample+'-0',sample.replace('4294967295','4294967296'),sample.replace('F18','W9'),sample+'#',sample.replace('ranger','constructor'),sample+'\n']
 const verify=await p.evaluate(({sample,invalid})=>({
  rejects:invalid.every(code=>!voyageCode(code)),
  echo:saveSlot('?challenge='+sample+'&echo=1&classic=1').suffix,
  bridge:saveSlot('?challenge='+sample+'&bridge=duel').suffix,
  rookie:saveSlot('?slot=rookie&challenge=F18-xxx').suffix,
  legacy:saveSlot('?challenge=W9-1-ranger-2-986-2-0-0&echo=1').echo16,
  old:Lodge.travelCode({tour18:true,job:'knight',stance:0,seed:123,c:4,route:{mode:2,level:2,variant:1}})
 }),{sample,invalid})
 assert.deepEqual(verify,{rejects:true,echo:'.Challenge.'+sample,bridge:'.Bridge.duel',rookie:'.Rookie',legacy:true,old:null})
 await ev(`profile.completed=31;profile.wallet=gold=93;prefs.audio=false;prefs.motion=false
   Longway.embark(3,Dungeons.restore(3,{mode:2,variant:2,level:0}),893035)
   for(let w=1;w<=3;w++){finishWave();if(w<3)start()}
   if(journey.chapter===3)throw Error('Expected a different island')
   Town.back(true);Lodge.open()`)
 await p.locator('.inn8 nav button').nth(2).click()
 const field=p.getByRole('textbox',{name:'旅程碼'})
 assert.match(await field.inputValue(),/^F18-3-\w+-\d-893035-2-1-2-\d$/)
 await field.fill('F18-7')
 await p.getByText('用此路線啟程').click()
 assert.match(await p.locator('dialog.inn8 [role=status]').textContent(),/檢查旅程碼/)
 await field.fill(sample)
 if(/^https?:/.test(root.protocol)){
  await ev(`Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:s=>window.copyOf=s}})`)
  await p.getByRole('button',{name:'複製挑戰連結'}).click()
  const clean=new URL(root);clean.search='';clean.hash='';clean.searchParams.set('challenge',sample)
  assert.equal(await ev('copyOf'),clean.href)
  await ev('navigator.clipboard.writeText=()=>Promise.reject(Error("declined"))')
  await p.getByRole('button',{name:'複製挑戰連結'}).click()
  assert.equal(await p.getByRole('textbox',{name:'挑戰連結'}).inputValue(),clean.href)
  assert.equal(await field.inputValue(),sample)
 }
 await capture('itinerary')
 const old=await ev('[storageKey,localStorage.getItem(storageKey),localStorage.getItem(storageKey+".journal")]')
 await p.getByText('用此路線啟程').click()
 await p.waitForURL(u=>u.searchParams.get('challenge')===sample,{timeout:6000})
 await ready()
 const route=await ev('Longway.order(0,4294967295)')
 assert.equal(route[0],route[5]);assert.equal(new Set(route).size,5)
 const runIt=async(pause,deliver,time)=>{
  const rows=[]
  for(let k=1;k<=12;k++){
   const row=await p.evaluate(({k,deliver,time})=>{
    const check=(ok,msg)=>{if(!ok)throw Error([k,phase,wave,job,run.seed,msg].join(' '))}
    check(Longway.shared()&&Longway.active()&&Lodge.isolated(),'active')
    check(phase==='fight'&&wave===k&&job==='ranger'&&run.stance===1&&Schools.at()===4,'party')
    check(journey.seed===0xffffffff&&journey.route.variant===1&&leg.post18?.c===journey.chapter,'site')
    Object.assign(hero,toGame(destination()));enterClearing()
    Postroad.step(.02)
    const q=leg.post18
    if(k===1&&deliver){
     Object.assign(hero,loc(q.spots[0]))
     for(let t=0;t<60;t++)Postroad.step(1/60)
     check(q.done,'honey')
    }
    const {layout,path,rare,pack}=run.encounter
    const result={chapter:journey.chapter,layout,path,rare,pack,kind:q.kind,foes:landings.map(t=>t.enemy.type)}
    if(k===12)check(Postwhale.active()&&terrain.book.boss[2]==='逆風郵鯨','boss')
    elapsedFight=time;finishWave()
    check(saveOK,'checkpoint')
    result.boons=run.choices.slice();result.offers=offers.slice()
    if(k<12){
     if(phase==='blessing')chooseBoon(run.choices[0])
     const picks=offers.map((id,j)=>({id,j,...TrailUI.plan(j)}))
     const choice=picks.find(i=>i.host||i.q||i.quick)||picks[0]
     chooseShop(choice.j)
     const {quick,host,q:point,slot}=choice
     check(quick?Finds.takeQuick(storeItem):host?socketGem(storeItem,host):point||slot>=0?commitPlacement(storeItem,point,slot):salvageReward(storeItem),'pickup')
     start()
    }
    return result
   },{k,deliver,time})
   rows.push(row)
   if(pause&&k===6){
    await ev('for(let i=0;i<12;i++)update(1/60);FieldTools.save()')
    await p.reload();await ready()
    assert.equal(await ev('modal'),'recover')
    await p.click('#recoverGo')
    assert.equal(await ev('wave'),7)
   }
  }
  assert.deepEqual(rows.map(x=>x.chapter),route.flatMap(x=>[x,x]))
  assert.ok(await ev('phase==="victory"&&!profile.rounds18&&!profile.marks18&&!profile.visits18&&!profile.amber&&!report.prize&&Longway.shared()'))
  return rows
 }
 const retry=async()=>p.getByRole('button',{name:'再試同題'}).click()
 const first=await runIt(true,true,10)
 await capture('itinerary-end')
 const score=await ev('Lodge.best()')
 assert.deepEqual(score,{zone:12,marks:1,seconds:120})
 await retry()
 const second=await runIt(false,false,6)
 assert.deepEqual(first,second)
 assert.deepEqual(await ev('Lodge.best()'),score)
 assert.deepEqual(await p.evaluate(k=>[k,localStorage.getItem(k),localStorage.getItem(k+'.journal')],old[0]),old)
 await p.getByRole('button',{name:'返回原旅程'}).click()
 await p.waitForURL(u=>!u.searchParams.has('challenge'),{timeout:6000})
 await ready()
 assert.deepEqual(await ev('[storageKey,profile.wallet]'),[old[0],JSON.parse(old[1]).profile.wallet])
 console.log('PASS home port, 12 sites twice, 5 islands, whale, checkpoint on crossing, marks before time, isolation and return',route)
}).catch(e=>{console.error(e);process.exitCode=1})
