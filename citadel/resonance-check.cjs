'use strict'
// Real vacancy, socket, support and hit paths. Static targets isolate
// spatial/temporal behaviour from the AI, spawn randomness and class balance.
const pw=require('playwright'),assert=require('node:assert/strict'),path=require('node:path')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await(process.env.WK?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  const p=await browser.newPage({viewport:{width:1280,height:720}})
  p.setDefaultTimeout(70000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{
   const raf=requestAnimationFrame
   window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn)
   let s=1921
   Math.random=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)
  })
  await p.goto(process.env.URL||pathToFileURL(path.resolve(process.env.BASELINE||__dirname,'index.html')).href)
  if(await p.locator('#venture').count())await p.click('#venture')
  await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero&&!document.querySelector("#arrival")')
  const results=await p.evaluate(({old})=>{
   const check=(ok,msg)=>{if(!ok)throw Error(job+Schools.at()+' '+msg)}
   prefs.motion=false;prefs.audio=false
   const seen=[]
   for(const k of Object.keys(Schools.list))for(let n=0;n<5;n++){
    if(!old)Duet.stop()
    profile=blankSky();home=false;job=k;modal='';prefs.selectedChapter=0;profile.schools9={[k]:n}
    Voyage.set(k,0);reset(false,0)
    const [name,,cut,support]=Schools.info()
    const add=id=>{
     const q=vacancy(make(id))
     check(q,'no space '+id);inventory.push(q)
     return q
    }
    inventory=[]
    const candidates=Object.keys(db).filter(id=>canWear(id)&&accepts(cut,{id})&&vacancy(make(id)))
    check(candidates.length,'no valid host for '+cut)
    const host=add(candidates[0]),gem=add(cut)
    check(socketGem(gem,host)&&host.cut===cut,'socket '+cut+' on '+host.id)
    if(!old)check(!Resonance.ready(),'support missing')
    add(support)
    if(!old){
     check(Resonance.ready(),'not enabled')
     check(!Resonance.ready(undefined,[{id:support},{id:cut}]),'loose cut')
     check(inventory.every(i=>fits(i,i)),'invalid placement')
    }
    if(!old&&k==='knight'&&n===1)check(Duet.start('couch','ranger'),'recruit')
    start()
    check(hero.school.id===k+n,'wrong school')
    Object.assign(hero,toGame(destination()));enterClearing()
    remaining=0;landings=[];mobs=[];hazards=[]
    if(!old&&Duet.actor())Object.assign(Duet.actor(),loc(hero))
    for(const [x,y] of [[61,0],[-66,0],[0,68],[0,-69],[113,21]]){
     const m=mob(2,hero.x+x,hero.y+y)
     Object.assign(m,{practice:true,max:1e6,hp:1e6})
     mobs.push(m)
    }
    const a=hero.school,swing=()=>learnContact({main:true,heavy:false},mobs[0])
    swing();swing()
    check(!a.chords18?.length,'premature')
    const prior=a.marks.filter(z=>z.type==='fall').length
    swing()
    if(old){
     check(a.marks.filter(z=>z.type==='fall').length===prior+1,'no extra meteor')
     seen.push({k,n,move:'隕石'});continue
    }
    const move=Resonance.current()[0],dmg=()=>stageStats.sources[move]||0
    check(a.n===3&&a.chords18?.length===1&&dmg()===0,'missing third hit '+host.id)
    for(let tick=0;tick<241;tick++){
     elapsedFight+=1/60;Resonance.tick(a)
     if(tick===0&&a.chords18.length){
      a.chords18=JSON.parse(JSON.stringify(a.chords18))
      if(k==='assassin'&&n===3)hero.y+=80
     }
    }
    check(!a.chords18.length&&a.n===3,'recursive or stale')
    check(dmg()>0&&Number.isFinite(dmg()),move+' missing damage')
    check(mobs.every(m=>[m.hp,m.x,m.y].every(Number.isFinite)),'invalid mob')
    if(k==='knight'&&n===1)check(Duet.actor()?.ward>0&&hero.shield>0,'catch')
    if(k==='warrior'&&n===2)check(a.boost>=1.4,'tempo')
    if(k==='ranger'&&n===1){
     const hits=fx.filter(f=>f.type==='missile'&&f.color===a.c)
     check(hits.length===12,'arrow count '+hits.length)
     check(dmg()<=a.p*1.48*mobs.length+.001,'stacked spokes')
     check(mobs[1].hp<mobs[1].max,'unprotected rear')
    }
    seen.push({k,n,name,move,host:host.id,cut,support,damage:Math.round(dmg())})
   }
   return seen
  },{old:!!process.env.BASELINE})
  assert.equal(results.length,25)
  const count=new Set(results.map(r=>r.move)).size
  assert.equal(count,process.env.BASELINE?1:25)
  assert.deepEqual(errors,[])
  console.log(JSON.stringify({paths:results.length,signatures:count,results}))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
