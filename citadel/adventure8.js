'use strict'
// Deterministic, separately addressed rolls. No renderer, audio or pointer event can consume a reward.
const Adventure8=(()=>{
 const lanes=['應對','轉向','補完','奇遇']
 const names=[['溪畔','石陣'],['退潮沙洲','瞭望棧橋'],['孢子林','菌傘坡'],['碎冰谷','冰柱陣'],['順風廊','逆風臺']]
 function rng(seed,zone,lane){
  let x=(seed^Math.imul(zone,0x9e3779b9)^Math.imul(lane,0x85ebca6b))>>>0
  return ()=>{x=(x+0x6d2b79f5)|0;let z=Math.imul(x^x>>>15,x|1);z^=z+Math.imul(z^z>>>7,z|61);return ((z^z>>>14)>>>0)/4294967296}
 }
 const dice=lane=>rng(journey.seed,wave,lane)
 const choice=(arr,f)=>arr[Math.floor(f()*arr.length)]
 function routes(){
  return !lab&&!trial&&journey.chapter>0&&wave>1&&wave<=Dungeons.size()&&!isBoss()&&wave%2===0&&!Pursuit.invite()
 }
 function select(n){
  if(!routes()||phase!=='shop'||drag||modal||![0,1].includes(n))return
  run.fork=n
  if(Techniques.enabled())run.namedFork15=wave
  for(const s of historyStack){
   s.run.fork=n
   if(Techniques.enabled())s.run.namedFork15=wave
  }
  changed()
 }
 function state(){
  const a=run.encounter
  return a?.zone===wave?a:null
 }
 function enter(){
  if(lab||trial)return
  if(wave>1&&run.roll11)run.dry11=run.roll11.some(q=>q.grade>=3)?0:(run.dry11||0)+1
  const r=dice(1),prev=run.encounter
  const path=routes()?Number(run.fork===1):0
  const layout=choice([0,1,2].filter(k=>k!==prev?.layout),r)
  const pack=choice([0,1,2].filter(k=>k!==prev?.pack),r)
  const rare=journey.chapter>0&&!isBoss()&&wave>1&&!prev?.rare&&dice(111)()<(Dungeons.size()===12?.42:.18)
  run.encounter={zone:wave,path,layout,pack,rare,seed:Math.floor(r()*2147483646)+1}
  if(Techniques.enabled()){
   run.encounter.signed15=run.namedFork15===wave
   run.encounter.route15=routes()
   if(wave>1)run.skipped15=offers.flatMap((id,j)=>{
    if(id===bought)return []
    const q=run.roll11?.[j]
    return [q?.id===id?{...q}:{id,grade:0,myth:0}]
   })
  }
  run.fork=0
  run.lastShelves=[...(run.lastShelves||[]),...(wave>1?[Techniques.enabled()?[...offers]:offers.filter(id=>id!==bought)]:[])].slice(-2)
  delete run.lock;delete run.return16
 }
 function enemy(){
  const a=state()
  if(!a)return Math.random()
  a.seed=a.seed*16807%2147483647
  return a.seed/2147483647
 }
 function types(){
  const a=state()
  return !a?[1,2,3,4,5,6,7,8,9]:[[1,2,3,4,5,6],[3,4,5,6,7,8],[1,2,6,7,8,9]][(a.pack+a.path)%3]
 }
 function host(id){return inventory.find(i=>!i.cut&&accepts(id,i))}
 function pair(id){
  return cutPairs.find(p=>[p.a,p.b].includes(id)&&host(p.out)&&inventory.some(i=>i.id===(id===p.a?p.b:p.a)&&!i.extra))
 }
 function curate(){
  const random=dice(80+marketRoll),out=[null,null,null,null]
  const prev=marketRoll?run.shelf||[]:[]
  if(!marketRoll){delete run.lock;run.fork=0}
  if(prev[run.lock])out[run.lock]=prev[run.lock]
  const recent=new Set((run.lastShelves||[]).flat())
  const pool=Object.keys(db).filter(id=>/^[WGARTSC]/.test(id)&&canWear(id)&&
    (id[0]!=='T'||Voyage.ready('cuts')&&host(id))&&(id!=='C05'||!run.revived))
  const ok=id=>pool.includes(id)&&!prev.includes(id)&&!out.includes(id)
  const viable=new Map()
  function fitsNow(id){
   if(!viable.has(id))viable.set(id,id[0]==='T'?!!host(id):!!vacancy({id,r:0}))
   return viable.get(id)
  }
  function fill(j,...options){
   if(out[j])return
   for(const list of options){
    const valid=list.filter(ok).filter(fitsNow)
    if(!valid.length)continue
    out[j]=choice(valid.flatMap(id=>recent.has(id)?[id]:[id,id,id,id]),random);return
   }
  }
  const category=kind=>pool.filter(id=>kind.includes(id[0]))
  const lead=orderedSpells()[0]
  const supports=category('S').filter(id=>lead&&compatible(id,null,lead,inventory))
  const wish=wishedId()
  if(wish&&ok(wish)&&fitsNow(wish)){
   const slot='WAR'.includes(wish[0])?0:wish[0]==='G'?1:2
   if(slot!==run.lock)out[slot]=wish
  }
  const facets=category('T')
  if(!marketRoll&&facets.includes(profile.pinned8)&&!equippedCut(profile.pinned8))fill(3,[profile.pinned8])
  if(wave===3&&!marketRoll&&!out.some(id=>facets.includes(id))&&facets.some(ok)){
   if(out[3])out[3]=null
   fill(3,['T01','T02','T09'].filter(id=>lead&&accepts(id,lead)),facets)
  }
  if(wave>3){
   const [, ,cut,aux]=Schools.info()
   fill(0,[cut,aux].filter(id=>!equippedCut(id)&&!owned().some(i=>i.id===id)),supports.filter(pair),discipline().items)
   fill(2,hero.hp<hero.max*.7?['C01','C03']:[],category('AR').filter(id=>!active(id)),supports)
  }
  fill(2,supports.filter(pair),wave===2?[offers[2]]:[],supports,category('S'))
  fill(1,[offers[1]],category('G').filter(id=>!owned().some(i=>i.id===id)),category('G'))
  fill(0,wave===2?[Voyage.arm(job,run.stance)]:[],hero.hp<hero.max*.55?['C01']:[],category('AR'),category('C'))
  if(!marketRoll&&run.hunt9){
   const candidates=category(run.hunt9).filter(ok).filter(fitsNow)
   if(candidates.length)out[0]=choice(candidates,random)
   delete run.hunt9
  }
  const build=Schools.info()
  if(wave>3&&random()<.48)fill(3,[build[2],build[3]].filter(id=>!equippedCut(id)&&!owned().some(i=>i.id===id)))
  if(run.encounter?.path)fill(3,discipline().items,category('W'))
  fill(3,[offers[3]].filter(id=>['C07','T09','T10'].includes(id)),facets,category('C'))
  for(let j=0;j<4;j++)if(!out[j]){
   fill(j,pool)
   if(!out[j])out[j]=choice(pool.filter(ok),random)
  }
  offers=out;run.shelf=[...out];Weave.deal()
 }
 function prize(first,pool,items){
  const random=dice(510),owned=new Set(items.map(i=>i.id)),c=journey.chapter,n=Dungeons.size()
  const preferred=typeof profile.focus8==="string"&&profile.focus8||'',options=[]
  const max=n===4?1:n===6?2:3
  for(let i=0;i<max;i++){
   const available=pool.filter(id=>!options.some(o=>o.id===id)&&(!first||id[0]!=='T'||inventory.some(o=>accepts(id,o))))
   const family=n===12&&i===0?available.filter(id=>preferred.includes(id[0])):[]
   const source=family.length?family:available,fresh=source.filter(id=>!owned.has(id))
   const group=choice(['W','W','W','AR','AR','AR','G','G','S','S','T'],random)
   const bag=first&&fresh.length?fresh:source,want=bag.filter(id=>group.includes(id[0]))
   const id=choice(want.length?want:bag,random)
   const q=random()**(1+(n-4)*.045+Dungeons.level()*.15)
   const rank=q<.01?4:q<.1?3:q<.4?2:1
   const traits=Object.keys(Relics.traits),mods=[]
   while(mods.length<Math.min(rank,3))mods.push(traits.splice(Math.floor(random()*traits.length),1)[0])
   if(rank===4)mods[2]=Object.keys(Relics.gifts)[c]
   options.push({id,rank,plus:0,mods,key:(profile.serial||0)+1})
  }
  const p=options[0]
  profile.serial=p.key;items.push(p);report.prize=p;report.options=options;report.repeat=options.map(o=>owned.has(o.id))
 }
 function claim(j,recycle=false){
  const p=report?.options?.[j]
  if(phase!=='victory'||!p||!report.prize||p.key!==report.prize.key||!canWear(p.id)||!Voyage.validProfile({...profile,vault:profile.vault.map(o=>o.key===p.key?p:o)})||report.claimed||recycle&&!report.repeat[j])return
  const idx=profile.vault.findIndex(o=>o.key===report.prize.key)
  if(idx<0)return
  if(recycle){profile.vault.splice(idx,1);profile.amber+=p.rank;report.prize=null;report.converted=p.rank}
  else profile.vault[idx]=report.prize=p
  report.claimed=true;saveGame();renderUI()
 }
 return {rng,dice,choice,curate,pair,host,prize,claim,enter,enemy,types,state,routes,select,names,lanes}
})()

// The same world coordinates drive telegraphs, collision and AI navigation.
const Wilds=(()=>{
 const ink=['#ffe095','#55e9ff','#eb95ff','#a0ecff','#ffdd82']
 const prompts=['引衝鋒撞上石堆','浪來前離開水圈','靠近菌傘獲得庇護','攻擊擊碎冰柱','順風時敵人加速']
 function setup(){
  const a=Adventure8.state()
  if(!a||a.nodes||lab||trial)return
  const z=destination(),random=Adventure8.dice(31),start=random()*TAU
  a.nodes=[]
  for(let j=0;j<2+(a.path||a.rare?1:0);j++){
   const t=start+j*[Math.PI,2.15,1.58][a.layout]
   for(const radius of [.46,.32,.62]){
    const p={x:(z.x+z.r*radius*Math.cos(t))*METRE,y:(z.z+z.r*radius*Math.sin(t))*METRE}
    if(!walkmap.canWalk(p.x/METRE,p.y/METRE,.9))continue
    a.nodes.push({...p,r:[43,96,78,40,105][journey.chapter],cool:0});break
   }
  }
  Crossing.pillars(a)
  a.origin=elapsedFight
  const well=a.nodes[0]
  Landplay.setup(a)
  if((a.rare||Road.expedition()===2||Road.activeRoad(3))&&well){
   a.well={...well,r:63,done:false}
   if(!bossWave&&prefs.tips&&!prefs.minimal)say('隱泉 · 靠近金色泉眼，回復生命與技能')
  }
 }
 function active(){
  return phase==='fight'&&leg.active&&!lab&&!trial?Adventure8.state():null
 }
 const clock=a=>(elapsedFight-a.origin)%6
 function tick(dt){
  const a=active()
  if(!a)return
  setup()
  if(a.well&&!a.well.done&&[hero,Duet.actor()].some(v=>v?.hp>0&&dist(v,a.well)<a.well.r)){
   const p=Duet.actor()
   if(p?.hp>0){p.hp=Math.min(p.max,p.hp+16);p.ability=0}
   a.well.done=true;healPlayer(16);for(const s of skills)s.cd=0
   sparkle(hero.x,hero.y,'#ffd762',13);sound('resonance')
  }
  if(a.ground15)return Landplay.tick(a,dt)
  for(const p of a.nodes){
   if(p.gone)continue
   p.cool=Math.max(0,p.cool-dt)
   if(p.cool)continue
   if(journey.chapter===1&&clock(a)>4.8){
    for(const m of mobs)if(dist(m,p)<p.r){m.wet=1.3;m.slow=.4;m.rate=.25}
   }
   if(journey.chapter===2&&mobs.some(m=>m.fire>0&&dist(m,p)<p.r)){
    p.cool=6;burstVisual(p,p.r,ink[2]);if(dist(hero,p)<p.r*1.4)schoolShield(20,3);continue
   }
   if(dist(hero,p)>p.r)continue
   if(journey.chapter===1&&clock(a)>4.8&&!hero.inv&&!hero.dash){
    hero.chill=Math.max(hero.chill,.72);p.cool=1.4;sparkle(hero.x,hero.y,ink[1],7)
   }
   if(journey.chapter===2&&!hero.shield){grantShield(12,2.5);p.cool=9}
  }
 }
 function rush(m){
  const a=active()
  if(!a||![0,3].includes(a.ground15?.kind??journey.chapter))return false
  const p=a.nodes?.find(o=>!o.gone&&dist(m,o)<o.r+16)
  if(!p)return false
  if(a.ground15){a.ground15.rubble.push(30+p.slot);stageStats.land.broken++}
  p.gone=true;m.charge=m.flow=null;m.stun=1.55;m.cool=1;m.sprint=5
  m.breakUntil=elapsedFight+1.55
  effect('burst',p.x,p.y,.38,{r:80,color:ink[a.ground15?.kind??journey.chapter]});sound('forge')
  return true
 }
 function cover(u,v,breakIt=false){
  const a=active()
  if(!a||(a.ground15?.kind??journey?.chapter)!==3||breakIt&&a.ground15)return false
  const p=a.nodes?.find(o=>!o.gone&&along(o,u,v)<o.r&&dist(u,o)>o.r&&dist(v,o)>o.r)
  if(p&&breakIt){p.gone=true;for(const m of mobs)if(m.k!==3&&dist(m,p)<99)m.frozen=.63;effect('burst',p.x,p.y,.35,{r:70,color:ink[3]});sound('forge')}
  return !!p
 }
 function pace(m){
  const a=active()
  if(a?.ground15)return a.ground15.kind===4?Landplay.pace(a.ground15,m):1
  if(journey.chapter!==4)return 1
  if(!a?.nodes||clock(a)<3)return 1
  return a.nodes.some(p=>dist(p,m)<p.r)?1.28:1
 }
 function draw(){
  const a=active()
  if(!a?.nodes)return
  for(const m of mobs)if(m.omen!=null&&m.hp>0&&(elapsedFight-a.origin<4||m.wind||m.charge||m.breakUntil>elapsedFight)){
   const pt=projectPoint(m,m.k===3?3.4:1.65)
   if(pt&&(!prefs.minimal||m.breakUntil>elapsedFight||m.wind||m.charge))label(ctx,m.breakUntil>elapsedFight?'破綻':['疾行','岩甲','咒潮'][m.omen],pt.x,pt.y,14,'#ffebae','#582f2c',3)
  }
  if(a.well&&!a.well.done){
   const p=projectPoint(a.well,1.3)
   if(p&&(!prefs.minimal||dist(hero,a.well)<184||Duet.actor()&&dist(Duet.actor(),a.well)<184)){
    const teach=prefs.minimal&&prefs.tips&&!(profile.visits18||hazards.length)
    if(!prefs.minimal)shine(ctx,p.x,p.y,17,'#ffcb2a')
    if(!prefs.minimal||teach)label(ctx,teach?'靠近泉眼回復':'隱泉',p.x,p.y-21,16,'#ffe688','#613a19',3)
   }
  }
  if(a.ground15)return
  const c=journey.chapter,t=clock(a)
  ctx.save()
  for(const p of a.nodes){
   if(p.gone)continue
   const v=projectPoint(p)
   if(!v)continue
   const warn=c===1&&t>3.4||c===4&&t>2
   if(prefs.minimal&&(c===0||c===3))continue
   ctx.globalAlpha=p.cool?.27:Math.min(1,(elapsedFight-a.origin)*3)
   ctx.beginPath()
   for(let j=0;j<=32;j++){
    const u=projectPoint({x:p.x+p.r*Math.cos(j*TAU/32),y:p.y+p.r*Math.sin(j*TAU/32)},.08)
    if(u)ctx.lineTo(u.x,u.y)
   }
   const color=warn?'#ff9e63':ink[c]
   ctx.fillStyle=color+'42';ctx.fill();ctx.lineWidth=2;ctx.strokeStyle=color;ctx.stroke()
   const y=v.y-(prefs.motion?Math.sin(elapsed*3)*2:0)
   if(!prefs.minimal||warn)label(ctx,['◆','≋','✚','❄','➤'][c],v.x,y,22,color,'#49381f',3)
   if(!prefs.minimal&&elapsedFight-a.origin<3&&prefs.tips&&p===a.nodes[0]&&$('hint').hidden&&$('lesson').hidden&&(!narrow||Math.abs(v.x-600)<150&&y<480))label(ctx,prompts[c],bound(v.x,narrow?522:86,narrow?678:1114),y-24,15,'#fff9dc','#462410',3)
  }
  ctx.restore()
 }
 // Three reusable mesh slots live outside the serialised simulation graph.
 function allocate(d,chapter,route){
  const key=[Techniques.enabled()?'ruin':'rock1','rock2','cap1','crystal','flag'][chapter]
  if(Techniques.enabled()&&chapter>0)d.posts15=['crystal','flag'].map(key=>{
   const p=d.put(key,100,90)
   p.spin='gift';p.hidden=true;return p
  })
  d.range15=Array.from({length:3},()=>{
   const p=d.put('strawTarget',100,90)
   p.spin='gift';p.hidden=true
   return p
  })
  const slots=(mesh,kind)=>Array.from({length:3},()=>{
   const p=d.put(mesh,100,90)
   p.hidden=true;p.spin='gift';p.biome15=kind
   return p
  })
  d.tokens8=slots(key,chapter)
  if(Techniques.enabled()&&(route?.size===12||chapter===4&&route?.size===10)){
   if(chapter!==3)d.tokens8.push(...slots('crystal',3))
   if(chapter!==2&&route.size===12)d.tokens8.push(...slots('cap1',2))
  }
 }
 function models(){
  if(!island?.tokens8||!world3D?.pieces)return
  const a=active()
  const c=a?.ground15?.kind??journey.chapter
  for(const [k,p] of island.tokens8.entries()){
   const j=k%3,o=a?.nodes?.[j],hidden=c!==p.biome15||!o||!!o.gone
   if(p.hidden!==hidden){p.hidden=hidden;world3D.dirty=true}
   if(hidden||!p.matrix)continue
   const brace=prefs.motion&&[0,3].includes(c)&&mobs.some(m=>
    (m.wind||m.charge)&&m.hp>0&&dist(o,m)<380)
   if(p.ref8===o&&!brace&&!p.brace)continue
   p.brace=brace
   p.ref8=o;p.x=o.x/METRE;p.z=o.y/METRE;p.y=terrain.height(p.x,p.z)
   p.unwrapped=elapsed-(elapsedFight-a.origin)
   const size=[o.low?[1.16,.96,1.16]:[.94,.62,.9],[.62,.16,.65],[1.12,1.2,1.12],[.84,1.1,.84],[.72,.84,.72]][c]
   p.matrix.copy(Sculpt.transform(p.x,p.y,p.z,j*1.9,0,brace?.06*Math.sin(elapsed*54):0)).scale(new THREE.Vector3(...size))
   world3D.dirty=true
  }
 }
 return {tick,rush,cover,pace,draw,allocate,models}
})()
