'use strict'
// Only injected by Studio into its local, development-channel sample page.
// The title, journey, options, echoes and journal must see the same sandbox.
// This global lexical binding also works when browser storage is unavailable.
function studioPocket(){
 const values=new Map()
 return Object.freeze({
  getItem:key=>values.get(String(key))??null,
  setItem:(key,value)=>values.set(String(key),String(value)),
  removeItem:key=>values.delete(String(key))
 })
}
const localStorage=studioPocket(),sessionStorage=studioPocket()
;(()=>{
 const params=new URLSearchParams(location.search)
 const param=(k,d)=>params.get(k)??d
 const need=(check,msg)=>{if(!check)throw Error(msg)}
 const number=(key,lo,hi)=>{
  const raw=param(key,'')
  need(/^\d+$/.test(raw)&&Number(raw)>=lo&&Number(raw)<=hi,'片段位置已變更')
  return Number(raw)
 }
 // Run the same reward, packing, boon and unlock code as the regular game.
 // Only the earlier encounters are shortened. Nothing touches combat after
 // the player takes control on the road into the selected area.
 function previous(){
  Object.assign(hero,toGame(destination()))
  for(let i=0;i<100&&!leg.active&&!modal;i++)update(1/60)
  need(leg.active&&!modal,'未能進入上一區')
  mobs=[];landings=[];hazards=[];droplets=[];remaining=0
  finishWave()
  if(phase==='blessing')chooseBoon(Quartermaster.boon())
  need(phase==='shop','未能準備旅裝')
  const action=Quartermaster.onRoad()
  for(let i=0;i<20&&action();i++){}
  start()
  need(phase==='fight','未能接續旅程')
 }
 // Stay outside the encounter boundary so reading a location or
 // reporting it never costs a life. Use the map's walkable road.
 function approach(){
  const target=destination(),p=toMetres(hero),points=walkmap.way.path(p.x,p.z)
  const radius=q=>Math.hypot(q.x-target.x,q.z-target.z)-target.r*.726
  const i=points.findIndex(q=>radius(q)<=2.35&&radius(q)>=1.6&&walkmap.canWalk(q.x,q.z,.5))
  if(i<1)return
  Object.assign(hero,toGame(points[i]))
  const friend=Duet.actor()
  if(friend){
   const q=points.slice(0,i).reverse().find(a=>Math.hypot(a.x-points[i].x,a.z-points[i].z)>=1.3&&walkmap.canWalk(a.x,a.z,.5))
   Object.assign(friend,toGame(q||points[i]))
  }
  walkmap.hunt.find(points[i].x,points[i].z)
  updateBearing()
 }
 function prepare(){
  const town=param('sample')==='town',tour=param('sample')==='voyage',tide=param('sample')==='tide'
  need(town||tour||tide||param('sample')==='route','找不到這段旅程')
  const role=param('role'),n=number('stance',0,2),ally=param('ally','')
  need(Object.hasOwn(guild,role)&&guild[role].kit[n],'起手架式已變更')
  need(!ally||Object.hasOwn(Duet.styles,ally),'同伴已變更')
  const c=town||tour?0:number('chapter',0,Atlas.chapters.length-1)
  const mode=tour?2:town?0:number('mode',0,Dungeons.modes.length-1)
  const variant=town||tour?0:number('variant',0,2)
  const route=Dungeons.restore(c,{mode,variant})
  const stage=town?0:number('zone',1,route.size)
  if(tide)need(c===1&&mode===2&&stage>=9&&stage<=12,'燈港片段位置已變更')
  const cleared=town||mode?Atlas.chapters.length:c
  profile=blankSky();home=true;job=role;modal=''
  prefs.selectedChapter=c
  profile.completed=prefs.crowns=(1<<cleared)-1
  profile.clears=Dungeons.sizes.slice(0,cleared).reduce((a,b)=>a+b,0)
  profile.routes={[c]:route}
  Voyage.set(role,n)
  reset(false,n)
  if(ally)need(Duet.start('couch',ally),'同伴暫時未能加入')
  if(town){
   let p
   if(params.has('picnic'))p=Picnic.invites[number('picnic',0,Picnic.invites.length-1)]
   else{
    const x=Number(param('x')),z=Number(param('z'))
    need(x>=60&&x<=140&&z>=54&&z<=126,'城鎮座標已變更')
    p={x,z}
   }
   Town.arrive(p)
   if(ally)Object.assign(Duet.actor(),toGame(Town.where))
   renderUI()
  }else{
   if(tour)Longway.embark(c,route,4327)
   else if(tide)need(Tide.embark(route),'未能出航')
   else beginChapter(c)
   need(phase==='fight'&&wave===1,'暫時未能出發')
   for(let i=1;i<stage;i++)previous()
   approach()
   need(wave===stage&&(tour?Longway.active():journey.chapter===c&&journey.route.mode===mode&&journey.route.variant===variant),'路線已變更')
  }
  clearActions()
  world3D.snap=true
  renderUI();paintField()
 }
 function startSample(){
  const root=document.documentElement
  if(!document.getElementById('venture')&&window.farbound?.waiting!==false){
   requestAnimationFrame(startSample);return
  }
  document.getElementById('venture')?.click()
  function ready(){
   if(typeof initialized==='undefined'||!initialized||!hero||document.getElementById('arrival')){
    requestAnimationFrame(ready);return
   }
   // Reopening the same place gives the reviewer the same initial setup.
   const random=Math.random,audio=prefs.audio,motion=prefs.motion
   prefs.audio=prefs.motion=false
   let seed=4327
   Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
   try{
    prepare()
    root.dataset.studioScene='ready'
   }catch(e){
    root.dataset.studioScene='failed'
    const warning=document.createElement('dialog')
    warning.textContent='無法試玩此片段。請返回 Studio 更新後再試。'
    document.body.append(warning);warning.showModal()
    console.warn('FARBOUND Studio',e.message)
   }finally{
    prefs.audio=audio;prefs.motion=motion
    Math.random=random
   }
  }
  requestAnimationFrame(ready)
 }
 // Sample gear and accelerated rewards should never be carried into a
 // personal save. Only the regular Studio play session offers transfer.
 const style=document.createElement('style')
 style.textContent='#journeyOptions,#exportCurrent,#exportBattle,#exportSave,#importSave,#saveState{display:none!important}'
 document.head.append(style)
 addEventListener('DOMContentLoaded',startSample,{once:true})
})()
