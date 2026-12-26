'use strict'
let bolts=[]
// Segment-to-circle intersections prevent tunnelling at low frame rates.
function along(p,a,b){
 const dx=b.x-a.x,dy=b.y-a.y,k=bound(((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1),0,1)
 return Math.hypot(p.x-a.x-k*dx,p.y-a.y-k*dy)
}
// Clip cast paths, not just the final position. The first pot or crate a
// projectile meets can shatter. Aiming is always read-only (stopAtWall).
function clipCast(from,p,margin=.13){
 if(!stopAtWall(from,p,margin))return false
 if(!trial&&!lab){
  const {x,z}=toMetres(p)
  for(const o of island.nearby(x,z)){
   if(o.prop&&!o.prop.broken&&o.tag!=='chest'&&Math.hypot(x-o.x,z-o.z)<o.r+margin+.225)crack(o.prop)
  }
 }
 return true
}
function relay(s,m,scale,context,passed){
 const color=magicColors[s.i.id]
 const chain=new Set(passed)
 let n=0
 while(m&&n<s.b+context.extra){
  const next=nearest(m).find(o=>o!==m&&!chain.has(o.uid)&&dist(o,m)<245&&clearShot(m,o,.1))
  if(!next)return
  if(s.i.id==='G04')SpellStage.link(m,next,n+1,scale)
  else effect('bolt',m.x,m.y-37,.23,{tx:next.x,ty:next.y-37,color,relay:s.i.id})
  shot(s,next,scale,context);chain.add(next.uid);m=next;n++
 }
}
function shoot(s,scale,context,a){
 const id=s.i.id,color=magicColors[id],orbit=s.form==='T02',returns=s.form==='T01'||id==='G18'&&!s.form
 context.extra=0
 for(let j=0;j<s.p;j++){
  const angle=Math.atan2(a.y,a.x)+(orbit?j*TAU/s.p:(j-(s.p-1)/2)*.22)
  const x=hero.x,y=hero.y,vx=Math.cos(angle),vy=Math.sin(angle)
  const p={s,id,color,x,y,angle,vx,vy,orbit,returns,back:false,t:0,travel:0,scale,context,
   radius:bound(a.range,72,126),max:returns?bound(a.range,80,555):650,passed:new Set(),trail:[]}
  if(id==='G04'&&!orbit){
   const end={x:x+vx*563,y:y+vy*563}
   stopAtWall(hero,end,.12)
   const hitList=nearest().filter(m=>along(m,hero,end)<(m.k===3?62:39)&&clearShot(hero,m,.1))
   const first=hitList[0],to=first||end
   elementLine(id,hero,to,s)
   SpellStage.link(hero,to,0,scale,!!first)
   if(first){shot(s,first,scale,context);relay(s,first,scale,context,[first.uid])}
  }else{
   if(SpellStage.projectile(p))SpellStage.launch(p,j)
   else SpellStage.emerge(p)
   bolts.push(p)
  }
 }
}
function updateBolts(dt){
 for(const p of bolts){
  const prev={x:p.x,y:p.y}
  p.t+=dt
  if(p.orbit){
   const k=p.angle+p.t*5.4,r=p.radius*Math.min(1,p.t*7,Math.max(0,(2.4-p.t)*5))
   const angle=k+Math.PI/2
   p.vx=Math.cos(angle);p.vy=Math.sin(angle)
   p.x=hero.x+Math.cos(k)*r;p.y=hero.y+Math.sin(k)*r
   clipCast(hero,p,.09)
   if(p.t>=2.4)p.done=true
  }else{
   if(p.back){
    const a=direction(hero.x-p.x,hero.y-p.y)
    p.vx=a.x;p.vy=a.y
   }
   if(p.arm==='crossbow'&&p.event?.follow15?.limit)p.max=p.event.follow15.limit
   const length=p.back?dist(hero,p):p.max-p.travel
   const step=Math.min(dt*(p.back?895:p.speed|| (p.id==='G03'?975:744)),length)
   p.x+=p.vx*step;p.y+=p.vy*step;p.travel+=step
   if(p.t>2)p.done=true
   if(clipCast(prev,p,p.moon?.18:.12)||length<=step){
    if(p.returns&&!p.back)p.turn=true
    else p.done=true
   }
  }
  if(SpellStage.projectile(p))SpellStage.track(p)
  p.trail.push(prev);if(p.trail.length>8)p.trail.shift()
  if(p.arm){if(!Techniques.move(p,prev))moveDart(p,prev);continue}
  if(p.moon){sweepMoon(p,prev);continue}
  if(p.done||p.id==='G03'&&pondAt(p)>=0||p.id==='G04'&&p.orbit)elementAt(p.id,p,37,p.s)
  if(!trial&&!lab&&p.id!=='G04')for(const t of island.trinkets)if(!t.broken&&t.key!=='chest'&&Math.abs(t.x*METRE-p.x)<39&&Math.abs(t.z*METRE-p.y)<39)crack(t)
  for(const m of nearest(prev)){
   if(p.passed.has(m.uid)||along(m,prev,p)>(m.k===3?53:32)||!clearShot(p.orbit?hero:prev,m,.075))continue
   p.passed.add(m.uid)
   if(p.back&&!p.golden){
    p.golden=true;p.color='#ffd66b';run.returns=(run.returns||0)+1
    if(!p.context.chimed){p.context.chimed=true;sound('focus',p.x)}
   }
   if(SpellStage.projectile(p))SpellStage.strike(p,m)
   const power=p.scale*(p.orbit?.78:p.back?.85:1)
   shot(p.s,m,power*(p.id==='G22'?1+Math.min(3,p.passed.size-1)*.15:1),p.context);relay(p.s,m,power,p.context,p.passed)
   if(p.orbit)later(.72,()=>p.passed.delete(m.uid))
   if(!p.orbit&&!p.returns&&!['G15','G22'].includes(p.id)){p.done=true;break}
  }
  if(p.turn){
   p.back=true;p.turn=false;p.passed.clear()
   sparkle(p.x,p.y-38,p.color,6);sound('turn',p.x)
  }
  if(p.done&&SpellStage.projectile(p))SpellStage.finish(p)
  if(p.done&&!p.orbit)sparkle(p.x,p.y-38,p.color,4)
 }
 bolts=bolts.filter(p=>!p.done)
}
function procPath(id,pos){
 const info=paths[id]
 if(!info||elapsedFight<(hero.notices[id]||0))return
 hero.notices[id]=elapsedFight+1.4
 effect('combo',pos.x,Math.max(98,pos.y-128),.78,{str:info[0],color:info[4]})
 stageStats.paths++;sound('path',pos.x)
}
function afterStrike(mode,power,d,victims,viaArm=false){
 const h=hero,from={x:h.x,y:h.y}
 if(mode==='heavy'&&victims.length)gainEnergy()
 if(anim.id==='D01'&&victims.length&&talent('focus'))for(const s of skills)s.cd=Math.max(0,s.cd-.65)
 for(const s of skills){
  if(s.form==='T03'&&s.mine)detonate(s)
  if(s.form==='T06'&&s.zone){
   const pet=s.zone.pets[0]
   if(pet.hp>0){
    const origin={x:h.x+d.x*96,y:h.y+d.y*96}
    stopAtWall(h,origin,.22);pet.x=origin.x;pet.y=origin.y;pet.reach=.24
    burst(s,origin,96,s.v*s.n*1.25*(s.frenzy>elapsedFight?1.25:1),magicColors[s.i.id])
   }
  }
 }
 if(!viaArm&&h.shade&&mode==='heavy'){
  effect('ghost',h.x,h.y,.63,{d,id:anim.id,dir:anim.dir,index:anim.index})
  later(.36,()=>{
   effect('reverse',from.x,from.y-40,.26,{angle:Math.atan2(d.y,d.x),reach:175,color:'#ff67c3'})
   sound('slash',from.x)
   for(const m of nearest(from))if(dist(from,m)<184&&clearShot(from,m,.09)&&(m.x-from.x)*d.x+(m.y-from.y)*d.y>0)hit(m,power*.7,'#fca2fb',0,null,'幻鋒')
  })
 }
 resolveElements(mode,victims)
 if(!viaArm&&h.paths.grove&&anim.id==='D01'&&allies().length){
  healPlayer(6);procPath('grove',h)
  for(const p of allies()){p.hp=Math.min(p.max,p.hp+6);p.x=h.x;p.y=h.y}
 }
 if(anim.id==='A03'&&h.paths.tide&&h.undertow>0){
  h.undertow=0;procPath('tide',h)
  for(const o of nearest())if(o.wet>0&&dist(h,o)<385&&o.k!==3){
   const v=direction(o.x-h.x,o.y-h.y)
   o.x=h.x+v.x*52;o.y=h.y+v.y*52;o.stun=.31;constrain(o)
  }
  effect('burst',h.x,h.y,.39,{r:175,color:paths.tide[4]})
 }
}
function afterRoll(){
 Techniques.roll()
 Schools.roll()
 if(job==='assassin'||job==='ranger')focusGain(2)
 const h=hero
 if(!trial&&h.fold&&h.rollStart)h.trace={...h.rollStart,expires:elapsedFight+1.2}
 if(h.inDanger&&!hazards.some(o=>exposed(h,o))){
  h.riposteUntil=elapsedFight+1.3
  effect('combo',h.x,h.y-95,.58,{str:'閃身反擊',color:'#8affed'});sound('evade',h.x)
  if(job==='warrior'){focusGain();extendShield(12,Math.max(h.guard,2.4))}
  if(Relics.has('rime'))extendShield(18,Math.max(h.guard,3))
  if(talent('current'))h.dash=Math.max(0,h.dash-h.dashTime*.5)
  gainEnergy()
 }
 if(h.rupture){
  const p={x:h.x,y:h.y}
  const wave=()=>{
   effect('burst',p.x,p.y,.42,{r:112,color:'#ffd867'});sound('crash',p.x)
   for(const o of nearest(p))if(dist(o,p)<112){
    const v=direction(o.x-p.x,o.y-p.y)
    if(o.k!==3){o.x+=v.x*34;o.y+=v.y*34;constrain(o)}
    hit(o,h.power*.52,'#ffce67',0,null,'裂地')
   }
  }
  wave();if(h.inDanger)later(.23,wave)
 }
 if(h.charged){
  h.charged=false;procPath('storm',h)
  const color=paths.storm[4],p=h.rollStart
  effect('bolt',p.x,p.y-31,.53,{tx:h.x,ty:h.y-31,color,lift:31,targetLift:31})
  for(const o of nearest())if(along(o,p,h)<80)hit(o,67,color,0,null,'踏雷行者')
 }
}
function afterParry(perfect){
 if(perfect)Techniques.parry()
 if(hero.school)hero.school.counter=true
 FirstSteps.mark('guard')
 for(const s of skills)if(s.form==='T05'&&s.mine)detonate(s,perfect)
 if(perfect){
  if(hero.school?.id==='knight0')Schools.pulse(hero,178,1.88,'push','knight0')
  impact(1.3);stageStats.parries++;gainEnergy(2)
  if(job==='knight')focusGain()
  if(talent('heart')&&elapsedFight>=(hero.nextHeal||0)){healPlayer(8);hero.nextHeal=elapsedFight+2}
  if(hero.paths.aegis){
   procPath('aegis',hero)
   extendShield(15,Math.max(3,hero.guard))
   for(const s of skills)if(s.i.id==='G07')s.cd=0
  }
 }
}

function resolveElements(mode,victims){
 const h=hero
 for(const m of victims){
  if(h.paths.cinder&&m.fire>0){
   m.fire=0;procPath('cinder',m);burst({slow:0,damage:0,source:'餘燼之舞'},m,103,44,paths.cinder[4])
  }
  if(h.paths.glacier&&mode==='heavy'&&m.slow>0&&m.immune<=0){
   for(const o of nearest(m))if(dist(o,m)<132&&o.immune<=0){o.frozen=1;o.immune=4}
   effect('burst',m.x,m.y,.45,{r:132,color:paths.glacier[4]});procPath('glacier',m)
  }
 }
}
function launchMoon(mode,power,d){
 const {x,y}=hero
 bolts.push({moon:mode,third:anim.id==='D01',x,y,start:{x,y},vx:d.x,vy:d.y,t:0,travel:0,max:47*7.5,
  power:power*.76,passed:new Set(),color:mode==='heavy'?'#ffbd45':'#7474ff',trail:[]})
 sound('moon',x)
}
function sweepMoon(p,prev){
 const width=p.moon==='heavy'?78:56
 const victims=[]
 for(const m of nearest(prev)){
  if(p.passed.has(m.uid)||along(m,prev,p)>width+(m.k===3?19:0)||!clearShot(prev,m,.075))continue
  if((m.x-p.start.x)*p.vx+(m.y-p.start.y)*p.vy<0)continue
  if(!p.passed.size){
   if(p.event)learnContact(p.event,m)
   else if(p.moon==='heavy')gainEnergy()
  }
  p.passed.add(m.uid);victims.push(m)
  hit(m,p.power,p.color,0,null,'弦月')
  m.stun=Math.max(m.stun,.058)
 }
 if(victims.length){impact(.5);resolveElements(p.moon,victims)}
 if(p.done)sparkle(p.x,p.y-38,p.color,6)
}
function foldBack(){
 const h=hero,p=h.trace
 if(!p||trial||p.expires<=elapsedFight||h.dash<=0)return
 if(h.ray)stopRay()
 h.trace=null;h.pending=null;h.inv=Math.max(h.inv,.16)
 effect('fold',p.x,p.y-43,.33,{tx:h.x,ty:h.y-43})
 sparkle(h.x,h.y-52,'#a55eff',10)
 h.x=p.x;h.y=p.y;playMove('C04',h.dir)
 sparkle(h.x,h.y-52,'#7ffff9',12);sound('fold',h.x)
}

// Render against the simulator's swept positions, including the turn frame
// of a returning disc. No visual history survives a despawn or a rewind.
function createFlightArt(b){
 const {foot,offset,screen,facet,crescent,stroke,v,quad,glow,flare,noise,soft,sat}=b
 const {sin,cos,PI}=Math
 const shapes={G13:'buckler',G15:'lance',G18:'wheel',G19:'prism',G22:'wind',G25:'venom'}
 const ink={
  buckler:[0x275ca2,0x85eaff],lance:[0x279bdc,0xdbffff],wheel:[0xec3714,0xffda42],
  prism:[0x814be0,0x9afcff],wind:[0x078e71,0xa0ffc6],venom:[0x992793,0xc6ff68],
  wand:[0x8342dd,0xffb0fa],orb:[0x4b46d8,0xbfeaff],sun:[0xe18b26,0xfff180],
  longbow:[0x288569,0xc4ff80],shortbow:[0x237856,0xfeffad],crossbow:[0x994428,0xffca5d],
  stars:[0xab357a,0xff9bd6],star:[0xe57e33,0xffeb83]
 }
 const kind=p=>p.arm||shapes[p.id]
 function supports(p){return !!p.moon||!!ink[kind(p)]}
 function disc(o,k,t,wheel,back){
  const n=b.busy?14:24,r=(wheel?.49:.43)*k
  const phase=t*(wheel?9:5)
  const rim=back?0xffcb39:wheel?0xff8612:0xffcf65
  function edge(a,scale){
   return v(o.x+cos(a)*r*scale,o.y+.54*sin(a)*r*scale,o.z-.54*sin(a)*r*scale)
  }
  // A continuous annulus with a cool hollow centre. Burning fragments roll
  // off the leading rim in the same direction as the blade's rotation.
  const face=v().copy(o).addScaledVector(b.eye,.14*k)
  for(let j=0;j<n;j++){
   const a=TAU*j/n,h=a+TAU/n,lip=wheel?.63:.85
   const p=edge(a,lip),q=edge(h,lip)
   if(!wheel)b.patch(face,p,face,q,0x227abf,0x153f7a,1)
   else b.patch(edge(a,.53),p,edge(h,.53),q,0xb83208,0xff3709,1,1)
   b.patch(p,edge(a,1),q,edge(h,1),rim,0xfff5ae,1,1)
   if(wheel)b.patch(edge(a,1),edge(a,1.15),edge(h,1),edge(h,1.15),0xffd721,0xff4e0a,.96,.04,.78)
  }
  if(wheel){
   for(let i=0;i<3;i++){
    stroke(10,u=>{
     const p=edge(phase+TAU*i/3+1.87*u,.91+.33*(1-u))
     p.w=sin(u*PI);return p
    },.082*k,0xff5311,.99,0xffe85a)
   }
   if(!b.quiet)for(let i=0;i<6;i++){
    const u=(t*3+noise(i))%1,p=edge(phase*.68+TAU*i/6,1+.47*u)
    quad(p,.075*k,.03*k,phase,0xffbb3b,sin(PI*u),.85,5)
   }
  }else{
   stroke(12,u=>edge(phase+u*3.7,.66),.026,0x85f6fe,.93)
   quad(face,.148*k,.127*k,0,rim,1,1,5)
   quad(face,.078*k,.065*k,0,0xfff6bc,1,1,5)
   glow(face,.46*k,rim,.15)
  }
 }
 function arrow(o,a,k,style,c,light,pierce){
  const lance=style==='lance',bolt=style==='crossbow',wind=style==='wind'
  const len=k*(lance?1.39:bolt?.68:style==='shortbow'?.81:1.21)
  const base=offset(o,a,-len),head=offset(o,a,k*(lance?.47:.31))
  const width=k*(bolt?.208:lance?.208:style==='shortbow'?.107:wind?.173:.142)
  if(!wind&&!lance)stroke(2,u=>v().lerpVectors(base,o,u),width*.79,0x402932,.84)
  stroke(2,u=>v().lerpVectors(base,o,u),width*.42,c,1,light)
  facet(offset(o,a,-k*(lance?.51:.26)),head,width,c,light,1,lance?.34:.24)
  for(const sign of [-1,1]){
   const fin=offset(base,a+sign*PI/2,width*1.26)
   facet(fin,offset(o,a,-len*.65),width*.48,c,light,.97)
   if(wind||lance){
    const n=wind?1+pierce:1
    for(let j=0;j<n;j++){
     stroke(8,u=>{
      const q=offset(o,a,-len*u*(1.32+.18*j))
      const p=offset(q,a+sign*PI/2,(.11+.105*j+sin(PI*u)*.21)*k,sign*k*(u-.5)*.3)
      p.w=sin(PI*u);return p
     },k*(j?.027:.055),j?light:c,.85,0xfffee7)
    }
   }
  }
  if(bolt)quad(o,.11*k,.09*k,0,0xff992a,1,1,5)
 }
 function moon(p){
  const a=Math.atan2(p.vy,p.vx),r=(p.moon==='heavy'?78:56)/METRE
  const sign=p.moon==='reverse'?-1:1,c=b.color(p.color)
  const centre=offset(foot(p,1.13),a,-r)
  const k=.1+.9*soft((p.max-p.travel)/52)
  const turn=b.quiet?0:.29*sin(p.t*13)
  crescent(centre,a-sign*1.55,sign*3.1,r,.48,0,sign*(.82+turn),c,0xfffce7,k,26,.24)
  if(!b.quiet){
   crescent(centre,a-sign*1.43,sign*2.86,r*.8,.17,0,sign*(.72+turn),c,0xffcc80,.66*k,15,.17)
   for(let j=0;j<6;j++){
    const u=(j*.37+3*p.t)%1,v=(noise(j+53)-.5)*2.27
    const edge=offset(centre,a+v,r,.31*v)
    facet(offset(edge,a,-u*1.11-.45),offset(edge,a,-u*1.11),.032,c,0xf9fff0,sin(PI*u)*k)
   }
  }
 }
 function fly(p,source){
  if(p.moon)return moon(p)
  const style=kind(p),[c,lit]=ink[style],light=p.back?0xffef82:lit
  const a=Math.atan2(p.vy,p.vx),o=foot(p,1.04)
  // Blend only the first metre out of the casting socket. Never attach
  // a returning or orbiting shot to an actor who has moved since release.
  const start=source&&!p.back&&p.travel<1.62*METRE
  if(start)o.lerp(source,(1-sat(p.travel/(1.62*METRE)))**2)
  const echo=p.event?.suppress||p.scale<1||p.orbit
  const k=(echo?.69:1)*(p.back?.94:1)*(p.event?.charge?1.19:1)*(style==='venom'?1.38:1)
  const t=b.quiet?0:p.t,trail=p.trail,n=Math.min(trail.length,b.busy||b.quiet?3:echo?5:8)
  if(n){
   stroke(n,(u,i)=>{
    const q=i===n?o:foot(trail[trail.length-n+i],1.04)
    if(source&&!p.back&&i<n){
     const travel=p.travel/METRE-Math.hypot(p.x/METRE-q.x,p.y/METRE-q.z)
     if(travel<1.62)q.lerp(source,(1-sat(travel/1.62))**2)
    }
    q.w=(.035+.965*u*u)*k
    return q
   },style==='wheel'?.21:style==='wand'?.18:.1,p.back?0xff9d29:c,b.quiet?.4:.72,light,.82)
  }
  if(!b.busy&&!b.quiet&&style!=='wheel')glow(o,.68*k,light,.26)
  if(style==='buckler'||style==='wheel')disc(o,k,t,style==='wheel',p.back)
  else if(style==='prism'){
   const mid=offset(o,a,-.14*k)
   facet(offset(o,a,-.79*k),offset(o,a,.39*k),.213*k,c,light,1,.58)
   for(const s of [-1,1]){
    const q=offset(mid,a+s*PI/2,.19*k,.135*k*s)
    facet(offset(q,a,-.46*k),q,.09*k,0x7c58e9,0xe4f8ff,.91)
   }
  }else if(style==='stars'||style==='venom'||style==='star'){
   // A hooked dart with a single edge. The venom capsule sits in its tang.
   const spin=style==='venom'?a:a+t*14
   const hilt=offset(o,spin,-.24*k)
   facet(hilt,offset(o,spin,.44*k),.153*k,0x531e68,c,1,.36)
   facet(hilt,offset(hilt,spin-2.44,.26*k,.13*k),.073*k,c,light,.92)
   quad(hilt,.086*k,.086*k,0,light,1,1,5)
   if(!b.quiet&&style==='venom')for(let j=1;j<6;j++){
    const f=(j*.17+t*2)%1
    const q=offset(o,a,-1.42*f,sin(j*13)*f*.45)
    quad(q,.09*(1-f),.124*(1-f),j,light,1-f,1,5)
   }
  }else if(style==='orb'||style==='wand'){
   const electric=style==='orb'
   if(electric){
    const q=screen(o,2.11,.064*k)
    quad(o,.291*k,.291*k,0,0x6861dc,.94,1,5)
    quad(o,.279*k,.279*k,0,0xdfecff,.91,.93,18)
    glow(q,.233*k,0x93fcff,.64)
    quad(q,.067*k,.055*k,.31,0xeefeff,.96,.92,5)
   }else{
    quad(o,.235*k,.235*k,0,c,.97,1,5)
    quad(o,.139*k,.139*k,0,0xfffaff,1,.83,5)
   }
   for(let j=0;j<2;j++){
    if(!electric){
     const tail=offset(o,a,-1.06*k,j?.32:-.32)
     facet(tail,o,.145*k,c,light,.98,.8)
    }else if(!p.event?.action||!['D08','E07'].includes(p.event.action))stroke(12,u=>{
     const h=PI*j+u*2.59+t*6
     const q=screen(o,h,k*(.338+.036*sin(h*2-t)))
     q.w=sin(u*PI);return q
    },.065*k,c,.94,light)
   }
  }else if(style==='sun')crescent(o,a-1.26,2.52,.75*k,.41*k,0,.44*k,c,light,1)
  else arrow(o,a,k,style,c,light,Math.min(3,p.passed.size))
 }
 function petShot(f){
  const leaf=f.style==='G09',c=leaf?0x43962b:0x3189dd,lit=leaf?0xe6ff76:0xa1faff
  const a=foot(f,.72,f.lift??31),end=f.lock||{x:f.tx,y:f.ty+37}
  const d=foot(end,end.k===3?1.6:.96)
  const u=sat(f.t/f.flight),fade=1-soft((f.t-f.flight)/.09)
  const path=t=>{
   const q=v().lerpVectors(a,d,t)
   q.y+=sin(PI*t)*(leaf?.52:.16)
   return q
  }
  const o=path(u)
  stroke(6,t=>{const q=path(u*(.22+.78*t));q.w=t;return q},.083,c,.82*fade,lit)
  glow(o,.32,lit,.61*fade)
  if(u>=1)return
  const angle=Math.atan2(d.z-a.z,d.x-a.x)
  if(leaf){
   for(const s of [-1,1])facet(offset(o,angle+s*.47,-.37,s*.14),o,.111,c,lit,1)
  }else facet(offset(o,angle,-.51),offset(o,angle,.15),.117,c,lit,1,.69)
 }
 function shard(f){
  const gold=f.style==='star',c=gold?0xf9721a:f.style==='G03'?0x4e76d3:b.color(f.color),bright=gold?0xffea84:f.style==='G03'?0x99fbff:0xfff7c8
  const from=f.lift??(gold?50:42),to=f.targetLift??37
  const a=foot(f,from/37,from),end=f.lock||{x:f.tx,y:f.ty+to}
  const d=foot(end,end.k===3?1.63:Math.max(.09,to/37)),t=sat(f.t/f.flight)
  const angle=Math.atan2(d.z-a.z,d.x-a.x),k=1-soft((f.t-f.flight)/.09)
  const path=u=>{
   const q=v().lerpVectors(a,d,u)
   q.y+=sin(PI*u)*.57;return q
  }
  stroke(9,u=>{
   const p=path(t*(.36+.64*u));p.w=u;return p
  },.126,c,k,bright)
  if(t>=1)return
  const p=path(t)
  if(gold||from>200)quad(p,.181,.181,0,0xffffff,k,1,3)
  else facet(offset(p,angle,-.57),offset(p,angle,.24),.164,c,bright,k,.72)
 }
 function rain(f){
  const c=b.color(f.color),o=foot(f),r=f.r/METRE
  const t=sat(f.t/.29),k=1-soft((f.t-.29)/.07)
  b.rim(o,r,c,k*.68,.077,32,.032)
  if(b.quiet)return
  for(let i=0;i<(b.busy?5:9);i++){
   const x=(1-t**(1.+noise(i)*.54)),d=r*Math.sqrt((i+.31)/9)
   const head=b.floor(o,i*2.4+f.offset,d,.09+5.8*x)
   head.x+=x*1.35
   const tail=offset(head,0,.23,1.24)
   facet(head,tail,.08,c,0xe5ffb7,k,.22)
   stroke(2,u=>v().lerpVectors(head,tail,u),.031,0xfffce6,k)
  }
 }
 return {supports,fly,petShot,shard,rain}
}
