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
 function ivy(b,x,y,z,len,p){
  const h=b.rand(-.2,.2),nodes=[],n=5+Math.round(len*4)
  for(let j=0;j<=n;j++){
   const t=j/n,u=x+h*t+.1*sin(t*5),v=y-len*t,w=z+.065*sin(t*7)
   nodes.push([u,v,w])
   const a=.8*(j%2===0?1:-1),r=b.rand(.09,.21)*(1-.46*t)
   b.scope(transform(u,v,w,a,.46,a*.81),()=>b.orb(0,0,.056,r*.87,r*1.31,r*.41,tint(p.moss,b.rand(.72,1.13)),6,4,.04,.053))
  }
  b.tube(nodes,nodes.map((u,i)=>.021*(1.2-i/n)),'517328',4,.04)
 }
 function stoneBlock(b,x,y,z,w,h,d,p,light=0,warp=.031){
  const c=light<0?mix(p.stone,p.dark,-light):mix(p.stone,p.light,light)
  b.box(x,y,z,w,h,d,c,Math.min(.088,.18*h),0,warp)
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
   b.orb(.198,h+.112,.053,.58,.127,.636,p.moss,9,5,.18)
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
  b.orb(-.77,h*.51-.151,-.066,.488,.163,.41,p.moss,7,4,.21)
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
 function treasure(b,p,open){
  if(open==='lid'){
   b.box(0,.21,.575,1.79,.53,1.22,'c65525',.201)
   b.box(0,.016,.575,1.84,.127,1.25,p.gold,.038)
   for(let j of [-.61,.61])b.box(j,.185,.575,.151,.58,1.29,p.gold,.065)
   return
  }
  b.box(0,.45,0,1.7,.92,1.16,'813722',.11)
  b.box(0,.56,0,1.73,.51,1.21,'cb5728',.06)
  for(let j of [-.61,.61])b.box(j,.48,0,.14,.92,1.25,p.gold,.039)
  if(open!=='base')b.scope(transform(0,.88,-.57,0,open?-1.58:0,0),()=>{
   b.box(0,.21,.575,1.79,.53,1.22,'c65525',.201)
   b.box(0,.016,.575,1.84,.127,1.25,p.gold,.038)
   for(let j of [-.61,.61])b.box(j,.185,.575,.151,.58,1.29,p.gold,.065)
  })
  b.box(0,.794,.63,.487,.46,.09,'6d2d31',.067)
  b.box(0,.792,.698,.391,.406,.089,p.gold,.078)
  b.rod([0,.838,.726],[0,.838,.758],.082,'492b21',12)
  b.box(0,.754,.751,.073,.151,.032,'492b21',.016)
  if(open)for(let i=0;i<10;i++)b.orb(b.rand(-.66,.66),b.rand(.91,1.056),b.rand(-.42,.42),.16,.09,.16,p.gold,7,3)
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
  obj('chest',b=>treasure(b,p,'base'));obj('lid',b=>treasure(b,p,'lid'))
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
  for(let j=0;j<4;j++)obj('rock'+j,b=>{
   const c=ch===3?mix(p.dark,p.stone,.67):mix(p.dark,p.light,.37)
   b.orb(0,.33,0,1,.78,.846,(x,y,z,w)=>tint(c,.85+.24*y+.23*(w-1)),8+j,5,.158,0,.62)
   if(j%2===0)b.orb(.031,.92,.048,.746,.233,.62,p.moss,8,4,.22)
  })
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
