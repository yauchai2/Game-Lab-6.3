// Identical seeded bridge, both pick orders. Only the decision is scripted.
// From travel on, the real pilot walks, fights and packs for the captain.
'use strict'
const assert=require('node:assert/strict')
require('./scene-fixture.cjs')(async (p,snap)=>{
 const root=p.url(),press=k=>p.keyboard.press(k)
 const rows=[]
 const main=await p.evaluate(()=>storageKey)
 let original,first
 for(const mode of ['plain','courier','duel']){
  const url=new URL(root);url.searchParams.set('bridge',mode)
  await p.goto(url.href)
  if(process.env.URL)await p.click('#venture')
  await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero&&!document.querySelector("#arrival")')
  original??=await p.evaluate(key=>localStorage.getItem(key)||'empty',main)
  let retry=false
  for(const chase of mode==='plain'?[false]:[false,true])for(const j of [0,1]){
   if(retry)await p.getByText('再試同題',{exact:true}).click()
   retry=true
   const setup=await p.evaluate(()=>{
    prefs.motion=false;prefs.audio=false
    let seed=4702
    Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
    paintField();TrailUI.frame()
    if(!Lodge.isolated()||phase!=='shop'||wave!==3||bought||!validate(snapshot())||!saveOK||!run.exercise16||
       !inventory.every(i=>fits(i,i))||!TrailUI.active())throw Error('unplayable camp '+JSON.stringify({phase,wave,bought,inventory,modal,bagOpen}))
    return {key:storageKey,offers,deal:run.roll11,inventory,ask:!!Pursuit.invite(),crowns:prefs.crowns,pity:profile.pity}
   })
   assert.notEqual(setup.key,main)
   assert.equal(setup.ask,mode!=='plain')
   first??=setup
   assert.deepEqual(setup.deal,first.deal)
   assert.deepEqual(setup.inventory,first.inventory)
   assert.deepEqual(setup.offers.slice(0,2),['W26','G23'])
   await press(String(j+1));await press('Enter')
   assert.equal(await p.evaluate(()=>bought),setup.offers[j])
   if(chase)await press('2')
   assert.equal(await p.evaluate(()=>!!Pursuit.ticket()?.go),chase)
   if(chase&&mode==='duel'){
    await p.evaluate(()=>{for(let k=0;k<42;k++)update(1/60);paintField();TrailUI.frame()})
    await snap('bridge-'+j)
   }
   await press('Enter')
   const row=await p.evaluate(({j,chase,mode})=>{
    if(phase!=='fight'||wave!==3)throw Error('failed to leave')
    openModal('guide');Settings.go('more')
    if($('autoPlay').getAttribute('aria-checked')==='false')$('autoPlay').click()
    leave()
    let camp,seconds=0
    for(let n=0;n<60*330&&!ended();n++){
     if(n%3===0)FieldTools.tick(.05,elapsed*1000)
     if(!modal)update(1/60)
     if(!camp&&phase==='shop'&&wave===4){
      const r=run.record.at(-1)
      camp={h:r.pursuit,kills:r.kills,seconds:Math.round(r.seconds),roll:run.roll11,ret:Pursuit.returned(),count:run.flourish,
        legal:validate(snapshot())&&saveOK}
     }
     seconds=n/60
    }
    $('takeOver').click()
    if(!camp||!camp.legal||camp.count!==2||phase!=='victory'||run.record.length!==2||run.flourish!==3||profile.completed||report.prize||
       !validate(snapshot()))throw Error(JSON.stringify({mode,j,chase,phase,wave,modal,camp,items:inventory.map(i=>i.id),profile:profile.completed,
       records:run.record.length,flourish:run.flourish,check:validate(snapshot()),seconds}))
    return {camp,mode,j,chase,seconds:Math.round(seconds),key:storageKey,crowns:prefs.crowns,pity:profile.pity}
   },{mode,j,chase})
   assert.equal(row.crowns,setup.crowns)
   assert.deepEqual(row.pity,setup.pity)
   assert.equal(row.key,setup.key)
   const {h,kills,ret,roll}=row.camp
   assert.equal(!!ret,chase)
   assert.equal(!!h?.spawned,chase)
   if(chase){
    assert.deepEqual(ret.item,first.deal[1-j])
    assert.deepEqual(roll[ret.slot],ret.item)
    assert.equal(h.mode,mode)
    if(mode==='courier')assert.equal(h.shots,0)
   }
   assert.equal(kills,rows[0]?.kills??kills)
   rows.push({mode,first:setup.offers[j],chase,kills,sec:row.camp.seconds,t:row.seconds,
    tells:h?.tell!=null,shots:h?.shots||0,counter:h?.counter||''})
   assert.equal(await p.evaluate(key=>localStorage.getItem(key)||'empty',main),original)
   console.log(JSON.stringify(rows.at(-1)))
  }
 }
 assert.equal(rows.length,10)
 assert.ok(rows.some(r=>r.mode==='duel'&&r.chase&&r.tells))
 assert.ok(rows.some(r=>r.mode==='duel'&&r.first==='G23'&&r.counter==='棘網截停'))
 console.log('OK · 10 decisions · identical first offer and pack · separate scores · pilot through to final boss')
}).catch(e=>{console.error(e);process.exitCode=1})
