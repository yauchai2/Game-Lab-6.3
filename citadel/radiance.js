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
 return slot>=0&&(typeof FieldTools!=='undefined'&&FieldTools.playing||!!(holding('cast'+slot)||slot<10&&keys['Digit'+((slot+1)%10)]))
}
function tickRay(dt){
 const r=hero.ray
 if(!r)return
 if(!['E04','E05'].includes(anim.id)||!holdingRay(r.slot)||r.count>=6){stopRay();return}
 const a=typeof FieldTools!=='undefined'&&FieldTools.playing?r.a:manualAim()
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
const maxEnergy=5
function gainEnergy(n=1){
 if(phase!=='fight'||trial||clearing||run.radiance>=maxEnergy)return
 run.radiance=Math.min(maxEnergy,(run.radiance||0)+n)
 if(run.radiance===maxEnergy){
  sparkle(hero.x,hero.y-65,'#ffeb74',12)
  sound('charged',hero.x)
  if(!prefs.minimal&&stageStats.bursts===0)say('奧義就緒　·　'+(typeof touchMode!=='undefined'&&touchMode()?'點按頭像':typeof usingPad!=='undefined'&&usingPad?'按下右搖桿':'按 R')+'施放')
 }
}
function energyBar(){
 if(trial)return
 const n=run.radiance||0,ready=n===maxEnergy
 const t=prefs.motion?elapsed:0
 if(!n&&!stageStats.bursts)return
 meter.save()
 const x=narrow?122:105,y=narrow?96:81
 const active=hero.river?'#edbbff':profession().glow
 rounded(meter,x-41,y-9,ready?102:82,19,10,'#342118bf')
 for(let k=0;k<maxEnergy;k++){
  const a=x-37+15*k
  const h=ready?10+.85*Math.sin(t*6+k*.66):9
  rounded(meter,a,y-h*.5,13,h,3,k<n?active:'#ffffff44')
  if(k<n)rounded(meter,a+1,y-h*.5+1,11,2,1,'#fff9d3b0')
  if(ready&&Math.sin(t*4-k)>.87)shine(meter,a+9,y-4,5,active)
 }
 if(ready){
  label(meter,typeof usingPad!=='undefined'&&usingPad?'R3':narrow?'◆':'R',x+49,y,14,'#fff6c3','#582f10',2)
  dot(meter,narrow?63:53,narrow?59:50,narrow?43:35,narrow?43:35,'#ffe78b',3)
  shine(meter,narrow?32:28,narrow?34:25,10+4*Math.sin(t*4),'#ffb122')
 }
 meter.restore()
}
function releaseUltimate(){
 const h=hero,a=anim.aim||vector(anim.dir),role=job
 const name=h.river?'天河':profession().finisher
 const damage=Math.round(125+.55*h.power)
 const center={x:h.x,y:h.y},tint=h.river?'#eea4ff':profession().glow
 stageStats.bursts++;FirstSteps.mark('burst')
 if(h.paths.aurora)h.cometUntil=elapsedFight+5
 function strike(p,r,scale,style,echo=false){
  strikeScene(p,{x:1,y:0},r,PI)
  effect('finisher',p.x,p.y,echo?.41:.64,{r,style,tint,echo})
  sparkle(p.x,p.y-32,tint,echo?7:15)
  sound(echo?'focus':'crash',p.x);impact(echo?.67:1.2)
  let hits=0
  for(const m of nearest(p))if(m.hp>0&&dist(p,m)<=r+(m.k===3?25:0)){
   hits++
   hit(m,scale*damage,tint,style==='ranger'?.45:0,null,name)
   m.stun=Math.max(m.stun,style==='warrior'&&m.k!==3?1.2:.49)
   if(style==='mage'&&m.k!==3)m.frozen=Math.max(m.frozen||0,1.6)
   if(style==='knight')shove(m,p,32,.55)
  }
  if(hits&&style==='warrior')focusGain(3)
  if(hits&&style==='mage')focusGain()
 }
 if(h.river){
  // A socketed meteor shower replaces both the geometry and the class bonus.
  for(let j=0;j<4;j++){
   const d=85+j*111,p={x:center.x+a.x*d,y:center.y+a.y*d}
   effect('meteor',p.x,p.y,.21+j*.15,{r:111,color:tint})
   later(.21+j*.15,()=>strike(p,111,.74,'river'))
  }
  return
 }
 if(role==='knight')schoolShield(24,4)
 if(role==='assassin'){
  h.dash=0;focusGain()
  strike(center,208,.69,role)
  later(.28,()=>strike(center,219,.59,role,true))
 }else{
  strike(center,role==='ranger'?278:208,role==='ranger'?.9:1,role)
 }
}
function drawUltimate(f,t){
 const pulse=prefs.motion?t:.65,r=f.r*(.58+.42*(1-(1-pulse)**3))
 const c=ctx,col=f.tint,ink='#fffce8',sn=world3D.sn
 c.save();c.translate(f.x,f.y);c.scale(1,sn)
 const g=c.createRadialGradient(0,0,0,0,0,r)
 g.addColorStop(0,col+'0c');g.addColorStop(.64,col+'28')
 g.addColorStop(.935,col+'b3');g.addColorStop(1,col+'05')
 dot(c,0,0,r,r,g)
 dot(c,0,0,r*.933,r*.933,ink,3.2-1.8*t)
 c.lineJoin=c.lineCap='round'
 const strip=(vertices,width,colour)=>{
  c.beginPath()
  for(const [x,y] of vertices)c.lineTo(x*r,y*r)
  c.strokeStyle=colour;c.lineWidth=width;c.stroke()
 }
 if(f.style==='knight'){
  c.rotate(-PI/2+(pulse-.5)*.32)
  const q=Array.from({length:11},(_,j)=>{
   const a=j*PI/5,v=j%2?.47:.84
   return [v*Math.cos(a),v*Math.sin(a)]
  })
  strip(q,9,col);strip(q,2.2,ink)
  for(let j=0;j<5;j++){
   star(c,r*.84,0,17-t*8,'#ffe987',5);shine(c,r*.84,0,14,'#ffb72b');c.rotate(TAU/5)
  }
 }else if(f.style==='warrior'){
  // Stationary cracks open under the advancing orange front.
  for(let j=0;j<10;j++){
   c.rotate(TAU/10)
   const y=.075*Math.cos(5.4*j),x=.638+.09*Math.sin(j*2.74)
   const steps=[[.121,y*.41],[.391,-y],[.488,y],[x,y*.45],[.801,-y],[.925,y*.36]]
   strip(steps,10-6*t,'#c43112ba');strip(steps,4-t*2,'#ffe989')
   strip([[x,y*.45],[x+.024,y-.107],[x+.131,y-.199]],2.9,ink)
   shine(c,x*r,y*r,10*(1-t),'#ff4708')
  }
 }else if(f.style==='mage'){
  c.rotate(.343*pulse)
  for(let j=0;j<6;j++){
   c.rotate(PI/3)
   for(const s of [-1,1]){
    strip([[.175,0],[.402,.126*s],[.679,0],[.849,.12*s],[.734,.29*s]],3,'#c2f8ff')
    strip([[.451,.189*s],[.592,0],[.891,0]],2,ink)
   }
   shine(c,r*.856,0,14,'#9dadff')
  }
  dot(c,0,0,.604*r,.604*r,'#f1ffff',2.4)
 }else if(f.style==='ranger'){
  c.rotate(.387*pulse)
  for(let j=0;j<18;j++){
   c.rotate(TAU/18)
   const x=.91-(j%3)*.081
   strip([[x-.41,0],[x-.071,0]],4.3,col)
   strip([[x-.39,.029],[x-.31,0],[x-.39,-.029]],2,ink)
   strip([[x-.148,-.039],[x,0],[x-.148,.039]],3.2,ink)
   if(j%3)shine(c,r*x,0,11,'#befe54')
  }
 }else if(f.style==='assassin'){
  c.scale(f.echo?-1:1,1);c.rotate(-1.19+pulse*2.45)
  for(let j=0;j<3;j++){
   c.rotate(TAU/3)
   c.beginPath();c.moveTo(-.37*r,-.13*r)
   c.quadraticCurveTo(.313*r,-.694*r,.772*r,.308*r)
   c.quadraticCurveTo(.45*r,-.866*r,-.37*r,-.13*r)
   c.fillStyle=f.echo?'#acffff':'#fff0ff';c.fill()
   c.beginPath();c.arc(0,0,r*.806,-1.662,-.19)
   c.strokeStyle=col;c.lineWidth=5;c.stroke()
  }
 }else{
  for(let j=0;j<8;j++){
   c.rotate(PI/4)
   strip([[.376,.089],[.632,.062],[.89,-.114]],2.8,ink)
   shine(c,r*.75,0,16,col)
  }
 }
 c.restore()
}

