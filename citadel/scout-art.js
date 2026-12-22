'use strict'
// One mesh pool with the loot and one depth-aware warning layer. The warm
// solid strike and dashed footwork remain distinguishable without colour.
const ScoutArt=(()=>{
 const charging=m=>m.carrier&&['wind','step','second','out','back'].includes(m.carrier.phase)
 const shown=()=>!!(leg?.trap16||stageStats?.pursuit?.go&&(Scout.coming()||mobs.some(m=>m.hp>0&&charging(m))))
 const amber='#ffb444',cream='#fff3bf',rust='#ac3514'
 function ring(c,p,r,t,col,live=false){
  c.save();c.translate(p.x,p.y)
  c.beginPath();c.arc(0,0,r,0,TAU)
  c.fillStyle=col+(live?'73':'38');c.fill()
  c.lineWidth=5;c.strokeStyle=rust;c.stroke()
  c.lineWidth=2.5;c.strokeStyle=cream;c.stroke()
  if(live){
   c.clip();c.strokeStyle='#ffeaad';c.lineWidth=2.3
   for(let i=-2;i<=2;i++)for(const k of [-1,1]){
    c.beginPath();c.moveTo(-r,r*k+i*38);c.lineTo(r,-r*k+i*38);c.stroke()
   }
  }else{
   for(let j=0;j<8;j++){
    c.rotate(PI/4);c.fillStyle=cream
    c.beginPath();c.ellipse(0,r*(1.29-.29*t),4,10,.62,0,TAU);c.fill()
   }
   c.beginPath();c.arc(0,0,r*.9,-PI/2,t*TAU-PI/2)
   c.lineWidth=6;c.strokeStyle=amber;c.stroke()
  }
  c.restore()
 }
 function beam(c,a,b,width,t,arrow=true){
  const v=direction(b.x-a.x,b.y-a.y)
  c.lineCap='round'
  line(c,a,b,'#ee64124a',width*2)
  line(c,a,b,rust,6);line(c,a,b,cream,2.1)
  const end={x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t}
  line(c,a,end,amber,4.5)
  if(arrow)for(const k of [-1,1]){
   const pt={x:b.x-v.x*19+v.y*k*11,y:b.y-v.y*19-v.x*k*11}
   line(c,pt,b,cream,4)
  }
 }
 function draw(c){
  const zone=leg.trap16
  if(zone)ring(c,zone,zone.r,1,zone.kind==='smoke'?'#6746ae':zone.kind==='ward'?'#bd7416':'#de6419',true)
  c.save()
  const a=Scout.coming()
  for(const m of a?[...mobs,a.enemy]:mobs){
   if(m.hp<=0||!charging(m))continue
   const s=m.carrier,t=bound(s.t/s.life,0,1)
   if(s.side&&s.phase!=='second'){
    c.setLineDash([9,9]);line(c,m,s.side,cream,5);c.setLineDash([])
    dot(c,s.side.x,s.side.y,19,19,cream,3)
   }
   if(s.phase==='step')continue
   if(s.r)ring(c,s.focus,s.r,t,s.kind==='smoke'?'#6746ae':s.kind==='ward'?'#bd7416':'#de6419')
   else if(s.apex){
    c.beginPath();c.moveTo(s.origin.x,s.origin.y)
    c.quadraticCurveTo(s.bend.x,s.bend.y,s.apex.x,s.apex.y)
    c.quadraticCurveTo(s.back.x,s.back.y,s.origin.x,s.origin.y)
    c.lineWidth=33;c.strokeStyle='#ee641252';c.stroke()
    c.lineWidth=3;c.strokeStyle=cream;c.stroke()
    dot(c,s.apex.x,s.apex.y,19,19,amber,5)
    if(s.point)dot(c,s.point.x,s.point.y,21,21,cream,4)
   }else if(s.kind==='cord')beam(c,m,s.focus,27,t,false)
   else if(s.width)beam(c,m,s.finish,s.width,t)
   else for(const a of Scout.lines(s.aim,s.kind)){
    const q=['fork','fan'].includes(s.kind)?Scout.clipped(m,{x:m.x+a.x*477,y:m.y+a.y*477}):s.finish
    beam(c,m,q,19,t)
   }
  }
  c.restore()
 }
 function render(w,place){
  if(phase==='shop'||phase==='fight')TrailSigns.prop(w,place)
  if(phase!=='fight'||!stageStats.pursuit?.go)return
  const a=Scout.coming()
  for(const m of a?[...mobs,a.enemy]:mobs){
   const s=m.carrier
   if(!s||m.hp<=0)continue
   const disc=s.point&&['out','back'].includes(s.phase)
   const {x,z}=toMetres(disc?s.point:m)
   const t=charging(m)?Math.min(1,s.t/s.life):0
   const fall=prefs.motion&&m===a?.enemy?Math.min(1,(a.age-a.warning)/(a.show*.69)):1
   if(fall<.22)continue
   const height=disc?.83:1.03+.25*t+1.68*(1-fall*fall)
   const roll=disc&&prefs.motion?s.t*10:s.kind==='hammer'?-1.3*t:.23
   place(s.id,disc?x:x+(m.x<hero.x?.64:-.64),w.data.height(x,z)+height,z+.39,disc?.58:s.id[0]==='W'?.78:.5,-w.angle+.17,.18,roll)
  }
 }
 return {charging,shown,draw,render}
})()
