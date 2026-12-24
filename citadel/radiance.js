'use strict'
// A hand-aimed channel follows the pointer, stick or drag until released.
// Its pulse clock belongs to the simulation, so a pause never spends a pulse.
function pulseRay(s,a,context,scale=1){
 const color=magicColors[s.i.id],origin={x:hero.x,y:hero.y}
 const start=socket(0)
 for(let n=0;n<s.p;n++){
  const theta=Math.atan2(a.y,a.x)+(n-(s.p-1)*.5)*.22
  const end={x:origin.x+Math.cos(theta)*530,y:origin.y+Math.sin(theta)*530}
  clipCast(origin,end,.12)
  elementLine(s.i.id,origin,end,s)
  const victims=nearest().filter(m=>along(m,origin,end)<(m.k===3?62:37)&&clearShot(origin,m,.1))
  const passed=victims.map(m=>m.uid)
  for(const m of victims)shot(s,m,.65*scale,context)
  if(victims.length&&s.b+context.extra>0)relay(s,victims.at(-1),scale*.65,context,passed)
  effect('ray',start.x,start.y,.262,{tx:end.x,ty:end.y-36,color,scale,lift:origin.y-start.y})
 }
 sound('ray',origin.x)
}
function beginRay(s,a){
 const context={used:false,extra:0}
 const ray=hero.ray={s,slot:skills.indexOf(s),left:.28,count:1,a,context}
 pulseRay(s,a,context)
 sound(s.i.id,hero.x)
 if(s.echo)later(.4,()=>pulseRay(s,a,context,.4))
 return ray
}
function stopRay(){
 hero.ray=null
 if(anim.id==='E05')playMove('E06')
}
function holdingRay(slot){
 return slot>=0&&(typeof FieldTools!=='undefined'&&FieldTools.playing||!!(holding('cast'+slot)||slot<10&&keys['Digit'+((slot+1)%10)]))
}
function tickRay(dt){
 const r=hero.ray
 if(!r)return
 if(!['E04','E05'].includes(anim.id)||!holdingRay(r.slot)||r.count>=6){stopRay();return}
 const a=typeof FieldTools!=='undefined'&&FieldTools.playing?r.a:manualAim()
 r.a=a;anim.aim=a;anim.dir=hero.dir=facing(a.x,a.y)
 r.left-=dt
 if(r.left<=.00001){
  r.left+=.28;r.count++
  pulseRay(r.s,a,r.context)
  if(r.s.echo)later(.4,()=>pulseRay(r.s,a,r.context,.4))
 }
}
function drawChannel(b,f,t){
 // Each pulse owns the sampled weapon socket and wall-clipped destination.
 // Keep the saturated outer band visible against sand, grass and snow.
 const {foot,stroke,v,quad,glow,soft,color}=b
 const a=foot(f,Math.max(.35,(f.lift??37)/37),f.lift??37)
 const end=foot({x:f.tx,y:f.ty},.97,36)
 const c=color(f.color),w=f.scale,k=(1-soft((t-.44)/.56))*w
 const radius=(b.quiet?.126:.19+.061*(1-t))*Math.sqrt(w)
 const point=u=>{
  const p=v().lerpVectors(a,end,u)
  p.w=.3+.7*soft(u/.073)*(1-.44*soft((u-.87)/.13))
  return p
 }
 stroke(16,point,radius,c,k*.94,0xfffbe6)
 if(b.quiet||b.busy)return
 for(let j=0;j<2;j++)stroke(24,u=>{
  const p=point(u),phase=u*10.52-t*5.9+j*PI
  p.addScaledVector(b.up,Math.sin(phase)*radius*1.46)
  p.addScaledVector(b.eye,Math.cos(phase)*radius*1.27)
  p.w=Math.sin(PI*u);return p
 },.034,c,k,0xfff2bf)
 for(let j=0;j<4;j++){
  const u=(j*.25+t*.68)%1
  stroke(3,x=>{
   const p=point(Math.min(1,u+x*.079))
   p.w=x;return p
  },.063,0xffffff,k*Math.sin(u*PI))
 }
 glow(a,.76,c,.61*k)
 quad(a,.127,.127,0,0xfffcad,k,1,5)
}
const maxEnergy=5
function gainEnergy(n=1){
 if(phase!=='fight'||trial||clearing||run.radiance>=maxEnergy)return
 run.radiance=Math.min(maxEnergy,(run.radiance||0)+n)
 if(run.radiance===maxEnergy){
  sparkle(hero.x,hero.y-65,'#ffeb74',12)
  sound('charged',hero.x)
  if(!prefs.minimal&&stageStats.bursts===0)say('奧義就緒　·　'+(typeof touchMode!=='undefined'&&touchMode()?'點按頭像':typeof usingPad!=='undefined'&&usingPad?'按下右搖桿':'按 R')+'施放')
 }
}
function energyBar(){
 if(trial)return
 const n=run.radiance||0,ready=n===maxEnergy
 const t=prefs.motion?elapsed:0
 if(!n&&!stageStats.bursts)return
 meter.save()
 const x=narrow?122:105,y=narrow?96:81
 const active=hero.river?'#edbbff':profession().glow
 rounded(meter,x-41,y-9,ready?102:82,19,10,'#342118bf')
 for(let k=0;k<maxEnergy;k++){
  const a=x-37+15*k
  const h=ready?10+.85*Math.sin(t*6+k*.66):9
  rounded(meter,a,y-h*.5,13,h,3,k<n?active:'#ffffff44')
  if(k<n)rounded(meter,a+1,y-h*.5+1,11,2,1,'#fff9d3b0')
  if(ready&&Math.sin(t*4-k)>.87)shine(meter,a+9,y-4,5,active)
 }
 if(ready){
  label(meter,typeof usingPad!=='undefined'&&usingPad?'R3':narrow?'◆':'R',x+49,y,14,'#fff6c3','#582f10',2)
  dot(meter,narrow?63:53,narrow?59:50,narrow?43:35,narrow?43:35,'#ffe78b',3)
  shine(meter,narrow?32:28,narrow?34:25,10+4*Math.sin(t*4),'#ffb122')
 }
 meter.restore()
}
function releaseUltimate(){
 const h=hero,a=anim.aim||vector(anim.dir),role=job
 const name=h.river?'天河':profession().finisher
 const damage=Math.round(125+.55*h.power)
 const center={x:h.x,y:h.y},tint=h.river?'#eea4ff':profession().glow
 stageStats.bursts++;FirstSteps.mark('burst')
 if(h.paths.aurora)h.cometUntil=elapsedFight+5
 function strike(p,r,scale,style,echo=false){
  strikeScene(p,{x:1,y:0},r,PI)
  effect('finisher',p.x,p.y,echo?.41:.64,{r,style,tint,echo})
  sparkle(p.x,p.y-32,tint,echo?7:15)
  sound(echo?'focus':'crash',p.x);impact(echo?.67:1.2)
  let hits=0
  for(const m of nearest(p))if(m.hp>0&&dist(p,m)<=r+(m.k===3?25:0)){
   hits++
   hit(m,scale*damage,tint,style==='ranger'?.45:0,null,name)
   m.stun=Math.max(m.stun,style==='warrior'&&m.k!==3?1.2:.49)
   if(style==='mage'&&m.k!==3)m.frozen=Math.max(m.frozen||0,1.6)
   if(style==='knight')shove(m,p,32,.55)
  }
  if(hits&&style==='warrior')focusGain(3)
  if(hits&&style==='mage')focusGain()
 }
 if(h.river){
  // A socketed meteor shower replaces both the geometry and the class bonus.
  for(let j=0;j<4;j++){
   const d=85+j*111,p={x:center.x+a.x*d,y:center.y+a.y*d}
   effect('meteor',p.x,p.y,.21+j*.15,{r:111,color:tint})
   later(.21+j*.15,()=>strike(p,111,.74,'river'))
  }
  return
 }
 if(role==='knight')schoolShield(24,4)
 if(role==='assassin'){
  h.dash=0;focusGain()
  strike(center,208,.69,role)
  later(.28,()=>strike(center,219,.59,role,true))
 }else{
  strike(center,role==='ranger'?278:208,role==='ranger'?.9:1,role)
 }
}
// One visible front per resolved strike. The frost, shock, ward, arrow
// and two opposed cuts all share the damage event's centre and radius.
function createFinisherArt(b,impacts){
 const {v,foot,floor,offset,soft,sat,crescent,facet,patch,quad,glow,light,noise,stroke}=b
 const {sin,cos,PI}=Math
 function windup(){
  if(anim?.id!=='E08'||!anim.star||anim.index>=13)return
  const u=sat(anim.t*20/13),s=b.quiet?.64:soft(u)
  const p=foot(hero,1.08),k=(b.quiet?.47:.93)*soft(u*4.4)*(b.danger?.67:1)
  const c=hero.river?0xb16bf4:b.color(profession().glow)
  const d=anim.aim||vector(hero.dir),a=Math.atan2(d.y,d.x)
  const radius=1.94-1.15*s
  light(p,.45*s*k,c)
  glow(p,.6+.6*s,c,.54*k)
  if(hero.river){
   for(let j=0;j<4;j++){
    const q=offset(p,a,(j-1.5)*.67,.29+s*(.92+.33*j))
    facet(offset(q,a,-.16,-.49),q,.094,0xc872fa,0xffe6fe,k,.77)
   }
   return
  }
  switch(job){
   case 'warrior':
    for(let j=0;j<8;j++){
     const angle=j*2.399,h=noise(j+7),q=floor(p,angle,radius*(.84+.31*h),.09+s*(.2+.62*h))
     facet(q,offset(q,angle-.6,.15,.13+.22*h),.074+.06*h,0x9f4020,0xffc055,k,.46)
    }
    crescent(p,a+1.19,4.93,radius,.142,-.94,.15,0xb74307,0xffc741,k,24)
    break
   case 'mage':
    for(let i=0;i<5;i++){
     const angle=i*2.399+s*2.81,q=offset(p,angle,radius,.17*sin(angle*2)+.23*s)
     facet(offset(q,angle,0,-.22),offset(q,angle-.67,.27,.46),.121,0x345bd1,0x83fffe,k)
     crescent(p,angle-.95,.88,radius,.093,.21*sin(angle*2)+.15*s,.32,0x3e6aff,0xd2ffff,k)
    }
    break
   case 'ranger':
    for(let i=0;i<2;i++){
     const angle=a+i*PI+2.83*s
     crescent(p,angle-2.27,2.27,radius,.228,-.18,.87,0x25945f,0xeaff91,k,18)
     const q=offset(p,angle,radius,.27)
     facet(q,offset(q,angle+PI/2,.48,.2),.118,0x0d875b,0xf1ffac,k)
    }
    break
   case 'assassin':
    for(let side of [-1,1])crescent(p,a-.86*side,side*2.25,radius,.26,side*.34,side*1.19,side<0?0x3bd4ed:0xcf2188,0xffe8ff,k)
    break
   default:
    for(let side of [-1,1]){
     const q=floor(p,a+side*1.43,radius*.76,.12)
     crescent(q,a+side*1.72,-side*2.56,.68,.24,.41+.58*s,1.51,0xe67a0b,0xfff3a4,k)
    }
  }
 }
 function rampart(o,r,t,k){
  const reach=r*(.32+.68*(1-(1-t)**5))
  for(let i=0;i<8;i++){
   const a=TAU*i/8,h=(.5+.68*sin(PI*t))*(.74+.26*cos(a))
   for(let j=0;j<5;j++){
    const face=s=>{
     const angle=a+(s-.5)*.696
     const p=floor(o,angle,reach*.95,.075)
     const q=floor(o,angle,reach,.091+h*(1-.51*Math.abs(2*s-1)))
     return [p,q]
    }
    const [p,q]=face(j/5),[d,e]=face((j+1)/5)
    patch(p,q,d,e,0xe77809,0xffbf26,.19*k,.61*k,.92)
    patch(q,offset(q,a,.04,.066),e,offset(e,a,.04,.066),0xffc32b,0xfff9c8,.96*k,k)
   }
   const p=floor(o,a,reach*.968,.3)
   facet(p,offset(p,a,.13,h*.65),.109,0xff8607,0xffeda9,k)
  }
 }
 function glacier(o,r,t,k){
  const n=b.busy?9:16
  for(let i=0;i<n;i++){
   const a=TAU*(i+.19*noise(i))/n,x=noise(i+7)
   const u=soft((t-.11*x)/.24),h=u*(.55+1.51*x)*(1-soft((t-.56)/.44))
   const p=floor(o,a,r*(.64+.25*x),.06),q=offset(p,a,.37*u,h)
   facet(p,q,.207+.13*x,0x504ac1,0x67ecff,k,.32)
   if(!b.quiet){
    const tail=offset(p,a+1.42,.165)
    facet(tail,offset(tail,a-.36,.38,h*.61),.11,0x567ffc,0xa7fdff,k,.23)
    quad(offset(q,a,.14,h*t),.064,.09,a,0xe6ffff,k,.88,5)
   }
  }
  for(let j=0;j<3;j++)crescent(o,j*TAU/3+t*1.1,1.75,r*.68,.21,.06+.72*t,.48,0x508def,0xd5fbff,k)
 }
 function feathers(o,r,t,k){
  // Two sweeping currents carry the volley out from the bow. Each shaft
  // has a short, curved wake and its own landing point and fletching.
  for(let j=0;j<2;j++){
   const hand=j*PI+.31,arc=hand+3.17*t
   const reach=r*(.39+.59*(1-(1-t)**3))
   crescent(o,arc-2.31,2.49,reach,.42,.52,.76,0x25b47f,0xd5ff77,k*.89,24,.16)
   if(!b.busy)crescent(o,arc-1.75,1.71,reach*.95,.13,.87,.49,0x68d24a,0xf3ffcf,k*.68)
   const n=b.busy?4:7
   for(let i=0;i<n;i++){
    const h=noise(i+11*j+4),u=sat((t-i*.024-.075*h)/.72)
    const f=(1-soft((u-.75)/.25))*k*soft(u/.14)
    if(f<.019)continue
    const sample=x=>{
     const a=hand-i*.44+2.27*x+.11*h
     const d=r*(.31+(.46+.205*h)*(1-(1-x)**2))
     return floor(o,a,d,.145+.23*(1-x)+(.89+1.17*h)*sin(x*PI))
    }
    const p=sample(u),before=sample(Math.max(0,u-.066))
    const dir=v().subVectors(p,before).normalize()
    const tip=v().copy(p).addScaledVector(dir,.18),tail=v().copy(p).addScaledVector(dir,-1.05)
    facet(v().copy(p).addScaledVector(dir,-.26),tip,.152,0x00806f,0xdaff7b,f,.21)
    facet(tail,p,.062,0x176248,0xffffcf,f,.63)
    for(const s of [-1,1]){
     const vane=v().copy(tail).addScaledVector(b.up,s*.123)
     facet(vane,v().copy(tail).addScaledVector(dir,.45),.071,0x199d68,0xe5ff86,f,.27)
    }
    if(!b.busy)stroke(10,x=>{
     const q=sample(Math.max(0,u-.24*(1-x)))
     q.w=sin(x*PI);return q
    },.105,0x47d792,f*.76,0xfffdd3)
   }
  }
 }
 function draw(f,t){
  const o=foot(f),r=f.r/METRE,c=b.color(f.tint)
  const k=(1-soft((t-.53)/.47))*(b.danger?.57:1)*(b.quiet?.63:1)
  const u=b.quiet?.38:t
  b.step(o,r,sat(u*1.48),c,k)
  light(o,k*(1-soft(t/.37)),c)
  switch(f.style){
   case 'knight':rampart(o,r,u,k);break
   case 'warrior':impacts.fracture(o,r,u,.39,8,k);break
   case 'mage':glacier(o,r,u,k);break
   case 'ranger':feathers(o,r,u,k);break
   case 'assassin':{
    const sign=f.echo?-1:1
    for(let i=0;i<3;i++){
     const a=i*TAU/3+sign*(1-(1-u)**3)*2.26
     crescent(o,a,sign*2.43,r*(.64+.3*u),.68,.96,1.32*sign,f.echo?0x33bae3:0xd32783,0xffedff,k,21,-.3)
     crescent(o,a+.09,sign*2.32,r*(.7+.3*u),.12,1.08,1.28*sign,0xaa45ff,0xeaffff,k,15,-.3)
    }
    break
   }
   case 'river':b.debris(o,r,11,u,0xa460ff,0xffcbff,k,12);break
  }
 }
 return {draw,windup}
}
