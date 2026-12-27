'use strict'
// Assemble a role and its active prop once. The three renderers (world, profile,
// and shadow) use the same vertices and the same hand contact solution.
const Tailor=(()=>{
 const T=THREE,PI=Math.PI,store=new Map(),stock=new Map(),wardrobes=new Map()
 const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
 const clamp=x=>Math.max(0,Math.min(1,x)),soft=x=>(x=clamp(x),x*x*(3-2*x))
 const turn=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'ZYX'))
 // Share the attribute layout between the WebGL portrait and Three.js.
 // Preserve the exporter's signed normals and eyelid offsets until the
 // vertex shader. All three streams have four-byte aligned strides.
 const streams=[
  {key:'surface',type:Float32Array,gl:'FLOAT',stride:6,fields:[['pos',0,3,0],['albedo',2,3,3]]},
  {key:'rig',type:Int8Array,gl:'BYTE',stride:4,fields:[['norm',1,3,0],['bone',3,1,3]]},
  {key:'detail',type:Int16Array,gl:'SHORT',stride:4,fields:[['wink',4,3,0],['finish',5,1,3]]}
 ]
 const linear=Float32Array.from({length:256},(_,j)=>Math.pow(j/255,2.2))
 function kit(name){
  if(stock.has(name))return stock.get(name)
  const piece=Wardrobe[name],v=Knight.decode(piece.v,Uint8Array)
  const part={count:piece.count,finish:piece.finish,v:new DataView(v.buffer,v.byteOffset,v.byteLength),
   delta:piece.wink&&Knight.decode(piece.wink,Int16Array),i:Knight.decode(piece.i,Uint16Array)}
  stock.set(name,part)
  return part
 }
 function pieces(role,name){
  const id=name||role+'-bare'
  if(store.has(id))return store.get(id)
  const kits=name?[kit(role),kit(name)]:[kit(role)]
  if(name&&role==='knight'&&name!=='buckler')kits.push(kit('shield'))
  const count=kits.reduce((s,k)=>s+k.count,0)
  // 0xffff is reserved for primitive restart in WebGL 2.
  const Index=count<=65535?Uint16Array:Uint32Array
  const raw={i:new Index(kits.reduce((s,k)=>s+k.i.length,0))}
  for(const s of streams)raw[s.key]=new s.type(count*s.stride)
  const {surface,rig,detail}=raw
  let vo=0,io=0
  for(const {v,i,count,delta,finish} of kits){
   let at=0
   for(let j=0;j<count;j++){
    const src=j*13,dst=vo+j,group=v.getUint8(src+12)
    for(let k=0;k<3;k++){
     surface[dst*6+k]=v.getInt16(src+k*2,true)/8192
     surface[dst*6+3+k]=linear[v.getUint8(src+9+k)]
     rig[dst*4+k]=v.getInt8(src+6+k)
     if(group===21&&delta)detail[dst*4+k]=delta[at++]
    }
    rig[dst*4+3]=group
   }
   let start=0
   for(const [end,coat] of finish||[]){
    for(let j=start;j<end;j++)detail[(vo+j)*4+3]=coat
    start=end
   }
   for(let j=0;j<i.length;j++)raw.i[io+j]=i[j]+vo
   vo+=count;io+=i.length
  }
  store.set(id,raw)
  return raw
 }
 function geometry(role,name){
  const key=name||role+'-bare'
  if(wardrobes.has(key))return wardrobes.get(key)
  const data=pieces(role,name),g=new T.BufferGeometry()
  for(const {key,stride,fields} of streams){
   const buffer=new T.InterleavedBuffer(data[key],stride)
   for(const [name,,size,offset] of fields)g.setAttribute(name,new T.InterleavedBufferAttribute(buffer,size,offset,false))
  }
  g.setAttribute('position',g.getAttribute('pos'));g.setIndex(new T.BufferAttribute(data.i,1))
  wardrobes.set(key,g)
  return g
 }
 model.moves.C08.name='前滾閃避'
 const hitFrames={A03:3,A04:3,A05:4,D01:6,D04:4,D06:3,D07:4,D08:9,E01:5,E02:7,E03:5,E07:12,E08:13}
 const yawTable=['E','SE','S','SW','W','NW','N','NE']
 // The new neutral drawing is the one common space of the head, torso
 // and badge. Pivot at each hero's own neck when the camera is looking down.
 const contacts={}
 for(const [role,[joint,emblem]] of Object.entries({
  knight:[[305,464,0],[305,605,118]],warrior:[[326,400,11],[328,543,88]],
  mage:[[315,427,9],[317,466,99]],ranger:[[342,411,5],[347,445,93]],
  assassin:[[308,364,21],[309,416,113]]
 })){
  const {plan:[cx,,,base,px],stand}=Gallery[role]
  function pin([u,v,d],b){
   return vec(d,u-cx,base-v).multiplyScalar(1/px)
    .sub(vec().fromArray(stand,8*b)).applyQuaternion(new T.Quaternion().fromArray(stand,8*b+4).invert())
  }
  contacts[role]={chin:pin(joint,0),collar:pin(joint,1),badge:pin(emblem,1)}
 }
 const limits=new Map(),up=vec(),inverse=new T.Quaternion()
 function low(kitName,bone,rot,patch){
  const tag=kitName+'_'+bone
  let hull=limits.get(tag)
  if(!hull){
   const raw=Wardrobe[kitName]?.support?.[bone]
   if(!raw)return null
   hull=Float32Array.from(Knight.decode(raw,Int16Array),n=>n/8192)
   limits.set(tag,hull)
  }
  const {x,y,z}=up.set(0,0,1).applyQuaternion(inverse.copy(rot).invert())
  let at=0,min=Infinity
  for(let j=0;j<hull.length;j+=3){
   const dot=hull[j]*x+hull[j+1]*y+hull[j+2]*z
   if(dot<min){min=dot;at=j}
  }
  if(!patch)return vec().fromArray(hull,at).applyQuaternion(rot)
  // A contact shadow follows the lowest part of the outsole. Average a
  // shallow band to avoid jumping from heel to toe on an almost level boot.
  // Preserve the exact support height used by the animation and snow prints.
  let px=0,py=0,pz=0,weight=0
  for(let j=0;j<hull.length;j+=3){
   const u=hull[j],v=hull[j+1],w=hull[j+2]
   const t=1-(u*x+v*y+w*z-min)/.072
   if(t<=0)continue
   const a=t*t
   px+=u*a;py+=v*a;pz+=w*a;weight+=a
  }
  patch.set(px/weight,py/weight,pz/weight).applyQuaternion(rot)
  patch.z=min
  return patch
 }
 // Share the two-link solve with the quiet scenes. The cloth and feet stay
 // on the original clip, with each character's own neck and shoulder pivots.
 function elbows(role,p,q,put,local){
  return function arm(left,hand,handQ,poleZ=-.866){
   const j=left?7:15,start=p(j+4),diff=hand.clone().sub(start),length=diff.length()
   const dir=diff.clone().normalize()
   // A pole offset keeps elbows outside the silhouette through a cross-body swing.
   const pole=vec(-.369,left?.729:-.729,poleZ).applyQuaternion(local)
   pole.addScaledVector(dir,-dir.dot(pole)).normalize()
   const half=Math.sqrt(Math.max(.001,.385*.385-.25*length*length))
   const elbow=start.clone().lerp(hand,.5).addScaledVector(pole,half)
   const chain=(n,b,c)=>{
    const delta=c.clone().sub(b),z=delta.length()
    put(n,b,new T.Quaternion().setFromUnitVectors(vec(0,0,1),delta.normalize()),Math.max(.22,z/.36))
   }
   chain(j,start,elbow);chain(j+1,elbow,hand)
   put(j+2,elbow);put(j+3,hand,role==='knight'?handQ:q(j+1))
  }
 }
 function leisure(src,role,{offer=0,tuck=0,nod=0,glance=0,smile=0,lean=0}){
  const a=src.slice()
  const p=j=>vec().fromArray(a,j*8),q=j=>new T.Quaternion().fromArray(a,j*8+4)
  const put=(j,v,r,l=1)=>{v.toArray(a,j*8);a[j*8+3]=l;r?.toArray(a,j*8+4)}
  const front=turn(0,0,-PI/2)
  const shift=vec(-.04*lean,-.102*lean,-.04*lean)
  for(const j of [0,1,11,19])put(j,p(j).add(shift),q(j),a[j*8+3])
  const chin=contacts[role].chin,head=q(0),neck=p(0).add(chin.clone().applyQuaternion(head))
  head.multiply(turn(.069*glance,.11+.224*nod,.39*glance))
  put(0,neck.sub(chin.clone().applyQuaternion(head)),head)
  const arm=elbows(role,p,q,put,front)
  for(const side of [1,-1]){
   const left=side>0,carry=left?0:offer,cradle=left?0:tuck
   const at=p(left?11:19)
   const grip=at.add(vec(side*(.109+.14*carry+.019*lean),-.217-.464*carry-.117*cradle,-.627+.756*carry+.119*cradle))
   arm(left,grip,front.clone().multiply(turn(0,1.19-1.53*carry,side*.184)))
  }
  if(role!=='knight'){
   a[192]=Math.max(a[192],smile)
   a[193]=0
  }
  return a
 }
 function fit(src,id,dir,time,role,name,tipOut,spellId){

  const a=new Float32Array(196);a.set(src)
  const p=j=>vec().fromArray(a,j*8)
  const q=j=>new T.Quaternion().fromArray(a,j*8+4)
  const put=(j,v,r,l=1)=>{v.toArray(a,j*8);a[j*8+3]=l;r?.toArray(a,j*8+4)}
  const t=time,m=model.moves[id],u=t/(m.n-1),swing=Math.sin(PI*clamp(u)),clock=t*2*PI/m.n
  const hit=hitFrames[id],f=hit===undefined?0:t-hit,focus=hit===undefined?0:soft(t/Math.max(1,hit-1))*soft((m.n-t-1)/(m.n-1-hit))
  const wind=hit===undefined?0:soft((t+.88)/Math.max(1,hit-1))*soft(-f/1.86)
  const strike=hit===undefined?0:soft((f+1.92)/1.92)*soft((m.n-t-1)/Math.max(1,m.n-2-hit))
  const seq=hit===undefined?0:soft((f+2.136)/3.406)
  const hold=id==='D02'||id==='E04'?soft(u):id==='D03'||id==='E05'?1:id==='D05'||id==='E06'||id==='D04'?1-soft(t/3.6):0
  const guard=id==='B01'?soft(u):id==='B04'?1-soft(u):['B02','B03'].includes(id)?1:0
  const cheer=id==='A08'||id==='G06'?soft(t/7.5)*soft((m.n-t)/4):0
  const rest=['B06','B05','H02','A01','H04'].includes(id),step=id==='A02'||id==='C01'||id==='C05'?Math.sin(clock):0
  const breath=rest?Math.sin(clock):0,falls=['A07','F05','F06','F08'].includes(id)
  const recovering=['F06','F08'].includes(id)
  const down=falls?soft(recovering?1.41-1.84*u:1.83*u-.384):0
  const h=hit===undefined?0:1
  const floor=.007-a[189]*3.43/(256*.79)
  // Refit shoulder sockets around each character's collar.
  if(role!=='knight'){
   const rise=({mage:.103,ranger:.136,warrior:.143,assassin:.031})[role]*(1-down)
   for(const j of [11,19]){
    const shoulder=p(j).add(vec(0,j===11?.029:-.029,rise).applyQuaternion(q(1)))
    put(j,shoulder,q(j));put(j-4,shoulder,q(j-4),a[(j-4)*8+3])
   }
  }
  const yaw=-yawTable.indexOf(dir)*PI/4
  const mirror=spellId==='G27'&&id==='E02'&&role==='assassin'
  // Drive the line of action from both planted hips. Adjust source hands,
  // sockets and grips together, then solve the limbs against the same
  // boot contacts below. Never change the arc, release key or world root.
  const gait=id==='C01'?.52:id==='A02'?1:0
  const cut=hit!==undefined&&['A04','A05','A03','D01','D04','D06','D07','E01','E02','E03'].includes(id)
  const checking=id==='B03'||id==='D07'
  const brace=checking?soft(1-t/3.65):0
  if(!mirror&&(gait||cut||guard||hold||brace)){
   const heading=turn(0,0,yaw)
   const side=id==='A05'?-1:1,load=cut?wind:0,release=cut?strike:0
   const run=gait,heel=run*Math.cos(clock*2-.4)
   const lag=hit===undefined?0:Math.exp(-.69*(f-1.17)*(f-1.17))*swing
   let roll=0,lean=0,twist=0,reach=0,dip=0
   switch(role){
    case 'knight':
     lean=.071*run+.095*guard+.115*load+.041*hold-.16*brace
     twist=.055*step+side*(.168*load-.105*release)+.103*guard
     reach=.066*load+.093*release+.043*guard-.067*brace
     dip=.019*heel+.075*load+.071*guard+.045*brace
     a[168]+=4.88*heel-6*lag
     a[174]+=.146*step-.278*side*lag
     break
    case 'warrior':
     lean=.135*run+.17*load+.117*release+.076*hold
     twist=.098*step+side*(.393*load-.223*release)
     roll=.069*step+side*(.139*load-.077*lag)
     dip=.031*heel+.191*load+.08*hold+.123*lag
     reach=-.083*load+.142*release+.04*run
     break
    case 'mage':
     roll=-.063*step-.087*load+.067*lag
     lean=.028*run-.1*load+.076*release
     twist=.06*step+.157*load-.116*release
     dip=.018*heel-.026*load+.061*lag
     a[173]-=.48*gait+.69*lag
     break
    case 'ranger':
     // The draw opens both shoulders, recoil starts just after release.
     lean=.088*run-.028*load-.075*lag
     twist=.124*step+.134*load+.051*hold
     reach=.057*run-.106*lag
     dip=.035*heel+.047*load+.059*hold
     break
    case 'assassin':
     lean=.17*run+.163*load+.191*release+.104*hold
     roll=.09*step+side*(.086*load-.127*release)
     twist=.148*step+side*(.247*load-.237*release)
     reach=.104*run+.118*release
     dip=.081*run+.162*load+.105*release+.111*hold
     a[173]-=.62*gait+.66*lag
     a[174]+=.281*side*lag
   }
   const hip=p(5).lerp(p(13),.5)
   const bias=vec(reach,0,-dip).applyQuaternion(heading)
   const axis=heading.clone().multiply(turn(roll,lean,twist)).multiply(heading.clone().invert())
   for(const j of [0,1,2,3,5,7,8,9,10,11,13,15,16,17,18,19]){
    const point=p(j).sub(hip).applyQuaternion(axis).add(hip).add(bias)
    const rot=q(j).premultiply(axis)
    if(!j)rot.multiply(turn(-roll*.71,-lean*.78,-twist*.64))
    put(j,point,rot,a[8*j+3])
   }
   for(const j of [6,14])put(j,p(j).addScaledVector(bias,.45),q(j),a[j*8+3])
  }
  const coil=mirror?soft(t/5)*soft((m.n-1-t)/4):0
  const first=mirror?soft((t-5.5)/3.07):0,second=mirror?soft((t-10.03)/2.76):0
  if(coil){
   // Compress over the lead leg, keeping the soles on the source animation.
   // Both the live figure and the mirrored follow-through use these sockets.
   const lean=turn(0,0,yaw),twist=(-.33+.58*first-.5*second)*coil
   const dip=coil*(.236-.103*first+.079*second)
   const shift=vec((.119+.133*first)*coil,0,-dip).applyQuaternion(lean)
   const rotation=lean.clone().multiply(turn(0,.275*coil,twist)).multiply(lean.clone().invert())
   const hip=p(5).lerp(p(13),.5)
   for(const j of [0,1,5,11,13,19]){
    const v=p(j).sub(hip).applyQuaternion(rotation).add(hip).add(shift)
    put(j,v,q(j).premultiply(rotation),a[j*8+3])
   }
   for(const j of [6,14])put(j,p(j).addScaledVector(shift,.45),q(j))
   a[168]+=coil*7.3;a[169]+=twist*14
  }
  const actual=p(11).add(p(19)).multiplyScalar(.5),chest=q(1)
  const facing=vec(1,0,0).applyQuaternion(chest)
  const spin=id==='D08',azimuth=Math.atan2(facing.y,facing.x)
  const twist=Math.atan2(Math.sin(yaw-azimuth),Math.cos(yaw-azimuth))
  const local=turn(0,0,azimuth+twist*(spin?0:.086+.68*focus+.61*hold))
  const orient=(x=0,y=0,z=0)=>local.clone().multiply(turn(x,y,z))
  const pos=(x,y,z)=>vec(x,y,z).applyQuaternion(local).add(actual)
  const offset=(v,r,x,y=0,z=0)=>vec(x,y,z).applyQuaternion(r).add(v)
  const arm=elbows(role,p,q,put,local)
  // Keep each original footfall, widening the planted stance only when still.
  const moving=id==='A02'||['C01','C02','C03','C05','C06','C07','C08'].includes(id)
  const width=({warrior:.225,mage:.065,ranger:.187,assassin:.16,knight:.15})[role]*(moving?.22:1)*(1-down)
  for(const side of [-1,1]){
   const foot=side>0?4:12
   const angle=width*side
   const delta=vec(role==='ranger'?angle*.47:0,angle,0).applyQuaternion(local)
   const ankle=p(foot).add(delta),knee=p(foot+2).addScaledVector(delta,.568)
   const boot=q(foot).multiply(turn(0,0,angle*.756))
   const rise=Math.max(0,floor-ankle.z-low(role,foot,boot).z)
   knee.z+=rise*.47;ankle.z+=rise
   const leg=(j,b,c)=>{
    const d=c.clone().sub(b),ln=d.length()
    put(j,b,new T.Quaternion().setFromUnitVectors(vec(0,0,1),d.normalize()),Math.max(.16,ln/(role==='knight'?.36:.379)))
   }
   leg(foot+1,p(foot+1),knee);leg(foot+2,knee,ankle)
   put(foot,ankle,boot)
  }
  if(role!=='knight'){ 
   // A lifted chin and an off-axis head tilt keep faces readable in a 38° view.
   const tilt={warrior:.043,mage:-.102,ranger:.078,assassin:-.06}[role]
   const rise=.019+(role==='mage'?.126:role==='ranger'?.078:.023)-.04*focus
   const lift=({mage:.121,ranger:.157,warrior:.109,assassin:.02})[role]
   put(0,p(0).add(vec(0,0,lift+.022*breath)),q(0).multiply(turn(tilt*(1-focus-down)+.026*breath,-rise*(1-down),.028*step)))
   const {chin,collar}=contacts[role]
   const target=p(1).add(collar.clone().applyQuaternion(chest)).sub(chin.clone().applyQuaternion(q(0)))
   put(0,p(0).lerp(target,role==='mage'?.922:.677),q(0))
   const wince=id==='A06'||id==='F01'?1-soft(u):id==='H07'?swing:0
   a[192]=clamp(Math.max(down,wince,rest?soft(1-Math.abs(t-m.n*(role==='ranger'?.31:.68))/2.2):0,cheer*.86))
   a[193]=Math.max(focus,.79*hold,guard*.5,wince)
  }
  const right=p(18),left=p(10),sword=q(3)
  let tip=1.438,socket=3,near=.26
  // For a fall the original palms and grips follow the floor, through to revival.
  if(name==='sword'){
   if(rest||id==='A08')put(0,p(0),q(0).multiply(turn(-.036*breath,-.04,.137)))
   if(rest){
    const idle=pos(.333+.049*breath,-.817,-.227+.039*breath)
    const grip=orient(.068,-.791-.041*breath,-1.49)
    arm(false,idle,grip);put(3,idle,grip)
    const other=pos(.562,.749,-.192-.043*breath),shield=orient(.133,-.1,-.017)
    arm(true,other,shield);put(2,offset(other,shield,.142),shield)
   }
  }else if(name==='lance'){
   const thrust=focus*seq,prop=orient(.08,-.789+.612*thrust-.088*hold,-1.031+.865*focus+.966*hold)
   const grip=pos(.362+.428*thrust-.185*wind,-.824+.392*thrust,-.31+.121*thrust+.123*step)
   grip.lerp(right,down);prop.slerp(sword,down)
   arm(false,grip,prop);put(3,grip,prop);tip=2.187;near=.455
  }else if(name==='buckler'){
   put(3,right,q(3));socket=2;tip=.208;near=0
   const point=pos(.694+.283*strike,.396-.19*focus,-.061+.141*wind)
   point.lerp(left,Math.max(down,guard))
   const r=orient(.066+seq*focus*2.2,.101-.388*wind,.188-.48*focus)
   arm(true,point,r);put(2,offset(point,r,.149),r)
  }else if(role==='ranger'){
   const small=name==='shortbow',cross=name==='crossbow'
   const power=clamp(Math.max(hold,soft((t+1)/Math.max(1,hit||3))*soft((.84-f)/.96)*h))
   const mend=spellId==='G08'&&id==='E03'
   const pull=mend?0:cross?.18*power:(small?.451:.685)*power
   const recoil=hit===undefined?0:Math.exp(-2*(f-.714)*(f-.714))
   // Elevate the bow and nock together during the one skyward draw.
   const loft=spellId==='G24'&&id==='E02'?focus:0
   const lift=.137*focus+.056*breath+.044*step-.083*recoil+.246*loft
   const aim=mend?.22*focus:Math.max(focus,hold),restAngle=1-aim
   const r=orient(cross?.157:+.054*restAngle-.025+.023*breath, (cross?.274:.821)*restAngle-.143*recoil-.487*cheer-.68*loft,(cross?.618:1.365)*restAngle-.02*focus)
   const hand=pos(.767+.14*aim-.091*recoil-.105*guard,(cross?.38:.569)+.272*restAngle-(cross?.293:.418)*aim-.19*guard,-.144+lift-.121*restAngle+.117*guard+.261*cheer)
   hand.lerp(left,down)
   let tail=cross?offset(hand,r,-.407,0,.151):small?offset(hand,r,-.455-pull,-.079,.081):offset(hand,r,-.211-pull,-.249,.075)
   const palm=cross?offset(hand,r,-.448,-.121,-.043):offset(tail,r,0,-.147-.11*recoil)
   if(!cross)palm.lerp(pos(.376,-.622,-.31+.163*step),1-aim)
   if(mend)palm.lerp(pos(.661,-.24,.174+.058*seq),focus)
   palm.lerp(right,down)
   arm(true,hand,r);arm(false,palm,r,-.364)
   put(2,hand,r);put(3,tail,r)
   a[194]=cross?.424+pull:pull
   a[195]=mend?0:clamp(Math.max(hold,h&&f<.05?soft((t+.271)/1.823):0)-down)
   tip=1.224;near=.48
  }else if(role==='warrior'&&name==='maul'){
   const heave=clamp(wind+hold+.748*cheer)
   const r=orient(.19,-.316-.929*heave+.886*strike-.056*breath,-1.739+1.469*focus+.372*guard+.035*step)
   const hand=pos(.742+.051*strike-.269*heave,.219-.317*focus,-.307+.594*heave+.044*breath-.066*strike)
   hand.lerp(right,down);r.slerp(sword,down)
   const other=offset(hand,r,.47);other.lerp(left,down)
   arm(true,hand,r);arm(false,other,r,-.671);put(3,hand,r)
   tip=1.476;near=.82
  }else if(role==='warrior'&&name==='fist'){
   for(const l of [true,false]){
    const s=l?1:-1,advance=(id==='A05')===l?strike:Math.max(0,focus*.56-wind)
    const hand=pos(.413+.518*advance+.219*guard,s*(.591-.255*advance-.183*guard),-.134+.17*guard+.142*advance+.194*wind+.114*step*s+.48*cheer)
    hand.lerp(l?left:right,down)
    const r=orient(.14*s,-.409+.461*advance-.52*cheer,-.228*s)
    arm(l,hand,r);put(l?2:3,hand,r)
   }
   socket=id==='A05'?2:3;tip=.437;near=.043
  }else if(role==='mage'){
   const book=name==='codex',orb=name==='orb',float=.046*Math.sin(clock+.74)
   const gesture=focus*seq,swish=soft((f+1.65)/2.2)*focus
   const summon=id==='E02'&&spellId==='G06'?focus:0
   const pointDown=spellId==='G02'?.68:spellId==='G11'?.92:spellId==='G12'?1:0
   const lower=id==='E02'?pointDown*focus*seq:0
   const high=Math.max(hold,wind,cheer,summon*.68)
   const r=book?orient(.078,.439-.232*gesture,.32+.064*breath):orb?orient(.31+clock,-1.33+.992*gesture-.163*high,-.05):orient(-.184*(1-focus),-1.111+1.026*swish-.307*high+.07*step-.708*summon+.58*lower,-1.759+1.732*focus)
   const hand=book?pos(.693+.16*gesture,-.233,-.202+float+.236*high):
    pos(.418+.49*gesture-.156*high+.297*summon,-.951+.55*gesture-.21*summon,-.258+.454*high+.331*gesture+float+.088*step-.228*lower)
   const other=book?offset(hand,r,.153,.387,-.043):pos(.387+.35*gesture+.179*guard,.557+.136*wind-.115*gesture,-.381+.41*gesture+.439*guard+.063*breath+.633*cheer)
   hand.lerp(right,down);other.lerp(left,down)
   arm(true,other,r);arm(false,hand,r);put(3,hand,r)
   put(2,other,r);tip=book?.61:orb?.733:.99;near=book?.02:orb?.118:.457
  }else{
   // Alternating slashes use the source lead hand. The second grip closes the
   // cross cut half a beat later and unwinds with the torso during the spin.
   const two=name==='daggers'||name==='stars'
   const lift=name==='axe'?.668:name==='crescent'?.566:.39
   const action=Math.max(focus,hold,down,cheer,spin?1:0)+.06
   const hand=pos(.39-.17*step,-.761,-.298+.101*step+.032*breath).lerp(right,clamp(action))
   const r=orient(.064,-lift+.049*breath+.073*step,name==='axe'?-1.478:-1.818).slerp(sword,clamp(action))
   if(name==='axe')r.multiply(turn(-1.334+1.528*focus+.88*hold+.74*down))
   if(spellId==='G07'&&id==='E03'&&role==='warrior'){
    // Draw the weapon against the back shoulder to brace inside the ward.
    hand.lerp(pos(.027,-.79,.09),focus)
    r.slerp(orient(-.33,-1.28,-2.58),focus)
   }
   if(name==='daggers')r.multiply(turn(-.215))
   if(mirror){
    const lead=first-.83*second
    hand.lerp(pos(-.35+1.084*lead,-.71+.41*lead,.095-.26*lead),coil)
    r.slerp(orient(-.37,.33-.51*first,-2.46+3.15*lead),coil)
   }
   arm(false,hand,r);put(3,hand,r)
   const back=two?soft((f+.38)/2.281)*focus:0
   const hand2=pos(.446+.424*back+.177*guard+.139*step,.609-.56*back-.19*guard,-.31+.248*back+.308*guard+.121*wind-.092*step).lerp(left,down)
   const nr=orient(-.16,-.399+.69*back,1.38-2.159*back)
   if(spellId==='G07'&&id==='E03'&&role==='warrior')hand2.lerp(pos(.818,.44,.041),focus)
   if(mirror){
    hand2.lerp(pos(.47-.93*first+1.18*second,.55+.09*first-.39*second,.25*first-.24-.19*second),coil)
    nr.slerp(orient(.22,-.26+.44*second,.68+1.86*first-3.29*second),coil)
   }
   arm(true,hand2,nr);put(2,hand2,nr)
   tip=name==='stars'?.384:two?.736:name==='axe'?1.33:1.48
  }
  // Correct contacts at the wrist before projecting markers. Prefer a modest
  // turn over vertical travel so a long prop remains solidly in the palm.
  function settle(b,shape){
   const r=q(b),v=p(b),old=low(shape,b,r)
   if(!old||v.z+old.z>=floor)return
   const rot=new T.Quaternion(),axis=vec(old.y,-old.x,0)
   if(b===3&&name!=='longbow'&&axis.length()>.145){
    const amount=Math.asin(Math.min(1,Math.max(-1,(floor-v.z)/old.length())))-Math.asin(old.z/old.length())
    rot.setFromAxisAngle(axis.normalize(),Math.min(.92,Math.max(0,amount)))
    r.premultiply(rot)
   }
   const push=vec(0,0,Math.max(0,floor-v.z-low(shape,b,r).z))
   const relocate=u=>u.sub(v).applyQuaternion(rot).add(v).add(push)
   put(b,v.clone().add(push),r)
   const other=name==='maul'||name==='codex'||role==='ranger'
   if(b===2&&role==='ranger')put(3,relocate(p(3)),q(3).premultiply(rot))
   if(b===2||other)arm(true,relocate(p(10)),r)
   if(b===3||other)arm(false,relocate(p(18)),r)
  }
  if(role==='knight'&&id!=='C08'){
   // The shield leads the sword by a fraction on wind-up. Only a real
   // guard action gets the forward knock at the rim.
   const guardBeat=.25*brace+.15*guard+.13*wind+.146*gait
   if(guardBeat){
    const move=vec(guardBeat,guardBeat*.34,.27*guardBeat).applyQuaternion(turn(0,0,yaw))
    arm(true,p(10).add(move),q(2))
    put(2,p(2).add(move),q(2))
   }
  }
  if(role==='knight'&&name!=='buckler')settle(2,'shield')
  else settle(2,name)
  settle(3,name)
  // The primary standby for every class is the pose used to sculpt the model.
  // Turn the figure about its own soles before applying breath and eye motion.
  if(id==='A01'&&name===Gallery[role].kit){
   a.set(Gallery[role].bind.slice(0,168))
   const heading=turn(0,0,yaw),bob=.023*breath
   for(let b=0;b<=20;b++){
    const pt=p(b).applyQuaternion(heading),r=q(b).premultiply(heading)
    if(b===0){
     pt.z+=bob*1.32
     r.multiply(turn(bob*.75,-bob*.7,bob*.49))
    }else if(b<4||b>=7&&b<12||b>=15)pt.z+=bob
    put(b,pt,r,a[8*b+3])
   }
   a[168]=breath*2.2
   a[169]=0;a[170]=0;a[172]=0;a[173]=clock
   a.fill(0,189,192)
   a[194]=a[195]=0
  }
  if(id==='C08'){
   // Fold the limbs and roll over the leading shoulder. Work in travelling
   // coordinates: the hips, chin and grips have different centres of rotation.
   const k=soft(t/2.36)*soft((8.55-t)/2.12),r=clamp((t-.23)/7.58)
   // A tucked assassin rolls through faster, a heavy axe or hat opens
   // earlier. All end on the same frame and travel the same distance.
   const tuck=({knight:.446,warrior:.37,mage:.318,ranger:.424,assassin:.574})[role]
   const theta=2*PI*r-tuck*Math.sin(2*PI*r)
   const heading=turn(0,0,yaw)
   const trip=(x,y,z)=>vec(x,y,z).applyQuaternion(heading)
   const across=(x,y,z)=>heading.clone().multiply(turn(x,y,z))
   const place=(j,pt,rot)=>put(j,p(j).lerp(pt,k),q(j).slerp(rot,k))
   const torso=across(.14,.43,-.19),hip=trip(-.329,0,.82)
   const bow=across(-.49,1.135,.306)
   const {chin,collar}=contacts[role]
   const centre=hip.clone().add(collar.clone().applyQuaternion(torso))
    .sub(chin.clone().applyQuaternion(bow))
   place(1,hip,torso);place(0,centre,bow)
   const shoulder=(side)=>offset(hip,torso,.037,.452*side,role==='knight'?.563:.653)
   for(const side of [-1,1]){
    const foot=side>0?4:12
    const thigh=p(foot+1).lerp(trip(-.245,.241*side,.78),k)
    const knee=p(foot+2).lerp(trip(.118,.322*side,.893+side*.065),k)
    const ankle=p(foot).lerp(trip(.163,.354*side,.508+side*.065),k)
    const sh=side>0?11:19
    place(sh,shoulder(side),torso)
    const leg=(j,b,c)=>{
     const d=c.clone().sub(b),len=d.length()
     put(j,b,new T.Quaternion().setFromUnitVectors(vec(0,0,1),d.normalize()),Math.max(.16,len/(role==='knight'?.36:.379)))
    }
    leg(foot+1,thigh,knee);leg(foot+2,knee,ankle)
    put(foot,ankle,q(foot).slerp(across(0,-.272,.236*side),k))
   }
   const maul=name==='maul',book=name==='codex',archer=role==='ranger'
   const leftHand=maul||book?trip(.385,.228,1.024):trip(.301,.566,.936)
   const rightHand=maul||book?trip(.385,-.248,1.024):trip(.261,-.624,1.032)
   const off=archer?across(name==='crossbow'?0:1.504,-.025,.147):across(0,.014,1.54)
   const primary=maul?across(0,0,-PI/2):book?across(.24,.05,.04):across(name==='axe'?-1.5:.057,0,-1.49)
   const shield=role==='knight'
   place(2,shield?offset(leftHand,off,.149):leftHand,off)
   if(archer)place(3,offset(leftHand,off,-.236),off)
   else place(3,maul?leftHand:rightHand,primary)
   arm(true,p(10).lerp(leftHand,k),q(2))
   arm(false,p(18).lerp(rightHand,k),q(3))
   const bank=({knight:.19,warrior:-.198,mage:-.132,ranger:.29,assassin:.37})[role]
   const tilt=heading.clone().multiply(turn(bank*k,theta,0)).multiply(heading.clone().invert())
   const centreLine=vec(0,0,1.34)
   for(let j=0;j<20;j++){
    const v=p(j).sub(centreLine).applyQuaternion(tilt).add(centreLine)
    put(j,v,q(j).premultiply(tilt),a[8*j+3])
   }
   // Evaluate the nearest point of the actual boot, headgear and props.
   // A different kit can have a longer silhouette, especially the mage's hat.
   let clearance=Infinity
   for(const j of [0,1,2,3,4,12]){
    const shape=j===2&&shield&&name!=='buckler'?'shield':j===2||j===3?name:role
    const contact=low(shape,j,q(j))
    if(contact)clearance=Math.min(clearance,p(j).z+contact.z)
   }
   for(const j of [6,9,10,14,17,18])clearance=Math.min(clearance,p(j).z-.158)
   const rise=Math.max(floor-clearance,-.54*k)+.034*k
   for(let j=0;j<20;j++)a[j*8+2]+=rise
   a[168]-=24*k;a[172]*=1-k*.753;a[192]=k;a[195]*=1-k
  }
  // Convert animated sockets into the original projection used by overlays.
  function project(j,pt){
   a[j]=256+pt.x*256/3.43
   a[j+1]=352-(pt.y*.57735027+pt.z*.81649658)*256/3.43
  }
  const endpoint=offset(p(socket),q(socket),tip)
  if(tipOut)tipOut.set(endpoint.x,endpoint.z,-endpoint.y)
  project(177,endpoint)
  project(179,offset(p(socket),q(socket),near))
  project(181,offset(p(2),q(2),.15))
  project(183,p(1).add(contacts[role].badge.clone().applyQuaternion(q(1))))
  for(const [j,b] of [[185,4],[187,12]]){
   const pt=offset(p(b),q(b),.062);pt.z=p(b).z+low(role,b,q(b)).z
   project(j,pt)
  }
  return a
 }
 return {streams,pieces,geometry,fit,leisure,sole:low,retire(){for(const g of wardrobes.values())g.dispose()}}
})()
