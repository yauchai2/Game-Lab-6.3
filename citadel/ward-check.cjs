// An action can fill a gap, but must never claim another source's ward.
const assert=require('node:assert/strict')
require('./scene-fixture.cjs')(async p=>{
 await p.evaluate(()=>{
  profile=blankSky();profile.completed=31;profile.clears=40
  job='knight';home=false;prefs.selectedChapter=0;reset(false,0)
  const well=make('G14',0,0)
  Object.assign(well,planMove([well]).q)
  inventory.push(well)
  start();Object.assign(hero,toGame(destination()));enterClearing();landEnemies(2)
  grantShield(21,10)
  schoolContact(skills[0]);classPulse(skills[1],hero,1999);schoolContact(skills[0])
  extendShield(3,10)
  useWard(22)
  FieldTools.save()
 })
 const wards=()=>p.evaluate(()=>[hero.shield,...skills.map(s=>s.absorbed),
  ...hero.wards15.map(w=>[w.from,w.end,skills.indexOf(w.source)])])
 const expected=[13,1,0,[0,3,0],[3,9,1],[9,10,0]]
 assert.deepEqual(await wards(),expected)
 await p.reload()
 if(process.env.URL)await p.click('#venture')
 await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero&&!document.querySelector("#arrival")')
 await p.click('#recoverGo')
 assert.deepEqual(await wards(),expected)
 await p.evaluate(()=>{prefs.audio=false;hero.inv=0;attackPlayer(mobs[0],100)})
 assert.deepEqual(await wards(),[0,5,6])
 await p.evaluate(()=>{
  grantShield(12,.01,skills[1]);hitPause=0
  update(.02)
 })
 assert.deepEqual(await wards(),[0,5,6])
 const health=await p.evaluate(()=>{
  grantShield(19,6,skills[0]);useWard(9)
  const [a,b]=skills
  // A linked healer at full HP restores only the missing reserve.
  const saved=b.i;b.i={id:'G08',mate:a.i.uid};b.pair='G07+G08';b.v=15;hero.hp=hero.max
  magic(b);b.i=saved
  useWard(19)
  return [a.absorbed,b.absorbed,b.healed,hero.hp===hero.max,hero.shield]
 })
 assert.deepEqual(health,[24,15,0,true,0])
 console.log('Ward sources, cap, gaps, reload, replacement, expiry and shield-only heal passed.')
}).catch(e=>{console.error(e);process.exitCode=1})
