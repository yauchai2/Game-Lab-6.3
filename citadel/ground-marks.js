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
 function lane(a){
  const r=a.r,f=bound(a.t/a.life,0,1),p=a.start,q=a.end
  c.save();c.lineCap='round'
  line(c,p,q,a.tone+'52',2*r)
  line(c,p,q,a.tone+'ac',2*r*f)
  c.translate(p.x,p.y);c.rotate(Math.atan2(q.y-p.y,q.x-p.x))
  const l=dist(q,p)
  const edge=(w,col,h)=>{
   c.beginPath();c.arc(0,0,w,PI/2,PI*1.5);c.arc(l,0,w,-PI/2,PI/2);c.closePath()
   c.strokeStyle=col;c.lineWidth=h;c.stroke()
  }
  edge(r,a.tone,7);edge(r-2.5,a.rim,3.5)
  c.setLineDash([8,6]);edge(r*f,'#fffde7',2.8);c.setLineDash([])
  // Twin arrows at either end point at the locked lane, even when standing on it.
  for(const sign of [-1,1]){
   c.save()
   c.translate(sign===1?0:l,0);c.scale(sign,1)
   for(let j=0;j<2;j++){
    const x=19*j+20*f
    for(let s of [-1,1])line(c,{x:x-17,y:s*18},{x,y:0},a.rim,4.6)
   }
   c.restore()
  }
  c.restore()
 }
 function circle(a){
  const f=bound(a.t/a.life,0,1),r=a.r,inner=a.inner,boss=a.m?.k===3,col=a.tone||'#ea3516'
  c.save();c.translate(a.x,a.y)
  const disk=(d,k)=>dot(c,0,0,d,d,k)
  const edge=(d,k,h)=>dot(c,0,0,d,d,k,h)
  const band=(d,k)=>{
   c.beginPath();c.arc(0,0,r,0,TAU);c.moveTo(d,0);c.arc(0,0,d,0,TAU)
   c.fillStyle=k;c.fill('evenodd')
  }
  if(inner){band(inner,col+'55');band(r-(r-inner)*f,col+'95')}
  else{disk(r,col+(boss?'66':'49'));disk(r*f,col+'85')}
  edge(r,col,6);edge(r-4,a.rim,2.5)
  c.beginPath();c.arc(0,0,r,-PI*.5,TAU*f-PI*.5)
  c.lineWidth=5;c.strokeStyle='#fffde7';c.stroke()
  if(inner){
   disk(inner,'#49e7a835');edge(inner,'#abffcf',6.5);edge(inner+3,'#0f7866',3)
   for(let j=0;j<9;j++){
    const t=TAU*j/9
    label(c,'!',Math.cos(t)*(r+inner)/2,Math.sin(t)*(r+inner)/2,29,'#fff5d6','#8d2918',5)
   }
  }else{
   const n=a.ice?6:8
   for(let j=0;j<n;j++){
    c.rotate(TAU/n)
    line(c,{x:r*.68,y:0},{x:r*.87,y:0},a.rim,3.4)
    if(a.ice)for(const k of [-1,1])line(c,{x:r*.82,y:k*8},{x:r*.76,y:0},a.rim,2.3)
   }
   label(c,'!',0,0,boss?31:23,'#fffded',a.ice?'#17449c':'#931312',4)
  }
  c.restore()
 }
 function telegraph(m){
  c.save()
  if(m.wind){
   const d=m.wind.aim,a=Math.atan2(d.y,d.x),f=bound(1-m.wind.left/m.wind.duration,0,1)
   const r=touchRange(m)+16
   c.translate(m.x,m.y);c.rotate(a)
   c.beginPath();c.moveTo(0,0);c.arc(0,0,r,-1.18,1.18);c.closePath();c.fillStyle='#ed321167';c.fill()
   for(const [width,tint] of [[8,'#b8260b'],[4,'#ffef94']]){
    c.beginPath();c.arc(0,0,r,-1.18,1.18);c.lineWidth=width;c.strokeStyle=tint;c.stroke()
   }
   c.beginPath();c.arc(0,0,r*f,-1.18,1.18);c.lineWidth=5;c.strokeStyle='#ff6015';c.stroke()
  }else if(m.charge&&m.charge.t<m.charge.wind){
   const {start,end,wind,t}=m.charge,a=Math.atan2(end.y-start.y,end.x-start.x),l=dist(start,end)
   const r=m.k===3?53:35,u=t/wind
   c.translate(start.x,start.y);c.rotate(a)
   const tracking=m.charge.lesson&&!m.charge.locked
   if(tracking)c.setLineDash([15,9])
   rounded(c,-r,-r,l+r*2,r*2,r,tracking?'#ea750651':'#d4190785')
   c.strokeStyle=m.charge.locked?'#fff6d1':'#ffe6af';c.lineWidth=m.charge.locked?6:4;c.stroke()
   c.setLineDash([])
   if(m.charge.locked)for(const s of [-1,1]){
    line(c,{x:l-14,y:s*r},{x:l+11,y:s*(r-14)},'#fff6d1',6)
    line(c,{x:10,y:s*r},{x:-15,y:s*(r-14)},'#fff6d1',6)
   }
   line(c,{x:0,y:0},{x:l*u,y:0},'#ff38129c',r*1.69)
   for(let i=20;i<l-11;i+=53){
    const x=i+(prefs.motion?u*21:0)
    for(const sign of [-1,1])line(c,{x:x-14,y:sign*r*.53},{x,y:0},'#fff1a0',5)
   }
  }
  c.restore()
 }
 function arrival(a){
  const m=a.enemy
  if(a.age<=0)return
  const t=Math.min(1,a.age/a.warning),fall=Math.max(0,(a.age-a.warning)/a.show)
  const boss=m.k===3,wide=boss?97:m.elite?62:45
  const r=wide*(prefs.motion?.63+.37*(1-(1-t)**3)+.29*fall:1)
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
  c.rotate(prefs.motion?t*.7:0)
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
