'use strict'
// Map-local interaction state. Accelerated tests, audio and rendering all
// observe the same simulation time. Cosmetic motion never decides the damage.
function markTerrain(x,z,r,channel,seconds,attack=0){
 if(trial||lab||!journey)return
 let old=journey.marks.find(p=>p.channel===channel&&Math.hypot(x-p.x,z-p.z)<p.r*.6)
 if(old){old.life=old.max=seconds;old.power=Math.max(old.power,attack);return}
 const a={x,z,r,channel,life:seconds,max:seconds,power:attack,tick:0}
 if(journey.marks.length>27)journey.marks.shift()
 journey.marks.push(a);journey.imprint=true
}
function pondAt(p){
 if(!terrain)return -1
 const v=toMetres(p)
 return terrain.book.pools.findIndex(([x,z,r])=>Math.hypot(v.x-x,v.z-z)<r+.18)
}
function updateImprint(){
 const texture=world3D.uniform.uAlter.value,a=texture.image.data
 const {Q,N,H}=Atlas
 a.fill(0)
 for(const p of journey.marks){
  const r=p.r*Q,r2=r*r,x=p.x*Q,z=p.z*Q
  for(let j=Math.max(0,Math.floor(z-r));j<=Math.min(H-1,z+r);j++){
   for(let i=Math.max(0,Math.floor(x-r));i<=Math.min(N-1,x+r);i++){
    const d=(i-x)**2+(j-z)**2
    if(d<=r2){
     const k=(i+j*N)*4+p.channel
     a[k]=Math.max(a[k],Math.round(255*Atlas.smooth((1-d/r2)*1.8)*Atlas.clamp(p.life*1.63)))
    }
   }
  }
 }
 texture.needsUpdate=true;journey.imprint=false
}
function rustle(x,y,intensity=1){
 if(!prefs.motion||!journey)return
 const i=Atlas.index(x/METRE,y/METRE),s=terrain.samples
 if(s.water[i]<0){
  if(s.deck[i]>-80||terrain.chapter===3&&s.pool[i]<.58)return
  journey.splashes.push({x,y,t:0,r:53*intensity})
  sound('plip',x);return
 }
 if(intensity<1&&Math.random()<.65)return
 for(let i=0;i<4*intensity;i++){
  const t=Math.random()*TAU
  journey.dust.push({x,y,vx:Math.cos(t)*(30+Math.random()*56)*intensity,vy:Math.sin(t)*43,height:Math.random()*52*intensity+12,t:0,life:.54+Math.random()*.32,kind:'leaf',a:t})
 }
}
function brushScene(pos,pressed=false){
 const p=toMetres(pos),wet=terrain.samples.water[Atlas.index(p.x,p.z)]<-.22
 if(elapsed-(journey.lastPointer||0)>.24||pressed){
  if(pressed||wet||Math.random()<.04)rustle(pos.x,pos.y,pressed?.71:.46)
  journey.lastPointer=elapsed
 }
 return wet&&!terrain.can(p.x,p.z)
}
function crack(t){
 if(t.broken||lab||trial)return
 t.broken=t.p.hidden=world3D.dirty=true
 journey.broken.push(t.id)
 const a=toGame(t)
 sound(t.key==='pot'?'shatter':'crash',a.x)
 const n=t.key==='crate'?2:1
 for(let j=0;j<n;j++)coins.push({x:a.x+j*25,y:a.y+j*8,born:elapsed+j*.04})
 sparkle(a.x,a.y-24,'#ffcf5d',13)
 for(let j=0;j<13;j++){
  const u=j*2.4,r=33+Math.random()*83
  journey.dust.push({x:a.x,y:a.y,vx:Math.cos(u)*r,vy:Math.sin(u)*r,height:30+Math.random()*69,t:0,life:.54+.32*Math.random(),kind:t.key,a:u})
 }
 journey.navDirty=true
}
function strikeScene(h,dir,reach,angle){
 if(lab||trial)return
 for(const item of island.trinkets){
  if(item.broken||item.key==='chest')continue
  const p=toGame(item),d=dist(h,p)
  if(d>reach+13||(p.x-h.x)*dir.x+(p.y-h.y)*dir.y<Math.cos(angle)*d)continue
  crack(item)
 }
 if(angle>2)rustle(h.x,h.y,1.28)
}
function elementAt(id,p,r=65,s=null){
 if(phase!=='fight'||trial||lab||!p||!Number.isFinite(p.x)||!Number.isFinite(p.y))return
 const v=toMetres(p),pool=pondAt(p)
 const electric=['G04','G17','G21'].includes(id),fire=['G01','G02','G16','G18'].includes(id),ice=['G03','G12','G19'].includes(id)
 if(fire)Landplay.attack(p,{x:1,y:0},r,PI,false,true)
 if(fire||electric||ice){
  for(const t of island.trinkets)if(!t.broken&&t.key!=='chest'&&Math.hypot(t.x-v.x,t.z-v.z)<r/METRE+.43)crack(t)
 }
 if(fire&&pool<0&&terrain.samples.water[Atlas.index(v.x,v.z)]>.014&&terrain.samples.stone[Atlas.index(v.x,v.z)]>0){
  markTerrain(v.x,v.z,Math.max(1.23,Math.min(2.65,r/METRE)),0,3.64,id==='G02'?5:4)
 }
 if(pool>=0&&(ice||electric)){
  const [x,z,r]=terrain.book.pools[pool]
  if(terrain.chapter===3&&electric)return
  if(ice){
   const active=journey.marks.some(o=>o.channel===1&&Math.hypot(x-o.x,z-o.z)<r)
   markTerrain(x,z,r+.5,1,5)
   if(!active){
    sound('glacial',p.x)
    effect('combo',x*METRE,z*METRE-81,.92,{str:'霜封淺灘'})
   }
   for(let m of mobs)if(pondAt(m)===pool&&m.hp>0)m.frozen=Math.max(m.frozen,1.74)
  }
  if(electric&&!journey.marks.some(o=>o.channel===2&&Math.hypot(x-o.x,z-o.z)<r)){
   markTerrain(x,z,r+.38,2,.84)
   for(let m of mobs)if(m.hp>0&&pondAt(m)===pool){
    effect('bolt',p.x,p.y,.32,{tx:m.x,ty:m.y-32,color:'#9befff',lift:0,targetLift:32})
    m.stun=Math.max(m.stun,.55)
    hit(m,15+wave*2,'#baffff',0,s,'淺灘導電')
   }
   sound('ray',p.x);effect('combo',p.x,p.y-96,.92,{str:'淺灘導電'})
  }
 }
}
function inspectSites(pos){
 if(trial||lab)return
 const prior=journey.locked
 journey.locked=null
 for(const a of terrain.shrines){
  if(journey.used.includes(a.i))continue
  const d=Math.hypot(a.x-pos.x,a.z-pos.z)
  if(d>2.69)continue
  if(a.kind==='chest'&&!consumeItem('C07')){
   journey.locked=a.i
   // Reaching a locked side site should not strand the compass there.
   // The untouched chest remains on the chart for a return visit.
   const pinned=journey.pin===a.i
   if(pinned)journey.pin=null
   if(prior!==a.i||pinned){say('寶箱上了鎖　·　整備時帶上寶箱銅匙再來');sound('tap')}
   continue
  }
  journey.used.push(a.i)
  if(journey.pin===a.i)journey.pin=null
  const x=a.x*METRE,y=a.z*METRE
  let text=''
  if(a.kind==='ward'){
   const amount=38+wave
   grantShield(amount,23);text='石碑祝福　護盾 +'+amount
  }else if(a.kind==='spring'){
   const got=gainHealth(54)
   text=got>0?'清泉　回復 '+got:'清泉　獲得 6 金幣'
   if(!got){gold+=6;stageStats.coins+=6}
  }else if(a.kind==='trial'){
   journey.totems++;text='歷練燈塔　通關天賦點 +2'
   hero.fast=8
  }else{
   const chest=island.trinkets.find(t=>t.key==='chest'&&t.from===a.from)
   if(chest){
    const delay=prefs.motion?.47:0
    chest.broken=true;chest.lid.opened=elapsed+delay
    journey.broken.push(chest.id)
    if(prefs.motion){
     const center=toGame(chest)
     chest.sunkey.hidden=false
     chest.sunkey.flight={x:pos.x,y:terrain.height(pos.x,pos.z)+1.22,z:pos.z,start:elapsed}
     world3D.dirty=true
     for(let j=0;j<7;j++)effect('prize',center.x,center.y,delay+.81+j*.035,{delay,side:j-3})
    }
   }
   const gain=8+Math.floor(wave/2)
   stageStats.coins+=gain;gold+=gain;materials.M02++
   text='銅匙開鎖　·　+'+gain+' 金幣　虹晶簇 +1'
  }
  say(text)
  if(a.kind==='chest')sound(prefs.motion?'unlock':'forge',x)
  else{
   sound('forge',x);sparkle(x,y-52,'#ffe843',30)
   effect('burst',x,y,.62,{r:110,color:'#ffcf16'})
  }
 }
}
function stepEnvironment(dt){
 if(!journey)return
 fieldSound()
 for(const a of [...journey.dust,...journey.splashes])a.t+=dt
 journey.dust=journey.dust.filter(p=>p.t<p.life)
 journey.splashes=journey.splashes.filter(p=>p.t<.78)
 if(journey.navDirty){
  journey.navDirty=false;walkmap.rebuild()
  if(phase==='fight'){
   const goal=destination()
   walkmap.way.find(goal.x,goal.z)
  }
 }
 if(phase==='fight'&&!trial&&!lab&&!clearing){
  for(const m of journey.marks){
   m.life-=dt;m.tick-=dt
   if(m.channel===0&&m.tick<=0){
    m.tick=.47
    if(prefs.motion)sparkle(m.x*METRE,m.z*METRE,'#fda719',4)
    for(const q of mobs)if(q.hp>0&&Math.hypot(q.x/METRE-m.x,q.y/METRE-m.z)<m.r){
     q.fire=3.2;hit(q,m.power+wave*.52,'#ff9238',0,null,'草地餘火')
    }
   }
   if(m.life<.65)journey.imprint=true
  }
  journey.marks=journey.marks.filter(m=>m.life>0)
 }
 if(journey.imprint&&(!journey.maskTime||elapsed-journey.maskTime>.074)){
  journey.maskTime=elapsed;updateImprint()
 }
}
function elementLine(id,a,b,s){
 if(lab||trial)return
 if(id==='G04'||id==='G03')for(const [x,z,r] of terrain.book.pools){
  const p={x:x*METRE,y:z*METRE}
  if(along(p,a,b)<=r*METRE)elementAt(id,p,51,s)
 }
 for(const t of island.trinkets)if(!t.broken&&t.key!=='chest'&&along(toGame(t),a,b)<42)crack(t)
}

