'use strict'
// Three scales of planting: a legible canopy silhouette, intermediate
// brush strokes of leaves, and small blooms at the edge of the path.
const Botany=(()=>{
 const {Form,transform,V,tint,rgb,mix}=Sculpt
 const TAU=2*Math.PI,cos=Math.cos,sin=Math.sin
 const palette=[
  {trunk:'92512c',top:'9fbc24',leaf:'538e25',under:'245643',grass:'8da42f',tuft:'b1bd32',flowers:['ffad00','fff7d8','ffd12c','ff7761']},
  {trunk:'c4894b',top:'aadc43',leaf:'49b553',under:'207957',grass:'a8ce54',tuft:'68c65b',flowers:['ff5248','ff8350','fff0c6','ffc134']},
  {trunk:'514066',top:'36d8c6',leaf:'32a7b7',under:'284779',grass:'437779',tuft:'36bbb0',flowers:['fe83b0','70ffff','ffcb73','cabcff']},
  {trunk:'72514c',top:'a1dbc7',leaf:'398a96',under:'1d567c',grass:'dcfbff',tuft:'8dc3ca',flowers:['beefff','cfe6ff','ff4763','a497ff']},
  {trunk:'956243',top:'ffe36e',leaf:'f8ad44',under:'c45842',grass:'94ce9d',tuft:'94d88b',flowers:['fff4c1','ff9b8b','ffdf72','c2a1ff']}
 ]
 function limb(b,x,y,z,a,len,r,pal){
  const bend=b.rand(-.18,.23),dx=cos(a)*len,dz=sin(a)*len
  b.tube([[x,y,z],[x+dx*.35,y+len*.31,z+dz*.35],[x+dx*.79,y+len*.54,z+dz*.79],[x+dx,y+len*(.9+bend),z+dz]],[r,r*.82,r*.46,.032],pal.trunk,9,0,1,.13)
 }
 function leafCap(b,x,y,z,r,c,pal,large){
  const yscale=b.rand(.66,.84),zscale=b.rand(.85,1.13)
  // Sweep the foliage normals toward the outside of the whole cluster.
  b.orb(x,y,z,r,r*yscale,r*zscale,(s,u,v,m)=>{
   const hue=mix(pal.under,c,Math.max(0,Math.min(1,.44+u*.63+(m-1)*1.47)))
   return tint(hue,.98+.064*u)
  },large?11:8,large?7:5,.15,large?.10:.053,.87)
  const n=large?15:7
  for(let j=0;j<n;j++){
   const a=TAU*j/n+b.rand(-.27,.27),f=b.rand(-.16,.97),q=Math.sqrt(1-f*f),k=large?.51:.52
   const xx=x+.904*r*q*sin(a),zz=z+.904*r*zscale*q*cos(a),yy=y+(f*.921+.045)*r*yscale
   const shade=tint(mix(f<.2?pal.under:pal.leaf,c,.49+.51*f),b.rand(.91,1.18))
   for(let t=-1;t<=1;t++){
    const h=b.rand(.116,.23)*r
    b.leaf(xx,yy,zz,a+t*.89+b.rand(-.16,.16),r*k*b.rand(.71,1.11),r*b.rand(.114,.165),(-.206+.225*f)*r,h,
      (v,j)=>tint(shade,.71+.36*v+(j?.0:.151)+t*.062),large?.113:.071,.39,3)
   }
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
   leafCap(b,dx,3.07+.24*j,dz,s*b.rand(1.12,1.51),mix(pal.leaf,pal.top,j*.145),pal,true)
  }
  for(let j=0;j<5;j++){
   const a=2.4*j,u=j===4?0:1.08
   leafCap(b,tilt+cos(a)*u,(j===4?5.75:4.8)+b.rand(-.19,.19),sin(a)*u,b.rand(1.14,1.68),mix(pal.leaf,pal.top,b.rand(.45,.96)),pal,true)
  }
  if(i%2===0)for(let j=0;j<10;j++){
   const a=j*2.4,dx=cos(a)*2.2,dz=sin(a)*2.2
   b.orb(dx,b.rand(2.68,3.7),dz,.15,.18,.14,j%3?'ff8e23':'ff5a26',7,5,.06,.084)
  }
 }
 function palm(b,pal){
  const lean=b.rand(.6,1.79),h=b.rand(4.7,6.3),at=t=>[lean*t*t,h*t,0]
  b.tube([at(-.1),at(.12),at(.42),at(.7),at(.94),at(1)],[.54,.35,.224,.206,.183,.24],pal.trunk,10)
  for(let i=1;i<=12;i++)b.rod(at(i/13-.012),at(i/13+.013),.34-.012*i,i%2?'e5a75a':'a9643b',9,.36-.012*i)
  for(let j=0;j<14;j++){
   const a=j*2.4,r=b.rand(1.98,3.5),dy=j<6?b.rand(-1.3,-.4):b.rand(-.3,.83),bow=b.rand(.59,1.13)
   b.leaf(lean,h,0,a,r,.5,dy,bow,j<6?pal.leaf:mix(pal.leaf,pal.top,b.rand(.2,1)),t=>.12+t*.2,.62,9)
   b.tube(Array.from({length:8},(_,j)=>j/7).map(t=>[lean+sin(a)*r*t,h+dy*t+bow*sin(Math.PI*t)+.014,cos(a)*r*t]),[.064,.054,.047,.042,.033,.026,.017,.003],'c3df5c',4,t=>.12+t*.2)
  }
  for(let j=0;j<5;j++)b.orb(lean+.33*cos(j*1.26),h-.24, .33*sin(j*1.26),.23,.32,.23,j===1?'75932b':'b67632',7,5,0,.08)
 }
 function pine(b,pal){
  b.rod([0,-.2,0],[0,6.55,0],.35,pal.trunk,10,.06)
  for(let j=0;j<5;j++){
   const y=1.12+j*1.09,r=2.1-.32*j
   b.tube([[0,y-.13,0],[0,y+.23,0],[0,y+1.58,0],[0,y+2.35,0]],[r*.84,r,r*.496,.05],(i,t)=>mix(pal.under,pal.leaf,t),12,.055,1,.18)
   b.tube([[0,y+.32,0],[0,y+.39,0],[0,y+.61,0],[0,y+1.69,0],[0,y+2.51,0]],[r*.84,r*.98,r*.94,r*.48,.04],(i,t)=>mix('b0d6f5','fffcfa',.5+.5*t),12,.06,1,.18)
   for(let l=0;l<7;l++){
    const a=l*TAU/7+j
    b.orb(cos(a)*r*.81,y+.45+sin(l)*.09,sin(a)*r*.81,r*.27,.22,r*.27,'e8f6ff',7,4,.12,.055)
   }
  }
 }
 function fungus(b,pal,hue=0,glow=false){
  const tilt=b.rand(-.33,.42),h=b.rand(1.02,1.52)
  const cream=glow?'a9eded':'ffe8ba'
  b.tube([[0,-.14,0],[0,.22,0],[tilt*.6,h*.65,0],[tilt,h,0]],[.36,.31,.21,.29],cream,10,.04,1,.086)
  const cap=glow?['df71e0','76a5ff','33c4d3','ff89be'][hue%4]:['f25b23','e29024','c84128','fa9a33'][hue%4]
  b.scope(transform(tilt,h,0,0,0,-tilt*.52),()=>{
   b.orb(0,.07,0,.95,.21,.96,cream,13,5,.035,.047)
   b.tube([[0,.03,0],[0,.1,0],[0,.38,0],[0,.69,0],[0,.82,0],[0,.84,0]],[.88,1,.86,.5,.2,.03],(i,t)=>mix(cap,glow?'ddf9ff':'ffb342',t*.5),13,.05,1,.039)
   for(let j=0;j<8;j++){
    const a=j*TAU/8,r=b.rand(.38,.84),s=b.rand(.086,.21)
    b.scope(transform(cos(a)*r,.84-r*r*.64,sin(a)*r,-a,0,-.71),()=>b.orb(0,0,0,s,.049,s,glow?'c2fcff':'ffefc9',7,4,.06,.055))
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
  for(let i=0;i<12;i++){
   const x=b.rand(-.33,.33),z=b.rand(-.21,.21),a=b.rand(-1.47,1.47)
   const w=b.rand(.015,.039),h=b.rand(.09,.26)*(k===1?1.64:1),lean=b.rand(-.095,.125)
   const c=mix(pal.grass,pal.tuft,b.rand(.26,1)),ink=tint(c,b.rand(.71,1.02))
   const l=b.pt(V(x-w*cos(a),-.071,z-w*sin(a)),V(0,.7,.46),ink,0)
   b.pt(V(x+w*cos(a),-.071,z+w*sin(a)),V(0,.98,.17),ink,0)
   b.pt(V(x+lean,h,z+.091),V(.17,.8,.24),tint(c,1.24),.072)
   b.tri(l,l+1,l+2)
  }
 }
 function bloom(b,x,y,z,s,c,n=5,hero=false){
  const wind=.088
  b.scope(transform(x,y,z,b.rand(0,TAU),b.rand(-.2,.21),b.rand(-.24,.24),s),()=>{
   for(let i=0;i<n;i++){
    const a=i*TAU/n
    if(hero){
     b.at(.45*sin(a),.01,.45*cos(a),a,()=>b.orb(0,.04,0,.42,.16,.53,c,7,4,.05,wind))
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
   b.orb(0,.14,0,.35,.26,.35,c==='ffad00'?'a74815':'ffae0e',hero?8:5,hero?4:2,0,wind)
  })
 }
 function flowers(b,pal,k){
  const rare=k===3
  for(let j=0;j<(rare?3:6);j++){
   const x=b.rand(-.47,.43),z=b.rand(-.35,.35),h=b.rand(.19,.4)+(rare?.12:0),s=rare?.23:b.rand(.081,.166)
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
