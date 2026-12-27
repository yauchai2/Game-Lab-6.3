'use strict'
// One metre occupies 47 units in the combat system. Simulation works on the
// walkable plane, while the camera, steps, sword contacts and actors use elevation.
const METRE=47
const toGame=p=>({x:p.x*METRE,y:p.z*METRE})
const toMetres=p=>({x:p.x/METRE,z:p.y/METRE})
let world3D=null,terrain=null,island=null,walkmap=null,journey=null
let leg={active:false,danger:false},frameStep=0,pressLook=null,refreshMesh=false
function renderDensity(){
 const ratio=(window.devicePixelRatio||1)*scale
 if(prefs.detail==='low')return .875
 if(prefs.detail==='high')return Math.round(bound(ratio,1.45,2)*8)/8
 return Math.round(bound(ratio,1,1.625)*8)/8
}
function bootWorld(){
 if(!Knight.available)throw Error('WebGL 2 未啟用')
 world3D=new HillWorld($('mountains'))
 $('mountains').addEventListener('webglcontextlost',e=>{
  e.preventDefault()
  world3D.lost()
  if(phase==='fight'&&!modal)openModal('guide')
  $('status').hidden=false;$('status').textContent='正在恢復 3D 畫面…'
 })
 $('mountains').addEventListener('webglcontextrestored',()=>{
  $('status').hidden=true;world3D.dirty=true;world3D.snap=true
  // A motionless map has no continuous redraw to recover the lost frame.
  if(window.TownGuide?.active)TownGuide.resize()
  else paintField()
 })
}
function classicPosition(w){
 const [x,z]=Atlas.chapters[0].zones[Math.min(12,Math.max(0,w-1))]
 return {chapter:0,seed:778144,at:{x,z},rest:{x,z},broken:[],used:[],seen:[],totems:0}
}
function journeyValid(m){
 const spot=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&p.x>0&&p.x<200&&p.z>0&&p.z<180
 const ints=(a,n)=>Array.isArray(a)&&a.length<=n&&a.every(k=>Number.isInteger(k)&&k>=0&&k<n)&&new Set(a).size===a.length
 return m&&Number.isInteger(m.chapter)&&m.chapter>=0&&m.chapter<5&&Number.isSafeInteger(m.seed)&&spot(m.at)&&spot(m.rest)&&ints(m.broken,256)&&ints(m.used,6)&&ints(m.seen,13)&&(m.pin==null||Number.isInteger(m.pin)&&m.pin>=0&&m.pin<6)&&Number.isInteger(m.totems)&&m.totems>=0&&m.totems<=6
}
function journeySave(){
 const {chapter,seed,rest,broken,used,seen,totems,pin,route}=journey
 return {chapter,seed,rest,route,at:toMetres(hero),broken,used,seen,totems,pin}
}
function journeyReset(){
 const chapter=Atlas.chapters[prefs.selectedChapter]?prefs.selectedChapter:0
 const route=Dungeons.select(chapter)
 const [x,z]=chapter===0&&route.size===4?[92,147]:Atlas.chapters[chapter].zones[0]
 journeyRestore({chapter,route,at:{x,z},rest:{x,z},seed:Lodge.seed(),broken:[],used:[],seen:[0],totems:0})
}
// The departure preview and the world must agree even before the first trip.
function terrainRoute(chapter,route){
 return chapter===0&&route?.size===4&&Techniques.enabled()?{...route,bridge15:true}:route
}
function setupTerrain(chapter,route=null){
 route=terrainRoute(chapter,route)
 const key=JSON.stringify(route)
 if(terrain?.chapter===chapter&&terrain.routeKey===key&&terrain.rules15===Techniques.enabled())return
 terrain=Atlas.survey(chapter,route)
 terrain.routeKey=key;terrain.rules15=Techniques.enabled()
 island=Islands.build(terrain)
 Wilds.allocate(island,chapter,route)
 island.beacon11=island.put('crystal',100,90);island.beacon11.hidden=true;island.beacon11.spin='gift'
 walkmap=Footpaths.network(terrain,island)
 syncLand()
}
function journeyRestore(save){
 window.Tide?.leave()
 save={...save,route:Dungeons.restore(save.chapter,save.route)}
 setupTerrain(save.chapter,save.route)
 journey={...save,sites:[],marks:[],burns:[],splashes:[],fly:[],dust:[],hint:null}
 leg={active:false,danger:false,focus:0}
 let changed=false
 for(const t of island.trinkets){
  const gone=save.broken.includes(t.id)
  if(t.lid){
   t.lid.opened=gone?-100:null;t.broken=gone;t.p.hidden=false
   t.sunkey.hidden=true;t.sunkey.flight=null
  }
  else if(gone!==t.broken){t.broken=t.p.hidden=gone;changed=true}
 }
 if(changed)walkmap.rebuild()
 let p=walkmap.push(save.at.x,save.at.z)
 // Existing saves may already contain a camp on a disconnected bank.
 if(!home&&!lab&&!trial&&phase==='shop'&&(wave<=Dungeons.size()||run?.return18!=null)){
  const q=destination()
  walkmap.way.find(q.x,q.z)
  p=walkmap.way.landing(p.x,p.z)
 }
 Object.assign(hero,toGame(p))
 buildSites()
 world3D.dirty=world3D.snap=true;world3D.resize(renderDensity())
 syncLand()
 const mask=world3D.uniform.uAlter.value
 mask.image.data.fill(0);mask.needsUpdate=true
}
function syncLand(){
 if(atHome())Town.ensure()
 else if(world3D.data!==terrain){
  world3D.load(terrain,island)
  $('field').setAttribute('aria-label',terrain.book.name+'戰場，WASD 移動，滑鼠左鍵攻擊，右鍵施法')
 }
}
function syncWorld(){
 if(!journey)return
 syncLand()
 world3D.resize(renderDensity())
}
function beginChapter(n){
 if(!Number.isInteger(n)||n<0||n>=5||phase==='fight'||lab||trial)return
 if(!atHome()&&!ended()){
  if(n!==journey.chapter)say('請先回城，再選擇另一章')
  return
 }
 if(n&&!((profile.completed||0)&1<<(n-1))&&!profile.legacyAccess)return say('先完成上一章')
 if(pausedJourney){modal='';return resumeTrip()}
 const pin=n===journey.chapter?journey.pin:null
 home=true;prefs.selectedChapter=n;saveSettings();reset(false);journey.pin=pin
 playMove('A01','S')
 saveGame();renderUI();paintField();sound('path')
 start()
}
function stageNumber(at=wave){
 const n=Dungeons.size()
 if(at<=n)return at
 // Old endless camps may be halfway across the map. Keep their next
 // encounter stable. New returns reverse at each shore without a warp.
 if(run?.return18==null)return n-(at-n-1)%n
 return 1+Math.abs((at-n)%(2*(n-1))-(n-1))
}
function destination(){return terrain.zones[stageNumber()]}
function destinationName(){
 return window.Tide?.enabled()&&wave>=9?Tide.title():destination().name
}
function zoneTitle(){
 return wave<=1&&!lab?terrain.book.name:destinationName()
}
function roadCaption(){
 return leg.active?Dungeons.label():destinationName()
}
function bossName(){
 if(window.Tide?.enabled()&&wave===12)return Tide.title()
 if(!terrain)return groveBoss()
 return terrain.book.boss[Dungeons.tier()]
}
function buildSites(){
 if(wave===1){
  journey.sites=island.sites.map(p=>({...p}));return
 }
 const {x,z}=journey.rest,q=destination()
 let theta=Math.atan2(q.z-z,q.x-x)
 function place(a,d){
  for(const off of [0,.41,-.41,.85,-.85,1.22,-1.22,1.61,-1.61,piHalf*2]){
   const xx=x+Math.cos(a+off)*d,zz=z+Math.sin(a+off)*d
   if(walkmap.canWalk(xx,zz,.93)&&journey.sites.every(p=>Math.hypot(p.x-xx,p.z-zz)>2.74))return {x:xx,z:zz}
  }
  return walkmap.push(x+Math.cos(a)*d,z+Math.sin(a)*d)
 }
 const piHalf=PI/2
 journey.sites=[]
 const right=q.x>x?1:-1
 const ahead=place(theta,4.54)
 journey.sites.push(place(right===1?-2.52:-.61,5.34))
 journey.sites.push(ahead)
 journey.sites.push(place(right===1?.18:2.96,5.23))
}
function campAfterWave(won){
 // Knockback can leave the hero wedged between scenery and the arena rim.
 // Move an obstructed campsite to the nearest safe navigation cell on release.
 if(!won){
  const p=toMetres(hero),q=destination()
  walkmap.way.find(q.x,q.z)
  Object.assign(hero,toGame(walkmap.way.landing(p.x,p.z)))
 }
 journey.rest=toMetres(hero)
 journey.marks=[];journey.burns=[];journey.imprint=true
 leg.active=leg.danger=false;leg.focus=0
 if(won){
  if(!Lodge.isolated()){
   prefs.crowns|=1<<journey.chapter
   saveSettings()
  }
 }else{
  buildSites()
  if(phase==='shop')bagOpen=true
 }
}
function groundBody(p){
 if(!walkmap)return p
 Dungeons.boundary(p)
 const v=walkmap.push(p.x/METRE,p.y/METRE,p===hero?.427:p.k===3?.42:.38)
 p.x=v.x*METRE;p.y=v.z*METRE
 return p
}
function blockCart(h){
 const site=journey.sites[2],c=toGame(site)
 const a=(h.x-c.x)/(1.94*METRE),b=(h.y-c.y)/(1.23*METRE)
 const f=Math.hypot(a,b)
 if(f>=1)return
 h.x=c.x+(f?a/f:0)*1.94*METRE;h.y=c.y+(f?b/f:1)*1.23*METRE
 constrain(h);goal=null
}
function walkCamp(dt){
 if(modal||!atCamp())return
 const p=toMetres(hero),q=journey.rest
 if(goal&&!walkmap.direct(p.x,p.z,goal.x/METRE,goal.y/METRE,.427)){
  journey.walkTo??=walkmap.field(true)
  journey.walkTo.find(goal.x/METRE,goal.y/METRE)
  journey.next=toGame(journey.walkTo.steer(p.x,p.z,3))
 }else journey.next=null
 if(Math.hypot(p.x-q.x,p.z-q.z)>7.37)start()
}
function clearShot(a,b,margin=.14){
 return (window.Tide?.arena()||!Wilds.cover(a,b))&&walkmap.direct(a.x/METRE,a.y/METRE,b.x/METRE,b.y/METRE,margin)
}
function stopAtWall(a,b,margin=.35){
 let dx=b.x-a.x,dz=b.y-a.y,n=Math.ceil(Math.hypot(dx,dz)/10)
 for(let i=1;i<=n;i++){
  const t=i/n
  if(Dungeons.out(a.x+t*dx,a.y+t*dz)||!walkmap.canWalk((a.x+t*dx)/METRE,(a.y+t*dz)/METRE,margin)){
   b.x=a.x+(i-1)/n*dx;b.y=a.y+(i-1)/n*dz;return true
  }
 }
 return false
}
function leading(m,dt){
 if(m.draw||clearShot(m,hero,.38))return false
 const d=dist(m,hero)
 walkEnemy(m,hero,dt*110/Math.max(d,1),d)
 m.walk=(m.walk+dt*20)%12
 return true
}
function walkEnemy(m,h,f,r){
 if(m.post19&&window.Tide?.arena()){
  if(m.wake19>0)return
  // Hold the second line behind the first rather than stacking all
  // sixteen bodies on a single contact point.
  if(m.reserve19){
   const speed=Math.min(r>162?.30:.14,(dist(m.post19,h)+33)/(r+54)*.41)
   f*=speed
  }
  if(!clearShot(m,h,.37)){
   const p=Tide.at(m),via=Tide.here(p.z>1.76?Math.sign(Tide.at(h).x)*.87:p.x,2.13)
   const k=Math.min(1,f*r/(dist(via,m)||1))
   m.x+=(via.x-m.x)*k;m.y+=(via.y-m.y)*k
   return
  }
 }
 const boost=r>720?Math.min(4.8,1+(r-720)/245):1
 if(r<70||clearShot(m,h,.39)){
  m.x+=(h.x-m.x)*f*boost;m.y+=(h.y-m.y)*f*boost
  return
 }
 const q=walkmap.hunt.steer(m.x/METRE,m.y/METRE,4)
 const dx=q.x*METRE-m.x,dy=q.z*METRE-m.y
 const k=Math.min(1,f*boost*r/(Math.hypot(dx,dy)||1))
 m.x+=dx*k;m.y+=dy*k
}
function spawnPoint(boss=false){
 const a=destination(),offset=lab?0:(journey.seed%101)*.0622,rotation=enemyIndex*2.4+offset
 const h=toMetres(hero)
 let ideal,high=-1e6
 for(let j=0;j<12;j++){
  const angle=rotation+j*2.4,r=boss?2.26:Math.min(a.r*.78,6+foeRandom()*4.4)
  const x=a.x+r*Math.cos(angle),z=a.z+r*Math.sin(angle)
  if(!walkmap.canWalk(x,z,.77))continue
  const d=Math.hypot(x-h.x,z-h.z),crowd=[...mobs,...landings.map(a=>a.enemy)].some(m=>Math.hypot(m.x/METRE-x,m.y/METRE-z)<1.8)
  const score=8-Math.abs(d-(boss?7:9))-(crowd?7:0)-(d<4?9:0)-j*.064
  if(score>high){ideal={x,z};high=score}
  if(score>6.84)break
 }
 return toGame(ideal||a)
}
function enterClearing(){
 if(leg.active)return
 leg.follow=false;leg.active=true;leg.closedAt=elapsedFight
 Pursuit.enter()
 if(hero.resist15){hero.chill=0;hero.immune=Math.max(3,hero.immune);hero.resist15=false}
 for(const m of [...mobs,...landings.map(a=>a.enemy)])Dungeons.boundary(m)
 journey.pin=null
 if(!window.Tide?.enter()&&!Crossing.gateway()){
  if(bossWave&&remaining>0)spawnEnemy(true)
  const front=Math.min(remaining,Dungeons.opening()?2:4+Math.floor(Math.min(12,wave)/3))
  const base=landings.length
  for(let i=0;i<front;i++)spawnEnemy()
  if(!bossWave&&Pursuit.enabled())Vanguard.place(landings.slice(base))
  spawn=1.13
 }
 if(stageStats.pursuit?.go)stageStats.pursuit.front=enemyIndex
 if(!lab){
  if(!journey.seen.includes(destination().i))journey.seen.push(destination().i)
  const name=destinationName()
  const teach=prefs.tips&&wave===1&&Landplay.tips[Landplay.upcoming()[0]]
  const count=wave>Dungeons.size()?'無盡 · 第 '+(wave-Dungeons.size())+' 區':'第 '+wave+' / '+Dungeons.size()+' 區'
  announce(name,teach||(isBoss()?bossName():count+'　·　清敵開路'))
 }
 leg.hold=1.84
}
function scouts(){
 if(leg.scouted)return
 leg.scouted=true
 const q=destination(),h=toMetres(hero)
 const spot=walkmap.way.steer(h.x,h.z,7)
 const dx=spot.x-h.x,dz=spot.z-h.z,a=Math.atan2(dz,dx)
 const first=Dungeons.opening()
 for(let j=0;j<(first?1:Math.min(5,2+Math.floor(wave/4)));j++){
  const lateral=j%2?1.25:-1.31
  const d=6+j*1.6
  const p=walkmap.push(h.x+Math.cos(a)*d-Math.sin(a)*lateral,h.z+Math.sin(a)*d+Math.cos(a)*lateral)
  if(Math.hypot(h.x-p.x,h.z-p.z)<3.6)continue
  spawnEnemy(false,p.x*METRE,p.z*METRE,first)
 }
}
function beginLeg(){
 const p=destination()
 leg={active:false,danger:false,scouted:false,hold:0,interval:0,focus:0,track:0,start:toMetres(hero),isBoss:false,scoutDelay:Dungeons.opening()?1.38:wave===1?.27:.04}
 journey.next=journey.walkTo=null
 walkmap.way.find(p.x,p.z)
 Crossroads.prepare();Hollows.prepare();TrailSigns.prepare()
 walkmap.hunt.find(hero.x/METRE,hero.y/METRE)
 if(lab||wave===Dungeons.size()+1&&run.return18==null){
  const start=walkmap.push(p.x-4.1,p.z+2.69)
  Object.assign(hero,toGame(start));world3D.snap=true;enterClearing()
  if(lab)return
 }
 if(!leg.active)announce(p.name,'前往'+Dungeons.label())
}
function currentDetour(){
 return Number.isInteger(journey.pin)&&!journey.used.includes(journey.pin)?terrain.shrines[journey.pin]:null
}
function compassPath(){
 const point=currentDetour()
 if(!point)return Crossroads.guide()
 const route=walkmap.detour??=walkmap.field()
 route.find(point.x,point.z)
 return route
}
function updateBearing(){
 const p=toMetres(hero),path=compassPath()
 const via=path.steer(p.x,p.z,6.8),site=currentDetour()
 leg.guide={...via,site,route:path.path,meters:Math.max(1,Math.round(path.length(p.x,p.z)))}
}
function journeyStep(dt){
 if(window.Tide?.arena())return
 const p=toMetres(hero),zone=destination()
 if(leg.options15)Crossroads.cross(p)
 if(leg.print16)TrailSigns.step(p)
 if((leg.interval-=dt)<=0){
  leg.interval=.167
  walkmap.hunt.find(p.x,p.z)
  const near=mobs.some(m=>m.hp>0&&dist(hero,m)<593)||landings.some(a=>dist(hero,a.enemy)<593)
  if(near||hazards.length||droplets.length)leg.hold=1.47
  const boss=bossWave&&leg.active&&(mobs.some(m=>m.k===3&&m.hp>0)||landings.some(a=>a.enemy.k===3))
  if(leg.danger!==(leg.hold>0)||boss!==leg.isBoss){
   leg.danger=leg.hold>0;leg.isBoss=boss;mixSound()
  }
  if(!lab){
   if(!leg.active){inspectSites(p);Hollows.tick(p)}
   updateBearing()
  }
 }
 leg.hold=Math.max(0,leg.hold-dt)
 if(!leg.active){
  const r=Math.hypot(p.x-zone.x,p.z-zone.z)
  if(r<zone.r*.726){enterClearing();return}
  if(!leg.scouted&&wave===1&&(leg.scoutDelay-=dt)<=0)scouts()
 }
}
function trailLayout(route){
 const v=terrain.zones[4]
 const xy=(x,y)=>({x:v.x*METRE+(x-575),y:v.z*METRE+(y-380)})
 return {...route,home:xy(365,431),steps:route.steps.map(([kind,x,y])=>{
  const p=xy(x,y);return [kind,p.x,p.y]
 })}
}
function picker(pt){
 const p=world3D.unproject(pt.x,pt.y,0)
 return {...toGame(p),screen:{...pt,screen:true}}
}
function viewAim(point){
 const p=toGame(world3D.unproject(point.x,point.y,.81)),x=p.x-hero.x,y=p.y-hero.y
 const r=Math.hypot(x,y)
 if(r<.08)return {...vector(hero.dir),range:214}
 const q=toGame(world3D.unproject(point.x,point.y,0))
 const gap=dist(q,hero)
 if(gap>618){q.x=hero.x+(q.x-hero.x)*618/gap;q.y=hero.y+(q.y-hero.y)*618/gap}
 return {...direction(x,y,bound(r,16,618)),ground:q}
}
function adjustZoom(delta){
 prefs.zoom=delta?bound((prefs.zoom||1)*Math.exp(delta),.7,1.59):1
 saveSettings()
 journey.zoomAt=elapsed
}
function announce(caption,hint){
 journey.hint={caption,hint,at:elapsed}
}

// One route describes terrain, combat, saves and the expedition board.
const Dungeons=(()=>{
 const sizes=[4,6,8,8,10],times=['6–8','9–12','13–17','15–19','19–25']
 const modes=['主線','短途','遠征']
 // Preserve the old wire/save field at the former Hard index. No route, save,
 // account or AI may set the actual combat curve.
 const curve=Object.freeze({level:1,life:1.16,power:1.15,extra:2})
 const level=()=>curve.level
 const opening=()=>!lab&&!trial&&wave===1&&journey?.chapter===0&&journey.route?.mode===0
 const tiers=[[0],[1,2],[0,2],[1,2],[0,1,2]]
 function restore(c,v={}){
  const mode=[1,2].includes(v?.mode)?v.mode:0
  const n=mode===2?12:mode===1?4:sizes[c]
  return {mode,size:n,variant:[1,2].includes(v?.variant)?v.variant:0,
   level:level(),
   bosses:({4:[4],6:[3,6],8:[4,8],10:[4,7,10],12:[4,8,12]})[n]}
 }
 const select=c=>restore(c,profile.routes?.[c])
 const size=()=>lab||trial?12:journey?.route?.size||12
 // Distinguish a return from the numbered chapter. The last regular
 // reward may still be visible when the first return camp opens.
 function label(n=wave,record=null){
  const leg=record?record.run:run,limit=record?record.journey?.route?.size:size()
  return leg?.return18!=null&&n>limit?'無盡 '+(n-limit)+' 區':'第 '+n+' 區'
 }
 const boss=(n=wave)=>lab||trial||n>size()?n%4===0:journey.route.bosses.includes(n)
 const portrait=(c,mode,i)=>mode===2?i:mode===1?2:tiers[c][i]??0
 function tier(){
  if(lab||trial||wave>size())return Math.floor((wave-1)/4)%3
  const r=journey.route,j=r.bosses.findIndex(n=>n>=wave)
  return portrait(journey.chapter,r.mode,j)
 }
 function foes(){
  if(size()===4&&journey.chapter===0&&wave<=4)return [0,10,18,22,15][wave]+curve.extra
  return Math.min(47,9+2*wave+curve.extra)+Number(boss())
 }
 function vitality(k){
  if(lab||trial)return 1
  const base=curve.life
  if(Crossing.opening())return base*(k===3?Crossing.grove.guardianLife:Crossing.grove.patrolLife[wave]||1)
  return base*(k===3&&wave===size()&&size()<12?[2.45,1.95,1.55,1.5,1.08][journey.chapter]:1)
 }
 function power(){
  if(lab||trial)return 1
  // Early coasts punish ranged characters twice when they have to move out of the tide.
  if(size()===6&&boss()){
   const scale=wave===6?{knight:1.57,warrior:1.60,mage:1.125,ranger:1.095,assassin:1.48}:
    {knight:1,warrior:1,mage:.91,ranger:.86,assassin:1}
   return scale[job]*curve.power
  }
  if(size()===8&&wave===8){
   return (journey.chapter===2?1.54:1.62)*curve.power
  }
  if(wave===size()&&size()===10)return ({knight:1.066,warrior:1.025,assassin:.935,ranger:.796,mage:.82})[job]*curve.power
  if(wave===4&&size()===4&&journey.chapter===0)
   return ({knight:2.04,warrior:2.04,assassin:1.44,ranger:1.10,mage:.78})[job]*curve.power
  const base=wave!==size()?1:size()===12?.98:[1.32,1.41,1.54,1.62,1][journey.chapter]
  return base*curve.power
 }
 function curate(){
  if(lab||trial)return
  const pool=Object.keys(db).filter(id=>/^[WGARTSC]/.test(id)&&canWear(id))
  const lead=orderedSpells()[0]
  if(lead){
   const compatibleIds=pool.filter(id=>id[0]==='S'&&compatible(id,null,lead,inventory))
   if(compatibleIds.length&&!compatibleIds.includes(offers[2]))offers[2]=pick(compatibleIds)
  }
  const starter=size()===4?wave===2&&!marketRoll&&!wishedId():wave===2||!discipline().items.includes(offers[0])
  if(starter)offers[0]=Voyage.arm(job,run.stance)
  for(let j=0;j<4;j++)if(!pool.includes(offers[j])||offers.indexOf(offers[j])!==j)
   offers[j]=pick(pool.filter(id=>!offers.includes(id)&&/^[ARSC]/.test(id)))
 }
 function settle(won){
  if(lab||trial)return
  if(run.rescued11)profile.rescue11=true
  if(won&&Village.has(3))report.gold+=12
  profile.wallet=(profile.wallet||0)+report.gold
  gold=profile.wallet
  if(!won||Lodge.isolated())return
  const c=journey.chapter,r=journey.route,first=!(profile.completed&1<<c)
  profile.completed=(profile.completed||0)|1<<c
  profile.medals??={}
  profile.medals[c]=Math.max(profile.medals[c]||0,level()+1)
  if(r.mode===2){
   profile.expedition=true
   const k=0,t=Math.ceil(run.clock11||0),record=profile.best11??={}
   if(t)record[k]=Math.min(t,record[k]||Infinity)
   profile.amber=(profile.amber||0)+(t&&t<=720?3:0)
  }
  profile.amber=(profile.amber||0)+1+level()+Number(size()===12)*(Village.has(5)?2:1)
  const pity=profile.pity??={},key=c+'.'+size(),fails=pity[key]||0
  const chance=({4:.25,6:.35,8:.4,10:.5,12:.65})[size()]+fails*.2
  if(!first&&fails<2&&Adventure8.dice(509)()>=chance){pity[key]=fails+1;return}
  pity[key]=0
  const items=profile.vault??=[],pool=Object.keys(db).filter(id=>canWear(id)&&(/^[AGRST]/.test(id)||id===Voyage.arm(job,run.stance)||id==='W09'))
  Adventure8.prize(first,pool,items)
 }
 function out(x,y){
  if(window.Tide?.arena())return !walkmap.canWalk(x/METRE,y/METRE,.04)
  if(!leg.active||lab||trial||phase!=='fight')return false
  const a=destination()
  return (x/METRE-a.x)**2+(y/METRE-a.z)**2>(a.r-.65)**2
 }
 function boundary(p){
  if(window.Tide?.arena()){Object.assign(p,toGame(walkmap.push(p.x/METRE,p.y/METRE,.09)));return}
  if(!out(p.x,p.y))return
  const a=destination(),dx=p.x/METRE-a.x,dz=p.y/METRE-a.z
  const ratio=(a.r-.8)/Math.hypot(dx,dz)
  p.x=(a.x+dx*ratio)*METRE;p.y=(a.z+dz*ratio)*METRE
 }
 function tick(dt){
  if(!leg.active||lab||trial)return
  boundary(hero)
  for(const m of mobs){
   boundary(m)
   if(dist(m,hero)<175&&clearShot(m,hero)){m.stranded=0;continue}
   m.stranded=(m.stranded||0)+dt
   if(m.stranded>9&&!clearShot(m,hero)&&!m.charge&&!m.wind){
    Object.assign(m,spawnPoint());m.stranded=0;m.cool=1
   }
  }
  for(const list of [bolts,droplets])for(let j=list.length-1;j>=0;j--)if(out(list[j].x,list[j].y))list.splice(j,1)
 }
 return {curve,sizes,times,opening,modes,restore,select,size,label,boss,level,tier,portrait,foes,vitality,power,curate,settle,boundary,out,tick}
})()
