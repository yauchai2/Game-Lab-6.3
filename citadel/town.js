'use strict'
// The city owns its own walking surface. Returning to the guild never moves
// an adventurer's saved campsite, and a test in the workshop is reversible.
const Town=(()=>{
 let map,roles=[],who='',where={...CityMap.spawn},to=null,focus=null,idle=0,wander=0,gleams=[],track=null,stuck=0
 const {sites,gems}=CityMap,labels={},distance=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z)
 const count=()=>gems.filter(p=>profile.shards&(1<<p.i)).length
 const lost=()=>gems.filter(p=>!(profile.shards&(1<<p.i)))
 function ensure(){
  map??=CityMap.create()
  const {s,d}=map
  if(world3D.data!==s){
   world3D.load(s,d);world3D.snap=world3D.dirty=true
   $('field').setAttribute('aria-label','風渡城。點選地面或用 WASD 移動，F 互動，Y 公會，Enter 啟程。')
  }
  if(job!==who){
   who=job;to=focus=null;track=null
   roles=jobs.filter(k=>k!==job).map((role,j)=>({
    ...CityMap.company[j],role,dir:'S',angle:[.095,-.612,-.302,.095][j],delay:j*.461,branch:discipline(role,0).id
   }))
  }
  d.projects.forEach((g,i)=>{
   const hide=!Village.has(i)
   if(g.hidden!==hide){g.hidden=hide;g.unwrapped=hide?-1:elapsed;world3D.dirty=true}
  })
  for(const g of gems){
   const letter=d.stars[g.i],gone=!!(profile.shards&(1<<g.i))
   if(letter.hidden!==gone){letter.hidden=gone;world3D.dirty=true}
   const gift=d.souvenirs[g.i],shown=!!(prefs.crowns&(1<<g.i))
   const extra=d.settlement[g.i]
   if(extra.hidden!==!shown){extra.hidden=!shown;world3D.dirty=true}
   const scale=profile.display8===g.i?1.25:.848
   if(gift.sx!==scale){gift.sx=gift.sy=gift.sz=scale;world3D.dirty=true}
   if(gift.hidden!==!shown){
    gift.hidden=!shown
    gift.unwrapped=shown?elapsed:-1
    world3D.dirty=true
   }
  }
 }
 function back(approved=false){
  if(!prep()&&!ended()&&!(phase==='fight'&&modal==='returnTrip'&&approved===true)||lab||trial||drag||modal&&modal!=='returnTrip')return
  if(!atHome()&&!ended()&&approved!==true&&(wave>1||bought||historyStack.length)){
   openModal('returnTrip');return
  }
  where={...CityMap.spawn};to=focus=null;track=null;gleams=[];idle=0
  if(!atHome()){
   if(!ended()&&!suspendTrip())return
   FieldNotes.mark("back-to-town",{completed:ended(),wave})
   home=true;reset(false)
  }
  bagOpen=false;clearActions();resetChoice();playMove('A01','S')
  saveGame();renderUI();paintField();sound('path')
 }
 function arrive(point){
  ensure()
  where=CityMap.arrival(map.walk,point)
  to=focus=track=null;stuck=idle=0;gleams=[]
  world3D.snap=true
 }
 function aim(p,landmark=null){
  const v=map.walk
  // A click behind a house or on a small strip of beach may select a
  // disconnected cell. Walk to the near bank of the reachable path.
  v.way.find(where.x,where.z)
  to=v.way.landing(p.x,p.z)
  if(v.way.length(to.x,to.z)<0){to=null;return}
  v.way.find(to.x,to.z);stuck=0
  if(landmark)to.landmark=landmark
 }
 function interact(id){
  if(!atHome()||!atCamp()||modal||drag)return
  to=null
  if(id==='guild')GuildHall.open()
  if(id==='gate'){
   profile.rangBell=true;sound('gateBell')
   if(profile.completed&&!pausedJourney)openModal('atlas')
   else start()
  }
  if(id==='stars')visitSky()
  if(id==='shop')showBag(true)
  if(id==='smith')enterLab()
  if(id==='harbor')openModal('atlas')
  if(id==='font')Spring.ready()?Spring.open():hint()
 }
 // Walking directions are an opt-in errand, independent of tutorial flags.
 function postRoute(){
  // A deliberate trip gets the same light path as the aerial model. It
  // temporarily takes precedence over an errand and the first-visit bell.
  if(to?.landmark)return {mode:'stroll',goal:to,route:map.walk.way.path,point:to,origin:where}
  if(!track)return null
  map.walk.hunt.find(track.x,track.z)
  const q=map.walk.hunt.steer(where.x,where.z,2.74)
  return {...q,h:.25,mode:'letter',goal:track,route:map.walk.hunt.path,point:q,origin:where,waiting:true}
 }
 function toggleMail(){
  if(to?.landmark)to=null
  if(track){track=null;say('已停止帶路');return}
  if(count()===5){say('信件已全部找回');return}
  hint()
 }
 function hint(){
  track=lost().sort((a,b)=>distance(a,where)-distance(b,where))[0]
  if(!track){visitSky();return}
  say('郵差的委託　'+count()+' / 5　·　'+track.name+(expanded()+profile.keys>=4?'　·　集齊得 3 天賦點':'　·　集齊可得擴充券'))
  sound('pick')
 }
 function nearest(){
  const choices=sites.map(p=>({p,d:Math.min(distance(p,where),distance(p.obj,where)*.746)}))
  const q=choices.sort((a,b)=>a.d-b.d)[0]
  const friend=roles.find(p=>distance(p,where)<1.55)
  if(friend&&distance(friend,where)<q.d)return friend
  return q.d<2.17?q.p:null
 }
 function visit(){
  if(Waywind.atForge&&Spring.ready())return interact('font')
  const q=nearest()
  if(q?.role)GuildHall.open(q.role)
  else if(q)interact(q.id)
  else hint()
 }
 function lead(){
  const exit=sites.find(s=>s.id==='gate')
  if(distance(where,exit)<1.58){interact('gate');return}
  aim(exit);sound('path')
 }
 function guide(){
  const exit=sites.find(s=>s.id==='gate')
  const gate=distance(where,exit)<1.58
  if(gate)return {x:exit.x+.87,z:exit.z+.52,h:1.28,mode:'gate'}
  map.walk.hunt.find(exit.x,exit.z)
  const next=map.walk.hunt.steer(where.x,where.z,2.65)
  const d=distance(next,where)||1,k=Math.min(d,2.38)/d
  return {x:where.x+(next.x-where.x)*k,z:where.z+(next.z-where.z)*k,h:.26,mode:'town',route:map.walk.hunt.path,point:next,origin:where,waiting:!to&&idle>2.12}
 }
 let hoverId=null
 function unhover(){hoverId=null}
 function hit(p,preview=false,describe=false){
  const command=(title,run,label,role)=>describe?{title,run,label,role}:run
  if(preview)unhover()
  const hitAt=(q,h,r)=>{
   const o=world3D.project(q.x,q.z,h)
   return Math.hypot(p.x-o.x,p.y-o.y)<r*world3D.units
  }
  const dummy=Practice.hit(p,preview)
  if(dummy>=0)return command('練習草靶',()=>Practice.demo(dummy),'免費試招')
  const letter=lost().find(q=>hitAt(q,1.119,.74))
  if(letter)return command('遺失的信件',()=>aim(letter),'前往拾取')
  const bell=sites.find(s=>s.id==='gate')
  if(hitAt({x:bell.obj.x,z:bell.obj.z+.8},3.12,.89)){
   if(preview)hoverId='gate'
   return command('城門鐘',()=>interact('gate'),'啟程')
  }
  if(Waywind.hit(p)&&!hitAt(where,.84,.88)){
   if(to?.landmark){
    const trip=to
    return command(trip.landmark.name,()=>aim(trip,trip.landmark),'繼續前往')
   }
   if(Waywind.atForge&&Spring.ready())return command('廣場噴泉',()=>interact('font'),'強化裝備')
   return track?command('信件小徑',()=>aim(track),'找信件'):command('光點小徑',lead,'前往城門')
  }
  const person=roles.find(q=>hitAt(q,.88,.9))
  if(person)return command(guild[person.role].name,()=>{
   if(pausedJourney||!prefs.minimal)GuildHall.open(person.role)
   else{
    moveToRole(person.role,Voyage.stance(person.role))
    if(prefs.motion)playMove('H04','S')
   }
  },pausedJourney||!prefs.minimal?'查看職業':'換人',person.role)
  if(hitAt(where,.84,.88))return command('出發旅裝',()=>showBag(true),'打開背包')
  const sign=sites.find(q=>hitAt(q.obj,q.h+.35,q.id==='guild'?1.956:q.id==='gate'?1.724:1.319))
  if(preview&&sign)hoverId=sign.id
  if(sign)return command(sign.name,()=>interact(sign.id),sign.id==='gate'?'出發':'互動')
 }
 function tap(pos){
  const command=hit(pos.screen)
  if(command){command();return}
  aim(toMetres(pos));sound('leaf')
 }
 function collect(p){
  profile.shards=(profile.shards||0)|(1<<p.i)
  let caption='找回信件　'+count()+' / 5'
  const all=count()===5
  if(all){
   if(expanded()+profile.keys>=4){profile.stars+=3;caption='找齊信件　·　天賦點 +3'}
   else{profile.keys++;caption='找齊信件　·　擴充券 +1　·　可擴充五格'}
  }
  gleams.push({...p,t:0});say(caption);saveGame();ensure();sync()
  if(track)track=lost().sort((a,b)=>distance(a,where)-distance(b,where))[0]
  sound(all?'forge':'charged');if(all)playMove('A08','SE')
 }
 function companyStep(dt){
  for(const [j,p] of roles.entries()){
   const anchor=CityMap.company[j],angle=[.095,-.612,-.302,.095][j]
   const d=distance(where,anchor)
   if(!prefs.motion){
    Object.assign(p,anchor,{angle,id:'A01',time:0})
    continue
   }
   const step=1-Math.exp(-dt*12)
   // Yield to the player from the same side until they have passed.
   if(d>2.31)delete p.aside
   else if(!p.aside)p.aside=where.x>anchor.x?-1:1
   const retreat=bound((2.05-d)/1.43,0,1)
   p.x+=(anchor.x+retreat*(p.aside||0)*1.21-p.x)*step
   p.z+=(anchor.z-retreat*.388-p.z)*step
   const delta=Math.atan2(where.x-p.x,where.z-p.z)
   const desired=d<3.46?delta:angle+.07*Math.sin(.93*elapsed+j*5.19)
   p.angle+=Math.atan2(Math.sin(desired-p.angle),Math.cos(desired-p.angle))*Math.min(1,dt*7.4)
   if(d<2.86&&!p.greeted){p.greeted=true;p.id='H04';p.time=0}
   if(d>4.1)p.greeted=false
   if(p.id==='H04'){
    p.time+=dt
    if(p.time>=model.moves.H04.n/20){p.id='A01';p.time=undefined}
   }else p.time=undefined
  }
 }
 function step(dt){
  fieldSound();advance(dt)
  if(!atCamp()){to=null;return}
  const {walk}=map
  let {x,y}=axis()
  if(x||y)to=null
  if(to){
   if(distance(where,to)<.152)to=null
   else{
    const pt=walk.way.steer(where.x,where.z,3.8)
    x=pt.x-where.x;y=pt.z-where.z
   }
  }
  const l=Math.hypot(x,y)
  const pace=Stride.walk(dt,l>.001)
  if(l>.001){
   const step=Math.min(dt*(keys.KeyG?2.14:5.635)*pace,to?distance(where,to):Infinity)/l,next=walk.slide(where.x,where.z,step*x,step*y,.415)
   if(to){
    stuck=distance(where,next)<.91*dt?stuck+dt:0
    if(stuck>.19){to=null;stuck=0}
   }
   where=next;idle=0
   const dir=facing(x,y)
   Stride.gait(dir)
  }else{
   if(['A02','C02','C01'].includes(anim.id))playMove('C03')
   // A reduced-motion visit needs the same time to read the bell as a
   // moving one. Playing an idle pose must not restart the street hints.
   idle+=dt
   if(anim.id==='A01'&&prefs.motion&&idle%6<dt)playMove(wander++%2?'H02':'H03')
  }
  TownLife.step()
  companyStep(dt)
  for(const p of lost())if(distance(where,p)<.921)collect(p)
  for(const p of gleams)p.t+=dt
  if(gleams[0]?.t>.948)gleams.shift()
 }
 function marks(){
  if(modal||showingPanel())return
  const w=world3D,t=w.clock
  if(Waywind.atForge){
   const p=w.project(CityMap.source.x,CityMap.source.z,2.26)
   shine(ctx,p.x,p.y,prefs.motion?14+4*Math.sin(t*3):14,'#ffe393')
  }
  if(prefs.minimal&&!to&&idle>.75&&(distance(where,CityMap.gate)<4||!profile.clears&&prefs.tips&&idle<3.2&&distance(where,CityMap.spawn)<1.8)){
   const bell=w.project(CityMap.gate.x,CityMap.gate.z+.8,3.18)
   const n=prefs.motion?Math.min(1,(idle-.75)/2.25):0
   ctx.save()
   ctx.globalAlpha=prefs.motion?1-n:1
   shine(ctx,bell.x+.25*w.units,bell.y-.18*w.units,9,'#fff3ac')
   if(n<.45&&prefs.motion)for(const s of [-1,1]){
    const a=.6+n*.57
    ctx.beginPath();ctx.ellipse(bell.x,bell.y,w.units*a,w.units*a,0,s<0?2.71:-.43,s<0?3.57:.43)
    ctx.strokeStyle='#ffeda2';ctx.lineWidth=2;ctx.stroke()
   }
   ctx.restore()
  }
  if(to){
   const p=w.project(to.x,to.z,.051)
   dot(ctx,p.x,p.y,w.units*.372,w.units*.225,'#fff9b6',2)
   dot(ctx,p.x,p.y,6,4,'#ffe432')
  }
  if(track&&!to?.landmark&&!prefs.minimal){
   const p=w.project(where.x,where.z,.125)
   const via=postRoute()
   const q=w.project(via.x,via.z,.125)
   const a=Math.atan2(q.y-p.y,q.x-p.x)
   ctx.save();ctx.translate(p.x,p.y);ctx.rotate(a)
   for(let j=0;j<3;j++){
    const x=(1.492+j*.356+.193*Math.sin(t*3.24))*w.units
    ctx.globalAlpha=.93-.202*j
    line(ctx,{x:x-7,y:-6},{x,y:0},'#ffee77',4)
    line(ctx,{x:x-7,y:6},{x,y:0},'#ffee77',4)
   }
   ctx.restore()
  }
  for(const gem of gleams){
   const p=w.project(gem.x,gem.z,1.149+gem.t*.91)
   ctx.save();ctx.globalAlpha=bound((.93-gem.t)*2,.018,1)
   for(let j=0;j<12;j++){
    const a=TAU*j/12,x=gem.t*w.units*(j%2?.94:1.69)
    shine(ctx,p.x+Math.cos(a)*x,p.y+Math.sin(a)*x-.25*w.units*Math.sin(gem.t*PI),9-5*gem.t,j%2?'#fff4ab':'#ffab0e')
   }
   ctx.restore()
  }
 }
 function paint(){
  const panel=showingPanel()&&!window.Pouch?.owns(),zoom=bound(prefs.zoom,.7,1.59)*(narrow&&!panel?1.64:1)
  const w=world3D
  if(!map||w.data!==map.s)ensure()
  Practice.models(map.d)
  const state={...where,mode:'camp',time:elapsed,motion:prefs.motion,panel,slice:fieldSlice(panel),paused:!!modal,zoom,span:panel?17.67:24,
   offsetZ:panel?0:-1.138,hero:anim,marketFocus:focus==='shop'||hoverId==='shop',city:{van:map.d.van,people:roles,greeting:panel||to||modal||!prefs.tips?0:idle}}
  if(!panel)TownLife.frame(state)
  w.frameAt(state,frameStep)
  FirstSteps.frame(w,where)
  w.render();marks();Practice.draw();sync();paintMessage()
 }
 function setup(){
  const area=$('townSigns')
  for(const p of sites){
   const el=document.createElement('button')
   el.type='button';el.id='town-'+p.id;el.className='citySign';el.ariaLabel=p.name+' '+p.key
   const tag=document.createElement('span')
   const word=document.createElement('b')
   const key=document.createElement('kbd')
   word.textContent=p.name;key.textContent=p.key==='Enter'?'↵':p.key
   tag.append(word,key);el.append(tag)
   el.onpointerenter=()=>{focus=p.id;sound('hover')}
   el.onpointerleave=()=>{focus=null}
   el.onclick=()=>{el.blur();interact(p.id)}
   area.append(el);labels[p.id]={el,key,word}
  }
  $('home').onclick=()=>back()
 }
 function sync(){
  const active=atHome()&&atCamp()&&!modal
  $('townSigns').hidden=!active
  const away=active&&distance(where,CityMap.spawn)>8.57
  $('home').hidden=prefs.minimal||!away&&home||!prep()||!!lab||!!trial||!!modal
  if(!$('home').hidden&&$('home').dataset.mode!==(away?'plaza':'home')){
   const b=$('home')
   b.dataset.mode=away?'plaza':'home';b.lastChild.data=away?'廣場':'回城'
   b.ariaLabel=away?'回到中央廣場':'回到風渡城';b.title=b.ariaLabel+'（P）'
  }
  if(!active||!map)return
  const q=prefs.minimal&&(TownLife.over||TownLife.action())?null:nearest()
  const w=world3D,unit=w.units,group=[]
  for(const p of sites){
   const {el,key,word}=labels[p.id],lit=q===p,sub=p.id==='smith'||p.id==='harbor',small=p.id==='font'
   const screen=scenePosition(w.project(p.obj.x,p.obj.z))
   const size=small?91:p.id==='gate'?114:139
   let x=screen.x+(p.id==='guild'?.453:small?-1.042:0)*unit,y=screen.y+(p.id==='guild'?2.26:p.id==='gate'?.821:small?.912:1.453)*unit
   let visible=true
   if(narrow&&!sub&&!small&&!prefs.minimal){
    const j=['guild','stars','shop','gate'].indexOf(p.id)
    x=86+j*156;y=1287
   }else if(narrow){
    x=320+2.06*(screen.x-600);y=y*2.06
    visible=x>100&&x<540&&y>168&&y<1170&&distance(where,p.obj)<6.3
   }else{
    visible=x>size*.5&&x<1200-size*.5&&y>111&&y<642
    if(small)visible=visible&&(lit||focus===p.id||distance(p.obj,where)<5.45)
    if(sub)visible=visible&&distance(where,p.obj)<10.18
   }
   if(prefs.minimal){
    const show=(lit&&(!['gate','font'].includes(p.id)||p.id==='font'&&Spring.ready()))||hoverId===p.id||focus===p.id||el.matches(':focus-visible')
    if(!show)visible=false
    if(narrow&&show){
     const at=Wander.screen(screen)
     x=bound(at.x,114,526)
     y=bound(at.y+93,121,1130)
     visible=true
    }
   }
   if(visible)for(const v of group)if(Math.abs(v.x-x)<(v.s+size)*.51&&Math.abs(v.y-y)<42)visible=false
   el.hidden=!visible
   if(!visible)continue
   group.push({x,y,s:size})
   const caption=small?Spring.ready()?'收藏工坊':count()===5?'廣場噴泉':'信件 '+count()+'/5':p.name
   if(small)el.ariaLabel=(Spring.ready()?'收藏工坊':'廣場噴泉')+' F'
   if(word.textContent!==caption)word.textContent=caption
   key.hidden=small&&!lit||touchMode()
   const pos=[Math.round(x),Math.round(y),+lit,+narrow].join()
   if(el.dataset.pos!==pos){
    el.dataset.pos=pos
    el.style.left=Math.round(x)+'px';el.style.top=Math.round(y)+'px'
    el.classList.toggle('closeBy',lit)
   }
  }
 }
 return {setup,sync,step,paint,aim,arrive,halt(){to=null},lead,guide,tap,hit,unhover,visit,back,ensure,hint,toggleMail,postRoute,get atCounter(){const id=hoverId||map&&nearest()?.id;return !!id&&id!=='gate'&&(id!=='font'||Spring.ready())},get tracking(){return !!track},get destination(){return to?.landmark},get where(){return where},get map(){return map},get people(){return roles}}
})()
Town.setup()
