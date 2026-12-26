'use strict'
// A jointed flying whale. Its letter bag, cap and wax seals belong to
// the post road, its tail and fins are animated in the body frame.
const WhaleSculpt=(()=>{
 const {cos,sin,PI}=Math
 const brass='ffb128',cap='dd3930',navy='162945',ivory='fff3ce',cyan='4be7dc'
 const skin=(u,v,w)=>Sculpt.mix('22b9cf','163b8f',Math.max(0,.5+v*.44-.27*w))
 function trunk(b){
  b.orb(0,0,0,1.09,.908,1.251,skin,28,14,0,0,.896)
  b.orb(0,-.42,.183,.941,.547,1.109,ivory,22,13)
  b.tube([[-.585,-.248,1.051],[-.36,-.32,1.19],[0,-.349,1.268],[.36,-.32,1.19],[.585,-.248,1.051]],
   [.03,.04,.044,.04,.03],navy,8)
  for(const i of [-1,1]){
   b.scope(Sculpt.transform(i*.692,.044,.931,i*.65,-.16,i*.16),()=>{
    b.orb(0,0,0,.203,.257,.085,'fffde7',15,10)
    b.orb(-i*.043,.023,.067,.124,.191,.057,navy,14,8)
    b.orb(-.038,.079,.116,.041,.054,.012,'ffffff')
    b.orb(i*.112,-.208,.019,.113,.055,.042,'ee7969')
    b.rod([-i*.161,.163,.075],[i*.239,.346,.021],.063,navy,9,.038)
   })
   for(let j=0;j<3;j++)b.orb((.79+j*.09)*i,.482-j*.065,.635-.159*j,.07,.043,.07,'a4fff5')
   b.scope(Sculpt.transform(i*.93,-.181,-.51,i*1.83,0,i*.1),()=>{
    b.box(0,0,0,.82,.76,.37,'763322',.085)
    b.box(0,.079,.08,.749,.363,.303,'d77730',.073)
    b.box(0,.018,.237,.207,.203,.071,brass,.031)
    for(let j=-1;j<=1;j++)b.box(.14*j,.363,.03,.478,.295,.055,j===1?'ffdd9a':ivory,.02)
   })
  }
  b.scope(Sculpt.transform(0,.763,.02,.13,-.19,-.189),()=>{
   b.rod([0,-.02,0],[0,.23,0],.556,navy,24,.624)
   b.orb(0,.306,0,.771,.287,.739,cap,24,12,0,0,.82)
   b.orb(0,.08,.416,.673,.068,.507,navy,18,7)
   b.ring(0,.181,0,.631,.051,brass)
   b.orb(0,.303,.726,.183,.181,.064,brass)
   b.box(0,.307,.801,.232,.138,.033,ivory,.01)
   for(const i of [-1,1])b.rod([i*.101,.358,.82],[0,.296,.82],.012,cap,5)
   b.orb(0,.57,0,.108,.084,.108,brass)
  })
 }
 function tail(b){
  b.tube([[0,0,0],[0,.056,-.392],[0,.254,-.868],[0,.59,-1.053]],[.59,.505,.331,.183],'1788c4',14,0,.83)
  for(const i of [-1,1])b.scope(Sculpt.transform(i*.366,.646,-1.074,-i*.4,.54,i*.26),()=>{
   b.orb(0,0,0,.54,.128,.257,skin,14,7)
   b.orb(i*.31,.055,.084,.153,.073,.104,cyan,9,6)
  })
  b.ring(0,.509,-1.031,.244,.053,brass)
 }
 function fin(b,i){
  b.scope(Sculpt.transform(.403*i,0,-.1,i*.381),()=>{
   b.orb(0,0,0,.688,.158,.275,skin,19,9)
   b.orb(i*.334,.053,-.022,.141,.088,.212,cyan)
  })
 }
 // These are phases of the live wind-up. There is no second animation
 // clock. A counter, an interruption and a restored save cut on the cast.
 function wind(h,moving){
  if(!h)return {breathe:0,kick:0}
  const a=Math.max(0,Math.min(1,h.t/h.life))
  const dir=h.m.castCount%4===1?1:-1
  if(!moving)return {breathe:.418,kick:dir*.463}
  const ramp=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)}
  const swell=ramp(a/.587)*(1-ramp((a-.748)/.246))
  const kick=sin(PI*ramp((a-.726)/.274))
  return {breathe:swell-.44*kick,kick:dir*(swell-.716*kick)}
 }
 function place(state,draw,t,envelope){
  const h=Postwhale.mail()
  const {breathe,kick}=wind(h,state.motion)
  for(const a of state.actors){
   if(!a.whale18)continue
   const s=a.scale*.951,u=a.yaw,c=cos(u),l=sin(u),d=state.motion?t:0
   const t0=d*(a.danger>.35?6:3.5)
   const y=a.flying+s*(1.201+.105*sin(t0)+.094*breathe)
   const nod=.04*cos(t0)+.16*(a.flash?1:0)-.098*kick
   const x=a.x+(a.reaction?.x||0),z=a.z+(a.reaction?.z||0)
   const stretch=1-(a.reaction?.squash||0)-(a.squash||0)+.124*breathe
   draw('whale',trunk,x,z,y,s,u,nod,stretch,1.09,-.227+.045*sin(t0)-.143*breathe)
   draw('tail',tail,x-.828*s*l,z-.828*s*c,y+.143*sin(t0-.38)-.127*s*breathe,s,u+.177*sin(t0)+.672*kick,nod,1,0,-.339*breathe)
   for(const i of [-1,1]){
    const finX=i*.86*s,finZ=.271*s
    draw('fin'+i,b=>fin(b,i),x+c*finX+l*finZ,z+c*finZ-l*finX,y-.068+.131*breathe,s,u,nod+.27*kick+i*(a.ready?.73:.41*sin(t0-.5)-.08))
   }
   if(!h&&(a.ready||a.flash||a.danger>.35)){
    const f=a.flash?'fffdd5':a.ready?'ff7979':'ffb52a'
    draw('fanfare'+f,b=>b.ring(0,0,0,.361,.04,f),x,z,y+s*1.51,.74+.127*cos(t0),0,nod)
   }
  }
  if(h)for(const p of h.stamps18){
   const {x,z,h:top}=Postroad.paper(p)
   const r=state.motion?Math.min(1,h.t*7,(h.life-h.t)*9):1
   draw('stamp18',b=>envelope(b,0,0,0,1),x,z,top-world3D.data.height(x,z)+.057*sin(t*6),r*1.32,.06,.11*sin(t*5))

  }
  const flight=stageStats?.airmail18
  if(!flight||!state.motion)return
  const r=(elapsedFight-flight.at)/.38
  if(r<0||r>=1)return
  const p=Postroad.paper(flight.from),q=toMetres(flight.to)
  const x=p.x+r*(q.x-p.x),z=p.z+r*(q.z-p.z)
  const top=p.h*(1-r)+(world3D.data.height(q.x,q.z)+1.79)*r
  draw('stamp18',b=>envelope(b,0,0,0,1),x,z,top-world3D.data.height(x,z)+1.77*sin(r*PI),1.13+.24*sin(r*PI),.06,2*PI*r)
 }
 // One static mesh for the vane in town, sculpted from the boss parts.
 function miniature(b){
  trunk(b)
  b.scope(Sculpt.transform(0,0,-.828),()=>tail(b))
  for(const i of [-1,1])b.scope(Sculpt.transform(i*.86,-.07,.271,0,0,.13*i),()=>fin(b,i))
 }
 return {place,miniature,wind}
})()
