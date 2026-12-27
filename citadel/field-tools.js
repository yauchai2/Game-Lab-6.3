'use strict'
// A checkpoint is one atomic write. The outer record remains playable by older
// builds. Encode shared references once so owners, marks and cooldowns stay linked.
const FieldTools=(()=>{
 let bot=false,debug=false,stage='',age=0,next=0,frames=0,lastSave=0,lastSpot='',lastInfo=0,fps=0
 function pack(root){
  const ids=new Map(),table=[]
  function ref(v){
   if(!v||typeof v!=='object')return v
   if(!ids.has(v)){
    const id=table.length
    ids.set(v,id)
    const row=[Array.isArray(v)?'a':v instanceof Map?'m':v instanceof Set?'s':'o',[]]
    table.push(row)
    const entries=v instanceof Map?v.entries():Object.entries(v instanceof Set?[...v]:v)
    for(const [key,value] of entries)row[1].push([ref(key),ref(value)])
   }
   return {id:ids.get(v)}
  }
  ref(root)
  return table
 }
 function unpack(table){
  if(!Array.isArray(table)||!table.length||table.some(row=>!Array.isArray(row)||!['a','m','s','o'].includes(row[0])||!Array.isArray(row[1])))throw Error('Invalid graph')
  const list=table.map(([k])=>k==='a'?[]:k==='m'?new Map():k==='s'?new Set():{})
  function ref(v){
   if(!v||typeof v!=='object')return v
   if(!Number.isInteger(v.id)||v.id<0||v.id>=list.length)throw Error('Invalid link')
   return list[v.id]
  }
  table.forEach(([,pairs],i)=>{
   const dest=list[i]
   for(const [key,value] of pairs){
    const k=ref(key),v=ref(value)
    if(dest instanceof Map)dest.set(k,v)
    else if(dest instanceof Set)dest.add(v)
    else{
     if(typeof k!=='string'||['__proto__','constructor','prototype'].includes(k))throw Error('Invalid key')
     if(Array.isArray(dest)&&(!/^\d+$/.test(k)||Number(k)>=pairs.length))throw Error('Invalid index')
     dest[k]=v
    }
   }
  })
  return list[0]
 }
 let lastStable=-2
 function save(force=true){
  if(!initialized||lab||trial||!hero||drag||StarStudio.active||modal==='recover')return
  if(prep()){
   const pos=home?Town.where:toMetres(hero)
   const spot=[home,pos.x,pos.z].join(',')
   if(lastSpot!==spot){saveGame();lastSpot=spot}
   return
  }
  // Deferred spell callbacks are closures. Prefer a settled frame, but bound
  // the rollback for sustained channelling or repeated attacks.
  if(phase!=='fight'||hero.hp<=0)return
  if(!force&&tasks.length&&elapsedFight-lastStable<1.45)return false
  try{
   const base=JSON.parse(localStorage.getItem(storageKey))
   if(base?.run?.seed!==run.seed||base.wave!==wave||base.home||!['ready','shop'].includes(base.phase))return
   delete base.undo15
   Duet.remember()
   base.live=pack({version:1,leadWaiting:Duet.leadDown(),hero,mobs,landings,coins,skills,remaining,spawn,anim,combo,elapsedFight,
    hazards,waveSize,stageStats,enemyIndex,bossWave,clearing,leg,elapsed,skillSlot,bolts,droplets,
    gold,inventory,stash,run,materials,nextId,profile,route:journeySave(),loot:Relics.packField()})
   saveOK=!!Checkpoints.write(base)
   if(saveOK)lastStable=elapsedFight
  }catch{saveOK=false}
  Paper.saveNotice()
 }
 function restore(held=null){
  sync()
  if(home||!prep())return
  let base
  try{
   base=held||JSON.parse(localStorage.getItem(storageKey))
   if(!base?.live)return
   const v=unpack(base.live)
   if(v.version!==1||v.run.seed!==run.seed||v.route.seed!==journey.seed||
    !journeyValid(v.route)||!goodSky(v.profile)||!model.moves[v.anim.id]||
    !Number.isFinite(v.hero.x)||!Number.isFinite(v.hero.y)||!(v.hero.hp>0)||
    ![v.mobs,v.skills,v.inventory,v.stash,v.landings,v.hazards,v.coins,v.bolts,v.droplets].every(Array.isArray)||
    !v.mobs.every(m=>m&&Number.isFinite(m.x)&&Number.isFinite(m.y)&&Number.isFinite(m.hp))||
    !v.leg||!v.stageStats||!v.loot||!Number.isFinite(v.elapsedFight)||!Pursuit.live(base,v)||!Postroad.checkpoint(v,base)||window.Tide?.liveOK(v,base)===false)throw Error()
   if(held){v.profile=profile;v.gold=profile.wallet||0}
   WayCamp.pack()
   journeyRestore(v.route)
   ;({hero,mobs,landings,coins,skills,remaining,spawn,anim,combo,elapsedFight,hazards,waveSize,
     stageStats,enemyIndex,bossWave,clearing,leg,elapsed,skillSlot,bolts,droplets,gold,inventory,
     stash,run,materials,nextId,profile}=v)
   Postwhale.attach()
   Relics.unpackField(v.loot)
   phase='fight';bagOpen=false;historyStack=[];tasks=[];fx=[];hero.pending=null
   window.Tide?.mount()
   Duet.restore(v)
   if(!hero.school)Schools.begin()
   else hero.school.kit=Weave.equip()
   const p=destination()
   walkmap.way.find(p.x,p.z);walkmap.hunt.find(hero.x/METRE,hero.y/METRE)
   leg.interval=0;Contact.reset();FirstSteps.start();freeHand();renderUI()
   $('recoverTitle').textContent=terrain.book.name+' · '+Dungeons.label()
   $('recoverText').textContent=profession().name+'　生命 '+Math.ceil(hero.hp)+' / '+hero.max+'　擊倒 '+stageStats.kills
   if(held)save()
   modal='recover'
   $('recover').showModal()
  }catch{
   if(!base?.live)return
   profile=base.profile||profile;modal='';reset(false);applySnapshot(base);renderUI()
   say('戰況無法載入，已回到出發前')
  }
 }
 $('recover').oncancel=e=>e.preventDefault()
 $('recoverGo').onclick=()=>{
  $('recover').close();modal='';last=performance.now();hero.inv=Math.max(hero.inv,.8)
  renderUI();mixSound()
 }
 function sync(){
  $('autoPlay').hidden=$('pilotNote').hidden=!!(trial||lab)
  $('slotSwap').hidden=!!(trial||lab)
  $('slotSwap').textContent=challenge8||classic16?'返回原有旅程':rookieSlot?'切回原有存檔':'切到新手試玩存檔'
  $('autoPlay').setAttribute('aria-checked',String(bot))
  $('diagnostics').setAttribute('aria-checked',String(debug))
  $('fieldTools').hidden=!bot&&!debug
  $('takeOver').hidden=!bot
  $('telemetry').hidden=!debug
 }
 function stop(){
  bot=false;autoStride=null;stage='';provision=null;sync()
  // The pilot hides both the drops and the bag. Hand the clearing back
  // before the same input reaches the keyboard or pointer handlers.
  if(phase==='shop'&&!modal)window.TrailUI?.reopen()
 }
 $('slotSwap').onclick=()=>{
  save()
  if(challenge8)return Lodge.exitChallenge()
  const url=new URL(location.href)
  if(classic16)url.searchParams.delete('classic')
  else if(rookieSlot)url.searchParams.delete('slot')
  else url.searchParams.set('slot','rookie')
  location.assign(url.href)
 }
 $('diagnostics').onclick=()=>{debug=!debug;sync()}
 $('autoPlay').onclick=()=>{if(bot)stop();else{bot=true;sync()}}
 $('takeOver').onclick=stop
 for(const event of ['pointerdown','keydown'])window.addEventListener(event,e=>{
  if(bot&&!modal&&e.target!==$('takeOver'))stop()
 },true)
 window.addEventListener('pagehide',()=>save())
 let provision=null,lastHit=0,lastTotal=0
 function drive(dt){
  if(!bot||modal||drag)return
  if(padMove||padAim){stop();return}
  if(ended()||trial||lab){stop();return}
  const key=phase+wave
  if(stage!==key){
   stage=key;age=0;next=0;autoStride=null;lastHit=0;lastTotal=0
   provision=phase==='shop'?Quartermaster.onRoad():null
   $('takeOver').textContent=provision?'AI 整備 · 接手':'AI 遊玩中 · 接手'
  }
  age+=dt
  if(phase==='blessing'){if(age>3)chooseBoon(Quartermaster.boon());return}
  if(prep()){
   if(provision){
    if(age<Math.max(.8,next))return
    const note=provision()
    if(note){
     $('takeOver').textContent=note+'　· 接手'
     next=age+(profile.clears<4?1.35:.95)
     return
    }
    provision=null
   }
   if(age>(home?1.4:4))start()
   return
  }
  if(phase!=='fight'||clearing){autoStride=null;return}
  if(age<next)return
  next=age+.09
  const m=nearest()[0],d=m?dist(m,hero):Infinity
  const target=m&&(leg.active||d<380)&&clearShot(hero,m,.13)
  const a=target?direction(m.x-hero.x,m.y-hero.y,d):null
  if(stageStats.damage!==lastTotal){lastTotal=stageStats.damage;lastHit=age}
  const reach=age-lastHit>10?62:hero.moon?245:({axe:131,maul:137,fist:84,lance:151,buckler:211,stars:210,wand:224,orb:225,codex:245,longbow:268,shortbow:217,crossbow:250})[discipline().id]||78
  const p=toMetres(hero),q=leg.guide||destination()
  autoStride=a?d>reach?a:null:leg.active?m?direction(m.x-hero.x,m.y-hero.y):null:direction(q.x-p.x,q.z-p.z)
  if(hero.ray){if(a)hero.ray.a=a;return}
  if(a&&!hero.dash&&hazards.some(o=>exposed(hero,o)&&o.life-o.t<.35)){
   autoStride={x:a.y,y:-a.x};action('Space',autoStride);return
  }
  const site=Postwhale.steer()||Postroad.suggest()
  if(site){
   autoStride=site.toward
   if(site.roll){action('Space',site.toward||a||vector(hero.dir));return}
  }
  if(!a)return
  if(Quartermaster.react()||Quartermaster.technique(m,a,d,reach)||!readyMove())return
  const n=Quartermaster.castIndex(d)
  if(run.radiance>=maxEnergy)action('KeyR',a)
  else if(n>=0&&d<300&&(!FirstSteps.opening()||stageStats.damage))action(n,a)
  else if(d<reach+32)action('KeyJ',a)
 }
 function tick(dt,now){
  if(modal==='recover')return
  drive(dt)
  if(phase!=='fight')lastStable=-2
  if(!modal&&now-lastSave>=850){lastSave=save(false)===false?now-760:now}
  if(!debug)return
  frames++
  if(now-lastInfo<450)return
  fps=Math.round(frames*1000/(now-lastInfo));frames=0;lastInfo=now
  const p=home?Town.where:toMetres(hero)
  const channel=saveChannel==='beta'?'Beta':saveChannel==='dev'?'開發':'正式'
  const slot=bridge16?'橋頭 '+({plain:'A',courier:'B',duel:'C'})[bridge16]:
   echo16?'試配':challenge8?'挑戰':classic16?'原路':rookieSlot?'新手':''
  $('telemetry').textContent=channel+slot+' · '+fps+' FPS · '+(home?'主城':'第 '+wave+' 區')+' · '+(saveOK?'存檔正常':'存檔失敗')+'\n位置 '+p.x.toFixed(1)+' / '+p.z.toFixed(1)+' · '+anim.id+' · 敵人 '+mobs.length+' · 傷害 '+Math.round(stageStats?.damage||0)
 }
 return {sync,save,restore,tick,get playing(){return bot&&!modal}}
})()
