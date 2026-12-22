// Replay a field choice from the inn without transferring the city, the
// original instances, their bonuses, or the active campaign's score/pity.
'use strict'
const assert=require('node:assert/strict')
require('./scene-fixture.cjs')(async (p,snap)=>{
 const ready=async()=>{
  if(process.env.URL)await p.click('#venture')
  await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero&&!document.querySelector("#arrival")')
 }
 const seed=await p.evaluate(()=>{
  profile=blankSky();job='ranger';home=false;Voyage.set(job,0);prefs.selectedChapter=0
  reset(false,0);journey.seed=16273;start()
  const win=()=>{Object.assign(hero,toGame(destination()));finishWave()}
  win();chooseShop(2);commitPlacement(storeItem,TrailUI.plan(2).q);start();win()
  const deal=structuredClone(run.roll11)
  inventory[0].l=2
  chooseShop(1);commitPlacement(storeItem,TrailUI.plan(1).q)
  if(!Pursuit.choose(true))throw Error('missing route')
  start();Object.assign(hero,toGame(destination()));enterClearing();win()
  const s=profile.trails16?.['ranger.0']
  if(!s||!Retrace.valid(s)||!Retrace.invitation().includes('短弓')||!inspectArchive(makeArchive()))throw Error('no usable record')
  if(Retrace.valid({...s,kit:s.kit.concat(s.kit[0])})||Retrace.valid({...s,other:'W01'})||
     Retrace.valid({...s,kit:s.kit.map(i=>({...i,skin:'blade'}))})||Retrace.valid({...s,rank:9})||Retrace.valid({...s,roll:null}))throw Error('malformed record accepted')
  Town.back(true);Lodge.open()
  return {key:storageKey,s,deal}
 })
 await p.getByRole('button',{name:'配方',exact:true}).click()
 await p.getByText('上趟先拿棘網',{exact:true}).click()
 await snap('echo16')
 await Promise.all([p.waitForURL(/echo=1/),p.getByRole('button',{name:'試試先拿短弓'}).click()])
 await ready()
 const before=await p.evaluate(key=>{
  const s=JSON.parse(localStorage.getItem(key))
  if(!s?.home||!s.paused||!s.profile?.trails16)throw Error('home snapshot missing')
  if(!echo16||!Lodge.isolated()||modal||!Pursuit.invite()||!validate(snapshot())||!saveOK)throw Error('missing exercise')
  return {pre:JSON.stringify(s),items:inventory.map(({id,x,y,r})=>({id,x,y,r})),code:challenge8[0],key:storageKey,wave,
   roll:run.roll11,boost:inventory.some(i=>i.l!==1||i.origin||i.rune11||i.cut),vault:!!profile.vault?.length}
 },seed.key)
 assert.deepEqual(before.items,seed.s.kit);assert.deepEqual(before.roll,seed.deal)
 assert.equal(before.code,seed.s.code);assert.notEqual(before.key,seed.key)
 assert.equal(before.wave,3);assert.ok(!before.boost&&!before.vault)
 await p.keyboard.press('1');await p.keyboard.press('Enter')
 assert.ok(await p.evaluate(()=>bought==='W26'&&Pursuit.held()?.id==='G23'))
 await p.keyboard.press('2');await p.reload();await ready()
 assert.ok(await p.evaluate(()=>Pursuit.ticket()?.go&&bought==='W26'&&Lodge.isolated()))
 const after=await p.evaluate(key=>{
  start();Object.assign(hero,toGame(destination()));enterClearing();finishWave()
  return {raw:localStorage.getItem(key),ret:Pursuit.returned(),wave,pity:!!profile.pity}
 },seed.key)
 assert.equal(after.raw,before.pre);assert.equal(after.wave,4);assert.equal(after.pity,false)
 assert.deepEqual(after.ret.item,seed.deal[1])
 await Promise.all([p.waitForURL(u=>!u.searchParams.has('echo')),p.evaluate(()=>Lodge.exitChallenge()).catch(e=>{
  if(!/navigation|Execution context was destroyed/.test(e.message))throw e
 })])
 await ready()
 assert.ok(await p.evaluate(key=>storageKey===key&&home&&pausedJourney?.wave===4&&profile.trails16?.['ranger.0']?.taken==='G23',seed.key))
 // The inn requests the opposite opening again. That is a fresh exercise,
 // whereas reloading a tab above must keep the exact pick and fork.
 const classic=new URL(p.url());classic.searchParams.set('classic','1')
 await p.evaluate(()=>Lodge.open())
 await p.getByRole('button',{name:'配方',exact:true}).click()
 await p.getByText('上趟先拿棘網',{exact:true}).click()
 await Promise.all([p.waitForURL(/echo=1/),p.getByRole('button',{name:'試試先拿短弓'}).click()])
 await ready()
 assert.ok(await p.evaluate(()=>Lodge.isolated()&&echo16&&wave===3&&!bought&&TrailUI.active()),'inn restored the previous answer')
 assert.deepEqual(await p.evaluate(()=>run.roll11),seed.deal)
 await p.goto(classic.href);await ready()
 assert.ok(await p.evaluate(key=>{
  if(storageKey===key||!classic16)return false
  job='ranger';home=false;profile=blankSky();reset(false,0)
  if(run.rules16||Pursuit.enabled())return false
  start();finishWave();chooseShop(2);autoPlace(storeItem);start();finishWave()
  return !Pursuit.invite()&&validate(snapshot())&&saveOK
 },seed.key))
 console.log('OK · kept 4 offers with quality and layout · opposite order after reload · no campaign mutation · isolated classic')
}).catch(e=>{console.error(e);process.exitCode=1})
