'use strict'
// Communicate short combat windows on the actor, even with the HUD minimized.
// The guard arc uses the exact same readiness test as incoming attacks.
function combatSignals(){
 if(phase!=='fight'||clearing||trial)return null
 const h=hero,t=SpellStage.moving()?elapsed:0
 const block=guardActive(),guardTime=Math.max(0,perfectSpan-(elapsedFight-h.blockTime))
 const gold=block&&guardTime>0,third=combo===2&&elapsedFight-h.lastSwing<1.18
 const swing=['A04','A05','D01','D04','A03','D07','D08'].includes(anim.id)
 const sword=h.moon?-.83:anim.id==='D03'||anim.id==='D02'?h.charge:swing?.46:third?.75:0
 const shield=block?(gold?1.8:-.72):h.shield>0?-.38:0
 const feet=h.charged?.78+.15*Math.sin(t*14):0
 const covers=mobs.filter(m=>{
  if(m.hp<=0||m.y<h.y)return false
  const size=m.k===3?monsterSize[[3,6,7,7][area()]]:monsterSize[m.k===4?8:m.k]*(m.elite?1.16:1)
  return Math.abs(m.x-h.x)<45+size*.39&&m.y-h.y<size*.83
 })
 return {block,gold,third,swing,guardTime,t,covers,lights:[sword,shield,feet,covers.length?.53:0]}
}
function paintCombatSignals(signals,p){
 const {block,gold,third,swing,guardTime,t}=signals,h=hero
 const [tip,base,shield,chest,l,r]=p
 ctx.save()
 if(block){
  const color=gold?'#ffdc48':'#85faff',angle=Math.atan2(vector(h.dir).y,vector(h.dir).x)
  const flash=gold?guardTime/perfectSpan:0
  ctx.save();ctx.translate(h.x,h.y-9);ctx.scale(1,.46);ctx.rotate(angle)
  for(const [radius,col,w] of [[58,'#38525099',7],[58,color,4],[53,'#ffffd9b8',1.7]]){
   ctx.beginPath();ctx.arc(0,0,radius,-PI/2,PI/2);ctx.strokeStyle=col;ctx.lineWidth=w;ctx.stroke()
  }
  if(gold)for(let s of [-1,1]){
   const a=s*flash*PI*.5
   shine(ctx,57*Math.cos(a),57*Math.sin(a),13,color)
  }
  ctx.restore()
  shine(ctx,shield.x,shield.y,7+flash*12,color)
 }
 if(h.charged){
  // Both feet are supplied by the animated rig, including the roll poses.
  for(const foot of [l,r]){
   const x=foot.x,y=foot.y-4
   shine(ctx,x,y,6+Math.sin(t*11),paths.storm[4])
   let a={x:x-10,y:y+5}
   for(let j=1;j<=5;j++){
    const b={x:a.x+4+Math.sin(j*12+t*34),y:y+Math.sin(j*2.7+t*22)*6-j*1.7}
    line(ctx,a,b,'#9547ffae',4);line(ctx,a,b,'#fff9ff',1.3);a=b
   }
  }
 }
 if(h.undertow>0){
  ctx.globalAlpha=bound(h.undertow/.45,0,1)
  for(const step of [0,1,2]){
   const a=t*3+step*TAU/3
   const x=h.x+Math.cos(a)*48,y=h.y+17*Math.sin(a)
   dot(ctx,x,y,4.4,4.4,'#229edd');shine(ctx,x,y,5,paths.tide[4])
  }
  ctx.globalAlpha=1
 }
 if(h.cometUntil>elapsedFight){
  const a=bound((h.cometUntil-elapsedFight)/.38,0,1)
  for(let j=0;j<3;j++){
   const u=TAU/3*j+t*2,x=chest.x+Math.cos(u)*32,y=chest.y-58+Math.sin(u)*8
   dot(ctx,x,y,(4+.85*Math.sin(t*6+j))*a,5*a,'#ffca32');shine(ctx,x,y,4*a)
  }
 }
 if(h.moon||third&&!swing){
  const col=h.moon?'#91d8ff':'#ffe562'
  if(!Knight.available)line(ctx,tip,base,col+'87',3.6)
  shine(ctx,tip.x,tip.y,5.7+Math.sin(t*6)*1.4,col)
 }
 ctx.restore()
}
// Sample the actual joint transform through the fastest part of each swing.
// This adds a narrow contact trail behind the pose, distinct from the reach cue.
const sweepTimes={A04:[3],A05:[4],A03:[3],D01:[6],D04:[4],D07:[4],D08:[3,9]}
function paintBladePath(){
 if(!SpellStage.moving()||!sweepTimes[anim.id]||!['sword','daggers','axe','crescent'].includes(discipline().id))return
 const f=Knight.available?anim.t*20:anim.index
 const hit=sweepTimes[anim.id].find(j=>f>=j-1.2&&f<=j+3.1)
 if(hit==null)return
 const c=hero.moon?'#63a9ff':anim.id==='D08'?'#3bcfff':anim.id==='D07'?'#4decd9':profession().glow
 const q=bound((hit+3.1-f)*.85,0,1)*bound((f-hit+1.2)*1.6,0,1)
 const k=heroWidth/512
 const pivot={x:hero.x-256*k,y:hero.y-352*k}
 ctx.save()
 let a
 for(let j=0;j<=11;j++){
  const u=j/11,v=f-2*(1-u)
  const [x,y,bx,by]=Knight.blade(anim.id,anim.dir,v)
  const b=[{x:pivot.x+x*k,y:pivot.y+y*k},{x:pivot.x+(.41*x+.59*bx)*k,y:pivot.y+(.41*y+.59*by)*k}]
  if(a&&v>0){
   ctx.globalAlpha=q*u*.5
   ctx.beginPath();ctx.moveTo(a[0].x,a[0].y);ctx.lineTo(b[0].x,b[0].y)
   ctx.lineTo(b[1].x,b[1].y);ctx.lineTo(a[1].x,a[1].y);ctx.closePath();ctx.fillStyle=c;ctx.fill()
   ctx.globalAlpha=q*u*.87;line(ctx,a[0],b[0],c,6);line(ctx,a[0],b[0],'#ffffed',2)
  }
  a=b
 }
 ctx.restore()
}
// Isolate the edge of the actual pose, then intersect it with the foreground
// actors. Two small reusable surfaces keep the normal scene free of outlines.
let bodyMask,rimMask
