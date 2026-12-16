'use strict'
// Modular town kit. All dimensions in metres. Doors point along positive Z.
// The game and the Blender assembly share these local meshes and pivots.
const CityKit=(()=>{
 const {Form,transform,tint,mix,V}=Sculpt,{sin,cos,PI,sqrt}=Math,turn=PI*2
 const {door,archWindow,medallion,streamers,light,wing,roof}=Landmarks
 const oak='b36939',beam='793e27',deep='4d3030',white='fff7d9',plaster='ffe0a9',brass='d6802a',gold='ffbe28',lightGold='fff092',jade='12a585',sea='137590',iris='5845ab'
 const colors=[['c12d27','ef4436','f86c37'],['187686','23aea5','32b7a9'],['395ba4','327ec9','458ed5'],['883d6e','bc4d79','de7188'],['86552f','cc7134','fa9138']]
 const cloth=['ff4a33','12ad90','ffd43a','3374d7','fe7335']
 const spin=(b,x,y,z,rz,draw)=>b.scope(transform(x,y,z,0,0,rz),draw)
 const plate=(b,x,y,z,r,t,c)=>b.scope(transform(x,y,z,0,PI/2),()=>b.ring(0,0,0,r,t,c,32,7))
 function lanternPost(b,s=1){
  b.box(0,.178,0,.593,.44,.574,'c19e74',.103)
  b.rod([0,.26,0],[0,2.91,0],.149,beam,10,.114)
  for(const y of [.5,.65,2.479,2.967])b.rod([0,y,0],[0,y+.094,0],.161,gold,9)
  b.rod([.31*s,2.91,0],[-.83*s,2.91,0],.093,beam)
  b.rod([0,2.338,0],[-.558*s,2.91,0],.058,oak)
  b.orb(0,3.129,0,.138,.15,.138,gold)
  light(b,-.764*s,2.326,0,.46)
  b.star(.037,2.891,.136,.186,gold)
  for(let j=0;j<5;j++)b.leaf(b.rand(-.18,.18),.081,b.rand(-.13,.13),j*1.26,.338,.117,.339,.158,'659e2f')
 }
 function planter(b,x,y,z,c='dc573d',w=1.2){
  b.box(x,y,z,w,.276,.481,oak,.075)
  b.box(x,y+.074,z,w+.056,.087,.517,brass,.027)
  for(let i=0;i<10;i++){
   let n=x+b.rand(-w*.455,w*.455),m=z+b.rand(-.152,.143)
   b.leaf(n,y+.05,m,i*2.4,.26,.102,b.rand(.098,.337),.109,b.pick(['92bf34','56a62b','388c42']),.09)
   if(i%2===0)Botany.bloom(b,n,y+b.rand(.23,.373),m,.111,b.pick([c,'ffbd17',white]),5)
  }
 }
 function tileRoof(b,w,d,y,h,set){
  const dx=w*.5+.573,hip=Math.atan(h/dx),length=Math.hypot(dx,h)
  const spread=d+1.024,bands=6,columns=Math.ceil(spread/.54),tile=spread/columns
  for(const side of [-1,1]){
   // Gable rafters, fascia, then six overlapping courses with a rolled bottom.
   spin(b,side*dx*.5,y+h*.5,0,-side*hip,()=>{
    b.box(0,-.159,0,length+.22,.292,spread+.086,beam,.071)
    b.box(side*length*.45,-.224,0,.192,.308,spread+.164,oak,.073)
    b.box(0,-.062,spread*.5+.023,length+.293,.255,.186,white,.057)
    for(let j=0;j<bands;j++){
     const u=.5-(j+.5)/bands
     for(let i=0;i<columns;i++){
      const col=tint(b.pick(set),b.rand(.959,1.052)-.077*j/bands)
      const z=(i-(columns-1)/2)*tile
      const a=side*(u*length+.033)
      spin(b,a,.062+j*.014,z,side*.112,()=>{
       b.box(0,.01,0,length/bands+.163,.159,tile+.023,col,.078)
       b.rod([side*.157,.004,0],[side*(length/(2*bands)+.057),.013,0],tile*.428,tint(col,1.06),8,tile*.391)
      })
     }
    }
    for(const z of [-1,1])b.box(0,.074,z*spread*.512,length+.232,.257,.203,set[0],.076)
   })
  }
  for(let j=0;j<columns;j++){
   const z=(j-columns*.5)*tile
   b.rod([0,y+h+.123,z-.055],[0,y+h+.123,z+tile],.233,tint(set[1],j%2?.898:1.038),12,.198)
  }
  b.orb(0,y+h+.12,spread*.5+.064,.18,.18,.16,brass)
 }
 function gable(b,w,d,y,h,set){
  for(const t of [-1,1]){
   const z=t*d*.5
   for(let j=0;j<9;j++){
    const dy=h/9,a=1-j/9
    b.box(0,y+(j-.5)*dy,z,w*a+.21,dy+.08,.205,plaster,.043)
   }
   for(const side of [-1,1]){
    b.rod([side*w*.5,y,z+.068*t],[0,y+h,z+.068*t],.111,beam,6)
    b.rod([side*w*.45,y,z+.11*t],[side*w*.212,y+h*.475,z+.11*t],.066,oak,6)
   }
   b.box(0,y+h*.39,z+t*.123,.159,h*.896,.136,beam,.017)
  }
  tileRoof(b,w,d,y,h+.18,set)
 }
 function chimney(b,x,y,z){
  b.box(x,y,z,.682,2.492,.721,'db9470',.067)
  for(let j=0;j<5;j++)b.box(x,y+.96-.351*j,z,.74,.111,.765,'ffcc9a',.046)
  b.box(x,y+1.19,z,.913,.24,.923,'bb5c3a')
  b.box(x,y+1.298,z,.586,.093,.572,deep)
 }
 function house(b,id=0,type='home'){
  const big=type==='guild',smith=type==='smith',size=big?5.655:4.1,depth=big?3.8:3.042
  const h=big?3.281:2.721,rise=big?1.854:1.431
  const set=colors[id],front=depth*.5
  const skin=big?'fff1c9':smith?'ffd48d':['ffeed6','f9e7bc','fce0a3','ffc4a3','ffdb9f'][id]
  b.box(0,h*.5-.09,0,size,h+.02,depth,skin,.114)
  b.box(0,.13,0,size+.366,.609,depth+.184,'c38e64',.123)
  for(const level of [.53,h-.16])b.box(0,level,0,size+.256,.208,depth+.224,beam,.041)
  for(const side of [-1,1]){
   for(const x of [-1,1])b.box(x*size*.48,h*.5,side*front,.258,h,.238,oak,.063)
   for(const dz of [-.869,.849])archWindow(b,side*size*.5,1.639,dz,side*PI/2,.412,side>0)
  }
  gable(b,size,depth,h,rise,set)
  chimney(b,-size*.32,h+.491,-.68)
  if(!smith)door(b,0,front+.034,big?1.08:.826,big?'156791':set[0])
  else{
   b.rod([0,1.018,front],[0,1.018,front+.16],1.066,'61333a',26)
   b.box(0,.568,front+.074,2.133,1.122,.222,deep)
   b.rod([0,.78,front+.206],[0,.78,front+.241],.719,'f45c25',24)
   b.orb(0,.592,front+.218,.666,.472,.13,'ffb028',18,9)
   for(let j=0;j<9;j++){
    const t=j*PI/8
    spin(b,.986*cos(t),1.02+.986*sin(t),front+.234,t,()=>b.box(0,0,0,.353,.374,.36,'cf8666',.059))
   }
   for(let j=0;j<8;j++)b.orb(b.rand(-.718,.73),.287,front+.419,b.rand(.131,.203),.138,.166,b.pick(['453342','28515a','7a5249']))
  }
  for(const side of [-1,1]){
   const x=(big?1.857:1.439)*side
   archWindow(b,x,big?1.697:1.503,front+.024,0,big?.529:.392,true)
   planter(b,x,big?1.004:.923,front+.246,side>0?'d43147':'ffb538',big?1.427:1.045)
   b.box(x*.67,h*.5,front+.16,.156,h,.21,oak,.035)
   if(big){
    light(b,x*1.349,2.311,front+.493,.502)
    b.box(x*1.349,2.978,front+.233,.126,.116,.823,beam,.024)
    b.box(x*.713,h+.14,front+.171,.784,1.238,.224,sea,.067)
    b.star(x*.713,h+.11,front+.31,.293,'fff185')
   }
  }
  const crest=big?.784:.429
  medallion(b,0,h+.429,front+.327,crest,smith?'b23626':big?'196dbe':set[0])
  if(big){
   for(let s of [-1,1])wing(b,0,h+.484,front+.351,s,.779)
   b.box(0,.033,front+.891,3.17,.264,1.487,'e4bd99',.084)
   b.box(0,.168,front+.521,2.766,.187,1.206,'ffe5bf',.086)
   b.box(0,.169,front+1.576,1.536,.027,1.19,'d14831',.012)
   for(const x of [-.718,.718])b.box(x,.192,front+1.576,.064,.022,1.19,gold,.008)
   b.star(0,h+rise+.36,front+.529,.336,gold)
  }
 }
 function tower(b,i=2){
  b.rod([0,-.39,0],[0,4.68,0],1.663,plaster,18,1.361)
  for(const y of [.41,2.86,4.259,4.746]){
   const a=1.724-y*.041
   b.rod([0,y,0],[0,y+.154,0],a,y<4?'d1965d':beam,18,a+.078)
  }
  for(let j=0;j<6;j++){
   const a=turn*j/6
   b.at(1.422*sin(a),0,1.422*cos(a),a,()=>archWindow(b,0,3.56,0,0,.342,true))
  }
  door(b,0,1.596,.869,jade)
  roof(b,4.495,2.102,colors[i],7,2.705)
  b.rod([0,7.05,0],[0,8.52,0],.057,brass,8)
  b.star(0,8.542,0,.276,lightGold)
  b.tube([[0,8.212,0],[.331,8.08,.084],[.777,7.922,.166],[1.221,8.126,.278]],[.337,.281,.214,.003],'ed3336',9,t=>.381*t,.195)
 }
 function font(b){
  // A turquoise basin with a high narrow spout, kept below the skyline.
  for(const [r,y,h,col] of [[2.009,-.172,.282,'a57b64'],[1.951,.035,.234,'f8d29a'],[1.818,.173,.329,'d79658'],[1.733,.381,.094,'25c9ca'],[.608,.396,.435,white],[.391,.734,.786,plaster],[.882,1.283,.207,'e7a246'],[.834,1.445,.102,'62f2ed']]){
   b.rod([0,y,0],[0,y+h,0],r,col,40)
  }
  b.ring(0,.529,0,1.764,.143,white,48,9)
  b.ring(0,.548,0,1.563,.041,'7afffd',44,5)
  for(let j=0;j<20;j++){
   const t=turn*j/20
   b.at(1.816*sin(t),.345,1.816*cos(t),t,()=>b.box(0,0,0,.537,.307,.165,j%2?'d7a277':'e8ba8c',.068))
  }
  b.ring(0,1.525,0,.85,.093,white,36,7)
  b.ring(0,.722,0,.469,.099,gold,29,6)
  b.orb(0,1.538,0,.277,.208,.276,gold)
  for(let j=0;j<8;j++){
   const t=j*turn/8
   b.at(0,0,0,t,()=>{
    b.tube([[0,1.547,.696],[0,1.604,.871],[0,1.478,.999],[0,1.079,1.117],[0,.536,1.192]],[.072,.077,.072,.069,.089],j%2?'61edef':'80edfb',7)
    b.orb(0,.512,1.195,.178,.099,.186,'adfcf7',9,5)
   })
  }
 }
 function starDial(b){
  b.rod([0,-.152,0],[0,.192,0],1.757,'b78d68',24)
  b.rod([0,.162,0],[0,.407,0],1.615,'edc893',24)
  b.ring(0,.431,0,1.449,.089,gold,36)
  b.rod([0,.349,0],[0,.671,0],.883,sea,14,.73)
  b.rod([0,.655,0],[0,.835,0],.829,gold,14,1.014)
  b.rod([0,.81,0],[0,.912,0],1.042,'274183',18,.98)
  for(let j=0;j<8;j++){
   const t=turn*j/8
   b.at(0,0,0,t,()=>{
    b.box(0,.368,1.535,.359,.469,.405,'ffdea7',.073)
    b.orb(0,.596,1.535,.132,.158,.138,j%2?'47dce4':lightGold)
   })
  }
  for(let s of [-1,1]){
   b.rod([1.374*s,.354,0],[1.294*s,1.946,0],.174,brass,8,.123)
   b.orb(1.31*s,1.973,0,.189,.18,.187,lightGold)
  }
 }
 function astrolabe(b){
  plate(b,0,0,0,1.243,.066,brass)
  b.scope(transform(0,0,0,-.64,.39,.673),()=>b.ring(0,0,0,1.32,.058,gold,42))
  b.scope(transform(0,0,0,.82,-.625,-.108),()=>b.ring(0,0,0,1.42,.058,'8efefe',38))
  b.orb(0,0,0,.811,.811,.811,'2499df',22,12)
  for(let j=0;j<7;j++){
   const t=j*turn/7
   b.at(0,0,0,t,()=>b.star(0,.244*sin(t*2),.802,j===0?.392:.249,j%2?white:lightGold,.089,j%2?4:5))
   b.orb(1.246*sin(t),1.246*cos(t),0,.122,.122,.122,j%2?gold:white)
  }
 }
 function compassArch(b){
  for(const d of [-1,1]){
   b.at(d*2.365,0,0,0,()=>{
    b.rod([0,0,0],[0,2.991,0],.449,'ffe8bd',10,.376)
    for(const [y,r,c] of [[.107,.728,oak],[.431,.699,plaster],[.72,.489,brass],[2.606,.496,brass],[2.849,.619,plaster]]){
     b.box(0,y,0,r*1.835,.267,r*1.84,c,.064)
    }
    b.star(0,1.681,.466,.306,brass)
    b.box(.229*d,2.518,.334,.648,1.6,.109,'2673c7',.065)
    b.star(.222*d,2.111,.446,.214,gold)
    light(b,-d*.646,2.363,.318,.439)
    b.rod([0,2.97,0],[0,3.87,0],.404,'1779a0',12,.026)
    b.orb(0,3.891,0,.107,.111,.115,gold)
   })
  }
  for(let i=-5;i<=5;i++){
   const a=i*.207,x=2.581*sin(a),y=1.674+2.302*cos(a)
   spin(b,x,y,0,-a,()=>{
    b.box(0,0,0,.578,.544,.88,i%2?'f9d595':white,.075)
    b.box(0,.244,0,.585,.103,.896,brass,.039)
   })
  }
  medallion(b,0,4.058,.507,.724,'17aa95')
  for(let d of [-1,1])wing(b,0,4.071,.532,d,.767)
 }

 function bunting(b){
  for(let side of [-1,1]){
   const x=side*3.46
   b.rod([x,-.16,0],[x,3.697,0],.124,oak,8,.069)
   b.orb(x,3.846,0,.13,.199,.129,gold,8)
   b.rod([x,3.45,0],[x,3.68,0],.155,brass,8,.17)
   b.box(x,.236,0,.484,.579,.48,'e1af79')
  }
  streamers(b,[-3.46,3.58,0],[3.46,3.58,0],.669,cloth,10)
 }
 function seat(b){
  for(let x of [-.858,.858]){
   for(let t of [-.28,.28])b.box(x,.271,t,.154,.673,.185,beam)
   b.box(x,.51,0,.155,.143,.825,oak)
   b.rod([x,.398,-.277],[x,1.273,-.439],.074,beam)
   b.box(x,.711,0,.167,.093,.711,'9e501c')
  }
  for(let j=-1;j<=1;j++)b.box(0,.522,j*.25,2.147,.129,.228,j?'b56123':'ce7e2e')
  for(let j of [0,1])b.box(0,.871+j*.268,-.291-j*.053,2.113,.224,.097,j?'e99138':'c87123')
  for(let j of [-1,1])b.orb(j*.873,1.14,-.289,.046,.046,.022,white)
 }
 function quay(b){
  for(let i=-4;i<=4;i++){
   b.box(0,-.146,i*.494,3.198+b.rand(-.06,.087),.318,.474,b.pick(['c37536','d48842','bf6e38']),.051)
   for(let s of [-1,1])b.orb(s*1.094,.01,i*.494,.064,.019,.063,beam,7,3)
  }
  for(let s of [-1,1]){
   b.box(s*.963,-.423,0,.36,.374,4.693,beam)
   for(let j of [-1,1]){
    const x=s*1.551,z=j*1.877
    b.rod([x,-1.279,z],[x,.58,z],.207,oak,9,.195)
    b.rod([x,.58,z],[x,.663,z],.184,'eeac57',9)
    for(let t=0;t<3;t++)b.ring(x,.255+t*.086,z,.201,.051,'ffcf84',10,5)
   }
   Landmarks.rope(b,[s*1.551,.416,-1.877],[s*1.551,.416,1.877],.316,.043,'f3bc73')
  }
 }
 function lostStar(b){
  b.star(0,0,0,.536,'e87e0c',.214)
  b.star(0,0,.058,.476,'ffcc1d',.216)
  b.star(0,0,.128,.306,'ffed52',.188)
  for(let i of [-1,1])b.orb(i*.081,.018,.262,.031,.086,.034,deep)
  b.orb(-.178,.17,.214,.071,.042,.035,'fffdea')
 }
 function billboard(b){
  for(let s of [-.765,.765]){
   b.box(s,.927,0,.172,2.118,.194,beam)
   b.box(s,.087,0,.407,.406,.427,'cd9863')
  }
  b.box(0,1.323,0,2.044,1.317,.216,beam)
  b.box(0,1.323,.116,1.839,1.109,.083,'b06439')
  b.box(0,2.006,0,2.287,.212,.571,sea)
  for(let i=-1;i<=1;i++)spin(b,i*.562,1.346,.175,b.rand(-.12,.12),()=>{
   b.box(0,0,0,.477,.753,.043,white,.015)
   b.orb(0,.325,.027,.044,.044,.032,'d53227')
   b.star(0,.087,.03,.162,i===0?gold:jade)
   for(let j of [0,1])b.box(0,-.142-j*.12,.031,.272+j*.061,.038,.044,'d78040',.011)
  })
  medallion(b,0,2.137,.259,.317,jade)
 }
 function anvil(b){
  b.rod([0,-.075,0],[0,.561,0],.517,oak,12,.471)
  b.ring(0,.151,0,.49,.063,deep,13,5)
  b.box(0,.573,0,1.043,.218,.75,'384257')
  b.box(0,.84,0,.643,.583,.467,'4f5f74')
  b.box(0,1.074,0,1.334,.388,.638,'596484')
  b.box(0,1.263,0,1.349,.126,.651,'7989a2')
  b.tube([[-.53,1.064,0],[-.876,1.114,0],[-1.263,1.268,0]],[.263,.169,.039],'5f7186',10,0,1.081)
  b.star(0,1.087,.323,.143,lightGold)
 }
 function library(){
  const list={}
  const add=(name,draw)=>draw(list[name]=new Form(2812+23*Object.keys(list).length))
  add('landmarkGuild',b=>house(b,0,'guild'))
  add('landmarkForge',b=>house(b,4,'smith'))
  for(let i of [1,2,3,4])add('landmarkHome'+i,b=>house(b,i))
  add('landmarkTower',tower)
  add('landmarkArch',compassArch)
  add('landmarkBunting',bunting)
  add('landmarkDial',starDial)
  add('landmarkAstral',astrolabe)
  add('landmarkFont',font)
  add('landmarkLamp',lanternPost)
  add('landmarkNotice',billboard)
  add('landmarkSeat',seat)
  add('landmarkSkiff',Landmarks.skiff)
  add('pier',quay);add('anvil',anvil);add('lucky',lostStar)
  return list
 }
 return {library}
})()
