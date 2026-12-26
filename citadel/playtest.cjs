// Historical 12-wave format only. Use crossing18-check.cjs for current journey lengths.
// Drive real movement, actions and stock. Run the simulation with a fixed 60 Hz clock.
// No invincibility, stat overrides, granting items or moving characters by teleport.
'use strict'
const assert=require('node:assert/strict')
const {chromium}=require('playwright'),{pathToFileURL}=require('url'),path=require('path')
async function main(){
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try {
 const page=await browser.newPage({viewport:{width:1200,height:676}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.stack?.slice(0,360)))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,400))})
 await page.addInitScript(seed=>{
  const raf=requestAnimationFrame
  window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn)
  Math.random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
 },+(process.env.SEED||7356))
 await page.goto(pathToFileURL(path.resolve(process.env.SRC||path.join(__dirname,'../Wanderers.html'))).href)
 await page.waitForFunction('typeof initialized!=="undefined"&&initialized')
 await page.evaluate(use=>{prefs.audio=false;window.detours=use},!!process.env.SIDES)
 await page.evaluate(([role,branch])=>{
  if(role)moveToRole(role,branch);window.testStance=branch;window.testRole=role
  home=false;renderUI();saveGame()
 },[process.env.ROLE||'knight',Number(process.env.STANCE||0)])
 await page.evaluate(()=>{window.legend={
  defenseAndLoss(){
   if(!prep())throw Error('Need a camp')
   const starts=JSON.stringify(profile),won=prefs.crowns
   start()
   let parries=0
   for(let i=0;i<60*125&&phase==='fight';i++){
    const pos=toMetres(hero),next=walkmap.way.steer(pos.x,pos.z,4)
    stick=leg.active?null:direction(next.x-pos.x,next.z-pos.z)
    const warning=mobs.find(m=>m.wind&&m.wind.left>.135&&m.wind.left<.28&&dist(hero,m)<122)
    const parry=(!parries&&warning&&readyMove()&&hero.inv<=0)
    if(keys.KeyL&&elapsedFight-hero.blockTime>.32)keys.KeyL=false
    if(parry){
     keys.KeyL=true;virtualAim=direction(warning.x-hero.x,warning.y-hero.y)
     action('KeyL',virtualAim)
    }
    update(1/60)
    parries=stageStats.parries
   }
   stick=virtualAim=null
   if(!parries||phase!=='lose'||prefs.crowns!==won||!run.record.at(-1)?.lost)throw Error('Loss '+JSON.stringify({parries,phase,won,live:prefs.crowns,last:run.record.at(-1)?.lost}))
   const replay=()=>Array.from($('finish').querySelectorAll('button'))
   replay()[0].click()
   if(!reviewing()||!$('statList').textContent.includes('失守'))throw Error('Loss readout')
   leave();replay().find(b=>b.textContent==='重新挑戰').click()
   if(phase!=='fight'||wave!==1||atHome()||hero.hp!==maxLife()||JSON.stringify(profile)!==starts||prefs.crowns!==won)throw Error('Restart')
   return parries
  },
  trialCourse(k){
   const pre=JSON.stringify(snapshot()),old=capacity(),was=talent(k)
   visitSky(k);tryTrail(k)
   if(!trial)throw Error('Cannot enter trial '+k)
   let debug=[]
   for(let i=0;trial&&i<60*22;i++){
    if(trial.finish==null){
     const p=trial.point,r=dist(hero,p),a=direction(p.x-hero.x,p.y-hero.y,r)
     virtualAim=a;stick=a
     if(p.kind==='roll'&&r<98){
      if(hero.dash<=0)action('Space',a)
      else if(r<78)stick=null
     }
     if(p.kind==='hit'&&r<82){
      stick=null
      if(readyMove())action('KeyJ',a)
     }
     if(i%60===0)debug.push([p.kind,Math.round(r),anim.id])
     if(i===0||hazards.length&&i%31===0)paintField()
    }
    update(1/60)
   }
   if(trial||!trailMessage?.success||!talent(k)||capacity()!==old+(was?0:5))throw Error('Trial '+k+' '+JSON.stringify(debug))
   if(pre!==JSON.stringify(snapshot()))throw Error('Campaign changed after trial '+k)
   leave()
   return profile.records[k]
  },
  labTest(){
   const pre=JSON.stringify([snapshot(),profile]),saved=localStorage.getItem(storageKey)
   const ids=eligiblePaths()
   for(const [j,k] of ids.entries()){
    borrowPath(k)
    if(!lab||!pathLinks()[k])throw Error('Missing loadout '+k)
    wave=[4,8,12][j%3];start()
    for(let f=0;f<14&&phase==='fight';f++)update(1/60)
    if(phase==='fight'){
     if(!leg.isBoss||!leg.active)throw Error('Boss not engaged '+k)
     if(j<3){
      world3D.snap=true;paintField()
      if(Math.abs(world3D.width-29.7)>.001)throw Error('Boss scale')
     }
     for(let f=0;f<180&&phase==='fight';f++)legend.step(f)
     if(phase==='fight')labResult(false,true)
    }
    if(!lab.summary)throw Error('No lab report')
    exitLab()
    if(pre!==JSON.stringify([snapshot(),profile])||saved!==localStorage.getItem(storageKey))throw Error('Campaign changed after lab '+k)
   }
   return ids.length
  },
  buy(){
   if(phase!=='shop')return '+'
   const prefs=[...(window.detours&&[2,8].includes(wave)&&!active('C07')?['C07']:[]),'W18','W05','W06','W08','W03','A03','W02','A01','C05','R03','A08','G08','G07','G10','G09','G06','G03',...offers.filter(id=>id!=='C07'&&!active(id))]
   for(const id of prefs){
    const n=offers.indexOf(id);if(n<0||payable(n)>gold)continue
    chooseShop(n)
    const q=vacancy(storeItem)
    if(q&&commitPlacement(storeItem,q))return id
   }
   return '+'
  },
  step(j){
   const a=nearest()[0],range=a?dist(hero,a):1e6,pt=toMetres(hero)
   const target=compassPath().steer(pt.x,pt.z,5)
   const follow=leg.active&&a?toMetres(a):target
   let q=follow
   const blocked=leg.active&&a&&!clearShot(hero,a,.43)
   if(blocked){
    const f=window.approach ||=walkmap.field()
    f.find(q.x,q.z);q=f.steer(pt.x,pt.z,3)
   }
   if(leg.active&&range<72)stick=null
   if(leg.active&&blocked&&j%160>100){
    // Step out of a wall's shadow when the approach is blocked by a prop.
    const toward=Math.atan2(follow.z-pt.z,follow.x-pt.x)+(Math.floor(j/320)%2?1:-1)*1.39
    stick=direction(Math.cos(toward),Math.sin(toward))
   }
   else stick=direction(q.x-pt.x,q.z-pt.z)
   if(!leg.active&&range<130)stick=null
   // Trained ranged characters fire on the move, keeping a lane open. No
   // overrides of world state or health. This is input to the rehearsal only.
   const ranged=job==='mage'||discipline().id==='stars'||job==='ranger'
   if(ranged&&leg.active&&a&&!blocked&&range<325){
    const heading=Math.atan2(a.y-hero.y,a.x-hero.x)
    const turn=Math.floor(elapsedFight/3)%2?1:-1
    for(const k of [turn,-turn]){
     const side=heading+k*(range<156?2.36:range<235?1.83:1.274)
     const dx=Math.cos(side),dy=Math.sin(side)
     if(walkmap.canWalk(pt.x+dx*1.57,pt.z+dy*1.57,.47)&&walkmap.direct(pt.x,pt.z,pt.x+dx*1.57,pt.z+dy*1.57,.422)){
      stick=direction(dx,dy);break
     }
    }
   }
   virtualAim=a?direction(a.x-hero.x,a.y-hero.y,range):null
   const evade=ranged&&leg.active&&hero.inv<=0&&hero.dash<=0&&
    (hazards.some(w=>exposed(hero,w)&&w.life-w.t<=.233)||mobs.some(m=>m.wind&&m.wind.left<.154&&dist(hero,m)<96))
   if(evade)action('Space')
   else if(range<595&&j%4===0&&readyMove()){
    const heal=skills.findIndex(x=>x.i.id==='G08'&&x.cd<=0&&hero.hp<hero.max-7)
    const cast=skills.findIndex(x=>x.cd<=0&&x.i.id!=='G08')
    if(heal>=0)action(heal)
    else if(run.radiance>=maxEnergy&&mobs.length>=3)action('KeyR')
    else if(range<=125&&mobs.length>=3&&hero.spin<=0)action('KeyE')
    else if(cast!==-1)action(cast)
    else if(range<141||ranged&&!blocked&&range<483)action('KeyJ')
    else if(range<243&&hero.lunge===0&&clearShot(hero,a,.43))action('KeyF')
   }
   update(1/60)
  }
 }})
 if(process.env.AFTERMATH)console.log('Perfect guards',await page.evaluate(()=>legend.defenseAndLoss()),'loss report, restart, no medal for defeat')
 // Optional endgame fixture only. Default runs earn and test every unlock.
 if(process.env.STUDIES)await page.evaluate(()=>{profile.clears=3;saveGame()})
 for(const c of (process.argv.slice(2).length?process.argv.slice(2):['0','1','2','3','4']).map(Number)){
 await page.evaluate(c=>{if(phase!=='ready'||journey.chapter!==c){prefs.selectedChapter=c;home=false;reset(false);run.stance=window.testStance;renderUI()}window.approach=null},c)
 const studies=process.env.STUDIES?await page.evaluate(()=>legend.labTest()):0
 let run=[],time=0,trials=[]
 for(let stage=1;stage<=+(process.env.COUNT||12);stage++){
 if(process.env.STUDIES&&[1,3,5,7].includes(stage)){
  const id=['west','east','dusk','dawn'][(stage-1)/2]
  const used=await page.evaluate(k=>{
   if(phase==='blessing')chooseBoon(['sword','oak','harvest','arcane','dawn','breeze'].find(k=>run.choices.includes(k))||run.choices[0])
   return legend.trialCourse(k)
  },id)
  trials.push(used)
 }
 const v=await page.evaluate(stage=>{
  if(phase==='blessing')chooseBoon(['sword','oak','harvest','arcane','dawn','breeze'].find(k=>run.choices.includes(k))||run.choices[0])
  if(stage===13)endless()
  const purchased=legend.buy()
  if(window.testStance!==run.stance||window.testRole!==job)throw Error('Branch changed '+discipline().id)
  const detour=window.detours&&terrain.shrines.find(p=>p.from+1===stage)
  if(detour){chartStart();markSide(detour);if(currentDetour()?.i!==detour.i)throw Error('Pin not set '+detour.i)}
  if(!inspectArchive(makeArchive()))throw Error('Portable archive rejected '+stage)
  start()
  const armed=build().power,home=toMetres(hero),t0=performance.now()
  let frame=0,reach=0,jump=0,inWater=0,folds=0
  for(;frame<60*117&&phase==='fight';frame++){
   const p=toMetres(hero),previousFold=fx.findLast(f=>f.type==='fold')
   legend.step(frame)
   const r=toMetres(hero),delta=Math.hypot(r.x-p.x,r.z-p.z)
   // A blocked blink can be shorter than one metre. Check the entire
   // segment on every new fold, independent of rounded reporting values.
   const fold=fx.findLast(f=>f.type==='fold')
   const blink=fold&&fold!==previousFold
   if(delta>=1&&!blink)window.jumpNote={p,r,delta,anim:anim.id,t:elapsedFight,waiting:clearing,phase,ev:fx.filter(f=>f.t<=1/60).map(f=>f.type)}
   if(blink){
    if(delta>4.47||!walkmap.direct(p.x,p.z,r.x,r.z,.22)||!walkmap.canWalk(r.x,r.z,.21))throw Error('Unsafe blink '+JSON.stringify({p,r,delta,phase,wave}))
    folds++
   }else jump=Math.max(jump,delta)
   if(!leg.active&&phase==="fight")reach=frame
   if(!Number.isFinite(hero.x*hero.y*hero.hp))throw Error('Invalid hero')
   if(terrain.space(r.x,r.z)>.16)inWater++
  }
  const p=toMetres(hero)
  if(phase==='fight'&&frame>6000)throw Error('Overtime '+JSON.stringify({stage,p,site:currentDetour(),purchase:purchased,haveKey:active('C07'),locked:journey.locked,remaining,queued:landings.length,aim:virtualAim,stick,ob:walkmap.nearest(p.x,p.z),foes:mobs.map(v=>[v.k,v.x/METRE,v.y/METRE,v.hp])}).slice(0,570))
  if(jump>=1)throw Error('Unexplained displacement '+JSON.stringify(window.jumpNote))
  if(detour&&phase!=='fight'&&(!journey.used.includes(detour.i)||journey.pin!=null))throw Error('Missed side reward '+journey.chapter+'/'+stage+' '+detour.kind)
  const out={folds,side:detour?.kind,c:journey.chapter,w:stage,n:stageStats.kills,purchased,armed,hp:hero.hp,hit:stageStats.taken,walk:Math.round(reach/6)/10,t:Math.round(frame/60),phase,jump,inWater,valid:validate(snapshot()),ms:Math.round(performance.now()-t0)}
  if(phase==='fight')out.stuck={at:p,target:destination(),terrain:terrain.space(p.x,p.z),visible:leg.active,way:compassPath().steer(p.x,p.z,5),step:stick,anim:anim.id,list:mobs.map(m=>[m.k,Math.round(m.x/METRE*10)/10,Math.round(m.y/METRE*10)/10,Math.round(m.hp)]).slice(0,8)}
  return out
 },stage)
 run.push(v);time+=v.ms
 if(process.env.VERBOSE||['fight','lose'].includes(v.phase)||!v.valid||v.jump>1||v.inWater>0)console.log(v)
 assert.equal(v.inWater,0);assert(v.jump<1&&v.valid)
 assert.equal(v.phase,stage===12?'victory':stage%4===0&&stage<=24?'blessing':'shop','chapter '+c+' wave '+stage)
 }
 if(process.env.AFTERMATH&&run.at(-1).phase==='victory'){
  const checked=await page.evaluate(()=>{
   const earned=!!(prefs.crowns>>journey.chapter&1),end=$('finish')
   if(!earned||end.querySelectorAll('.realmSeal').length!==5||!end.querySelector('.realmSeal.gained'))throw Error('Medal')
   end.querySelector('.teal').click()
   if(!reviewing()||!$('statList').textContent.includes('12 波'))throw Error('Victory report')
   leave()
   const old=JSON.stringify(inventory)
   end.querySelectorAll('button')[2].click()
   if(phase!=='shop'||wave!==13||JSON.stringify(inventory)!==old)throw Error('Endless state')
   if(!inspectArchive(makeArchive()))throw Error('Endless export')
   start()
   if(!leg.active||!landings.length||mobs.length)throw Error('Endless telegraph')
   for(let i=0;i<60;i++)update(1/60)
   if(!mobs.length)throw Error('Endless arrival')
   return prefs.crowns
  })
  console.log('Medal flags',checked,'wave 12 review, endless entry and export')
 }
 if(studies)console.log('Lab',studies,'loadouts. Trial bests',trials)
 assert.deepEqual(errors,[])
 console.log(await page.evaluate(()=>discipline().id),c,run.at(-1).phase,run.map(v=>v.n+'/'+v.hp+'@'+v.t).join(' '),time+' ms')
 }
 }finally{await browser.close()}
}
main().catch(e=>{console.log(e.stack?.slice(0,900));process.exitCode=1})
