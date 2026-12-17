'use strict'
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url')
const pw=require(process.env.PW||'playwright')
;(async()=>{
 const browser=await pw.chromium.launch({channel:'chrome'})
 try{
  const p=await browser.newPage(),errors=[]
  const src=process.env.URL||pathToFileURL(path.resolve(__dirname,'index.html')).href
  const load=async (query='')=>{
   const url=new URL(src)
   url.search=query
   await p.goto(url.href)
   await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero',null,{timeout:90000})
  }
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{const raf=requestAnimationFrame;window.requestAnimationFrame=f=>f.name==='loop'?0:raf(f)})
  await load('slot=rookie')
  const old=await p.evaluate(()=>{
   const s=snapshot()
   s.version=5;s.gold=95;delete s.journey.route
   const raw=JSON.stringify({...s,home:true,profile:{...profile,clears:5}})
   localStorage.setItem('StarKnight.Voyage.v5',raw)
   localStorage.setItem('StarKnight.Voyage.v5.Rookie',raw)
   localStorage.removeItem(storageKey)
   return raw
  })
  await load('slot=rookie')
  assert.ok(await p.evaluate('atHome()&&capacity()===12&&!profile.wallet'))
  await load()
  assert.ok(await p.evaluate('atHome()&&capacity()===36&&profile.wallet===73&&!!profile.legacyAccess'))
  assert.equal(await p.evaluate('localStorage.getItem(oldStorageKey)'),old)
  assert.equal(await p.evaluate('localStorage.getItem(storageKey+".before7")'),old)
  const results=await p.evaluate(()=>{
   let count=0,legs=0
   const failures=[]
   for(let c=0;c<5;c++)for(const mode of [0,1,2])for(const variant of [0,1,2]){
    if(c===0&&mode===1)continue
    const route=Dungeons.restore(c,{mode,variant})
    const s=Atlas.survey(c,route),d=Islands.build(s),walk=Footpaths.network(s,d)
    count++
    for(let j=1;j<=route.size;j++){
     const a=s.zones[j-1],b=s.zones[j]
     walk.way.find(b.x,b.z)
     if(!(walk.way.length(a.x,a.z)>0)||b.boss!==route.bosses.includes(j))failures.push([c,mode,variant,j])
     legs++
    }
   }
   return {count,legs,failures}
  })
  console.log(results)
  assert.equal(results.count,42)
  assert.deepEqual(results.failures,[])
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
