'use strict'
// Three scales of planting: a legible canopy silhouette, intermediate
// brush strokes of leaves, and small blooms at the edge of the path.
const Botany=(()=>{
 const {Form,transform,V,tint,rgb,mix}=Sculpt
 const TAU=2*Math.PI,cos=Math.cos,sin=Math.sin
 const palette=[
  {trunk:'8a502d',top:'a4d445',leaf:'4aa239',under:'185947',grass:'83a332',tuft:'b9c94a',flowers:['ffad00','fff7d8','ffd12c','ff7761']},
  {trunk:'c4894b',top:'aadc43',leaf:'49b553',under:'207957',grass:'a8ce54',tuft:'68c65b',flowers:['ff5248','ff8350','fff0c6','ffc134']},
  {trunk:'514066',top:'36d8c6',leaf:'32a7b7',under:'284779',grass:'437779',tuft:'36bbb0',flowers:['fe83b0','70ffff','ffcb73','cabcff']},
  {trunk:'72514c',top:'a1dbc7',leaf:'398a96',under:'1d567c',grass:'dcfbff',tuft:'8dc3ca',flowers:['beefff','cfe6ff','ff4763','a497ff']},
  {trunk:'956243',top:'ffe36e',leaf:'f8ad44',under:'c45842',grass:'94ce9d',tuft:'94d88b',flowers:['fff4c1','ff9b8b','ffdf72','c2a1ff']}
 ]
 function limb(b,x,y,z,a,len,r,pal){
  const bend=b.rand(-.18,.23),dx=cos(a)*len,dz=sin(a)*len
  b.tube([[x,y,z],[x+dx*.35,y+len*.31,z+dz*.35],[x+dx*.79,y+len*.54,z+dz*.79],[x+dx,y+len*(.9+bend),z+dz]],[r,r*.82,r*.46,.032],pal.trunk,9,0,1,.13)
 }
 // A soft crown and its overlapping lobes share a local ellipsoid.
 // Trace out along that volume to seat the leaves and fruit, including
 // the smaller clumps on the far side. No billboards or extra batches.
 function leafCap(b,x,y,z,r,c,pal,large,fruitAngle){
  const sy=b.rand(.697,.888),sz=b.rand(.912,1.128),wind=large?.078:.041
  const lower=mix(pal.under,pal.leaf,.252),light=mix(c,pal.top,.096)
  const lobes=[]
  const lobe=(dx,dy,dz,s,col)=>{
   lobes.push([dx,dy,dz,s])
   const top=tint(col,1.042)
   b.orb(x+r*dx,y+r*dy*sy,z+r*dz*sz,r*s,r*s*sy,r*s*sz,(u,v,w,m)=>{
    const up=Math.max(0,Math.min(1,.521+.56*v+.147*u-.112*w+(m-1)*.43))
    const color=mix(lower,top,up)
    return tint(color,.837+.189*up+.083*dy)
   },s===1?(large?13:9):(large?8:7),s===1?(large?8:6):5,large?.062:.083,wind,.959)
  }
  lobe(0,0,0,1,light)
  const n=large?4:3,turn=b.rand(0,TAU)
  for(let j=0;j<n;j++){
   const a=turn+TAU*j/n+b.rand(-.26,.28),s=b.rand(.391,.622),f=b.rand(-.294,.499)
   const q=1.02-s*.54
   lobe(q*sin(a),f,q*cos(a),s,mix(c,light,b.rand(.4,.89)))
  }
  function surface(u,v,w){
   let rMax=1
   for(const [dx,dy,dz,s] of lobes){
    const k=dx*u+dy*v+dz*w,h=k*k+s*s-dx*dx-dy*dy-dz*dz
    if(h>=0)rMax=Math.max(rMax,k+Math.sqrt(h))
   }
   return V(x+r*u*rMax,y+r*sy*v*rMax,z+r*sz*w*rMax)
  }
  // Sprays follow the curve, with a shared root tucked into the mass.
  const sprays=large?5:2
  for(let j=0;j<sprays;j++){
   const a=turn+TAU*(j+.47)/sprays,el=b.rand(.145,1.18)
   const u=sin(a),v=cos(a),q=cos(el),h=sin(el)
   const out=V(q*u,h/sy,q*v/sz).normalize()
   const start=surface(q*u,h,q*v)
   for(const side of [-1,1]){
    const along=V(u*h+v*side*.824,-q*sy,(v*h-u*side*.824)*sz).normalize()
    const across=out.clone().cross(along).normalize()
    const len=r*(large?b.rand(.444,.637):b.rand(.354,.51)),width=len*b.rand(.304,.38)
    const hue=tint(mix(c,pal.top,.669),b.rand(.961,1.136))
    const root=b.size
    for(let k=0;k<8;k++){
     const t=k*TAU/8,l=.5-.5*cos(t),w=sin(t)*(1.19-.356*l)
     const p=start.clone().addScaledVector(along,len*l).addScaledVector(across,width*w)
        .addScaledVector(out,len*(.684*l-.683*l*l-.066*w*w-.041))
     const normal=out.clone().addScaledVector(across,.67*w).addScaledVector(along,1.56*l-.58)
     b.pt(p,normal,tint(hue,.707+.365*l+.099*w),wind)
    }
    const mid=b.pt(start.clone().addScaledVector(along,len*.419).addScaledVector(out,len*.222),
     out.clone().addScaledVector(along,-.101),tint(hue,1.119),wind)
    for(let k=0;k<8;k++)b.tri(root+(k+1)%8,root+k,mid)
   }
  }
  if(fruitAngle!=null){
   const u=cos(fruitAngle),v=sin(fruitAngle),f=.634
   const p=surface(u*cos(f),-sin(f),v*cos(f))
   const h=p.y-.096
   b.tube([[p.x-.09*u,h+.235,p.z-.09*v],[p.x,h+.146,p.z]],[.033,.031],'774425',5,wind)
   b.orb(p.x,h,p.z,.213,.223,.219,(i,t)=>mix('e8490f','ffb635',.587+.38*t),11,6,.035,wind)
   b.leaf(p.x,h+.201,p.z,1.59-fruitAngle,.316,.113,.036,.095,'7db92b',()=>wind,.34,4)
  }
 }
 function tree(b,pal,i){
  const tilt=b.rand(-.45,.4),turn=b.rand(-.22,.25),s=b.rand(.86,1.1)
  for(let j=0;j<6;j++){
   const a=j*TAU/6+.7
   b.tube([[0,.64,0],[.52*cos(a),.19,.52*sin(a)],[1.12*cos(a),-.08,1.12*sin(a)],[1.68*cos(a+.21),-.2,1.68*sin(a+.21)]],[.34,.28,.145,.02],pal.trunk,7)
  }
  b.tube([[0,-.32,0],[0,.28,0],[tilt*.5,1.75,turn],[tilt,2.6,turn-.1],[tilt*.71,3.3,turn+.25],[0,4.4,0]],[.75,.52,.39,.34,.27,.09],(j,t)=>tint(pal.trunk,.76+.21*t+.16*sin(j*3.15+1)),13,0,1,.18)
  for(let j=0;j<5;j++){
   const a=j*2.4+.9,len=b.rand(1.03,1.84)
   limb(b,tilt*.75,1.53+.24*j,turn,a,len,b.rand(.17,.28),pal)
   const dx=tilt+cos(a)*len,dz=turn+sin(a)*len
   const fruit=i%2===0&&pal===palette[0]?a:null
   leafCap(b,dx,3.13+.24*j,dz,s*b.rand(1.12,1.51),mix(pal.leaf,pal.top,j*.129),pal,true,fruit)
  }
  for(let j=0;j<5;j++){
   const a=2.4*j,u=j===4?0:1.08
   leafCap(b,tilt+cos(a)*u,(j===4?5.75:4.8)+b.rand(-.19,.19),sin(a)*u,b.rand(1.14,1.68),mix(pal.leaf,pal.top,b.rand(.39,.83)),pal,true)
  }
 }
 function palm(b,pal){
  const lean=b.rand(.6,1.79),h=b.rand(4.7,6.3),at=t=>[lean*t*t,h*t,0]
  b.tube([at(-.1),at(.12),at(.42),at(.7),at(.94),at(1)],[.54,.35,.224,.206,.183,.24],pal.trunk,10)
  for(let i=1;i<=12;i++)b.rod(at(i/13-.012),at(i/13+.013),.34-.012*i,i%2?'e5a75a':'a9643b',9,.36-.012*i)
  for(let j=0;j<14;j++){
   const a=j*2.4,r=b.rand(1.98,3.5),dy=j<6?b.rand(-1.3,-.4):b.rand(-.3,.83),bow=b.rand(.59,1.13)
   const color=j<6?pal.leaf:mix(pal.leaf,pal.top,b.rand(.14,.885))
   const sinA=sin(a),cosA=cos(a)
   // The crease is part of the frond: both sides and the rib bend together.
   for(let i=0;i<=12;i++){
    const t=i/12,lift=sin(Math.PI*t),bend=dy+bow*Math.PI*cos(t*Math.PI)
    const width=(.034+Math.pow(Math.max(0,lift),.68))*(i%3===1?.446:.5)
    const reach=r*t+.098*lift,ridge=h+dy*t+bow*lift
    for(let d=-2;d<=2;d++){
     const side=d*.5,tip=Math.abs(side),fold=.35+.28*t
     const u=reach+width*tip*.309,v=width*side
     const axis=V(-bend*sinA/r+fold*side*cosA,1,-bend*cosA/r-fold*side*sinA)
     const c=d===0?mix(color,'e7f884',.47):tint(color,(.79+.27*t)*(1-.107*tip))
     const id=b.pt(V(lean+sinA*u+v*cosA,ridge-fold*tip*width,cosA*u-v*sinA),axis,c,.12+t*.2)
     if(i&&d>-2)b.quad(id-6,id-1,id,id-5)
    }
   }
  }
  for(let j=0;j<5;j++)b.orb(lean+.33*cos(j*1.26),h-.24, .33*sin(j*1.26),.23,.32,.23,j===1?'75932b':'b67632',7,5,0,.08)
 }
 function pine(b,pal){
  b.rod([0,-.2,0],[0,6.55,0],.35,pal.trunk,10,.06)
  // A continuous blanket follows each whorl of branches. The lower
  // edge sags between the tips and the deposits have rounded shoulders.
  const ring=24
  for(let j=0;j<5;j++){
   const y=1.129+j*1.088,r=2.059-.334*j
   const offset=j*.716+b.rand(-.131,.15)
   const section=[
    [.074,-.093,0,-1,pal.under],[.872,-.072,0,-.83,pal.under],
    [1,.128,.17,.17,pal.leaf],[.777,1.112,.08,.58,pal.leaf],
    [.786,.388,.08,-.75,'669dc4'],[1.016,.312,.127,-.39,'b0d3ed'],
    [1.039,.517,.152,.427,'daeefd'],[.871,.962,.119,.662,'f8f9ff'],
    [.478,1.87,.021,.69,'fffafa'],[.244,2.23,0,.68,'fffefa'],
    [.063,2.452,0,1.98,'fffefa']
   ]
   const base=b.size
   for(let k=0;k<section.length;k++){
    const [rad,dy,amount,ny,col]=section[k]
    const ix=base+ring*k
    for(let i=0;i<ring;i++){
     const t=TAU*i/ring,a=t+offset,q=cos(6*t),l=sin(3*t+.5)
     const scallop=q+.39*l,side=.184*sin(6*t)
     const radius=rad*r*(1+.061*scallop)
     const nx=cos(a),nz=sin(a),x=nx*radius,z=nz*radius
     const normal=V(nx-side*nz,ny,nz+side*nx)
     const id=b.pt(V(x,y+dy-amount*scallop,z),normal,tint(col,.973+.028*q+.013*l),.055)
     if(k&&k!==4){
      const next=ix+(i+1)%ring
      b.quad(id-ring,id,next,next-ring)
     }
    }
   }
   const tip=b.pt(V(0,y+2.49,0),V(0,1,0),'fffefa',.055),last=tip-ring
   for(let i=0;i<ring;i++)b.tri(last+i,tip,last+(i+1)%ring)
  }
 }
 function fungus(b,pal,hue=0,glow=false){
  const tilt=b.rand(-.33,.42),h=b.rand(1.02,1.52)
  const cream=glow?'a9eded':'ffe8ba'
  b.tube([[0,-.14,0],[0,.22,0],[tilt*.6,h*.65,0],[tilt,h,0]],[.36,.31,.21,.29],cream,10,.04,1,.086)
  const cap=glow?['df71e0','76a5ff','33c4d3','ff89be'][hue%4]:['f25b23','e29024','c84128','fa9a33'][hue%4]
  b.scope(transform(tilt,h,0,0,0,-tilt*.52),()=>{
   const count=18
   const point=(a,t)=>{
    const r=sin(t)*(1+.049*cos(3*a+.123))
    return V(cos(a)*r,.101+cos(t)*.749+sin(4*a)*r*r*.026,sin(a)*r)
   }
   const normal=(a,t)=>V(cos(a)*sin(t),cos(t)/.749,sin(a)*sin(t)).normalize()
   const edge=glow?'8cf2ef':'ffb75e',milk=glow?'d5fdff':'fff4cb'
   // Rolled luminous edge and a shaded underside. The dots are little
   // patches of the same parametric dome, so they cannot float off it.
   const apex=b.pt(point(0,0),V(0,1,0),mix(cap,milk,.43),.05)
   const rows=[.239,.536,.842,1.141,1.36,1.495,1.619,1.76,2.29]
   for(const t of rows){
    const row=b.size
    for(let i=0;i<count;i++){
     const a=i*TAU/count,n=normal(a,t)
     const col=t>1.7?tint(cream,1.365-t*.257):
      t>1.38?mix(cap,edge,(t-1.38)*3.56):mix(cap,milk,.429*n.y*n.y)
     const p=point(a,t)
     if(t>1.7){p.x*=.951;p.z*=.951;p.y=.096+cos(t)*.276;n.y=-1.39}
     const id=b.pt(p,n,col,.05),next=row+(i+1)%count
     if(row===apex+1)b.tri(apex,next,id)
     else b.quad(id-count,next-count,next,id)
    }
   }
   for(let j=0;j<9;j++){
    const a=j*TAU/9,t=b.rand(.491,1.13),s=b.rand(.082,.197)*(j%3?.777:1)
    const patch=(v,h,l)=>{
     const n=normal(v,h),p=point(v,h).addScaledVector(n,l)
     b.pt(p,n,tint(milk,.918+l*1.5),.05)
    }
    const id=b.size
    patch(a,t,.051)
    for(let i=0;i<9;i++){
     const v=TAU*i/9
     patch(a+sin(v)*s/sin(t),t+cos(v)*s,.021)
     b.tri(id,id+1+(i+1)%9,id+1+i)
    }
   }
  })
 }
 function bush(b,pal,i){
  const c=i===1?pal.leaf:pal.top
  for(let j=0;j<4;j++){
   const a=j*2.4
   leafCap(b,cos(a)*.44,.31+(j===3?.29:0),sin(a)*.37,b.rand(.47,.76),mix(pal.leaf,c,j*.23),pal,false)
  }
 }
 function fern(b,pal,low=false){
  const n=low?8:14
  for(let j=0;j<n;j++){
   const t=j/n,a=j*2.4,color=mix(pal.under,pal.top,t*.9+.1)
   b.leaf(0,-.052,0,a,b.rand(.62,.92)*(1-.52*t),b.rand(.1,.19),t*t+.16,.31,color,.107,.62,low?2:4)
  }
 }
 function grasses(b,pal,k){
  for(let i=0;i<7;i++){
   const x=b.rand(-.33,.33),z=b.rand(-.21,.21),a=b.rand(-1.47,1.47)
   const w=b.rand(.029,.058),h=b.rand(.108,.222)*(k===1?1.36:1),lean=b.rand(-.11,.124)
   const c=mix(pal.grass,pal.tuft,b.rand(.26,1)),ink=tint(c,b.rand(.71,1.02))
   const l=b.pt(V(x-w*cos(a),-.033,z-w*sin(a)),V(-.13,.78,.31),ink,0)
   b.pt(V(x+w*cos(a),-.033,z+w*sin(a)),V(.08,.98,.21),ink,0)
   b.pt(V(x+lean+w*.32,h*.87,z+.081),V(.29,.88,.23),tint(c,1.12),.042)
   b.pt(V(x+lean-w*.38,h,z+.08),V(.13,.85,.21),tint(c,1.17),.044)
   b.quad(l,l+1,l+2,l+3)
  }
 }
 function bloom(b,x,y,z,s,c,n=5,hero=false){
  const wind=.088
  b.scope(transform(x,y,z,b.rand(0,TAU),b.rand(-.2,.21),b.rand(-.24,.24),s),()=>{
   for(let i=0;i<n;i++){
    const a=i*TAU/n
    if(hero){
     // Petals share a gently cupped centre. Only the upper dome needs
     // geometry on the small meadow flowers.
     const u=sin(a),v=cos(a),base=b.size
     for(let j=0;j<8;j++){
      const t=j*TAU/8,q=cos(t),r=sin(t),length=.542+.478*q,lateral=.341*r
      b.pt(V(u*length+v*lateral,.075+.106*q,v*length-u*lateral),
       V(.85*(u*q+v*r),.45,.85*(v*q-u*r)),tint(c,.892+.106*q),wind)
     }
     const center=b.pt(V(.615*u,.203,.615*v),V(-.183*u,.99,-.183*v),tint(c,1.093),wind)
     for(let j=0;j<8;j++)b.tri(center,base+j,base+(j+1)%8)
    }else{
     const u=sin(a),v=cos(a),norm=V(-u*.3,1,-v*.3)
     const l=b.pt(V(u*.1,0,v*.1),V(0,1,0),tint(c,.8),wind)
     b.pt(V(u*.58-v*.39,.074,v*.58+u*.39),norm,c,wind)
     b.pt(V(u*.975-v*.21,.21,v*.975+u*.21),norm,tint(c,1.14),wind)
     b.pt(V(u*.975+v*.21,.21,v*.975-u*.21),norm,tint(c,1.17),wind)
     b.pt(V(u*.58+v*.39,.074,v*.58-u*.39),norm,c,wind)
     b.tri(l,l+1,l+4);b.quad(l+1,l+2,l+3,l+4)
    }
   }
   b.orb(0,.171,0,.349,.27,.349,c==='ffad00'?'a74815':'ffb412',hero?7:5,hero?4:3,0,wind)
  })
 }
 function flowers(b,pal,k){
  const rare=k===3
  for(let j=0;j<(rare?3:4);j++){
   const x=b.rand(-.47,.43),z=b.rand(-.35,.35),h=b.rand(.19,.4)+(rare?.12:0),s=rare?.225:b.rand(.11,.174)
   b.tube([[x,-.04,z],[x,h,z]],[.014,.009],pal.leaf,3,t=>.088*t)
   bloom(b,x,h,z,s,pal.flowers[k],j%2?5:6,rare)
   b.leaf(x,.008,z,j*2.4,.25,.073,.076,.108,pal.leaf,.055,.44,2)
  }
 }
 function grow(ch){
  const list={},p=palette[ch]
  for(let i=0;i<3;i++){
   const b=list['tree'+i]=new Form(500+i*29)
   if(ch===1)palm(b,p)
   else if(ch===2){
    b.scope(transform(0,0,0,0,0,0,3.22),()=>fungus(b,p,i,true))
    for(let j=0;j<3;j++)b.at(cos(j*2.4)*1.7,0,sin(j*2.4)*1.7,1,()=>fungus(b,p,i+j,true))
   }else if(ch===3)pine(b,p)
   else tree(b,p,i)
   bush(list['bush'+i]=new Form(729+i*23),p,i)
   grasses(list['grass'+i]=new Form(396+i*2),p,i)
   fungus(list['cap'+i]=new Form(785+i*38),p,i,ch===2)
  }
  for(let i=0;i<4;i++)flowers(list['flowers'+i]=new Form(3201+i*158),p,i)
  fern(list.fern=new Form(342),p)
  fern(list.sprout=new Form(96),p,true)
  return list
 }
 return {palette,grow,bloom,fern,grasses,leafCap}
})()
