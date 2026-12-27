'use strict'
const TideStage=(()=>{
 const T=THREE,H=TideHarbour,{V,group,bake}=TideSculpt,C=Math.cos,S=Math.sin
 const clamp=x=>bound(x,0,1),smooth=x=>clamp(x)**2*(3-2*clamp(x))
 let current=null
 function create(w){
  TideSculpt.resetSeed()
  const root=group(w.scene),paint=TideSculpt.surface(w)
  root.name='潮音燈港'
  const sea=H.seaFloor(w,root),birds=H.smallWorld(w,root,paint)
  return {root,paint,sea,birds,w,tint:w.scene.background,angle:w.angle,sky:new T.Color(0xc8efe6)}
 }
 function build(c,p){
  const {root,paint}=c
  if(!p.boss&&!c.pack){
   c.pack=H.dock(root,paint,true);c.barrier=H.barrier(root,paint)
  }
  if(p.boss&&!c.rig){
   c.rig=TideSculpt.buildCrab(c.w,root,paint)
   c.dock=H.dock(root,paint,false);c.posts=[-1,1].map(j=>H.post(c.dock,j,paint))
   c.shell=H.shell(root,paint);c.winches=[-1,1].map(j=>H.winch(c.shell,j,paint))
   c.roof=H.bellDeck(root,paint)
   c.leeches=H.colony(root,paint)
  }
 }
 function angle(w,a){w.angle=a;w.sn=S(a);w.cs=C(a)}
 function leave(){
  if(!current)return
  const c=current,w=c.w
  if(c===w.port19){
   c.root.visible=false;w.shore.visible=true;w.scene.background=c.tint
   angle(w,c.angle);w.snap=w.dirty=true
  }
  current=null
 }
 function coast(c,state,p,t){
  const {w,root,sea,birds}=c
  w.shore.visible=false;root.visible=true;w.scene.background=c.sky
  root.position.set(p.x/METRE,0,p.y/METRE)
  sea.uPort.value.copy(root.position)
  const b=p.boss,cross=b?.state==='cross',progress=cross?b.age/b.next:0
  const act=(b?.act||0)+(progress>.51?1:0),rise=b?.state==='rise'?smooth((b.age-.3)/2.47):1
  const intro=b&&act===1&&state.motion?1-rise:0
  const tilt=cross?S(progress*PI):0
  const zoomIn=b?.state==='end'?smooth(b.age/1.58):0
  const [width,heading,lift,back]=[
   [23.38,39,1.07,1.14],
   [26.2+13.8*intro,32.1-13.8*intro,1.31+3.53*intro,2.94+4.76*intro],
   [22.91,40,1.39,1.56],
   [22.52,35,1.42,1.94]
  ][act]
  // Centre the moving player only slightly. The far target and the exits
  // remain legible, including for the companion on the other side.
  // The main portrait game covers the entire screen. Its visible width
  // differs from the scissor (which includes overscan) and the trial viewport.
  const portrait=!!(narrow&&window.skillLab)
  const full=narrow&&!portrait
  const pos=Tide.at(hero)
  const crop=full?Math.min(1,innerWidth/innerHeight*676/1200):portrait?Math.min(1,innerWidth/$('spellRoomViewport').clientHeight*676/1200):1
  c.safe=crop
  const lock=Duet.active()||b?.duo
  const margin=full?crop*(lock?1.01:act===1?1.305:1.14):bound(crop,.48,1)
  const span=(width-zoomIn*1.32+2.91*tilt)/margin
  if(narrow&&!window.Ferry?.online)state.slice=Math.min(1,crop+.065)
  state.port19=true;state.zoom=1;state.span=span
  state.panel=false
  const follow=lock?.02:full?act===1?.29:.25:act===1?.025:.072
  state.offsetX=-pos.x*(1-follow)
  state.offsetZ=-pos.z-back+.092*pos.z
  state.aimHeight=lift+.32*tilt
  state.mode=b?'boss':'combat'
  angle(w,(heading+(state.motion?2.6*tilt:0))*PI/180)
  sea.uDeep.value=act<=1?-1.22:act===2?-4.7:-3.3
  for(const {a,n,wings} of birds){
   a.position.set(15*S(.179*t+.16*n+2.11),3.2+1.05*S(.62*t+n)+.72*n,-14.6+5.43*C(.179*t+.23*n+2.11))
   a.rotation.set(.08*S(t),.179*t+.22*n+.28,.22*C(t+.45*n))
   wings[0].rotation.z=.38*S(t*5+n);wings[1].rotation.z=-wings[0].rotation.z
  }
  if(c.pack){c.pack.visible=!b;c.barrier.visible=!b&&p.wall}
  if(c.rig){
   c.leeches.visible=act===2
   c.dock.visible=act===1
   c.shell.visible=act===2
   c.roof.f.visible=act===3
   c.rig.base.visible=act===1||act===3
  }
  return {act,rise,intro,progress}
 }
 const tiny=new T.Object3D(),tint=new T.Color()
 function brood(c,b,t){
  const m=c.leeches,wind=b.sweep.find(s=>s.kind==='brood')
  const retreat=wind?smooth((elapsedFight-wind.at)/wind.duration):0
  let i=0
  function draw(a,drop=1,dissolve=0){
   if(i>=16)return
   const p=Tide.at(a),j=a.leech===2?-1:1,seed=a.slot19*.81+3*j
   const turn=wind?.side===j?retreat:0
   const beat=a.frozen>0?0:S(6*t+seed)
   const up=drop<1?(1-drop)**2*1.37:.053+.042*beat
   const k=(1-dissolve*dissolve*.91)*Math.max(.032,1-(1-drop)**3)
   const duck=.049*beat+.163*S(drop*PI)-turn*.093
   tiny.position.set(p.x,up+.43*S(dissolve*PI),p.z)
   tiny.rotation.set(.095-.12*beat,-j*.36+.16*C(t*3+seed)+2.86*dissolve,j*(.099*beat+.12*turn))
   tiny.scale.set(k*(1-duck*.74),k*(1+duck),k*(1-duck*.45))
   tiny.updateMatrix()
   if(a.flash>.03)tint.setRGB(2.39,2.09,1.64)
   else if(a.frozen>0)tint.setRGB(1.14,2.13,1.53)
   else if(a.wet>0)tint.setRGB(.73,1.24,1.37)
   else tint.setRGB(1+.086*beat,1,1)
   m.setMatrixAt(i,tiny.matrix);m.setColorAt(i++,tint)
  }
  for(const a of mobs)if(a.hp>0&&a.leech!=null)draw(a)
  for(const l of landings)if(l.enemy.leech!=null&&l.age>l.warning)draw(l.enemy,smooth((l.age-l.warning)/l.show))
  for(const f of fx)if(f.type==='vanish'&&f.body.leech!=null)draw(f.body,1,f.t/f.life)
  m.count=i;m.instanceColor.needsUpdate=m.instanceMatrix.needsUpdate=true
 }
 function feet(w){
  if(!w.port19?.leeches?.visible)return
  for(const m of mobs)if(m.hp>0&&m.leech!=null)w.shadowFoot(m.x/METRE,m.y/METRE,.74,.7,1)
 }
 function pose(c,b,t,opt){
  const {rig,posts,winches,roof}=c
  const {act,rise,intro,progress}=opt,time=elapsedFight
  if(act<1)return
  const latest=kind=>b.foam.findLast(f=>f.kind===kind)
  const wind=b.sweep.find(w=>w.at<=time)
  const u=wind?clamp((time-wind.at)/wind.duration):0
  const hit=b.hit?clamp(1-(time-b.hit)/.23):0
  const fall=b.state==='end'?smooth(b.age/1.33):0
  const turn=wind?.kind==='lean'?S(PI*u)*wind.side:0
  if(act===2){
   brood(c,b,t)
   c.shell.rotation.z=.011*turn+.002*S(t*2.011)
   for(const {f,j,axle,latch}of winches){
    const i=j<0?2:3
    const wear=b.left[i]/b.max[i]
    axle.rotation.x=-(1-wear)*4.9+.052*S(t*3.8+j)
    latch.visible=wear>.0001
    f.rotation.z=j*((1-wear)*.08+(b.last===i?.17*hit:0))
    f.position.y=wear>0?0:-.44
   }
   return
  }
  if(act===3){
   const echo=latest('return')
   const wear=b.left[4]/b.max[4]
   roof.crust.forEach((piece,i)=>{
    const k=smooth((wear-[.75,.25,.5,0][i])/.09)
    piece.visible=k>0
    piece.position.y=-.38*(1-k)
    piece.scale.set(1,1+.084*hit,1)
    piece.rotation.y=.08*(1-k)
   })
   roof.gong.rotation.z=.053*S(t*2.06)+.19*hit*S(12*time)+(echo?.at?.39*S((time-echo.at)*9.4)*clamp(1-(time-echo.at)/1.33):0)+fall*.43*S(9*b.age)
   roof.gong.rotation.x=wind?.kind==='echo'?-.31*S(u*PI):.07*S(t*1.72)
  }
  for(const {f,j,tied}of posts){
   const i=j>0?1:0
   f.position.y=b.left[i]?0:-.81
   f.rotation.z=-j*(b.last===i?.214*hit:0);tied.visible=b.left[i]>0
  }
  const base=rig.base
  const size=act===3?.97:1.013
  base.position.set(0,(act===3?-3.04:-1.27)-2.97*(1-rise)-fall*4.1,act===3?-13.3:-10.31-1.67*(1-rise))
  base.scale.setScalar(size)
  const hands=rig.arms.map(({j},i)=>{
   const arm=b.claws[i],ruptured=b.left[i]<=0
   const w=b.sweep.find(w=>w.side===j&&w.at<=time)
   const v=w?clamp((time-w.at)/w.duration):0
   const rest=V(j*(8.97+.19*S(t*2.1)),3.28+.28*C(t*2.2+j),5.76+.21*S(t*2.11))
   let pos=rest.clone(),spin=j*1.12,yaw=-.29*j,tilt=.13,reach=0,shut=.1,scale=.893
   if(intro&&j<0){
    pos.lerp(V(j*9.83,6.83,6.86),intro)
    spin-=j*intro*.92
   }
   if(ruptured&&act===1){
    pos.lerp(V(10.1*j,.38,2.92),.88);spin=j*1.86;yaw=j*.25
   }
   const descend=w?.kind==='slam',held=arm.until&&arm.until+.61>time
   if(act===1&&!ruptured&&(descend||held)){
    const p=Tide.at(descend?w.p:arm.p)
    const rise=descend?smooth(v/.52):1
    const plant=descend?smooth((v-.68)/.32):1
    const release=held?smooth((time-arm.until)/.61):0
    reach=rise*(1-release)
    const up=V(j*7.04,6.03,7.81)
    const wrist=V(p.x+j*.23,2.33,p.z-1.18).sub(base.position).divideScalar(size)
    pos.lerp(up.lerp(wrist,plant),reach)
    pos.y+=1.2*S(PI*release)
    spin+=j*(-.92*rise+.035*plant)*(1-release)
    yaw*=(1-reach*.84);tilt+=reach*(.05-.043*plant)
    scale-=.05*reach
    shut=descend?plant:Math.max(0,1-(time-arm.until+2.8)*3)
   }else if(act===1&&w?.kind==='rake'){
    const sweep=smooth((v-.58)/.42)
    pos.lerp(V(j*(10.62-7.13*sweep),2.46,9.2),smooth(v/.48))
    spin+=.51*j*sweep
   }else if(act===3){
    const pinch=w?.kind==='pinch'?smooth((v-.13)/.87):0
    const breathe=w?.kind==='echo'?S(PI*v):0
    pos=V(j*(9.29-3.5*pinch),6.24+.29*C(t*1.79)+1.28*breathe,8.47+3.32*pinch)
    spin=j*(.57+.43*pinch);shut=pinch
   }
   return {pos,spin,yaw,tilt,reach,shut,scale}
  })
  TideSculpt.animate(rig,b,t,{hands,turn,hit,rise,look:Tide.at(hero).x*.102})
 }
 function frame(w,state,p){
  const c=current=w.port19??=create(w)
  build(c,p)
  const t=state.motion?p.time:0
  const options=coast(c,state,p,t)
  if(p.boss){pose(c,p.boss,t,options);c.rig.base.updateWorldMatrix(true,true)}
 }
 return {frame,leave,feet}
})()
