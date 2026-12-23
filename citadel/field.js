'use strict'
const bossLooks=[3,6,7,7]
const actorId=m=>m.carrier?1:m.k===3?bossLooks[Seasons.tier()]:m.k===4?8:m.k
function lean(a){
 const yaw=Math.atan2(a.x,a.y)
 return yaw*(1-.165*Math.sin(Math.abs(yaw)))
}
function enemyModel(m,death=0){
 const k=actorId(m),wind=m.wind||m.draw||m.charge||(ScoutArt.charging(m)&&m.carrier)
 const target=Duet.aim(m),d=wind?.aim||{x:target.x-m.x,y:target.y-m.y}
 const v=toMetres(m),t=m.stun>0?.08:0
 SpellStage.elements.slide(m,v)
 const modifiers=[
  [1.014,1.016,.98],[1.04,1.1,1.04],[.95,1,1.12],[.96,1.035,1.13],[1.08,1,1.042]
 ][terrain.chapter]
 const response=Contact.recoil(m)
 const brace=m.charge?.lesson&&!m.flow&&prefs.motion&&!death?Math.min(1,m.charge.t/.53):0
 const reaction=brace?{x:(response?.x||0)-d.x*.21*brace,z:(response?.z||0)-d.y*.21*brace,squash:.09*brace}:response
 return {...v,k,reaction,whale18:Postwhale.here(m),yaw:lean(d)+death*1.9,walk:m.walk||0,ready:!!wind||m.chant>0,
  frozen:m.frozen>0,flash:m.flash>0,glint:m.response?.elemental,wet:m.wet>0||m.slow>0,ghost:death?1-death:0,
  danger:m.enraged?.41:wind?.28:0,hue:modifiers,
  scale:Players3D.size(terrain.chapter,k)*(m.elite?1.16:1)*(1-death*death*.77),flying:t+.58*Math.sin(PI*death)}
}
function makeFrame(signals){
 const actors=[]
 TrailSigns.models(actors)
 // The incoming body has no contact, hit or targeting presence until landing.
 if(phase==='fight')for(const a of landings){
  if(a.age<=a.warning)continue
  const p=prefs.motion?bound((a.age-a.warning)/a.show,0,1):1
  const next=enemyModel(a.enemy),fall=Math.min(1,p/.69)
  next.scale*=Math.max(.025,1-(1-fall)**3)
  next.flying=(1-fall*fall)*(a.enemy.k===3?2.89:1.68)
  next.squash=.24*Math.sin(PI*Math.max(0,(p-.69)/.31))
  next.yaw+=(1-fall)*.51
  actors.push(next)
 }
 for(const m of mobs)if(m.hp>0&&!m.crystal)actors.push(enemyModel(m))
 if(phase==='fight')for(const p of allies())if(p.hp>0){
  const k=p.id==='G09'?4:5,d=p.target&&p.target.hp>0?{x:p.target.x-p.x,y:p.target.y-p.y}:vector(hero.dir)
  actors.push({...toMetres(p),k,scale:Players3D.size(terrain.chapter,k)*(p.giant?1.84:1)*(prefs.motion?Math.max(.024,1-(1-bound((elapsed-p.born)/.33,0,1))**3):1),walk:p.flap%12,yaw:lean(d),ready:p.reach>0,flash:p.hit>0})
 }
 const {uHit,uFlare}=world3D.uniform
 let lit=false
 uFlare.value.set(0,0,0)
 for(let j=fx.length-1;j>=0;j--){
  const f=fx[j]
  if(f.type==='vanish')actors.push(enemyModel(f.body,f.t/f.life))
  else if(f.type==='spark'&&SpellStage.spark(f.color))continue
  else if(!lit&&prefs.motion&&['contact','burst','thrust','slash','spark','spin','heavy','reverse','finisher'].includes(f.type)){
   lit=true
   const p=toMetres(f),col=typeof f.color==='string'&&/^#[a-f0-9]{6}$/i.test(f.color)?f.color:'#ffc066'
   uHit.value.set(p.x,terrain.height(p.x,p.z)+.95,p.z)
   uFlare.value.set(parseInt(col.slice(1,3),16)/255,parseInt(col.slice(3,5),16)/320,parseInt(col.slice(5),16)/270).multiplyScalar((1-f.t/f.life)*(f.type==='spark'?.27:1))
  }
 }
 const mode=phase==='fight'?(leg.isBoss?'boss':leg.danger||trial?'combat':'travel'):'camp'
 const panel=showingPanel()&&!window.Pouch?.owns()
 const framing=narrow&&!panel?1.68:1
 return {...toMetres(hero),mode,time:elapsed,motion:prefs.motion,grey:phase==='lose',zoom:bound(prefs.zoom,.7,1.59)*framing,
  panel,slice:fieldSlice(panel),paused:!!modal,hero:anim&&{...anim,lights:signals?.lights,flash:hero.flash>0},
  sites:null,actors,marketFocus:panel||campHover===2,goods:offers,paid:bought}
}
function syncSites(){
 if(!atHome()&&!lab)return
 if(!world3D?.units||!atCamp()||modal||!journey?.sites?.length)return
 const nodes=['visit','depart','vendor'],t=world3D.units
 const taken=[]
 $('visit').hidden=!Voyage.ready('stars')
 for(const j of [1,0,2]){
  const s=journey.sites[j],p=scenePosition(world3D.project(s.x,s.z)),b=$(nodes[j])
  const w=narrow?[169,164,228][j]:[130,132,160][j]
  const h=narrow?88:bound((j===1?2:2.19)*t,69,155)
  let x=bound(p.x,w*.5+12,1188-w*.5),y=bound(p.y+[37,46,53][j],122,595)
  if(narrow){x=[98,281,503][j];y=1270}
  else for(let i=0;i<4;i++){
   const clash=taken.find(q=>Math.abs(q.x-x)<(q.w+w)*.5&&Math.abs(q.y-y)<50)
   if(!clash)break
   y=clash.y+(clash.y>516?-53:53)
  }
  const ill=!narrow&&(Math.abs(p.x-x)>49||Math.abs(p.y-y)>112)
  const size=ill?44:h
  const key=[Math.round(x),Math.round(y),Math.round(size),w].join()
  if(b.dataset.pos!==key){
   b.dataset.pos=key
   Object.assign(b.style,{width:w+'px',height:Math.round(size)+'px',left:Math.round(x-w*.5)+'px',top:Math.round(y-size)+'px'})
  }
  taken.push({x,y,w})
 }
}
function paintDeparture(){
 if(!atCamp()||!journey?.sites?.length)return
 const t=world3D.clock
 for(const j of [0,1]){
  if(j===0&&!Voyage.ready('stars'))continue
  const p=journey.sites[j]
  if(!p)continue
  const g=toGame(p),hot=campHover===j
  atObject(g,()=>{
   ctx.translate(g.x,g.y)
   ctx.save();ctx.scale(1,world3D.sn)
   const c=j?'#ffea66':'#72f3ff'
   ctx.globalAlpha=hot?.86:.63
   if(j||wave>1){
    ctx.rotate(-t*.58)
    dot(ctx,0,0,48,48,j?'#ffea672b':'#40fffc62')
    dot(ctx,0,0,48,48,'#fff89a',1.46)
    for(let n=0;n<6;n++){
     ctx.beginPath();ctx.arc(0,0,41,.08,.78);ctx.strokeStyle='#fffbcc';ctx.lineWidth=2.2;ctx.stroke()
     star(ctx,47,0,5,c,4);ctx.rotate(TAU/6)
    }
   }
   ctx.restore()
   if(!j&&wave>1){
    const y=-69+4*Math.sin(t*3)
    dot(ctx,0,y,25,25,'#193e65aa')
    dot(ctx,0,y,25,25,'#f8ffdb',2)
    star(ctx,0,y,21,'#98ffe1',4);star(ctx,0,y,11,'#ffefaf',4)
   }
   for(let n=0;n<8;n++){
    const u=(n*.37+.57*t)%1,a=t*1.49+2.4*n
    const x=Math.cos(a)*(j?39:59),y=-110*u+Math.sin(a)*18
    shine(ctx,x,y,(hot?10:6)*Math.sin(u*PI),j?'#ffc600':'#38e7ff')
   }
  })
 }
}
function paintState(m){
 const k=actorId(m),p=projectPoint(m,Players3D.clearance(terrain.chapter,k)*Players3D.size(terrain.chapter,k)*(m.elite?1.16:1))
 if(p.x<0||p.x>1200||p.y>683)return
 const showStatus=m.frozen>0||m.wet>0||m.fire>0||m.stun>.18
 const w=m.elite?55:39,x=Math.round(p.x),y=Math.round(p.y)-7
 ctx.save();ctx.translate(x,y)
 if(m.k!==3&&(m.hp<m.max||m.elite)&&(!prefs.minimal||m.elite)){
  rounded(ctx,-w/2-1,-3,w+2,6,3,'#341a0dd4')
  rounded(ctx,-w/2,-2,Math.max(2,w*m.hp/m.max),4,2,m.elite?'#ffb334':'#ff6c55')
 }
 if(m.elite){
  ctx.save();ctx.translate(-w*.5-7,1)
  ctx.fillStyle='#ffc438';ctx.lineWidth=1;ctx.strokeStyle='#682b14'
  const crown=new Path2D('M-5 3L-7-5L-3-2 0-7 3-2 7-5 5 3ZM-5 4H5V6H-5Z')
  ctx.fill(crown);ctx.stroke(crown);ctx.restore()
 }
 if(m.guardian15&&m.cracks15>0){
  // Damage the little armour seal, leaving the threat marker clear.
  ctx.save();ctx.translate(0,5)
  const plate=new Path2D('M-12-5L0-9L12-5V2Q11 10 0 15Q-11 10-12 2Z')
  ctx.fillStyle=elapsedFight-m.chip15<.25?'#fffccd':'#d58a24'
  ctx.strokeStyle='#62351b';ctx.lineWidth=3;ctx.stroke(plate);ctx.fill(plate)
  ctx.strokeStyle='#63251c';ctx.beginPath()
  ctx.moveTo(-4,-7);ctx.lineTo(0,-2);ctx.lineTo(-4,3);ctx.lineTo(1,7)
  if(m.cracks15>=2){ctx.lineTo(-1,14);ctx.moveTo(-4,3);ctx.lineTo(5,1);ctx.lineTo(10,-5)}
  ctx.stroke();ctx.restore()
 }
 if(m.wind||m.charge&&!m.flow||m.draw||ScoutArt.charging(m)){
  if(stageStats.technique&&m.visible15!==true)m.visible15=x>=0&&x<=1200&&y>=16&&y<=676
  label(ctx,'!',0,-16,25,'#fff1aa','#bb2d08',4)
 }else if(showStatus){
  if(m.stun>.18)for(let i=0;i<3;i++){
   const a=i*TAU/3+world3D.clock*6
   dot(ctx,Math.cos(a)*13,-13+Math.sin(a)*3.3,3.8,3,'#fff087')
  }
  else if(m.frozen>0)drawSprite(ctx,images.S11,-10,-24,20,20)
  else if(m.fire>0)shine(ctx,0,-11,11,'#ff4811')
  else dot(ctx,0,-11,4.2,4.2,'#66fbff')
 }
 ctx.restore()
}
function paintDiscovery(){
 const t=world3D.clock
 if(!lab&&!trial)for(const [i,s] of island.sparks.entries()){
  if(journey.used.includes(i))continue
  const p=world3D.project(s.x,s.z,1.92)
  if(p.x<0||p.x>1200||p.y<0||p.y>676)continue
  const q=p.y+(prefs.motion?5*Math.sin(t*3):0)
  if(prefs.minimal){
   if(s.kind!=='chest'||!active('C07'))continue
   const d=Math.hypot(hero.x/METRE-s.x,hero.y/METRE-s.z)
   if(d<6){
    const glint=prefs.motion?Math.max(0,Math.sin(t*3.8)):1
    if(glint>.04)shine(ctx,p.x+.22*world3D.units,q,13*glint,'#ffec86')
   }
   continue
  }
  const color={chest:'#ffb334',ward:'#9d66ff',spring:'#40ecff',trial:'#ff81cd'}[s.kind]
  shine(ctx,p.x,q,14,color)
  star(ctx,p.x,q,8,'#fff49e',4)
  if(s.kind==='chest'&&Math.hypot(world3D.x-s.x,world3D.z-s.z)<8){
   ctx.save()
   ctx.globalAlpha=active('C07')?1:.88
   dot(ctx,p.x,q-17,17,17,active('C07')?'#975625eb':'#3e2b24cd')
   drawSprite(ctx,images.C07,p.x-13,q-30,26,26)
   ctx.restore()
  }else if(Math.hypot(world3D.x-s.x,world3D.z-s.z)<6.7&&!prefs.minimal){
   const name={chest:'藏寶箱',ward:'石碑',spring:'清泉',trial:'歷練燈塔'}[s.kind]
   label(ctx,name,p.x,q-26,16,'#fffee9','#483320',3.4)
  }
 }
 if(!prefs.motion)return
 for(const p of journey.dust){
  const u=p.t/p.life,from=projectPoint({x:p.x+p.vx*p.t,y:p.y+p.vy*p.t})
  const y=from.y-p.height*Math.sin(u*PI)*world3D.units/METRE
  ctx.save();ctx.translate(from.x,y);ctx.rotate(p.a+u*6)
  ctx.globalAlpha=Math.min(1,3-3*u)
  const c=p.kind==='pot'?'#e98a4c':p.kind==='crate'?'#976742':['#bed932','#d2a346','#86eec4','#fffde8','#faeeff'][journey.chapter]
  dot(ctx,0,0,p.kind==='leaf'?4:6,2.5,c)
  ctx.restore()
 }
 for(const p of journey.splashes)atObject(p,()=>{
  const t=p.t/.78,r=p.r*(.24+t)
  ctx.globalAlpha=.75-t*.75
  dot(ctx,p.x,p.y,r,r,'#f5ffed',1.9)
  dot(ctx,p.x,p.y,r*.56,r*.56,'#e0fffc',1.15)
 },true)
}

function bearingMarkers(){
 if(!leg||!world3D?.units||clearing||lab)return
 const t=world3D.clock
 const project=p=>{
  const q=projectPoint(p,.62)
  return Wander.screen(q)
 }
 const a=project(hero),frame=narrow?[43,596,174,965]:[36,1164,93,563]
 function guide(target,enemy=false){
  const b=project(target)
  const dx=b.x-a.x,dy=b.y-a.y,r=Math.hypot(dx,dy)
  if(r<1)return
  const fx=(dx>0?frame[1]-a.x:frame[0]-a.x)/dx
  const fy=(dy>0?frame[3]-a.y:frame[2]-a.y)/dy
  const k=Math.min(fx,fy)
  if((enemy||trial)&&k>.91)return
  const v=Math.min(k,(r+2)/r)-(7+Math.sin(t*3)*3)/r
  const x=bound(a.x+dx*v,frame[0],frame[1]),y=bound(a.y+dy*v,frame[2],frame[3])
  meter.save();meter.translate(x,y)
  const alt=leg.guide?.site
  const color=enemy?'#fff7cc':trial?.route.color||(alt?'#72ffe9':'#ffec88')
  dot(meter,0,0,enemy?17:15,enemy?17:15,enemy?'#9f2e16ee':'#38492e9e')
  if(!enemy&&!trial&&!prefs.minimal&&!leg.danger)label(meter,(alt?waymarks[alt.kind]+' ':'')+leg.guide.meters+' m',alt?bound(x,frame[0]+42,frame[1]-42)-x:0,30,15,'#fff6d2','#483316',3)
  meter.rotate(Math.atan2(dy,dx));if(enemy)meter.scale(1.18,1.18)
  meter.beginPath();meter.moveTo(11,0);meter.lineTo(-7,-8);meter.lineTo(-3,0);meter.lineTo(-7,8);meter.closePath();meter.fillStyle=color;meter.fill()
  meter.restore()
 }
 if(trial){
  if(trial.finish==null&&trial.point)guide(trial.point)
  return
 }
 if(leg.guide&&!leg.active&&!leg.danger&&!prefs.minimal)guide(toGame(leg.guide))
 let count=0
 const visibleThreats=prefs.minimal?mobs.filter(m=>m.hp>0&&!m.crystal).sort((a,b)=>dist(hero,a)-dist(hero,b)):mobs
 for(const m of visibleThreats){
  if(count===(prefs.minimal?1:4))break
  if(m.hp<=0||m.crystal)continue
  const v=project(m)
  if(v.x<0||v.x>frame[1]+36||v.y<0||v.y>frame[3]+64){guide(m,true);count++}
 }
}
function paintMessage(){
 if(modal||trial||lab)return
 const c=journey.hint,q=journey.zoomAt
 if(q!=null&&elapsed-q<1.24){
  ctx.save();ctx.globalAlpha=bound((1.24-elapsed+q)*3,0,1)
  rounded(ctx,553,478,94,34,17,'#1e2c25a0')
  label(ctx,Math.round(100/prefs.zoom)+' %',600,496,17,'#fffbd8','#4b310d',2)
  ctx.restore()
 }
 if(!c||elapsed-c.at>1.86||phase!=='fight'||prefs.minimal)return
 const lifetime=elapsed-c.at
 const a=bound(Math.min(lifetime*5,(1.86-lifetime)*2.6),0,1)
 const y=145+(1-a)*(prefs.motion?8:0)
 ctx.save();ctx.globalAlpha=a
 const g=ctx.createLinearGradient(436,0,764,0)
 g.addColorStop(0,'#29211200');g.addColorStop(.42,'#29211294');g.addColorStop(.58,'#29211294');g.addColorStop(1,'#29211200')
 ctx.fillStyle=g;ctx.fillRect(436,y-35,328,70)
 label(ctx,c.hint,600,y-19,14,'#fff2b5','#482913',3)
 label(ctx,c.caption,600,y+10,26,'#fffced','#543721',4)
 ctx.restore()
}
function paintField(){
 if(!world3D?.data||!journey||!hero||window.TownGuide?.active)return
 camera()
 ctx.clearRect(0,0,1200,676)
 if(modal==='viewer'){paintViewer();return}
 if(atHome()){Town.paint();TownLife.hint();Duet.hud();openLandscape();return}
 const signals=combatSignals(),state=makeFrame(signals)
 Practice.models(island);Wilds.models();Hollows.model();Crossroads.markers()
 world3D.frameAt(state,frameStep)
 GroundMarks.render(world3D)
 FirstSteps.frame(world3D)
 LivingRim.frame(world3D)
 SpellStage.prepare(world3D)
 world3D.render()
 ItemStage.render(world3D)
 SpellStage.render(world3D)
 syncSites()
 Wilds.draw();Postroad.draw();Postwhale.draw();Keepsakes.draw();Schools.draw();Crossroads.draw();Hollows.draw();Practice.draw();TrailSigns.paint();Duet.hud()
 if(ended())return
 if(atCamp()&&lab)paintDeparture()
 if(!lab&&!trial)window.TrailUI?.frame()
 paintDiscovery()
 for(const f of fx)if(f.type==='prize'&&f.t>f.delay&&prefs.motion)atObject(f,()=>{
  const u=(f.t-f.delay)/(f.life-f.delay)
  if(!f.side){
   ctx.save();ctx.globalAlpha=Math.sin(PI*Math.sqrt(u))
   const halo=ctx.createRadialGradient(f.x,f.y-40,0,f.x,f.y-40,93)
   halo.addColorStop(0,'#fff0a5ec');halo.addColorStop(.35,'#ffcb4766');halo.addColorStop(1,'#ffb01d00')
   dot(ctx,f.x,f.y-40,94,94,halo)
   shine(ctx,f.x,f.y-38,35*(1-u),'#ffba22')
   for(let j=-3;j<=3;j++){
    const a=j*PI/7
    const x=f.x+Math.sin(a)*(23+u*91),y=f.y-36-Math.cos(a)*(20+113*u)
    star(ctx,x,y,9-4*u,'#fff4a7',4)
   }
   ctx.restore()
  }
  ctx.save();ctx.globalAlpha=bound(Math.min((u-.08)*6,(1-u)*3),0,1)
  const h=f.side?78-13*Math.abs(f.side)+(f.side%2)*9:79
  ctx.translate(f.x+f.side*Math.sqrt(u)*37,f.y-43-h*Math.sin(PI*u))
  if(f.side){
   ctx.rotate(f.side*.3*u);ctx.scale(.13+.87*Math.abs(Math.cos(3*PI*u)),1)
   mintToken(ctx,-12,-12,24,24)
  }else{
   shine(ctx,0,0,23,'#ffe478');drawSprite(ctx,images.M02,-22,-23,44,46)
  }
  ctx.restore()
 })
 if(trial?.point)atObject(trial.point,paintTrail)
 if(phase==='fight'&&!clearing){
  if(!Sight.draw())atObject(hero,paintTarget,true)
  if(hero.trace)atObject(hero.trace,paintTrace)
 }
 for(const m of mobs)if(m.hp>0&&m.draw&&!m.crystal)paintBeeCue(m)
 if(phase==='fight')for(const drop of Relics.ground)atObject(drop,paintRelic)
 for(const c of coins)atObject(c,()=>{
  const age=prefs.motion?bound((elapsed-(c.born??0))/.43,0,1):1
  const lift=age<.69?36*Math.sin(PI*age/.69):9*Math.sin(PI*(age-.69)/.31)
  const k=Math.min(1,age*6)
  ctx.globalAlpha=k
  dot(ctx,c.x,c.y,18,7,'#65320880')
  const u=world3D.clock*2.7
  ctx.translate(c.x,c.y-lift-16+2.6*Math.cos(u));ctx.rotate(-.24+2.05*(1-age));ctx.scale(k*(.2+.8*Math.abs(Math.cos(TAU*age))),k)
  mintToken(ctx,-17,-14,34,28)
  shine(ctx,-8,-7,5+4*Math.sin(u*2),'#ffcc00')
 })
 for(const s of skills){
  if(!['G02','G05','G12'].includes(s.i.id))for(const z of s.zones)atObject(z.center,p=>paintZone(s,p,z.color,z.r))
  if(s.mine)atObject(s.mine.center,()=>paintSigil(s))
  if(s.zone?.center)atObject(s.zone.center,p=>paintZone(s,p,s.zone.color))
 }
 if(hero.bloom&&phase==='fight')atObject(hero.bloom.p,p=>{
  dot(ctx,p.x,p.y,106,65,'#6fff9037');dot(ctx,p.x,p.y,106,65,'#a9f589d9',2)
  drawSprite(ctx,images.R04,p.x-23,p.y-37,46,46)
  shine(ctx,p.x+13,p.y-28,6+hero.bloom.life,'#a7ff47')
 })
 if(goal)atObject(goal,p=>dot(ctx,p.x,p.y,13,7,'#fffacd',2))
 atObject(hero,()=>{
  // The 3D release already includes the charge, so skip the stock sword glint.
  const ward=SpellStage.elements.guarded(),casting=SpellStage.owns(anim?.spell)
  if(!casting&&!ward)return paintPlayer(signals)
  if(!casting&&signals?.swing)paintBladePath()
  const points=actorPoints()
  if(signals)paintCombatSignals(signals,points)
  if(!casting){
   poseGlints(anim.id,anim.index,points,1)
   SpellStage.elements.gesture(points)
  }
  if(hero.shield>0&&!ward){
   dot(ctx,hero.x,hero.y-54,66,67,'#70eeff24')
   dot(ctx,hero.x,hero.y-54,66,67,'#ceffffbd',2)
   shine(ctx,points[2].x,points[2].y,14,'#25edff')
  }
 })
 for(const o of mobs)if(o.hp>0&&!o.crystal)paintState(o)
 for(const p of bolts)if(!SpellStage.projectile(p))atObject(p,paintBolt)
 if(droplets.length)paintDrops()
 paintFX()
 for(const f of fx)if(f.type==='fetch')flyRelic(f)
 for(const a of hazards)if(a.inner&&(!a.stamps18||!prefs.minimal||prefs.tips&&a.m.castCount===1)&&!hazards.some(b=>b!==a&&exposed(a,b))){
  const p=projectPoint(a),x=bound(p.x,68,1132),y=p.y+36
  rounded(ctx,x-54,y-13,108,27,13,'#075348e7')
  label(ctx,'中心安全',x,y,17,'#ebffbe','#09624c',2)
 }
 paintMessage();openLandscape()
 if(phase==='fight'&&!modal)paintReticle()
}


// A soft star-shaped iris masks the cut between two distinct 3D worlds.
// Use the scene clock shared by the props and the cast. Zooming, showing
// the satchel or turning around should never replay this transition.
function openLandscape(){
 const u=world3D.uniform.uSceneAge.value
 if(!prefs.motion||u>=.59||modal||trial)return
 const t=bound(u/.59,0,1),dawn=atHome()?'#69c9a0':Seals.heraldry[journey.chapter][1]
 const x=showingPanel()?344:600,y=331
 const ease=t*t*(3-2*t)
 const r=52+ease*(showingPanel()?1210:935)
 ctx.save()
 ctx.translate(x,y)
 const grad=ctx.createRadialGradient(0,0,15,0,0,685)
 grad.addColorStop(0,'#fff1bf');grad.addColorStop(.46,dawn);grad.addColorStop(1,'#22504b')
 function aperture(radius,rect){
  ctx.beginPath()
  if(rect)ctx.rect(-1210,-760,2420,1520)
  // Ten quadratic arcs keep the points soft, including on small displays.
  const point=i=>{
   const a=i*PI/5+(1-ease)*.21,k=i%2?.64:1.18
   return [Math.sin(a)*radius*k,-Math.cos(a)*radius*k]
  }
  let a=point(0),b=point(1)
  ctx.moveTo((a[0]+b[0])*.5,(a[1]+b[1])*.5)
  for(let i=1;i<=10;i++){
   a=b;b=point(i+1)
   ctx.quadraticCurveTo(a[0],a[1],(a[0]+b[0])*.5,(a[1]+b[1])*.5)
  }
  ctx.closePath()
 }
 ctx.globalAlpha=.965*(1-t*t)
 aperture(r,true);ctx.fillStyle=grad;ctx.fill('evenodd')
 ctx.strokeStyle='#fff4b4';ctx.lineWidth=11*(1-t)+1;ctx.stroke()
 ctx.globalAlpha=.6*(1-ease)
 aperture(r+26,false);ctx.lineWidth=3;ctx.stroke()
 for(let i=0;i<17;i++){
  const a=i*2.4-.24*t,orbit=(.76+(i%5)*.07)*r
  shine(ctx,Math.cos(a)*orbit,Math.sin(a)*orbit,9+9*Math.cos(i+t*8),'#ffe194')
 }
 ctx.restore()
}


// A short bell-shaped rise marks each drop. The arc ends on the hero even if
// they sprint or change direction while the last pickup is still in flight.
function paintRelic(o){
 const {bob,k,h}=ItemStage.pose(o)
 const rare=Relics.rare(o.q)
 ctx.translate(o.x,o.y)
 ctx.globalAlpha=k
 ctx.save()
 ctx.scale(1,.34)
 const shade=ctx.createRadialGradient(0,0,0,0,0,27-bob)
 shade.addColorStop(0,'#39231bb0');shade.addColorStop(1,'#39231b00')
 dot(ctx,0,0,28,28,shade)
 const halo=ctx.createRadialGradient(0,0,0,0,0,19)
 halo.addColorStop(0,rare?'#ffe678fa':'#dcffdded');halo.addColorStop(.54,rare?'#ffb324ac':'#58fbd28a')
 halo.addColorStop(1,'#fff8aa00')
 dot(ctx,0,0,20,20,halo)
 ctx.restore()
 const beam=ctx.createLinearGradient(0,0,0,-h)
 beam.addColorStop(0,rare?'#ffdc4d94':'#adffe487');beam.addColorStop(1,'#fffcd300')
 ctx.fillStyle=beam;ctx.beginPath();ctx.moveTo(-6,0);ctx.lineTo(-15,-h)
 ctx.lineTo(15,-h);ctx.lineTo(6,0);ctx.fill()
 if(rare){shine(ctx,-16,-69+bob*9,7,'#f39312');shine(ctx,19,-42-bob*14,8,'#ffb320')}
 shine(ctx,19,-h-17,rare?11:6,rare?'#ffbc34':o.q.stamp?'#61edcb':'#abd5ff')
}
function flyRelic(f){
 const {t,p,h}=ItemStage.flight(f),a=projectPoint(f),b=projectPoint(hero),k=world3D.units/METRE
 const x=a.x+(b.x-a.x)*p,y=a.y+(b.y-a.y)*p-k*h
 ctx.save()
 ctx.translate(x,y);ctx.rotate(.36*Math.sin(PI*t))
 if(t<.8)shine(ctx,-11,-5,14,Relics.rare(f.item)?'#ffbc34':'#61edcb')
 ctx.restore()
}
