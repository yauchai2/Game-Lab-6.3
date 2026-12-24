'use strict'
// The ribbons, foam and shell share the depth buffer and the premultiplied
// surface batch with the first six spells. Each UV convention follows the
// physical surface (along/across a blade, angle/radius or azimuth/elevation).
const elementShader=`
    }else if(mode<14.5){
     float d=abs(uv.y),u=uv.x;
     float heat=(1.-d)*.91+.12*(1.-u)-.27*pow(u,3.);
     vec3 fire=mix(vec3(1.,.189,.005),vec3(1.,.598,.019),smoothstep(.07,.44,heat));
     fire=mix(fire,vec3(1.04,.934,.32),smoothstep(.36,.79,heat));
     fire=mix(fire,vec3(1.15,1.07,.85),smoothstep(.71,1.18,heat));
     c.rgb*=fire;
     c*=1.-smoothstep(.72,1.,d);
    }else if(mode<15.5){
     float u=uv.x,d=uv.y;
     float edge=smoothstep(.59,.78,d);
     float spine=1.-smoothstep(.006,.038,abs(d-.39-.158*sin(3.14159*u)));
     vec3 wind=mix(vec3(.0,.54,.59),vec3(.38,1.,.85),smoothstep(0.,.74,d));
     wind=mix(wind,vec3(.93,1.08,1.06),max(edge,.56*spine));
     c.rgb*=wind;
     c*=smoothstep(0.,.47,d)*(.59+.41*smoothstep(.0,.51,u));
    }else if(mode<16.5){
     // Two moving rows of overlapping foam cells break along the stepped
     // front, leaving a thinner, streaked aquamarine sheet in their wake.
     float u=uv.x*6.2831853,v=uv.y;
     // Round scallops are evaluated in an angular cell. Let the thin
     // white veins taper into exposed ground at slightly different lengths.
     float x=u*4.456338+.239*sin(9.*u+.95*v)+.148*sin(13.*u+.41)+.062*sin(u*17.+3.*v);
     float k=floor(x),d=fract(x)-.5;
     float h=.809+.053*sin(6.78*k)+.049*sin(2.43*k);
     float crown=max(0.,(v-.486)/(h-.486));
     float size=length(vec2(d*2.04,crown));
     float film=smoothstep(.891,1.027,size);
     float vein=.5+.5*sin(23.*u+v*3.);
     float tip=smoothstep(.07+.19*vein,.58,v);
     float second=length(vec2((fract(x*2.17+.18*v)-.5)*2.15,(v-.697)*7.19));
     float pocket=1.-smoothstep(.65,.913,second);
     float foam=max(film*tip*(1.-pocket),smoothstep(.871,.94,v+.032*sin(28.*u)));
     float fleck=length(vec2((fract(2.37*x+.21*v)-.5)*1.92,(v-.828)*9.3));
     foam*=1.-.91*(1.-smoothstep(.42,.83,fleck))*(1.-smoothstep(.839,.88,v));
     float gleam=.5+.5*sin(65.*u+1.4*sin(u*33.)-.73*v);
     vec3 water=mix(vec3(.24,.867,.859),vec3(.028,.503,.631),smoothstep(.21,.75,v));
     water=mix(water,vec3(.286,.932,.983),.14*gleam+.25*crown+.067*vein);
     water=mix(water,vec3(.902,1.018,1.03),foam);
     c.rgb*=water;
     c*=max(foam,.936*smoothstep(0.,.55,v));
    }else if(mode<17.5){
     // View-space normals on the real sphere. The fill travels in world Y
     // and the impact wave expands in angular distance from the attacker.
     vec3 n=vec3(cos(uv.x)*cos(uv.y),sin(uv.x)*cos(uv.y),sin(uv.y));
     float y=n.y*wardPhase.y+n.z*wardPhase.z;
     float gate=wardPhase.x-y;
     float front=step(0.,n.z),z=abs(n.z);
     float edge=pow(1.-z,1.92),rim=1.-smoothstep(.07,.278,z);
     float rise=1.-smoothstep(.02,.142,abs(gate-.04));
     float dark=1.-smoothstep(-.91,-.29,n.y);
     float flash=pow(max(0.,dot(n,normalize(vec3(.33,.69,.625)))),192.);
     float dot2=pow(max(0.,dot(n,normalize(vec3(.501,.57,.65)))),705.);
     float arc=pow(max(0.,dot(n,normalize(vec3(-.61,.594,.522)))),49.);
     float caustic=1.-smoothstep(.0,.07,abs(n.y+.704-.09*sin(n.x*4.+wardPhase.w)));
     float shock=wardTouch.w,d=length(n-wardTouch.xyz);
     float ring=exp(-97.*pow(abs(d-2.13*shock),2.))*(1.-smoothstep(.57,1.,shock));
     float core=exp(-11.*d*d)*(1.-smoothstep(.02,.48,shock));
     float white=max(rise,max(ring,.91*rim))+.38*core+.2*arc+.95*flash+.96*dot2;
     float a=.036+.049*dark+.091*max(0.,y)+.45*edge+.39*rim+.54*rise+.35*ring+.33*core+.19*arc+.13*caustic;
     a=clamp(a+.97*flash+.92*dot2,0.,1.);
     vec3 glass=mix(vec3(.27,.74,1.),vec3(.59,1.,1.),edge+.33*dark);
     glass=mix(glass,vec3(1.,1.06,1.09),min(white,1.));
     c.rgb*=glass*a+vec3(.075,.176,.239)*(rise+ring+core+.29*rim+.083*dark);
     c.a*=a;
     c*=smoothstep(-.028,.016,gate)*mix(.51,1.,front);
    }else{
     float h=length(uv-vec2(.28,.46));
     float edge=smoothstep(.6,.94,r),spark=1.-smoothstep(.126,.32,h);
     c.rgb*=mix(vec3(.36,.79,1.),vec3(1.,1.,1.),max(spark,edge*.83));
     c*=(.22+.62*edge+spark*.73)*(1.-smoothstep(.86,1.,r));
`
function createElementSpells(draw){
 const {vec,mix,sat,soft,noise,traces,add,at,muzzle,center,quad,glow,flare,light,band,point,patch,
  eye,up,east,ground,sheet,spark,section,wardPhase,wardTouch,reduced}=draw
 const {sin,cos,PI}=Math,tau=2*PI,ivory=0xfffcd4,ice=0x83f3ff,foam=0xd2ffff,mint=0x64ffcb
 let quiet
 const cues={G02:0xff9b26,G03:ice,G05:mint,G07:ice,G08:0xcaff68,G11:0x58eaff}
 const raised=(p,h)=>vec(p.x,p.y+h,p.z)
 const spot=(p,dx,dy,z=0)=>p.clone().addScaledVector(east,dx).addScaledVector(up,dy).addScaledVector(eye,z)
 const guarded=()=>phase==='fight'&&hero.shield>0&&hero.guard>0&&hero.shieldFrom?.i?.id==='G07'
 function charge(id,p,u){
  const tint=cues[id]
  if(!tint)return false
  if(id==='G07'||id==='G08')p=at(hero,1.12+.39*u)
  light(p,.58*u,tint)
  glow(p,.96*u,tint,.62*u)
  if(id==='G11'){
   quad(p,.18*u,.18*u,0,0x68daff,u,1,5)
   quad(p,.2*u,.2*u,0,0xffffff,u,1,18)
   spiral(p,u,.43-.23*u,u)
  }else{
   spark(p,.2+u*.62,(id==='G03'?.56:.36)*u,tint,u)
   quad(p,.097*u,.097*u,0,ivory,u,1,5)
   if(id!=='G07')for(let i=0;i<4;i++){
    const a=i*PI/2+.95*u,r=.69*(1-u)+.1
    flare(spot(p,r*cos(a),r*sin(a)),a,.126,.031,tint,sin(u*PI))
   }
  }
  return true
 }
 // An arrow or blade can pass in front of an active ward. Preserve the
 // charge gauge and action cues without painting a second 2D shield.
 function gesture(points){
  const id=anim.id
  if(id==='D02'||id==='D03'){
   const p=hero.charge||0
   ctx.save();ctx.translate(hero.x,hero.y);ctx.scale(1,.49)
   dot(ctx,0,0,49,49,'#5f350e81',5)
   ctx.beginPath();ctx.arc(0,0,49,-PI/2,p*tau-PI/2);ctx.lineCap='round'
   ctx.strokeStyle=p>=1?'#ffffad':'#ffbe38';ctx.lineWidth=5;ctx.stroke();ctx.restore()
   if(p>=1)shine(ctx,points[0].x,points[0].y,18,'#ffcb49')
  }
  if(['D02','D03','E01','E04','E05'].includes(id))shine(ctx,points[0].x,points[0].y,9+sin(elapsed*13)*4)
 }
 // G02. The thin, low perimeter survives between pulses so there is a
 // stable boundary even when the tongues roll over and die back down.
 function hearth(z,t){
  const p=at(z.center,0),r=z.r/METRE,small=z.scale<1
  const f=quiet?.67:(.82+.18*cos(6.28*t))*sat(z.life/.25)
  const k=small?.66:1,n=small?36:68
  sheet(p,n,0,a=>{
   const h=.074+(quiet?0:.016*sin(7*a+9*t))
   return [[.12*r,.066,0xff8356,.047*f],[r*.78,.066,0xff6723,.196*f],[r*.968,h,0xff6207,.65*f],
    [r,h+.025,0xffed4f,f],[r*1.019,h,0xffbf24,.85*f],[r*1.136,.066,0xff6110,0]]
  },.69)
  if(quiet)return
  const num=small?8:14
  light(raised(p,.23),.43*f*k,0xff7516)
  for(let j=0;j<num;j++){
   const a=j*tau/num+t*1.06,cycle=t*(1.146+.21*noise(j))+noise(j+96)
   const b=cycle%1,size=sin(PI*b)**.66
   const hot=f*(.44+.56*size)
   const foot=ground(p,a,r,.095),radius=(.23+.04*sin(3*a))*k
   glow(foot,.68*k,0xff7617,.38*hot)
   const line=[]
   // A 3D hook leans in the direction of travel; at the crown the tip
   // turns inward. Each hook has its own lifetime and angular offset.
   for(let i=0;i<=9;i++){
    const u=i/9,bend=u*4.41,reach=(.48+.55*size)
    const angle=a+(.083*cos(4*a)*u+.121*sin(bend)-.076*u)*reach
    const d=r-radius*(.53*u+.42*u*u)
    const h=.081+radius*reach*((1-cos(bend))*.99+u*.58)
    line.push(point(ground(p,angle,d,h),(.48+.82*sin(PI*u)**.61)*(1-u**2)))
   }
   band(line,.142*k*(.62+.53*size),0xffffff,hot,.85,14)
   if(small)continue
   if(b<.82){
    const ember=ground(p,a-b*.31,r*(.87+.28*noise(j+9)),.16+b*(.88+noise(j+3)))
    flare(ember,1.23-.31*cos(a),.065+.038*b,.029,0xffd649,(1-b)*f)
   }
   if(j%2===0)glow(line[5],.52,0xffb01f,.21*hot)
  }
 }
 function fireFlower(f){
  const {r,p,t,seed,start}=f,u=t/f.life,k=f.scale===1?1:.66
  if(quiet){
   sheet(p,32,0,()=>[[r*.73,.08,0xff8c18,0],[r,.104,0xffec66,.62*(1-u)]])
   return
  }
  if(start&&t<.141){
   const a=soft(t/.146),v=start.clone().lerp(raised(p,.12),a)
   v.y+=sin(PI*a)*.24
   flare(v,-.23,.37,.061,ice,1-a)
   glow(v,.59,ice,.54*(1-a))
   spark(start,.61,.49,foam,1-a)
  }
  const run=sat((t-.015)/.294),end=soft((u-.42)/.58),alpha=soft(u/.14)*(1-end)*(.7+.3*k)
  if(alpha<.002)return
  const fold=soft(run),n=k<1?5:8
  sheet(p,n*3,seed,()=>[[.03,.09,0xffda39,.24*fold*alpha],[r*.7,.095,0xff5b0b,.48*alpha],[r,.096,0xffac16,.35*alpha]],.75)
  for(let j=0;j<n;j++){
   // Open arcs curl back from the burning rim on different beats.
   // Avoid spokes converging on a flash in the centre.
   const a=(j+noise(j+1)*.48)*tau/n+seed+u*.72,line=[]
   const billow=.38+.74*noise(j+16),heat=soft((run-.21*noise(j+7))/.79)
   for(let i=0;i<=12;i++){
    const x=i/12,v=x+(1-x)*end*.6
    const d=r*(.98-(.26+.37*noise(j+36))*v*heat)
    const h=.135+k*(.09+billow*(.51+.39*heat)*sin(v*PI)+.21*v)
    const b=a-.59*v-.32*v*v+.084*sin(PI*2*v)
    line.push(point(ground(p,b,d,h),sin(x*PI)**.68*(1.52-1.29*x)))
   }
   band(line,r*.125,0xffffff,alpha*(.54+.46*heat),.96,14)
   if(k===1){
    const q=ground(p,a-.19,r*(.86-.27*fold),.31+1.03*noise(j+2)*u)
    flare(q,1.09+.42*sin(a),.157,.042,ivory,.86*alpha)
    glow(line[4],.48,0xff8a18,.32*alpha)
   }
  }
  const flash=fold*alpha,v=raised(p,.22)
  glow(v,1.21*k,0xffa925,.28*flash)
  quad(v,.19*k,.12*k,0,0xffdb63,.44*flash,1,5)
  light(v,.91*k*alpha,0xff6e14)
 }
 function scorch(f){
  if(quiet)return
  const u=f.t/f.life,p=f.p
  for(let i=0;i<4;i++){
   const a=i*PI*.5+f.seed,d=(.22+.35*u)
   const q=spot(p,d*cos(a),.27*sin(a)+u*.57,.38)
   flare(q,1.41-.52*cos(a),.187*(1-u)+.035,.04,0xffb52a,1-u)
   glow(q,.33,0xff6e19,.46*(1-u))
  }
 }
 // G03. Six facets on each half rotate as a solid. Test each face toward
 // the camera so the far facets cannot bleed through an emissive bevel.
 function crystal(p,axis,L,R,roll,alpha,gold=false){
  const v=axis.clone().normalize(),x=v.clone().cross(eye)
  if(x.lengthSq()<.001)x.cross(up)
  x.normalize()
  const y=v.clone().cross(x),ring=[]
  for(let i=0;i<6;i++){
   const a=roll+i*PI/3
   ring.push(p.clone().addScaledVector(x,R*cos(a)).addScaledVector(y,R*sin(a)))
  }
  const colors=gold?[0xf39112,0xffb025,0xffdd68,0xffffbc,0xffffff]:[0x0a6bcd,0x14afe8,0x47eaff,0xb4faff,0xffffff]
  const sun=vec(-.42,.856,.301)
  for(const s of [-1,1]){
   const apex=p.clone().addScaledVector(v,L*(s===1?.61:-.39))
   for(let i=0;i<6;i++){
    const a=ring[i],b=ring[(i+1)%6]
    const N=b.clone().sub(a).cross(apex.clone().sub(a)).normalize().multiplyScalar(s)
    if(N.dot(eye)<0)continue
    const brightness=N.dot(sun)+.26*Math.sin(i*3.16+roll)
    const j=brightness<-.55?0:brightness<-.07?1:brightness<.38?2:brightness<.81?3:4
    patch(a,apex,b,apex,colors[j],colors[s===1?4:Math.min(4,j+1)],alpha,alpha,.99)
    if(j>=3||R>.18)band([point(a,1),point(apex,.12)],R*.073,0xffffff,alpha*.91,.87)
   }
  }
 }
 function vapor(pts,time,k,fade=1,gold=false){
  if(quiet||pts.length<2)return
  const ink=gold?0xffd455:ice
  const path=[],mist=[]
  for(const o of pts){
   const age=time-o.t,w=sat(1-age/.214)
   if(!w)continue
   path.push(point(o.pos.clone(),w**.62))
   mist.push(point(spot(o.pos,0,.094*sin(52*o.t)*w),w))
  }
  band(path,.192*k,ink,.46*fade,.27,4)
  band(path,.043*k,0xfcffff,.96*fade,.81)
  band(mist,.047*k,ink,.69*fade,.74)
  for(let j=0;j<pts.length;j+=2){
   const o=pts[j],age=time-o.t,h=1-age/.202
   if(h<=0)continue
   const v=spot(o.pos,0,age*(noise(o.t*7)-.5)*2.68)
   quad(v,.04*k,.066*k,o.t*21,ink,.74*h*fade,.78,5)
  }
 }
 function dart(p,v,q){
  const k=v.size,axis=vec(p.vx,0,p.vy),tint=p.golden?0xffcb49:ice
  const shadow=ground(q,0,0,.071)
  sheet(shadow,12,0,a=>{
   const s=cos(a)*p.vx+sin(a)*p.vy
   return [[0,.071,0x153965,.28],[k*(.226+.548*s**4),.072,0x173251,0]]
  })
  vapor(v.wake,p.t,k,1,p.golden)
  light(q,k*(.47+.23*soft(p.t/.14)),tint)
  glow(q,.76*k,tint,quiet?.08:.35)
  crystal(q,axis,1.81*k,.292*k,p.t*7,.99,p.golden)
  if(!quiet){
   const angle=Math.atan2(up.z*p.vy,p.vx)
   flare(q.clone().addScaledVector(axis,-.14*k),angle,.62*k,.036*k,0xd3ffff,.71)
   spark(q.clone().addScaledVector(axis,.91*k),angle+.41,.16*k,foam,.78)
  }
 }
 function splinter(f){
  const {t,p,scale:k,seed}=f,u=t/f.life
  const flash=1-soft(u/.36)
  glow(p,1.73*k,ice,.52*flash);light(p,.83*k*flash,ice)
  if(quiet)return
  spark(p,-.17,1.27*k,foam,flash)
  for(let j=0;j<5;j++){
   const a=tau*(j+.04+.156*noise(j+seed))/5+.21
   const axis=vec(cos(a),sin(a)*.92-up.z*.35,up.z*sin(a)+.26*(noise(seed+j)-.3)).normalize()
   const d=k*(.42+(1-(1-u)**3)*(.82+.35*noise(j+22)))
   const q=p.clone().addScaledVector(axis,d)
   q.y-=1.65*u*u
   if(q.y<terrain.height(q.x,q.z)+.05)continue
   const size=k*(.44+.73*soft(u/.28))*(1-soft((u-.48)/.49))
   glow(q,size*.41,ice,.38*(1-u))
   crystal(q,axis,.82*size,.137*size,2*a+t*9,1-soft((u-.39)/.55))
   if(u<.53)flare(q,a,.21*size,.026,foam,1-u/.53)
  }
  for(let j=0;j<11;j++){
   const a=j*2.4+seed,d=k*(.27+1.21*sin(u*1.82))*(.59+noise(j))
   const q=spot(p,d*cos(a),d*sin(a)+.58*u-1.11*u*u,.27)
   flare(q,a+u*2,.081*k,.026*k,foam,1-u)
  }
 }
 function cold(f){
  if(f.m.hp<=0||f.m.slow<=0)return
  const p=at(f.m,.08),t=f.t,fade=sat((f.life-t)*3.6),k=f.m.k===3?1.61:1
  sheet(p,16,0,a=>[[0,.062,0x4ec7ff,.08*fade],[k*.54,.084,0xb7ffff,.28*fade],
   [(.89+.068*sin(7*a))*k,.09,0x7ae0ff,0]],.77)
  if(quiet)return
  for(let j=0;j<9;j++){
   const a=2.4*j,age=(t*1.65+noise(j+1))%1,d=(.49+.31*age)*k
   const q=ground(p,a+t*.52,d,.12+age*.43)
   glow(q,.38*k,0xb1ecff,.31*fade*sin(age*PI))
   if(j%2===0)quad(q,.071,.094,a+age,0xefffff,fade*sin(PI*age),.94,9)
  }
 }
 function nocked(f){
  const u=f.t/f.life,k=f.scale
  if(quiet)return
  light(f.p,.29*k*(1-u),ice)
  spark(f.p,.61+u*.15,.811*k,foam,1-u)
  glow(f.p,.91*k,ice,.51*(1-u))
 }
 // Folded leaf with a midrib and two different greens on its curled lobes.
 function leaf(p,angle,k,roll,alpha,bright=false){
  const len=vec(cos(angle),sin(angle)*up.y,sin(angle)*up.z)
  const width=eye.clone().cross(len).multiplyScalar(cos(roll)).addScaledVector(eye,sin(roll))
  const tip=p.clone().addScaledVector(len,.57*k).addScaledVector(width,.081*k)
  const stem=p.clone().addScaledVector(len,-.51*k)
  const ridge=p.clone().addScaledVector(eye,.071*k)
  for(const s of [-1,1]){
   const a=p.clone().addScaledVector(width,.19*k*s).addScaledVector(len,-.118*k)
   const b=p.clone().addScaledVector(width,.158*k*s).addScaledVector(len,.16*k)
   const rim=s>0?(bright?0xbeff47:0x8fe492):bright?0x43af19:0x27aa85
   const vein=bright?0xedff9d:0xcaffb7
   patch(stem,a,ridge,b,vein,rim,alpha,alpha)
   patch(ridge,b,tip,tip,vein,rim,alpha,alpha)
  }
  if(k>.42)band([point(stem,.71),point(ridge,1),point(tip,.05)],.018*k,ivory,alpha*.89)
 }
 // G05. A blade is a banked, tapered surface, not a camera-facing band.
 // Its radial chord turns up as it climbs past the rear of the character.
 function whirl(p,r,t,k,fade,beat){
  const n=k<1?14:25
  if(quiet){
   sheet(p,40,0,()=>[[r*.69,.07,mint,0],[r*.95,.087,mint,.22*fade],[r,.09,foam,.51*fade]],.96)
   return
  }
  const phase=t*5.02+.78*sin(t*tau-.78),lift=.5+.5*cos(t*tau-.74)
  const pulse=1-sat(beat/.38)
  for(let j=0;j<3;j++){
   const turn=phase+j*tau/3,crest=[],wisps=[]
   let prev,prevShadow
   for(let i=0;i<=n;i++){
    const u=i/n,wide=sin(u*PI)**.69*(.61+.59*u),a=turn+(u-.81)*1.884
    const b=r*(.949+.038*sin(a*3+phase)-.18*(1-u)**3)
    const h=k*(.77-.37*sin(a)+.13*sin(2*a+phase)+.25*lift+.23*u)
    const edge=ground(p,a,b,h+.134*wide)
    const inside=ground(p,a,b-.683*wide*k,h+(-.16+.256*sin(a))*wide*k)
    const shade=ground(p,a+.067,b,.079),shade2=ground(p,a+.067,b-.54*k*wide,.079)
    if(i)patch(prevShadow[0],prevShadow[1],shade2,shade,0x176253,0x193731,.044*fade,.239*fade)
    if(i)section(prev[0],prev[1],inside,edge,fade,.965,15,(i-1)/n,u)
    prev=[inside,edge];prevShadow=[shade2,shade]
    crest.push(point(edge,wide))
    wisps.push(point(ground(p,a-.17,b-.071*k,h+.282*k+.123*wide),wide))
   }
   band(crest,.08*k,mint,.38*fade,.09,4)
   band(crest,.024*k,0xf1ffff,.99*fade,.89)
   if(k===1)band(wisps,.027,mint,.66*fade,.81)
  }
  if(k===1)for(let j=0;j<10;j++){
   const v=(noise(j+3)+t*.94)%1,a=phase*.673+j*2.39
   const q=ground(p,a,(.71+.34*v)*r,.31+v*1.28)
   leaf(q,a+.86,.132+.127*noise(j),t*7+j,sin(v*PI)*fade)
  }
  light(raised(p,.79),(.18+.27*pulse)*k*fade,mint)
 }
 function windHit(f){
  const t=f.t/f.life,d=1-soft((t-.12)/.88)
  if(quiet)return
  const p=f.p
  glow(p,.98,mint,.61*d)
  spark(p,1.34+sin(f.seed)*.29,(.43+.37*sin(PI*t))*d,foam,d)
  for(let i=0;i<5;i++){
   const a=i*tau/5+f.seed,r=.12+1.06*(1-(1-t)**2)
   flare(spot(p,r*cos(a),r*sin(a)),a,.245*d,.033,mint,d)
  }
 }
 function windBeat(f){
  const u=f.t/f.life,p=at(f.center,0)
  if(f.echo)return whirl(p,f.r,u*.38,.76,sin(PI*u),f.t)
  if(quiet)return
  for(let j=0;j<2;j++){
   const line=[]
   for(let i=0;i<=16;i++){
    const v=i/16,a=v*2.35+u*3.8+j*PI
    line.push(point(ground(p,a,f.r*(.59+.41*soft(u)),.141+.51*v*u),sin(PI*v)))
   }
   band(line,.059,foam,.73*(1-u),.71)
  }
 }
 function lastMotes(f){
  if(quiet)return
  const u=f.t/f.life,fire=f.id==='G02'
  for(let j=0;j<12;j++){
   const a=j*tau/12+(fire?.43:.97)*u
   const p=ground(f.p,a,f.r*(.97-.29*u*noise(j)),.123+u*(.32+noise(37+j)))
   if(fire)flare(p,1.34+.32*cos(a),.13*(1-u),.033,0xffc532,1-u)
   else leaf(p,a+.96,.151+noise(j)*.099,f.seed+j+u*2,1-u)
  }
 }
 // G07. Sample the sphere from its back pole towards the camera. A ring
 // on the silhouette avoids the faceted fringe of a latitude/longitude ball.
 const shellRadius=2.03
 function ward(){
  const p=at(hero,1.404),age=Math.max(0,hero.shieldFrom.t-hero.guard),life=hero.guard
  const t=quiet?1:sat(age/.616),rise=soft(t)
  const touch=traces.find(f=>f.kind==='tap'&&f.t<f.life)
  const hit=touch&&!quiet?sat(touch.t/touch.life):1
  const radius=shellRadius+(quiet?0:.023*sin(age*3.1)+.046*sin(PI*t))
  const alpha=quiet?.74:.86+.14*sat(life/.29)
  const floor=quiet?0:1-soft((age-.36)/.91)
  if(floor>0){
   const r=radius*(.54+.37*soft(age/.26))
   sheet(p,40,0,()=>[[0,.057,0x9af6ff,.46*floor],[r*.75,.078,0x35c8ff,.38*floor],[r,.081,0x57eaff,0]],.73)
   light(raised(p,-.69),floor*.77,0x49c9ff)
  }
  wardPhase.set(-.72+1.93*rise,up.y,eye.y,quiet?0:age*1.74)
  const impact=touch?.normal
  if(impact)wardTouch.set(impact.x,impact.dot(up),impact.dot(eye),hit)
  else wardTouch.set(0,0,1,1)
  const N=quiet?32:48,M=quiet?14:22
  let prev=[]
  for(let j=0;j<=M;j++){
   const b=(j/M-.5)*PI,line=[]
   for(let i=0;i<=N;i++){
    const a=tau*i/N
    const normal=spot(vec(),cos(a)*cos(b),sin(a)*cos(b),sin(b))
    const dip=hit<.41?.143*sin(PI*hit/.41)*Math.exp(-6.3*(1-normal.dot(impact))):0
    const v=p.clone().addScaledVector(normal,radius-dip)
    if(i&&j)section(prev[i-1],line[i-1],prev[i],v,alpha,1,17,a-tau/N,a,b-PI/M,b)
    line.push(v)
   }
   prev=line
  }
  if(quiet)return
  if(t<1){
   const y=wardPhase.x,d=radius*Math.sqrt(Math.max(0,1-y*y))
   for(let j=0;j<7;j++){
    const a=tau*j/7+t*2.36,q=vec(p.x+cos(a)*d,p.y+radius*y,p.z+sin(a)*d)
    glow(q,.61,ice,.28*sin(PI*t))
    if(j%2===0)spark(q,.73,.213,foam,sin(PI*t))
   }
  }
  if(hit<.58){
   const q=p.clone().addScaledVector(impact,radius-.063)
   glow(q,.91,ice,.76*(1-hit/.58))
   spark(q,.96,.63,foam,1-hit/.58)
   light(q,.67*(1-hit/.58),0x6aeaff)
  }
  if(life<.28)spark(spot(p,.32,1.31,1.19),.76,.33,foam,1-life/.28)
 }
 function scatter(f){
  if(quiet)return
  const {p,t,seed}=f,u=t/f.life,flareOut=1-soft(u/.29)
  const lightAt=raised(p,.33)
  glow(lightAt,2.31,ice,.31*flareOut)
  for(let i=0;i<26;i++){
   const a=tau*noise(i+61),h=.33+2.32*noise(i+seed+10),b=sat((u-noise(i+7)*.139)/(.56+.27*noise(i+15)))
   if(!b||b>=1)continue
   const k=noise(i+21),d=(.21+k*1.32)*(1-.28*b)
   const q=vec(p.x+cos(a)*d+.23*sin(a+t*5),p.y-1+h+b*(.99+.61*k),p.z+sin(a)*d)
   const fade=soft(b/.14)*(1-soft((b-.62)/.38))
   const r=(.044+.119*k)*(1-b*.42)
   if(i%3===0)spark(q,.45+b*.91,.156+.036*k,foam,fade)
   else quad(q,r,r,0,0xffffff,fade,.82,18)
  }
 }
 function wardStart(){
  // Recasting refreshes the ability without replaying an old hit.
  for(const f of traces)if(f.kind==='tap')f.life=0
  sound('wardRise',hero.x)
 }
 function wardEnd(){
  add('scatter',.924,{p:at(hero,1.404)})
  sound('wardPop',hero.x)
 }
 function wardImpact(m){
  const normal=vec((m.x-hero.x)/METRE,.077,(m.y-hero.y)/METRE).normalize()
  const touch=traces.find(f=>f.kind==='tap'&&f.t<f.life)
  if(touch)Object.assign(touch,{t:0,life:.482,normal})
  else add('tap',.482,{normal})
  sound('wardTap',hero.x)
  if(hero.shield<=0)wardEnd()
 }
 // G08. The ground wave stays at the cast site while the healing marks
 // ride on the recipients, including moving and giant companions.
 function garden(f){
  const {p,t,r,scale}=f,u=t/f.life,k=scale<1?.71:1
  const reach=r*(quiet?1:.19+.81*(1-(1-sat(t/.544))**2.19))
  const fade=(1-soft((t-.38)/.38))*k
  if(fade>.001)sheet(p,48,0,()=>[[0,.078,0x93ff53,.021*fade],[reach*.68,.085,0x94fa4f,.147*fade],
   [reach*.93,.105,0xaaff40,.49*fade],[reach,.097,0xf2ffae,.89*fade],[reach*1.021,.089,0xbeff56,.6*fade],
   [reach*1.116,.076,0xb5ff35,0]],.71)
  if(quiet)return
  light(raised(p,.42),.54*fade,0x94ff42)
  for(let j=0;j<26;j++){
   const seed=j+f.seed,a=j*2.39997,b=sat((t-.19*noise(seed)) / (.59+.56*noise(seed+1)))
   if(b<=0||b>=1)continue
   const d=(.22+.73*noise(seed+2))*r*(.66+.34*soft(b/.38))
   const q=ground(p,a+b*.26,d,.21+b*(1.49+noise(seed+48)*1.26))
   const alpha=k*sin(PI*b)**.69
   glow(q,.218,0xeeff57,.69*alpha)
   if(j%4===0)spark(q,.69-.82*b,.119+.051*noise(seed),ivory,alpha)
   else quad(q,.035,.051,0,j%3===0?0xafff4e:0xfffb7c,alpha,.86,5)
  }
 }
 function flourish(f){
  const {body,t}=f
  if(body.hp<=0)return
  const heroMark=body===hero,k=heroMark?1:body.giant?.81:.62
  const q=at(body,heroMark?1.54:body.giant?1.42:.91)
  q.addScaledVector(eye,heroMark?.79:.55)
  const grow=soft(t/.112),fade=1-soft((t-.29)/.31),alpha=grow*fade
  // A single seed catches, opens in two and lifts clear of the shoulder.
  // Both halves grow from the same stem, including on a moving companion.
  const open=quiet?1:soft((t-.054)/.273)
  const seed=spot(q,0,(-.19+.42*open)*k,.074)
  if(alpha>0){
   glow(seed,1.12*k,0xb4ff38,(quiet?.14:.31)*alpha)
   const size=k*(.19-.077*open)
   quad(seed,size,size*1.17,.41,0x67a329,alpha,.94,5)
   quad(spot(seed,.016,.031,.019),size*.74,size*.83,.41,0xfcff94,alpha,1,5)
   light(seed,.21*k*alpha,0xcdff6e)
  }
  for(const side of [-1,1]){
   const u=quiet?.35:sat((t-.043)/1.074),a=PI*.5-side*(.21+.81*open+.17*sin(8*u))
   const size=k*(side<0?.68:.89)*open*(1-.64*u)
   const drift=soft((u-.25)/.75)
   const pos=spot(seed,.48*size*cos(a)+k*side*.58*drift,.48*size*sin(a)+1.43*k*drift,.016)
   const opacity=grow*(1-soft((u-.53)/.47))*(quiet?fade:1)
   if(opacity>.01&&size>.001)leaf(pos,a,size,side*(.17+.32*sin(u*6)),opacity,true)
   if(!quiet&&u>.47)quad(pos,.045*k,.074*k,a,ivory,sin((u-.47)/.53*PI),.87,5)
  }
 }
 function mend(bodies,r,scale){
  add('garden',1.38,{p:at(hero,0),r:r/METRE,scale})
  for(const body of bodies)add('flourish',1.126,{body})
  if(scale===1)sound('springHarp',hero.x)
 }
 // G11. Move the centre of the volume outwards, not a decal across grass.
 // The lip falls away last while an open disc of dry ground follows it.
 function spiral(p,u,k,alpha){
  const ribbon=[]
  for(let j=0;j<=24;j++){
   const v=j/24,a=u*9.31+v*5.35,r=k*(1.16-.48*v)
   const q=vec(p.x+r*cos(a),p.y+(.5-v)*k*1.42,p.z+r*sin(a))
   ribbon.push(point(q,sin(v*PI)**.74))
  }
  band(ribbon,k*.2,0x18d3f5,.87*alpha,.8)
  band(ribbon,k*.079,foam,.98*alpha,.87)
 }
 function tide(f){
  const {p,r,t,scale,start}=f,u=t/f.life,k=scale<1?.647:1
  const spread=1-(1-sat(t/.512))**1.67
  const fade=(1-soft((t-.49)/.336))*(scale<1?.88:1)
  const d=r*(.144+.856*spread),width=Math.min(d*.85,k*(.34+1.04*sin(PI*sat(t/.72))**.59))
  if(quiet){
   sheet(p,42,0,()=>[[r*.54,.06,0x28ccff,0],[r*.91,.091,0x1eaecc,.47*fade],[r,.129,foam,.92*fade]])
   return
  }
  if(start&&t<.46){
   const a=t/.46,q=start.clone().lerp(raised(p,.45),soft(a)*.88)
   spiral(q,a,.51+.36*a,1-soft((a-.48)/.52))
   glow(q,.63,ice,.52*(1-a))
  }
  const N=k===1?140:64,profile=[0,.22,.51,.71,.87,1],z=[0,.12,.43,.68,1,.43]
  if(fade>0){
   sheet(p,N/2,0,()=>[[d-width,.056,0x19786b,0],[d-.121,.064,0x0c776e,.32*fade],[d+.177,.065,0x007a86,0]])
   let prev
   for(let i=0;i<=N;i++){
    const a=tau*i/N,front=cos(28*a+t*3.86)+.36*sin(17*a+4*t)+.41*cos(8*a-t*7)
    const rise=(.341+.036*front+.044*sin(4*a+t*14))*k*(.14+.86*sin(PI*sat(t/.756))**.76)
    const row=profile.map((v,j)=>ground(p,a,d-width*(1-v)+v*.053*k*front,.081+z[j]*rise))
    if(i)for(let j=1;j<row.length;j++)
     section(prev[j-1],prev[j],row[j-1],row[j],fade,.982,16,(i-1)/N+t*.022,i/N+t*.022,profile[j-1],profile[j])
    prev=row
   }
   light(raised(p,.391),.77*k*fade,0x33dbff)
  }
  const count=k===1?83:26
  for(let j=0;j<count;j++){
   const a=j*2.39996,seed=f.seed+j,born=.052+.38*noise(seed),span=.24+.23*noise(seed+17),b=(t-born)/span
   if(b<0||b>1)continue
   const startR=r*(.144+.856*(1-(1-sat(born/.512))**1.67))
   const dist=startR+(r-startR+.37*noise(seed+8))*b
   const h=.26*(1-b)+b*(1-b)*k*(1.33+2.76*noise(seed+24))
   const q=ground(p,a,dist,h+.059)
   const size=(.027+.052*noise(seed+63))*k*(1-b**3)
   quad(q,size,size*1.53,.63*cos(a)*(1-2*b),0x92eaff,.93,.86,5)
   quad(spot(q,-size*.13,size*.41,.013),size*.68,size*.87,0,0xffffff,1,.97,5)
   if(k===1&&j%6===0)spark(q,.47+b,.18,foam,sin(PI*b))
  }
 }
 // Physics applies the constrained displacement instantly. Animate just
 // the rendered body, starting at its previous centre, even on a wall.
 const slides=new WeakMap()
 function push(m,x,y,portion,scale){
  const prev=slides.get(m),v={x:x/METRE,z:y/METRE}
  if(prev)slide(m,v)
  const dx=v.x-m.x/METRE,dz=v.z-m.y/METRE
  const start=bound(portion*.191,0,.19),life=start+.32
  const f=add('surf',life,{m,dx,dz,start,scale})
  slides.set(m,f)
 }
 function slide(m,v){
  if(!prefs.motion||reduced.matches)return
  const f=slides.get(m)
  if(!f||f.t>=f.life||!traces.includes(f))return
  const u=sat((f.t-f.start)/(f.life-f.start)),a=1-soft(u)
  v.x+=f.dx*a;v.z+=f.dz*a
  if(m.k!==3&&Math.hypot(f.dx,f.dz)>.11){
   const lift=sin(u*PI)*(m.elite?.56:1)
   v.surge={pitch:-.49*f.dz*lift,roll:.62*f.dx*lift,rise:.28*lift}
  }
 }
 function surf(f){
  if(quiet||f.t<f.start)return
  const u=(f.t-f.start)/(f.life-f.start),p=at(f.m,0)
  slide(f.m,p)
  const base=Math.atan2(-f.dz,-f.dx)
  for(let j=0;j<7;j++){
   const a=base+PI*(j/6-.5),d=.41+.61*u
   const q=ground(p,a,d,.26+.76*sin(u*PI)*(.31+noise(j+f.seed)))
   flare(q,PI*.5-.59*cos(a),.138*(1-u),.039,foam,1-u)
  }
 }
 function contact(s,m){
  const id=s.i.id
  if(id==='G03'&&s.slow){
   const old=traces.find(f=>f.kind==='cold'&&f.m===m)
   if(old)old.t=0
   else add('cold',2,{m})
  }
  if(id==='G05')add('windHit',.28,{p:center(m).addScaledVector(eye,.62)})
  if(id==='G02')add('scorch',.38,{p:at(m,.47)})
 }
 function pulse(id,q,r,scale,lane,beat){
  const p=at(q,0),start=scale===1&&!beat&&anim?.spell?.i?.id===id?muzzle():null
  const info={p,r:r/METRE,scale,start}
  if(id==='G02'){
   add('fireFlower',.523,info)
   if(!lane)sound('hearth'+(scale<.5?3:beat%4),q.x)
  }
  if(id==='G05'){
   add('windBeat',.427,{...info,center:q,echo:scale<.5})
   if(!lane)sound('whirl'+(scale<.5?2:beat%3),q.x)
  }
  if(id==='G11'){
   add('tide',.94,info)
   if(!lane)sound(scale<.5?'waveEcho':'waveBreak',q.x)
  }
 }
 function fade(id,q,r){
  add('lastMotes',.49,{p:at(q,0),r:r/METRE,id})
  sound(id==='G02'?'ash':'whirlStop',q.x)
 }
 const paints={fireFlower,scorch,splinter,cold,nocked,windHit,windBeat,lastMotes,scatter,garden,flourish,tide,surf,
  mist:f=>vapor(f.pts,f.time+f.t,f.k,1-f.t/f.life)}
 function prepare(reduce,gain){
  quiet=reduce
  draw.areaOpacity(gain)
  for(const s of skills)if(s.i.id==='G02'||s.i.id==='G05'){
   for(const z of s.zones){
    const t=s.t-z.life
    if(s.i.id==='G02')hearth(z,t)
    else whirl(at(z.center,0),z.r/METRE,t,z.scale<1?.68:1,(.39+.61*soft(t/.12))*sat(z.life/.19),t%1)
   }
  }
  for(const f of traces)if(f.t<f.life&&paints[f.kind]){
   draw.areaOpacity(['fireFlower','windBeat','tide','garden'].includes(f.kind)?gain:1)
   paints[f.kind](f)
  }
  draw.areaOpacity(1)
  if(guarded())ward()
 }
 return {prepare,charge,contact,pulse,fade,guarded,gesture,wardStart,wardImpact,wardEnd,mend,push,slide,dart,
  nock(p,k){add('nocked',.216,{p,scale:k})},
  shatter(p,scale,x,style){
   add('splinter',.537,{p,scale})
   if(style!=='miss')sound(style==='wall'||scale<.72?'crystalChip':'crystalBreak',x)
  },
  trail(pts,time,k){add('mist',.199,{pts,time,k})}
 }
}
