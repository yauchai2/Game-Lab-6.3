'use strict'
// A hand-aimed channel follows the pointer, stick or drag until released.
// Its pulse clock belongs to the simulation, so a pause never spends a pulse.
function pulseRay(s,a,context,scale=1){
 const color=magicColors[s.i.id],origin={x:hero.x,y:hero.y}
 const start=socket(0)
 for(let n=0;n<s.p;n++){
  const theta=Math.atan2(a.y,a.x)+(n-(s.p-1)*.5)*.22
  const end={x:origin.x+Math.cos(theta)*530,y:origin.y+Math.sin(theta)*530}
  clipCast(origin,end,.12)
  elementLine(s.i.id,origin,end,s)
  const victims=nearest().filter(m=>along(m,origin,end)<(m.k===3?62:37)&&clearShot(origin,m,.1))
  const passed=victims.map(m=>m.uid)
  for(const m of victims)shot(s,m,.65*scale,context)
  if(victims.length&&s.b+context.extra>0)relay(s,victims.at(-1),scale*.65,context,passed)
  effect('ray',start.x,start.y,.262,{tx:end.x,ty:end.y-36,color,scale})
 }
 sound('ray',origin.x)
}
function beginRay(s,a){
 const context={used:false,extra:0}
 const ray=hero.ray={s,slot:skills.indexOf(s),left:.28,count:1,a,context}
 pulseRay(s,a,context)
 sound(s.i.id,hero.x)
 if(s.echo)later(.4,()=>pulseRay(s,a,context,.4))
 return ray
}
function stopRay(){
 hero.ray=null
 if(anim.id==='E05')playMove('E06')
}
function holdingRay(slot){
 return slot>=0&&!!(holding('cast'+slot)||slot<10&&keys['Digit'+((slot+1)%10)])
}
function tickRay(dt){
 const r=hero.ray
 if(!r)return
 if(!['E04','E05'].includes(anim.id)||!holdingRay(r.slot)||r.count>=6){stopRay();return}
 const a=manualAim()
 r.a=a;anim.aim=a;anim.dir=hero.dir=facing(a.x,a.y)
 r.left-=dt
 if(r.left<=.00001){
  r.left+=.28;r.count++
  pulseRay(r.s,a,r.context)
  if(r.s.echo)later(.4,()=>pulseRay(r.s,a,r.context,.4))
 }
}
function rayFlash(f,t){
 const theta=Math.atan2(f.ty-f.y,f.tx-f.x),length=Math.hypot(f.ty-f.y,f.tx-f.x)
 ctx.save();ctx.translate(f.x,f.y);ctx.rotate(theta)
 ctx.globalAlpha=Math.max(0,.98-t*t)*f.scale
 const fill=ctx.createLinearGradient(0,0,length,0)
 fill.addColorStop(0,f.color+'44');fill.addColorStop(.09,f.color);fill.addColorStop(.8,f.color+'cb');fill.addColorStop(1,f.color+'00')
 line(ctx,{x:0,y:0},{x:length,y:0},fill,21-10*t)
 line(ctx,{x:0,y:0},{x:length*.96,y:0},'#fffece',6-5*t)
 if(prefs.motion){
  for(let j=0;j<6;j++){
   const u=(t*.25+j*.158)%1
   for(const sign of [-1,1])line(ctx,{x:u*length,y:sign*(11-7*t)},{x:u*length+20,y:sign*9},f.color,2)
   if(j%2)shine(ctx,u*length,0,13-8*t,f.color)
  }
 }
 shine(ctx,0,0,18-13*t,f.color);ctx.restore()
}
const fullStar=5
function lightStar(n=1){
 if(phase!=='fight'||trial||clearing||run.radiance>=fullStar)return
 run.radiance=Math.min(fullStar,(run.radiance||0)+n)
 if(run.radiance===fullStar){
  sparkle(hero.x,hero.y-65,'#ffeb74',12)
  sound('charged',hero.x)
  if(!prefs.minimal&&stageStats.bursts===0)say('星徽蓄滿　·　'+(typeof touchMode!=='undefined'&&touchMode()?'點按頭像':typeof usingPad!=='undefined'&&usingPad?'按下右搖桿':'按 R')+'爆發')
 }
}
function starGauge(){
 if(trial)return
 const n=run.radiance||0,ready=n===fullStar
 const t=prefs.motion?elapsed:0
 if(!n&&!stageStats.bursts)return
 meter.save()
 const x=narrow?130:113,y=narrow?96:81
 rounded(meter,x-46,y-11,ready?118:96,23,12,'#452612a5')
 for(let k=0;k<5;k++){
  const a=x-36+19*k
  star(meter,a,y,ready?7.7+Math.sin(t*6+k*.66)*1.4:7.6,k<n?'#ffdf52':'#ffffff44')
  if(ready&&Math.sin(t*4-k)>.87)shine(meter,a+4,y-4,5,'#fab511')
 }
 if(ready){
  label(meter,typeof usingPad!=='undefined'&&usingPad?'R3':narrow?'✦':'R',x+58,y,15,'#fff6c3','#582f10',2)
  dot(meter,narrow?63:53,narrow?59:50,narrow?43:35,narrow?43:35,'#ffe78b',3)
  shine(meter,narrow?32:28,narrow?34:25,10+4*Math.sin(t*4),'#ffb122')
 }
 meter.restore()
}
function starfall(){
 const h=hero,a=anim.aim||vector(anim.dir)
 const dmg=Math.round(125+.55*h.power)
 const center={x:h.x,y:h.y}
 stageStats.bursts++;FirstSteps.mark('burst')
 if(h.paths.aurora)h.cometUntil=elapsedFight+5
 function strike(p,r,scale){
  strikeScene(p,{x:1,y:0},r,PI)
  effect('starlight',p.x,p.y,.64,{r})
  sparkle(p.x,p.y-32,'#ffd44a',17);sound('crash',p.x);impact(1.26)
  for(const m of nearest(p))if(dist(p,m)<=r+(m.k===3?25:0)){
   hit(m,scale*dmg,'#ffe244',0,null,h.river?'天河':'星徽爆發');m.stun=Math.max(m.stun,.49)
  }
 }
 if(!h.river)strike(center,208,1)
 else for(let j=0;j<4;j++){
  const d=85+j*111,p={x:center.x+a.x*d,y:center.y+a.y*d}
  effect('meteor',p.x,p.y,.21+j*.15,{r:111,color:'#ffc731'})
  later(.21+j*.15,()=>strike(p,111,.74))
 }
}
function starWave(f,t){
 const r=f.r*(.6+.4*Math.sin(t*PI*.5))
 ctx.save();ctx.translate(f.x,f.y);ctx.scale(1,world3D.sn)
 const g=ctx.createRadialGradient(0,0,0,0,0,r)
 g.addColorStop(0,'#fffec641');g.addColorStop(.74,'#ffd43531');g.addColorStop(.94,'#ffb23ad3');g.addColorStop(1,'#fff8bb18')
 dot(ctx,0,0,r,r,g);dot(ctx,0,0,r*.91,r*.91,'#fffbd9',3.2)
 ctx.rotate(-PI/2+(t-.5)*.57);ctx.beginPath()
 for(let j=0;j<=5;j++){
  const a=TAU*j*2/5
  ctx.lineTo(Math.cos(a)*r*.84,Math.sin(a)*r*.84)
 }
 ctx.strokeStyle='#ffed91';ctx.lineWidth=2.5;ctx.stroke()
 for(let j=0;j<10;j++){
  star(ctx,r*.86,0,14-t*9,'#ffe987')
  shine(ctx,r*.86,0,11,'#ffb72b')
  ctx.rotate(PI/5)
 }
 ctx.restore()
}

