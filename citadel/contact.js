'use strict'
// One physical contact drives the pose, the sound, the spark and the camera.
// Visual recoil has no influence on the path grid, enemy hits or cast reach.
const Contact=(()=>{
 const bruisers=new Set(['axe','maul','crossbow','fist'])
 // One short hold on the attacker's actual impact key, never the
 // partner's locomotion. This does not write to either animation clock.
 const holds=[null,null]
 function pausePose(ally,strong){
  const who=ally?1:0,body=ally?Duet.actor():anim
  if(!body||!SpellStage.moving()||!Duet.actor()||!['A04','A05','D01','D04','D08','E01','E02'].includes(body.id))return
  const index=ally?Math.floor(body.t*20):body.index
  holds[who]={body,until:elapsed+(strong?2:1)/60,id:body.id,index,t:Math.min(body.t,(index+.52)/20)}
 }
 function pose(actor,ally=false){
  const q=holds[+ally]
  if(!q||!actor||q.id!==actor.id||elapsed>=q.until||q.body!==(ally?Duet.actor():anim)||!SpellStage.moving())return actor
  return {...actor,t:q.t,index:q.index}
 }
 let shot=null,lastStop=-10,lastTime=-10,count=0
 function reset(){holds.fill(null);SpellStage.reset();shot=null;lastStop=lastTime=-10;count=0}
 function kick(nx,ny,n,stop){
  if(!SpellStage.moving())return
  if(Duet.actor())return
  // Share one freeze across a cleave. Periodic damage cannot stall input.
  if(stop>0&&(elapsed-lastStop>.097||elapsed===lastStop)){
   hitPause=Math.max(hitPause,stop)
   lastStop=elapsed
  }
  if(!shot||shot.strength<=n||elapsed-shot.at>.095)shot={x:nx,y:ny,at:elapsed,strength:n}
  cameraKick=Math.max(cameraKick,n)
 }
 function recoil(m){
  const b=m.response
  if(!b||!SpellStage.moving())return null
  const u=bound((elapsed-b.t)/b.duration,0,1)
  if(u>=1)return null
  const v=1-u,wave=Math.sin(PI*1.71*u)*v*v
  const force=wave*b.weight
  return {x:b.x*force,z:b.y*force,rise:Math.sin(PI*u)*v*b.lift,
   squash:b.weight*(u<.26?.24+Math.sin(u/.26*PI)*.24:.24*Math.cos((u-.26)*PI*2.1)*v/.74)}
 }
 function mark(m,value,color,evt,skill,incidence){
  const fin=m.hp<=0,big=m.k===3,heavy=!!(evt?.heavy||evt?.third||evt?.charge)
  const elemental=SpellStage.owns(skill)&&color===magicColors[skill.i.id]
  const slash=elemental&&skill.i.id==='G27'&&SpellStage.mirror.impact(skill,m)
  if(elemental&&!slash){
   SpellStage.area.contact(skill,m)
   SpellStage.elements.contact(skill,m)
  }
  const power=hero.power||22
  const strong=heavy||value>=power*1.85||big&&fin
  const origin=evt?.from||slash||hero
  // The returning arrow can be moving towards its owner. The release
  // position alone is insufficient to find the incident face.
  const v=incidence||direction(m.x-origin.x,m.y-origin.y)
  const n=fin&&big?1.86:strong?1.28:fin?.875:evt?.main?.71:.43
  const low=!fin&&!evt&&!strong&&(!skill||value<power*.51)
  const main=evt?.main||evt?.contact
  if(elapsed!==lastTime){lastTime=elapsed;count=0}
  const which=++count
  if((fin||which<4||!m.response)&&(!m.response||elapsed-m.response.t>.083||strong||fin)){
   const weight=(big?.118:m.elite?.294:.438)*n
   m.response={x:v.x,y:v.y,t:elapsed,weight,duration:strong?.277:.2,lift:fin?.19:!big&&strong?.141:.016}
   if(elemental&&!big&&!m.elite){
    m.response.elemental=true
    // The recoil only offsets the rendered body. Area damage keeps its
    // original centre and the ice pulse never interrupts movement.
    const id=skill.i.id
    if(id==='G06')Object.assign(m.response,{weight:.77,duration:.41,lift:.39})
    else if(id==='G11')Object.assign(m.response,{weight:.07,duration:.36,lift:.18})
    else if(id==='G05')Object.assign(m.response,{weight:.24,duration:.23,lift:.103})
    else if(id==='G02')Object.assign(m.response,{weight:.19,duration:.24,lift:.086})
    else if(id==='G24')Object.assign(m.response,{weight:.35,duration:.20,lift:.108})
    else if(slash)Object.assign(m.response,{weight:.59,duration:.34,lift:.24})
    else if(id!=='G12'){
     m.response.weight=Math.max(weight,id==='G01'?.69:.49)
     m.response.duration=.32
     m.response.lift=id==='G01'?.19:.12
    }
   }
   // A swarm of light ticks must not add impact stops. Direct ice, venom
   // and companion shots still need a point of contact at high hero power.
   const bead=low&&['G09','G10','G19','G25'].includes(skill?.i?.id)&&color===magicColors[skill.i.id]
   if(!elemental&&prefs.motion&&(!low||bead)&&which<=(bead?3:4)){
    const k=actorId(m),ch=terrain.chapter,scale=Players3D.size(ch,k)*(m.elite?1.16:1)
    const height=bound(Players3D.clearance(ch,k)*scale*.46*METRE,18,big?76:46)
    const push=Math.min(dist(origin,m),scale*METRE*(big?.94:.64))
    // Pack multiple contacts into the same body, but leave recoil per target.
    const accent=which===1||big&&fin
    if(accent||!fx.some(f=>f.type==='contact'&&f.t<.07&&dist(f,m)<push*1.41))
     effect('contact',m.x,m.y,strong?.219:.154,{bearing:Math.atan2(v.y*.68,v.x),color,
      radius:(strong?43:fin?33:bead?21:25)*(accent?1:.66),height,push,accent,
      tag:m.uid%7,hard:strong,source:skill?.i?.id||evt?.type,finish:fin})
   }
  }
  if(which===1||strong&&which===2||fin&&big){
   const id=evt?.type||discipline().id
   const material=skill||job==='mage'?'crystal':bruisers.has(id)?'weight':job==='ranger'?'string':job==='assassin'?'edge':'guard'
   if(!elemental)sound(low?'chip':'impact-'+material+(strong?'-strong':''),m.x)
   if(fin&&big)sound('topple',m.x)
   if(!low&&(main||fin||strong&&skill?.casts>0&&skill.contactCast!==skill.casts)){
    if(skill?.casts)skill.contactCast=skill.casts
    const freeze=fin&&big?.078:strong?(main?.051:.032):main?(job==='assassin'?.013:fin?.029:.021):0
    if(main)pausePose(!!evt.duet,strong)
    kick(v.x,v.y,n*(strong?.8:.66),freeze)
   }
  }
  return strong?2:fin?1:0
 }
 function defend(m,kind,ward=false){
  const v=direction(hero.x-m.x,hero.y-m.y)
  const good=kind==='perfect',blocked=good||kind==='guard',n=good?1.45:blocked?.47:.81
  kick(v.x,v.y,n,good?.056:blocked?.014:.021)
  if(!prefs.motion||ward)return
  effect('contact',hero.x,hero.y,good?.34:.209,{bearing:Math.atan2(v.y*.68,v.x),color:good?'#64eeff':blocked?'#e3da97':'#ff6537',
   radius:good?59:31,height:50,push:blocked?30:13,tag:1,hard:good,defense:kind})
 }
 function offset(){
  const b=shot,t=b?(elapsed-b.at):100
  const u=bound(t/.178,0,1),k=(1-u)*(1-u)
  if(k===0||!b)return null
  const h=4.77*b.strength*(Math.sin(PI*3.12*u+.52))*k
  return [h*b.x,.73*h*b.y+.57*k*Math.sin(PI*u*5)]
 }
 return {mark,reset,recoil,defend,offset,pose}
})()

// Contact-only effects are emitted by mark/defend. The stroke itself is a
// separate event and can safely play on an empty swing.
function createImpactArt(b){
 const {v,foot,offset,floor,screen,facet,stroke,patch,quad,glow,flare,light,crescent,rim,step,soft,sat,noise,color}=b
 const {sin,cos,PI}=Math
 function impact(f,t){
  const a=Math.atan2(sin(f.bearing)/.68,cos(f.bearing)),n=f.radius/37
  const o=offset(foot(f,f.height/37),a,-f.push/METRE)
  const good=f.defense==='perfect',block=good||f.defense==='guard'
  const poison=f.source==='G25',ice=f.source==='G19',c=poison?0x9bc72a:ice?0x3b8fdf:color(f.color)
  const u=1-(1-t)**2,k=1-soft(t),white=ice?0xb7ffff:0xfff4cc
  const p=v().copy(o).addScaledVector(b.eye,.37)
  if(b.quiet){
   // One fixed, low-contrast point of contact, without a flash or a kick.
   if(block)crescent(o,a+PI-1,2,.71,.14,.03,.42,c,0xfff8d2,k*.65)
   else quad(p,.13*n,.1*n,-f.bearing,c,k*.63,1,5)
   return
  }
  if(f.accent!==false)glow(p,n*(.81-.45*t),c,.51*k)
  if(t<.43){
   const flash=1-soft(t/.43)
   quad(p,.24*n,.17*n,-f.bearing,white,flash,.86,5)
   if(f.hard&&f.accent!==false)light(p,.59*n*flash,c)
  }
  if(block){
   // Deflection runs back towards the attacking body.
   const r=good?1.13:.72
   crescent(o,a+PI-1.42,2.84,r*u,.24,.02,.71,c,0xffffff,k)
   if(good)crescent(o,a+PI-1.07,2.14,.79*u,.135,.11,-.86,0xffc760,0xfff8b7,k)
  }
  // Glancing cuts leave a thin tangential stroke. Chip motes stop
  // before the next wind-up even on a multi-hit weapon.
  if(!block&&f.accent){
   const tangent=-f.bearing+PI*.5
   const reach=n*(.28+.39*u)
   const tail=screen(p,tangent,reach),tip=screen(p,tangent,-reach*.69)
   facet(tail,tip,.065*n*k,c,white,k)
  }
  if(f.accent&&f.hard&&!b.busy&&!b.danger&&['axe','maul'].includes(f.source)){
   const base=floor(o,a,0,.08)
   for(const side of [-1,1]){
    const dust=offset(base,a+PI*.5,side*(.18+.49*u),.12+sin(PI*t)*.23)
    quad(dust,.25*k,.132*k,side*.31,0xe8c28e,k*.62,.71,5)
   }
  }
  const decay=1-soft(sat(f.t/.12))
  if(!decay)return
  const count=b.busy||!f.accent?2:f.hard?6:3
  for(let i=0;i<count;i++){
   const h=17*i+(f.tag||0),s=noise(h),d=noise(h+3)
   const dir=a+(block?PI:0)+(s-.5)*(f.hard?2.86:1.87)
   const reach=n*(.26+1.13*d)
   const point=offset(p,dir,reach*u,(.28+.99*s)*n*u-.68*t*t)
   if(poison)quad(point,.061*decay,.092*decay,dir,c,decay,.94,5)
   else{
    const tip=offset(point,dir,(.13+.47*d)*n*k,(s*.34-.17*t)*k)
    facet(point,tip,(ice?.098:.054)*n*decay,c,white,decay)
   }
  }
 }
 function slash(f,t){
  const o=foot(f,.96,(f.rootY??f.y+42)-f.y),a=f.angle,r=f.reach/METRE
  const arm=f.arm,spin=f.type==='spin',hard=f.type==='heavy',reverse=f.type==='reverse'
  const sign=reverse?-1:1,axe=arm==='axe',twin=arm==='daggers',sickle=arm==='crescent'
  const ember=f.role==='warrior'&&spin
  const c=ember?0xe1581a:spin?0x1cccd9:axe?0xf45817:twin?0xef396f:sickle?0xab48ec:color(f.color)
  const edge=ember?0xffdf6b:spin?0xe4fffe:twin||sickle?0xffdafa:0xffffcc
  const u=b.quiet?.51:1-(1-t)**3,k=(1-soft((t-.19)/.81))*(b.quiet?.52:1)
  if(f.action==='D06'){
   // The leading edge of the shield pushes a short convex pressure wave.
   const nose=r*(.46+.45*u)
   for(let j=0;j<2;j++){
    const d=nose-j*.39
    stroke(16,x=>{
     const arc=(x-.5)*2.16
     const p=offset(o,a,d-.63*(1-cos(arc)),.079)
     const q=offset(p,a+PI/2,sin(arc)*.93)
     q.w=sin(PI*x)**.63;return q
    },j?.086:.25,j?0x227bca:0x11bec6,k,0xe1fffb)
   }
   if(!b.quiet)for(const sign of [-1,1]){
    const p=offset(o,a,nose-.4,.1)
    stroke(9,x=>{
     const q=offset(p,a+PI/2,sign*(.79-.53*x),.36*sin(PI*x))
     const m=offset(q,a,-.91*x)
     m.w=1-x;return m
    },.107,0x189bb7,k,0xffed9a)
   }
   return
  }
  if(f.action==='E07'){
   const soil=foot(f,.05,f.rootY-f.y),d=r*(.21+.79*u)
   if(ember){
    fracture(soil,r,t,a,21,.94)
    step(soil,r,t,0xff6418,k)
    if(!b.quiet)light(soil,k*.65,0xff5823)
    return
   }
   for(let i=0;i<3;i++){
    crescent(soil,a+i*TAU/3,2.01,d,.7*k,.21+.096*k,.18,0xbc5e26,0xffdf80,k,16)
   }
   b.debris(soil,r,9,t,0x8b4727,0xffc662,k,13)
   if(!b.quiet){
    const p=offset(soil,a,.39,.22)
    glow(p,1.14,0xffc45e,k*.51)
    light(p,k*.69,0xffaf36)
   }
   return
  }
  if(f.action==='D07'){
   crescent(o,a+.97,-2.59,r*(.71+.28*u),.64,-.19,1.52,0x168acc,0xe7ffff,k,22,-.42)
   crescent(o,a+.72,-2.18,r*.82,.22,.2,1.31,0x36d8f9,0xffe989,k)
   return
  }
  if(f.action==='A03'&&f.role==='warrior'){
   const nose=offset(o,a,r*(.63+.3*u),-.17)
   facet(offset(o,a,.1,-.17),nose,.31*k,0xc9350e,0xffcb46,k,.67)
   for(const side of [-1,1]){
    crescent(o,a-.16*side,.94*side,r*(.56+.36*u),.43,-.23,-.53,0xf74512,0xffe79a,k,13)
   }
   return
  }
  if(f.action==='A03'&&(f.role==='assassin'||f.role==='mage')){
   const shade=f.role==='assassin'
   for(let j=0;j<2;j++){
    const p=offset(o,a+PI/2,(j?1:-1)*.23,shade?(j?-.18:.18):0)
    const q=offset(o,a,r*(.72+.26*u),shade?(j?.36:-.36):.16)
    facet(p,q,(shade?.137:.219)*k,shade?0xc01787:0x5866ea,shade?0xffcce7:0x99efff,k,shade?.7:.21)
   }
   return
  }
  if(f.type==='thrust'||arm==='fist'){
   const head=r*(.83+.17*u),off=arm==='fist'?.27*sign:0
   const end=offset(o,a,head,off)
   facet(offset(o,a,r*.17,off),end,(arm==='fist'?.24:.15)*k,c,edge,k,.76)
   for(let j of [-1,1])stroke(6,x=>{
    const p=offset(o,a,r*(.22+.73*x),off+j*(.31-.22*x))
    p.w=sin(PI*x);return p
   },.052,c,k,edge)
   return
  }
  if(twin&&!spin){
   for(let j=0;j<2;j++){
    const tt=b.quiet?.5:(t-j*.203)*1.38
    if(tt<0||tt>=1)continue
    const tilt=sign*(j?-1:1),turn=1-(1-tt)**3
    const radius=r*(.685+.235*turn-j*.072)
    const sweep=1.71*tilt
    crescent(o,a-sweep*(.674-turn*.34),sweep,radius,.29-.089*j,.18-j*.27,1.16*tilt,j?0x0fa5a3:0x7442c1,j?0xaeffef:0xffddfc,(1-soft(tt))*.92,18)
   }
   return
  }
  const spread=f.spread??(spin?PI:1.48),arc=sign*(1.48+.47*u)*spread
  const reach=r*(.69+.26*u),start=a-arc*.5+sign*(u-.5)*.71
  const w=(hard?.82:axe?.71:twin?.39:.55)*(.53+.47*k)
  const rise=sign*(spin?.23:twin?1.39:axe?.47:.79)
  crescent(o,start,arc,reach,w,0,rise,c,edge,k,spin?36:23,sickle?.36:-.13)
  if(!b.busy&&!b.quiet){
   crescent(o,start+arc*.13,arc*.81,reach*.86,w*.22,.035,rise*.88,c,edge,k*.76,16,sickle?.23:-.12)
   if(hard||axe||sickle)crescent(o,start+arc*.24,arc*.69,reach*1.047,.1,-.1,rise*.71,c,edge,k*.68)
  }
 }
 function thrust(f,t){
  const o=foot(f,1),p=foot({x:f.tx,y:f.ty},1),c=color(f.color)
  const k=1-soft(t),a=Math.atan2(p.z-o.z,p.x-o.x)
  stroke(7,u=>{const q=v().lerpVectors(o,p,u);q.w=.12+sin(PI*u);return q},.115*k,c,k,0xfffee6)
  facet(offset(p,a,-.89),p,.154*k,c,0xfffbcc,k,.52)
  if(!b.quiet)for(let j=0;j<2;j++){
   const u=sat(t*2.31-j*.22)
   const q=v().lerpVectors(o,p,u)
   stroke(13,s=>{
    const d=TAU*s+t*5
    return offset(q,a+PI*.5,cos(d)*.24,sin(d)*.24)
   },.031,c,k*(1-u))
  }
 }
 // Angular basalt wedges, with independent top lips, side faces and cracks.
 function fracture(o,r,t,angle=0,seed=0,strength=1){
  const k=(1-soft((t-.44)/.56))*strength
  const u=b.quiet?1:1-(1-t)**4,amount=b.busy?4:7
  // Open a broken seam along the direction of travel. Secondary cracks
  // branch off different points of the seam, never a radial centre.
  const point=(x,i)=>{
   const p=offset(o,angle,r*(x*1.79-.87)*u)
   return floor(p,angle+PI*.5,r*.22*(noise(i+seed*23)-.5),.064)
  }
  stroke(12,(x,i)=>{
   const p=point(x,i)
   p.w=sin(PI*x)*(.72+.39*noise(i+seed*17))
   return p
  },.095,0x67271b,k,0xff9433)
  for(let j=0;j<amount;j++){
   const h=noise(j+seed*8),a=angle+TAU*(j+.52*h)/amount
   const d=r*(.42+.48*h),s=(.13+.138*h)*Math.min(r,2.2)*Math.sqrt(strength)
   const root=point((j+1)/(amount+1),j+1)
   stroke(4,(x,i)=>{
    const p=floor(root,angle+(j%2?1:-1)*(.64+.57*noise(i+j*31)),x*d*u*.51,.067)
    p.w=(1-x)*1.05;return p
   },.057,0x6d2d1e,k,0xed6a22)
   const z=soft((t-.042*h)/.17)*(1-soft((t-.28)/.68))
   const height=b.quiet?.24:(.24+h*.84)*z
   const p=floor(o,a,d*.83,.048)
   const tip=offset(p,a,s*.49,height)
   const n=b.busy?4:7
   // Work from the far lip to the front. Taper both the base and the
   // chipped bevel so the emerging stones don't read as floating blocks.
   const rockPoint=(i,layer)=>{
    const phi=a+TAU*(i%n)/n,bias=noise(j*41+i%n)
    const rad=s*(.63+.37*bias)
    if(!layer)return offset(p,phi,rad)
    const q=offset(tip,phi,rad*(layer===1?.77:.49),(-.19+.18*bias-.12*cos(phi-a))*height)
    if(layer===1)q.y-=.2*height
    return q
   }
   for(let pass=0;pass<2;pass++)for(let i=0;i<n;i++){
    const sun=cos(a+TAU*(i+.5)/n+1.8)
    if((sin(a+TAU*(i+.5)/n)>0)!==!!pass)continue
    const x=rockPoint(i,1),y=rockPoint(i+1,1),u=rockPoint(i,2),w=rockPoint(i+1,2)
    const shade=sun>.47?0x98513c:sun>-.43?0x653831:0x382d36
    patch(rockPoint(i,0),x,rockPoint(i+1,0),y,0xf56a23,shade,k,k)
    patch(x,u,y,w,shade,sun>0?0xfcac52:0xa9532a,k,k)
    patch(u,tip,w,tip,sun>0?0xcb8756:0x995336,0x79432d,k,k)
   }
   if(!b.quiet){
    const q=floor(o,a,d*(.65+.56*u),.21+t*.51)
    quad(q,.6*u,.27*u,a,0xd7b68e,.44*k,1,10)
   }
  }
  b.debris(o,r,seed+2,t,0x944e1e,0xffcc57,k)
  light(o,.87*k*(1-u),0xff6813)
 }
 function inscription(f,t){
  const o=foot(f),r=f.r/METRE,c=color(f.color),k=1-soft((t-.7)/.3)
  // Paired arcs and a split lozenge keep the centre of the strike clear.
  for(let j=0;j<2;j++){
   const a=PI*j+(b.quiet?0:t*.59)
   crescent(o,a,2.83,r,.131,.05,.04,c,0xe8faff,k)
   stroke(12,u=>floor(o,a+u*2.83,r*.81),.029,c,k)
   const p=floor(o,a,r*.7)
   facet(p,floor(o,a,r*.98),.103,c,0xfff1da,k)
  }
 }
 function electricity(f,t){
  const from=f.lift??37,to=f.targetLift??37
  const p=foot(f,Math.max(.09,from/37),from)
  const q=foot({x:f.tx,y:f.ty},Math.max(.09,to/37),to)
  const bounce=f.relay==='G13',k=1-soft(t),c=color(f.color)
  stroke(11,(u,i)=>{
   const a=v().lerpVectors(p,q,u),h=sin(PI*u)
   a.y+=bounce?.49*h:(noise(i+Math.floor(t*4))-.5)*.58*h
   if(f.drop)a.x+=h*(noise(2*i)-.5)*.44
   a.w=.37+.68*h;return a
  },bounce?.098:.079,c,k,0xebffff)
  if(f.drop)light(q,.59*k,c)
 }
 // Off-hand meteor procs and the converted finisher use a different delay
 // and target from G06. Use each pending event's time and ground position.
 function comet(f,t){
  const q=foot(f),r=f.r/METRE,c=color(f.color)
  const u=b.quiet?t:1-(.39*t+.61*t*t)
  rim(q,r,c,.64,.08,32,.043)
  if(b.quiet)return
  const p=offset(q,.13,u*2.31,.36+u*6.64),rad=.38+.085*(1-u)
  const k=soft(t*6)
  for(let i=0;i<3;i++){
   stroke(9,x=>{
    const h=(i-1)*rad*(1-x)
    const d=offset(p,.13,x*.9+h,2.45*x)
    d.z+=.14*sin(x*8+i*2-t*11)*(1-x)
    d.w=(1-x)**1.2
    return d
   },i===1?.47:.23,i===1?c:0xff963e,k*.74,0xffe799)
  }
  glow(p,rad*2.96,c,k*.66)
  const face=v().copy(p).addScaledVector(b.eye,rad*.92)
  for(let i=0;i<9;i++){
   const edge=j=>screen(p,TAU*j/9+t*1.9,rad*(.88+.18*noise(j%9)))
   const x=edge(i),y=edge(i+1)
   const a=v().lerpVectors(x,face,.22),z=v().lerpVectors(y,face,.22)
   patch(x,a,y,z,0xffcd6e,c,k,k)
   patch(a,face,z,face,cos(i*.71+t*1.9)>.14?0x854755:0x49263c,0x502e3b,k,k)
  }
  light(p,.83*k,c)
 }
 function surge(f,t){
  const o=foot(f),r=f.r/METRE,d=f.inner/METRE,c=color(f.color)
  const u=b.quiet?.56:1-(1-t)**3,k=1-soft((t-.14)/.86)
  const front=d+(r-d)*u
  if(f.landmark){
   // A friendly pulse reads from the centre out. No filled region and
   // no closed circle that could be mistaken for a second warning.
   const waves=b.quiet||b.busy?3:5
   const radius=(b.quiet?1:.21+.79*u)*r
   for(let j=0;j<waves;j++){
    const a=j*TAU/waves
    stroke(8,s=>floor(o,a+(s-.5)*3.9/waves,radius,.128),.065+.043*k,c,k*(b.danger?.39:.64))
   }
   return
  }
  if(f.lantern!=null){
   // A successful switch has no blast radius. Lift motes off its cap.
   const n=b.quiet||b.busy?3:5
   for(let i=0;i<n;i++){
    const a=i*TAU/n+.26,x=floor(o,a,front*.62)
    x.y+=b.quiet?.48:.12+u*(.19+.42*noise(i+9))
    facet(x,offset(x,a,.08,.47+.26*noise(i+16)),.116*k,c,0xfff9cf,k)
   }
   return
  }
  // The hole in an annular attack must stay empty even during the eruption.
  let p,q
  for(let i=0;i<=48;i++){
   const a=TAU*i/48,x=floor(o,a,d),y=floor(o,a,front)
   if(i)patch(p,q,x,y,c,c,k*.08,k*(b.quiet?.28:.53))
   p=x;q=y
  }
  rim(o,d,c,k*.81,.1,40,.037)
  rim(o,front,c,k,.14,48,.086)
  if(b.quiet||b.busy)return
  for(let i=0;i<23;i++){
   const a=i*2.4,x=floor(o,a,d+(front-d)*(.24+.73*noise(i)))
   const h=(.32+.62*noise(i+17))*sin(t*PI)
   facet(x,offset(x,a,.18*(r-front),h),.067*k,c,0xfffce2,k)
  }
 }
 // Equipment and perfect-block guards are lighter than the G07 shell.
 // A pair of curved plates affords a view of the feet and cast direction.
 function barrier(){
  const p=foot(hero,1.16),f=sat(hero.shield/Math.max(hero.shieldMax,1))
  const k=(.59+.29*f)*(.68+.32*sat(hero.guard/.26))*(b.danger?.68:1)
  const t=b.quiet?0:elapsed*1.22,r=1.47+.037*sin(t)
  for(let i=0;i<2;i++){
   const a=PI*i-.93+.086*sin(t+i),n=15
   let edge,lip,back
   for(let j=0;j<=n;j++){
    const u=j/n,angle=a+2.12*u,w=sin(PI*u)**.65
    const q=screen(p,angle,r),l=screen(p,angle,r-.046*w),m=screen(p,angle,r-.27*w)
    l.addScaledVector(b.eye,.252*w)
    m.addScaledVector(b.eye,.77*w)
    if(j){
     patch(edge,lip,q,l,0x9ffbf8,0xe2ffff,.88*k,k,.92)
     patch(lip,back,l,m,0x44cefb,0x6be6fd,.61*k,.01*k,.93)
    }
    edge=q;lip=l;back=m
   }
   if(!b.quiet){
    const q=screen(p,a+1.57+.17*cos(t+i),r-.083)
    glow(q,.31,0x48ccf3,.51*k)
    quad(q,.061,.037,a,0xf3ffff,k,.91,5)
   }
  }
 }
 function motion(){
  const id=anim?.id
  if(b.quiet||!['C08','A03','E07','D02','D03'].includes(id))return
  const h=foot(hero),aim=anim.aim||vector(hero.dir),a=Math.atan2(aim.y,aim.x)
  if(id==='D02'||id==='D03'){
   const k=sat(hero.charge||0)
   for(let j=0;j<2;j++)crescent(h,j*PI+elapsed*3.7,1.98,.98+.28*(1-k),.101,.1+.28*k,.41,0xffa22a,0xfff7cf,k)
   return
  }
  const roll=id==='C08',jump=id==='E07'
  const hue=roll?0xe5dcc1:job==='assassin'?0xd861b7:job==='warrior'?0xff952c:job==='ranger'?0x4ecf79:job==='mage'?0x6ea6ff:0x85deff
  const u=sat(anim.t/(roll?.36:jump?.66:.3)),alpha=sin(u*PI)
  if(alpha<.01)return
  for(const sign of [-1,1]){
   stroke(11,x=>{
    const side=(.4+.23*x)*sign
    const q=offset(h,a,-x*(roll?1.28:jump?1.16:1.81),jump?(.36+sin(u*PI)*1.6)*(1-x):.3+.21*sin(PI*x))
    const p=offset(q,a+PI/2,side);p.w=sin(PI*x)
    return p
   },roll?.054:.084,hue,alpha*.76,0xfff8e4)
  }
 }
 function draw(f,t){
  switch(f.type){
   case 'contact':impact(f,t);break
   case 'slash':case 'reverse':case 'spin':case 'heavy':case 'thrust':slash(f,t);break
   case 'streak':thrust(f,t);break
   case 'fissure':fracture(foot(f),f.r/METRE,t,f.angle,f.lane,f.aftershock?.54:1);break
   case 'rune':inscription(f,t);break
   case 'bolt':electricity(f,t);break
   case 'meteor':comet(f,t);break
   case 'nova':surge(f,t);break
   case 'burst':case 'fieldPulse':step(foot(f,.08,f.lift||0),f.r/METRE,t,color(f.color),b.danger?.53:.89);break
   default:return false
  }
  return true
 }
 return {motion,barrier,fracture,draw}
}
