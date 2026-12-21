'use strict'
// Convert world metres to logical screen pixels only at the drawing boundary.
// A mask on terrain and the rig resolve the actual depth. This transparent
// pass is reserved for tells, numbers and hand-animated arcs and sparks.
const heroWidth=Players3D.heroScale*3.43*2*METRE
const monsterSize=[103,100,114,210,57,57,246,264,121]
function projectPoint(p,h=0){return world3D.project(p.x/METRE,p.y/METRE,h)}
function anchorCoords(p,flat=false,h=0){
 const screen=projectPoint(p,h),k=world3D.units/METRE
 ctx.translate(screen.x,screen.y);ctx.scale(k,flat?k*world3D.sn:k)
 ctx.translate(-p.x,-p.y)
 return screen
}
function atObject(p,fn,flat=false,h=0){
 ctx.save();anchorCoords(p,flat,h);fn(p);ctx.restore()
}
function relativeScreen(p,q,from=projectPoint(p),h=0){
 const to=projectPoint(q,h)
 return {x:p.x+(to.x-from.x)*METRE/world3D.units,y:p.y+(to.y-from.y)*METRE/world3D.units}
}
function actorPoints(){
 const k=heroWidth/512,a=anim,p=Knight.sample(a.id,a.dir,a.index,Math.max(0,a.t*20-a.index))
 const pts=[]
 for(let j=0;j<6;j++)pts.push({x:hero.x+(p[177+2*j]-256+p[190])*k,y:hero.y+(p[178+2*j]-352+p[191]-p[189])*k})
 return pts
}
// Sweep a tapered blade trail. Its bright leading edge follows the attack,
// while the older inner ribbon fades into the scene.
function arc(f,t){
 ctx.save();ctx.translate(f.x,f.y-9);ctx.scale(1,world3D.sn);ctx.rotate(f.angle)
 if(f.type==='reverse')ctx.scale(1,-1)
 const r=f.reach*(.56+t*.24),spin=f.type==='spin'

 ctx.shadowBlur=0
 ctx.globalCompositeOperation='lighter'
 if(f.type==='thrust'){
  for(let [c,w] of [['#f8720a',10],['#fffcb0',3]])line(ctx,{x:r*.28,y:0},{x:r*1.25,y:0},c,w)
 }else{
  const a=spin?-PI:-1.45+t*.78,b=spin?PI:1.65+t*.86
  for(let [color,w,s] of [['#e1420577',23,.82],['#ff9a1699',12,.94],['#ffec94',3.5,1],['#ba56ffbe',1.6,1.04]]){
   ctx.beginPath()
   for(let side of [-1,1])for(let j=0;j<=36;j++){
    const u=side<0?j/36:1-j/36,rad=r*s+side*w*(1-t)*Math.sin(u*PI)*.55
    const theta=a+(b-a)*u
    ctx.lineTo(Math.cos(theta)*rad,Math.sin(theta)*rad)
   }
   ctx.closePath();ctx.fillStyle=spin&&s<1?'#3df9ff77':color;ctx.fill()
  }
 }
 shine(ctx,r,0,21*(1-t),f.color)
 ctx.restore()
}
function paintFX(){
 for(const event of fx){
  if(event.type==='vanish'||event.type==='prize'||event.type==='fetch')continue
  const f={...event}
  const t=f.t/f.life
  ctx.save();ctx.globalAlpha=bound(1.58-t*1.58,0,1)
  if(f.flight){
   if(f.lock){f.tx=f.lock.x;f.ty=f.lock.y-37}
   ctx.globalAlpha=bound((f.life-f.t)/.09,0,1)
  }
  const foot=anchorCoords(f,f.type==='nova'||f.type==='pull')
  if(f.tx!=null&&f.ty!=null){
   const b=relativeScreen(f,{x:f.tx,y:f.ty},foot)
   f.tx=b.x;f.ty=b.y
  }
  if(f.type==='contact'){
   Contact.burst(f,t)
  }else if(f.type==='gift'){
   label(ctx,f.str,f.x,f.y-24*t,17,f.color,'#3b2630',3.8)
  }else if(f.type==='streak'){
   const a={x:f.x,y:f.y-42},b={x:f.tx,y:f.ty-39}
   for(const [color,size] of [[f.color+'55',32],[f.color,11],['#faffee',4]])line(ctx,a,b,color,size*(1-t))
   shine(ctx,b.x,b.y,20*(1-t),f.color)
  }else if(f.type==='fissure'||f.type==='rune'){
   ctx.translate(f.x,f.y);ctx.scale(1,world3D.sn)
   const r=f.r*Math.min(1,.23+t*3.1)
   if(f.type==='rune'){
    ctx.rotate(1.4*t)
    dot(ctx,0,0,r,r,f.color+'55')
    dot(ctx,0,0,r*.87,r*.87,'#fff4bb',2.5)
    ctx.beginPath()
    for(let j=0;j<=5;j++)ctx.lineTo(r*Math.sin(j*TAU*.4),-r*Math.cos(j*TAU*.4))
    ctx.strokeStyle='#fff7d8';ctx.lineWidth=2.3;ctx.stroke()
    for(let j=0;j<5;j++){ctx.rotate(TAU/5);shine(ctx,0,-r,10,f.color)}
   }else if(f.aftershock){
    // Keep the warning ring and feet visible beneath overlapping echoes.
    const spokes=f.aftershock==='axe'?7:4
    ctx.globalAlpha*=.62*(1-t)
    for(let j=0;j<spokes;j++){
     ctx.rotate(TAU/spokes);ctx.beginPath()
     ctx.moveTo(0,-r*(.45+.22*t))
     ctx.lineTo(-r*.05,-r*.77);ctx.lineTo(r*.025,-r*.73)
     ctx.lineTo(0,-r);ctx.lineTo(r*.095,-r*.66);ctx.lineTo(r*.015,-r*.69)
     ctx.closePath();ctx.fillStyle=j%2?'#ffcb28':f.color;ctx.fill()
     ctx.strokeStyle='#fff7c9';ctx.lineWidth=1.25;ctx.stroke()
    }
   }else for(let j=0;j<7;j++){
    ctx.rotate(TAU/7);ctx.beginPath()
    ctx.moveTo(0,-13);ctx.lineTo(-r*.11,-r*.51);ctx.lineTo(3,-r*.5);ctx.lineTo(r*.062,-r);ctx.lineTo(r*.19,-r*.37);ctx.lineTo(0,-r*.35);ctx.closePath()
    ctx.fillStyle=j%2?'#ffcb28':f.color;ctx.fill();ctx.strokeStyle='#fff7c9';ctx.lineWidth=1.5;ctx.stroke()
   }
  }else if(f.type==='rain'){
   for(let j=0;j<9;j++){
    const r=f.r*Math.sqrt(j/10),a=j*2.4+f.offset,drop=1-Math.min(t*1.38-j*.032,1)
    const x=f.x+r*Math.cos(a)+45*drop,y=f.y+r*world3D.sn*Math.sin(a)-250*drop
    line(ctx,{x,y},{x:x+7,y:y-36},f.color,5)
    line(ctx,{x,y},{x:x+8,y:y-41},'#fff8be',2)
    shine(ctx,x,y,drop<.12?11:5,f.color)
   }
  }else if(f.type==='fold'){
   const a={x:f.x,y:f.y},b={x:f.tx,y:f.ty}
   line(ctx,a,b,'#9924efa8',16*(1-t));line(ctx,a,b,'#baffff',6*(1-t))
   for(const p of [a,b]){dot(ctx,p.x,p.y,17+19*t,42+22*t,'#85ffff',3);shine(ctx,p.x,p.y,20*(1-t),'#7d45ff')}
  }
  else if(f.type==='pull'){
   const r=f.r*(1-t*.8)
   for(let j=0;j<9;j++){
    const a=j*TAU/9+t
    line(ctx,{x:f.x+Math.cos(a)*r,y:f.y+Math.sin(a)*r},{x:f.x+Math.cos(a+.14)*r*.76,y:f.y+Math.sin(a+.14)*r*.76},'#b8fff7',3)
   }
  }
  else if(f.type==='ray'){rayFlash(f,t)}
  else if(f.type==='finisher'){drawUltimate(f,t)}
  else if(f.type==='ghost'){
   // The afterimage winds up from the exact attack pose, then completes
   // its own swing in place after the knight has moved away.
   const frame=bound(f.index-4+Math.floor(f.t*12),0,model.moves[f.id].n-1)
   const g=Knight.frame(f.id,f.dir,frame,0,4,false),k=heroWidth/512
   ctx.globalAlpha=Math.sin(PI*t)*.58
   ctx.filter='hue-rotate(249deg) brightness(1.42)'
   ctx.drawImage(g.image,f.x+(g.ox-256)*k,f.y+(g.oy-g.rise-352)*k,heroWidth,heroWidth)
   ctx.filter='none'
   shine(ctx,f.x+(g.ox+g.points[0]-256)*k,f.y+(g.oy-g.rise+g.points[1]-352)*k,13,'#ff94f4')
  }else if(f.type==='nova'){
   ringBand(f.x,f.y,f.inner,f.r,f.color+'55')
   for(let j=0;j<30;j++){
    const a=j*TAU/30,r=(j%3)*34+f.inner+12
    shine(ctx,f.x+r*Math.cos(a),f.y+r*Math.sin(a)-t*31,12*(1-t),f.color||'#ff6a22')
   }
  }else if(f.type==='combo'){
   label(ctx,f.str,f.x,f.y-t*30,22,'#fff26b','#862c0d',4)
  }else if(f.type==='coin'){
   const k=t*t
   const k2=METRE/world3D.units
   const goal=prefs.minimal?world3D.project(hero.x/METRE,hero.y/METRE,.63):{x:narrow?723:950,y:narrow?64:40}
   const toX=f.x+(goal.x-foot.x)*k2,toY=f.y+(goal.y-foot.y)*k2
   const x=f.x*(1-k)+toX*k,y=f.y*(1-k)+toY*k-104*Math.sin(PI*t)
   mintToken(ctx,x-14,y-14,28,28)
  }else if(f.type==='fieldPulse'){
   dot(ctx,f.x,f.y,f.r*t,f.r*world3D.sn*t,f.color,3.3*(1-t))
  }else if(f.type==='burst'){
   const radius=f.r*(.35+.65*t)
   dot(ctx,f.x,f.y,radius,radius*world3D.sn,f.color+'38')
   dot(ctx,f.x,f.y,radius,radius*world3D.sn,f.color,6*(1-t)+1)
   for(let j=0;j<12;j++)shine(ctx,f.x+radius*Math.cos(j*PI/6),f.y+radius*world3D.sn*Math.sin(j*PI/6),11*(1-t),f.color)
  }else if(f.type==='meteor'){
   ctx.globalAlpha=.9
   const dx=133*(1-t),dy=360*(1-t)
   dot(ctx,f.x,f.y,f.r,f.r*world3D.sn,'#fffbd685',3)
   drawSprite(ctx,images.W01,f.x+dx-30,f.y-dy-40,60,60)
   shine(ctx,f.x+dx,f.y-dy-10,20,'#ff8b00')
  }else if(f.type==='text'){
   if(!prefs.numbers){ctx.restore();continue}
   const n=f.emphasis||0,pop=prefs.motion&&n?Math.sin(PI*Math.min(1,t*3.94))*.106*n:0
   ctx.translate(f.x,f.y-t*40-32);ctx.rotate(-.15);ctx.scale(1+pop,1+pop)
   ctx.shadowBlur=0
   label(ctx,f.str,0,0,25-t*5+2*n,n===2?'#fff488':'#fff8de',n===2?'#983613':'#752c12',3+.62*n)
  }else if(f.type==='dust')dot(ctx,f.x+f.vx*f.t,f.y+f.vy*f.t,f.r*(1-t),f.r*(1-t),'#ffe9bfcd')
  else if(f.type==='spark'){
   line(ctx,{x:f.x+f.vx*f.t*.72,y:f.y+f.vy*f.t*.72},{x:f.x+f.vx*f.t,y:f.y+f.vy*f.t},f.color,2)
   shine(ctx,f.x+f.vx*f.t,f.y+f.vy*f.t,5*(1-t),f.color)
  }else if(f.type==='missile'&&['G01','G03'].includes(f.style)){
   const flame=f.style==='G01',dx=f.tx-f.x,dy=f.ty-f.y,dist=Math.hypot(dx,dy)
   const step=Math.min(1,f.t/f.flight)
   ctx.translate(f.x+dx*step,f.y+dy*step);ctx.rotate(Math.atan2(dy,dx))
   const L=Math.max(12,Math.min(dist*step,flame?84:105))
   const g=ctx.createLinearGradient(-L,0,0,0)
   g.addColorStop(0,f.color+'00');g.addColorStop(.64,f.color);g.addColorStop(1,'#fffeba')
   ctx.shadowColor=f.color;ctx.shadowBlur=14
   ctx.fillStyle=g
   ctx.beginPath();ctx.moveTo(-L,0);ctx.quadraticCurveTo(-L*.46,-4,0,-10)
   ctx.lineTo(15,0);ctx.lineTo(0,10);ctx.quadraticCurveTo(-L*.46,5,-L,0);ctx.fill()
   if(flame){
    dot(ctx,0,0,13,12,'#ff9404');dot(ctx,0,0,9,9,'#fff185')
    for(let i=0;i<5;i++)dot(ctx,-i*9-8,Math.sin(i*5+t*7)*10,4-i*.45,2.6,'#ffdc69')
   }else{
    ctx.beginPath();ctx.moveTo(-14,-8);ctx.lineTo(21,0);ctx.lineTo(-14,8);ctx.lineTo(-4,0)
    ctx.closePath();ctx.fillStyle='#e2fbff';ctx.fill()
   }
   shine(ctx,3,0,10,f.color)
  }else if(['bolt','missile'].includes(f.type)){
   const n=f.type==='bolt'?9:1
   ctx.beginPath();ctx.moveTo(f.x,f.y)
   const step=n===1?Math.min(1,f.t/f.flight):1
   for(let j=1;j<=n;j++){
    const k=step*j/n
    ctx.lineTo(f.x+(f.tx-f.x)*k,f.y+(f.ty-f.y)*k+(j<n?Math.sin(j*7.9+f.t*33)*9:0))
   }
   ctx.shadowBlur=0
   ctx.strokeStyle=f.color;ctx.lineWidth=7;ctx.stroke()
   ctx.strokeStyle='#fff8c3';ctx.lineWidth=2;ctx.stroke()
   shine(ctx,f.x+(f.tx-f.x)*step,f.y+(f.ty-f.y)*step,14,f.color)
  }else arc(f,t)
  ctx.restore()
 }
}
function ringBand(x,y,inner,r,color){
 ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.arc(x,y,inner,0,TAU,true)
 ctx.fillStyle=color;ctx.fill('evenodd')
}
function paintPlayer(signals=null){
 if(!anim)return
 const h=hero
 if(signals?.swing)paintBladePath()
 const points=actorPoints()
 if(signals)paintCombatSignals(signals,points)
 poseGlints(anim.id,anim.index,points,1)
 if(anim.id==='E08'&&anim.index<13){
  const t=anim.index/13
  for(let j=0;j<10;j++){
   const a=TAU*j/10+t*1.86
   shine(ctx,points[3].x+Math.cos(a)*119*(1-t),points[3].y+Math.sin(a)*82*(1-t),6+5*t,'#ffcb24')
  }
  shine(ctx,points[3].x,points[3].y,9+24*t,'#ffbc00')
 }
 if(['D02','D03'].includes(anim.id)){
  const p=h.charge||0
  ctx.save();ctx.translate(h.x,h.y);ctx.scale(1,.49)
  dot(ctx,0,0,49,49,'#5f350e81',5)
  ctx.beginPath();ctx.arc(0,0,49,-PI/2,p*TAU-PI/2);ctx.lineCap='round'
  ctx.strokeStyle=p>=1?'#ffffad':'#ffbe38';ctx.lineWidth=5;ctx.stroke();ctx.restore()
  if(p>=1)shine(ctx,points[0].x,points[0].y,18,'#ffcb49')
 }
 if(['D02','D03','E01','E04','E05'].includes(anim.id))shine(ctx,points[0].x,points[0].y,9+Math.sin(elapsed*13)*4)
 if(h.shield>0){
  dot(ctx,h.x,h.y-54,66,67,'#70eeff24')
  dot(ctx,h.x,h.y-54,66,67,'#ceffffbd',2)
  shine(ctx,points[2].x,points[2].y,14,'#25edff')
 }
}
// Socket-based cues for the V10 action viewer and in-game strikes.
function poseGlints(id,j,p,s){
 const [tip,base,shield,chest]=p
 const m=model.moves[id]
 const hitFrame=Object.keys(m.events).map(Number).find(k=>Math.abs(k-j)<3&&/hit|burst|slam_land|spawn_bolt/.test(m.events[k]))
 if(hitFrame!=null){
  const where=id==='D06'?shield:id==='E08'?chest:tip
  const t=1-Math.abs(hitFrame-j)*.34
  ctx.save();ctx.translate(where.x,where.y);ctx.scale(s*t,s*t)
  ctx.globalCompositeOperation='lighter'
  for(let n=0;n<13;n++){
   ctx.rotate(TAU/13)
   const len=22+14*Math.sin(n*7.1)
   line(ctx,{x:5,y:0},{x:len,y:0},n%3?'#ffae3dcc':'#fcdfff',n%2?1:2)
  }
  shine(ctx,0,0,16);ctx.restore()
 }
}
function paintZone(s,p,color,r=s.r){
 const time=prefs.motion?elapsed:0,id=s.i.id
 ctx.save();ctx.translate(p.x,p.y);ctx.scale(1,world3D.sn)
 const aura=ctx.createRadialGradient(0,0,0,0,0,r)
 aura.addColorStop(0,color+'08');aura.addColorStop(.78,color+'3a');aura.addColorStop(1,color+'90')
 dot(ctx,0,0,r,r,aura);dot(ctx,0,0,r,r,'#fff7c6b8',1.7)
 ctx.shadowBlur=0
 if(id==='G23'||id==='G14'||id==='G20'||id==='G26'){
  ctx.save();ctx.rotate(time*.27)
  for(let j=0;j<9;j++){
   ctx.rotate(TAU/9)
   if(id==='G23'){
    ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(-r*.13,-r*.46,0,-r)
    ctx.strokeStyle='#a3da4488';ctx.lineWidth=3;ctx.stroke()
    dot(ctx,0,-.8*r,5,12,'#edff9e');dot(ctx,6,-.72*r,5,7,'#64c466')
   }else if(id==='G26'){
    const k=(time*.67+j*.43)%1
    dot(ctx,Math.cos(j)*k*15,-.69*r+Math.sin(k*PI)*31,22+10*k,17+8*k,'#c5b2ff50')
   }else if(id==='G20'){
    ctx.beginPath();ctx.arc(0,0,r*(.2+(time*.52+j*.43)%.8),0,1.6);ctx.strokeStyle='#fff3faac';ctx.lineWidth=3;ctx.stroke()
   }else star(ctx,0,-.8*r,8,'#ffec91',4)
  }
  if(id==='G14')star(ctx,0,0,r*.45,'#ffe669a6',5)
  ctx.restore()
 }
 if(id==='G02'){
  for(let j=0;j<22;j++){
   const t=(time*1.2+j*.37)%1,a=j*2.4,d=(.48+.45*Math.sin(j*5))*r
   ctx.globalAlpha=Math.sin(t*PI)*.85
   ctx.fillStyle=j%3?'#ff9018':'#ffea80'
   const x=Math.cos(a)*d,y=Math.sin(a)*d-t*29
   ctx.beginPath();ctx.moveTo(x,y-10);ctx.quadraticCurveTo(x+9,y+2,x,y+4);ctx.quadraticCurveTo(x-5,y+3,x,y-10);ctx.fill()
  }
 }
 ctx.globalAlpha=.9
 for(let j=0;j<6;j++){
  const a=time*(id==='G05'?4:.56)+j*PI/3
  ctx.beginPath();ctx.arc(0,0,r-4-(id==='G05'?j*3:0),a,a+.68)
  ctx.strokeStyle=id==='G05'?'#e5ffff':'#fff8d8';ctx.lineWidth=id==='G05'?4:1.4;ctx.stroke()
  const x=Math.cos(a)*r,y=Math.sin(a)*r
  shine(ctx,x,y,7,color)
  if(id==='G12'){
   ctx.save();ctx.translate(x,y);ctx.rotate(a)
   for(let k=0;k<3;k++){
    ctx.rotate(PI/3)
    line(ctx,{x:-8,y:0},{x:8,y:0},'#e2ffff',2)
   }
   ctx.restore()
  }
 }
 ctx.restore()
}
function paintSigil(s){
 const {center:p,life}=s.mine,r=s.form==='T05'?55:43,t=prefs.motion?elapsed:0,c=magicColors[s.i.id]
 ctx.save();ctx.translate(p.x,p.y)
 ctx.scale(1,.48);ctx.rotate(t*1.1)
 dot(ctx,0,0,r,r,c+'62');dot(ctx,0,0,r,r,'#fff7cc',2)
 for(let j=0;j<6;j++){star(ctx,r,0,6,c,4);ctx.rotate(PI/3)}
 ctx.beginPath();ctx.arc(0,0,r-6,0,TAU*life/6);ctx.strokeStyle=c;ctx.lineWidth=5;ctx.stroke()
 ctx.restore()
 if(s.form!=='T05'){
  drawSprite(ctx,images.T03,p.x-20,p.y-54+Math.sin(t*3)*3,40,40)
  shine(ctx,p.x-9,p.y-39,7,c)
 }
}
function paintBolt(p){
 if(p.moon)return paintMoon(p)
 // Smaller echoes leave the main attack and enemy telegraphs legible.
 const echo=!!p.event?.suppress,k=echo?.67:1
 const a=(echo?p.trail.slice(-4):p.trail).map(b=>relativeScreen(p,b))
 ctx.save();ctx.translate(0,-36)
 ctx.lineJoin='round';ctx.lineCap='round'
 if(a.length){
  for(let i=0;i<a.length;i++){
   const u=(i+1)/a.length,b=a[i+1]||p
   ctx.globalAlpha=k*(.27+.67*u)
   line(ctx,a[i],b,p.color,1+u*14*k)
   line(ctx,a[i],b,p.id==='G01'?'#ffdc53':'#baffff',1+u*5*k)
  }
 }
 ctx.globalAlpha=echo?.89:1;ctx.translate(p.x,p.y)
 ctx.rotate(Math.atan2(p.vy*world3D.sn,p.vx))
 if(echo)ctx.scale(.82,.82)
 if(p.arm==='sun'){
  ctx.fillStyle=p.color;ctx.beginPath();ctx.moveTo(-16,-32)
  ctx.quadraticCurveTo(43,0,-16,32);ctx.quadraticCurveTo(15,0,-16,-32);ctx.fill()
  ctx.strokeStyle='#fffbdf';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-16,-32)
  ctx.quadraticCurveTo(43,0,-16,32);ctx.stroke()
 }else if(p.arm==='lance'){
  line(ctx,{x:-43,y:0},{x:8,y:0},p.color,6)
  ctx.fillStyle='#fffad6';ctx.beginPath();ctx.moveTo(31,0);ctx.lineTo(-12,-9)
  ctx.lineTo(-5,0);ctx.lineTo(-12,9);ctx.fill()
  line(ctx,{x:-7,y:0},{x:15,y:0},p.color,2)
 }else if(['longbow','shortbow','crossbow'].includes(p.arm)||['G15','G22'].includes(p.id)){
  const L=p.arm==='longbow'?43:p.arm==='crossbow'?32:26
  line(ctx,{x:-L,y:0},{x:9,y:0},p.color,8)
  line(ctx,{x:-L,y:0},{x:9,y:0},'#fff9bb',3)
  ctx.fillStyle='#fffde0';ctx.beginPath();ctx.moveTo(21,0);ctx.lineTo(-9,-10);ctx.lineTo(-4,0);ctx.lineTo(-9,10);ctx.fill()
  for(const j of [-1,1])line(ctx,{x:-L+6,y:0},{x:-L-7,y:7*j},p.color,4)
 }else if(p.arm==='buckler'||p.id==='G13'){
  ctx.rotate(p.t*16);drawSprite(ctx,images.W09,-22,-22,44,44)
 }else if(p.arm==='stars'||p.id==='G25'||p.id==='G18'){
  ctx.rotate(p.t*19);star(ctx,0,0,18,p.color,4);star(ctx,0,0,11,'#fffabc',4)
 }else if(p.id==='G03'||p.id==='G19'){
  ctx.fillStyle='#cef8ff';ctx.beginPath();ctx.moveTo(22,0);ctx.lineTo(-12,-10);ctx.lineTo(-4,0);ctx.lineTo(-12,10);ctx.fill()
 }else{
  dot(ctx,0,0,13,12,p.color);dot(ctx,0,0,9,8,p.id==='G01'?'#ffed6d':'#e2d4ff')
  for(let k=1;k<5;k++)dot(ctx,-k*9,Math.sin(p.t*32+k)*11,3.5-k*.46,2,p.color)
 }
 if(p.back)dot(ctx,0,0,16,16,'#aaffff',1.8)
 if(!echo)shine(ctx,2,0,12,p.color)
 ctx.restore()
}
function paintTarget(){
 if(!cursor&&!virtualAim&&!padAim&&!(keys.KeyG||hero.aimHint>elapsedFight))return
 const a=manualAim(),s=skills[skillSlot],p=relativeScreen(hero,targetAt(a))
 const t=prefs.motion?elapsed:0
 const color=s?magicColors[s.i.id]:'#ffe79e'
 p.y=hero.y+(p.y-hero.y)/world3D.sn
 const u=Math.atan2(a.y,a.x)
 ctx.save();ctx.translate(hero.x,hero.y)
 ctx.rotate(u);ctx.globalAlpha=.8
 ctx.beginPath();ctx.arc(0,0,47,-.38,.38);ctx.strokeStyle='#573601aa';ctx.lineWidth=5;ctx.stroke()
 ctx.strokeStyle='#ffffd4';ctx.lineWidth=2.5;ctx.stroke()
 star(ctx,50,0,6,'#fffcc5',4)
 ctx.restore()
 ctx.save()
 const careful=virtualAim||padAim||keys.KeyG||!prefs.minimal&&hero.aimHint>elapsedFight
 // Preview the same footprint, falloff, spread and hard bounds as the cast.
 if(s&&!s.mine&&!hero.ray&&(careful||!prefs.minimal&&s.cd<=0&&(s.form==='T03'||['G02','G06','G14','G20','G23','G24'].includes(s.i.id)))){
  ctx.save()
  ctx.globalAlpha=s.cd>0?.46:.91
  ctx.setLineDash([9,6]);ctx.lineDashOffset=-t*15
  if(s.form==='T04'){
   const end={x:hero.x+a.x*172,y:hero.y+a.y*172}
   stopAtWall(hero,end);constrain(end)
   for(let n=0;n<4;n++){
    const f=n/3,x=hero.x+(end.x-hero.x)*f,y=hero.y+(end.y-hero.y)*f
    dot(ctx,x,y,s.r*.6,s.r*.6,color+'15')
    dot(ctx,x,y,s.r*.6,s.r*.6,color+'cf',1.45)
   }
   ctx.setLineDash([]);star(ctx,end.x,end.y,6,'#fff4cb',4)
  }else if(s.form==='T02'){
   const r=bound(a.range,72,126)
   dot(ctx,hero.x,hero.y-34,r,r,color+'cc',2.5)
   for(let n=0;n<s.p;n++){
    const a=u+n*TAU/s.p
    shine(ctx,hero.x+Math.cos(a)*r,hero.y-34+Math.sin(a)*r,7,color)
   }
  }else if(s.r||s.n||s.i.id==='G07'){
   const q=s.form==='T03'||['G02','G06','G14','G20','G23','G24'].includes(s.i.id)?p:hero,r=s.r||58
   dot(ctx,q.x,q.y,r,r,color+'19')
   dot(ctx,q.x,q.y,r,r,color+'bf',2)
  }else{
   const d=s.form==='T01'?bound(a.range,80,555):s.form==='T09'?530:s.i.id==='G04'?563:650
   for(let n=0;n<s.p;n++){
    const k=u+(n-(s.p-1)/2)*.22,x=Math.cos(k),y=Math.sin(k)
    const target={x:hero.x+x*d,y:hero.y+y*d}
    const blocked=stopAtWall(hero,target,.12),r=dist(target,hero),steps=Math.max(1,Math.ceil(r/27)),foot=projectPoint(hero)
    ctx.setLineDash([2,10]);ctx.beginPath()
    let q
    for(let j=0;j<=steps;j++){
     const w=Math.min(55,r)+(r-Math.min(55,r))*j/steps
     q=relativeScreen(hero,{x:hero.x+x*w,y:hero.y+y*w},foot,.91)
     q.y=hero.y+(q.y-hero.y)/world3D.sn
     ctx.lineTo(q.x,q.y)
    }
    ctx.strokeStyle='#51241662';ctx.lineWidth=4;ctx.stroke()
    ctx.strokeStyle='#fff5bcdb';ctx.lineWidth=1.9;ctx.stroke()
    if(blocked||s.form==='T01'){ctx.setLineDash([]);dot(ctx,q.x,q.y,4,4,blocked?'#ff681f':color);dot(ctx,q.x,q.y,4,4,'#ffffdc',1.8)}
   }
  }
  ctx.restore()
 }
 ctx.restore()
}
function paintReticle(){
 if(!cursor||!cursor.screen||padAim||virtualAim)return
 const t=prefs.motion?elapsed:0,s=skills[skillSlot],color=s?magicColors[s.i.id]:'#ffe79e'
 ctx.save()
 {
  const {x,y}=cursor;ctx.setLineDash([])
  dot(ctx,x,y,10,10,'#402309a6',4)
  dot(ctx,x,y,10,10,'#ffffdc',2);dot(ctx,x,y,2.4,2.4,color)
  ctx.translate(x,y);ctx.rotate(t*.5)
  for(let j=0;j<4;j++){ctx.rotate(PI/2);line(ctx,{x:10,y:0},{x:14,y:0},'#fffacd',2)}
 }
 ctx.restore()
}

function paintMoon(p){
 const r=p.moon==='heavy'?78:56
 ctx.save();ctx.translate(p.x,p.y-38);ctx.rotate(Math.atan2(p.vy*world3D.sn,p.vx))
 ctx.globalCompositeOperation='lighter'
 const alpha=bound((p.max-p.travel)/52,.12,1)
 for(const [d,b,c] of [[58,.14,p.color],[27,.34,p.color],[6,.99,'#fffde1']]){
  ctx.globalAlpha=alpha*b
  ctx.beginPath();ctx.moveTo(-47,-r)
  ctx.quadraticCurveTo(38,0,-47,r)
  ctx.quadraticCurveTo(38-d,0,-47,-r)
  ctx.fillStyle=c;ctx.fill()
 }
 ctx.globalAlpha=alpha
 if(prefs.motion)for(let i=0;i<9;i++){
  const u=(i*.33+3*p.t)%1,h=Math.sin(i*4.3)*r*.94
  line(ctx,{x:-u*69-32,y:h},{x:-u*69-12,y:h},i%2?'#ffeb98':p.color,1.5)
 }
 shine(ctx,-5,0,13,p.color);ctx.restore()
}
function paintTrace(p){
 const life=Math.max(0,Math.min(1,(p.expires-elapsedFight)/1.2,hero.dash/1.2))
 ctx.save()
 ctx.translate(p.x,p.y);ctx.scale(1,.48)
 dot(ctx,0,0,34,34,'#603f89a6')
 dot(ctx,0,0,35,35,'#9365ff',3)
 ctx.beginPath();ctx.arc(0,0,35,-PI/2,-PI/2+TAU*life)
 ctx.strokeStyle='#b4ffff';ctx.lineWidth=5;ctx.stroke()
 ctx.restore()
 const rise=prefs.motion?Math.sin(elapsed*5)*4:0
 drawSprite(ctx,images.T12,p.x-17,p.y-54+rise,34,34)
 shine(ctx,p.x+10,p.y-46+rise,7,'#51eeff')
}

