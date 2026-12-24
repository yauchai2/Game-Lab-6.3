'use strict'
// G27. One reflected pose, two independent weapon sweeps. All positions come
// from the resolved blink and actual burst contacts, including a clipped hop.
function createMirrorStep(draw){
 const {vec,mix,sat,soft,noise,traces,add,at,center,quad,glow,flare,light,band,point,eye,up,east,reduced}=draw
 const rose=0xff388b,pearl=0xfff6ff,petal=0xff96df
 function begin(start,end,aim,scale){
  const a=at(start,0),b=at(end,0)
  if(a.distanceToSquared(b)<.09)return
  add('mirror',.72,{a,b,axis:Math.atan2(aim.y,aim.x),echo:scale<1,
   dir:anim?.dir||hero.dir,role:job,branch:discipline().id})
 }
 function cut(s,q,j,aim,scale){
  const echo=scale<1
  add('sickle',.43,{s,q,j,echo,p:at(q,0),r:s.r/METRE,axis:Math.atan2(aim.y,aim.x)})
  sound(echo?'mirrorEcho':j?'mirrorLand':'mirrorSlip',q.x)
 }
 function impact(s,m){
  // burst() is synchronous. An echo, a wall stop and two hits on the same
  // enemy must each kick away from the correct side of the path.
  for(let i=traces.length-1;i>=0;i--){
   const f=traces[i]
   if(f.t>0)break
   if(f.kind==='sickle'&&f.s===s){
    if(traces.filter(x=>x.kind==='mirrorHit').length<12)
     add('mirrorHit',.36,{p:center(m),j:f.j,echo:f.echo,size:m.k===3?1.38:m.elite?1.17:1})
    return f.q
   }
  }
 }
 // Sample the same simulation clock in Players3D, before the light pass.
 function look(){
  if(phase!=='fight'||!prefs.motion||reduced.matches)return
  for(let i=traces.length-1;i>=0;i--){
   const f=traces[i]
   if(f.kind==='mirror'&&!f.echo&&f.t<.57)return f
  }
 }
 function glint(p,a,r,k){
  flare(p,a,r*.85,.132*r,pearl,k)
  quad(p,.11*r,.087*r,a,pearl,k,1,5)
  glow(p,r*.77,petal,k*.56)
 }
 function charge(p,u){
  const flash=soft((u-.35)/.65)
  light(p,.69*u,rose)
  glow(p,.59*u,rose,.73*u)
  glint(p,.76+.46*u,.46*flash,flash)
 }
 function sweep(f,quiet){
  const {t,p,r,j,axis,seed}=f
  // Near blade at shin height, far blade lifting past the shoulder. Driving
  // both sweeps in the same direction makes the second read as a continuation.
  const u=quiet?.46:sat(t/.164),attack=soft(t/.042),fade=1-soft((t-.086)/.147)
  if(quiet&&t>.167)return
  const power=(f.echo?.56:1)*(quiet?.59:1)
  const angle=axis+1.34-3.96*(1-(1-u)**1.55)
  const span=quiet?2.76:(1.97+1.82*attack)*(1-.48*soft((t-.114)/.128))
  const width=(quiet?.09:mix(.194,.413,attack)*fade)*(j?1.05:1)
  function arc(a,rad=1,h=0){
   const k=a-axis,range=r*rad
   return vec(p.x+range*Math.cos(a),
    p.y+.84+h-(.37+.09*j)*Math.sin(k)+(.17-.31*j)*Math.cos(k),p.z+range*Math.sin(a))
  }
  if(fade>0){
   const blade=[],rim=[],slip=[]
   for(let i=0;i<=38;i++){
    const v=i/38,a=angle+span*(1-v)
    const w=Math.sin(PI*v)**.73*(.65+.79*v),rad=.951+.049*Math.sin(v*PI)
    blade.push(point(arc(a,rad),w))
    if(!quiet){
     rim.push(point(arc(a+.043,rad+.132+.029*(1-v),-.031),Math.sin(v*PI)**.7))
     slip.push(point(arc(a+.195,rad-.196+.066*v,.088*(1-v)),w*w))
    }
   }
   const k=fade*power,head=blade[30]
   if(!quiet){
    light(head,.78*k,rose)
    light(arc(angle+1.8,.41),.29*k,rose)
    band(blade,width*1.72,rose,.49*k,0,4)
    band(rim,.021,petal,.89*k,.67)
    band(slip,.049,rose,.83*k,.68)
    band(slip,.018,pearl,.78*k,.6)
    glow(head,.86,rose,.35*k)
   }
   band(blade,width,0xffffff,k,.92,11)
  }
  if(quiet)return
  const tail=soft((t-.079)/.097)*(1-soft((t-.174)/.189))*power
  if(!tail)return
  const line=[]
  for(let i=0;i<=40;i++){
   const v=i/40,a=angle+4.78*(1-v)
   line.push(point(arc(a,1.015+.13*t,.093*t),Math.sin(PI*v)**.62))
  }
  band(line,.073,rose,.67*tail,.15,4)
  band(line,.015,pearl,.9*tail,.72)
  for(let i=0;i<13;i++){
   const s=seed*37+i,n=noise(s),v=sat((t-.085-n*.128)/(.134+.074*noise(s+50)))
   if(!v||v>=1)continue
   const a=axis+1.38-n*4.29-.21*v
   const q=arc(a,1+.096*v,(.17+.45*noise(s+82))*v)
   glint(q,a,.048+.103*noise(s+31),Math.sin(PI*v)*power)
  }
 }
 function ring(f){
  const {p,t,seed}=f,rise=1-(1-sat(t/.238))**3,k=f.echo?.56:1
  const size=f.size*(.43+.62*rise)
  const fade=k*(1-soft((t-.07)/.25)),snap=k*(1-soft((t-.008)/.083))
  // The circular accent faces the lens. Offset just far enough to break
  // across the struck model without projecting through nearby scenery.
  const c=p.clone().addScaledVector(eye,.68*f.size)
  c.y+=.153*rise
  if(snap){
   glow(c,.77,0xffb8d2,.38*snap)
   glint(c,f.j?.83:-.82,.89*f.size,.83*snap)
   light(p,.36*snap,petal)
  }
  if(fade<=.002)return
  const split=soft((t-.12)/.215),turn=seed+rise*.35
  quad(c,size*1.2,size*1.2,turn,pearl,fade,.86,12+split)
  for(let j=0;j<3;j++){
   const a=(j+.786*(1-.42*split))*TAU/3+turn
   const tip=c.clone().addScaledVector(east,size*Math.cos(a)).addScaledVector(up,size*Math.sin(a))
   glint(tip,.86,.285*fade,.83*fade)
  }
 }
 function thread(f){
  const {a,b,t,seed,axis}=f
  if(t<.052)return
  const tip=soft((t-.052)/.106),pull=soft((t-.259)/.261),k=(f.echo?.39:1)*(1-pull)
  const normal=vec(-Math.sin(axis),0,Math.cos(axis))
  function cord(v,h=0){
   const q=a.clone().lerp(b,v)
   const w=Math.sin(v*PI)
   q.y+=.94+.133*v+w*(h+.053*Math.sin(v*TAU-17*t)+pull*.27)
   return q.addScaledVector(normal,.114*w*Math.sin(8*t+v*2))
  }
  if(k){
   for(let j=0;j<2;j++){
    const hair=[]
    for(let i=0;i<=12;i++){
     const v=(j?1-i/24:i/24)*(1-pull)
     hair.push(point(cord((j?v+pull:v)*tip),1-.85*pull*i/12))
    }
    band(hair,.094,rose,.88*k,.14,4)
    band(hair,.022,petal,k,.6)
    band(hair,.0095,pearl,k,.83)
   }
   const p=cord(tip)
   glint(p,.78,.31,k)
   glow(p,.69,rose,.62*k)
   light(p,.52*k,rose)
  }
  for(let i=0;i<14;i++){
   const n=noise(seed*17+i),u=sat((t-.171-n*.142)/(.22+.169*noise(seed+i*4)))
   if(!u||u>=1)continue
   const q=cord(n,u*(.49*noise(i)-.12))
   q.addScaledVector(normal,.59*(noise(i+21)-.5)*u)
   q.y+=u*(.26+.7*noise(i+8))
   const fade=Math.sin(PI*u)**2*(f.echo?.47:1)
   glint(q,.25+u,.081+.096*noise(i+4),fade)
  }
 }
 function prepare(quiet){
  for(const f of traces){
   if(f.kind==='mirror'&&!quiet)thread(f)
   if(f.kind==='sickle')sweep(f,quiet)
   if(f.kind==='mirrorHit'&&!quiet)ring(f)
  }
 }
 return {begin,cut,impact,look,charge,prepare}
}
