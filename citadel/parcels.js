'use strict'
// Shared palette and geometry for the five settlements. All of these models
// live in the world pass, with its contact shadows, fog and depth testing.
const Parcels=(()=>{
 const {sin,cos,PI}=Math
 const palette=['ffb423','37cde8','b4ff73','ffa92f','f9e05d']
 const wood='8c4c29',cream='fff2c2',brass='e99236',gold='ffc13f',ink='123146',ocean='157da1'
 function envelope(b,x,y,z,scale,signed=false){
  b.scope(Sculpt.transform(x,y,z,.18,-.81,.02,scale),()=>{
   b.box(0,0,0,1.05,.62,.044,'ffe5a5',.018)
   for(const k of [-1,1]){
    b.rod([k*.495,.26,.036],[0,-.06,.036],.016,'c28849',6)
    if(signed)b.rod([k*.105,.069,.068],[-k*.105,-.144,.068],.044,'da4024',7)
   }
   if(!signed)b.orb(0,-.04,.06,.103,.103,.035,'e0472e')
  })
 }
 function friend(b,map){
  // Pear-shaped courier; the bottom compresses against the ground.
  // The two leaves, folded letter and eyes remain opaque.
  const {V,mix,transform}=Sculpt
  const start=b.size,rows=17,sides=26
  for(let j=0;j<=rows;j++){
   const a=(j/rows-.5)*PI,v=sin(a),r=cos(a),pinch=1-.203*v-.081*v*v
   for(let i=0;i<sides;i++){
    const phi=i*PI*2/sides,u=sin(phi)*r,w=cos(phi)*r
    const nor=V(u/.553,(pinch*v+(.203+.162*v)*r*r)/.421,w/.503)
    const color=mix('26dbf2','0076d6',Math.min(1,Math.max(0,.559+.399*v-.143*u)))
    const id=b.pt(V(.553*u*pinch,.386+.426*v,.503*w*pinch),nor,color)
    if(j){
     const next=start+j*sides+(i+1)%sides
     if(j>1)b.tri(id-sides,next-sides,id)
     if(j<rows)b.tri(id,next-sides,next)
    }
   }
  }
  for(const k of [-1,1]){
   b.scope(transform(k*.189,.509,.429,.333*k,-.394,.093*k),()=>{
    b.orb(0,0,0,.127,.151,.053,'fffdf5',15,9)
    b.orb(-.024,.01,.039,.082,.105,.033,ink,14,9)
    b.orb(-.048,.054,.066,.023,.026,.014,'ffffff',9,5)
    b.orb(k*.121,-.111,-.011,.067,.035,.019,'ff9588',10,6)
   })
   const s=k===-1?1:.861
   b.scope(transform(0,.824,0,k*1.264,0,0,s),()=>{
    b.tube([[0,0,0],[0,.093,.092],[0,.167,.219],[0,.226,.352],[0,.253,.419]],
     [.029,.102,.121,.085,.016],(i,t,n)=>mix('46922a','d1ee28',.24+.54*t+.167*n.y),10,0,1.18)
    b.tube([[0,.026,.014],[0,.139,.072],[0,.233,.174],[0,.289,.297]],[.011,.014,.011,.002],'d0ed59',5)
   })
  }
  b.tube([[0,.731,0],[0,.824,0],[0,.889,0]],[.064,.054,.024],'55942b',9)
  b.tube([[-.103,.378,.498],[-.036,.35,.511],[.028,.351,.514],[.09,.382,.5]],[.011,.015,.014,.008],ink,7)
  if(map)envelope(b,-.199,.253,.656,.629,true)
 }
 function postie(b){
  friend(b,false)
  b.scope(Sculpt.transform(-.211,.702,.15,-.19,-.08,.265,.61),()=>{
   b.rod([0,0,0],[0,.115,0],.349,ink,17,.424)
   b.orb(0,.167,0,.449,.185,.391,'df3636',18,9)
   b.orb(0,.052,.291,.407,.05,.347,ink,14,6)
   b.ring(0,.146,0,.417,.039,brass)
   b.box(0,.177,.38,.218,.138,.041,cream,.021)
   b.orb(0,.167,.411,.035,.035,.023,'d62c1d')
  })
 }
 function flower(b){
  for(let n=0;n<7;n++)b.leaf(0,.02,0,n*2*PI/7,.81,.274,.08,.194,n%2?'55c149':'aad83f',.18)
  b.rod([0,.05,0],[0,.727,0],.089,'409b41',10,.052)
  b.scope(Sculpt.transform(0,.671,0,0,.37),()=>{
   b.orb(0,.105,0,.293,.228,.29,'db6c1b',15,9)
   for(let i=0;i<7;i++)b.orb(.185*cos(i*2*PI/7),.29,.185*sin(i*2*PI/7),.068,.076,.068,'fff586')
  })
 }
 function boat(b){
  b.orb(0,.244,0,.878,.24,.459,'af5e36',20,9,0,0,.82)
  b.orb(0,.37,0,.832,.094,.472,'ffe4a5',18,6)
  b.orb(0,.402,0,.69,.085,.353,'80401f')
  for(let i=-1;i<2;i++)b.box(i*.4,.45,0,.145,.066,.62,'edaa48')
  b.rod([-.1,.37,0],[-.1,2.025,0],.05,'bd6334')
  for(let i=0;i<6;i++){
   const w=.72-.111*i
   b.box(-.07+w*.5,.711+i*.177,.08+.09*sin(i*.57),w,.208,.076,i===1||i===2?'ed5641':cream,.03)
  }
  b.orb(-.1,2.031,0,.085,.085,.085,gold)
  b.orb(-.46,.638,.115,.211,.208,.211,'ebf6fa',14,8)
  for(const k of [-1,1])b.orb(.71*k,.118,.33,.224,.103,.129,'d6fbff')
 }
 function lantern(b){
  for(let i=0;i<4;i++)b.leaf(0,.062,0,i*1.65,.602,.155,.06,.13,'69ba75')
  b.rod([0,.062,0],[0,.637,0],.18,'79533e',9,.11)
  b.orb(0,.778,0,.376,.445,.376,'78bbb1',11,8)
  b.ring(0,.482,0,.313,.052,'9d652d')
  b.rod([0,.927,0],[0,1.03,0],.274,'51315b',14,.329)
  b.ring(0,.955,0,.311,.034,'90623e')
  for(let i=0;i<5;i++)b.at(0,0,0,i*2*PI/5,()=>b.rod([0,.451,.279],[0,1.019,.389],.035,wood,7))
 }
 function stove(b){
  for(let i=0;i<6;i++)b.at(0,0,0,i*PI/3,()=>{
   b.box(0,.165,.32,.356,.299,.26,'61546a',.06)
   if(i%2)b.rod([0,.109,.296],[0,.821,.536],.063,brass)
  })
  b.rod([0,.31,0],[0,.74,0],.282,'733e3c',14,.499)
  b.ring(0,.712,0,.47,.078,gold)
  b.ring(0,.431,0,.35,.04,'ca6a28')
  b.orb(0,.76,0,.429,.077,.429,'433343')
  for(const i of [-1,1])b.rod([-.29,.759,-i*.19],[.29,.872,i*.19],.081,'894326')
 }
 function bell(b){
  b.rod([0,0,0],[0,.166,0],.566,'e6dbbf',12,.523)
  b.ring(0,.166,0,.449,.061,gold)
  for(const k of [-1,1]){
   b.rod([k*.428,.131,-.16],[k*.553,1.486,-.12],.07,ocean)
   b.orb(k*.553,1.476,-.12,.135,.135,.139,'ffbf28')
   for(let i=0;i<3;i++)b.scope(Sculpt.transform(k*(.629+i*.04),1.004+i*.121,.093,0,0,k*(.29+i*.145)),()=>{
    b.orb(0,0,0,.214+.066*i,.066,.068,'fff3cf')
   })
  }
  b.rod([-.54,1.475,-.12],[.54,1.475,-.12],.058,brass)
 }
 function keeper(b,n){
  const shade=palette[n]
  b.ring(0,0,0,.396,.061,ink)
  b.ring(0,.045,0,.417,.037,shade)
  for(const d of [-1,1])b.at(0,.04,0,d*PI*.45,()=>{
   if(n===0||n===2)b.orb(0,.09,.476,.092,.191,.112,shade)
   else b.rod([0,0,.348],[0,.36,.565],.127,shade,5,.013)
  })
  b.orb(0,.11,.394,.144,.16,.073,shade)
  b.orb(0,.111,.456,.069,.079,.043,cream)
  if(n===0)for(let i=0;i<5;i++)b.orb(.12*sin(i*1.257),.125+.12*cos(i*1.257),.441,.063,.056,.046,'fffdf5')
  if(n===2)b.orb(0,.182,0,.51,.213,.49,'a6459a',14,8,.08)
  if(n===4)b.orb(0,.12,.499,.077,.096,.042,'fff4a5')
 }
 function spark(b){
  b.orb(0,0,0,.234,.243,.217,'d32916',13,7)
  b.orb(-.028,.086,.034,.208,.237,.202,'ff6322',12,7)
  b.orb(0,-.026,.117,.155,.186,.149,'ffda1b')
  b.rod([0,.094,0],[.079,.541,-.032],.191,'ff9221',8,.016)
  b.rod([0,.037,.123],[-.071,.342,.159],.136,'fff6a8',8,.009)
  b.orb(-.024,-.012,.191,.089,.132,.114,'fffaac',10,6)
 }
 function mount(w){
  const builders=[flower,boat,lantern,stove,bell]
  const pools=new Map()
  const unit=new THREE.Vector3()
  function model(name,make){
   const b=new Sculpt.Form(371)
   make(b)
   const geo=b.mesh(),cap=36
   geo.setAttribute('variety',new THREE.InstancedBufferAttribute(new Float32Array(cap*3).fill(1),3))
   // These moving parts belong to collidable street landmarks. Use
   // their same sightline mask, including the foliage above tree trunks.
   const tall=/^(citrusCrown|beaconLens|walkSign|walkMate|seaChime|windToy|lodgeShade|silkWeather)/.test(name)
   const mesh=new THREE.InstancedMesh(geo,Paintbox.form(w.uniform,tall?'landmark':/^(postie|guide)/.test(name)?'courier':/^(picnic-(postman|hat|serving)|post$|letter$)/.test(name)?'picnic':/^(towerPane|mossPane|warmPane|lampHeart)$/.test(name)?'amberPane':/^(fire|hearth|embers|cinder|wellBud|springDrops)$/.test(name)?'coal':'parcel'),cap)
   mesh.name='parcel/'+name
   mesh.count=0;mesh.frustumCulled=false;mesh.layers.enable(1)
   mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
   w.scene.add(mesh);pools.set(name,mesh)
   return mesh
  }
  function draw(name,make,x,z,lift,scale=1,yaw=0,roll=0,stretch=1,foot=0,pitch=0){
   if(!Number.isFinite(x+z+lift+scale)||scale<=.005||Math.abs(x-w.x)>w.width*.64+2||Math.abs(z-w.z)>w.width*.7+2)return
   const m=pools.get(name)||model(name,make)
   if(m.count>=36)return
   const a=Sculpt.transform(x,w.data.height(x,z)+lift,z,yaw,pitch,roll)
   a.scale(unit.set(scale,scale*stretch,scale))
   m.setMatrixAt(m.count++,a);m.instanceMatrix.needsUpdate=true
   if(foot)w.shadowFoot(x,z,foot*scale,.72*foot*scale,.86)
  }
  function slime(t,x,z,map,size=1,f=1,greeting=0){
   const j=Math.max(0,sin(t*3.42)),h=j*j
   const k=1+.071*(1-h)
   const cap=!map&&Postroad.uniform()
   draw(cap?'postie':'guide'+map,cap?postie:b=>friend(b,map),x,z,.04+.26*h+greeting,k*size*f,-.39+.27*sin(t*1.34),.074*cos(t*3.42)+greeting*.4,1+.14*h-.1*(1-h)+greeting*.25,.57)
  }
  // Reuse one curved, terrain-conforming mesh on this island. Painting it
  // with the river shader keeps the ground warnings visible through water.
  let lastCrossing,inlet
  function channel(q,amount){
   if(lastCrossing!==q){
    lastCrossing=q
    const [a,b]=q.spots,length=dist(a,b)/METRE
    const cols=Math.ceil((length+4)/.21),rows=20
    const positions=[],pens=[],indices=[],normal=[]
    const dx=(b.x-a.x)/METRE/length,dz=(b.y-a.y)/METRE/length
    for(let i=0;i<=cols;i++){
     const at=(length+4)*i/cols-2,f=bound(at/length,0,1)
     const centre=Postroad.course(q,f),offset=at-f*length
     for(let j=0;j<=rows;j++){
      const v=(j/rows-.5)*4
      const x=centre.x/METRE+offset*dx-v*dz,z=centre.y/METRE+offset*dz+v*dx
      const bank=1.23+.118*cos(f*6+.7)+.083*sin(f*13+v*.8)+.102*sin(j*.6+i*.343)
      positions.push(x,w.data.height(x,z)+.036,z)
      pens.push(Math.hypot(offset,v)-bank,1,0,0);normal.push(0,1,0)
      if(j<rows&&i<cols){
       const k=i*(rows+1)+j,n=k+rows+1
       indices.push(k,k+1,n,n,k+1,n+1)
      }
     }
    }
    const geometry=new THREE.BufferGeometry()
    for(const [name,data,dim] of [['position',positions,3],['normal',normal,3],['ink',pens,4]])
     geometry.setAttribute(name,new THREE.Float32BufferAttribute(data,dim))
    geometry.setIndex(indices)
    if(inlet){inlet.geometry.dispose();inlet.geometry=geometry}
    else{
     inlet=new THREE.Mesh(geometry,Paintbox.channel(w.uniform))
     inlet.renderOrder=2;w.scene.add(inlet)
    }
   }
   inlet.visible=true;inlet.material.uniforms.uChannel.value=amount
  }
  function place(state){
   for(const s of w.uniform.uWells.value)s.z=0
   w.uniform.uReflection.value.z=0
   w.uniform.uCourtLight.value.set(-100,-100,0,0)
   if(inlet)inlet.visible=false
   for(const m of pools.values())m.count=0
   if(!state.hero||modal==='viewer'||trial||lab||typeof Postroad==='undefined')return
   const motion=state.motion!==false,t=motion?state.time:0
   if(state.homecoming){
    const {t,short}=state.homecoming
    const z=state.z+2.01
    const r=Math.max(0,1-t/3.77)
    const dx=(short?2.24:5.01)*r*r
    const x=100+dx-.04
    const sign=Math.max(0,Math.min(1,(t-3.72)/.49))
    slime(t,x,z+r*(short?2:1.23),!sign,1.32)
    if(sign)draw('letter',envelopeAt,99.73-.17*sign,z+.71+.42*sign,.22-.11*sign+.31*sin(PI*sign),.85+.27*sign,.09-.53*sign)
    for(let i=0;i<5;i++){
     const h=Math.min(1,Math.max(0,(t-4.73-.24*i)/.87))
     const a=(i-2)*.77
     const k=(short?1.68:2.17)*h
     const where=z+.44+cos(a)*k
     draw('post',b=>envelope(b,0,0,0,1),100+sin(a)*k,where,.08+sin(h*PI)*1.03,.65*h,a*.54,t>7?0:.12*sin(h*PI),1,.42)
    }
    if(motion)for(let i=0;i<28;i++){
     const q=(t-6.01-i*.037)*.405
     if(q<=0||q>=1)continue
     const a=i*2.397
     const f=(1.05+q*3.28)*(short?.6:1)
     draw('bloom'+i%3,b=>b.orb(0,0,0,.14,.04,.076,['ffae42','fff19c','fffcef'][i%3]),100+sin(a)*f,z+cos(a)*f,.19+sin(q*PI)*(3.4+(i%5)/4),sin(q*PI)**.61,t*4+i,q*16)
    }
    return
   }
   if(state.city){
    Courtyard.place(draw,t,builders,motion)
    TownLife.place(draw,t,motion)
    if(Homecoming.picnicTime>=0)return
    const back=!!(profile.completed&16)
    // A discrete town cameo. This character never follows the player.
    const {x,z}=Homecoming.courier
    slime(t,x,z,!back,1.07,1,Homecoming.greeting())
    if(back)draw('letter',envelopeAt,x-.47,z+.38,.109,.62,-.39)
    return
   }
   if(ended())return
   const q=leg?.post18
   if(phase==='fight'&&leg?.active&&!trial&&!lab)FieldCraft.spring(draw,t,motion)
   if(!q||phase!=='fight')return
   FieldCraft.answer(draw,w,q,motion)
   if(!leg.active){
    const z=destination()
    const dx=leg.start.x-z.x,dz=leg.start.z-z.z,len=Math.hypot(dx,dz)
    if(len&&wave===1){
     const r=z.r*.62
     const p=walkmap.push(z.x+r*dx/len,z.z+r*dz/len)
     slime(t,p.x,p.z,true,.98,motion?Math.min(1,elapsedFight*3.8):1)
    }
    return
   }
   FieldCraft.lights(w,q,motion)
   if(Postwhale.active())WhaleSculpt.place(state,draw,t,envelope)
   if(!q.laid)return
   const appear=motion?Math.min(1,q.age*3.22):1
   const after=q.done?(motion?Math.max(0,q.age-q.finish):20):0
   // A delivered light or bell remains where the player last saw it.
   // A spent flower retracts. Completed errands have no activation ring.
   const scale=appear*(q.kind===0?Math.max(0,1-after*1.55):1-Math.min(.25,after*.48))
   const build=builders[q.kind]
   if(build&&scale){
    let heading=0
    if(q.boat){
     channel(q,scale)
     const [a,b]=[Postroad.course(q,q.lit-.03),Postroad.course(q,q.lit+.03)]
     heading=Math.atan2(a.y-b.y,b.x-a.x)
    }
    const pts=q.boat?[q.boat]:q.spots
    for(const p of pts){
     const x=p.x/METRE,z=p.y/METRE
     const drift=q.kind===1
     const tilt=drift?.063*sin(t*3.26):0
     const lift=drift?.15+.054*sin(t*3.3):.021
     draw('mark'+q.kind,build,x,z,lift,scale,drift?heading:.08,tilt,1,.62)
     FieldCraft.gesture(draw,w,q,p,x,z,lift,heading,scale,t,motion)
    }
    if(q.boat&&!q.done){
     const pt=q.spots[1]
     draw('landing',pin,pt.x/METRE,pt.y/METRE,.017,scale,-.05,0,1,.34)
    }
    if(q.kind===3&&q.coal&&!q.done){
     for(const seat of [1,2]){
      const who=seat===1?hero:Duet.actor()
      if(!(q.coal&seat)||!who||who.hp<=0)continue
      const a=w.players.carry(seat,t)
      if(!a)continue
      const {x,z,y}=a
      draw('fire',spark,x,z,y-w.data.height(x,z),scale*1.065,0,.094*sin(6.33*t),1+.077*sin(5.44*t))
      if(motion)for(let i=0;i<2;i++){
       const v=(t*1.64+.5*i)%1,s=x+.093*sin(6*v+3*i)
       draw('cinder',b=>b.orb(0,0,0,.048,.074,.049,'ffb22d',8,6),s,z,y-w.data.height(s,z)+.36+.58*v,Math.sin(v*PI))
      }
     }
    }
   }
   for(const m of mobs){
    if(m.hp<=0)continue
    const x=m.x/METRE,z=m.y/METRE
    if(m.cover18>elapsedFight)draw('shield',n=>n.ring(0,0,0,.588,.054,'fff5a1'),x,z,.65,.97)
    if(!m.post18)continue
    const h=[1.33,1.39,1.43,2,1.75][m.k]+.051*sin(t*6)
    const size=motion?Math.min(1,(q.age-m.post18.born)*5):1
    draw('warden'+q.c,n=>keeper(n,q.c),x,z,h,size*(m.post18.cast>0?1.16:1),.166*sin(t*3))
    FieldCraft.keeper(draw,w,q,m,h,size,t,motion)
   }
  }
  function pin(b){
   b.rod([0,0,0],[0,1.22,0],.047,wood)
   b.orb(0,1.21,0,.118,.118,.118,gold)
   b.ring(0,.146,0,.236,.066,cream)
   b.box(.252,1.028,0,.46,.235,.067,'f74a30')
   b.box(.252,.976,.045,.46,.057,.02,cream)
  }
  function envelopeAt(b){envelope(b,0,0,0,1,true)}
  return {place}
 }
 return {mount}
})()
