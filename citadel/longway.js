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
  return (a.lastLetter18===undefined||a.lastLetter18===true&&!!(a.completed&16))&&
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
