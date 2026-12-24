'use strict'
// A technique replaces one mastery volley. Main attacks, skill links and
// character traits keep their original timing. Enemies, the pack and the
// practice targets ask the same resolver, including portal adjacency.
const Techniques=(()=>{
 const enabled=()=>run?.rules15===1&&(!lab||!!lab.practice)&&!trial
 const book={
  sword:['S01','反擊盾鋒','準時格擋後，下一劍沿直線破陣'],
  lance:['S01','交叉槍陣','蓄力放手，左右兩槍交錯'],
  buckler:['S07','歸盾壁','橫移接盾，擋下一次遠攻'],
  axe:['S07','血痕裂地','蓄力收割剩餘流血，劈出地裂'],
  maul:['S05','回山震','蓄力敲向牆壁，震波折向近敵'],
  fist:['S03','寸勁','連拳留印，重擊沿拳路引爆地印'],
  wand:['S05','聚星爆','渦心開啟時，兩側爆破向內收攏'],
  orb:['S06','迴路','移動拉出電線，截住追兵'],
  codex:['S05','曳雷','移動拖出第二道落雷'],
  longbow:['S01','分叉箭','先射前排，箭從敵人身上分開'],
  shortbow:['S04','踏風連射','沿剛跑過的弧線依次出箭'],
  crossbow:['S03','穿陣爆矢','穿過首敵，碰到第二人或瞄準點爆開'],
  daggers:['S07','回身影刃','翻滾後回斬，與起點殘影夾擊'],
  stars:['S07','追毒鏢','打中帶毒敵人，折向另一名敵人'],
  crescent:['S07','離身收割','向外擲鐮，回程在起點收割']
 }
 function resolve(bag=inventory,k=job,stance=run?.stance||0){
  const id=discipline(k,stance).id,hand=handPiece(bag,k,stance)
  const [gem,title,tip]=book[id]
  const base={id,hand:hand?.uid,gem,form:'base',title:evolution[id][0],tip:discipline(k,stance).desc}
  if(!enabled()||!hand)return base
  if(equippedCut('T11',bag))
   return {...base,form:'moon',title:'弦月',tip:'弦月優先，保留基本追擊'}
  const socket=bag.find(i=>i.id===gem&&!i.extra&&!i.combo&&edge(i,hand)&&!bag.some(g=>supports(i,g,bag)))
  if(socket&&(id!=='wand'||active('G20',bag)))return {...base,form:'edge',title,tip,from:socket.uid}
  if(run?.rules16===1&&direct16.some(r=>r.stance===id&&r.out===hand.id)){
   const [name,action]={
    fist:['拳路引爆','連拳留印，側移重拳引爆最近三個落點'],
    orb:['逆流回收','移動拉線，下一次蓄力沿原路收回'],
    shortbow:[title,tip]
   }[id]
   return {...base,form:'forged',title:name,tip:action,from:hand.uid}
  }
  if(id==='longbow'){
   if(hand.id==='W25')return {...base,form:'wing',title:'蓄力展翼',tip:'蓄力貫穿，在前排身後展翼'}
   const second=bag.find(i=>i.id==='W26'&&edge(i,hand))
   if(second)return {...base,form:'pair',title:'走射兩拍',tip:'移動時第三擊能轉向補射',from:second.uid}
  }
  return base
 }
 function begin(){
  hero.steps15=null
  if(!enabled())return
  const plan=resolve()
  hero.steps15={plan,last:loc(hero),path:[],distinct:[],trapped:[],queue:[]}
  stageStats.technique={id:plan.id,form:plan.form,name:plan.title,attempts:0,casts:0,hits:0,
   targets:0,damage:0,overkill:0,walk:0,first:null,range:0,blocked:0,rooted:0,flanks:0,exposed:0,caught:0,spent:0,standardHits:0,standardDamage:0}
 }
 function track(dt){
  const t=stageStats.technique,h=hero.steps15
  if(!t||!h)return
  if(h.queue.length){
   const due=h.queue.filter(j=>j.at<=elapsedFight)
   if(due.length){
    h.queue=h.queue.filter(j=>j.at>elapsedFight)
    for(const j of due)dispatch(j)
   }
  }
  if(h.plan.id==='axe'&&h.plan.form==='edge'){
   for(const m of mobs){
    if(!m.bleed15?.length||m.hp<=0)continue
    while(m.bleed15.length&&m.bleed15[0].at<=elapsedFight){
     hit(m,m.bleed15.shift().power,'#ff8a51',0,null,'赤焰')
    }
   }
  }
  // Finish the same combo after a small foe falls. The imprint stays at
  // the last point of contact for the remainder of its original lifetime.
  if(h.mark?.m.hp<=0)h.mark.m=loc(h.mark.m)
  if(h.mark&&(h.mark.end<elapsedFight||dist(hero,h.mark.m)>207))h.mark=null
  const step=dist(hero,h.last)
  if(step>0){
   t.walk+=step;h.last=loc(hero)
   if(!h.path.length||dist(hero,h.path.at(-1))>=12)h.path.push({...h.last,at:elapsedFight})
  }
  while(h.path.length&&(h.path.length>10||elapsedFight-h.path[0].at>.42))h.path.shift()
  const target=mobs.find(m=>m.hp>0&&dist(hero,m)<=170)
  if(leg.active&&mobs.length&&!target)t.range+=dt
  if(target&&h.wasOutside)t.flanks++
  h.wasOutside=!target
 }
 // Target history belongs to the field snapshot only. The last 20 reports
 // contain aggregate values and the first observed impact time.
 function credit(e,m,damage,overkill){
  const t=stageStats.technique,h=hero.steps15
  if(!t||!h||!e?.art||damage<=0)return
  if(!e.chimed){
   e.chimed=true
   if(!h.toneAt||elapsedFight>=h.toneAt){sound('focus',m.x);h.toneAt=elapsedFight+.28}
  }
  if(t.first==null)t.first=elapsedFight
  if(!h.distinct.includes(m.uid)){h.distinct.push(m.uid);t.targets++}
  t.hits++;t.damage+=damage;t.overkill+=Math.max(0,overkill)
 }
 function root(m){
  const h=hero.steps15
  if(!h||h.trapped.includes(m.uid))return
  h.trapped.push(m.uid);stageStats.technique.rooted++
 }
 function event(e,plan,from=e.from){
  return {key:plan.title,type:e.type,art:true,main:false,suppress:true,
   color:e.color,from:loc(from),targets:new Set(),chill:0}
 }
 function prepare(e,d,power,n,plan){
  const q=flourishShape(e.type,n,e.third||e.charge||n>=10&&e.second)
  return {f:event(e,plan),d:loc(d),range:d.range||300,n,ring:q.ring,
   reach:q.reach,value:power*(q.ring?.34:.26),count:q.count,pierce:q.pierce,returns:q.returns}
 }
 // Ground sight, camp rehearsal and combat share one fan. A fork only
 // exists after contact. A changed aim cannot replace the original heading.
 function fan(d,{ring,count,reach,wing},emit){
  const wide=wing?.78:.52,volley=ring?count:wing?4:2
  for(let j=0;j<volley;j++){
   const angle=ring?TAU*j/volley:wide*(2*j/(volley-1)-1)
   emit(turned(d,angle),reach*(wing?.85:.75))
  }
 }
 function split(c,from,first){
  const {f,n,d,value,pierce,returns}=c
  f.from=loc(from);f.targets.add(first)
  stageStats.technique.casts++
  fan(d,c,(v,max)=>dart(f,v,value,'longbow',{length:max,speed:930,
    pierce:!!c.wing||pierce,returns,radius:returns&&n>=8?30:24}))
 }
 function onHit(m,e,s,damage,overkill){
  if(!stageStats.technique)return
  const h=hero.steps15,t=stageStats.technique
  if(s?.i?.id==='G22'&&s.p>=3&&t.firstSkill==null)t.firstSkill=elapsedFight
  if(e?.suppress&&!e.art&&damage>0){
   t.standardHits++;t.standardDamage+=damage
   if(t.firstStandard==null)t.firstStandard=elapsedFight
  }
  credit(e,m,damage,overkill)
  if(m.order16==='column'&&m.draw&&e?.art&&e.type==='sword'&&damage>0){
   m.draw=null;m.cast=Math.max(1.42,m.cast);t.interrupt16=(t.interrupt16||0)+1
  }
  if(!e?.main||e.copy||damage<=0)return
  if(e.mark15&&!e.marked15&&h){
   e.marked15=true;h.mark={m,end:elapsedFight+2.1}
   if(h.plan.form==='forged'&&h.plan.id==='fist'){
    h.marks16=[...(h.marks16||[]).filter(q=>q.end>elapsedFight),{...loc(m),end:elapsedFight+2.1}].slice(-3)
   }
   sparkle(m.x,m.y-43,'#ffce60',5)
  }
  const c=e.follow15
  if(!c||c.fired)return
  c.fired=true
  if(e.type==='longbow')split(c,m,m.uid)
  else contact(m,e,c,h)
 }
 // The two shots share a single Set through the whole sequence. Collision
 // with one enemy by both shots can never earn two mastery hits.
 function volley(e,d,power,n){
  const h=hero.steps15,t=stageStats.technique
  if(!enabled()||!h||!t||!e.main||e.copy)return standard(e,d,power,n)
  const plan=h.plan
  if(plan.id!==e.type||plan.form==='base'||hero.moon)return standard(e,d,power,n)
  t.attempts++
  const c=prepare(e,d,power,n,plan)
  if(plan.form==='edge'&&e.type==='longbow'||plan.form==='wing'&&e.charge){
   c.wing=plan.form==='wing'
   e.follow15=c
   return
  }
  if(plan.form==='pair'&&e.third&&h.path.length>=2){
   t.casts++
   const fire=(a,j)=>dart(c.f,turned(a,c.ring?TAU*j/c.count:j?.37:-.37),
    c.value,'longbow',{length:c.reach,pierce:c.pierce,returns:c.returns,radius:24})
   for(let j=0;j<c.count;j+=2)fire(d,j)
   defer('pair',.16,c)
   return
  }
  if(!['edge','forged'].includes(plan.form)||!alternate(e,c,h,d))standard(e,d,power,n)
 }

 // Delayed actions are data. FieldTools saves the same shared target set
 // for all children, including an arrow released on either side of a reload.
 function defer(action,dt,c,params={}){
  hero.steps15.queue.push({at:elapsedFight+dt,action,c,...params})
 }
 const toward=(a,b)=>direction(b.x-a.x,b.y-a.y,dist(a,b))
 function line(c,p,q,width,lift=0){
  const f=c.f
  effect('streak',p.x,p.y,.22,{tx:q.x,ty:q.y,color:f.color})
  for(const m of nearest(p)){
   if(f.targets.has(m.uid)||along(m,p,q)>width+(m.k===3?16:0)||!clearShot(p,m,.12))continue
   attackTouch(f,m,c.value)
   if(lift)shove(m,p,lift,.1)
  }
 }
 function crossingLine(c,origin,sign){
  const dx=-c.d.y*sign,dy=c.d.x*sign
  const a=castSpot(origin,{x:dx,y:dy},99)
  const b=castSpot(origin,{x:-dx,y:-dy},99)
  const end=castSpot(b,c.d,c.reach)
  return [a,castSpot(a,toward(a,end),dist(a,end))]
 }
 function recoil(c,origin,sign){
  line(c,...crossingLine(c,origin,sign),c.ring?51:31,12)
 }
 function fault(c){
  const p=c.f.from,r=c.reach*(c.ring?1.6:1.28)
  let q=castSpot(p,c.d,r)
  const stone=Adventure8.state()?.nodes?.filter(o=>!o.gone&&(o.low||[0,3].includes(journey.chapter))&&along(o,p,q)<=o.r)
   .sort((a,b)=>dist(p,a)-dist(p,b))[0]
  if(stone)q=castSpot(p,c.d,Math.max(8,dist(p,stone)-stone.r*.7))
  return {p,q,r,turn:!!stone||dist(p,q)<r-.5}
 }
 function ricochet(c){
  const {p,q,r,turn}=fault(c)
  line(c,p,q,c.ring?86:60)
  effect('fissure',q.x,q.y,.42,{r:78,color:c.f.color})
  if(!turn)return
  const next=nearest(q).find(m=>!c.f.targets.has(m.uid)&&dist(q,m)<=r+65&&clearShot(q,m,.12))
  const a=next?toward(q,next):turned(c.d,PI*.76)
  const end=castSpot(q,a,r)
  effect('rune',end.x,end.y,.39,{r:64,color:c.f.color})
  defer('crack',.12,c,{p:q,q:end})
 }
 function catchShield(c,p){
  const h=hero.steps15,d=c.d,a=loc(hero)
  if(Math.abs((a.y-c.f.from.y)*d.x-(a.x-c.f.from.x)*d.y)<24)return
  stageStats.technique.casts++
  const b=castSpot(a,d,c.ring?146:105)
  const v=turned(d,PI/2)
  h.wall={a:castSpot(b,v,96),b:castSpot(b,turned(v,PI),96),end:elapsedFight+1.6}
  line(c,a,b,c.ring?109:77,38)
  effect('reverse',a.x,a.y-39,.34,{angle:Math.atan2(d.y,d.x),reach:144,color:'#a1efff'})
 }
 function shield(u,v){
  const h=hero.steps15,w=h?.wall
  if(!w||w.end<elapsedFight||Math.min(along(v,w.a,w.b),along(u,w.a,w.b))>22)return false
  delete h.wall;stageStats.technique.caught++
  sparkle(v.x,v.y-35,'#a1efff',9);sound('guard',v.x)
  return true
 }
 function dispatch({action,c,p,q,v,d,m,step}){
  const {f,n,value,reach,count,pierce,returns,ring}=c
  switch(action){
   case 'crack':
    line(c,p,q,ring?86:60)
    effect('fissure',q.x,q.y,.38,{r:78,color:f.color})
    break
   case 'fist':
    if(dist(hero,m)<=193&&clearShot(hero,m)){
     effect('fissure',m.x,m.y,.33,{r:87,color:f.color})
     impactCircle(f,loc(m),ring?120:72,value,34,.16)
    }
    break
   case 'collapse':
    for(const side of [-1,1]){
     const a=castSpot(p,turned(c.d,side*PI/2),ring?128:88)
     const b=castSpot(a,toward(a,q),Math.min(416,dist(a,q)))
     line(c,a,b,ring?62:45)
     effect('bolt',a.x,a.y-31,.27,{tx:b.x,ty:b.y-31,color:f.color})
    }
    impactCircle(f,q,ring?127:86,value,-31,.1)
    break
   case 'pull16':{
    if(dist(p,q)>345||!clearShot(p,q,.12))break
    effect('bolt',p.x,p.y-31,.21,{tx:q.x,ty:q.y-31,color:f.color})
    line(c,p,q,ring?54:39)
    break
   }
   case 'wire':{
    const end=castSpot(p,toward(p,hero),Math.min(242,dist(p,hero)))
    effect('bolt',p.x,p.y-32,.28,{tx:end.x,ty:end.y-32,color:f.color})
    line(c,p,end,ring?64:39)
    break
   }
   case 'thunder':{
    const move=toward(p,hero)
    const mark=castSpot(q,move,Math.min(ring?211:155,dist(p,hero)*1.8))
    effect('rune',mark.x,mark.y,.38,{r:88,color:f.color})
    defer('thunderHit',.14,c,{p:q,q:mark})
    break
   }
   case 'thunderHit':
    effect('bolt',q.x,q.y-210,.29,{tx:q.x,ty:q.y-34,color:f.color,drop:true,lift:210,targetLift:34})
    line(c,p,q,(ring?82:57)*(n>=8?1.32:1))
    break
   case 'arrow':
    dart(f,d,value,'shortbow',{from:p,length:reach,pierce,returns,radius:24})
    break
   case 'pair':
    f.from=loc(hero)
    for(let j=1;j<count;j+=2)dart(f,turned(anim?.aim||vector(hero.dir),ring?TAU*j/count:.37),value,'longbow',
     {length:reach,pierce,returns,radius:24})
    break
   case 'shadow':
    line(c,p,q,ring?110:73)
    break
   case 'harvest':
    effect('reverse',p.x,p.y-42,.29,{angle:Math.atan2(d.y,d.x),reach:reach*.86,color:f.color})
    line(c,q,p,ring?78:42)
    impactCircle(f,p,reach*.63,value,0,.1)
    break
  }
 }
 function alternate(e,c,h,d){
  const {f,value,reach,ring,n,count}=c,p=f.from
  const t=stageStats.technique
  switch(e.type){
   case 'sword':
    if(!(h.counter>=elapsedFight))return false
    h.counter=-1
    dart(f,d,value,'sun',{pierce:true,length:reach*1.63,radius:ring?87:61,force:27,speed:1040})
    break
   case 'lance':
    if(!e.charge)return false
    for(const s of [-1,1])recoil(c,p,s)
    break
   case 'buckler':
    e.follow15=c
    return true
   case 'axe':{
    if(!e.charge)return false
    let spent=0
    for(const m of nearest(p)){
     const dots=m.bleed15
     if(!dots?.length||dist(m,p)>210||!clearShot(p,m))continue
     const paid=dots.reduce((n,j)=>n+j.power,0)
     t.spent+=dots.length;spent+=paid;m.bleed15=[]
     if(paid)hit(m,paid,'#ff8a51',0,null,'赤焰')
    }
    if(!spent)return false
    const b=castSpot(p,d,reach*1.45)
    effect('fissure',b.x,b.y,.4,{r:121,color:f.color})
    line(c,p,b,ring?111:73)
    break
   }
   case 'maul':
    if(!e.charge)return false
    ricochet(c)
    break
   case 'fist':
    if(!e.charge&&!e.heavy){e.mark15=true;return false}
    if(!h.mark||h.mark.end<elapsedFight||dist(h.mark.m,p)>181||!clearShot(p,h.mark.m))return false
    const mark=loc(h.mark.m)
    if(h.plan.form==='forged'&&h.marks16){
     const route=h.marks16.filter(a=>a.end>=elapsedFight&&dist(a,p)<194)
     for(const [j,a] of route.entries())defer('pull16',.065*j,c,{p:a,q:route[j+1]||mark})
     h.marks16=[]
    }
    // The seal and the connecting punch spend the same hit per target.
    // Start from the mark before the ordinary punch can clear the target.
    line(c,mark,castSpot(p,d,88),41)
    defer('fist',.133,c,{m:mark})
    h.mark=null
    break
   case 'wand':{
    const z=skills.find(s=>s.i.id==='G20')?.zones?.find(z=>z.life>0&&dist(p,z.center)<reach+96)
    if(!z)return false
    c.center=loc(z.center);e.follow15=c
    return true
   }
   case 'orb':{
    if(h.plan.form==='forged'&&e.charge&&h.return16?.end>elapsedFight){
     const nodes=h.return16.nodes;delete h.return16
     if(dist(nodes[0],p)<318&&clearShot(nodes[0],p)){
      for(let j=0;j<nodes.length-1;j++)defer('pull16',j*.066,c,{p:nodes[j],q:nodes[j+1]})
      defer('pull16',nodes.length*.066,c,{p:nodes.at(-1),q:loc(p)})
      break
     }
    }
    if(!h.path.length||dist(p,h.path[0])<20)return false
    const anchor=castSpot(p,d,Math.min(c.range,reach))
    dart(f,d,value,'orb',{length:dist(p,anchor),returns:true,pierce:true,radius:n>=8?41:29})
    if(h.plan.form==='forged')h.return16={nodes:[loc(anchor),loc(p),...h.path.filter((a,j)=>j%3===0).map(loc).reverse()],end:elapsedFight+3.4}
    const delay=dist(p,anchor)/985
    for(let j=0;j<3;j++)defer('wire',delay+j*.125,c,{p:anchor})
    break
   }
   case 'codex':{
    const target=castSpot(p,d,Math.min(c.range,reach*1.6))
    effect('rune',target.x,target.y,.51,{r:63,color:f.color})
    defer('thunder',.23,c,{p,q:target})
    break
   }
   case 'shortbow':
    if(h.path.length<2||dist(p,h.path[0])<20)return false
    for(let j=0;j<count;j++){
     const a=h.path[Math.round(j*(h.path.length-1)/(count-1))]
     const offset=ring?TAU*j/count:j?.26:-.26
     defer('arrow',j*(ring?.026:.104),c,{p:loc(a),d:turned(d,offset)})
    }
    break
   case 'crossbow':
    c.limit=boltRange(c.range);e.follow15=c;e.targets=new Set()
    return true
   case 'daggers':{
    if(!h.trace||h.trace.end<elapsedFight||dist(p,h.trace)<36)return false
    const a=loc(h.trace);h.trace=null
    if(prefs.motion)effect('ghost',a.x,a.y,.32,{id:anim.id,dir:facing(d.x,d.y),index:anim.index})
    const b=castSpot(p,d,88)
    defer('shadow',.09,c,{p:a,q:castSpot(a,toward(a,b),dist(a,b))})
    break
   }
   case 'stars':
    e.follow15=c
    return true
   case 'crescent':{
    const q=castSpot(p,d,reach*1.24)
    effect('streak',p.x,p.y,.27,{tx:q.x,ty:q.y,color:f.color})
    defer('harvest',.31,c,{p,q,d:loc(d)})
    break
   }
   default:return false
  }
  t.casts++
  return true
 }
 function contact(m,e,c,h){
  if(e.type==='wand'){
   stageStats.technique.casts++
   defer('collapse',.113,c,{p:loc(m),q:c.center})
  }else if(e.type==='stars'){
   c.f.targets.add(m.uid)
   if(!(m.venom>elapsedFight)){c.fired=false;return}
   const next=nearest(m).find(o=>!c.f.targets.has(o.uid)&&dist(o,m)<=c.reach*.73&&clearShot(m,o,.12))
   if(!next){c.fired=false;return}
   stageStats.technique.casts++
   c.f.from=loc(m)
   dart(c.f,toward(m,next),c.value,'stars',{length:c.reach*.8,pierce:c.pierce,radius:30})
  }
 }
 // An aimed explosive bolt must resolve at the chosen ground point
 // even when the first enemy has already fallen before reaching it.
 const boltRange=range=>bound(range||300,120,615)
 function move(p,prev){
  const e=p.event,c=e?.main&&!e.copy&&e.follow15
  if(!c||!hero.steps15)return false
  if(p.arm==='buckler'&&p.done&&p.back&&dist(hero,p)<42&&!c.caught){
   c.caught=true;catchShield(c,p)
  }
  if(p.arm!=='crossbow')return false
  if(!lab&&!trial)for(const t of island.trinkets)if(!t.broken&&t.key!=='chest'&&along(toGame(t),p,prev)<31)crack(t)
  for(const m of nearest(prev)){
   if(p.passed.has(m.uid)||along(m,prev,p)>p.radius+(m.k===3?20:0)||!clearShot(prev,m,.09))continue
   if(p.passed.size){Object.assign(p,loc(m));p.done=true;break}
   p.passed.add(m.uid);c.f.targets.add(m.uid);attackTouch(e,m,p.power)
  }
  if(p.done&&!p.bloomed){
   p.bloomed=true;stageStats.technique.casts++
   // The first target already took the direct bolt. The next group only
   // receives the single shared explosion, never a duplicate direct hit.
   impactCircle(c.f,loc(p),c.ring?132:99,p.power*.63+c.value,33,.13)
   sound('crash',p.x)
  }
  return true
 }
 function roll(){
  if(hero.steps15?.plan.id==='daggers'&&hero.rollStart)
   hero.steps15.trace={...loc(hero.rollStart),end:elapsedFight+1.2}
 }
 function parry(){
  if(hero.steps15)hero.steps15.counter=elapsedFight+2.8
 }
 // Axe wounds are the same three ticks as before. A charge moves the
 // outstanding ticks forward in time and empties that exact ledger.
 const oldLingering=lingering
 function bleed(m,power,color,n,key,s){
  if(key!=='赤焰'||hero.steps15?.plan.form!=='edge'||hero.steps15.plan.id!=='axe')
   return oldLingering(m,power,color,n,key,s)
  m.bleed15??=[]
  for(let j=1;j<=n;j++)m.bleed15.push({at:elapsedFight+j*.56,power})
 }
 // Keep the shared animation contact in one place, including the fallback
 // for saved journeys begun before rules15.
 const standard=flourish,rank=flourishRank
 function rehearsalRank(){return lab?.practice&&enabled()?run.flourish||0:rank()}
 return {enabled,book,resolve,begin,track,root,onHit,volley,move,roll,parry,shield,bleed,rehearsalRank,fan,crossingLine,fault,boltRange}
})()
flourish=Techniques.volley
lingering=Techniques.bleed
flourishRank=Techniques.rehearsalRank
