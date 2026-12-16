'use strict'
// Serve the two builds separately on loopback. Intercept navigation in a fresh
// test context to exercise a real same-origin update without touching a live save.
const assert=require('node:assert/strict')
const pw=require(process.env.PW||'playwright')
;(async()=>{
 const [prior,next]=process.argv.slice(2).map(value=>new URL(value))
 for(const base of [prior,next])assert(['localhost','127.0.0.1'].includes(base.hostname))
 const web=await (process.env.WEBKIT?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  for(const town of [true,false]){
  const tab=await web.newPage({viewport:{width:960,height:644}})
  const errors=[]
  tab.on('pageerror',e=>errors.push(e.message))
  async function ready(){
   await tab.waitForFunction('typeof initialized!=="undefined"&&initialized&&(!home||Town.map)&&world3D.frame>1')
   return tab.locator('meta[name=application-version]').getAttribute('content')
  }
  await tab.goto(prior.href)
  const from=await ready()
  await tab.evaluate(town=>{
   prefs.motion=false;prefs.music=.47;prefs.crowns=11
   profile.clears=4;profile.shards=5
   moveToRole('ranger',2)
   saveGame();saveSettings()
   if(!town)start()
  },town)
  if(!town){await tab.reload();await ready()}
  const old=await tab.evaluate(()=>makeArchive())
  assert(old)
  assert.equal(JSON.parse(old).home,town)
  await tab.route(prior.origin+'/**',async route=>{
   const target=new URL(route.request().url())
   target.port=next.port;target.hostname=next.hostname
   const response=await route.fetch({url:target.href})
   await route.fulfill({response})
  })
  await tab.reload()
  const to=await ready()
  assert.notEqual(from,to)
  const result=await tab.evaluate(archive=>({
   importable:!!inspectArchive(archive),
   identity:job,weapon:discipline().id,music:prefs.music,motion:prefs.motion,
   unlocked:profile.clears,letters:profile.shards,badges:prefs.crowns,
   visible:home?Town.map.d.souvenirs.map(p=>!p.hidden):null,archive:makeArchive()
  }),old)
  const {archive,...record}=result
  assert.deepEqual(record,{importable:true,identity:'ranger',weapon:'crossbow',music:.47,motion:false,
   unlocked:4,letters:5,badges:11,visible:town?[true,true,false,true,false]:null})
  const before=JSON.parse(old),after=JSON.parse(archive)
  // The hub creates a fresh map seed on each visit. An expedition must
  // keep its original seed and every other field, including the shop.
  if(town){
   assert(Number.isInteger(after.adventure.journey.seed))
   delete before.adventure.journey.seed;delete after.adventure.journey.seed
  }
  assert.deepEqual(after,before)
  assert.deepEqual(errors,[])
  await tab.close()
  console.log('PASS',town?'hub':'expedition',from,'→',to,'same save, archive, loadout, badges, letters and preferences.')
  }
 }finally{await web.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
