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
// Keep short trait and combo captions above the plume, hood or hat. Using
// the posed root also covers jumps, and the second player can run underneath.
function combatCaption(f,t,rows){
 const w=world3D,scale=w.units/METRE,small=f.type==='gift',p=projectPoint(f)
 const size=bound((small?16:19)*scale,small?14:16,small?21:24)
 const half=Math.min(105,size*String(f.str).length*.53)+6,span=600*(w.slice??1)
 if(Math.abs(p.x-600)>span+half||p.y<0||p.y>676)return
 const x=bound(p.x,600-span+half,600+span-half)
 let y=p.y-(SpellStage.moving()?t*scale*(small?21:26):0)
 function clear(base,top){
  if(Math.abs(x-base.x)<half+w.units*.64&&y<base.y+size&&y>top.y-size)y=top.y-size
 }
 const actor=w.players.hero
 if(actor?.visible){
  const a=actor.position
  clear(w.project(a.x,a.z,0,a.y),w.project(a.x,a.z,3.43,a.y))
 }
 const partner=Duet.actor()
 if(partner)clear(projectPoint(partner),projectPoint(partner,3.43))
 // Keep simultaneous labels in separate rows, even at portrait zoom.
 for(const r of rows){
  const gap=(size+r.size)*.5+7
  if(Math.abs(x-r.x)<half+r.half&&Math.abs(y-r.y)<gap){
   y=r.y-gap
  }
 }
 if(y<size+7)return
 rows.push({x,y,half,size})
 if(rows.length>1)rows.sort((a,b)=>b.y-a.y)
 label(ctx,f.str,x,y,size,small?f.color:'#fff4a2',small?'#3b2630':'#773216',3.6,210)
}
function paintFX(){
 const rows=[]
 let motes=0
 const limit=hazards.length?14:fx.length>96?24:48
 for(const event of fx){
  if(event.progress18&&leg?.post18?.done)continue
  if(SpellStage.painted(event)||event.type==='ghost'||event.type==='vanish'||event.type==='prize'||event.type==='fetch')continue
  if((event.type==='spark'||event.type==='dust')&&(!SpellStage.moving()||motes++>=limit))continue
  const f=event
  const t=f.t/f.life
  ctx.save();ctx.globalAlpha=bound(1.58-t*1.58,0,1)
  if(f.type==='gift'||f.type==='combo'){
   combatCaption(f,t,rows);ctx.restore();continue
  }
  const foot=anchorCoords(f)
  if(f.type==='coin'){
   const k=t*t
   const k2=METRE/world3D.units
   const goal=prefs.minimal?world3D.project(hero.x/METRE,hero.y/METRE,.63):{x:narrow?723:950,y:narrow?64:40}
   const toX=f.x+(goal.x-foot.x)*k2,toY=f.y+(goal.y-foot.y)*k2
   const x=f.x*(1-k)+toX*k,y=f.y*(1-k)+toY*k-104*Math.sin(PI*t)
   mintToken(ctx,x-14,y-14,28,28)
  }else if(f.type==='text'){
   if(!prefs.numbers){ctx.restore();continue}
   const n=f.emphasis||0,pop=SpellStage.moving()&&n?Math.sin(PI*Math.min(1,t*3.94))*.106*n:0
   ctx.translate(f.x,f.y-t*40-32);ctx.rotate(-.15);ctx.scale(1+pop,1+pop)
   ctx.shadowBlur=0
   label(ctx,f.str,0,0,25-t*5+2*n,n===2?'#fff488':'#fff8de',n===2?'#983613':'#752c12',3+.62*n)
  }else if(f.type==='dust')dot(ctx,f.x+f.vx*f.t,f.y+f.vy*f.t,f.r*(1-t),f.r*(1-t),'#ffe9bfcd')
  else if(f.type==='spark'){
   const u=f.life*(1-(1-t)**3)*.49
   const x=f.x+f.vx*u,y=f.y+f.vy*u+82*f.t*f.t
   const d=.026*(1-t)
   line(ctx,{x:x-f.vx*d,y:y-f.vy*d},{x,y},f.color,1.9*(1-t)+.42)
   shine(ctx,x,y,4.3*(1-t),f.color)
  }else if(f.reach&&Number.isFinite(f.angle))arc(f,t)
  ctx.restore()
 }
}
function paintPlayer(signals=null){
 if(!anim)return
 const h=hero
 if(signals?.swing)paintBladePath()
 const points=actorPoints()
 if(signals)paintCombatSignals(signals,points)
 poseGlints(anim.id,anim.index,points,1)
 if(['D02','D03'].includes(anim.id)){
  const p=h.charge||0
  ctx.save();ctx.translate(h.x,h.y);ctx.scale(1,.49)
  dot(ctx,0,0,49,49,'#5f350e81',5)
  ctx.beginPath();ctx.arc(0,0,49,-PI/2,p*TAU-PI/2);ctx.lineCap='round'
  ctx.strokeStyle=p>=1?'#ffffad':'#ffbe38';ctx.lineWidth=5;ctx.stroke();ctx.restore()
  if(p>=1)shine(ctx,points[0].x,points[0].y,18,'#ffcb49')
 }
 if(['D02','D03','E01','E04','E05'].includes(anim.id))shine(ctx,points[0].x,points[0].y,9+Math.sin(elapsed*13)*4)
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
  // A release glint follows the hand. An empty swing has no impact flash.
  if(!/hit|slam_land/.test(m.events[hitFrame]))shine(ctx,0,0,10,profession().glow)
  ctx.restore()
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
   }else line(ctx,{x:-5,y:-r*.8},{x:5,y:-r*.8},'#ffec91',3)
  }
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
function paintBolt(p){
 // Fallback for projectiles introduced by a scenario outside the spell set.
 ctx.save();ctx.translate(p.x,p.y-36);ctx.rotate(Math.atan2(p.vy*world3D.sn,p.vx))
 ctx.beginPath();ctx.moveTo(-14,-6);ctx.lineTo(14,0);ctx.lineTo(-14,6)
 ctx.fillStyle=p.color;ctx.fill()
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
 dot(ctx,50,0,3,3,'#fffcc5')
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
   ctx.setLineDash([]);dot(ctx,end.x,end.y,4,4,'#fff4cb')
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
