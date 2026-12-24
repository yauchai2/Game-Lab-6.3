'use strict'
// Dynamic ground decals. A single transparent map is sampled in metres by
// the trail, paving, shallow pools and bridges. Sun and actor passes ignore
// the map, so no warning or dash can erase a character's silhouette.
const GroundMarks=(()=>{
 let target,texture,c
 function setup(){
  target=document.createElement('canvas');target.width=target.height=1024
  texture=new THREE.CanvasTexture(target);texture.flipY=false
  texture.minFilter=THREE.LinearFilter;texture.generateMipmaps=false
  c=target.getContext('2d')
 }
 // The dark keyline is on the true boundary. Colour and time progress
 // stay inside it. This keeps a warning legible in shade and in bright snow.
 function ink(width,col){c.lineWidth=width;c.strokeStyle=col;c.stroke()}
 function perimeter(tone,rim,locked=false){
  ink(locked?10:8,'#39172bbd')
  ink(locked?7:5.8,tone)
  ink(locked?4.2:2.65,rim)
 }
 function lane(a){
  const r=a.r,f=bound(a.t/a.life,0,1),p=a.start,q=a.end,l=dist(p,q)
  c.save();c.lineCap='round'
  c.translate(p.x,p.y);c.rotate(Math.atan2(q.y-p.y,q.x-p.x))
  rounded(c,-r,-r,l+r*2,2*r,r,a.tone+'79')
  perimeter(a.tone,a.rim)
  // A lane erupts along its full length. Two long fronts reach both
  // sides together. Arrows are reserved for a travelling charge.
  const u=r*f
  if(u>0){
   rounded(c,-u,-u,l+u*2,2*u,u,a.tone+'96')
   ink(2.2,a.rim+'ca')
  }
  c.restore()
 }
 function circle(a){
  const f=bound(a.t/a.life,0,1),r=a.r,inner=a.inner||0,col=a.tone||'#ea3516'
  const rim=a.rim||'#fff1ba'
  c.save();c.translate(a.x,a.y);c.lineCap='round'
  const band=(from,to,paint)=>{
   if(to<=from)return
   c.beginPath();c.arc(0,0,to,0,TAU)
   if(from>0){c.moveTo(from,0);c.arc(0,0,from,0,TAU)}
   c.fillStyle=paint;c.fill('evenodd')
  }
  const tint=c.createRadialGradient(0,0,inner,0,0,r)
  tint.addColorStop(0,col+'5a');tint.addColorStop(.76,col+'69');tint.addColorStop(1,col+'b2')
  band(inner,r,tint)
  const front=inner?r-(r-inner)*f:r*f
  if(inner)band(front,r,col+'a1')
  else band(0,front,col+'9c')
  if(front>0)dot(c,0,0,front,front,rim+'d4',2.4)
  c.beginPath();c.arc(0,0,r,0,TAU);perimeter(col,rim)
  c.beginPath();c.arc(0,0,r,-PI*.5,TAU*f-PI*.5);ink(5,'#fffdef')
  if(inner){
   // A separate attack may occupy the eye. Never paint green over it.
   const open=!hazards.some(b=>a!==b&&exposed(a,b))
   if(open)dot(c,0,0,inner,inner,'#49e7a82b')
   c.beginPath();c.arc(0,0,inner,0,TAU)
   ink(8,open?'#096459':'#451227')
   ink(4.2,open?'#baffd4':rim)
  }else{
   // One warning at the centre. Repeated lettering and radial ticks used
   // to compete with the direction cues and obscure overlapping circles.
   label(c,'!',0,0,a.m?.k===3?32:25,'#fffded',a.ice?'#17449c':'#711927',4)
  }
  c.restore()
 }
 function telegraph(m){
  c.save();c.lineCap='round';c.lineJoin='round'
  if(m.wind){
   const d=m.wind.aim,f=bound(1-m.wind.left/m.wind.duration,0,1)
   const r=touchRange(m)+16,half=Math.acos(.38)
   c.translate(m.x,m.y);c.rotate(Math.atan2(d.y,d.x))
   const wedge=(reach,tint)=>{
    c.beginPath();c.moveTo(0,0);c.arc(0,0,reach,-half,half)
    c.closePath();c.fillStyle=tint;c.fill()
   }
   wedge(r,'#e5371b8a');perimeter('#c43112','#ffdc93')
   wedge(r*f,'#e7320aa4')
   c.beginPath();c.arc(0,0,r*f,-half,half);ink(3.4,'#fff6b5')
  }else if(m.charge&&m.charge.t<m.charge.wind){
   const {start,end,wind,t,lesson,locked}=m.charge,l=dist(start,end)
   const r=m.k===3?53:35,u=bound(t/wind,0,1),tracking=lesson&&!locked
   c.translate(start.x,start.y);c.rotate(Math.atan2(end.y-start.y,end.x-start.x))
   if(tracking)c.setLineDash([15,9])
   rounded(c,-r,-r,l+r*2,r*2,r,tracking?'#ed780774':'#d41f0c98')
   perimeter(tracking?'#cd5904':'#b72413',locked?'#fffce0':'#ffe8a9',locked)
   c.setLineDash([])
   rounded(c,-r,-r,l*u+r*2,r*2,r,'#ff431375')
   c.beginPath();c.arc(l*u,0,r,-PI*.5,PI*.5);ink(3.2,'#fff3afd1')
   for(let i=24;i<l-7;i+=68){
    const x=i+(SpellStage.moving()?u*18:0)
    c.beginPath();c.moveTo(x-13,-r*.39);c.lineTo(x,0);c.lineTo(x-13,r*.39)
    ink(6.2,'#94251193');ink(3.7,locked?'#fffce0':'#fff0b7')
   }
  }
  c.restore()
 }
 function arrival(a){
  const m=a.enemy
  if(a.age<=0)return
  const t=Math.min(1,a.age/a.warning),fall=Math.max(0,(a.age-a.warning)/a.show)
  const boss=m.k===3,wide=boss?97:m.elite?62:45
  const r=wide*(SpellStage.moving()?.63+.37*(1-(1-t)**3)+.29*fall:1)
  c.save()
  if(a.entry15){
   c.lineCap='round';c.globalAlpha=bound(Math.min(t*5,1-fall*fall),0,1)
   line(c,m,a.entry15,'#8b1a1f82',28)
   c.setLineDash([11,9]);line(c,m,a.entry15,'#ffe79f',4);c.setLineDash([])
  }
  c.translate(m.x,m.y)
  c.globalAlpha=bound(Math.min(t*5,1-fall*fall),0,1)
  c.beginPath();c.arc(0,0,r,0,TAU)
  c.lineWidth=boss?7:4;c.strokeStyle=boss?'#9a2341':'#844325';c.stroke()
  c.fillStyle=boss?'#db2d554f':'#f07c273d';c.fill()
  c.beginPath();c.arc(0,0,r,-PI/2,TAU*t-PI/2)
  c.lineWidth=boss?4:2.8;c.strokeStyle='#fff29b';c.stroke()
  c.rotate(SpellStage.moving()?t*.7:0)
  for(let i=0;i<(boss?8:4);i++){
   c.rotate(TAU/(boss?8:4))
   c.beginPath();c.moveTo(r-13,0);c.lineTo(r+4,-6);c.lineTo(r+10,0);c.lineTo(r+4,6);c.closePath()
   c.fillStyle='#fff3a5';c.fill()
  }
  c.restore()
 }
 const ready=m=>m.hp>0&&!m.crystal&&(m.wind||m.charge&&m.charge.t<m.charge.wind)
 function render(w){
  const u=w.uniform
  const ground=Landplay.read()
  if(phase!=='fight'||!ground&&!hazards.length&&!landings.length&&!mobs.some(ready)&&!ScoutArt.shown()){u.uInlay.value.z=0;return}
  if(!texture)setup()
  const x=hero.x/METRE,z=hero.y/METRE,size=Math.min(43,Math.max(20,w.width*1.04)),unit=target.width/(METRE*size)
  c.resetTransform();c.clearRect(0,0,target.width,target.height)
  c.setTransform(unit,0,0,unit,target.width/2-hero.x*unit,target.height/2-hero.y*unit)
  if(ground)Landplay.draw(c,ground,Adventure8.state().nodes)
  if(ScoutArt.shown())ScoutArt.draw(c)
  for(const a of landings)arrival(a)
  for(const m of mobs)if(ready(m))telegraph(m)
  for(const a of hazards)if(a.start)lane(a);else circle(a)
  texture.needsUpdate=true;u.uInlay.value.set(x,z,size);u.uWarnings.value=texture
 }
 return {render,retire(){texture?.dispose()}}
})()
