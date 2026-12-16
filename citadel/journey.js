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
  if(phase==='fight'&&!modal)openModal('guide')
  $('status').hidden=false;$('status').textContent='正在恢復 3D 畫面…'
 })
 $('mountains').addEventListener('webglcontextrestored',()=>{
  $('status').hidden=true;world3D.dirty=true;world3D.snap=true;paintField()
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
 const {chapter,seed,rest,broken,used,seen,totems,pin}=journey
 return {chapter,seed,rest,at:toMetres(hero),broken,used,seen,totems,pin}
}
function journeyReset(){
 const chapter=Atlas.chapters[prefs.selectedChapter]?prefs.selectedChapter:0
 const [x,z]=Atlas.chapters[chapter].zones[0]
 journeyRestore({chapter,at:{x,z},rest:{x,z},seed:Math.floor(Math.random()*2147483647),broken:[],used:[],seen:[0],totems:0})
}
function setupTerrain(chapter){
 if(terrain?.chapter===chapter)return
 terrain=Atlas.survey(chapter)
 island=Islands.build(terrain)
 walkmap=Footpaths.network(terrain,island)
 syncLand()
}
function journeyRestore(save){
 setupTerrain(save.chapter)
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
 const p=walkmap.push(save.at.x,save.at.z)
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
 const pin=n===journey.chapter?journey.pin:null
 home=true;prefs.selectedChapter=n;saveSettings();reset(false);journey.pin=pin
 playMove('A01','S')
 saveGame();renderUI();paintField();sound('path')
 start()
}
function stageNumber(){return wave<=12?wave:12-(wave-13)%12}
function destination(){return terrain.zones[stageNumber()]}
function zoneTitle(){
 if(wave<=1&&!lab)return terrain.book.name
 return destination().name
}
function roadCaption(){
 return leg.active?'第 '+wave+' 波':destination().name
}
function bossName(){
 if(!terrain)return groveBoss()
 return terrain.book.boss[(Math.floor((wave-1)/4))%3]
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
 journey.rest=toMetres(hero)
 journey.marks=[];journey.burns=[];journey.imprint=true
 leg.active=leg.danger=false;leg.focus=0
 if(won){
  prefs.crowns|=1<<journey.chapter
  saveSettings()
 }else{
  buildSites()
  if(phase==='shop')bagOpen=true
 }
}
function groundBody(p){
 if(!walkmap)return p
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
 if(goal&&!walkmap.direct(p.x,p.z,goal.x/METRE,goal.y/METRE,.38)){
  journey.walkTo??=walkmap.field()
  journey.walkTo.find(goal.x/METRE,goal.y/METRE)
  journey.next=toGame(journey.walkTo.steer(p.x,p.z,3))
 }else journey.next=null
 if(Math.hypot(p.x-q.x,p.z-q.z)>7.37)start()
}
function clearShot(a,b,margin=.14){
 return walkmap.direct(a.x/METRE,a.y/METRE,b.x/METRE,b.y/METRE,margin)
}
function stopAtWall(a,b,margin=.35){
 let dx=b.x-a.x,dz=b.y-a.y,n=Math.ceil(Math.hypot(dx,dz)/10)
 for(let i=1;i<=n;i++){
  const t=i/n
  if(!walkmap.canWalk((a.x+t*dx)/METRE,(a.y+t*dz)/METRE,margin)){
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
 leg.active=true
 if(bossWave&&remaining>0)spawnEnemy(true)
 const front=Math.min(remaining,FirstSteps.opening()?2:4+Math.floor(Math.min(12,wave)/3))
 for(let i=0;i<front;i++)spawnEnemy()
 spawn=1.13
 if(!lab){
  if(!journey.seen.includes(destination().i))journey.seen.push(destination().i)
  const name=destination().name
  announce(name,isBoss()?bossName():'第 '+wave+' 波')
 }
 leg.hold=1.84
}
function scouts(){
 if(leg.scouted)return
 leg.scouted=true
 const q=destination(),h=toMetres(hero)
 const spot=walkmap.way.steer(h.x,h.z,7)
 const dx=spot.x-h.x,dz=spot.z-h.z,a=Math.atan2(dz,dx)
 const first=FirstSteps.opening()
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
 leg={active:false,danger:false,scouted:false,hold:0,interval:0,focus:0,track:0,start:toMetres(hero),isBoss:false,scoutDelay:FirstSteps.opening()?1.38:wave===1?.27:.04}
 journey.next=journey.walkTo=null
 walkmap.way.find(p.x,p.z)
 walkmap.hunt.find(hero.x/METRE,hero.y/METRE)
 if(lab||wave===13){
  const start=walkmap.push(p.x-4.1,p.z+2.69)
  Object.assign(hero,toGame(start));world3D.snap=true;enterClearing()
  if(lab)return
 }
 if(!leg.active)announce(p.name,'前往第 '+wave+' 波')
}
function currentDetour(){
 return Number.isInteger(journey.pin)&&!journey.used.includes(journey.pin)?terrain.shrines[journey.pin]:null
}
function compassPath(){
 const point=currentDetour()
 if(!point)return walkmap.way
 const route=walkmap.detour??=walkmap.field()
 route.find(point.x,point.z)
 return route
}
function updateBearing(){
 const p=toMetres(hero),path=compassPath()
 const via=path.steer(p.x,p.z,6.8),site=currentDetour()
 leg.guide={...via,site,meters:Math.max(1,Math.round(path.length(p.x,p.z)))}
}
function journeyStep(dt){
 const p=toMetres(hero),zone=destination()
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
   inspectSites(p)
   updateBearing()
  }
 }
 leg.hold=Math.max(0,leg.hold-dt)
 if(!leg.active){
  const r=Math.hypot(p.x-zone.x,p.z-zone.z)
  if(r<zone.r*.726){enterClearing();return}
  if(!leg.scouted&&(leg.scoutDelay-=dt)<=0)scouts()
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
