'use strict'
// Test the real offer table with independent seeds. No copied reward logic,
// no progress from a test character ever shared with another browser session.
const pw=require(process.env.PW||'playwright'),strict=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await(process.env.WEBKIT?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  const p=await browser.newPage(),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{const raf=requestAnimationFrame;window.requestAnimationFrame=f=>f.name==='loop'?0:raf(f)})
  await p.goto(pathToFileURL(__dirname+'/index.html').href)
  await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero')
  const result=await p.evaluate(()=>{
   const assert=(ok,reason)=>{if(!ok)throw new Error(reason||job+' '+wave+' '+offers.join())}
   assert.equal=(a,b,c)=>assert(Object.is(a,b),c||a+' differs from '+b)
   assert.deepEqual=(a,b)=>assert.equal(JSON.stringify(a),JSON.stringify(b))
   prefs.audio=false
   for(const [c,done,size] of [[0,0,12],[1,0,16],[2,0,20],[7,0,20],[4,1,24],[10,3,30],[18,7,36],[26,15,36],[36,31,36]]){
    profile.clears=c;profile.completed=done
    assert.equal(capacity(),size)
    for(const k of jobs)for(let n=0;n<3;n++){
     const sample=Voyage.standard(k,n)
     assert.equal(sample.length,3)
     assert.equal(Voyage.valid(sample,k,n),true,k+' '+n)
     assert.equal(Voyage.valid(sample.map(i=>({...i,l:3})),k,n),false)
     assert.equal(Voyage.valid(sample.map(i=>({...i,x:-1})),k,n),false)
     assert.equal(Voyage.valid([...sample,sample[2]],k,n),false)
     for(const gem of guild[k].signature){
      const test=Voyage.arrange([Voyage.arm(k,n),gem,'C07'])
      if(test)assert(Voyage.valid(test,k,n))
     }
    }
   }
   profile.lit=wings.slice()
   assert.equal(capacity(),56)
   assert.equal(Voyage.validProfile(profile),true)
   start()
   const samples=[]
   for(const key of jobs){
    job=key;lab=null;resetBag(0,false)
    const allowed=i=>canWear(i.id)
    const valid=()=>inventory.every(i=>allowed(i)&&fits(i,i))&&stash.every(i=>!i||allowed(i))
    assert(valid())
    assert.equal(3,profession().kit.length)
    const ids=new Set(),skillCounts=[]
    for(const b of profession().kit){
     resetBag(b.n,false)
     const learned=new Set(orderedSpells().map(i=>i.id))
     for(let n=0;n<250;n++){
      journey.seed=n+1;wave=n%11+2
      for(marketRoll=0;marketRoll<=1;marketRoll++){
       const prev=marketRoll?[...offers]:[]
       roll()
       assert(new Set(offers).size===4)
       assert(offers.every(id=>canWear(id)&&!prev.includes(id)))
       for(const id of offers){ids.add(id);if(id[0]==='G')learned.add(id)}
      }
     }
     for(const id of profession().skills)assert(learned.has(id),key+' '+b.id+' missing '+id)
     skillCounts.push(learned.size)
     for(const id of b.items)assert(canWear(id)&&branchOf(id)===b)
    }
    marketRoll=0
    for(const p of [...skillPairs,...gearPairs,...cutPairs,...supportPairs]){
     run.tracked=p.key
     roll()
     assert(offers.every(id=>canWear(id)))
     if(!usableRule(p))assert(!trackedRule())
    }
    for(const k of Object.keys(paths)){
     run.tracked='path/'+k
     roll()
     assert(offers.every(id=>canWear(id)))
     if(!eligiblePaths().includes(k))assert(!trackedRule())
    }
    lab={}
    const s=patternSet()
    for(const [k,study] of Object.entries(s.byPath)){
     borrowPattern(-1,k)
     assert(valid())
     assert.equal(study.mate,fusion(inventory[0])?.key)
     assert(pathLinks()[k])
     for(const i of inventory)if(i.cut)assert(accepts(i.cut,i))
    }
    for(let j=0;j<4;j++){borrowPattern(j);assert(valid())}
    samples.push({key,skills:skillCounts.join('/'),available:profession().skills.length,offers:ids.size,patterns:Object.keys(s.byPath).length,pairs:gearPairs.filter(p=>usableRule(p)).length})
   }
   assert.equal(canWear('W03','ranger'),false)
   assert.equal(canWear('W02','ranger'),false)
   assert.equal(canWear('G01','ranger'),false)
   assert.deepEqual(guild.ranger.kit.map(b=>b.id),['longbow','shortbow','crossbow'])
   for(const id of Object.keys(db))assert(ownerOf(id).length>=1,id)
   for(const p of [...gearPairs,...skillPairs])assert(jobs.some(j=>guild[j].kit.some(b=>usableRule(p,j,b.n,true))),p.name)
   return {samples,items:Object.keys(db).length,skills:skillPairs.length,gear:gearPairs.length}
  })
  strict.deepEqual(errors,[])
  strict.equal(result.samples.length,5)
  console.table(result.samples)
  console.log('PASS 135 starter layouts, 7500 offers and rerolls · '+result.items+' items · '+result.skills+' skill bonds · '+result.gear+' fusions')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
