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
 // Headless simulation: keep combat, loot, AI planning and terrain. Skip UI and disk writes.
 await p.evaluate(()=>{renderUI=saveGame=saveSettings=()=>{};prefs.audio=false;prefs.motion=false
  // Keep collision and route data, skip Three.js meshes in the batch harness.
  world3D.load=function(s,d){this.data=s;this.islands=d}
  Hollows.open=()=>{};world3D.resize=()=>{}})
 const {STYLE="standard",MODE=0,TACTIC=0,KIT=0,SETS=1,OFFSET=0,CHAPTER=0,LEVEL=0,FPS=30}=process.env
 const {PICK='historical',ORDER='normal'}=process.env
 const allPicks=process.argv.includes('--all-picks')
 const difficulty=1
 const requested=process.argv.find(a=>a.startsWith('--difficulty='))
 assert.ok(!requested||requested==='--difficulty=1','FARBOUND uses one fixed combat curve. LEVEL controls pilot skill only.')
 for(let n=+OFFSET;n<+OFFSET+Number(SETS);n++)for(let stance=0;stance<3;stance++)for(const role of (process.env.ROLE?[process.env.ROLE]:Object.keys(await p.evaluate(()=>guild)))){
 const row=await p.evaluate(({style,role,stance,seed,chapter,l,fps,kit,adapt,mode,difficulty,allPicks,pick,order})=>{
  let env=seed,input=seed+410
  Math.random=()=>{env=(Math.imul(env,1664525)+1013904223)>>>0;return env/4294967296}
  const random=()=>{input=(Math.imul(input,1664525)+1013904223)>>>0;return input/4294967296}
  profile=blankSky();home=true;job=role;modal='';prefs.selectedChapter=chapter
  Voyage.set(role,stance)
  if(mode)profile.schools9={[role]:mode===1?Math.floor((seed-4327)/101)%5:mode-2}
  const rank=kit===3?0:kit===4?5:chapter
  profile.completed=(1<<rank)-1;profile.clears=rank*5
  // Pin archived comparison builds to the same rule. Current builds ignore this legacy field.
  profile.routes={[chapter]:{mode:kit===4?2:0,level:difficulty}}
  if(kit===1||kit===2){
   const ids=Voyage.standard(role,stance).map(i=>i.id)
   profile.vault=ids.slice(0,2).map((id,j)=>({key:j+1,id,rank:kit,plus:kit===1?2:5,mods:(j?['heart','shell']:['edge','gleam']).slice(0,kit)}))
   profile.serial=2
  }
  reset(false,stance)
  if(difficulty!==Dungeons.level())throw Error('route difficulty mismatch')
  const waves=[],plan=[.12,.36,.68,1][l],delay=[.61,.42,.25,.15][l]
  let next=0,seen='',t=0,shop,atTen,first,lastDamage=0,idleSince=0
  // The choice lane is independent of the movement and combat PRNGs.
  function planned(){
   const plans=offers.map((id,j)=>({id,j,...TrailUI.plan(j)}))
   const forced=/^[0-3]$/.test(pick)
   const usable=plans.filter(e=>e.q||e.host||e.quick)
   const list=usable.length?usable:plans
   const take=fn=>[...list].sort((a,b)=>fn(b)-fn(a)||a.id.localeCompare(b.id))[0]
   const i=forced?plans[Number(pick)]:pick==='random'?[...list].sort((a,b)=>a.id.localeCompare(b.id))[Math.floor(Adventure8.dice(817)()*list.length)]:
    pick==='weapon'?take(p=>p.alt?11:p.id===wishedId()?7:'SG'.includes(p.id[0])?3:1):
    pick==='survival'?take(p=>p.id==='C01'?6:'AR'.includes(p.id[0])?4:p.id==='G07'?3:1):
    pick==='range'?take(p=>p.id==='S01'?10:p.id==='A05'?8:'SG'.includes(p.id[0])?4:1):
    take(p=>p.id===wishedId()?10:owned().some(o=>[...skillPairs,...gearPairs,...supportPairs].some(g=>g.key===pairKey(o.id,p.id)))?7:'SG'.includes(p.id[0])?3:1)
   chooseShop(i.j)
   if(pick==='weapon'&&i.alt)i.q=i.alt.spot
   const ok=i.quick?Finds.takeQuick(storeItem):i.host?socketGem(storeItem,i.host):i.q||i.slot>=0?commitPlacement(storeItem,i.q,i.slot):salvageReward(storeItem)
   if(!ok||bought!==i.id)throw Error('Choice '+pick+' failed '+i.id)
   shop=Quartermaster.camp()
  }
  function browse(){
   if(run.haul?.length&&random()<.5+l*.18)Spring.claim(run.haul[0],'inscribe',true)
   if(wave>3&&random()<[.25,.14,.05,0][l])return
   const j=wave===2?2:wave===3?1:Math.floor(random()*4)
   if(payable(j)>gold)return
   chooseShop(j)
   if(storeItem&&style==='hoard'){
    const slot=stash.findIndex(x=>!x)
    if(slot>=0)commitPlacement(storeItem,null,slot)
    return
   }
   if(storeItem)autoPlace(storeItem)
   if(wave>=3&&random()<.35+l*.22){
    const e=availableCrafts().find(e=>e.tab<=2)
    if(e)performCraft(e)
   }
   clearSelection()
  }
  function play(){
   if(phase==='blessing'){chooseBoon(random()<plan?Quartermaster.boon():run.choices[0]);return}
   if(prep()){
    if(shop){if(shop())return;shop=null}
    // Keep the historical matrix comparable, with an opt-in second pass
    // matching the playable UI where each exit requires one reward.
    if(pick==='live'&&phase==='shop'&&!bought)throw Error('AI missed reward '+chapter+'/'+wave)
    if(allPicks&&phase==='shop'&&!bought){
     const j=0,p=TrailUI.plan(j)
     chooseShop(j)
     const ok=p.quick?Finds.takeQuick(storeItem):p.host?socketGem(storeItem,p.host):p.q||p.slot>=0?commitPlacement(storeItem,p.q,p.slot):salvageReward(storeItem)
     if(!ok||!bought)throw Error('Unclaimable exit '+chapter+'/'+wave)
    }
    if(allPicks&&phase==='shop'&&wave<=12&&flourishRank()!==wave-1)throw Error('Missed gain at '+wave)
    start();return
   }
   if(phase!=='fight'||clearing){autoStride=null;return}
   const m=nearest()[0],d=m?dist(m,hero):Infinity
   const a=m&&(leg.active||d<380)&&clearShot(hero,m,.13)?direction(m.x-hero.x,m.y-hero.y,d):null
   const pos=toMetres(hero),q=leg.guide||destination()
   if(style==='explore'&&!leg.active&&leg.hollow&&!leg.hollow.used&&t-idleSince<7){
    autoStride=direction(leg.hollow.x-pos.x,leg.hollow.z-pos.z);return
   }
   if(!leg.active&&t-idleSince>10){
    const way=walkmap.way.steer(pos.x,pos.z,1.6)
    autoStride=direction(way.x-pos.x,way.z-pos.z);return
   }
   if(stageStats.damage!==lastDamage){lastDamage=stageStats.damage;idleSince=t}
   const reach=t-idleSince>10?62:({axe:132,maul:136,lance:148,buckler:210,stars:210,wand:220,orb:225,codex:240,longbow:267,shortbow:217,crossbow:250})[discipline().id]||78
   autoStride=a?d>reach*(.68+.105*l)?a:null:leg.active?m?direction(m.x-hero.x,m.y-hero.y):null:direction(q.x-pos.x,q.z-pos.z)
   if(leg.active&&m&&!a&&t-idleSince>6){
    const angle=Math.atan2(m.y-hero.y,m.x-hero.x)+1.2*Math.sin(t*.8)
    autoStride={x:Math.cos(angle),y:Math.sin(angle)}
   }
   if(!a||random()<[.16,.1,.05,.01][l])return
   if(hero.ray){hero.ray.a=a;return}
   if(!hero.dash&&hazards.some(o=>exposed(hero,o)&&o.life-o.t<.62)&&random()<[.25,.5,.75,.9][l]){
    autoStride={x:a.y,y:-a.x};action('Space',autoStride);return
   }
   if(pick==='live'&&stageStats.pursuit?.go&&random()<plan&&Quartermaster.react())return
   if(pick==='live'&&Quartermaster.technique(m,a,d,reach)||!readyMove())return
   const n=random()<plan?Quartermaster.castIndex(d):Math.floor(random()*skills.length)
   if(run.radiance>=maxEnergy&&random()<[.1,.28,.6,.95][l])action('KeyR',a)
   else if(n>=0&&skills[n]?.cd<=0&&d<290&&random()<[.35,.5,.7,.95][l])action(n,a)
   else if(d<reach+35)action('KeyJ',a)
  }
  let shown=[],quality
  const hitBase=hit
  hit=function(m,v,color,slow,skill,kind,e){
   const w=waves.at(-1)
   if(w&&m.hp>0&&v>0){
    if(e?.suppress&&w.firstExtra==null)w.firstExtra=+t.toFixed(2)
    if(wave>1&&skill?.i&&(skill.i.mate||skill.i.cut)&&w.firstLink==null)w.firstLink=+t.toFixed(2)
   }
   return hitBase.apply(this,arguments)
  }
  for(let frame=0;frame<fps*1200&&!ended();frame++){
   t=frame/fps
   if(frame===600*fps)atTen=run.cleared
   const key=phase+wave
   if(key!==seen){
    seen=key;autoStride=null;idleSince=t;lastDamage=0
    next=t+(home?22-l*6:phase==='shop'?23-l*6:phase==='blessing'?5:delay)
    if(phase==='shop'){
     const last=waves.at(-1)?.pursuit
     if(last?.go){
      const back=run.return16,deal=back&&run.roll11[back.slot]
      if(!last.spawned||!deal||deal.id!==last.id||deal.grade!==last.grade||deal.myth!==waves.at(-1).heldMyth||
        offers[back.slot]!==last.id||offers.length!==4||new Set(offers).size!==4)throw Error('Lost carried item '+chapter+'/'+wave)
     }
     if(mode&&adapt&&pick!=='live')Road.chooseAI()
     if(order==='rotate'&&wave===2){
      offers.push(offers.shift());costs.push(costs.shift())
      if(run.shelf)run.shelf=[...offers]
      if(run.roll11)run.roll11.push(run.roll11.shift())
      if(run.protected15)run.protected15=run.protected15.map(n=>(n+3)%4)
      if(run.lock>=0&&run.lock!=null)run.lock=(run.lock+3)%4
     }
     shown=[...offers]
     if(run.roll11?.some((r,j)=>r.id!==offers[j]))throw Error('Quality changed at '+wave)
     quality=run.roll11?.map(q=>[q.grade,q.myth])
     if(pick==='live')shop=Quartermaster.onRoad()
     else if(pick!=='historical'&&(!/^[0-3]$/.test(pick)||wave===2)){
      planned()
     }else{
     shop=style==='hoard'||style==='random'?browse:random()<plan?Quartermaster.camp():browse
     if(adapt&&style!=='hoard'&&style!=='random'){
      run.fork=Number(hero.hp>hero.max*.8&&l>=2)
      const j=mode?Schools.choice():offers.findIndex(id=>isCut({id})&&Adventure8.host(id))
      if(j>=0&&random()<.4+.18*l){
       chooseShop(j);socketGem(storeItem,Adventure8.host(offers[j]));shop=Quartermaster.camp()
      }
     }
     }
    }
    if(phase==='fight'){
     if(!inventory.every(i=>fits(i,i))||gold<0||Object.values(materials).some(v=>v<0))throw Error('invalid layout')
     waves.push({wave,invite:run.offer16?.pair,heldMyth:run.hunt16?.item.myth,rank:run.flourish||0,event:run.road9?.wave===wave?run.road9.kind:null,rare:!!run.encounter?.rare,bag:inventory.map(i=>i.id),shown,quality,low:hero.hp,max:hero.max,bought,cuts:inventory.filter(i=>i.cut).map(i=>i.cut),crafts:run.crafts,at:Math.round(t)})
    }
   }
   if(t>=next){play();next=t+(prep()?.82:delay*(.75+random()*.5))}
   const cur=phase==='fight'?waves.at(-1):null
   if(!modal)update(1/fps)
   if(cur&&phase!=='fight')Object.assign(cur,{hits:stageStats.damage,combo:stageStats.combos,
    sec:Math.round(elapsedFight),absorbed:stageStats.absorbed,parries:stageStats.parries,
    taken:stageStats.taken,style:stageStats.technique,gate:stageStats.gate,
    pursuit:stageStats.pursuit})
   if(cur&&stageStats.damage&&!cur.firstDamage)cur.firstDamage=Math.round(t)
   if(phase==='fight'&&waves.length===wave){
    const w=waves.at(-1)
    if(leg.active&&w.entered==null)w.entered=Math.round(t)
    w.low=Math.min(w.low,hero.hp);w.taken=stageStats.taken;w.combos=stageStats.combos
    if(!first&&stageStats.damage)first=Math.round(t)
   }
  }
  hit=hitBase
  return {style,difficulty,school:run.school9,death:run.fellTo,role,stance,seed,l,chapter,kit,size:Dungeons.size(),wallet:profile.wallet||0,first,bird:!!run.bird,rescue:!!run.rescue,stage:phase,cleared:run.cleared,atTen:atTen??run.cleared,t:Math.round(t),waves}
 },{style:STYLE,pick:PICK,order:ORDER,difficulty,allPicks,role,stance,mode:+MODE,adapt:+TACTIC,kit:+KIT,seed:(+KIT===3?84327:4327)+101*n,chapter:+CHAPTER,l:+LEVEL,fps:+FPS})
 console.log(JSON.stringify(row));assert.deepEqual(errors,[]);assert.ok(['victory','lose'].includes(row.stage)||row.t===1200)
 }
 }finally{await Promise.race([b.close(),new Promise(resolve=>setTimeout(resolve,4000))])}
})().then(()=>process.exit(0)).catch(e=>{console.error(e);process.exitCode=1})
