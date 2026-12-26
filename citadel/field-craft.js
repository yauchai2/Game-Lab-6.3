'use strict'
// Five actions, one small family of props. All beat times come from Postroad.
// No local timers, history, random samples or new fields on the save.
const FieldCraft=(()=>{
 const {sin,cos,PI,min,max}=Math
 const ramp=x=>{const f=max(0,min(1,x));return f*f*(3-2*f)}
 const bump=(age,length)=>age>=0&&age<length?sin(PI*age/length):0
 const warm='ffbf2c',pearl='fff4c6',blue='4be8ef',dark='4f2839'
 function petal(b,side){
  // Pin the base of the petal to the stem. Bend the whole petal around
  // that joint, so the small bead of pollen follows its tip.
  b.orb(0,0,.345,.186,.096,.345,side?'ffad0e':'ffca19',13,7)
  b.orb(0,.073,.437,.135,.043,.205,side?'ffd12d':'ffe364',11,5)
  b.orb(0,.105,.544,.037,.029,.048,pearl,7,4)
 }
 function cap(b){
  b.orb(0,.164,0,.656,.377,.656,'5e427c',18,9)
  b.orb(0,.225,0,.641,.35,.64,'9450bb',19,9)
  b.ring(0,.093,0,.621,.039,'df85bc',19,5)
  for(let i=0;i<6;i++)b.at(0,0,0,i*PI/3,()=>b.orb(0,.431,.449,.094,.061,.077,pearl,9,5))
  b.orb(0,.568,0,.122,.093,.12,'f9a035',9,5)
 }
 function flutes(b){
  b.orb(0,.025,0,.523,.086,.523,'ffdfa0',15,7)
  for(let i=0;i<12;i++)b.at(0,0,0,i*PI/6,()=>{
   b.rod([0,-.184,.178],[0,-.023,.555],.061,'fffa9c',6,.037)
  })
  b.ring(0,.027,0,.592,.044,'ffe366',19,5)
 }
 function wing(b){
  b.orb(0,.026,.169,.08,.058,.171,'ecbbff',9,5)
  b.orb(0,.02,.344,.034,.027,.038,'fffda4',7,4)
 }
 function ember(b){
  b.orb(0,.018,0,.322,.242,.322,'b83a27',10,6)
  b.orb(.034,.183,0,.246,.257,.23,'fa671a',11,6)
  b.rod([.014,.24,0],[-.071,.696,0],.209,'ffb51c',8,.015)
  b.orb(-.014,.138,.174,.177,.264,.15,'ffd62e',11,6)
  b.orb(-.049,.098,.229,.101,.167,.112,'fff997',9,5)
 }
 function cup(b){
  b.rod([0,.053,0],[0,-.244,0],.075,'a14e1e')
  b.orb(0,-.375,0,.331,.313,.331,'ffdd62',15,9)
  b.rod([0,-.79,0],[0,-.35,0],.46,'ffbd33',14,.295)
  b.ring(0,-.783,0,.453,.068,'fff2a4',17,6)
  b.ring(0,-.652,0,.409,.032,'bc5025',17,4)
  b.rod([0,-.82,0],[0,-.778,0],.391,dark,14)
  b.orb(0,-.413,.311,.091,.126,.049,'277694')
 }
 function clapper(b){
  b.rod([0,0,0],[0,-.334,0],.048,'66261b',8)
  b.orb(0,-.368,0,.117,.133,.117,'dc5826',11,6)
  b.orb(.016,-.331,.103,.051,.041,.02,'fff289',7,4)
 }
 function streamer(b){
  for(let i=0;i<4;i++){
   const x=-.074-i*.112,h=.111-.022*i
   b.box(x,.013*sin(2*i),.048*cos(1.3*i),.13,2*h,.081,i===0?'d95326':'fffdf3',.02)
  }
 }
 const pollen=b=>b.orb(0,0,0,.051,.073,.053,'fff391',6,4)
 const speck=b=>b.orb(0,0,0,.072,.135,.074,'ffcf56',7,5)
 const trail=b=>b.orb(0,.023,0,.075,.031,.28,'b6faf0',9,5)
 const spark=b=>b.orb(0,0,0,.065,.056,.061,'fffad3',7,4)
 function spring(draw,t,motion){
  const a=Adventure8.state(),well=a?.well
  if(!well)return
  const x=well.x/METRE,z=well.y/METRE
  const k=motion?ramp((elapsedFight-a.origin)/.29):1
  draw('honeyWell',b=>{
   b.orb(0,.058,0,.659,.142,.659,'215b64',14,6)
   b.ring(0,.172,0,.567,.048,'ffbf3e',16,6)
   b.orb(0,.145,0,.556,.079,.556,'20d8c8',14,6)
   for(let i=0;i<9;i++)b.at(0,0,0,i*2*PI/9,()=>{
    b.orb(0,.112,.602,.199,.165,.14,i%2?'a56131':'df9c50',8,4)
    b.orb(0,.201,.583,.17,.092,.137,'ffda87',9,4)
   })
  },x,z,.023,k,0,0,1,.685)
  if(well.done)return
  const lift=.07*sin(t*4)
  draw('wellBud',b=>{
   b.orb(0,.202,0,.245,.24,.245,'f99025',13,7)
   b.orb(0,.247,0,.225,.245,.225,'ffe234',13,8)
   b.rod([0,.333,0],[0,.667,0],.196,'ffdb31',10,.008)
   b.orb(-.082,.291,.185,.064,.071,.036,'fffac6')
  },x,z,.483+lift,k*1.22)
  if(motion)for(let j=0;j<2;j++){
   const u=(t*1.11+j*.5)%1
   draw('springDrops',pollen,x+.255*sin(t*3+j*PI),z+.228*cos(t*3+j*PI),.25+.37*sin(u*PI),sin(u*PI)*k)
  }
 }
 function lights(w,q,motion){
  const {uWells,uCourtLight}=w.uniform
  const place=destination()
  uCourtLight.value.set(place.x,place.z,place.r,motion&&clearing?bump(clearing,bossWave?1:.67):0)
  if(q.kind>4||!q.laid)return
  const points=q.boat?[q.boat]:q.spots
  for(const [j,p] of points.entries()){
   const a=motion&&p.on&&p.at!=null?bump(q.age-p.at,.773):0
   const t=q.done?(q.kind===0?0:.21):p.on?.58+a*.38:0
   uWells.value[j].set(p.x/METRE,p.y/METRE,q.kind+1,t)
  }
 }
 function mushroom(part,gap,ring,t){
  const h=1.019+.209*gap+.066*ring+.024*sin(t*3)
  part('lampCrown',cap,h,.889+.197*gap,.096,.035*ring,.058*ring)
  if(gap<=0)return
  part('lampPleats',flutes,h-.05,.763+.351*gap)
  part('lampHeart',b=>b.orb(0,0,0,.397,.398,.397,'fff8a6',15,7),.685+.071*gap,gap*(.974+.094*ring))
 }
 function gesture(draw,w,q,p,x,z,lift,heading,scale,t,motion){
  const d=p.on?q.age-(p.at??-5):10
  const u=motion?d:10,air=motion&&!q.done
  const from=w.data.height(x,z)
  const part=(key,make,h,k=1,yaw=0,pitch=0,roll=0,stretch=1)=>
   draw(key,make,x,z,lift+scale*h,k*scale,yaw,roll,stretch,0,pitch)
  if(q.kind===0){
   const squeeze=p.on&&motion?ramp(u/.34)*(1-ramp((u-.435)/.185)):0
   const burst=q.done&&motion?bump(q.age-q.finish,.365):0
   for(let j=0;j<10;j++){
    const a=j*PI*.2
    const pitch=.26*cos(a)-.117-.88*squeeze+.285*burst+.046*sin(t*1.666+2*a)
    part('petalGold'+j%2,b=>petal(b,j%2),.66,1.128+.145*burst,a,pitch)
    // A second tier folds out below the boots when somebody steps onto
    // the bloom. The tips stay visible even underneath a broad cloak.
    if(p.on&&j%2===0)part('outerBloom',b=>petal(b,1),.274,1.552+.39*squeeze,a+.238,-.08+.162*squeeze)
   }
   if(p.on){
    part('nectar',b=>b.orb(0,0,0,.26,.223,.26,'fff494',14,7),.871+.21*squeeze,.69+.29*squeeze)
    if(motion)for(let j=0;j<9;j++){
     const a=j*PI*2/9,f=(u-.619-.011*(j%3))/.421
     if(f<=0||f>=1)continue
     const r=.24+(1-(1-f)**3)*(1.38+.29*(j%3))
     const dx=x+cos(a)*r,dz=z+sin(a)*r
     if(hazards.some(h=>exposed({x:dx*METRE,y:dz*METRE},h)))continue
     draw('beeDust',pollen,dx,dz,.102+.633*(1-f)+.202*sin(PI*f),1.58*sin(PI*f),0,a)
    }
   }
   return
  }
  if(q.kind===1){
   const sailing=!q.done&&Postroad.aboard(q).length>0
   const fold=q.done?(motion?ramp((q.age-q.finish)/.35):1):0
   const side=heading+.124*sin(t*4.6)
   draw('silkPennant',streamer,x-.1*scale*cos(heading),z+.1*scale*sin(heading),
    from-w.data.height(x-.1*scale*cos(heading),z+.1*scale*sin(heading))+lift+scale*(1.86-.34*fold),
    scale*(1-.255*fold),side,.19*sin(t*5)+fold*.893)
   // A bright, short stretch of the real channel leads the hull. It
   // recedes as soon as motion stops, and never continues past the pier.
   if(sailing){
    const point=Postroad.course(q,min(1,q.lit+.128))
    draw('bowFoam',trail,point.x/METRE,point.y/METRE,.137,.803,heading+PI*.5)
   }
   return
  }
  if(q.kind===2){
   const gap=p.on?ramp(u/.29):0
   const ring=p.on?bump(u,.894):0
   mushroom(part,gap,ring,t)
   if(!p.on)return
   if(!motion||u>.956)return
   const goal=destination(),a=Math.atan2(goal.x-x,goal.z-z)
   for(let i=0;i<5;i++){
    const v=u-i*.047
    if(v<0||v>.686)continue
    const r=.28+v*1.676,angle=a+sin(i*1.4)*.27
    draw('litRoot',wing,x+sin(angle)*r,z+cos(angle)*r,.077,sin(PI*v/.686),angle)
   }
   return
  }
  if(q.kind===3&&p.on){
   const age=p.at==null?2:u
   const s=.85+.256*ramp(age/.188)+.062*sin(t*5.381)
   part('hearth',ember,.931,s,.103*sin(t*2.169),.013,.098*sin(t*4.91))
   if(air)for(let j=0;j<2;j++){
    const v=(.92*t+.56*j)%1
    draw('embers',speck,x+.12*sin(t*.82+4.6*v+3.73*j),z+.079*cos(t*2+j*3),1.342+v*.778,
     .857*sin(PI*v),0,v*3+j)
   }
   return
  }
  if(q.kind===4){
   const sway=motion&&p.on&&u<.975?sin(15.78*u)*(1-ramp(u/.975)):0
   part('brassCup',cup,1.462,1,.064,.058,.319*sway)
   part('bellTongue',clapper,.807,1,.064,0,-.88*sway)
   if(p.on&&motion&&u<.794)for(const j of [-1,1]){
    const v=u/.794
    draw('slipLeaf',wing,x+j*(.55+.93*v),z-.21*v,1.122+.37*sin(v*PI),sin(PI*v),j*1.314,v*6.1)
   }
  }
 }
 function keeper(draw,w,q,m,height,size,t,motion){
  const cast=m.post18.cast
  const x=m.x/METRE,z=m.y/METRE
  const raise=cast>0?ramp(1-cast/1.25):0
  const pulse=motion?sin(t*3.55)*.092:0
  if(q.c===0||q.c===2){
   const moth=q.c===2
   if(moth)for(const s of [-1,1])draw('silkWing',wing,x+.476*s,z,height+.092,
    (1.42+.77*raise)*size,s*1.371,s*(.34+2*pulse)+.28*raise,1,0,-.48)
   if(!(cast>0))return
   const ally=Postroad.wardTarget(m)
   if(!ally)return
   const tx=ally.x/METRE,tz=ally.y/METRE
   const head=w.data.height(x,z)+height+.09,foot=w.data.height(tx,tz)+.83
   const length=Math.hypot(x-tx,z-tz)
   const steps=Math.max(4,Math.ceil(length*2.312))
   const curve=clearShot(m,ally,.1)?.381:1.041
   const color=moth?'deb1fa':'ffb730'
   const point=u=>[x+(tx-x)*u,head+(foot-head)*u+sin(PI*u)*curve,z+(tz-z)*u]
   let a=point(0)
   for(let j=0;j<steps;j++){
    const b=point((j+1)/steps)
    const X=(a[0]+b[0])*.5,Z=(a[2]+b[2])*.5
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
    const dist=Math.hypot(dx,dy,dz)
    if(dist>.001)draw('filament'+q.c,k=>k.rod([0,0,-.52],[0,0,.52],.036,color,6),
     X,Z,(a[1]+b[1])*.5-w.data.height(X,Z),dist,Math.atan2(dx,dz),0,1,0,-Math.atan2(dy,Math.hypot(dx,dz)))
    a=b
   }
   const bead=point(motion?1-cast/1.25:.65)
   draw('messageBead',spark,bead[0],bead[2],bead[1]-w.data.height(bead[0],bead[2]),1.41)
   return
  }
  if(q.c===1){
   for(const sign of [-1,1]){
    const X=x+sign*(.564+.31*raise)
    const h=height-.485+.267*raise
    draw('surfClaw',b=>{
     b.orb(0,0,0,.201,.23,.156,'db4822',9,6)
     for(const d of [-1,1])b.rod([d*.096,.066,0],[d*.154,.325,.053],.119,'f98542',7,.028)
    },X,z+.318,h,size*(.874+.339*raise),.13,sign*(.77-.706*raise))
   }
   return
  }
  if(!(cast>0)||!m.post18.pos)return
  const a=m.post18.pos
  const aim=Math.atan2(a.x-m.x,a.y-m.y)
  if(q.c===3){
   // A raised shard is a winding-up weapon. Only the actual timed
   // hazard can fill the ground under the line of fire.
   draw('icePoint',b=>{
    b.rod([0,0,-.35],[0,0,.21],.049,'29447c',5,.154)
    b.rod([0,0,.21],[0,0,.614],.154,'92eeff',5,.015)
   },x+.51*sin(aim),z+.51*cos(aim),height*.793+.21*raise,.81+.601*raise,aim,.14*raise,1,0,-.781+.74*raise)
  }else{
   for(let j=-1;j<=1;j++){
    const wake=ramp((raise+.13-j*.17)*1.35)
    draw('stormPoint',b=>{
     b.rod([0,-.414,0],[0,.077,0],.006,'573788',5,.19)
     b.rod([0,.077,0],[0,.273,0],.19,'edbcff',5,.011)
    },x+.438*j,z,height+.224+.307*wake,wake,0,j*(1-wake)*.6)
   }
  }
 }
 // Bind the reply to the scenery that survived this route's collision
 // survey. The smaller front door of the mushroom shares its tree's mask.
 function answer(draw,w,q,motion){
  const n=stageNumber(),c=q.c
  const feature=c===1&&n===4?'landmarkTower':c===2&&n===5?'landmarkMother':
   c===3&&n===6?'landmarkLodge':c===4&&n===9?'pillar':''
  if(!feature)return
  const site=destination(),dynamic=motion&&phase==='fight'&&leg.active
  const age=q.done?(dynamic?q.age-q.finish:8):-1
  const allowed=[0,2,5,3,4][c]===q.kind
  const rows=w.pieces.find(p=>p.key===feature)?.rows
  if(!rows)return
  const closest=rows.filter(p=>Math.hypot(site.x-p.x,site.z-p.z)<16.4)
  for(const p of closest){
   const k=p.sx,a=p.a
   function at(key,fn,u,height,v,turn=0,roll=0,stretch=1,scale=1){
    const x=p.x+k*(u*cos(a)+v*sin(a)),z=p.z+k*(v*cos(a)-u*sin(a))
    draw(key,fn,x,z,p.y+k*height-w.data.height(x,z),k*scale,a+turn,roll,stretch)
   }
   if(c===1){
    if(!allowed||!q.done||!q.spots.length)return
    const seed=q.spots[0],f=ramp(age/.814)
    const x=seed.x/METRE,z=seed.y/METRE
    w.uniform.uReflection.value.set(x+(p.x-x)*f,z+(p.z-z)*f,bump(age,.82),0)
    const open=ramp((age-.414)/.43)
    if(open)at('towerPane',b=>{
     b.orb(0,0,0,1.292,.704,1.292,'fff2a4',24,9)
     b.ring(0,0,0,1.283,.059,'ffffdb',20)
    },0,9.13,0,0,0,open)
   }else if(c===2){
    // In this grove the apothecary's room fits inside a hollow trunk.
    at('mossPane',b=>{
     b.orb(0,-.153,0,.656,.811,.296,'483552',15,7)
     Landmarks.archWindow(b,0,0,.237,0,.444,true)
     b.box(0,-.55,.26,1.37,.18,.468,'5d3849',.064)
     b.orb(-.332,-.333,.524,.119,.167,.112,'36bfc1',9,6)
     b.rod([-.332,-.234,.524],[-.332,-.081,.524],.069,'ffac45',7)
    },-.277,1.42,2.056,-.735)
   }else if(c===3){
    const rise=allowed?ramp((age-.067)/.47):0
    for(const s of [-1,1]){
     if(rise>0)at('warmPane',b=>{
      for(let i of [-1,1])b.box(.168*i,0,0,.271,.427,.058,'ffcb4d',.054)
     },1.679*s,1.574,2.315,0,0,rise)
     at('lodgeShade',b=>{
      b.box(0,-.425,0,.689,.872,.069,'842932',.038)
      b.box(0,-.832,0,.723,.068,.079,'ffb633',.026)
      for(let i=-1;i<2;i++)b.rod([i*.213,.011,.034],[i*.213,-.823,.034],.028,'af4332',6)
     },1.679*s,2.094,2.361,0,.128*bump(age-.174,.514)*s,1-.76*rise)
    }
   }else if(c===4){
    const tug=allowed?bump(age,.818):0,furl=allowed?ramp(age/.45):0
    // Short pennant under the finial. The mast never moves off the column.
    at('silkWeather',b=>{
     b.tube([[0,0,0],[.381,-.058,.067],[.94,.045,-.149],[1.39,-.091,-.007],[1.804,.112,.17]],
      [.196,.253,.231,.173,.014],'c44724',8,0,.37)
     b.tube([[.4,.137,.096],[.935,.217,-.118],[1.393,.026,.033],[1.791,.113,.175]],
      [.051,.045,.041,.012],'ffdf79',6)
    },.163,3.872,.053,-a-.09-.23*tug,-1.212+.823*furl+.639*tug)
   }
  }
 }
 return {gesture,mushroom,keeper,lights,answer,spring}
})()
