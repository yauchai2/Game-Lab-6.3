'use strict'
// One physical contact drives the pose, the sound, the spark and the camera.
// Visual recoil has no influence on the path grid, enemy hits or cast reach.
const Contact=(()=>{
 const bruisers=new Set(['axe','maul','crossbow','fist'])
 let shot=null,lastStop=-10,lastTime=-10,count=0
 function reset(){SpellStage.reset();shot=null;lastStop=lastTime=-10;count=0}
 function kick(nx,ny,n,stop){
  if(!prefs.motion)return
  // Share one freeze across a cleave. Periodic damage cannot stall input.
  if(stop>0&&(elapsed-lastStop>.097||elapsed===lastStop)){
   hitPause=Math.max(hitPause,stop)
   lastStop=elapsed
  }
  if(!shot||shot.strength<=n||elapsed-shot.at>.095)shot={x:nx,y:ny,at:elapsed,strength:n}
  cameraKick=Math.max(cameraKick,n)
 }
 function recoil(m){
  const b=m.response
  if(!b||!prefs.motion)return null
  const u=bound((elapsed-b.t)/b.duration,0,1)
  if(u>=1)return null
  const v=1-u,wave=Math.sin(PI*1.71*u)*v*v
  const force=wave*b.weight
  return {x:b.x*force,z:b.y*force,rise:Math.sin(PI*u)*v*b.lift,
   squash:b.weight*(u<.26?.24+Math.sin(u/.26*PI)*.24:.24*Math.cos((u-.26)*PI*2.1)*v/.74)}
 }
 function mark(m,value,color,evt,skill){
  const fin=m.hp<=0,big=m.k===3,heavy=!!(evt?.heavy||evt?.third||evt?.charge)
  const elemental=SpellStage.owns(skill)&&color===magicColors[skill.i.id]
  const slash=elemental&&skill.i.id==='G27'&&SpellStage.mirror.impact(skill,m)
  if(elemental&&!slash){
   SpellStage.area.contact(skill,m)
   SpellStage.elements.contact(skill,m)
  }
  const power=hero.power||22
  const strong=heavy||value>=power*1.85||big&&fin
  const origin=evt?.from||slash||hero
  const v=direction(m.x-origin.x,m.y-origin.y)
  const n=fin&&big?1.86:strong?1.28:fin?.875:evt?.main?.71:.43
  const low=!fin&&!evt&&!strong&&(!skill||value<power*.51)
  const main=evt?.main||evt?.contact
  if(elapsed!==lastTime){lastTime=elapsed;count=0}
  const which=++count
  if((fin||which<4||!m.response)&&(!m.response||elapsed-m.response.t>.083||strong||fin)){
   const weight=(big?.118:m.elite?.294:.438)*n
   m.response={x:v.x,y:v.y,t:elapsed,weight,duration:strong?.277:.2,lift:fin?.19:!big&&strong?.141:.016}
   if(elemental&&!big&&!m.elite){
    m.response.elemental=true
    // The recoil only offsets the rendered body. Area damage keeps its
    // original centre and the ice pulse never interrupts movement.
    const id=skill.i.id
    if(id==='G06')Object.assign(m.response,{weight:.77,duration:.41,lift:.39})
    else if(id==='G11')Object.assign(m.response,{weight:.07,duration:.36,lift:.18})
    else if(id==='G05')Object.assign(m.response,{weight:.24,duration:.23,lift:.103})
    else if(id==='G02')Object.assign(m.response,{weight:.19,duration:.24,lift:.086})
    else if(id==='G24')Object.assign(m.response,{weight:.35,duration:.20,lift:.108})
    else if(slash)Object.assign(m.response,{weight:.59,duration:.34,lift:.24})
    else if(id!=='G12'){
     m.response.weight=Math.max(weight,id==='G01'?.69:.49)
     m.response.duration=.32
     m.response.lift=id==='G01'?.19:.12
    }
   }
   if(!elemental&&prefs.motion&&!low&&which<=6){
    effect('contact',m.x,m.y,strong?.275:.218,{bearing:Math.atan2(v.y*.68,v.x),color,
     radius:(strong?44:fin?34:27)*(which===1?1:.79),height:big?72:36,push:big?25:13,tag:m.uid%7,hard:strong})
   }
  }
  if(which===1||strong&&which===2||fin&&big){
   const id=evt?.type||discipline().id
   const material=skill||job==='mage'?'crystal':bruisers.has(id)?'weight':job==='ranger'?'string':job==='assassin'?'edge':'guard'
   if(!elemental)sound(low?'chip':'impact-'+material+(strong?'-strong':''),m.x)
   if(fin&&big)sound('topple',m.x)
   if(!low&&(main||fin||strong&&skill?.casts>0&&skill.contactCast!==skill.casts)){
    if(skill?.casts)skill.contactCast=skill.casts
    const freeze=fin&&big?.078:strong?(main?.051:.032):main?(job==='assassin'?.013:fin?.029:.021):0
    kick(v.x,v.y,n*.87,freeze)
   }
  }
  return strong?2:fin?1:0
 }
 function defend(m,kind,ward=false){
  const v=direction(hero.x-m.x,hero.y-m.y)
  const good=kind==='perfect',blocked=good||kind==='guard',n=good?1.45:blocked?.47:.81
  kick(v.x,v.y,n,good?.056:blocked?.014:.021)
  if(!prefs.motion||ward)return
  effect('contact',hero.x,hero.y,good?.34:.209,{bearing:Math.atan2(v.y*.68,v.x),color:good?'#64eeff':blocked?'#e3da97':'#ff6537',
   radius:good?59:31,height:50,push:blocked?30:13,tag:1,hard:good})
 }
 function offset(){
  const b=shot,t=b?(elapsed-b.at):100
  const u=bound(t/.178,0,1),k=(1-u)*(1-u)
  if(k===0||!b)return null
  const h=4.77*b.strength*(Math.sin(PI*3.12*u+.52))*k
  return [h*b.x,.73*h*b.y+.57*k*Math.sin(PI*u*5)]
 }
 function burst(f,t){
  if(!prefs.motion)return
  const a=f.bearing,r=f.radius,u=1-t
  ctx.save();ctx.translate(f.x-Math.cos(a)*f.push,f.y-f.height-Math.sin(a)*f.push)
  ctx.rotate(a)
  // A white contact at the leading edge with a longer, coloured follow-through.
  if(t<.52){
   const life=1-t/.52
   ctx.globalAlpha=life
   shine(ctx,0,0,r*1.01*life,f.color)
   ctx.rotate(.18+.19*f.tag)
   star(ctx,0,0,r*.665*life,'#fffdeb',4)
   ctx.rotate(-.18-.19*f.tag)
  }
  ctx.globalAlpha=Math.min(1,u*2.1)
  for(let i=0;i<(f.hard?9:6);i++){
   const z=i*.6180339+f.tag*.307
   const v=z-Math.floor(z)
   const angle=TAU*v+.05*Math.sin(i+f.tag)
   const x=Math.cos(angle),y=Math.sin(angle)
   const length=r*(.709+.75*v)
   const near=length*(.06+1.38*(1-u*u)),far=near+length*u*(.67+.37*Math.abs(x))
   const w=(f.hard?3.6:2.6)*u,middle=near+.41*(far-near)
   ctx.save();ctx.translate(t*r*.72,t*t*12);ctx.rotate(Math.atan2(y,x))
   ctx.fillStyle=i%3===0?f.color:i%2?'#fff7cb':'#ffd957'
   ctx.beginPath();ctx.moveTo(near,0);ctx.lineTo(middle,-w);ctx.lineTo(far,0);ctx.lineTo(middle,w);ctx.closePath();ctx.fill()
   if(f.hard&&i%3===0)shine(ctx,far,0,6*u,f.color)
   ctx.restore()
  }
  ctx.restore()
 }
 return {mark,reset,recoil,defend,offset,burst}
})()
