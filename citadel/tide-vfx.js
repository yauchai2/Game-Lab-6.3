'use strict'
// Tide trails run in the existing depth-tested combat pass. Every head
// position comes from the simulation. Lower detail only shortens the tail.
const TideFX=(()=>{
 const S=Math.sin,C=Math.cos
 const honey=0xffc447,cream=0xfff7ce,cyan=0x74faff,teal=0x2095ba,surf=0xe9ffed
 function relay(d,r){
  const {v,foot,offset,floor,screen,sat,soft,noise,quad,crescent,step,glow,light,stroke,facet,patch,rim,debris}=d
  const t=r.track
  if(!t)return
  const age=elapsedFight-t.at,job=t.job
  const simple=d.busy||prefs.detail==='low',quiet=d.quiet
  const hue=TideRelay.kits[job].color
  const edge=job==='mage'?0xe6ffff:job==='assassin'?0xffe8fe:job==='ranger'?0xebffd3:cream
  const height=job==='warrior'?.13:job==='mage'?.69:.89
  const origin=foot(t.from,1.17),target=foot(t.endpoint,height)
  const fade=sat(1-age/.42)
  if(fade){
   light(origin,.44*fade,hue)
   glow(origin,.88+.53*(1-fade),hue,.33*fade)
   step(target,1.53,1-fade,hue,.86)
  }
  for(const l of t.lanes){
   const u=(age-l.begin)/l.span
   if(u<0)continue
   const timer=age-l.begin-l.span,tail=job==='mage'?.47:job==='warrior'?.64:job==='ranger'?.59:.54
   if(timer>=tail)continue
   d.rewind()
   const k=sat(u),a=foot(l.a,height),b=foot(l.b,height)
   const len=Math.max(.01,a.distanceTo(b))
   const dx=(b.x-a.x)/len,dz=(b.z-a.z)/len
   const hue2=l.back?edge:hue
   const amp=(1-soft(sat(timer/tail)))*(d.danger?.82:1)
   const show=amp*(quiet?.64:1)
   const heading=Math.atan2(dz,dx),seed=43*l.i+t.k*7
   function path(m,y=0,side=0,w=1){
    return v(a.x+(b.x-a.x)*m-side*dz,height+y,a.z+(b.z-a.z)*m+side*dx,w)
   }
   const head=path(k)
   if(quiet){
    stroke(4,f=>path(f*k,0,0,.52+.48*f),.087,hue2,show,edge)
    rim(head,.35,edge,show,.11,14,.044)
    continue
   }
   const pulse=1-sat(timer/.22)
   if(pulse>0&&k>0){
    glow(head,job==='mage'?1.09:.76,hue,pulse*.44)
    if(l.i<3)light(head,.48*pulse,hue)
   }
   if(l.kind==='focus'){
    // Single targets get the same material and a concentrated impact.
    const sign=job==='assassin'?-1:1
    for(const j of [-1,1])stroke(18,f=>{
     const m=k*f,phi=TAU*m*sign
     return path(m,.29*S(PI*m)+.31*C(phi)*j,.31*S(phi)*j,.21+.79*f)
    },.108,hue,show*.86,edge)
    if(timer>0){
     const u=sat(timer/.46)
     for(let j=0;j<3;j++)
      crescent(b,j*TAU/3+u*.95,1.9,1.71-.88*u,.37,.1+.88*S(PI*u),.42,hue,edge,show,12,.4)
     glow(b,1.78*(1-u),hue,.62*show)
     debris(b,2,seed,u,hue,edge,show,9)
    }
   }else if(job==='mage'){
    // Brighter submerged branch, jittered midstream and perfectly joined
    // endpoints. Bolts briefly hang over the water before breaking apart.
    const n=bound(Math.ceil(len*3.9),5,22),phase=Math.floor(age*22)
    const zap=(s,c,w,h)=>stroke(n,(f,i)=>{
     const z=k*f,m=S(PI*z),j=noise(seed+i*1.96+phase)-.5
     return path(z,m*(h+.49*j),m*(s+.62*(noise(i*3.51+phase+seed)-.5)),.58+.66*m)
    },w,c,show,.023<w?0xecffff:0,.91)
    zap(0,0x5462ef,.125,.156);zap(0,0x99ecff,.064,.156)
    if(!simple)zap(.21,0xae84fb,.021,.41)
    if(l.earned){
     stroke(10,f=>path(k*f,-.54,.11*S(PI*4*f+age*11)),.093,0x3ecde8,.72*show,0xa1fffc)
     for(const j of [0,1])crescent(b,j*PI+.26*age,2.51,.96+.25*k,.126,.14,.03,teal,cyan,show*.82,11)
    }
    if(timer>0&&timer<.31){
     const u=sat(timer/.31)
     for(let j=0;j<3;j++){
      const a=seed+j*2.4
      const q=offset(b,a,(.18+u*.74),.17+.62*S(PI*u))
      facet(q,offset(q,a,.13+.16*(1-u),.26),.047,hue,edge,1-u)
     }
    }
   }else if(job==='warrior'){
    // Lift cut sections of basalt, settle back into a glowing seam.
    const count=bound(Math.ceil(len*1.97),3,18)
    const rock=l.back?0xa9442f:0x7e3942
    stroke(count,(f,i)=>path(f*k,.012,.206*S(4.5*i+seed),.3+.73*S(f*PI)),.247,rock,.97*show,honey)
    stroke(count,(f,i)=>path(f*k,.069,.206*S(i*4.5+seed)),.053,0xffc64d,show,0xfffbd6)
    for(let j=0;j<count;j++){
     const fraction=(j+.34)/count
     const v0=age-l.begin-l.span*fraction
     if(v0<0||v0>.59)continue
     const u=v0/.59,m=1-soft((u-.169)/.831),rnd=noise(seed+j*.76),rise=1.19*m*(.49+rnd*.89)
     const v=fraction-.039+.04*u
     const side=.31*C(j*3.94+seed)
     const back=path(v-.21/len,.02,side)
     const right=path(v,.02,side+.34),left=path(v,.02,side-.32)
     const peak=path(v+.25/len,rise,side),fore=path(v+.49/len,.04,side)
     patch(back,right,left,peak,0x5a3342,0xe36c38,show,.96*show)
     patch(left,peak,fore,right,rock,0xf09a50,.95*show,show)
     facet(path(v-.04,.021,side-.27),peak,.047,honey,cream,.97*m)
     if(!simple&&j%2){
      const p=path(v,.08+.21*S(PI*u),side+.54)
      quad(p,.32+.39*u,.3+.55*u,j,0xffba69,show*(1-u)*.47,.74,10)
      const f=path(v+.26/len,1.51*S(PI*u),side-.57)
      facet(f,screen(f,j+u*5,.31),.098,rock,honey,m)
     }
    }
   }else if(job==='knight'){
    // A curved face and a thin metallic rim roll along the catch triangle.
    // Leave a fine stitch between the two corners until the shield returns.
    if(!simple)for(let j of [-1,1])stroke(18,f=>path(k*f,-.55+.16*S(PI*f*2+j+age*7),.184*j,.46+.39*S(PI*f)),.038,j===1?0xd67a26:0x55dae3,.8*show,cream)
    const t=sat((age-l.begin-.317)/l.span)
    const sample=f=>t+(k-t)*f
    for(const j of [-1,1]){
     stroke(14,f=>path(sample(f),.097*j+.108*S(PI*f),.128*j,.12+.88*f),.116,j>0?0xffaf27:0xf9862b,show*(j>0?.83:.68),cream)
    }
    if(pulse>0){
     const q=path(k,.137*S(PI*k))
     const phi=age*13,face=(a,r)=>offset(q,a,r,.38*r*S(a+phi)+.067*C(a*2-phi))
     for(let i=0;i<16;i++){
      const left=TAU*i/16,right=left+TAU/16
      patch(face(left,.61),face(left,.11),face(right,.61),face(right,.11),i<9?0x19478a:0x137dab,0x56eafc,pulse,pulse*.96)
     }
     for(const [radius,width,c]of [[.59,.138,0xbd6823],[.572,.085,honey],[.596,.029,cream],[.173,.104,0xfac248]])
      stroke(24,f=>face(f*TAU,radius),width,c,pulse)
     glow(q,.79,honey,.48*pulse)
     for(let j=0;j<2;j++)
      crescent(q,heading+age*11+j*PI,2.38,.93,.219,.05,.32,honey,cream,pulse,12)
    }
   }else if(job==='ranger'){
    const tail=sat((age-l.begin-.33)/l.span)
    for(const j of [-1,1]){
     const col=l.back?0xb4ef6d:0x0fb397
     stroke(13,f=>{
      const u=tail+(k-tail)*f
      return path(u,.214*S(PI*u)*j,.17*S(PI*u)*j,.21+.83*f)
     },j===1?.12:.059,j===1?col:0x96fcd7,show*(j===1?.88:.71),edge)
    }
    facet(path(k-.91/len),path(k+.42/len),.178,0x258369,edge,pulse,.72)
    for(let j=1;j<8;j++){
     const f=k-j*.53/len
     if(f<0)break
     const s=j%2?-1:1,h=.16+.55*noise(j+seed)
     const q=path(f,h*S(j+age*6),s*(.21+.59*noise(j)))
     facet(q,offset(q,heading+.37*s,.27,.09),.069,0x50ba8d,0xe4ff9f,show*(1-j/9))
    }
   }else{
    // Pull the two staggered cuts through the measured blink endpoints.
    const col=l.back?0xec88ff:0x9967f1
    const sign=l.i%4<=1?1:-1
    for(let i=0;i<2;i++){
     const n=14
     stroke(n,f=>path(k*f,.114*i*sign+.42*S(PI*f)*sign,.082*i,.093+1.29*S(PI*f)),i?.054:.247,i?0xf9c7ff:0x4d2c84,show,i?0xfff7e3:col)
    }
    if(pulse>0){
     for(let j=0;j<3;j++){
      const p=path(k,.2*S(PI*k),.27*(j-1))
      facet(p,offset(p,heading+.81*sign,.91,.68*sign),.13,col,edge,pulse)
     }
    }
   }
   if(l.kind==='core')glow(head,.79,hue,.51*show)
  }
  if(t.cap&&t.count>1&&!quiet)release(d,t,r,age,hue,edge,simple)
  for(const [i,e]of r.events.entries()){
   const u=(elapsedFight-e.at)/.45
   if(u>1||u<0)continue
   d.rewind()
   const q=foot(e.p,e.focus?1.29:.77),m=1-soft(u)
   glow(q,(e.focus?1.61:.79)*m,hue,.51*m)
   if(e.kill||e.focus){
    step(q,e.focus?1.87:.92,u,hue,.72)
    if(!simple)debris(q,1.18,i*.216,u,hue,edge,m,5)
   }
  }
 }
 // Release the stored momentum over an actual contact. The cap cannot hit,
 // refill a resource or open a second attack. Its roots are world positions.
 function release(d,t,r,age,hue,edge,simple){
  const {v,foot,offset,screen,stroke,soft,sat,glow,light,facet,patch,crescent,quad,noise}=d
  const u=sat((age-t.capAt)/.67)
  if(u<=0||u>=1)return
  d.rewind()
  const q=foot(t.cap,.17),rise=1-(1-u)**4,fall=1-soft(sat((u-.13)/.87))
  const focus=d.danger?.65:1
  const bright=fall*focus
  const boost=.68+Math.min(t.count,8)*.04
  const dir=Math.atan2(t.dir.y,t.dir.x)
  if(u<.45)light(q,bright*.72,hue)
  if(t.job==='mage'){
   // A branch sinks into each puddle, then the last current falls from above.
   for(let j=0;j<(simple?1:3);j++){
    const hit=r.events[Math.max(0,r.events.length-1-j*3)]
    if(!hit||j&&r.events.length<j*3+1)break
    const age=u-.094*j
    if(age<=0||age>.75)continue
    const top=(j?3.72:6.45)*boost
    const bottom=foot(hit.p,.21),stamp=Math.floor(age*16)
    const size=(j?.64:1)*(1-soft(age/.75))*focus
    const arc=(m,i)=>{
     const f=m*sat(age*13),p=1-f
     const side=(noise(stamp*9+i*1.71)-.5)*S(PI*f)*1.04
     return v(bottom.x+(.68*C(dir)+.33*j)*p+side,top*p+.21,bottom.z+p*.55+S(8*i+stamp)*S(PI*f)*.23,.61+f)
    }
    stroke(13,arc,.206*size,0x5b43d6,.93*size,0x63cfff)
    stroke(13,arc,.089*size,0x83edff,.98*size,0xffffff)
    if(age>.075){
     const h=sat((age-.075)*1.6)
     for(let k=0;k<2;k++)crescent(bottom,dir+h*1.68+k*PI,2.93,.52+rise*1.68,.42-.22*h,.06,.26,0x279bdd,0xbffff4,size,17,.24)
     glow(bottom,1.91*size,cyan,.69*size)
     for(let k=0;k<(simple?5:11);k++){
      const a=k*2.42+iSeed(j),len=(.64+noise(7*k+j)*2.02)*rise
      const drop=offset(bottom,a,len,S(h*PI)*(.57+1.38*noise(4+k*3.02)))
      facet(drop,offset(drop,a,.25*size,.35*C(h*PI)),.064,0x3eacd5,0xe4ffff,size)
     }
    }
   }
  }else if(t.job==='ranger'){
   // Curling fletching follows the actual arrow turn. The leaf tips break
   // away and drift back opposite the incoming shot.
   for(const sign of [-1,1]){
    const a=dir+sign*(.39+.86*u)
    const wave=(s,i)=>offset(q,a+sign*(s-.14)*2.31,.28+rise*(.57+2.52*s),.12+1.73*S(s*PI)*rise)
    stroke(26,wave,.154*fall,0x168763,.78*bright,0x7ff6af)
    for(let i=0;i<(simple?4:10);i++){
     const f=(i+.59)/10,l=wave(f)
     const h=offset(l,a+sign*(f*2.63+.39),(.34+.49*noise(i*3.18))*fall,.13+(.33+u)*rise)
     facet(l,h,.069+.097*noise(i+21),i%2?0x299263:0x6fb727,0xedffae,.92*bright,.33)
    }
   }
  }else if(t.job==='assassin'){
   for(const sign of [-1,1]){
    const a=dir+PI*.5*sign
    const h=offset(q,a,.83,1.15)
    const radius=boost*rise*2.62
    crescent(h,a-1.58+u*1.95,2.91,radius,.49*fall,.07,sign*1.33,0x552098,0xffb5fa,.91*bright,26,.46)
    for(let j=0;j<5;j++){
     const x=offset(h,a-j*.38+u*1.76,radius*(.6+.063*j),.56*S(j*1.7))
     facet(x,offset(x,a-1,.87*fall,.56*sign),.081,0x6f47bb,0xffddfe,bright)
    }
   }
  }else if(t.job==='warrior'){
   for(const sign of [-1,1]){
    const a=dir+.38*sign
    for(let j=0;j<(simple?3:8);j++){
     const r=(1+noise(j*3.96)*2.2)*rise,h=(.87+1.84*noise(j+7))*S(PI*u)
     const rock=offset(q,a+.21*sign*j,r,h)
     facet(rock,screen(rock,j*1.66+sign*7*u,.14+.36*fall),.17*fall,0x7a3341,0xf59749,bright)
     quad(rock,.061,.12,dir,honey,.78*bright,1,10)
    }
    crescent(q,a-.12,1.26*sign,(1+rise*2.16)*boost,.246,.16,.31,0xce4825,0xffec9d,bright,18,.38)
   }
  }else{
   for(const sign of [-1,1]){
    const b=offset(q,dir,1.37*u,.26+.76*S(PI*u))
    const head=dir+PI*.5*sign+2.65*u
    crescent(b,head,2.86,rise*2.45,.33*fall,.11,.81*sign,0xd67320,cream,.9*bright,19,.38)
    stroke(18,f=>offset(b,head+f*2.31,rise*2.6,.16+.19*S(f*PI)),.054,honey,bright,cream)
   }
  }
  function iSeed(j){return t.k*1.92+j*1.02}
 }
 function foam(d,b){
  const {v,foot,offset,floor,screen,sat,soft,noise,quad,crescent,step,glow,light,stroke,facet,patch,rim,debris}=d
  const t=elapsedFight,port=Tide.arena(),time=port.time
  const l=Tide.limits()
  const point=(x,y,z,w=1)=>v(port.x/METRE+x,y,port.y/METRE+z,w)
  const quiet=d.quiet,simple=d.busy||prefs.detail==='low'
  function wake(start,end,z,amp,age,y=.04){
   const n=Math.max(6,Math.ceil((end-start)*2.08))
   let prev,front
   for(let j=0;j<=n;j++){
    const f=j/n,x=start+(end-start)*f
    const phase=age*6+x*3.45
    const h=amp*(.41+.17*S(phase)+.17*S(phase*.63)+.33*S(f*PI))
    const a=point(x,y,z-.7*amp)
    const c=point(x,y+h,z+.134*C(phase))
    if(j)patch(prev,front,a,c,0x147991,0x96fffb,.4*amp,.88*amp)
    if(!quiet&&j%2===0){
     const q=point(x,y+h+.15*amp,z+.14)
     quad(q,.19*amp,.101*amp,phase,surf,.94*amp,.89,10)
    }
    prev=a;front=c
   }
   stroke(n,f=>{
    const x=start+(end-start)*f,phase=age*6+x*3.45
    return point(x,y+amp*(.41+.17*S(phase)+.17*S(phase*.63)+.33*S(f*PI)),z+.134*C(phase),.75+.23*C(phase))
   },.103*amp,surf,.93)
  }
  if(!b||b.act!==2){
   const sea=!b||b.act===1?-1.12:-3.03
   if(!quiet)for(let j of [-1,1]){
    d.rewind()
    for(let k=0;k<(simple?3:6);k++){
     const x=j*(10.3+k*.52),z=-4.6+((k*.95+time*.49)%5.71)
     const a=point(x,sea+.26,z)
     const u=(time*.54+k*.27)%1
     crescent(a,(j>0?.28:PI*.51)+.31*u,1.14,1.19+u*1.47,.13+.31*(1-u),.09,.05,0x63e7dc,surf,.69*S(u*PI),15)
    }
   }
  }
  if(!b)return
  if(b.act===1&&b.state!=='cross'){
   for(let j=0;j<2;j++){
    const arm=b.claws[j],side=arm.side
    d.rewind()
    if(!b.left[j])continue
    const two=TideCrab.center(side,1)
    const k=world3D.port19.rig.arms[j].knot
    const wp=v(0,0,1.05).applyMatrix4(k.matrixWorld)
    const start=foot(two,1.38)
    const gap=Math.min(.32,start.distanceTo(wp)*.117)
    if(!Number.isFinite(wp.x)||start.distanceTo(wp)>16)continue
    stroke(12,f=>v().lerpVectors(start,wp,f).add(v(0,-S(PI*f)*gap,0)),.081,0x934929,.92,0xffdd99)
   }
  }
  if(b.state==='rise'&&!quiet){
   d.rewind()
   const u=sat(b.age/2.8),f=S(PI*u)
   wake(-10.3,10.3,-5.61,.93*f,time,-.77)
   for(let k=0;k<(simple?14:41);k++){
    const a=(time*.81+k*5.37)%1,z=-6.36+2.2*a
    const x=(noise(10+k)*2-1)*10.2
    const h=(noise(k+19)*1.52+.98)*S(a*PI)
    const p=point(x,-.87+h,z)
    quad(p,.16,.18+.16*a,0,cyan,.89*f*(1-a),.69,10)
   }
  }
  if(b.state==='cross'){
   // Foam parts on both sides of the gangway, keeping the runner clear.
   const u=sat(b.age/b.next)
   if(!quiet)for(const j of [-1,1])for(let i=0;i<3;i++){
    d.rewind()
    const z=Tide.at(hero).z
    wake(j*2.07,j*10.8,z-.55+.48*i,S(PI*u)*(.65+i*.1),time,-.08)
   }
  }
  for(const w of b.sweep){
   if(t<w.at||w.resolved)continue
   d.rewind()
   const u=sat((t-w.at)/w.duration),a=Tide.at(w.p),r=w.r
   const use=quiet?.5:1
   if(w.kind==='echo'||w.kind==='surge'||w.kind==='peal'){
    const z=-l[1]+2*l[1]*u
    const segments=w.kind==='echo'?[[-l[0],a.x-r],[a.x+r,l[0]]]:[[a.x-r,a.x+r]]
    for(const [a,b] of segments){
     wake(a,b,z,(.61+.21*S(u*PI))*use,time)
     if(!simple&&!quiet)wake(a,b,z-.86,.43,time+.3)
    }
    if(w.kind==='echo'){
     const o=point(0,1.33,-2.23)
     glow(o,1.48+.67*u,honey,.23+.16*S(PI*u))
     for(let i=0;i<3;i++){
      const k=(u+i*.333)%1
      stroke(32,f=>offset(o,TAU*f,1.42+k*2,.1-.92*k),.043,honey,1-k,cream)
     }
    }
   }else if(w.kind==='slam'){
    const k=foot(w.p,.08)
    if(u>.60){
     const m=1-(u-.60)/.40
     rim(k,r*.99,cream,.86,.12,32,.042)
     if(!quiet)for(let j=0;j<5;j++)
      crescent(k,j*TAU/5-u*.45,1.15,r-.06,.13,.11,.062,0xff7040,cream,.97,11,.21*m)
    }
    if(!quiet){
     const node=world3D.port19.rig.arms[w.side<0?0:1].knot
     const p=v(0,0,1.26).applyMatrix4(node.matrixWorld)
     glow(p,1.69,honey,.26+.17*u)
     for(let j=0;j<10;j++){
      const k=(u*1.83+.21*j)%1
      const a=offset(p,j*2.7,1.17*noise(j+1),-k*k*3.22)
      if(a.y>.04)facet(a,v(a.x,a.y-.28*k,a.z),.065,0x419bbe,0xb1fff5,.68*(1-k))
     }
    }
   }else if(w.kind==='rake'||w.kind==='pinch'){
    if(!quiet)for(let i=0;i<3;i++){
     const start=point(w.side*(l[0]-u*w.r*1.68),.35+i*.17,-2)
     crescent(start,w.side<0?-.9:PI-.9,1.8,2.08,.33,.18,.43,0xff7349,cream,.66*S(u*PI),18)
    }
   }else if(w.kind==='rope'){
    const p=foot(w.p,1.08),q=point(-w.side*5.44,.28,2.87)
    stroke(20,h=>v().lerpVectors(p,q,h).add(v(0,-.48*(1-u)*S(h*PI),0)),.076+.042*u,0xb25432,1,cream)
   }else if(w.kind==='lean'&&!quiet){
    for(let j=0;j<8;j++){
     const z=-3.81+j*1.09
     stroke(13,f=>point(w.side*(((u*1.33+.62*j)%1)*20-12+f*3.2),.31+.26*S(f*3+j),z+.18*S(f*4+j),S(PI*f)),.047,surf,.78*S(u*PI))
    }
   }
  }
  for(const [i,e]of b.foam.entries()){
   d.rewind()
   const age=t-e.at,a=Tide.at(e.p),kind=e.kind
   const q=foot(e.p,.07)
   const u=sat(age/(kind==='tap'?.253:kind==='chime'?1.4:.84)),m=1-soft(u)
   if(u>=1)continue
   if(kind==='tap'||kind==='open'||kind==='line'){
    const p=foot(e.p,kind==='line'?.53:1.04)
    glow(p,1.24*m,honey,.39*m)
    if(kind==='open')step(p,1.72,u,honey,.9)
    if(!quiet&&kind!=='line')for(let i=0;i<4;i++){
     const l=offset(p,i*1.53+.6,1.47*u,.48*S(u*PI))
     facet(l,screen(l,i+u*5,.21),.079,honey,cream,m)
    }
    continue
   }
   if(kind==='chime'||kind==='return'){
    q.y=1.82
    for(let j=0;j<4;j++){
     const a=sat(u*1.46-j*.151)
     stroke(42,f=>offset(q,f*TAU,1.27+(1-(1-a)**2)*7.88,.2-.97*a),.048+.069*(1-a),honey,.93*(1-a),cream)
    }
    light(q,m*.89,honey);glow(q,3.21*m,honey,.51*m)
    if(!quiet)debris(q,5,i*2.17,u,0xf1a549,cream,.89,26)
    continue
   }
   const hit=kind==='slam',snap=kind==='break'
   if(hit||snap||kind==='brood'){
    const heat=hit?0xff852c:snap?honey:0xce6eee
    const count=hit?28:16
    const rad=hit?2.8:1.78
    const pop=1-(1-u)**4
    step(q,rad,u,heat,.86)
    for(let i=0;i<3;i++){
     const r=rad*pop*(1-.134*i)
     crescent(q,i*2.1+u*.92,2.073,r,.59*m,.089,.17,heat,cream,m,13,.24)
    }
    if(quiet)continue
    glow(q,1.92*m,heat,.62*m);light(q,.91*m,heat)
    for(let j=0;j<(simple?count/2:count);j++){
     const a=j*2.39,k=noise(3+j*1.73)
     const r=rad*(.11+(.48+.77*k)*pop)
     const h=(hit?1.61:1.14)*(.58+noise(9+j))*S(PI*u)
     const p=offset(q,a,r,h)
     facet(p,screen(p,j*.59+u*7,.11+.43*k),.043+.054*k,j%4?0x9e4b2e:0x765038,j%4?0xffc174:cream,m)
     if(hit&&j%2===0&&u<.86){
      const k=offset(q,a,r,.44*S(u*PI))
      quad(k,.44+u*.46,.46+u*.31,j,0xffe2ac,.56*m,.86,10)
     }
    }
   }else if(!quiet){
    if(kind==='echo'||kind==='surge'||kind==='peal'){
     const center=kind==='echo'?0:a.x
     wake(Math.max(-l[0],center-3.73),Math.min(l[0],center+3.73),l[1]-.31+.92*u,m,time)
    }else if(kind!=='lean'){
     const p=point(e.side*4.46,.35,0)
     for(let j=0;j<2;j++)crescent(p,j*PI+u*2.19,2.84,3.41,.77*m,.02,.75,0xff8544,cream,m,23,.38)
    }
   }
  }
 }
 function draw(d){
  const p=Tide.arena(),r=TideRelay.state()
  if(!r)return
  d.rewind()
  if(p)foam(d,p.boss)
  d.rewind();if(r.track)relay(d,r)
  d.rewind()
 }
 return {draw}
})()
