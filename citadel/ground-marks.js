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
 // A single contour list serves both the decal and deterministic review.
 // Keep all live attacks in the simulation, including identical casts.
 const left=a=>a.life-a.t
 function order(rows){
  const list=rows.filter(a=>a.t<a.life&&!(a.m?.hp<=0)).sort((a,b)=>left(b)-left(a))
  const first=list.length?left(list[list.length-1]):0
  return list.map(a=>({a,urgent:left(a)-first<.066||left(a)<.28}))
 }
 function clearEye(a,rows){
  if(!a.inner)return false
  for(const b of rows){
   if(a===b||b.t>=b.life||b.m?.hp<=0)continue
   const d=b.start?along(a,b.start,b.end):dist(a,b)
   if(d<a.inner+b.r&&d+a.inner>(b.inner||0))return false
  }
  return true
 }
 function rimLine(a,urgent){
  ink(urgent?8.8:6.25,'#34172ee0')
  ink(urgent?5.86:3.93,a.tone||'#da471e')
  ink(urgent?2.9:1.87,urgent?'#fff8d3':(a.rim||'#ffe8cc')+'cf')
 }
 // One non-zero winding path. Its opaque colour is laid down once at
 // limited alpha, including where different lanes and annuli intersect.
 function wash(list){
  if(!list.length)return
  c.beginPath()
  for(const {a} of list){
   const r=a.r
   if(a.start){
    const p=a.start,q=a.end,angle=Math.atan2(q.y-p.y,q.x-p.x),l=dist(p,q)
    c.save();c.translate(p.x,p.y);c.rotate(angle)
    c.moveTo(0,-r);c.lineTo(l,-r);c.arc(l,0,r,-PI*.5,PI*.5)
    c.lineTo(0,r);c.arc(0,0,r,PI*.5,PI*1.5)
    c.closePath();c.restore()
   }else{
    c.moveTo(a.x+r,a.y);c.arc(a.x,a.y,r,0,TAU);c.closePath()
    if(a.inner){c.moveTo(a.x+a.inner,a.y);c.arc(a.x,a.y,a.inner,TAU,0,true);c.closePath()}
   }
  }
  c.fillStyle=(list.at(-1).a.tone||'#e34025')+'46';c.fill()
 }
 function tooth(x,y,angle,k){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(k,k)
  c.beginPath();c.moveTo(-7,0);c.lineTo(7,0);c.lineTo(0,11.7);c.closePath()
  ink(3.5,'#54192a')
  c.fillStyle='#ffefba';c.fill();c.restore()
 }
 // A lane erupts along its entire length. Marks converge across its
 // width. Forward arrowheads are reserved for a moving charge.
 function lane(a,urgent){
  const r=a.r,f=bound(a.t/a.life,0,1),p=a.start,q=a.end,l=dist(p,q)
  c.save();c.lineCap='round'
  c.translate(p.x,p.y);c.rotate(Math.atan2(q.y-p.y,q.x-p.x))
  c.beginPath();c.moveTo(0,-r);c.arc(l,0,r,-PI*.5,PI*.5)
  c.arc(0,0,r,PI*.5,PI*1.5);c.closePath();rimLine(a,urgent)
  const rad=Math.max(1,r-6)
  c.beginPath()
  for(const sign of [-1,1]){
   c.moveTo((1-f)*l*.5,rad*sign);c.lineTo((1+f)*l*.5,rad*sign)
  }
  ink(urgent?4.7:2.92,urgent?'#fff7db':'#ffefcfb8')
  if(urgent){
   const n=Math.max(1,Math.min(5,Math.round(l/91)))
   for(let i=0;i<n;i++)for(const sign of [-1,1])tooth((i+.5)*l/n,sign*(r-5),sign<0?0:PI,.82+.31*f)
  }
  c.restore()
 }
 function circle(a,urgent){
  const f=bound(a.t/a.life,0,1),r=a.r,inner=a.inner||0
  c.save();c.translate(a.x,a.y);c.lineCap='round'
  c.beginPath();c.arc(0,0,r,0,TAU);rimLine(a,urgent)
  const thickness=Math.min(8,(r-inner)*.27)
  // Time runs along an inset rail. The centre stays readable even when
  // the target is standing on a letter or other ground interaction.
  c.beginPath();c.arc(0,0,r-thickness,-PI*.5,TAU*f-PI*.5)
  ink(urgent?5.2:3,urgent?'#fffadf':'#fff1c8ae')
  if(urgent){
   const n=r>141?12:r>98?8:6
   for(let j=0;j<n;j++){
    const a=TAU*j/n
    tooth(Math.sin(a)*(r-5),-Math.cos(a)*(r-5),a,.8+.37*f)
   }
  }
  if(inner){
   const open=clearEye(a,hazards)
   c.beginPath();c.arc(0,0,inner,0,TAU)
   if(open){c.fillStyle='#4bb79b26';c.fill()}
   ink(6.8,open?'#124449':'#44112d')
   if(open)c.setLineDash([TAU*inner*.12,TAU*inner*.0466667])
   ink(3.81,open?'#a2ffe6':'#fff0db')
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
   wedge(r,'#d6341d54');perimeter('#c43112','#ffdc93')
   c.beginPath();c.arc(0,0,r-7,-half,half*(2*f-1));ink(4.8,'#fff6b5')
   for(const angle of [-.8,0,.8])tooth(Math.cos(angle)*(r-4),Math.sin(angle)*(r-4),angle+PI*.5,.74+.23*f)
  }else if(m.charge&&m.charge.t<m.charge.wind){
   const {start,end,wind,t,lesson,locked}=m.charge,l=dist(start,end)
   const r=m.k===3?53:35,u=bound(t/wind,0,1),tracking=lesson&&!locked
   c.translate(start.x,start.y);c.rotate(Math.atan2(end.y-start.y,end.x-start.x))
   if(tracking)c.setLineDash([15,9])
   rounded(c,-r,-r,l+r*2,r*2,r,tracking?'#ed78074d':'#d41f0c63')
   perimeter(tracking?'#cd5904':'#b72413',locked?'#fffce0':'#ffe8a9',locked)
   c.setLineDash([])
   rounded(c,-r,-r,l*u+r*2,r*2,r,'#ff431344')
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
  const port=window.Tide?.arena()
  const ground=port?null:Landplay.read()
  if(phase!=='fight'||!port?.boss&&!ground&&!hazards.length&&!landings.length&&!mobs.some(ready)&&!ScoutArt.shown()){u.uInlay.value.z=0;return}
  if(!texture)setup()
  // Centre the texture on the rendered frame, including the midpoint of
  // a co-op camera. The old 43 m clamp clipped the far side when zoomed out.
  const {x,z}=w,size=Math.max(20,w.width*1.14),unit=target.width/(METRE*size)
  c.resetTransform();c.clearRect(0,0,target.width,target.height)
  c.setTransform(unit,0,0,unit,target.width/2-x*METRE*unit,target.height/2-z*METRE*unit)
  if(port?.boss)TidePaint.marks(c)
  if(ground)Landplay.draw(c,ground,Adventure8.state().nodes)
  if(ScoutArt.shown())ScoutArt.draw(c)
  for(const a of landings)arrival(a)
  for(const m of mobs)if(ready(m))telegraph(m)
  if(hazards.length){
   const list=order(hazards)
   wash(list)
   for(const {a,urgent} of list)if(a.start)lane(a,urgent);else circle(a,urgent)
  }
  texture.needsUpdate=true;u.uInlay.value.set(x,z,size);u.uWarnings.value=texture
 }
 return {render,order,clearEye,retire(){texture?.dispose()}}
})()
