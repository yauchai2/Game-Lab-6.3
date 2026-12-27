'use strict'
// Modular town kit. All dimensions in metres. Doors point along positive Z.
// The game and the Blender assembly share these local meshes and pivots.
const CityKit=(()=>{
 const {Form,transform,tint,mix,V}=Sculpt,{sin,cos,PI,sqrt}=Math,turn=PI*2
 const {door,archWindow,light,roof,streamers}=Landmarks
 const oak='b36939',beam='793e27',deep='4d3030',white='fff7d9',plaster='ffe0a9',brass='d6802a',gold='ffbe28',lightGold='fff092',jade='12a585',sea='137590',iris='5845ab'
 const colors=[['ad4935','c9553a','d35e3c'],['187686','23aea5','32b7a9'],['395ba4','327ec9','458ed5'],['883d6e','bc4d79','de7188'],['86552f','cc7134','fa9138']]
 const cloth=['ce683e','4c9d89','edbd54','48899a','db9859']
 const spin=(b,x,y,z,rz,draw)=>b.scope(transform(x,y,z,0,0,rz),draw)
 const plate=(b,x,y,z,r,t,c)=>b.scope(transform(x,y,z,0,PI/2),()=>b.ring(0,0,0,r,t,c,32,7))
 // The guild keeps the route book. The smith hangs a working hammer.
 // The other gables have casements so no two roofs read as service signs.
 function eaves(b,x,y,z,n=7,side=1){
  let a=[x,y,z]
  for(let j=0;j<n;j++){
   const u=j/n,d=j%2?1:-1
   const p=[x+side*(.12*sin(j*1.1)-.21*u),y-.165*(j+1),z+.095*cos(j)]
   b.rod(a,p,.032,'566821',5)
   spin(b,...p,.66*d,()=>b.orb(.144*d,0,.051,.216-.036*u,.101,.094,b.pick(['578625','82b739','c5d84a']),7,4,.037,.12))
   if(j===2||j===5)Botany.bloom(b,p[0],p[1],p[2]+.078,.107,'ffeeb6',6)
   a=p
  }
 }
 function gableSign(b,y,z,big,smith){
  if(!big&&!smith){
   b.rod([0,y,z-.272],[0,y,z],.383,beam,18)
   b.rod([0,y,z],[0,y,z+.043],.291,'ffc24a',18)
   b.box(0,y,z+.076,.634,.069,.055,oak,.022)
   b.box(0,y,z+.076,.069,.634,.055,oak,.022)
   return
  }
  const h=big?.904:.679,w=big?1.726:1.148
  b.box(0,y,z,w,h,.236,beam,.102)
  b.box(0,y,z+.097,w-.124,h-.141,.124,big?'126953':'79322c',.052)
  for(const j of [-1,1]){
   b.box(j*w*.444,y,z+.166,.06,h*.7,.067,brass,.018)
   for(const k of [-1,1])b.orb(j*w*.441,y+k*h*.323,z+.196,.062,.062,.052,lightGold,7,4)
  }
  if(smith){
   spin(b,.03,y,z+.211,-.572,()=>{
    b.box(0,-.07,0,.108,.749,.093,'ffd185',.034)
    b.box(0,.209,.019,.685,.267,.172,'b9ced1',.034)
    b.box(0,.273,.098,.644,.083,.047,white,.016)
   })
   return
  }
  for(const s of [-1,1]){
   spin(b,0,y-.025,z+.202,.133*s,()=>{
    b.box(.283*s,-.037,0,.568,.571,.086,brass,.037)
    b.box(.265*s,0,.059,.524,.53,.063,white,.03)
    for(let k=0;k<3;k++)b.box(.252*s,.143-.125*k,.096,.311-k*.035,.033,.017,'bd8543',.006)
   })
  }
  b.box(0,y-.089,z+.311,.087,.617,.047,'d03923',.017)
  spin(b,.408,y+.195,z+.36,-.699,()=>{
   b.orb(0,.133,0,.138,.47,.078,'3ccdc0',11,6)
   b.rod([0,-.452,.043],[0,.46,.088],.033,lightGold,7,.012)
  })
 }
 function bell(b,x,y,z,k){
  b.scope(transform(x,y,z,0,0,0,k),()=>{
   b.rod([0,.237,0],[0,.795,0],.073,beam,8)
   b.ring(0,.355,0,.146,.062,brass,16)
   b.orb(0,.098,0,.388,.332,.388,gold,16,7)
   b.rod([0,-.418,0],[0,.106,0],.49,gold,22,.377)
   b.ring(0,-.377,0,.49,.071,lightGold,22)
   b.ring(0,-.241,0,.455,.023,brass,22)
   b.orb(0,-.513,0,.142,.166,.142,brass,10,6)
  })
 }
 function lanternPost(b,s=1){
  b.box(0,.178,0,.593,.44,.574,'c19e74',.103)
  b.rod([0,.26,0],[0,2.91,0],.149,beam,10,.114)
  for(const y of [.5,.65,2.479,2.967])b.rod([0,y,0],[0,y+.094,0],.161,gold,9)
  b.rod([.31*s,2.91,0],[-.83*s,2.91,0],.093,beam)
  b.rod([0,2.338,0],[-.558*s,2.91,0],.058,oak)
  b.orb(0,3.129,0,.138,.15,.138,gold)
  light(b,-.764*s,2.326,0,.46)
  b.rod([0,2.906,.051],[0,2.906,.134],.064,brass,7)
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
 // Each pantile is one rolled sheet with a curved, returned lip.
 // The lower third tucks under the next course. Both slopes use the
 // same vertex order in tile-local coordinates, including the eaves.
 function pantile(b,side,x,y,z,run,width,hue){
  const slices=6
  const first=b.size
  for(const [t,h,edge,up,l] of [
   [-.59,.006,-.08,1,.763],[-.334,.019,-.09,1,.921],[.413,.074,-.087,1,1.013],
   [.541,.076,.367,.93,1.052],[.582,.043,.983,.21,.968],[.578,-.018,.99,-.24,.78],[.53,-.052,.32,-.9,.717]
  ]){
   const start=b.size
   for(let i=0;i<=slices;i++){
    const a=(i/slices-.5)*PI,v=cos(a),round=t>.41?1:0
    const along=run*t+round*(v*.039-.018)
    const p=V(x+side*along,y+h+.079*v,z+side*a*width/PI)
    const n=V(side*edge,up,side*sin(a)*(.41*up+.21*edge))
    const id=b.pt(p,n,tint(hue,l*(.93+.092*v)))
    if(i&&start>first)b.quad(id-slices-2,id-slices-1,id,id-1)
   }
  }
 }
 function tileRoof(b,w,d,y,h,set){
  const dx=w*.5+.573,hip=Math.atan(h/dx),length=Math.hypot(dx,h)
  const spread=d+1.024,bands=5,columns=Math.ceil(spread/.638),tile=spread/columns
  for(const side of [-1,1]){
   // Gable rafters, contrasting fascia and lapped courses.
   spin(b,side*dx*.5,y+h*.5,0,-side*hip,()=>{
    b.box(0,-.159,0,length+.22,.292,spread+.086,beam,.071)
    b.box(side*length*.45,-.224,0,.192,.308,spread+.164,oak,.073)
    b.box(0,-.062,spread*.5+.023,length+.293,.255,.186,white,.057)
    for(let j=0;j<bands;j++){
     const u=.5-(j+.5)/bands
     for(let i=0;i<columns;i++){
      const col=tint(b.pick(set),b.rand(.972,1.033)-.041*j/bands)
      const z=(i-(columns-1)/2)*tile
      const a=side*(u*length+.033)
      pantile(b,side,a,.067+j*.011,z,length/bands,tile+.004,col)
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
   // A continuous plaster face leaves no horizontal seams in the gable.
   const face=(x,dy,l)=>b.pt(V(x,y+dy,z+.095*t),V(0,0,t),tint(plaster,l))
   const left=face(-w*.523,-.119,1),right=face(w*.523,-.119,1),peak=face(0,h+.081,.8)
   if(t===1)b.tri(left,right,peak)
   else b.tri(right,left,peak)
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
  if(!smith)door(b,0,front+.034,big?1.08:.826,big?'167868':set[0])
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
    b.box(x*.735,h-.072,front+.181,.505,.934,.126,'187262',.041)
    b.box(x*.735,h-.435,front+.244,.505,.085,.061,'ffd660',.013)
   }
  }
  gableSign(b,h+(big?.439:.284),front+.316,big,smith)
  if(big){
   for(let s of [-1,1])eaves(b,s*2.58,h+.139,front+.448,4,s)
   b.box(0,.033,front+.891,3.17,.264,1.487,'e4bd99',.084)
   b.box(0,.168,front+.521,2.766,.187,1.206,'ffe5bf',.086)
   b.box(0,.169,front+1.576,1.536,.027,1.19,'d14831',.012)
   for(const x of [-.718,.718])b.box(x,.192,front+1.576,.064,.022,1.19,gold,.008)
   b.rod([0,h+rise+.133,front+.46],[0,h+rise+.138,front+.607],.105,brass,9)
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
  b.orb(0,8.542,0,.116,.138,.116,gold)
  b.tube([[0,8.212,0],[.331,8.08,.084],[.777,7.922,.166],[1.221,8.126,.278]],[.337,.281,.214,.003],'ed3336',9,t=>.381*t,.195)
 }
 // Shared trajectory for the continuous jets and travelling highlights.
 const spring={count:8,level:.548,radius:t=>.699+.608*t,
  height:t=>1.558+1.174*t-2.184*t*t}
 const {water,stream,foam}=Sculpt.finish
 function pool(b,h,r,deep,rim){
  const n=48,center=b.pt(V(0,h,0),V(0,1,0),deep,water)
  let first
  for(const [f,col] of [[.58,deep],[.91,rim],[1,tint(rim,.88)]]){
   const row=b.size
   for(let i=0;i<n;i++){
    const a=i*turn/n
    b.pt(V(r*f*sin(a),h,r*f*cos(a)),V(0,1,0),col,water)
    const u=row+i,v=row+(i+1)%n
    if(first==null)b.tri(center,u,v)
    else b.quad(u-n,u,v,v-n)
   }
   first=row
  }
 }
 function font(b){
  // A low stepped basin. Both water surfaces clear their stone beds.
  for(const [r,y,end,col,R] of [[2.009,-.172,.11,'a57b64',2.01],[1.973,.067,.248,'ffe1b1',1.921],
   [1.828,.173,.428,'b57b50',1.858],[.629,.39,.668,'ffeab9',.566],[.47,.594,.794,white,.444],
   [.389,.723,1.258,plaster,.311],[.32,1.119,1.409,'edb871',.866],[.87,1.389,1.518,white,.852]]){
   b.rod([0,y,0],[0,end,0],r,col,40,R)
  }
  b.ring(0,.529,0,1.764,.143,white,48,10)
  for(let j=0;j<20;j++){
   const t=turn*j/20
   b.at(1.816*sin(t),.345,1.816*cos(t),t,()=>{
    b.box(0,0,0,.565,.277,.142,j%2?'dea773':'f4c68d',.043)
    if(!(j%5))b.orb(0,0,.052,.102,.103,.061,brass,9,5)
   })
  }
  b.ring(0,1.525,0,.85,.093,white,40,8)
  b.ring(0,1.395,0,.85,.042,gold,36,6)
  b.ring(0,.716,0,.461,.068,gold,29,6)
  pool(b,spring.level,1.69,'187e99','68ece2')
  pool(b,1.558,.812,'22a9b9','75ede4')
  for(let j=0;j<spring.count;j++){
   b.at(0,0,0,turn*j/spring.count,()=>{
    const p=[],width=[]
    for(let i=0;i<=10;i++){
     const t=i/10
     p.push([0,spring.height(t),spring.radius(t)])
     // The stream narrows as it accelerates away from the lip.
     width.push(.031+.049/(1+9.8*t*t))
    }
    b.tube(p,width,(i,t,n)=>mix('13a9cc','d7ffff',.34+.44*n.x+.154*cos(t*turn)),9,stream)
    const z=spring.radius(1)
    b.orb(0,spring.level,z,.176,.056,.164,'a7f8fa',10,4,.14,foam)
    b.orb(.053,spring.level+.038,z+.054,.079,.094,.077,'ddffff',7,5,.03,foam)
    b.orb(-.076,spring.level+.027,z+.022,.065,.078,.067,'c1f5ff',7,4,0,foam)
   })
  }
 }
 function readingDesk(b){
  // A tiny outdoor reading room. Books and bottles sit on the lower shelf.
  b.rod([0,-.141,0],[0,.161,0],1.693,'c19571',24)
  b.rod([0,.123,0],[0,.265,0],1.551,'efd4aa',24)
  b.box(0,.841,0,2.143,1.185,1.148,beam,.104)
  b.box(0,.811,.561,1.929,.932,.073,'493332',.027)
  for(let j=0;j<2;j++){
   b.box(0,.396+.433*j,.346,2.324,.086,.852,oak,.034)
   for(let i=-5;i<6;i++){
    if(j===1&&i< -1)continue
    const h=b.rand(.274,.392),x=.164*i
    const c=b.pick(['ab3d2a','f6a132','32725f','229879','6c527e','435c9a','d95b31'])
    b.box(x,.444+.433*j+h*.5,.687,.146,h,.294,c,.027)
    b.box(x,.477+.433*j,.834,.127,.046,.025,'e4ba77',.009)
   }
  }
  for(let j=0;j<3;j++)b.box(-.581,.931+j*.113,.681,.605,.105,.338,[jade,brass,'ed9458'][j],.025)
  for(let s of [-1,1]){
   b.box(.986*s,.852,.67,.151,1.089,.177,'ac552c',.028)
   b.box(1.022*s,.411,0,.321,.251,1.39,brass)
  }
  b.box(0,1.363,0,2.629,.212,1.739,'99532e',.091)
  b.box(0,1.456,0,2.579,.108,1.71,'e99147',.038)
  b.box(0,1.49,0,1.543,.073,1.737,'0b816b',.032)
  for(let s of [-1,1]){
   b.rod([s*1.27,.179,.549],[s*1.27,.66,.549],.266,'bf5524',11,.364)
   b.ring(s*1.27,.651,.549,.332,.049,'ffb845',14)
   for(let j=0;j<9;j++)b.leaf(s*1.27,.625,.549,j*2.4,.422,.149,b.rand(.163,.562),.149,b.pick(['4f9022','168844','84bb2a']),.153)
   Botany.bloom(b,s*1.263,1.158,.591,.174,s<0?'ffe13d':'ff7a4e',7)
  }
  // Wax lights and a little blue ink pot.
  b.orb(-1.057,1.59,.364,.151,.118,.151,'165c7b')
  b.ring(-1.057,1.693,.364,.089,.034,gold,12)
  for(let j=0;j<2;j++){
   const y=1.829+j*.253,z=.508-j*.334
   b.rod([1.071,1.469,z],[1.071,y,z],.089,white,10)
   b.orb(1.071,y+.105,z,.058,.119,.058,'ffb824',8,5,0,.154)
  }
 }
 function spellbook(b){
  // Local spine is horizontal to the desk, the page normal points at the camera.
  b.scope(transform(0,0,0,0,-.697,.038),()=>{
   for(const s of [-1,1]){
    b.at(0,0,0,-s*.367,()=>{
     b.box(s*.609,0,-.093,1.236,1.654,.18,'7e2e24',.071)
     b.box(s*.601,0,-.025,1.201,1.613,.097,gold,.047)
     b.box(s*.564,0,.109,1.128,1.487,.237,'ffcf7a',.089)
     b.box(s*.562,0,.227,1.102,1.446,.076,white,.038)
     for(let j=0;j<5;j++){
      if(s<0&&j<3)continue
      const width=j===4?.44:j===0?.53:.776
      b.box(s*(.196+width*.5),.392-j*.197,.271,width,.051,.015,j?'d3985d':'c74427',.006)
     }
     if(s<0){
      for(let side of [-1,1])spin(b,-.558,.189,.269,-.729*side,()=>b.orb(0,.158,0,.101,.23,.04,side>0?'129f76':'67bc39'))
      b.rod([-.559,.111,.28],[-.536,.501,.29],.025,'27885a')
     }
     if(s===1)b.box(.884,-.716,.29,.173,.514,.052,'ec4425',.018)
    })
   }
   b.rod([0,-.889,-.078],[0,.886,-.078],.124,'ba4c2e',11)
   for(const s of [-1,1])b.orb(0,s*.832,-.073,.124,.116,.132,gold)
  })
 }
 function carp(b){
  // A little enamel koi rocking in the top bowl. The fin roots sit
  // inside the body, even when the whole piece pitches on its pivot.
  const scales=(i,t,n)=>mix('ee6a16','ffdf5b',.52+.41*n.y-.095*cos(t*turn))
  const fin=(i,t,n)=>mix('d94313','ffb227',.32+.41*t+.2*n.y)
  b.tube([[-.564,-.316,0],[-.482,-.13,0],[-.381,.042,0],[-.234,.134,0],[-.09,.189,0],
   [.094,.201,0],[.24,.181,0],[.397,.122,0],[.511,.044,0],[.596,-.039,0],[.621,-.08,0]],
   [.105,.148,.218,.298,.351,.364,.342,.293,.221,.139,.076],scales,20,0,.872)
  for(const d of [-1,1]){
   b.tube([[-.465,-.166,0],[-.563,-.279,.089*d],[-.644,-.358,.197*d],[-.742,-.378,.345*d],[-.774,-.331,.401*d]],
    [.104,.136,.16,.109,.009],fin,10,0,.58)
   b.orb(.326,.241,d*.261,.098,.104,.061,'502e20',12,7)
   b.orb(.351,.288,d*.307,.032,.032,.021,white,8,5)
   b.orb(.239,.136,d*.315,.099,.043,.02,'ff7334',10,6)
   for(let i=0;i<3;i++){
    const x=.032-.103*i
    b.orb(x,.399-.048*i,d*(.296+.012*i),.047,.054,.034,'ffe082',8,5)
   }
   b.tube([[.035,.111,d*.259],[-.042,.081,d*.342],[-.177,.105,d*.421],[-.296,.166,d*.437]],
    [.089,.117,.091,.008],fin,11,0,.469)
  }
  b.tube([[-.347,.268,0],[-.249,.438,0],[-.191,.536,0],[-.098,.535,0],[.045,.484,0]],
   [.041,.109,.114,.087,.031],fin,12,0,.61)
  b.tube([[.589,-.054,0],[.621,-.094,0],[.636,-.127,0]],[.119,.128,.107],'ff9832',13)
  b.tube([[.626,-.119,0],[.657,-.181,0],[.676,-.28,0],[.677,-.414,0],[.659,-.691,0]],
   [.062,.061,.048,.044,.071],'63e9fa',9,stream)
 }
 function compassArch(b){
  for(const d of [-1,1]){
   b.at(d*2.365,0,0,0,()=>{
    b.rod([0,0,0],[0,2.991,0],.449,'ffe8bd',10,.376)
    for(const [y,r,c] of [[.107,.728,oak],[.431,.699,plaster],[.72,.489,brass],[2.606,.496,brass],[2.849,.619,plaster]]){
     b.box(0,y,0,r*1.835,.267,r*1.84,c,.064)
    }
    b.box(.229*d,2.518,.334,.648,1.6,.109,'a95031',.065)
    b.box(.229*d,1.888,.398,.648,.082,.064,gold,.021)
    light(b,-d*.646,2.363,.318,.439)
    b.rod([0,2.97,0],[0,3.87,0],.404,'1779a0',12,.026)
    b.orb(0,3.891,0,.107,.111,.115,gold)
   })
  }
  for(let i=-5;i<=5;i++){
   const a=i*.207,x=2.581*sin(a),y=1.674+2.302*cos(a)
   spin(b,x,y,0,-a,()=>{
    b.box(0,0,0,.607,.617,.944,i%2?'f9d595':white,.087)
    b.box(0,.244,0,.585,.103,.896,brass,.039)
   })
  }
  // The old city bell is visible from either side of the covered pass.
  for(const d of [-1,1]){
   eaves(b,1.92*d,3.761,.458,d<0?9:6,d)
   eaves(b,1.55*d,3.948,.468,d<0?4:6,d)
   b.rod([.721*d,4.34,0],[1.438*d,3.824,0],.134,beam,8)
  }
  b.box(0,4.33,0,2.19,.191,1.063,beam,.038)
  for(const d of [-1,1])spin(b,d*.568,4.645,0,-.343*d,()=>{
   b.box(0,0,0,1.296,.158,1.498,'74402a',.039)
   for(let i=-3;i<=3;i++)b.box(0,.133,.221*i,1.227,.23,.233,i%2?'199c88':'168d79',.099)
  })
  b.box(0,4.981,0,.236,.195,1.71,'41b395',.089)
  b.rod([0,4.381,.185],[0,4.381,1.123],.072,oak,9)
  // Two short swallowtails catch the same breeze as the bridge flags.
  for(const s of [-1,1]){
   const x=s*1.49
   b.rod([x-.36,3.5,.59],[x+.36,3.5,.59],.043,gold,8)
   b.box(x,3.02,.603,.61,.967,.092,'187f79',.036,.022)
   b.box(x,2.656,.655,.612,.075,.034,'ffdd80',.014,.022)
   for(const i of [-1,1])spin(b,x+i*.106,2.443,.6,i*.66,()=>b.box(0,0,0,.205,.287,.092,'187f79',.025,.022))
  }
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
 function letter(b){
  b.box(0,0,0,1.177,.82,.124,'b67536',.082)
  b.box(0,0,.048,1.118,.762,.121,'ffe7a7',.052)
  for(const d of [-1,1]){
   b.rod([d*.509,-.338,.102],[d*.032,.059,.113],.017,'eeaa59',5)
   b.rod([d*.501,.332,.114],[0,-.021,.111],.037,'c5853a',6)
   b.rod([d*.48,.358,.141],[0,.012,.135],.034,'fffce4',6)
  }
  b.rod([0,-.047,.093],[0,-.047,.174],.145,'b91f28',13)
  plate(b,0,-.047,.161,.109,.027,'eb3a1a')
  b.orb(0,-.034,.18,.056,.059,.019,gold)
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
   b.orb(0,.086,.043,.116,.112,.016,i===0?gold:jade)
   for(let j of [0,1])b.box(0,-.142-j*.12,.031,.272+j*.061,.038,.044,'d78040',.011)
  })
  b.box(0,2.144,0,2.366,.098,.659,'259e82',.032)
 }
 function anvil(b){
  b.rod([0,-.075,0],[0,.561,0],.517,oak,12,.471)
  b.ring(0,.151,0,.49,.063,deep,13,5)
  b.box(0,.573,0,1.043,.218,.75,'384257')
  b.box(0,.84,0,.643,.583,.467,'4f5f74')
  b.box(0,1.074,0,1.334,.388,.638,'596484')
  b.box(0,1.263,0,1.349,.126,.651,'7989a2')
  b.tube([[-.53,1.064,0],[-.876,1.114,0],[-1.263,1.268,0]],[.263,.169,.039],'5f7186',10,0,1.081)
  for(let s of [-1,1])b.orb(.515*s,1.074,.318,.041,.041,.045,'8a98a7',7,4)
 }
 // Tokens brought back from the regions sit on the fountain's stone lip.
 // They have their own meshes so only gifts actually earned need a draw call.
 function gift(b,n){
  b.rod([0,0,0],[0,.173,0],.32,brass,15,.27)
  b.ring(0,.175,0,.264,.047,gold,16)
  if(n===0){
   // A marigold from the returning beekeeper.
   b.rod([0,.14,0],[0,.621,.025],.061,'528835',9)
   for(const j of [-1,1])spin(b,j*.193,.328,0,j*.68,()=>b.orb(0,0,0,.221,.119,.113,'8ec432'))
   for(let j=0;j<8;j++)spin(b,0,.711,0,j*turn/8,()=>b.orb(0,.248,0,.149,.223,.163,j%2?'ffdb34':'ffac17',9,6))
   b.orb(0,.697,.091,.242,.23,.181,'ba5a0e',11,7)
   b.orb(-.081,.78,.238,.042,.04,.032,lightGold)
  }else if(n===1){
   // Fan shell, coral flutes, pearl.
   b.orb(0,.254,0,.46,.157,.341,'fe887b',12,6)
   for(let j=-3;j<=3;j++)spin(b,0,.28,-.099,j*.363,()=>{
    b.orb(0,.361,0,.147,.391,.149,j%2?'f66c64':'ffa37e',10,7)
    b.orb(0,.446,.118,.057,.271,.046,'ffd7aa',8,4)
   })
   b.orb(0,.506,.175,.25,.244,.241,'fff7d9',13,8)
   b.orb(-.068,.593,.38,.071,.065,.038,'ffffff')
  }else if(n===2){
   // A lantern mushroom with luminous turquoise spots.
   b.orb(0,.456,0,.302,.38,.268,'fff4ba')
   b.orb(0,.721,0,.514,.273,.466,'bb57c7',13,8)
   b.orb(0,.806,0,.457,.338,.447,'d462b8',13,8)
   for(const [x,y,z,r] of [[-.23,.942,.306,.11],[.191,.826,.397,.085],[.096,1.099,.187,.093]]){
    b.orb(x,y,z,r,r,r,'7cf9eb')
   }
   for(const d of [-1,1])b.orb(d*.098,.461,.25,.033,.061,.021,deep)
  }else if(n===3){
   // A little snow owl.
   b.orb(0,.548,0,.402,.437,.365,'adc9dc',12,8)
   b.orb(0,.729,.046,.386,.362,.33,'f7fcff',12,7)
   for(const j of [-1,1]){
    b.rod([j*.243,.918,0],[j*.335,1.17,0],.147,'c3e6f3',9,.014)
    b.orb(j*.166,.816,.333,.157,.164,.059,'e3eef3')
    b.orb(j*.161,.821,.376,.074,.09,.042,deep)
    b.orb(j*.365,.429,0,.126,.212,.151,'68a4d1')
   }
   b.rod([0,.698,.364],[0,.625,.49],.083,'ffb928',7,.024)
  }else{
   // A winged sun from the cloud harbour.
   for(const j of [-1,1])for(let k=0;k<3;k++){
    spin(b,j*(.285+k*.072),.443+k*.151,0,j*.49,()=>b.orb(0,0,0,.304,.119,.127,white))
   }
   b.orb(0,.624,.066,.346,.362,.194,'fc7f0a',15,8)
   b.orb(0,.662,.159,.31,.312,.181,'ffca27',15,8)
   b.orb(-.101,.769,.31,.07,.06,.021,lightGold)
   for(let j=-1;j<=1;j++)spin(b,0,.643,.07,j*.665,()=>b.rod([0,.334,0],[0,.56,0],.073,gold,6,.028))
  }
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
  add('landmarkLibrary',readingDesk)
  add('landmarkBook',spellbook)
  add('carp',carp)
  for(let i=0;i<5;i++)add('souvenir'+i,b=>gift(b,i))
  add('landmarkFont',font)
  add('landmarkLamp',lanternPost)
  add('landmarkNotice',billboard)
  add('landmarkSeat',seat)
  add('landmarkSkiff',Landmarks.skiff)
  add('pier',quay);add('anvil',anvil);add('letter',letter)
  add('landmarkBell',b=>bell(b,0,-.735,0,1.065))
  return list
 }
 return {library,spring,pantile}
})()
