'use strict'
// A lost map and five letters home. Everything needed to resume a scene is
// plain encounter data. No art, DOM nodes, timers or ambient random numbers.
const Postroad=(()=>{
 const stops=[
  ['花溪的蜂蜜','在空蜂箱裡，找到一封沾著海鹽的信。','海邊的船還在等花田的蜜。','溪蜜學徒','掩護身旁的同伴。重擊可打斷。'],
  ['最後一艘船','採珠人撈起一盞濕答答的菇燈。','燈上的名字，來自沒有月亮的森林。','捲浪舵手','浪環向外炸開。貼近浪心或退到外圈。'],
  ['借來的微光','燈芯裡藏著一張雪山郵票。','郵戳還很新。有人在山上等著回信。','織夢蛾','替同伴療傷。趁綠光亮起時打斷。'],
  ['風雪中的信','最後一封信，收件人是頭上長芽的小傢伙。','信封上只有一行字。「聽見晨鐘就回家。」','吹雪哨兵','冰線穿過原來的位置。看準方向橫移。'],
  ['回家的路','小傢伙把地圖攤在鐘下。紅叉，正是風渡城。','五封回信，一張回家的地圖。從今，五境相通。','引雷使','三顆雷種沿前路依序落下。側移避開。']
 ]
 // Each entry describes a piece of terrain, its form, its keeper, and the
 // little story on the paper map. Breathing spaces have no extra encounter.
 // 0 pollen trap, 1 escort, 2 lantern relay, 3 furnace, 4 bell, 5 quiet.
 const layouts=[
  [[5,0,0,'被咬了一角的地圖'],[0,0,0,'第一朵花'],[0,1,1,'蜂巢伏兵'],[5,0,0,'守衛與石柱']],
  [[1,0,0,'離岸的小艇'],[1,1,1,'順著潮水'],[5,0,0,'鯊影逼近'],[2,0,0,'燈塔重新亮起'],[1,2,1,'送船過淺灘'],[1,0,0,'龍王與最後的船']],
  [[2,0,0,'點一盞菇燈'],[2,1,1,'螢火相接'],[0,1,0,'藥師的誘餌'],[2,0,0,'毒傘下的燈'],[5,0,1,'藏在露水裡'],[2,2,0,'三燈同明'],[0,2,1,'枯木又開花'],[2,1,0,'黑夜裡的出口']],
  [[3,0,0,'驛站的火種'],[3,1,1,'跨過冰湖'],[2,1,0,'提燈過谷'],[3,0,0,'冰牆的另一邊'],[5,0,1,'風口伏擊'],[3,2,0,'給村莊送暖'],[0,2,1,'雪地裡的春天'],[3,1,0,'北關信使']],
  [[4,0,0,'初次試鐘'],[4,1,1,'雲澗回聲'],[0,2,0,'故鄉的花'],[4,0,0,'晨曦的第一聲'],[1,2,1,'浮舟送信'],[2,2,0,'天上的螢火'],[4,1,0,'雷鳴間歇'],[3,2,1,'雷雨後的火種'],[4,2,1,'破曉三響'],[4,2,0,'為你而敲的鐘']]
 ]
 const escort=Object.freeze({radius:138,seconds:2.25,extra:.76,pair:1.45})
 const reach=(q,p)=>q.kind===0?83:q.kind===1?escort.radius:q.kind===2?82:q.kind===3?p.on?86:88:100
 const counter=Object.freeze({fraction:.62,radius:84,window:1.82,opening:1.95})
 const objects=['蜜花','採珠船','菇燈','驛火','風鐘']
 const colours=['#ffe37a','#96f6ff','#acff9f','#ffbe72','#fff4ad']
 const gestures=['靠近引爆花粉','伴船同行','走近點亮菇燈','帶火到另一座爐','翻滾撞鐘']
 const directions=['引爆蜜花','跟著水紋，護送小船靠岸','走近每一盞菇燈','從亮著的爐取火，點亮其他火爐','翻滾撞響每一口鐘']
 const results=['花粉迸發','平安抵達','林道亮了','爐火相傳','鐘聲破陣']
 // Steering, water and the rescue radius all sample this same curve.
 function course(q,f){
  const [a,b]=q.spots,x=b.x-a.x,y=b.y-a.y
  const bend=(q.bend||0)*Math.sin(f*PI)/Math.max(1,Math.hypot(x,y))
  return {x:a.x+x*f-y*bend,y:a.y+y*f+x*bend}
 }
 const live=()=>!lab&&!trial&&Techniques.enabled()&&(!Lodge.isolated()||Longway.shared())&&(wave<=Dungeons.size()||run.return18!=null)
 const masks=layouts.map(row=>row.reduce((m,[kind],i)=>kind<5?m|(1<<i):m,0))
 const shortStops=c=>[0,1,layouts[c].length-2,layouts[c].length-1]
 const chapterPost=(c,r,w)=>r.mode===0?w-1:r.mode===1?shortStops(c)[w-1]:-1
 // All shortcuts share their postmarks with the corresponding main-route stops.
 function routeTo(c,step){
  const j=shortStops(c).indexOf(step)
  const short=c>0&&j>=0
  return {short,wave:short?j+1:step+1}
 }
 const collected=(c,r,w)=>chapterPost(c,r,w)>=0&&!!((profile.post18?.[c]||0)&(1<<chapterPost(c,r,w)))
 const delivered=c=>masks[c]===(profile.post18?.[c]||0)
 const uniform=()=>masks.every((m,c)=>delivered(c))
 function record(c){
  const sites=layouts[c].map((v,i)=>i).filter(i=>masks[c]&(1<<i))
  const missing=sites.filter(i=>!(profile.post18?.[c]&(1<<i)))
  return {total:sites.length,count:sites.length-missing.length,missing}
 }
 // Five familiar actions in a new order. The route, telegraphs and
 // checkpoint all derive the same challenge without advancing battle RNG.
 function returnSite(c,r,w,seed){
  const n=w-r.size-1
  const spin=Adventure8.rng(seed,c,791)
  const first=(c+1+Math.floor(4*spin()))%5,step=1+Math.floor(4*spin())
  const kind=(first+step*n)%5
  return [kind,n>=4?2:1,Number(w%4!==0&&n%2===1),objects[kind]+'回程']
 }
 function plan(c,r,w){
  if(!w||w>r.size)return null
  if(r.mode===0||r.mode===1)return layouts[c][chapterPost(c,r,w)]
  return [c,w<=2?0:w<=6?1:2,+!r.bosses.includes(w),objects[c]+'之路']
 }
 function prepare(){
  if(!live())return
  const c=journey.chapter,a=run.return18!=null?returnSite(c,journey.route,wave,journey.seed):plan(c,journey.route,wave)
  if(!a)return
  const [kind,level,warden,name]=a
  leg.post18={c,kind,level,warden:!!warden,name,spots:[],age:0,done:false,stage:0,lit:0}
  if(wave===1&&!FirstSteps.opening())announce(terrain.book.name,commissions[c][0])
 }
 function pointsRequired(q){
  return q.kind===5?0:q.kind===1?2:q.kind===3?2+(q.level===2):q.kind===0?1:1+q.level
 }
 // Reserve the largest physical prop that can occupy each point over a
 // full terrain cycle. Later ice or mushroom phases can reuse empty ground.
 function obstacles(a=Adventure8.state()){
  if(!a)return []
  const g=a.ground15
  const r=g?.list.includes(2)?83:g?.list.includes(3)?40:0
  const props=!g?[...(a.nodes||[])]:r?g.fixtures.map(p=>({...p,r})):[]
  if(a.well&&!a.well.done)props.push(a.well)
  return props
 }
 function crossing(group,props){
  // Pick a path for the whole boat, not just two accessible moorings.
  const guide={spots:group}
  const steps=Math.ceil((dist(...group)+120)/18)
  for(const bend of [38,-38,19,-19,0]){
   guide.bend=bend
   let free=true
   for(let j=0;j<=steps;j++){
    const p=course(guide,j/steps)
    if(props.some(v=>dist(v,p)<v.r+36)||!walkmap.canWalk(p.x/METRE,p.y/METRE,.75)||Dungeons.out(p.x,p.y)){
     free=false;break
    }
   }
   if(free)return bend
  }
  return null
 }
 function lay(q){
  const z=destination(),o=toGame(z),a=Adventure8.state(),start=leg.start
  const angle=Math.atan2(start.z-z.z,start.x-z.x)+(Adventure8.dice(1173)()-.5)*.76
  const n=pointsRequired(q)
  const fixed=Lodge.isolated()
  const props=fixed?(a?.nodes||[]):obstacles(a)
  let best=[],quality=-Infinity,bestBend=null
  for(let k=0;k<30&&n;k++){
   const r=(k<12?.31:k<18?.22:.16)*z.r*METRE*(.87+.135*q.level)
   const arc=angle+(k%2?1:-1)*Math.floor((k+1)/2)*.39,group=[]
   for(let i=0;i<n;i++){
    const b=arc+i*TAU/n,p={x:o.x+r*Math.cos(b),y:o.y+r*Math.sin(b)}
    if(!walkmap.canWalk(p.x/METRE,p.y/METRE,.71))break
    group.push(p)
   }
   if(group.length!==n||q.kind===1&&!clearShot(group[0],group[1],.58))continue
   let gap=320
   for(const p of group)for(const v of props)gap=Math.min(gap,dist(p,v)-v.r)
   const sail=q.kind===1&&!fixed
   const bend=sail&&gap>=36?crossing(group,props):null
   const crowded=!fixed&&(gap<36||sail&&bend==null)
   const score=Math.min(gap,120)-k*4-(crowded?500:0)
   if(score>quality){best=group;quality=score;bestBend=bend}
   if(!crowded&&gap>102&&k<2)break
  }
  q.spots=best
  q.laid=true
  if(!best.length)return
  if(q.kind===1){
   q.boat=loc(best[0])
   if(bestBend!=null)q.bend=bestBend
   else for(const bend of [38,-38,19,-19,0]){
    q.bend=bend
    if([.17,.33,.5,.67,.83].every(f=>{
     const p=course(q,f)
     return walkmap.canWalk(p.x/METRE,p.y/METRE,.75)&&!Dungeons.out(p.x,p.y)
    }))break
   }
  }
  if(q.kind===3){best[0].on=true;q.coal=0}
  stageStats.site18={name:q.name,kind:q.kind,done:false,helpers:0}
  PostRelay.put(q,props)
 }
 const within=(p,t,r)=>dist(p,t)<=r&&clearShot(p,t,.14)
 const hand=a=>a===hero?1:2
 const aboard=(q,players=team())=>players.filter(a=>within(a,q.boat,escort.radius))
 const team=()=>[!Duet.leadDown()&&hero,Duet.actor()].filter(p=>p&&p.hp>0)
 function pulse(q,p,r,coef){
  const color=colours[q.kind]
  effect('nova',p.x,p.y,.48,{r,inner:r*.64,color,landmark:true})
  sparkle(p.x,p.y-27,color,10)
  for(const m of mobs.slice()){
   if(m.hp<=0||dist(m,p)>r||!clearShot(p,m,.1))continue
   m.wet=q.kind===1?2.6:m.wet
   if(m.k!==3){m.stun=Math.max(m.stun,.86);m.wind=m.charge=m.flow=null}
   if(m.post18)interrupt(m)
   hit(m,Math.round((14+wave*4)*coef),color,.15,null,objects[q.kind],{post18:true,from:loc(p)})
  }
 }
 function light(q,p,s){
  p.on=true;p.at=q.age;q.stage++
  stageStats.site18.helpers|=hand(s)
  const color=colours[q.kind]
  sparkle(p.x,p.y-42,color,9)
  if(q.kind===0||q.stage<q.spots.length-(q.kind===3?1:0))sound(q.kind===4?'resonance':'pick',p.x)
  effect('nova',p.x,p.y,.29,{r:72,inner:54,color,lantern:q.kind})
  const count=q.spots.length-(q.kind===3?1:0)
  if(q.stage<count)effect('combo',p.x,p.y-78,.75,{str:q.stage+' / '+count,color,progress18:true})
 }
 function deliver(q,p){
  if(q.done)return
  q.done=true;q.finish=q.age
  const s=stageStats.site18
  s.done=true;s.seconds=+q.age.toFixed(2)
  if(q.kind===0)pulse(q,p,212+q.level*32,1.24+q.level*.25)
  if(q.kind===1||q.kind===3){
   if(!Duet.leadDown()&&hero.hp>0){
    if(hero.shield<18+wave)extendShield(18+wave-hero.shield,Math.max(hero.guard,5))
    else hero.guard=Math.max(hero.guard,5)
   }
   const ally=Duet.actor()
   if(ally?.hp>0)ally.ward=Math.max(ally.ward,5)
   if(q.kind===3){
    for(const a of team()){a.chill=0;a.inv=Math.max(.35,a.inv)}
    if(!Duet.leadDown()&&hero.hp>0)hero.immune=Math.max(hero.immune,3.6)
    if(ally?.hp>0)ally.warm18=Math.max(ally.warm18||0,elapsedFight+3.6)
   }
  }
  if(q.kind===2||q.kind===4){
   for(const skill of skills)skill.cd=Math.max(0,skill.cd-(q.kind===4?2.15:3.4))
   const other=Duet.actor()
   if(other)other.ability=Math.max(0,other.ability-3)
  }
  if(q.kind===4){
   for(const m of mobs)if(m.hp>0&&m.k===3)m.breakUntil=Math.max(m.breakUntil||0,elapsedFight+2.85)
  }
  effect('combo',p.x,p.y-82,.98,{str:results[q.kind],color:colours[q.kind]})
  sound('letter18'+q.kind,p.x)
 }
 function work(q,dt){
  const pts=q.spots,players=team()
  if(!pts.length||q.done)return
  const use=(p,d)=>players.find(a=>within(a,p,d))
  if(q.kind===0){
   const p=pts[0],a=use(p,reach(q,p))
   if(!p.on&&a)light(q,p,a)
   if(p.on&&q.age-p.at>.62)deliver(q,p)
  }else if(q.kind===1){
   const a=aboard(q,players)
   if(!a.length)return
   for(const b of a)stageStats.site18.helpers|=b===hero?1:2
   const old=q.lit
   q.lit=Math.min(1,old+dt*(a.length===2?escort.pair:1)/(escort.seconds+q.level*escort.extra))
   q.boat=course(q,q.lit)
   if(Math.floor(q.lit*3)>Math.floor(old*3))pulse(q,q.boat,154,.43)
   if(q.lit>=1)deliver(q,q.boat)
  }else if(q.kind===2){
   for(const p of pts)if(!p.on){
    const a=use(p,reach(q,p))
    if(!a)continue
    light(q,p,a);pulse(q,p,148,.54)
    if(q.stage===pts.length)deliver(q,p)
   }
  }else if(q.kind===3){
   q.coal&=players.reduce((n,a)=>n|hand(a),0)
   for(const a of players){
    const id=hand(a)
    if(q.coal&id)continue
    // A companion can pass a flame, but never across solid cover.
    if(pts.some(p=>p.on&&within(a,p,reach(q,p)))||players.some(b=>b!==a&&(q.coal&hand(b))&&within(a,b,75))){
     q.coal|=id;stageStats.site18.helpers|=id
     sparkle(a.x,a.y-48,'#ffbf3f',8);sound('pick',a.x)
    }
   }
   for(const p of pts)if(!p.on){
    const a=players.find(b=>(q.coal&hand(b))&&within(b,p,reach(q,p)))
    if(!a)continue
    light(q,p,a);pulse(q,p,170,.73)
    if(q.stage===pts.length-1)deliver(q,p)
   }
  }else if(q.kind===4){
   for(const p of pts)if(!p.on){
    const a=players.find(b=>(b===hero?anim.id==='C08':b.roll>0)&&within(b,p,reach(q,p)))
    if(!a)continue
    light(q,p,a);pulse(q,p,194,.87)
    if(q.stage===pts.length)deliver(q,p)
   }
  }
 }
 // A regional keeper takes one ordinary enemy's place. Its single interruptible
 // wind-up never competes with the pursuit carrier, the tutorial or a boss.
 function interrupt(m){
  if(!m.post18||m.post18.cast<=0)return
  m.post18.cast=0;m.post18.next=4.6;m.stun=Math.max(m.stun,.67)
  stageStats.broke18=(stageStats.broke18||0)+1
  effect('nova',m.x,m.y,.28,{r:74,inner:48,color:'#fff3a2'})
  sound('stagger',m.x)
 }
 function strike(m,event){
  if(m.post18?.cast>0&&(event?.heavy||event?.post18||m.stun>.22||m.frozen>0))interrupt(m)
 }
 // The keeper can change targets before release. Preview the very same
 // choice. Array.filter produces a new array so sorting cannot affect hits.
 function wardTarget(m){
  return mobs.filter(o=>o!==m&&o.hp>0&&o.k!==3&&!o.carrier&&dist(m,o)<275).sort((e,f)=>e.hp/e.max-f.hp/f.max)[0]
 }
 function invoke(m,c){
  const a=m.post18,x=m.x,y=m.y,ink=colours[c]
  if(c===0||c===2){
   const best=wardTarget(m)
   if(!best)return
   if(c===0)best.cover18=elapsedFight+2.7
   else best.hp=Math.min(best.max,best.hp+Math.ceil(best.max*.18))
   effect('bolt',x,y-42,.36,{tx:best.x,ty:best.y-40,color:ink})
   effect('nova',best.x,best.y,.5,{r:69,inner:43,color:ink})
   return
  }
  const [el,tone,rim,color]=c===1?['surf','#006d97','#d6ffff','#42dff8']:c===3?['ice','#1163d6','#ccffff','#5ac8ff']:['bolt','#6736c4','#f2ffff','#9ac4ff']
  const mark=(p,r,t,opt={})=>hazards.push({...p,m,el,tone,rim,color,life:t,t:0,r,inner:0,damage:Math.min(19,8+wave),ice:c===3,...opt})
  if(c===1)mark({x,y},187,.97,{inner:86})
  if(c===3)mark(a.pos,38,1,{start:{x,y},end:a.pos})
  if(c===4)for(let i=-1;i<2;i++)mark({x:a.pos.x+i*97*a.dir.x,y:a.pos.y+i*97*a.dir.y},53,.84+i*.14)
  sound(c===3?'glacial':'pulseAlert',m.x)
 }
 function guard(q,dt){
  if(!q.warden||stageStats.pursuit?.go||q.age<.48)return
  if(!q.given){
   const m=mobs.find(o=>o.hp>0&&o.k!==3&&!o.greeter&&!o.crystal&&!o.preview&&!o.carrier&&!o.step16&&!o.elite)
   if(!m)return
   m.post18={born:q.age,cast:0,next:.7}
   q.given=m.uid;stageStats.enemy18=q.c
  }
  const m=mobs.find(o=>o.uid===q.given&&o.hp>0&&o.post18)
  if(!m)return
  const a=m.post18
  if(a.cast>0){
   if(m.stun>.15||m.frozen>0||m.charge)return interrupt(m)
   if((a.cast-=dt)<=0){invoke(m,q.c);a.next=5.1}
   return
  }
  if(m.wind||m.draw||m.charge||m.frozen>0||m.stun>0||m.chant>0||(a.next-=dt)>0)return
  const target=Duet.aim(m)
  a.cast=1.25;a.pos=loc(target);a.dir=direction(target.x-m.x,target.y-m.y)
  if(!a.dir.x&&!a.dir.y)a.dir.x=1
  m.cool=Math.max(m.cool,1.6);m.cast=Math.max(m.cast,1.55)
  effect('nova',m.x,m.y,.54,{r:74,inner:60,color:colours[q.c]})
 }
 // Optional for the pilot as for a player. A failed approach must never
 // occupy the steering input indefinitely. Avoid danger and finish a fight
 // first if wounded. Leave a travelling companion to tend their own boat.
 function suggest(){
  const q=leg?.post18
  const s=present(q)
  if(s&&hero.hp>hero.max*.33&&!Duet.leadDown()&&hero.dash<=0&&!hero.ray&&!hero.trace&&anim.id!=='C08'&&
     q.age-s.at>.24&&s.at+s.life-q.age>.38&&dist(hero,s)<211&&clearShot(hero,s,.27)){
   return {toward:direction(s.x-hero.x,s.y-hero.y),roll:dist(hero,s)<155}
  }
  if(!q?.laid||q.done||!leg.active||!q.spots.length||q.age>11.5||q.age<.38||
     hero.hp<.46*hero.max||hero.ray||Duet.leadDown()||hero.trace||anim.id==='C08')return null
  const c=q.kind
  if(c===1&&Duet.actor()?.hp>0&&within(Duet.actor(),q.boat,100))return null
  const points=q.boat?[q.boat]:q.spots.filter(p=>c===3&&!(q.coal&1)?p.on:!p.on)
  const site=points.sort((a,b)=>dist(a,hero)-dist(b,hero)).find(p=>clearShot(hero,p,.23)&&!hazards.some(h=>h.life-h.t<.45&&exposed(p,h)))
  if(!site)return null
  const d=dist(site,hero)
  if(c===4&&hero.dash>0&&d<123||d>680)return null
  const toward=direction(site.x-hero.x,site.y-hero.y)
  return {toward:d>37?toward:null,roll:c===4&&d<166&&hero.dash<=0}
 }
 // The chapter's final delivery earns one chance to practise the whale's
 // return dodge. Put it on an actual attack, within one roll of the target.
 // With no clean approach we let a later cast offer the same opportunity.
 function offer(m,origin,from){
  const q=leg?.post18
  if(!q?.done||q.seal18||q.c<1||q.kind!==q.c||q.age-q.finish<.5||!live()||Lodge.isolated()||
     run.return18!=null||run.tour18||journey.route.mode===2||wave!==Dungeons.size()||m.hp>=m.max*counter.fraction)return
  const cast=hazards.slice(from).filter(h=>h.m===m)
  if(!cast.length)return
  const aim=Math.atan2(origin.y-m.y,origin.x-m.x),points=[]
  for(let i=0;i<24;i++){
   const a=aim+(i%2?1:-1)*Math.ceil(i/2)*TAU/24
   for(const r of [142,116,160]){
    const p={x:origin.x+r*Math.cos(a),y:origin.y+r*Math.sin(a)}
    if(dist(m,p)<112||!cast.some(h=>h.life>=1.25&&exposed(p,h)))continue
    if(Dungeons.out(p.x,p.y)||!walkmap.canWalk(p.x/METRE,p.y/METRE,.58)||!clearShot(origin,p,.24))continue
    const free=Math.min(dist(p,m)-112,...q.spots.map(s=>dist(s,p)-93))
    // Prefer a mark with time to react and room to see the letter.
    const life=Math.min(counter.window,...cast.filter(h=>exposed(p,h)).map(h=>h.life))
    if(life<1.25)continue
    points.push({p,life,score:Math.min(70,free)+life*63-Math.abs(r-142)})
   }
  }
  const best=points.sort((a,b)=>b.score-a.score)[0]
  if(!best)return
  for(const h of cast)h.seal18=m.castCount
  q.seal18={...best.p,at:q.age,life:best.life,cast:m.castCount,boss:m.uid}
 }
 const matches=(s,h)=>h.m?.uid===s.boss&&h.seal18===s.cast
 function present(q){
  const s=q?.seal18
  if(!s||s.sent!=null||q.age>=s.at+s.life)return null
  return hazards.some(h=>matches(s,h)&&h.m.hp>0&&h.t<h.life&&exposed(s,h))?s:null
 }
 function reply(q){
  const s=present(q)
  if(!s||q.age-s.at<.12)return
  const sender=team().find(p=>(p===hero?anim.id==='C08':p.roll>0)&&within(p,s,counter.radius))
  const m=mobs.find(m=>m.uid===s.boss&&m.hp>0)
  if(!sender||!m)return
  s.sent=q.age;s.by=hand(sender);s.to=loc(m)
  hazards=hazards.filter(h=>!matches(s,h))
  m.chant=0;m.stun=Math.max(.8,m.stun)
  m.cast=Math.max(m.cast,1.85)
  m.sprint=Math.max(m.sprint,1.64)
  m.breakUntil=Math.max(m.breakUntil||0,elapsedFight+counter.opening)
  effect('nova',s.x,s.y,.31,{r:101,inner:70,color:colours[q.c]})
  effect('combo',m.x,m.y-142,.84,{str:'回信！',color:'#ffef9c'})
  sound('postmark',s.x)
 }
 function validSeal(v,base,q,r,point){
  const s=q?.seal18,marked=v.hazards.filter(h=>h?.seal18!=null)
  if(!s)return !marked.length
  if(!q.done||q.c<1||q.c!==q.kind||base.wave!==r.size||r.mode===2||v.run.tour18||v.run.return18!=null||
    !point(s)||!Number.isInteger(s.boss)||s.boss<1||!Number.isInteger(s.cast)||s.cast<1||
    !Number.isFinite(s.at)||s.at<q.finish||s.at>q.age||!Number.isFinite(s.life)||s.life<1.25||s.life>counter.window)return false
  if(s.sent!=null)return Number.isFinite(s.sent)&&s.sent>=s.at&&s.sent<=q.age&&s.sent<s.at+s.life&&
   [1,2].includes(s.by)&&point(s.to)&&!marked.length
  return s.by==null&&s.to==null&&marked.every(h=>matches(s,h)&&h.m.k===3&&v.mobs.includes(h.m)&&
   Number.isFinite(h.t)&&h.t>=0&&Number.isFinite(h.life)&&h.life>0&&h.t<h.life)
 }
 function step(dt){
  const q=leg?.post18
  if(!q||phase!=='fight'||!leg.active||!live())return
  q.age+=dt
  if(!q.laid)lay(q)
  if(q.relay&&q.relay.sent==null)PostRelay.step(q,team())
  work(q,dt);guard(q,dt)
  if(q.seal18)reply(q)
 }
 // Measure exposure from the first visit to the object, never the arena clock.
 // Presentation-only state cannot change the save, simulation or random stream.
 const cues=new WeakMap()
 function cue(q,message){
  const key=[q.stage,q.coal,message].join('/')
  let s=cues.get(q)
  if(!s||key!==s.key||q.age-s.last>3){
   s={key,start:q.age,last:q.age};cues.set(q,s)
  }
  s.last=q.age
  return bound((3.45-q.age+s.start)*3,0,1)
 }
 function needed(q,p,a){
  if(q.kind===3&&!(q.coal&hand(a)))return !!p.on
  return !p.on
 }
 // Leave a gap in the seal where the nearest living traveller arrives.
 // The folded corner points *through* the letter, without promising safety.
 // Only the paper moves. The fold, its roll radius and the actual
 // destination always use the original point. Use projected shoulders
 // to clear a taller traveller as well as two players on a ramp.
 const margins=new WeakMap()
 function paper(p,base=.83,w=world3D){
  const x=p.x/METRE,z=p.y/METRE
  const a=w.project(x,z,base),u=w.units
  const players=team().map(q=>w.project(q.x/METRE,q.y/METRE,1))
  const gap=(dx,dy)=>players.reduce((d,v)=>Math.min(d,
   Math.hypot((v.x-a.x)/u-dx,((v.y-a.y)/u+dy)*.93)),10)
  const move=bound((1.87-gap(0,0))/1.16,0,1)
  const amount=move*move*(3-2*move)
  if(!move)margins.delete(p)
  // Keep the first free shoulder while the other player crosses the
  // screen. If someone steps *into* that space, prefer the opposite
  // edge. When both sides are occupied there is room above the fold.
  let side=margins.get(p)
  const offset=s=>{
   if(s===0)return [0,1.54*Math.sqrt(amount)]
   if(Math.abs(s)===1)return [1.40*s*amount,.49*amount]
   // Shoulders on either side with a clear space in the middle.
   return [.96*Math.sign(s)*amount,-.6*Math.sqrt(amount)]
  }
  const free=s=>gap(...offset(s))
  if(move&&(side==null||free(side)<1.08)){
   const score=s=>{
    const [dx,dy]=offset(s)
    const open=free(s)
    const margin=(600*(w.slice||1)-Math.abs(a.x-600+dx*u))/u
    let room=open
    for(const m of w.state?.actors||[]){
     if(Math.abs(m.x-x)>5||Math.abs(m.z-z)>5)continue
     const b=w.project(m.x,m.z,(m.flying||0)+m.scale*(m.whale18?1.2:.73))
     room=Math.min(room,Math.hypot((a.x-b.x)/u+dx,(a.y-b.y)/u-dy)-m.scale*(m.whale18?.66:.25))
    }
    return Math.min(room,margin)+Math.min(open,1.25)*3-4*Math.max(0,.69-margin)
   }
   let next=score(1)>=score(-1)?1:-1
   if(players.length>1&&free(next)<1.14){
    for(const pick of [-next,0,-2,2]){
     if(pick===0&&a.y<u*2.18)continue
     if(free(pick)>free(next)+.04)next=pick
    }
   }
   // Do not oscillate over vertices on a ramp. Repeated paints for
   // the relay and the local HUD resolve to the same shoulder.
   if(side==null||free(next)>free(side)+.11||free(side)<.72)side=next
   margins.set(p,side)
  }
  const [dx,up]=move?offset(side):[0,0],dy=up/w.cs
  const h=w.data.height(x,z)+base+dy
  const caption=w.project(x+dx,z,.998+h,0)
  for(const v of players)if(Math.abs(caption.x-v.x)<.83*u+56&&Math.abs(caption.y-v.y)<1.24*u){
   const below=w.project(x+dx,z,h-.72,0).y+11
   caption.y=below<592&&below>v.y+1.23*u?below:Math.min(caption.y,v.y-1.27*u-13)
  }
  // Offset along the orthographic ray, never across the floor. The seal
  // projects to exactly the same spot, even behind the postman's pack.
  // Keep a lowered letter out of the ground, even on a steep bank.
  let pull=dy<0?-dy/w.sn:0
  for(const m of w.state?.actors||[]){
   const d=Math.hypot(m.x-x-dx,m.z-z)
   if(d<3.76&&m.z>z-2)pull=Math.max(pull,Math.min(1,3.76-d)*(m.whale18?5.87:3.71))
  }
  return {x:x+dx,z:z+w.cs*pull,h:h+w.sn*pull,caption,amount}
 }
 function fold(p,t,life,show,enabled=true){
  const w=world3D,u=w.project(p.x/METRE,p.y/METRE,.045)
  const sender=team().sort((a,b)=>dist(p,a)-dist(p,b))[0]
  const angle=sender?Math.atan2(p.y-sender.y,p.x-sender.x):0
  const left=bound(1-t/life,0,1)
  const r=w.units*counter.radius/METRE
  const k=bound(r/63,.72,1.05)
  const lift=SpellStage.moving()?Math.sin(PI*bound(t/.34,0,1)):0
  ctx.save();ctx.translate(u.x,u.y);ctx.scale(1,w.sn);ctx.rotate(angle)
  ctx.lineJoin='round';ctx.lineCap='round'
  const arc=(ink,n,frac)=>{
   const a=PI+.41
   ctx.beginPath();ctx.arc(0,0,r,a,a+(TAU-.82)*frac)
   ctx.lineWidth=n*k;ctx.strokeStyle=ink;ctx.stroke()
  }
  arc('#214949ce',5,1)
  arc(enabled?'#ffe18c':'#fff8ceb0',2.5,left)
  ctx.translate(-r+lift*5*k,0);ctx.scale(k,k)
  ctx.beginPath();ctx.moveTo(-7,-12);ctx.lineTo(12,0)
  ctx.lineTo(-7,12);ctx.lineTo(-3,0);ctx.closePath()
  ctx.lineWidth=4;ctx.strokeStyle='#5f351a';ctx.stroke()
  ctx.fillStyle='#fff8d7';ctx.fill()
  ctx.beginPath();ctx.moveTo(-3,0);ctx.lineTo(12,0);ctx.lineTo(-7,12);ctx.closePath()
  ctx.fillStyle='#e9a345';ctx.fill();ctx.restore()
  const b=paper(p).caption
  if(show&&prefs.tips&&t<life-.19&&b.y>70&&b.y<614&&Math.abs(b.x-600)<600*(w.slice||1)-59)
   label(ctx,'翻滾回信',b.x,b.y,17,'#fffbdb','#193148',4)
 }
 function draw(){
  const q=leg?.post18
  if(!q||!q.laid||phase!=='fight'||!leg.active||modal||clearing)return
  const s=world3D.units/METRE
  ctx.save()
  ctx.lineCap='round'
  const pos=(p,y=0)=>world3D.project(p.x/METRE,p.y/METRE,y)
  function ring(p,d,color,frac=1,width=2.3,split=false){
   const b=pos(p,.045)
   ctx.strokeStyle=color;ctx.lineWidth=width
   if(split){
    for(let i=0;i<2;i++){
     ctx.beginPath()
     ctx.ellipse(b.x,b.y,d*s,d*s*world3D.sn,0,i*PI-1.089,i*PI+1.089)
     ctx.stroke()
    }
   }else{
    ctx.beginPath();ctx.ellipse(b.x,b.y,d*s,d*s*world3D.sn,0,-PI*.5,TAU*frac-PI*.5);ctx.stroke()
   }
  }
  const m=mobs.find(p=>p.hp>0&&p.uid===q.given&&p.post18?.cast>0)
  if(m){
   ring(m,47,'#ffe0aa',1-m.post18.cast/1.25)
   const b=pos(m,2.3)
   if(prefs.tips&&(!prefs.minimal||!profile.visits18||!hazards.length))label(ctx,'重擊打斷',b.x,b.y,16,'#fff8c1','#532716',4)
  }
  if(q.relay)PostRelay.draw(q,pos,ring,m)
  const seal=present(q)
  if(seal)fold(seal,q.age-seal.at,seal.life,!prefs.minimal||!(profile.visits18&1<<q.c))
  if(!q.done&&q.spots.length){
   const players=team(),c=q.kind
   let nearest=null,score=Infinity,actor=null
   for(const p of q.boat?[q.boat]:q.spots){
    let d=Infinity
    for(const a of players){
     if(!needed(q,p,a))continue
     const r=dist(a,p)
     if(r<score){nearest=p;score=r;actor=a}
     d=Math.min(d,r)
    }
    if(c===1){
     // The escort radius follows the boat. A warm rim asks for company,
     // a moving wake and a blue rim confirm either traveller is in range.
     const sailing=aboard(q,players).length>0
     ring(p,escort.radius,sailing?'#056b8599':'#87572f77',1,4.3,true)
     ring(p,escort.radius,sailing?'#97fcff':'#fff4b6dd',1,1.9,true)
     if(!prefs.minimal&&q.lit)ring(p,escort.radius,'#fffceb',q.lit,3.6)
     if(sailing){
      const rear=course(q,q.lit-.05),a=Math.atan2(rear.y-p.y,rear.x-p.x)
      const wake=prefs.motion?(q.lit*10)%1:.5
      const u=pos(p,.14)
      for(let i=0;i<2;i++){
       const r=(36+17*(i+wake))*s
       ctx.strokeStyle=i?'#f3ffff92':'#f3ffffe0';ctx.lineWidth=(i?2:3)*Math.min(1,s)
       ctx.beginPath();ctx.ellipse(u.x,u.y,r,r*world3D.sn,0,a-.57,a+.57);ctx.stroke()
      }
     }
    }
    else if(d<211&&!hazards.some(h=>exposed(p,h)))ring(p,reach(q,p),'#ffffb4ac',1,1.75,true)
   }
   const newHere=!((profile.visits18||0)&1<<c)
   if(nearest&&!m&&!Postwhale.active()&&score<245&&q.age>.3&&prefs.tips&&(newHere||!prefs.minimal)){
    const b=pos(nearest,c===4?2.19:1.89)
    if(b.y>72&&b.y<620&&b.x>57&&b.x<1143){
     const taking=c===3&&!(q.coal&hand(actor))
     const msg=taking?'走近取火':c===1&&q.lit>0&&score>escort.radius?'回到水紋內':gestures[c]
     const a=cue(q,msg)
     if(a>0){
      ctx.globalAlpha=a
      label(ctx,msg,b.x,b.y,17,'#fffbe6','#453022',4)
     }
    }
   }
  }
  ctx.restore()
 }
 function checkpoint(v,base){
  const q=v.leg.post18,site=v.stageStats.site18
  if(!Postwhale.valid(v,base)||!Borrow.valid(v.run)||JSON.stringify(base.run.borrow18)!==JSON.stringify(v.run.borrow18))return false
  if(v.run.return18!==base.run.return18||(v.run.postCount18||0)!==(base.run.postCount18||0))return false
  if(v.run.tour18&&!Longway.valid({run:v.run,journey:v.route,wave:base.wave,phase:'fight'}))return false
  if(!!v.run.tour18!==!!base.run.tour18||v.route.chapter!==base.journey.chapter)return false
  if(!q)return !site&&!v.hazards.some(h=>h?.seal18!=null)
  const c=v.route.chapter,r=Dungeons.restore(c,v.route.route)
  const a=v.run.return18!=null?returnSite(c,r,base.wave,v.route.seed):plan(c,r,base.wave)
  if(!a||q.c!==c||q.kind!==a[0]||q.level!==a[1]||q.warden!==!!a[2]||!Array.isArray(q.spots)||q.spots.length>3)return false
  const finite=(n,b)=>Number.isFinite(n)&&n>=0&&n<=b
  const point=p=>p&&finite(p.x,200*METRE)&&finite(p.y,180*METRE)
  if(!finite(q.age,1e7)||!finite(q.lit,1)||!Number.isInteger(q.stage)||q.stage<0||q.stage>q.spots.length||
     q.spots.some(p=>!point(p)||p.at!=null&&!finite(p.at,q.age)))return false
  if(!PostRelay.valid(v,base,q,point)||!validSeal(v,base,q,r,point))return false
  if(q.name!==a[3]||typeof q.done!=='boolean'||q.laid!=null&&q.laid!==true)return false
  if(!q.spots.length){
   // A save on the road, a quiet clearing, or an unusable patch has no station.
   if(site||q.stage||q.done||q.boat||q.coal||q.lit||q.relay)return false
  }else{
   if(!q.laid||!site||site.kind!==q.kind||site.name!==q.name||q.done!==site.done||
      q.done&&!finite(q.finish,q.age)||!Number.isInteger(site.helpers)||!finite(site.helpers,3)||
      q.spots.length!==pointsRequired(q))return false
   const hearth=q.kind===3
   if(hearth&&(!q.spots[0].on||!Number.isInteger(q.coal)||!finite(q.coal,3)))return false
   if(!hearth&&q.coal)return false
   if(q.kind===1){
    if(!point(q.boat)||q.stage||q.done!==(q.lit===1)||q.spots.some(p=>p.on)||
       dist(q.spots[0],q.spots[1])<METRE||![undefined,0,19,-19,38,-38].includes(q.bend)||
       dist(q.boat,course(q,q.lit))>.1)return false
   }else{
    const targets=hearth?q.spots.slice(1):q.spots
    const lit=targets.filter(p=>p.on)
    if(q.boat||q.lit||lit.length!==q.stage||lit.some(p=>!finite(p.at,q.age))||
       (q.kind===0?q.done&&!q.stage:q.done!==(q.stage===targets.length)))return false
   }
  }
  return v.mobs.every(m=>{
   const e=m.post18
   return !e||m.uid===q.given&&Number.isFinite(e.cast)&&Number.isFinite(e.next)&&
    (!(e.cast>0)||point(e.pos)&&e.dir&&Number.isFinite(e.dir.x+e.dir.y))
  })
 }
 function settle(won){
  const q=leg?.post18
  if(!q||!live())return
  if(run.return18!=null){
   // A return never grants another chapter clear, stamp or boss item.
   // Only bank an optional delivery once the entire clearing is safe.
   profile.returnBest18=Math.max(profile.returnBest18||0,wave-Dungeons.size())
   if(q.done&&++run.return18%3===0){
    profile.amber=(profile.amber||0)+1
    report.returnGift18=true
    say('回程送達 '+run.return18+' 封 · 琥珀 +1')
   }
   return
  }
  if(q.done){
   run.postCount18=(run.postCount18||0)+1
   if(Lodge.isolated())return
   profile.visits18=(profile.visits18||0)|1<<q.kind
   const i=chapterPost(q.c,journey.route,wave)
   if(i>=0){
    profile.post18??=[0,0,0,0,0]
    if(!(profile.post18[q.c]&1<<i))report.stamp18={c:q.c,stop:i}
    profile.post18[q.c]|=1<<i
   }
  }
  if(won&&journey.route.mode===0){
   report.home18=q.c
   report.first18=!(profile.completed&1<<q.c)
  }
 }
 return {escort,reach,counter,stops,layouts,aboard,wardTarget,objects,gestures,directions,routeTo,chapterPost,returnSite,masks,uniform,record,collected,course,plan,prepare,offer,present,paper,fold,step,suggest,draw,strike,settle,checkpoint}
})()
