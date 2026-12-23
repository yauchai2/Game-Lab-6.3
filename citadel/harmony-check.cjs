'use strict'
// A directed collector chooses from real, unrerolled hands with legal fits.
// The battle is cleared in a fixture. This measures access, not strength.
const assert=require('node:assert/strict'),pw=require('playwright')
const {pathToFileURL}=require('node:url'),path=require('node:path')
;(async()=>{
 const b=await(process.env.WK?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  const p=await b.newPage({viewport:{width:1280,height:720}}),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{
   const raf=requestAnimationFrame
   window.requestAnimationFrame=f=>f.name==='loop'?0:raf(f)
   let s=45678
   Math.random=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)
  })
  await p.goto(process.env.URL||pathToFileURL(path.resolve(process.env.BASELINE||__dirname,'index.html')).href)
  if(await p.locator('#venture').count())await p.click('#venture')
  await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero&&!document.querySelector("#arrival")')
  const results=await p.evaluate(({seed,limit})=>{
   prefs.motion=false;prefs.audio=false
   const route=[]
   for(const k of jobs)for(let n=0;n<5;n++){
    if(route.length>=limit)break
    profile=blankSky();profile.completed=15;profile.clears=26;job=k;modal='';home=false
    profile.schools9={[k]:n};prefs.selectedChapter=4
    reset(false,n%3);journey.seed=seed+n*33
    const [name,,cut,aux]=Schools.info()
    const trace={k,n,name,cut,aux,ready:0,history:[]}
    const check=(ok,msg)=>{if(!ok)throw Error(JSON.stringify([trace,msg,wave,phase,modal,offers,inventory.map(i=>i.id)]))}
    for(let j=1;j<10;j++){
     start()
     check(wave===j&&phase==='fight'&&Dungeons.size()===10,'start')
     Object.assign(hero,toGame(destination()));finishWave()
     if(phase==='blessing')chooseBoon(run.choices[0])
     check(phase==='shop'&&offers.length===4&&new Set(offers).size===4,'offer')
     const can=Adventure8.host(cut)||equippedCut(cut)
     const score=id=>id===cut&&!equippedCut(cut)?9:id===aux&&!active(aux)?8:!can&&accepts(cut,{id})?7:/^[CS]/.test(id)?1:0
     const plans=offers.map((id,j)=>({...TrailUI.plan(j),j,id})).filter(x=>x.q||x.host||x.quick||x.edit?.kept)
     const plan=plans.sort((u,v)=>score(v.id)-score(u.id))[0]
     check(plan,'no plan')
     const {j:index,id,host,quick,edit,q,slot}=plan
     trace.history.push([offers.join(),id])
     chooseShop(index)
     const ok=edit?Packing.commit(storeItem,Packing.plan(storeItem)):quick?Finds.takeQuick(storeItem):host?socketGem(storeItem,host):commitPlacement(storeItem,q,slot)
     check(ok&&bought,'pickup')
     if(equippedCut(cut)&&active(aux)){trace.ready=wave;break}
    }
    route.push(trace)
   }
   return route
  },{seed:+process.env.SEED||3701,limit:+process.env.LIMIT||25})
  const choices=results.flatMap(r=>r.history).length
  const collected=results.filter(r=>r.ready)
  console.log(JSON.stringify({collected:collected.length,routes:results.length,choices,first:collected.map(r=>r.ready),results}))
  assert.deepEqual(errors,[])
  if(!process.env.BASELINE)assert.equal(collected.length,results.length)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
