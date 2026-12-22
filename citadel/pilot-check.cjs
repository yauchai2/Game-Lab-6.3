// Browser simulation with normal campaign rules. Fixed input clock, no damage or currency overrides.
const pw=require(process.env.PW||'playwright'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'),path=require('node:path')
;(async()=>{
 const b=await(process.env.WK?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
 const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 const errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(()=>{const raf=requestAnimationFrame;window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn)})
 const url=process.env.URL||pathToFileURL(path.resolve(process.env.SRC||path.join(__dirname,'index.html'))).href
 await p.goto(url)
 await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero')
 const sets=+process.env.SETS||1
 for(let n=0;n<sets;n++)for(const stance of (process.env.KITS||'012').split('').map(Number))for(const role of (process.env.JOBS||'knight warrior mage ranger assassin').split(' ')){
 const row=await p.evaluate(({role,stance,seed,chapter,route})=>{
  let rand=seed
  Math.random=()=>{rand=(Math.imul(rand,1664525)+1013904223)>>>0;return rand/4294967296}
  profile=blankSky();home=true;job=role;modal='';prefs.audio=false;prefs.motion=false;prefs.tips=true
  prefs.selectedChapter=chapter
  if(route){
   profile.completed=31;profile.clears=10
   profile.routes={[chapter]:{mode:route,level:0,variant:0}}
  }
  Voyage.set(role,stance);reset(false,stance)
  if(journey.route.mode!==route||journey.chapter!==chapter)throw Error('wrong journey')
  openModal('guide');Settings.go('more')
  if($('autoPlay').getAttribute('aria-checked')==='false')$('autoPlay').click()
  leave()
  let seen='',timer=0,maxPlan=0,first=0
  const camps=[],problems=[]
  for(;timer<600*60&&!ended();timer++){
   const old=phase,now=elapsed*1000
   if(timer%3===0){
    const t=performance.now();FieldTools.tick(.05,now)
    if(old==='shop')maxPlan=Math.max(maxPlan,performance.now()-t)
   }
   if(!modal)update(1/60)
   if(!first&&phase==='fight'&&stageStats.damage)first=Math.round(timer/60)
   const key=phase+wave
   if(seen===key)continue
   seen=key
   if(phase==='shop'){
    const saved=JSON.parse(localStorage.getItem(storageKey))
    const h=run.record.at(-1)?.pursuit
    if(h?.go){
     const back=run.return16
     if(!h.spawned||!back||back.item.id!==h.id||back.item.grade!==h.grade||
        offers[back.slot]!==h.id||run.roll11[back.slot].grade!==h.grade)throw Error('broken promise '+role+' '+wave)
    }else if(run.return16)throw Error('unexpected reserve')
    if(!validate(saved)||!inspectArchive(makeArchive()))throw Error('invalid camp save '+role+' '+wave)
   }
   if(phase!=='fight')continue
   if(!inventory.every(i=>fits(i,i))||!owned().every(i=>canWear(i.id))||gold<0||Object.values(materials).some(v=>v<0)||new Set(owned().map(i=>i.uid)).size!==owned().length)throw Error('illegal kit '+job+' '+wave)
   if(inventory.some(i=>i.mate&&!fusion(i)))problems.push('bond'+wave)
   if(!handPiece())problems.push('weapon'+wave)
   const plan=hero.steps15?.plan,source=plan&&inventory.find(i=>i.uid===plan.from)
   if(plan?.form==='edge'&&(!source||!edge(source,handPiece())||inventory.some(g=>supports(source,g))))problems.push('invalid edge '+wave)
   camps.push({wave,bought,offers:offers.slice(),ret:run.return16?.item?.id,invite:run.offer16?.pair,gold,shape:plan?.form,socketed:inventory.some(i=>i.cut&&accepts(i.cut,i)),bonded:inventory.some(i=>i.mate&&fusion(i)),items:inventory.map(i=>i.id+(i.l>1?'*'+i.l:'')+(i.cut||'')+(i.mate?'&':'')+(i.extra||'')),reserve:stash.filter(Boolean).length,crafts:run.crafts,paths:Object.keys(pathLinks()),built:typeof Quartermaster!=='undefined'&&!!pathLinks()[Quartermaster.route()[0]],links:skills.reduce((a,s)=>a+s.links.length,0),time:Math.round(timer/60)})
  }
  const actions=run.record.map(z=>({w:z.wave,h:z.pursuit,v:z.formation16,gate:z.gate,form:z.technique?.form,casts:z.technique?.casts,hits:z.technique?.hits,parry:z.parries,cast:z.lines.filter(s=>s.casts).length}))
  return {role,stance,seed,chapter,route,first,actions,stage:phase,cleared:run.cleared,t:Math.round(timer/60),fight:Math.round(run.seconds),combos:run.record.reduce((a,r)=>a+r.combos,0),taken:run.record.reduce((a,r)=>a+r.taken,0),bought:camps.filter(c=>c.bought).length,crafts:run.crafts,perks,maxPlan:Math.round(maxPlan),problems,camps}
 },{role,stance,route:Number(process.env.ROUTE||0),chapter:(Number(process.env.CHAPTER||0)+(process.env.TOUR?n:0))%5,seed: +process.env.SEED+101*n||4327+101*n})
 console.log(JSON.stringify(row))
 assert.deepEqual(errors,[])
 if(row.route){
  assert.deepEqual(row.problems,[])
  assert.ok(['victory','lose'].includes(row.stage))
  if(row.stage==='victory')assert.equal(row.cleared,row.route===1?4:12)
 }else if(process.argv.includes('--campaign')||(!process.env.BASELINE&&!process.argv.includes('--strict-fusion')&&row.chapter===0)){
  assert.deepEqual(row.problems,[])
  assert.equal(row.stage,'victory')
  assert.equal(row.cleared,4)
  assert.equal(row.camps.length,4)
  assert.ok(row.crafts>0)
  assert.equal(row.bought,3)
  const third=row.camps[2]
  assert.ok(third.bonded||third.socketed,'a valid bond or socket by zone three')
  // The original support-only check would reject a support on a weapon
  // or a genuine second spell. Verify the actual host or both spell casts.
  for(const camp of row.camps.slice(1)){
   const played=row.actions.find(q=>q.w===camp.wave)
   assert.ok(camp.bought&&played,'one reward and report per leg')
   assert.ok(camp.links>0||camp.shape==='edge'||played.cast>=2,
    'each gate keeps a linked skill, verified weapon socket or second spell in use')
  }
  assert.ok(row.actions.slice(1).some(q=>q.hits>0||q.cast>=2),'a new action landed or two skills used')
 }else if(!process.env.BASELINE){assert.deepEqual(row.problems,[]);assert.ok(row.camps[1].links>0);assert.ok(row.camps[2].items.some(i=>i.includes("&")));assert.ok(row.cleared>=4&&row.crafts>0&&row.bought>=row.cleared-1)}
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
