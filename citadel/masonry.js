'use strict'
const Masonry=(()=>{
 const {Form,transform,V,rgb,tint,mix}=Sculpt
 const sin=Math.sin,cos=Math.cos,pi=Math.PI,TAU=2*pi
 const themes=[
  {light:'ffe1b9',stone:'d1ac91',dark:'867369',moss:'96b52e',gem:'22dccf',gold:'ffbb30',wood:'ad5a2a'},
  {light:'ffeac5',stone:'f1c590',dark:'a97b61',moss:'6ab078',gem:'00e9e9',gold:'ffb52b',wood:'b96731'},
  {light:'c2c8ef',stone:'9588bf',dark:'524d81',moss:'32bfa0',gem:'78fff1',gold:'ffab52',wood:'824350'},
  {light:'fff6f2',stone:'95bfd7',dark:'64789a',moss:'ecf9ff',gem:'4df1ff',gold:'ffb534',wood:'9a5942'},
  {light:'fff9db',stone:'fff1ca',dark:'be8767',moss:'ffa733',gem:'44d6ec',gold:'ffbd21',wood:'ad563a'}
 ]
 // Three scallops hug the dressed stone and break up the silhouette without
 // adding another mesh or a transparent card. Tips grow toward the light.
 function cushion(b,x,y,z,r,p,flower=false){
  const c=p.moss,warm=mix(c,'ffef7d',.17),cold=mix(c,'2f7237',.21)
  const moss=(u,v,w)=>mix(cold,warm,.36+.46*v-.12*u+.054*sin(w*8+u*7))
  b.orb(x,y,z,r,r*.31,r*.958,moss,11,6,.126)
  b.orb(x-r*.708,y-.009,z+r*.35,r*.67,r*.258,r*.54,moss,8,4,.17)
  b.orb(x+r*.45,y-.011,z-r*.605,r*.46,r*.231,r*.446,moss,7,4,.127)
  if(!flower)return
  for(let j=0;j<4;j++){
   const t=TAU*j/4+.33
   b.leaf(x-r*.35,y+r*.15,z+r*.12,t,.29,.105,.21+.04*cos(t),.128,j%2?c:'7bb533',.036)
  }
  Botany.bloom(b,x-r*.327,y+r*.41,z+r*.161,.158,'fff9d5',5,true)
 }
 function ivy(b,x,y,z,len,p){
  const h=b.rand(-.231,.098),nodes=[],n=4+Math.round(len*3)
  for(let j=0;j<=n;j++){
   const t=j/n,u=x+h*t+.113*sin(t*5),v=y-len*t,w=z+.062*sin(t*6.283)
   nodes.push([u,v,w])
   const side=j%2===0?1:-1,r=b.rand(.159,.261)*(1-.55*t)
   const green=mix(p.moss,'358134',.31+.23*cos(t*2.368))
   b.leaf(u,v,w,side*b.rand(.78,1.236),r*1.09,r*.64,-r*.775,.083,
    (f,i)=>tint(green,(.713+.389*f)*(i===0?1.11:i===1?.94:1)),.022,.466,4)
  }
  b.tube(nodes,nodes.map((u,i)=>.021*(1.2-i/n)),'517328',4,.016)
 }
 function stoneBlock(b,x,y,z,w,h,d,p,light=0,warp=.031){
  const c=light<0?mix(p.stone,p.dark,-light):mix(p.stone,p.light,light)
  b.box(x,y,z,w,h,d,(q,n)=>{
   // Cool reflected shadows on the underside, sun-bleached leading edges.
   const up=Math.max(-1,Math.min(1,q.y*2/h))
   const patina=tint(c,.922+.101*up+.034*n.y+.026*sin(q.z*3.83+q.x*2))
   return mix(patina,p.dark,.127*Math.max(0,-up))
  },Math.min(.096,.21*h),0,warp)
 }
 function pillar(b,p,h=3.45,ornate=false,plants=true){
  stoneBlock(b,0,.09,0,1.64,.57,1.46,p,-.24)
  stoneBlock(b,0,.51,0,1.4,.29,1.31,p,.18)
  const n=Math.max(1,Math.round((h-1)/.72)),u=(h-1)/n
  for(let j=0;j<n;j++){
   const y=.665+(j+.5)*u
   b.at(b.rand(-.021,.021),y,0,b.rand(-.035,.035),()=>stoneBlock(b,0,0,0,1.1,u,1.06,p,b.rand(-.18,.32)))
   if(ornate&&j===n-1){
    b.scope(transform(0,y,.52,0,0,.785),()=>b.box(0,0,0,.46,.46,.09,p.dark,.029))
    b.box(0,y,.621,.307,.079,.058,p.gold,.019)
   }
  }
  stoneBlock(b,0,h-.252,0,1.25,.192,1.18,p,-.11)
  stoneBlock(b,0,h-.02,0,1.47,.308,1.38,p,.36)
  if(plants){
   cushion(b,.146,h+.127,.049,.579,p,!ornate)
   ivy(b,.29,h+.15,.69,Math.min(2.1,h*.81),p)
  }
 }
 function arch(b,p,plant=true){
  for(const side of [-1,1])b.at(side*2.31,0,0,0,()=>pillar(b,p,3.08,true,plant))
  // Tapered voussoirs. Keep tiny grout gaps to catch the key light.
  const n=13
  for(let i=0;i<n;i++){
   const a=pi*((i+.5)/n),key=i===6
   const r=2.29+(key?.04:0)
   b.scope(transform(cos(a)*r,3.09+sin(a)*r,0,0,0,a-pi*.5),()=>{
    const offset=b.size
    stoneBlock(b,0,0,0,.538,key?1.41:1.02,key?1.47:1.15,p,key?.61:b.rand(-.21,.29),.014)
    for(let j=offset;j<b.size;j++){
     const x=b.pos[j*3]-cos(a)*r,y=b.pos[j*3+1]-3.09-sin(a)*r
     const f=(x*sin(a)-y*cos(a))*(cos(a)*x+sin(a)*y)/r
     b.pos[j*3]+=sin(a)*f;b.pos[j*3+1]-=cos(a)*f
    }
   })
  }
  b.box(0,5.46,.763,.529,.783,.192,p.light,.073)
  b.rod([0,5.52,.849],[0,5.52,.894],.176,p.gold,12)
  b.rod([0,5.52,.892],[0,5.52,.916],.113,p.gem,8)
  if(plant){
   for(let i=0;i<9;i++){
    const a=i*.21+.31,x=2.65*cos(a),y=3.13+2.65*sin(a)
    if(i===6)continue
    b.orb(x,y,.07,.51,.28,.62,tint(p.moss,b.rand(.88,1.12)),8,5,.22,.026)
    if(i===3||i===1||i===8)ivy(b,x,y,.66,i===3?2.1:1.48,p)
    if(i===1||i===4)b.at(x,y+.27,.048,0,()=>Botany.fern(b,Botany.palette[0],true))
   }
  }else{
   b.scope(transform(0,3.08,0,0,pi*.5),()=>b.ring(0,.05,0,1.8,.072,p.gold,32))
   for(let s of [-1,1])b.orb(2.32*s,3.76,.62,.155,.222,.087,p.gem,6,4)
  }
 }
 function wall(b,p,h){
  for(let i=0;i<h;i++){
   let x=-1.48
   for(let w of i%2?[.69,1.12,1.15]:[1.09,1.16,.71]){
    if(i!==h-1||x<.02)stoneBlock(b,x+w*.5,i*.51+.15,b.rand(-.053,.04),w,.501,.92,p,b.rand(-.26,.3))
    x+=w
   }
  }
  cushion(b,-.77,h*.51-.131,-.046,.434,p)
  if(h>1)ivy(b,-.83,h*.51-.14,.42,.83,p)
 }
 function spire(b,p){
  pillar(b,p,3.85,true,false)
  b.rod([0,4,0],[0,5.4,0],.54,p.gold,6,.061)
  b.ring(0,4.38,0,.502,.067,p.gold,14,6)
  b.ring(0,4.33,0,.67,.045,p.gold)
 }
 function pot(b,p){
  b.tube([[0,-.06,0],[0,.08,0],[0,.28,0],[0,.64,0],[0,.82,0],[0,.92,0],[0,.93,0],[0,.69,0]],[.27,.36,.47,.46,.29,.31,.205,.174],(i,t,v,j)=>j>5?'5d2b25':j<2?'b54724':'e17234',13)
  b.ring(0,.89,0,.31,.06,'ffca70',14)
  b.ring(0,.57,0,.47,.031,'ffdb96',14)
  b.ring(0,.45,0,.479,.023,'ffdb96',14)
  b.ring(0,.16,0,.397,.037,'8c331c',14)
  b.ring(0,.526,0,.477,.038,p.gold,13,5)
 }
 function box(b,p){
  b.box(0,.568,0,1,1.1,1,'a55929',.082)
  for(let i=0;i<4;i++)b.at(0,0,0,i*pi*.5,()=>{
   b.box(0,.585,.485,.89,.83,.07,'de8641',.025)
   for(let x of [-.44,.44])b.box(x,.55,.499,.15,1.08,.115,'ca7031',.026)
   for(let y of [.12,.99])b.box(0,y,.498,.9,.14,.127,'f5a34f',.022)
   b.scope(transform(0,.56,.536,0,0,pi/4),()=>b.box(0,0,0,1.026,.135,.08,'f2a856',.021))
  })
 }
 // The lid is local to the animated rear hinge. The keyhole stays on
 // the front of the box so that a flying key meets it before the lift.
 function chestLid(b,p){
  const {brass}=Sculpt.finish
  const band=mix(p.gold,'ffe48b',.26),width=.561,height=.385
  b.box(0,.043,.57,1.814,.106,1.238,'99391d',.043)
  // Barrel staves follow an elliptical arc, with two rolled straps.
  for(let i=0;i<7;i++){
   const a=pi*(i-3)/7
   const y=.078+height*cos(a),z=.57+width*sin(a)
   const pitch=Math.atan2(height*sin(a),width*cos(a))
   const length=2*Math.hypot(height*sin(a),width*cos(a))*Math.tan(pi/14)
   b.scope(transform(0,y,z,0,pitch),()=>b.box(0,0,0,1.764,.103,length+.006,i%2?'c85223':'d96129',.024))
  }
  for(const side of [-1,1]){
   const start=b.size
   for(let i=0;i<=16;i++){
    const a=pi*(i/16-.5),u=cos(a),v=sin(a),normal=V(0,width*u,height*v).normalize()
    const ribbon=(x,h)=>V(.62*side+x,.08+height*u,.57+width*v).addScaledVector(normal,h)
    for(const [x,h,d] of [[-.077,.017,-1],[-.068,.083,-.73],[-.046,.1,0],[.046,.1,0],[.068,.083,.73],[.077,.017,1]]){
     const n=normal.clone().multiplyScalar(1-Math.abs(d));n.x=d
     const j=b.pt(ribbon(x,h),n,tint(band,.91+.08*u+.06*(1-Math.abs(d))),brass)
     if(i&&j>start+i*6)b.quad(j-7,j-1,j,j-6)
    }
   }
   const n=V(side,0,0),cap=b.pt(V(.87*side,.08,.57),n.clone(),'853116')
   for(let i=0;i<=14;i++){
    const a=pi*(i/14-.5)
    const j=b.pt(V(.87*side,.08+height*cos(a),.57+width*sin(a)),n.clone(),'b1471d')
    if(i)side>0?b.tri(cap,j-1,j):b.tri(cap,j,j-1)
   }
  }
  b.box(0,.022,.57,1.84,.081,1.26,band,.026,brass)
  b.box(0,-.017,.57,1.55,.042,.979,'783520',.019)
  b.box(0,-.032,.57,1.361,.041,.787,'9c4121',.018)
 }
 function chestBody(b,p){
  const {brass}=Sculpt.finish
  b.box(0,.133,0,1.736,.24,1.169,'813722',.07)
  b.box(0,.26,0,1.525,.071,.997,'552330',.032)
  for(const s of [-1,1]){
   b.box(.798*s,.53,0,.143,.68,1.08,'983f1c',.046)
   b.box(0,.53,.527*s,1.73,.681,.144,'863319',.04)
   for(const [h,c] of [[.37,'bb4422'],[.657,'d75d29']]){
    b.box(0,h,.571*s,1.707,.284,.093,c,.023)
    b.box(.833*s,h,0,.094,.284,1.112,c,.023)
   }
   for(const face of [-1,1])b.box(s*.62,.464,face*.59,.144,.802,.129,p.gold,.033,brass)
   for(const y of [.36,.687])b.orb(s*.62,y,.645,.045,.045,.022,'ffed92',8,4,0,brass)
   b.box(0,.834,s*.543,1.777,.078,.173,'ef962c',.022,brass)
   b.box(.798*s,.834,0,.174,.078,.947,'ef962c',.022,brass)
  }
  b.box(0,.713,.632,.464,.403,.096,'6d2d31',.044)
  b.box(0,.725,.684,.387,.38,.089,'ffcd59',.042,brass)
  b.rod([0,.786,.715],[0,.786,.742],.084,'422221',15)
  b.box(0,.695,.731,.078,.144,.025,'422221',.009)
 }
 function crystal(b,p){
  for(let i=0;i<5;i++){
   const a=i*2.4,r=i===0?0:b.rand(.27,.58),h=i===0?2.35:b.rand(.8,1.55)
   b.scope(transform(cos(a)*r,0,sin(a)*r,-a,0,-.51*r),()=>{
    b.tube([[0,-.2,0],[0,h*.29,0],[0,h*.78,0],[0,h,0]],[.16,.3,.26,.004],(u,t)=>mix('495bae',p.gem,.18+.74*t+.12*sin(7*u)),6)
   })
  }
 }
 function flag(b,p){
  b.rod([0,0,0],[0,3.75,0],.079,p.wood,9,.046)
  b.rod([-.15,3.52,0],[1.32,3.52,0],.053,p.gold,7)
  b.orb(0,3.8,0,.13,.17,.13,p.gold,8,4)
  const col=b.pick(['23739c','2469ae','db4035'])
  b.box(.615,2.76,0,1.074,1.434,.059,col,.019,.076)
  b.box(.615,2.116,0,1.085,.08,.07,p.gold,.02,.076)
  b.box(.615,3.385,0,1.084,.06,.07,p.gold,.02,.076)
  for(const d of [-1,1]){
   b.scope(transform(.615+d*.232,2.817,.051,0,0,d*.572),()=>b.box(0,0,0,.581,.151,.034,'fff6d3',.015,.078))
  }
 }
 function signpost(b,p){
  b.rod([0,-.1,0],[0,1.81,0],.101,p.wood)
  b.box(0,1.39,0,1.59,.55,.221,'d88131',.066,0,.022)
  for(let s of [-1,1])b.scope(transform(.315,1.39+s*.066,.119,0,0,-s*.7),()=>b.box(0,0,0,.33,.096,.045,'fff2bc',.021))
  b.box(.17,1.39,.124,.518,.095,.052,'fff2bc',.02)
  for(let d of [-1,1])b.orb(.642*d,1.384,.116,.057,.057,.033,'82452b',7,4)
 }
 // Low-poly weathered stones. Slant each ledge in the same direction
 // so the colour break on the crown actually follows the rock face.
 function boulder(b,p,ch,variant){
  const n=8+variant,phase=b.rand(0,TAU),start=b.size
  const c=ch===3?mix(p.dark,p.stone,.67):mix(p.dark,p.light,.374)
  const cold=mix(c,ch===2?'484071':'536881',.31)
  const mantle=ch===3?'fffefd':p.moss,cap=variant%2===0
  const rake=[.133,-.187,.068,-.105][variant]
  const rings=[[-.457,.612,-.61],[-.173,.963,-.152],[.371,1,.061],[.793,.846,.51],[1.014,.548,.878]]
  const rim=rings.map(([h,r,ny])=>Array.from({length:n},(_,i)=>{
   const a=TAU*i/n+phase+b.rand(-.06,.06)
   const seam=sin(a*3+phase),fold=sin(2*a-phase)
   const w=r*(1+.082*seam+.079*fold+b.rand(-.037,.037))
   const x=w*cos(a)+h*rake,z=w*sin(a)*.864+.06*h
   const y=h+rake*.71*z+.094*x+.061*seam*r
   const face=tint(mix(cold,c,.35+.532*h),.853+.162*h+.04*fold)
   const col=cap?mix(face,mantle,.82*Math.max(0,Math.min(1,(y-.843)*4.3))):face
   return {pt:V(x,y,z),col,ny}
  }))
  for(let j=0;j<rim.length;j++)for(let i=0;i<n;i++){
   const row=rim[j],{pt,col,ny}=row[i]
   const tan=row[(i+1)%n].pt.clone().sub(row[(i+n-1)%n].pt)
   const normal=V(tan.z,0,-tan.x).setLength(Math.sqrt(1-ny*ny))
   normal.x-=.094*ny;normal.y=ny;normal.z-=.71*rake*ny
   const d=b.pt(pt.clone(),normal,col)
   if(j){
    const e=start+j*n+(i+1)%n
    b.quad(d-n,d,e,e-n)
   }
  }
  const lo=b.pt(V(0,-.46,0),V(0,-1,0),cold)
  const hi=b.pt(V(rake,1.128,.06),V(-.094,1,-.71*rake),cap?mantle:tint(c,1.074))
  for(let i=0;i<n;i++){
   const next=(i+1)%n,top=start+n*(rings.length-1)
   b.tri(lo,start+i,start+next);b.tri(hi,top+next,top+i)
  }
 }
 function library(ch){
  const p=themes[ch],list={}
  function obj(key,fn){const b=list[key]=new Form(597+Object.keys(list).length*47);fn(b,p);return b}
  obj('arch',b=>arch(b,p,ch!==4&&ch!==3))
  obj('pillar',b=>pillar(b,p,3.35,true,ch!==4))
  obj('ruin',b=>pillar(b,p,1.57,false))
  obj('spire',spire);obj('wall',b=>wall(b,p,3));obj('lowwall',b=>wall(b,p,2))
  obj('crate',box);obj('pot',pot);obj('flag',flag);obj('sign',signpost);obj('crystal',crystal)
  // Tip is the pivot. The key turns around its local +Z shaft at the lock.
  obj('sunkey',b=>{
   b.rod([0,0,-.036],[0,0,.84],.073,'ffc132',10)
   for(const z of [.05,.254])b.box(.129,0,z,.227,.119,.102,'fff087',.025)
   b.ring(0,0,1.045,.302,.081,'ffc132',20,7)
   b.ring(0,0,1.045,.237,.029,'ffe688',20,5)
  })
  obj('chest',chestBody);obj('lid',chestLid)
  obj('block',b=>b.box(0,0,0,1,1,1,p.stone,.096,0,.025))
  obj('trim',b=>b.box(0,0,0,1,1,1,p.light,.078))
  obj('paver',b=>b.box(0,0,0,1,.17,.827,mix(p.stone,p.light,.21),.053,0,.024))
  obj('rod',b=>b.rod([0,-.5,0],[0,.5,0],.5,p.wood,10))
  obj('beam',b=>b.box(0,0,0,1,1,1,p.wood,.076))
  obj('plank',b=>b.box(0,0,0,1,1,1,tint(p.wood,1.16),.077))
  obj('wrap',b=>b.rod([0,-.5,0],[0,.5,0],.5,'e2b472',10))
  obj('gold',b=>b.box(0,0,0,1,1,1,p.gold,.057))
  obj('pendant',b=>{
   b.tube([[0,0,0],[0,-.256,0],[0,-1.32,0]],[.393,.4,.021],(j,t)=>mix('e7a521','66f1f9',t),6)
   b.ring(0,-.24,0,.43,.044,'ffdc7b',12,4)
  })
  obj('coin',b=>{b.rod([0,0,-.08],[0,0,.08],.35,'ffad08',18);b.box(0,0,.083,.293,.293,.026,'fff18c',.014);b.box(0,0,.104,.178,.178,.038,'bc5b0e',.018);b.scope(transform(0,0,.064,0,pi*.5),()=>b.ring(0,0,0,.31,.039,'ffef94',18))})
  for(let j=0;j<4;j++)obj('rock'+j,b=>boulder(b,p,ch,j))
  // Shallow, split stone lips and ironwork at both ends of the bridge.
  obj('threshold',b=>{
   for(let j=-2;j<=2;j++)b.box(0,0,j*.2,.97,.87,.196,j%2?mix(p.light,p.stone,.51):p.stone,.033,0,.004)
  })
  obj('bridgeEnd',b=>{
   b.box(0,-.12,0,.984,.68,.996,mix(p.dark,p.wood,.73),.056)
   b.box(0,.248,0,.99,.49,1,tint(p.wood,1.27),.057)
   for(const s of [-1,1]){
    b.box(.006,.47,s*.39,.998,.144,.038,p.dark,.014)
    b.rod([0,.5,s*.39],[0,.556,s*.39],.021,'ffbf5c',8)
   }
  })
  obj('strawTarget',b=>{
   // The tripod is passable. Painted concentric straw faces read at a distance.
   for(const s of [-1,1]){
    b.rod([s*.31,.032,.19],[0,.96,.01],.068,'87502a',7)
    b.rod([s*.33,.04,.19],[s*.26,.18,.16],.08,'d69549',7)
   }
   b.rod([0,.02,-.38],[0,.94,0],.072,'794325',7)
   b.rod([0,.97,-.16],[0,.97,.096],.556,'b87428',18)
   for(const [r,z,c] of [[.532,.13,'f0b346'],[.451,.14,'fff4cd'],[.36,.15,'d74b2e'],[.267,.16,'fff2c6'],[.147,.17,'d83627']])
    b.rod([0,.97,.06],[0,.97,z],r,c,24)
   b.orb(0,.97,.181,.064,.064,.034,'ffdf66',9,5)
   for(let j=0;j<9;j++){
    const a=j*2*Math.PI/9
    b.rod([.532*Math.cos(a),.97+.532*Math.sin(a),-.115],[.518*Math.cos(a),.97+.518*Math.sin(a),.125],.034,'915329',6)
   }
   b.rod([-.17,1.44,0],[-.08,1.72,0],.028,'706922',6)
   for(const s of [-1,1])b.orb(-.08+.079*s,1.68,.017,.116,.066,.072,s<0?'76b834':'aadc33',7,4)
  })
  return list
 }
 return {library,themes,pillar,ivy,arch}
})()
