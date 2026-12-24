'use strict'
// All positions below are in the field's world metres. The combat clock starts
// the visual phases. Drawing never schedules a hit or asks for new targets.
function createAreaSpells(draw){
 const {vec,mix,sat,soft,noise,traces,add,at,muzzle,quad,glow,flare,light,band,point,patch,eye,up,east}=draw
 const {sin,cos,PI}=Math,tau=2*PI
 const coral=0xff805d,peach=0xffdd9a,ice=0x85efff,mint=0x65ffcf
 let quiet
 function ground(o,a,r,h=.075){
  const x=o.x+cos(a)*r,z=o.z+sin(a)*r
  return vec(x,terrain.height(x,z)+h,z)
 }
 // A polar surface laid over the actual terrain, with independent opacity,
 // tint and elevation at each radius. Adjacent bands share the same knots.
 function sheet(o,n,angle,profile,cover=1){
  let last
  for(let i=0;i<=n;i++){
   const a=angle+tau*i/n,row=profile(a,i)
   for(const k of row)k[0]=ground(o,a,k[0],k[1])
   if(last)for(let j=1;j<row.length;j++){
    const [p,,c,f]=last[j-1],[q,,d,g]=last[j]
    patch(p,q,row[j-1][0],row[j][0],c,d,f,g,cover)
   }
   last=row
  }
 }
 function shadow(o,r,alpha){
  sheet(o,18,0,()=>[[0,.052,0x361d23,alpha],[r*.78,.053,0x45252a,alpha*.82],[r,.055,0x451f1d,0]])
 }
 function spark(p,angle,r,c,a){
  glow(p,r*1.29,c,a*.34)
  flare(p,angle,r*.65,r*.127,c,a*.85)
  quad(p,r*.145,r*.105,angle,0xfffeed,a,.86,5)
 }
 // Spherical Voronoi cells form one rotating basalt shell. Intersections of
 // three bisectors give shared corners, with glowing seams and bevels inset
 // towards each cell centre. This topology is built once, not per frame.
 function plates(){
  const cells=[]
  for(let i=0;i<19;i++){
   const y=1-(i+.16+.68*noise(i+39))*2/19,r=Math.sqrt(1-y*y),a=i*2.39996+noise(i+5)*.72
   cells.push({n:vec(r*cos(a),y,r*sin(a)),corners:[],shade:noise(i+13)})
  }
  for(const [i,a] of cells.entries())for(let j=i+1;j<cells.length;j++)for(let k=j+1;k<cells.length;k++){
   const b=cells[j],c=cells[k]
   const p=vec().crossVectors(b.n.clone().sub(a.n),c.n.clone().sub(a.n)).normalize()
   if(p.dot(a.n)<0)p.negate()
   const s=p.dot(a.n)+1e-6
   if(cells.some(v=>p.dot(v.n)>s))continue
   for(const cell of [a,b,c])cell.corners.push(p)
  }
  return cells.map(({n,corners,shade})=>{
   const x=vec().crossVectors(n,east).normalize(),y=vec().crossVectors(n,x)
   const angle=p=>Math.atan2(p.dot(y),p.dot(x))
   corners.sort((a,b)=>angle(a)-angle(b))
   // A shared uneven lip and variable inset avoid a regular panel pattern.
   const rim=[]
   for(let i=0;i<corners.length;i++){
    const a=corners[i],b=corners[(i+1)%corners.length],mid=a.clone().add(b).normalize()
    for(const p of [a,mid]){
     const pulse=sin(7*p.y+2*p.x)*cos(9*p.z-3*p.x),thickness=.097+.048*pulse
     const height=.958+.032*pulse
     rim.push([p.clone().multiplyScalar(height),
      p.clone().lerp(n,thickness).setLength(height+.024),
      p.clone().lerp(n,thickness+.094).setLength(height+.063),
      p.clone().lerp(n,thickness+.22).setLength(height+.081)])
    }
   }
   return {n,shade,rim}
  })
 }
 const rock=plates(),sun=vec(-.42,.86,-.26).normalize(),spinAxis=vec(.47,.64,.31).normalize()
 const tint=(a,b,k)=>{
  const u=sat(k),v=1-u
  return ((a>>16)*v+(b>>16)*u)<<16|(((a>>8)&255)*v+((b>>8)&255)*u)<<8|((a&255)*v+(b&255)*u)|0
 }
 function basalt(p,r,turn){
  const orient=new THREE.Quaternion().setFromAxisAngle(spinAxis,turn)
  const move=q=>q.clone().applyQuaternion(orient).multiplyScalar(r).add(p)
  const faces=[]
  for(const f of rock){
   const n=f.n.clone().applyQuaternion(orient),z=n.dot(eye)
   if(z>-.61)faces.push({...f,n,z})
  }
  faces.sort((a,b)=>a.z-b.z)
  for(const f of faces){
   const value=.28+.53*f.n.dot(sun)+.24*f.shade
   const base=tint(0x291c2d,0x97634d,value),mid=tint(0x4a2e37,0xad7960,value)
   const edge=tint(0xbc6343,0xffb46f,.21+value*.74)
   const top=p.clone().addScaledVector(f.n,r*(1.03+.018*f.shade)),ring=f.rim.map(k=>k.map(move))
   for(let j=0;j<ring.length;j++){
    const a=ring[j],b=ring[(j+1)%ring.length]
    patch(a[0],a[1],b[0],b[1],0xffffb9,0xffb454)
    patch(a[1],a[2],b[1],b[2],edge,mid)
    const facet=tint(base,edge,.032+.15*noise(f.shade*17+j))
    patch(a[2],a[3],b[2],b[3],mid,facet)
    patch(a[3],top,b[3],top,facet,base)
   }
  }
 }
 // A broad hot mantle with three thinner tongues peeling into the slipstream.
 function blaze(p,r,t,strength){
  const axis=vec(.352,1,-.045),side=vec().crossVectors(axis,eye).normalize()
  glow(p,r*2.64,coral,.43*strength)
  for(let j=0;j<4;j++){
   const h=[4.05,3.31,2.83,4.79][j]+.28*sin(t*34+j*1.42)
   const offset=[0,.79,-.64,.36][j],width=[1.19,.51,.38,.35][j],line=[]
   for(let i=0;i<=19;i++){
    const u=i/19,w=sin(u*10-28*t+j*2.7)+.53*sin(u*17-38*t-j)
    const v=p.clone().addScaledVector(axis,r*(u*h-.12)).addScaledVector(side,r*(offset+.223*w*u))
    line.push(point(v,r*width*(1-u)**.69*(1+.087*w+.22*sin(PI*u))))
   }
   band(line,1.17,0xff4f43,.43*strength,0,4)
   band(line,1,0xffffff,strength*(j?.77:.97),.95,8)
   if(!j)band(line,.71,0xffcd7a,strength*.74,.60,4)
  }
  for(let j=0;j<11;j++){
   const u=(noise(j)+t*3.3)%1,v=p.clone().addScaledVector(axis,r*(.58+u*3.64))
   v.addScaledVector(side,(j%2?1:-1)*r*(.56+.72*noise(j+4)+u*.25))
   if(j%4===0)quad(v,.105*r,.064*r,1.13+u*.86,0x693743,.91*sin(PI*u),1,5)
   else flare(v,1.19,r*(.053+.23*noise(j+12)),.044*r,peach,sin(PI*u)*strength)
  }
 }
 function fall(f){
  const {p,r,start}=f,u=sat(f.t/f.life),s=f.size
  const h=9.15*(1-.63*u-.37*u*u)
  const centre=p.clone().add(vec(.352*h,h+.71*s,-.045*h)),size=.805*s
  const alpha=1-soft((u-.91)/.09)
  for(let j=0;j<2;j++){
   const line=[]
   for(let i=0;i<=42;i++){
    const v=i/42,a=j*PI+u*2.16+v*3.04
    const d=r*(1+.17*(1-soft(u*2.25))+.032*(1-v))
    line.push(point(ground(p,a,d),.24+.76*v))
   }
   band(line,.148,0xff5a69,.65*alpha,0,4);band(line,.037,0xffddc8,alpha)
   spark(line[42],.19,.175,0xffb5a1,alpha)
  }
  if(quiet){
   // Keep the warning visible without animating a plunge across the screen.
   basalt(p.clone().add(vec(0,.75,0)),.51*s,1.83)
   return
  }
  if(start&&u<.67){
   const line=[],tail=sat((u-.25)*2.65),head=sat(u*4.25)
   for(let j=0;j<=22;j++){
    const a=mix(tail,head,j/22),v=start.clone().lerp(p,a)
    v.y+=1.10*sin(a*PI)+.08*a
    line.push(point(v,.12+.88*sin(PI*j/22)))
   }
   const e=1-soft((u-.37)/.28)
   band(line,.145,coral,.61*e,0,4);band(line,.032,0xffedda,e)
   spark(start,.23,.42,peach,1-soft((u-.13)/.174))
  }
  shadow(ground(p,2.34,h*.283),size*(.94+.037*h),.51-.022*h)
  light(centre,1.78*s,0xff7940)
  light(p.clone().add(vec(0,.86,0)),.19+.56*u,coral)
  blaze(centre,size,f.t,1)
  basalt(centre,size,u*2.83+.58)
  glow(centre,size*1.47,0xffb45d,.085)
 }
 function chip(o,a,r,y,k,u,alpha){
  const p=ground(o,a,r,.045)
  if(k>.09)shadow(p,k*1.16,alpha*.34)
  p.y+=y+k*.62
  const axis=vec(cos(a),.48,sin(a)).normalize(),spin=u*6.8
  const move=v=>v.applyAxisAngle(axis,spin).multiplyScalar(k).add(p)
  const top=move(vec(.1,.93,0)),bottom=move(vec(0,-.81,0)),points=[]
  for(let j=0;j<5;j++)points.push(move(vec(cos(j*tau/5),0,sin(j*tau/5)*.91)))
  for(let j=0;j<5;j++){
   const q=points[j],b=points[(j+1)%5]
   for(const cap of [top,bottom]){
    const n=vec().crossVectors(b.clone().sub(q),cap.clone().sub(q)).normalize()
    if(cap===top)n.negate()
    if(n.dot(eye)<0)continue
    const c=tint(0x532c32,0xe2a467,.37+.66*n.dot(sun))
    patch(q,cap,b,cap,c,c,alpha)
   }
  }
 }
 function impactWave(f){
  const {p,r,t,seed}=f,phase=sat(t/.345),reach=r*(1-(1-phase)**3)
  const fade=1-soft((t-.105)/.34),flash=1-soft(t/.22)
  const c=p.clone().add(vec(0,.66,0))
  light(c,flash*1.77+fade*.68,0xff7140)
  if(t<.45){
   sheet(p,96,.31,(a,i)=>{
    const edge=reach*(.937+.063*sin(19*a)),h=.10+.17*sin(PI*phase)
    return [[0,.096,peach,.7*flash],[edge*.54,.099,0xff7258,.39*fade],
     [edge*.88,h,0xff9e83,.82*fade],[edge,h+.08*sin(PI*phase),0xfff0d4,.95*fade],
     [edge+.136,.08,coral,0]]
   },.84)
   glow(c,2.2,peach,(quiet?.17:.43)*flash)
  }
  if(quiet)return
  if(t<.29){
   const power=1-soft(t/.255)
   for(let j=0;j<12;j++){
    const a=j*tau/12,v=ground(p,a,.68*reach,.43+.71*noise(seed+j))
    const tip=v.clone().lerp(c,.56);tip.y+=.89*noise(j+7)*power
    band([point(c,.86),point(v,.55),point(tip,0)],.19,0xffb898,power*.87,.83)
    flare(c,a,.84+.64*noise(j),.061,0xfff4ac,power*.77)
   }
   quad(c,.68+.69*phase,.91-.58*phase,0,0xffefb8,flash,.96,5)
   glow(c,1.24,peach,flash*.71)
  }
  for(let j=0;j<20;j++){
   const a=(j+noise(seed+j)*.69)*tau/20,u=sat((t-.082)/.83),v=noise(seed+j*2)
   if(u>0&&u<1){
    const q=ground(p,a,r*(.54+.34*v+.36*u),.12+u*(.17+.36*v))
    const size=.21+.32*v+.48*u
    quad(q,size*1.31,size*.91,0,0xc9926a,.47*sin(PI*u)**1.2,1,10)
   }
   if(j<9){
    const b=sat((t-.024*v)/(.59+.4*noise(seed+j*4)))
    if(b>0&&b<1){
     const y=b<.68?4*b*(.68-b)*(2.17+1.55*v):4*(b-.68)*(1-b)*2.49
     chip(p,a,r*(.09+(.82+.34*v)*(1-(1-b)**2.5)),y,(.095+.121*v)*(1-soft((b-.74)/.26)),b,1-soft((b-.83)/.17))
    }
   }
  }
  for(let i=0;i<37;i++){
   const a=(i+.32)*tau/37,v=noise(i+seed),age=sat(t/(.48+.36*v))
   if(age===1)continue
   const d=r*(.12+(.81+noise(i)*.25)*(1-(1-age)**3))
   const q=ground(p,a,d,.19+(1.1+v*4.4)*age*(1-age))
   const opacity=1-soft((age-.41)/.59)
   flare(q,Math.atan2(sin(a)*up.z+.68-.93*age,cos(a)),.068+.24*(1-age),.042+.037*v,i%2?0xffada0:0xffedbe,opacity)
  }
 }

 // The persistent disc reads the very same zone as the simulation, including
 // moving auras, fixed trail lanes, changes of radius and restored checkpoints.
 function disc(z,age){
  const p=at(z.center,0),r=z.r/METRE,small=!!z.lane||z.scale<.9
  const opening=quiet?1:1-(1-sat((age+.021)/.27))**3
  const size=r*opening,fade=soft(z.life/.17)*(.6+.4*opening)
  const time=quiet?0:age,facets=small?16:32
  if(fade<.001)return
  sheet(p,facets*4,time*.19,(a,i)=>{
   const wave=.08*sin(a*5-2.6*time)+.067*cos(a*7+1.7*time)
   const ridge=.986-.011*(1+cos(i*PI*.5))
   const k=fade*(small?.74:1)
   return [[0,.068,0xdbffff,.072*k],[size*.45,.072,0xc2f4ff,.114*k],
    [size*(.76+wave*.5),.075,0x8deafb,.30*k],[size*.937,.089,0x74f3fd,.49*k],
    [size*ridge,.105,0xbaffff,.69*k],[size*(ridge+.028),.058,ice,.003]]
  },.92)
  if(quiet)return
  const line=[]
  for(let j=0;j<=facets*6;j++){
   const a=j*tau/(facets*6)+time*.19,b=sin(PI*(j%6)/6)
   line.push(point(ground(p,a,size*(.929+b*.07),.11),.66+.54*b))
  }
  band(line,small?.015:.024,0xb9faff,.93*fade,.96)
  for(let j=0;j<(small?7:18);j++){
   const a=j*2.4+.26*time,b=noise(j+23),u=(.63*time+b)%1
   const q=ground(p,a,size*(.7+.21*noise(j+6)),.124+.23*u)
   const k=(small?.41:.73)*fade*sin(PI*u)
   quad(q,.81,.39,Math.sin(a)*.45,0x8cffff,k*.21,.72,10)
   if(j%3===0)spark(q,u,.095+.064*b,0xdbffff,k)
  }
 }
 function frostWave(f){
  const p=at(f.center,0),t=f.t,r=f.r,u=t/f.life,small=f.scale<.9
  const dist=r*(.083+.874*(1-(1-u)**1.64)),end=1-soft((u-.54)/.46)
  const alpha=soft(u*9)*end*(small?.76:1)
  const source=p.clone().add(vec(0,.58,0))
  light(source,(.19+.51*(1-soft(u*2)))*end,ice)
  sheet(p,small?32:64,0,()=>[[dist*.78,.09,ice,0],[dist*.946,.093,0xcaffff,.25*alpha],
   [dist,.12,ice,.35*alpha],[dist+.072,.09,ice,0]],.77)
  if(quiet)return
  if(f.start&&t<.26)spark(f.start,.45-.54*u,.77,0xa6ffff,1-soft(t/.26))
  const count=small?13:31
  for(let j=0;j<count;j++){
   const h=f.seed*39+j,v=noise(h+2),a=(j+noise(h)*.89)*tau/count+.53*u
   const age=sat((u-v*.104)/(.79+noise(h+3)*.16))
   if(!age||age===1)continue
   const b=sin(PI*age)
   const radius=dist*(.71+.285*v)
   const q=ground(p,a,radius,.136+b*(.19+.34*noise(h+7)))
   const s=(small?.56:1)*(.109+.117*noise(h+5))*(.37+.63*b**.46)
   const fade=soft(age*6)*(1-soft((age-.59)/.41))
   const turn=a+.734*age+.57*v
   glow(q,s*1.62,0x82eeff,.26*fade)
   if(j%4===1)flare(q,turn,s*.54,s*.297,0xefffff,fade)
   else quad(q,s,s*(.84+.16*sin(turn)),turn,0xffffff,fade,.98,9)
  }
 }
 function frostContact(f){
  if(quiet||f.m.hp<=0||f.m.slow<=0)return
  const p=at(f.m,0),r=f.m.k===3?.86:.45,u=f.t/f.life
  const fade=(1-soft((u-.72)/.28))*(.53+.47*(1-soft(u*4)))
  for(let j=0;j<6;j++){
   const a=tau*j/6+u*2.17,q=ground(p,a,r,.14+.066*sin(a*2+u*6))
   glow(q,.295,0x88f5ff,.30*fade)
   quad(q,.062,.103,a+.21,0xc0ffff,.86*fade,.89,2)
  }
 }
 // A single release off the nock, three independent falling formations, and
 // a short vortex only at a registered contact. Landings do not follow a mob.
 function leaving(f){
  const u=f.t/f.life,p=f.start,dir=f.p.clone().sub(p);dir.y=0;dir.normalize()
  const side=vec(-dir.z,0,dir.x),fade=1-soft((u-.41)/.59)
  light(p,.65*fade,mint)
  if(quiet)return
  spark(p,.6,.57,0x9effff,.84*fade)
  const end=sat(u*1.36),start=soft((u-.22)/.78)
  for(let j=-1;j<2;j++){
   const line=[]
   for(let i=0;i<=14;i++){
    const v=i/14,x=mix(start,end,v)
    const q=p.clone().addScaledVector(dir,x*(3.41+j*.54)).addScaledVector(side,x*j*.48)
    q.y+=x*(2.29+3.81*x+j*.36)
    line.push(point(q,.12+.88*sin(v*PI)))
   }
   band(line,.182,0x49ffed,.39*fade,0,4);band(line,.063,0xc8ffff,.91*fade,.89)
  }
 }
 function arrow(tip,trail,width,alpha){
  // Diamond-section spearhead, split vanes and a taper following the
  // velocity, so a formation is also readable against pale grass.
  const side=vec().crossVectors(trail,eye).normalize()
  const nock=tip.clone().addScaledVector(trail,width*1.32)
  const base=tip.clone().addScaledVector(trail,width*.41)
  const mid=tip.clone().addScaledVector(trail,width*.31).addScaledVector(eye,.084*width)
  const line=[point(mid,.29),point(base,.72),point(nock,.75),
   point(tip.clone().addScaledVector(trail,2.06*width),.48),point(tip.clone().addScaledVector(trail,3.74*width),0)]
  band(line,.254*width,0x54ffef,alpha*.61,0,4)
  band(line,.085*width,0x168ca8,alpha*.96,.94)
  band(line,.038*width,0xcdffff,alpha*.94,.82)
  for(const j of [-1,1]){
   const wing=base.clone().addScaledVector(side,j*width*.158)
   const edge=base.clone().addScaledVector(side,j*width*.117)
   patch(tip,mid,wing,mid,0xaeffff,0x30cfec,alpha)
   patch(tip,mid,edge,mid,j===1?0xe2ffff:0x0598b4,0xabfcff,alpha)
   const feather=nock.clone().addScaledVector(trail,.147*width).addScaledVector(side,.099*width*j)
   patch(nock,feather,nock.clone().addScaledVector(trail,-.193*width),feather,0x4cfff1,0x8ddfe9,.87*alpha)
  }
  glow(tip,.193*width,ice,.23*alpha)
 }
 function volley(f){
  const {p,wave,r}=f,t=f.t,u=sat(t/f.life),count=quiet?3:7
  const from=(wave===1?-1:1),slope=.39*from
  if(!wave){
   light(p.clone().add(vec(0,.69,0)),.42*soft(u),mint)
   sheet(p,48,0,()=>[[r*.88,.084,mint,0],[r*.989,.095,0xc5ffff,.53*sin(PI*u)],[r,.073,mint,0]])
  }
  for(let j=0;j<count;j++){
   const a=wave*PI*.48+j*2.4,d=r*Math.sqrt((j+.13)/count)*.91
   const target=ground(p,a,d,.051)
   const s=sat((u-j%3*.044)/(1-j%3*.044))
   const height=(quiet?2.5:8.62)*(1-s**1.39)
   const trail=vec(-slope+.054*cos(a),1,.043*sin(a)-.13).normalize()
   const tip=target.clone().addScaledVector(trail,height/trail.y)
   const fade=soft(s*4)*(.9+.094*sin(a))
   if(!quiet&&s>.49)shadow(target,.144,.41*soft(2*s-1))
   arrow(tip,trail,quiet?.66:.89+.11*sin(a),fade)
  }
 }
 function gustWave(f){
  const {p,r,wave}=f,u=f.t/f.life,fade=1-soft((u-.31)/.69)
  light(p.clone().add(vec(0,.91,0)),(.44+.13*wave)*fade,mint)
  if(quiet){
   sheet(p,40,0,()=>[[.84*r,.074,mint,0],[r,.086,0x9affee,.51*fade]])
   return
  }
  for(let i=0;i<7;i++){
   const a=wave*PI*.48+i*2.4,d=r*Math.sqrt((i+.13)/7)*.91
   const q=ground(p,a,d,.132+.37*u)
   const t=1-soft(u*2.26)
   spark(q,a,.42,0xbbffff,t)
   const leaf=ground(p,a+u*.27,d+.43*u,.081+.77*sin(PI*u))
   const axis=vec(cos(a+.38+u*3),.53,sin(a+.38+u*3))
   const x=leaf.clone().addScaledVector(axis,.19),y=leaf.clone().addScaledVector(axis,-.145)
   const side=vec().crossVectors(eye,axis).setLength(.058*(.7+.3*sin(u*9)))
   const wing=leaf.clone().add(side),other=leaf.clone().sub(side)
   patch(x,wing,y,wing,0x519d46,0x8adc59,fade)
   patch(x,other,y,other,0x408043,0x1e7342,fade)
  }
  for(let j=0;j<2;j++){
   const line=[]
   for(let i=0;i<=26;i++){
    const v=i/26,a=j*PI+wave*1.76+u*3.42+v*2.24
    line.push(point(ground(p,a,r*(.57+.44*soft(u*1.55))*(1-.11*v),.12+.22*v+.18*u),sin(PI*v)))
   }
   band(line,.088,0x55e9bb,.62*fade,.90)
   band(line,.024,0xcffff2,.52*fade,.78)
  }
 }
 function vortex(f){
  if(quiet)return
  const u=f.t/f.life,fade=soft(f.t/.063)*(1-soft((u-.46)/.54))
  const r=f.r*(.52+.42*soft(u*3)+.19*u),p=f.p
  for(let j=0;j<3;j++){
   const line=[]
   for(let i=0;i<=20;i++){
    const v=i/20,a=j*tau/3+u*7.21+v*4.02+f.seed
    const q=ground(p,a,r*(.72+.26*sin(v*PI)+.075*j),.11+j*.27+v*.52+.36*u)
    line.push(point(q,(.83+.27*j)*sin(PI*v)**.78))
   }
   band(line,.31,0x52f1aa,.52*fade,.81,4)
   band(line,.134,0x68efbf,.71*fade,.94)
   band(line,.037,0xbcffe2,.62*fade,.85)
  }
 }
 // Contact refreshes the same local accent rather than stacking a new
 // whirlwind or a second pair of frost cuffs on every damage tick.
 function contact(skill,m){
  const id=skill.i.id
  if(id!=='G12'&&id!=='G24')return
  const kind=id==='G12'?'rime':'vortex',same=traces.find(f=>f.kind===kind&&f.m===m)
  if(same){
   if(kind==='rime')same.t=0
   else same.life=same.t+.69
   return
  }
  if(kind==='rime')add(kind,2,{m})
  else if(traces.filter(f=>f.kind===kind).length<10)add(kind,.69,{m,p:at(m,0),r:m.k===3?1.33:.86})
 }
 const paints={fall,impactWave,frostWave,rime:frostContact,leaving,volley,gustWave,vortex}
 function prepare(reduced,gain){
  quiet=reduced
  draw.areaOpacity(gain)
  for(const s of skills)if(s.i.id==='G12')for(const z of s.zones)disc(z,s.t-z.life)
  for(const f of traces)if(f.t<f.life&&paints[f.kind]){
   // Give the airborne rock and arrows full opacity above a faded field.
   draw.areaOpacity(['volley','leaving','fall'].includes(f.kind)?1:gain)
   paints[f.kind](f)
  }
  draw.areaOpacity(1)
 }
 return {
  prepare,contact,surface:{ground,sheet,spark},
  meteor(q,r,delay,scale){
   sound('fallingRock',q.x)
   const hand=scale===1&&anim?.spell?.i?.id==='G06'?muzzle():null
   return add('fall',delay,{p:at(q,0),start:hand,r:r/METRE,size:scale<1?.72:1})
  },
  crash(q,r,scale,flight){
   // The delayed hit can run a fraction of a tick before a visual timer.
   flight.life=0
   add('impactWave',1.04,{p:at(q,0),r:r/METRE})
   sound(scale<1?'rockAfter':'rockHit',q.x)
  },
  frost(center,r,scale,lane,beat){
   const hand=!beat&&!lane&&anim?.spell?.i?.id==='G12'?muzzle():null
   add('frostWave',.87,{center,r:r/METRE,scale,start:hand})
   if(!lane)sound(beat?'iceRipple'+(beat-1)%3:scale===1?'iceOpen':'iceRipple2',center.x)
  },
  loose(q){add('leaving',.23,{start:muzzle(),p:at(q,0)})},
  rain(q,r,wave,flight){return add('volley',flight,{p:at(q,0),r:r/METRE,wave})},
  gust(q,r,wave,arrows){
   arrows.life=0
   add('gustWave',.52,{p:at(q,0),r:r/METRE,wave})
   sound('gust'+wave,q.x)
  }
 }
}
