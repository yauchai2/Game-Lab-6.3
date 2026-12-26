'use strict'
// Read the encounter clock, never keep a second clock. In particular an
// interrupted cast vanishes immediately, a different pending strike survives
// and resuming a suspended fight does not replay the wind-up.
const Bearing=(()=>{
 const {min,max,sin,cos,PI}=Math
 const clamp=x=>min(1,max(0,x))
 const ease=x=>{const t=clamp(x);return t*t*(3-2*t)}
 function read(m){
  if(m.k!==3||m.hp<=0||Postwhale.here(m))return
  let next
  for(const h of hazards){
   if(h.m!==m||h.t>=h.life)continue
   if(!next||h.life-h.t<next.life-next.t)next=h
  }
  const wind=m.wind||m.charge&&m.charge.t<m.charge.wind&&m.charge
  const broken=m.breakUntil>elapsedFight
  if(!wind&&!next&&!broken&&!(m.chant>0))return
  const age=wind?wind.duration!=null?wind.duration-wind.left:wind.t:next?next.t:max(0,.53-m.chant)
  const duration=wind?(wind.duration||wind.wind):next?next.life:.53
  const preparing=next||wind||m.chant>0
  const motion=SpellStage.moving()
  const step=motion?clamp(age/max(.01,duration)):.49
  const opened=broken?(motion?ease((m.breakUntil-elapsedFight)/.24):1):0
  // A break grants extra damage. Some patterns stay dangerous during the
  // opening. Keep the attacking limb up until the last real impact.
  const pressure=preparing?(motion?.28+.72*ease(step*3.7):1):0
  return {n:3*terrain.chapter+Seasons.tier(),f:pressure,step,
   dip:opened*(preparing?.21:1),side:m.castCount%2?1:-1,ring:!!next?.inner,motion}
 }
 // Blender joint order in critters.py and menagerie.py. These are the
 // already-interpolated, absolute 3x4 socket matrices. Rotate about each
 // socket's own origin, leaving its attachment point fixed.
 function socket(p,j,u,v,r){
  const a=j*12+4*u,b=j*12+4*v,c=cos(r),s=sin(r)
  for(let k=0;k<3;k++){
   const m=p[a+k],n=p[b+k]
   p[a+k]=m*c-n*s;p[b+k]=m*s+n*c
  }
 }
 function pulse(p,j,x,y,z){
  for(let k=j*12;k<j*12+12;k+=4){p[k]*=x;p[k+1]*=y;p[k+2]*=z}
 }
 function apply(p,b,a,accent){
  const {n,f,step,dip,side,motion,ring}=b
  const pitch=(j,k)=>socket(p,j,1,2,k)
  const open=(j,k)=>socket(p,j,0,2,k)
  const turn=(j,k)=>socket(p,j,0,1,k)
  const pair=(l,r,fn)=>{fn(l,-1);fn(r,1)}
  const reach=motion?ease((step-.56)/.44):.56
  const span=f*(1-reach*.785),snap=motion?sin(PI*step)*f:f*.86
  const swing=side*snap
  let crouch=.084*dip,shine=f
  if(n<=2){
   // Ember, Tide, Crown. Remain planted, split the wings, then narrow
   // the crest into a torch. Widen the silhouette at the opening.
   crouch+=span*(n===0?.198:.113)
   pitch(3,.241*span+.27*dip);pitch(8,.241*span+.27*dip)
   pair(4,6,(j,s)=>{
    pitch(j,-1.99*f+.61*span+.44*dip)
    open(j,s*(.63*span-.34*dip))
    open(j+1,s*(.42*f-.453*dip))
   })
   if(n===1)turn(8,.553*swing)
   if(n===2)pulse(p,8,1-.37*span,1-.155*span,1+.096*span-.31*dip)
  }else if(n===3){
   // Crab claws first show the distance between them and then close.
   pair(5,9,(j,s)=>{
    pitch(j,-1.82*f+.15*dip)
    turn(j,s*(.467*span-.652*reach*f-.182*dip))
    p[12*j+11]+=.367*snap-.135*dip
   })
   pitch(1,.267*span);crouch+=.092*reach*f
  }else if(n===4){
   // Forehead dips before the dorsal fin cuts the surface.
   pitch(1,.45*span);turn(4,-.856*swing)
   pair(2,3,(j,s)=>open(j,s*(-.547*span+.28*dip)))
   a.rotation.z+=.25*swing
   a.position.y+=.29*f*reach-.115*span
  }else if(n===5){
   turn(1,-.267*swing);turn(2,1.098*swing)
   pair(3,5,(j,s)=>{pitch(j,-1.817*f);open(j+1,.63*s*span)})
   a.rotation.y-=.264*swing
   a.position.y+=.14*snap
  }else if(n===6||n===8){
   const king=n===8,k=king?4:6
   pulse(p,k,1-.233*span,1-.137*span,1+.206*span-.14*dip)
   p[k*12+11]-=.19*span+.067*dip
   pair(k-2,k-1,(j,s)=>{pitch(j,-1.942*f);open(j,.51*s*span)})
   shine=king?f*(.21+.79*reach):f
   crouch+=.11*span
  }else if(n===7){
   const sweep=motion?sin(PI*(step*2.04+.12)):1
   pair(2,3,(j,s)=>{open(j,s*(.756*sweep*f-.59*dip));turn(j,s*(.46*f+.36*swing*s))})
   a.rotation.z+=.156*swing
   a.position.y+=.237*span
  }else if(n===9){
   pitch(3,.764*span+.327*dip)
   pair(4,5,(j,s)=>{pitch(j,-1.736*f);open(j,-s*.292*f)})
   crouch+=.182*span
  }else if(n===10){
   // Pivot the shield toward the viewer. Its lower dark edge stays visible.
   pitch(5,-1.196*f-.168*span-.311*dip)
   p[71]+=.311*f-.204*dip
   turn(5,-.368*span)
   pitch(4,-1.242*f+.527*reach*f+.237*dip)
   pitch(1,.143*f)
   crouch+=.09*span
  }else if(n===11){
   turn(2,.971*swing);open(2,.27*swing)
   pair(3,4,(j,s)=>{pitch(j,-1.853*f);open(j,.67*s*span)})
   a.rotation.y+=.386*swing
   shine=motion?f*sin(PI*ease(step)):f
  }else if(n===12){
   // The sentinel's stance drops when the bells finish.
   pair(4,6,(j,s)=>{pitch(j,-2.04*f+.43*dip);open(j+1,s*(.34*span-.585*dip))})
   pitch(1,.336*dip)
   crouch+=.135*span+.071*dip
  }else if(n===13){
   pair(2,3,(j,s)=>{
    const high=s===side?span:f-span
    pitch(j,-1.398*f-1.025*high+.43*dip)
    p[j*12+11]+=.276*high
   })
   turn(4,.703*swing)
   a.rotation.z+=.144*swing
  }else{
   const wide=ring?.229:-.237
   pulse(p,6,1+wide*span,1,1-.15*span-.3*dip)
   turn(6,.34*swing);open(6,.57*swing)
   pair(2,4,(j,s)=>{pitch(j,-1.89*f+.264*dip);open(j+1,s*(.414*span-.315*dip))})
   a.position.y+=.204*snap
  }
  if(crouch>0){
   a.scale.y*=1-crouch
   a.scale.x*=1+crouch*.39
  }
  accent.set(n,shine,dip,side)
 }
 // The same body material lights only the animated socket. No screen-space
 // halo, post-process, new texture, or draw for each flash.
 const light=`
 uniform vec4 bearing;
 vec3 tell(vec3 ink){
  float k=bearing.x,f=bearing.y,b=bearing.z;
  if(f+b<=.0)return ink;
  float j=socket;
  bool gleam=false;
  vec3 pigment=vec3(1.,.382,.074);
  if(k<2.5){
   gleam=k==0.?j==4.||j==6.:j==8.;
   if(k==1.)pigment=vec3(.36,.89,1.);
   if(!gleam&&k==0.&&j>3.)ink*=1.-.331*f;
  }else if(k<5.5){
   gleam=k==3.?j==5.||j==9.:k==4.?j==1.&&position.z>.44:j==2.;
   if(k!=3.)pigment=vec3(.147,.843,.972);
  }else if(k<8.5){
   gleam=k==7.?j>=2.:j==(k==8.?4.:6.);
   pigment=vec3(.96,.378,.865);
   if(k==8.&&gleam)ink*=.656+.344*f;
   if(k==6.&&gleam)f*=1.-smoothstep(.03,.317,position.z);
  }else if(k<11.5){
   pigment=vec3(.38,.931,1.);
   gleam=k==9.?j==3.&&abs(position.x)>.48:k==10.?j==5.&&position.z>-.58:j==2.;
  }else{
   gleam=k==12.?j==4.||j==6.:k==13.?j==(bearing.w>0.?3.:2.):j==6.;
   pigment=k==13.?vec3(.416,.907,1.):vec3(1.,.743,.182);
  }
  if(gleam)ink=mix(ink,pigment,f*.39)+pigment*.185*f;
  return ink*(1.-b*.183);
 }`
 return {read,apply,light}
})()
