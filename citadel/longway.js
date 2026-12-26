'use strict'
// A twelve-area round trip. The route is fixed before departure. The same
// seed, offers, bag and party travel with you. Each island owns its own
// broken props and shrine history, even when you return to the first one.
const Longway=(()=>{
 const names=['花溪','珊瑚','菌森','雪嶺','雲海']
 let boarding=null
 function order(origin,seed){
  const roll=Adventure8.rng(seed,1,748),points=[0,1,2,3,4].filter(c=>c!==origin),list=[origin]
  while(points.length)list.push(points.splice(Math.floor(roll()*points.length),1)[0])
  list.push(origin)
  return list
 }
 const slice=w=>Math.min(5,Math.max(0,Math.floor((w-1)/2)))
 function shared(){return !!challenge8?.[0].startsWith('F18-')&&Lodge.isolated()}
 function active(){return !lab&&!trial&&!home&&wave<=12&&run?.tour18?.stops?.length===6}
 function valid(s){
  const a=s.run?.tour18,r=s.journey
  if(a===undefined)return true
  if(!a||!Number.isInteger(a.origin)||a.origin<0||a.origin>4||!Array.isArray(a.stops)||a.stops.length!==6||
     !Array.isArray(a.memories)||a.memories.length!==5||r.route?.mode!==2||!Number.isInteger(a.leg)||a.leg<0||a.leg>5||
     a.stops[a.leg]!==r.chapter||!order(a.origin,r.seed).every((x,i)=>x===a.stops[i]))return false
  if(a.leg!==slice(s.wave)&&!(s.wave%2===1&&a.leg===slice(s.wave-1)&&['shop','blessing'].includes(s.phase)))return false
  const indices=(l,n)=>Array.isArray(l)&&l.length<=n&&new Set(l).size===l.length&&l.every(v=>Number.isInteger(v)&&v>=0&&v<n)
  return a.memories.every(t=>t===null||t&&indices(t.broken,256)&&indices(t.used,6)&&indices(t.seen,13))
 }
 function inspect(a){
  const nat=v=>Number.isSafeInteger(v)&&v>=0
  const arr=(k,n,max)=>a[k]===undefined||Array.isArray(a[k])&&a[k].length===n&&a[k].every(x=>nat(x)&&x<max)
  return (a.picnic18===undefined||nat(a.picnic18)&&a.picnic18<=15&&!(a.picnic18&~a.completed))&&
   (a.lastLetter18===undefined||a.lastLetter18===true&&!!(a.completed&16))&&
   arr('durations18',4,1e9)&&arr('post18',5,1024)&&(!a.post18||a.post18.every((m,i)=>!(m&~Postroad.masks[i])))&&
   ['visits18','rounds18','marks18','returnBest18'].every(k=>a[k]===undefined||nat(a[k]))&&!(a.visits18>31||a.marks18>12)
 }
 function previewRoute(origin,route){
  const seed=(journey.seed^Math.imul(route.variant,0x074c4675))>>>0
  return {seed,stops:order(origin,seed)}
 }
 function embark(origin,route,seed){
  if(!(profile.completed&16)||pausedJourney||!atHome()||route.mode!==2)return
  boarding={origin,route,seed}
  try{beginChapter(origin)}finally{boarding=null}
 }
 function prepare(){
  if(lab||trial||home||Lodge.isolated()&&!shared())return
  let route=journey.route
  if(wave===1&&(boarding||shared()&&!run.tour18)){
   const origin=boarding?.origin??journey.chapter
   if(boarding){
    route=boarding.route
    if(Number.isSafeInteger(boarding.seed))journey.seed=boarding.seed
   }
   run.tour18={origin,stops:order(origin,journey.seed),memories:Array(5).fill(null),leg:-1}
  }
  if(!active())return
  const a=run.tour18,j=slice(wave)
  if(j===a.leg)return
  if(a.leg>=0){
   const {chapter,broken,used,seen}=journey
   a.memories[chapter]={broken,used,seen}
  }
  a.leg=j
  const chapter=a.stops[j],[x,z]=Atlas.chapters[chapter].zones[wave-1]
  const saved=a.memories[chapter]||{seen:[],broken:[],used:[]}
  const seen=[...new Set([...saved.seen,wave-1])]
  // Avoid carrying a stale camp history or an open door into another world.
  historyStack=[];goal=null
  journeyRestore({chapter,route,seed:journey.seed,at:{x,z},rest:{x,z},broken:saved.broken,used:saved.used,seen,totems:0})
  world3D.snap=true
 }
 function current(w=wave){
  return active()?run.tour18.stops[slice(w)]:journey.chapter
 }
 function preview(n,r){
  if(!chart.sail18||r.mode!==2)return ''
  return '從'+names[n]+'出發，回航迎戰逆風郵鯨'
 }
 function message(){
  if(!active()||wave%2===0)return
  const c=current(),j=slice(wave)
  announce(Atlas.chapters[c].name,j===5?'回航 · 奪回母港':'大航路 '+(j+1)+' / 6　·　下一站 '+names[current(wave+2)])
 }
 function settle(){
  if(!active()||Lodge.isolated())return
  const k=Dungeons.level(),n=Math.min(12,run.postCount18||0),time=Math.ceil(run.seconds||run.clock11||0),p=profile
  const d=p.durations18??=[0,0,0,0]
  report.fast18=!!time&&(!d[k]||time<d[k])
  if(report.fast18)d[k]=time
  p.rounds18=(p.rounds18||0)+1
  p.marks18=Math.max(p.marks18||0,n)
  const gift=Math.floor(n/3)
  if(gift)p.amber=(p.amber||0)+gift
  report.tour18={n,time,gift}
 }
 function retry(){
  if(!run.tour18||!ended())return false
  const o=run.tour18.origin,r=journey.route,seed=journey.seed
  home=true;reset(false)
  embark(o,r,seed);return true
 }
 function stamp(s){
  if(!s)return ''
  const m=Math.floor(s/60)
  return m+'′'+String(s%60).padStart(2,'0')+'″'
 }
 function victory(){
  const a=report?.tour18
  if(!a)return null
  return [report.fast18?'最快的回航':'五境歸航',stamp(a.time)+'　·　送達 '+a.n+' / 12'+(a.gift?'　·　琥珀 +'+a.gift:'')]
 }
 return {names,order,previewRoute,valid,inspect,embark,prepare,shared,active,message,current,preview,settle,retry,stamp,victory}
})()

/* One envelope per successful leg. Its reply is optional and shared between
   both travellers. No inventory slot, meta reward, or new input binding. */
const PostRelay=(()=>{
 const names=['聚花','消浪','傳光','圍爐','破陣']
 const colour=['#ffc94f','#6bdfff','#c8ff93','#ff9651','#ebbcff']
 const cues=['聚攏近敵','沖散危險','連擊三敵','守護全隊','破防追擊']
 function origin(r,w){
  const record=r.record?.at(-1)
  if(!record||record.wave!==w-1||!record.site18?.done||!Number.isInteger(record.site18.kind))return -1
  const c=record.site18.kind
  return c>=0&&c<5?c:-1
 }
 function put(q,props=[]){
  // Historic challenge codes keep their original scoring and encounter rules.
  if(Lodge.isolated()||Postwhale.active()||!(Longway.active()||run.return18!=null))return
  const kind=origin(run,wave)
  if(kind<0)return
  const d=destination(),o=toGame(d)
  const dir=Math.atan2(leg.start.z-d.z,leg.start.x-d.x)
  // A passing boat or a mushroom that rises in the next terrain cycle can
  // hide a letter. Look farther along the rim only if the approach is busy.
  const sites=q.spots.slice()
  if(q.boat)for(let j=1;j<8;j++)sites.push(Postroad.course(q,j/8))
  let best=null,quality=-Infinity
  for(let i=0;i<40;i++){
   if(i===16&&quality>=0)break
   const angle=dir+(i%2?-1:1)*(.48+Math.floor(i/2)*.62)
   const s=d.r*(i<10?.46:i<16?.34:i<28?.58:.68)
   const x=d.x+Math.cos(angle)*s,z=d.z+Math.sin(angle)*s,p=toGame({x,z})
   if(!walkmap.canWalk(x,z,.7)||Dungeons.out(p.x,p.y))continue
   const gap=Math.min(245,...sites.map(a=>dist(a,p)))
   if(gap<137)continue
   const busy=props.some(v=>dist(v,p)<v.r+42)
   const score=gap+(clearShot(o,p,.38)?90:0)-Math.min(i,15)*9-(busy?500:0)
   if(score>quality){best=p;quality=score}
  }
  if(best)q.relay={...best,kind}
 }
 function step(q,party){
  const r=q.relay
  if(!r||r.sent!=null||q.age<.22)return
  const p=party.find(a=>(a===hero?anim.id==='C08':a.roll>0)&&dist(a,r)<=89&&clearShot(a,r,.12))
  if(!p)return
  const c=r.kind,ink=colour[c],source='回信 · '+names[c]
  r.sent=q.age;r.by=p===hero?1:2
  stageStats.relay18={kind:c,by:r.by}
  const nearby=mobs.filter(m=>m.hp>0&&dist(m,r)<315&&clearShot(r,m,.12))
  const wavelet=(pos,radius)=>effect('nova',pos.x,pos.y,.42,{r:radius,inner:radius*.77,color:ink})
  const stroke=(a,b)=>effect('bolt',a.x,a.y-43,.37,{tx:b.x,ty:b.y-42,color:ink})
  wavelet(r,c===3?127:315)
  effect('combo',r.x,r.y-97,.9,{str:names[c],color:ink})
  sound('letter18'+c,r.x)
  if(c===0){
   for(const m of nearby)if(m.k!==3){
    const f=bound(1-57/Math.max(1,dist(m,r)),0,.61)
    const dest=walkmap.slide(m.x/METRE,m.y/METRE,(r.x-m.x)*f/METRE,(r.y-m.y)*f/METRE,.44)
    stroke(m,r);Object.assign(m,toGame(dest))
    m.stun=Math.max(m.stun||0,.74)
   }
  }else if(c===1){
   // Erase only local telegraphs. Never remove a moving line or a quest stamp.
   hazards=hazards.filter(h=>{
    if(h.stamps18||h.start||dist(r,h)>315||!clearShot(r,h,.12))return true
    wavelet(h,Math.min(80,h.r||60));return false
   })
   for(const m of nearby)m.wet=Math.max(m.wet||0,3.5)
  }else if(c===2){
   let start=r
   for(let i=0;i<3&&nearby.length;i++){
    nearby.sort((a,b)=>dist(a,start)-dist(b,start))
    const j=nearby.findIndex(m=>m.hp>0&&clearShot(start,m,.1))
    if(j<0)break
    const target=nearby.splice(j,1)[0]
    stroke(start,target)
    hit(target,23+wave*3,ink,.28,null,source,{post18:true,duet:r.by===2,from:loc(start)})
    start=target
   }
  }else if(c===3){
   for(const a of party){
    a.chill=0;wavelet(a,66);stroke(r,a)
    if(a===hero){
     if(a.shield<23)extendShield(23-a.shield,Math.max(a.guard,4.2))
     else a.guard=Math.max(a.guard,4.2)
    }else a.ward=Math.max(a.ward,4.2)
   }
  }else{
   for(const a of party)a.dash=0
   for(const m of nearby){
    m.breakUntil=Math.max(m.breakUntil||0,elapsedFight+2.7)
    Postroad.strike(m,{post18:true})
   }
  }
 }
 function draw(q,pos,ring,alert){
  const r=q.relay
  if(!r||r.sent!=null||q.age<.22)return
  const p=Postroad.paper(r,.78).caption
  ring(r,89,colour[r.kind]+'cf')
  if(alert||!prefs.tips||p.y<68||p.y>620||Math.abs(p.x-600)>600*(world3D.slice||1)-85)return
  const d=Math.min(Duet.leadDown()?Infinity:dist(hero,r),Duet.actor()?.hp>0?dist(Duet.actor(),r):Infinity)
  if(d<219)label(ctx,'翻滾 · '+cues[r.kind],p.x,p.y,17,'#fff8d9','#473124',4)
 }
 function valid(v,base,q,point){
  const r=q.relay,s=v.stageStats.relay18
  if(!r)return !s
  if(!point(r)||r.kind<0||r.kind!==origin(base.run,base.wave)||r.kind!==origin(v.run,base.wave)||
     !(v.run.tour18&&base.wave<12||v.run.return18!=null))return false
  if(r.sent==null)return !s&&r.by==null
  return Number.isFinite(r.sent)&&r.sent>=.22&&r.sent<=q.age&&[1,2].includes(r.by)&&
   s?.kind===r.kind&&s.by===r.by
 }
 return {letter:c=>[names[c],cues[c]],put,step,draw,valid}
})()
