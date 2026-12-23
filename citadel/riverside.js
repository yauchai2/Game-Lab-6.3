'use strict'
// Carved timber, enamel and linen for the four walks outside Windcross.
// X points east. All lengths are in metres.
const Riverside=(()=>{
 const {Form,transform}=Sculpt,{sin,cos,PI}=Math
 const oak='ad5b2d',dark='703727',honey='ffbd38',vanilla='fff2ce',mint='168d87',navy='124858',rope='ecbd6e',red='df4026'
 function board(b,i){
  b.box(0,-.129,0,1,.25,.997,[oak,'b6612b','c76837'][i],.021)
  b.box(0,-.054,0,1.012,.111,.947,['d58441','efaa59','dc9048'][i],.022)
  for(const d of [-1,1])b.rod([d*.398,-.007,0],[d*.398,.016,0],.025,dark,8)
 }
 function post(b,lamp){
  b.rod([0,-2.61,0],[0,.815,0],.146,dark,10,.139)
  b.rod([0,.065,0],[0,.834,0],.148,'af5c2a',10)
  b.rod([0,.759,0],[0,.841,0],.164,rope,10)
  b.ring(0,.122,0,.154,.02,navy,10,5)
  for(let i=0;i<3;i++)b.ring(0,.46+i*.075,0,.142,.041,i===1?vanilla:rope,10,5)
  if(!lamp)return
  b.rod([0,.803,0],[0,.939,0],.177,mint,10,.201)
  b.rod([0,.936,0],[0,1.27,0],.181,'fff29a',10,.205)
  b.rod([0,1.247,0],[0,1.455,0],.271,mint,10,.072)
  b.orb(0,1.43,0,.074,.124,.074,honey,8,6)
 }
 function grain(b){
  // Three heights in a sheaf. Tips share the game's directional wind.
  for(let j=0;j<6;j++){
   const x=b.rand(-.269,.269),z=b.rand(-.27,.27),h=b.rand(.44,.815)
   const top=x+.142
   b.tube([[x,-.084,z],[x+.035,h*.5,z],[top,h,z]],[.017,.021,.018],j%2?'c9881c':'e7b133',4,.182)
   b.leaf(x,.12,z,j*2.4,.263,.044,h*.52,.103,j%2?'f1b422':'d6aa2d',.25)
   b.orb(top+.027,h+.049,z,.062,.178,.065,j%2?'ffdf4a':'ffbb2a',6,4,.046,.32,.88)
   b.orb(top+.029,h+.132,z-.016,.035,.109,.031,'fff190',5,3,0,.36)
  }
 }
 function border(b){
  for(const d of [-1,1]){
   b.box(d*.831,.4,0,.188,1.01,.191,'fff1c9',.034)
   b.rod([d*.831,.873,0],[d*.831,1.052,0],.156,'edbc77',4,.032)
  }
  for(const k of [0,1])b.box(0,.273+k*.344,.09,1.725,.147,.112,k?vanilla:'eebd80',.029)
 }
 function loaf(b){
  b.orb(0,0,0,.354,.159,.183,(u,v,w)=>Sculpt.mix('a5430d','ffb645',.52+v*.45),14,7,.028,0,.763)
  for(const d of [-1,0,1])b.at(d*.16,.141,0,.53,()=>b.orb(0,0,0,.022,.018,.101,'ffefaa',7,4))
 }
 function oven(b){
  // A wood-fired stone oven and little pull-out bread counter.
  const cream='ffe4ad',clay='c97346'
  b.box(0,.36,0,3.042,1.096,1.834,clay,.124)
  for(let k=0;k<2;k++)for(let j=-2;j<3;j++)b.box(.598*j,.223+.435*k,.884,.569,.392,.184,k?'ea9554':'b35a31',.063)
  b.box(0,.868,0,3.184,.166,2.038,cream,.046)
  b.orb(-.131,.944,-.161,1.297,1.442,1.102,(u,v)=>Sculpt.mix('dc532c','ff9e34',.47+v*.47),21,12,.02,0,.831)
  b.rod([-.131,2,-.202],[-.131,3.21,-.202],.344,clay,12,.303)
  for(const y of [2.457,2.95,3.145])b.ring(-.131,y,-.202,.312,.077,y>3?cream:oak,12,5)
  b.orb(-.158,1.124,.789,.681,.769,.282,'632d26',21,10)
  for(let i=0;i<9;i++){
   const a=(i-4)*.39
   b.scope(transform(-.156+.767*sin(a),1.086+.813*cos(a),.918,0,0,-a),()=>{
    b.box(0,0,0,.287,i===4?.382:.29,.368,i%2?'e79755':'f7ce87',.034)
   })
  }
  for(let i=0;i<7;i++)b.orb(-.516+i*.116,1.152,.991,.067,.13+.076*(i%3),.093,i%2?'ffc32a':'ec5822',7,5,.1,.061)
  b.box(.116,.685,1.271,2.738,.154,.827,dark,.048)
  for(const i of [-1,1])b.box(i*1.117,.283,1.149,.186,.8,.266,oak,.063)
  b.box(.05,.767,1.226,2.574,.055,.751,mint,.029)
  for(let i=0;i<7;i++)b.box(-1.109+i*.386,.714,1.649,.157,.187,.062,vanilla,.025)
  for(let i=0;i<3;i++){
   const x=(i-1)*.802
   b.at(x,.927,1.37,i*.15,()=>loaf(b))
   if(i<2)b.at(x+.312,1.111,1.236,-.31,()=>loaf(b))
  }
  b.rod([1.553,-.02,.58],[1.553,2.14,.58],.074,dark)
  b.rod([1.553,2.01,.58],[2.346,2.01,.58],.067,oak)
  b.orb(1.989,1.586,.58,.483,.424,.079,navy,17,8)
  b.scope(transform(1.984,1.588,.652,0,-.89,.426),()=>loaf(b))
 }
 function spire(b){
  b.rod([0,-.2,0],[0,2.65,0],.161,dark,7,.067)
  for(const [y,r,h,c] of [[.976,.644,1.25,'598134'],[1.83,.585,1.35,'7fb13e'],[2.509,.49,1.38,'98c245']])
   b.orb(0,y,0,r,h,r,(u,v,w)=>Sculpt.tint(c,.95+.328*v-.036*u),11,7,.118,.052)
 }
 function straw(b){
  b.scope(transform(0,.509,0,.14,0,.075),()=>{
   b.box(0,0,0,1.398,1.033,1.165,'e9a323',.181)
   for(let i=0;i<16;i++){
    const a=b.rand(.01,.17),x=b.rand(-.64,.64),z=b.rand(-.52,.52)
    b.orb(x,.44+a*.39,z,.076,.071,.171,i%2?'ffc63a':'ffe477',6,4,.05,.059)
   }
   for(const i of [-1,1]){
    b.box(.412*i,.521,0,.075,.056,.976,'94602a',.02)
    for(const d of [-1,1])b.box(.412*i,0,d*.583,.075,.901,.035,'93632a',.017)
   }
  })
 }
 function stake(b){
  b.rod([0,-.139,0],[0,1.452,0],.054,'b5762d',7,.039)
  b.ring(0,.147,0,.1,.026,mint)
  b.box(0,1.177,.011,.127,.16,.08,'48aea7')
  for(let i=0;i<6;i++)b.leaf(0,.032,0,PI*i/3,.329,.073,.188,.159,i%2?'87c82d':'529837')
 }
 function orange(b,x,y,z,r){
  b.orb(x,y,z,r,r*.89,r,(u,v)=>Sculpt.mix('fa5f16','ffcb18',.55+v*.48),10,7,.02,0,.91)
  b.orb(x-.244*r,y+.501*r,z+.768*r,r*.189,r*.113,r*.096,'ffed9b',6,5)
  b.rod([x,y+.814*r,z],[x+.108*r,y+1.037*r,z],r*.079,'846529',6)
  b.scope(transform(x+.317*r,y+.968*r,z,0,0,.434),()=>{
   b.orb(0,0,0,r*.536,r*.158,r*.237,'52aa34',8,4)
  })
 }
 function tree(b){
  b.tube([[0,-.14,0],[.073,.534,.042],[-.16,1.306,0],[.075,2.341,0]],[.32,.267,.169,.14],
   (i,t)=>Sculpt.mix(dark,oak,t),9)
  for(let k=0;k<4;k++)b.at(0,0,0,k*PI*.5+.416,()=>{
   b.rod([.063,.24,0],[.485,.006,0],.177,oak,6,.031)
   b.rod([0,.954+.117*k,0],[.838,1.851+.168*(k%2),0],.132,'88371f',7,.071)
   b.leaf(0,.057,0,.143,.695,.222,.212,.279,k%2?'389237':'85b925',.124)
  })
 }
 function leaves(b){
  const canopy=(x,y,z,r,c)=>b.orb(x,y,z,r,r*.787,r*.86,
   (u,v,w)=>Sculpt.tint(c,.84+.398*v-.113*u+.063*w),13,8,.15,.08)
  canopy(-.095,.086,-.05,1.375,'529638')
  for(let i=0;i<6;i++){
   const a=i*PI/3+.163
   canopy(.747*sin(a),.14*sin(a*3),.716*cos(a),.836+(i%2)*.061,['76b92e','428d37','70b631'][i%3])
  }
  canopy(.184,.615,-.148,1.088,'82cc2c')
  canopy(-.55,.71,.057,.732,'97d32c')
  for(let i=0;i<11;i++){
   const a=i*2.403+.193,x=sin(a),z=cos(a)
   const h=(i*5%11)/8.8-.382,r=h>.59?1.158:1.448
   orange(b,x*r,h,z*r,.247-(i%3)*.023)
   b.leaf(x*r,h+.113,z*r,a+.81,.346,.131,.153,.091,'207430')
  }
  orange(b,-.076,1.34,-.238,.233)
  orange(b,.462,1.02,.477,.213)
 }
 function press(b){
  // A little cooper's house with an orange roof and a sliced-fruit sign.
  const {door,archWindow,light}=Landmarks
  b.rod([0,-.29,0],[0,2.711,0],2.054,'ffe8bc',22,1.994)
  b.rod([0,-.36,0],[0,.29,0],2.132,'ad5a2d',22)
  for(const y of [.31,2.44])b.ring(0,y,0,2.054,.122,honey)
  for(let i=0;i<12;i++){
   const a=i*PI/6
   if(i%2===1)b.rod([2.036*sin(a),.192,2.036*cos(a)],[2.036*sin(a),2.524,2.036*cos(a)],.103,oak)
   else if(i!==0)archWindow(b,2.024*sin(a),1.47,2.024*cos(a),a,.489,true)
  }
  door(b,0,2.051,.961,mint)
  light(b,1.006,1.817,1.914,.571)
  b.rod([0,2.514,0],[0,2.797,0],2.369,'af5428',24,2.531)
  b.orb(0,2.797,0,2.497,1.998,2.48,(u,v,w)=>Sculpt.mix('ec4920','ffb30e',.331+.709*v-.121*u),24,13,.034,0,.924)
  for(let j=0;j<22;j++){
   const a=j*PI/11
   b.orb(2.359*sin(a),2.722,2.359*cos(a),.305,.23,.304,j%2?'ffbe27':'ff9137',8,5)
  }
  b.rod([0,4.61,0],[.192,5.257,-.05],.151,'553322',10,.11)
  for(const d of [-1,1])b.scope(transform(.983*d,5.183,-.232,.167*d,0,.349*d),()=>{
   b.orb(0,0,0,1.041,.184,.471,d>0?'4c9826':'92ce32',13,6,0,.08)
   b.rod([-d*.806,.039,.139],[d*.584,.09,.1],.052,'c3e23d',6,.018)
  })
  b.rod([0,3.092,2.19],[0,3.092,2.556],.602,'eb8a13',16)
  b.rod([0,3.092,2.52],[0,3.092,2.603],.516,vanilla,18)
  for(let j=0;j<7;j++)b.scope(transform(0,3.092,2.619,0,0,PI*2*j/7),()=>{
   b.rod([0,.063,0],[0,.396,0],.014,'ff9f13',7,.155)
  })
 }
 function basket(b){
  b.rod([0,.009,0],[0,.531,0],.473,'bc672e',12,.611)
  b.ring(0,.51,0,.604,.054,rope,16,6)
  b.ring(0,.121,0,.517,.031,navy,16,5)
  for(let i=0;i<12;i++)b.at(0,0,0,i*PI/6,()=>b.rod([0,.089,.473],[0,.481,.607],.019,'88451d',6))
  for(let i=0;i<6;i++)orange(b,.338*sin(i*PI/3),.541,.338*cos(i*PI/3),.199)
  orange(b,0,.694,.061,.251)
 }
 function lighthouse(b){
  const chalk='fff6dc',crimson='ec3f29',deep='273f55'
  // A tapered plaster shaft with inset brass portholes. A faceted lens
  // turns inside the gallery, independent of the stationary roof and rails.
  b.rod([0,-.841,0],[0,.271,0],2.105,'aa6f43',24,2.179)
  for(let i=0;i<18;i++)b.at(0,.208,0,i*PI/9,()=>b.box(0,0,2.11,.696,.51,.215,'edd09b',.06))
  b.ring(0,.455,0,2.034,.168,chalk,32,7)
  for(let j=0;j<4;j++){
   const r=1.881-.174*j
   b.rod([0,.447+j*.951,0],[0,1.411+j*.951,0],r,j%2===0?crimson:chalk,24,r-.174)
  }
  for(let i=0;i<3;i++)b.box(0,.076+i*.167,2.386-.24*i,1.686-i*.124,.212,.464,i%2?chalk:'e9bd79',.051)
  b.at(0,.381,0,0,()=>Landmarks.door(b,0,1.734,.805,navy))
  Landmarks.light(b,-.948,1.897,1.527,.43)
  for(let j=0;j<8;j++){
   const a=PI*j*.25
   b.at(0,0,0,a,()=>{
    b.rod([0,2.861,1.341],[0,2.861,1.572],.267,'802f1e',15)
    b.rod([0,2.861,1.568],[0,2.861,1.611],.219,'15546c',16)
    b.scope(transform(0,2.861,1.589,0,PI/2),()=>b.ring(0,0,0,.236,.037,honey,16,6))
    b.orb(-.061,2.916,1.611,.05,.081,.036,'abffff')
    b.rod([0,4.233,1.337],[0,4.694,1.337],.043,deep,7)
   })
  }
  for(const [r,h,k,c] of [[1.386,4.11,.185,deep],[1.512,4.22,.119,mint],[.952,4.325,.149,'bb6b26'],[1.062,5.542,.161,deep]]){
   b.rod([0,h,0],[0,h+k,0],r,c,24)
  }
  b.ring(0,4.694,0,1.345,.055,navy,26,6)
  for(let i=0;i<6;i++)b.at(0,0,0,i*PI/3+.394,()=>{
   b.rod([0,4.385,.829],[0,5.593,.829],.051,deep,8)
  })
  b.rod([0,5.661,0],[0,6.372,0],1.129,red,22,.237)
  b.ring(0,5.677,0,1.026,.068,honey)
  b.rod([0,6.258,0],[0,7.491,0],.066,dark,9)
  b.orb(0,6.462,0,.217,.188,.217,honey)
  b.orb(0,7.496,0,.102,.123,.101,honey)
  for(let j=0;j<6;j++)b.box(.119+j*.203,7.204,0,.234,.462-.072*j,.063,j===2?chalk:crimson,.022,.048*j)
 }
 function optics(b){
  b.rod([0,-.514,0],[0,.515,0],.434,'fff2a6',15)
  for(let i=0;i<9;i++){
   const a=i*PI/4.5
   b.at(0,0,0,a,()=>b.box(0,0,.441,.295,.912,.12,i<3?'fff7b1':i%2?'26b7c9':'188bba',.042))
  }
  b.rod([0,0,.279],[0,0,.665],.441,honey,16,.393)
  b.orb(0,.02,.661,.316,.32,.056,'fffdd4',16,9)
  b.orb(-.089,.137,.702,.117,.131,.026,'ffffff')
 }
 function buoy(b){
  b.rod([0,-.144,0],[0,.443,0],.412,'996237',10,.385)
  b.rod([0,.364,0],[0,2.414,0],.194,navy,10,.127)
  b.rod([-.163,2.223,0],[.936,2.223,0],.128,mint)
  b.rod([0,1.578,0],[.527,2.189,0],.062,honey)
  for(let j=0;j<4;j++)b.ring(0,.483+.062*j,0,.19,.036,rope,12,5)
  b.orb(0,2.441,0,.156,.151,.156,honey)
  b.scope(transform(-.13,1.174,.201,-.23,PI/2),()=>b.ring(0,0,0,.373,.118,red,18,8))
 }
 function barrel(b){
  b.tube([[0,-.041,0],[0,.63,0],[0,1.171,0],[0,1.204,0],[0,1.204,0]],[.448,.542,.464,.453,.001],
   (i,t,v,j)=>j>2?'ce8d4b':i%2?'c17b43':'9e5930',14)
  for(const y of [.237,.943,1.17])b.ring(0,y,0,y>1?.44:.487,.05,navy,14,5)
 }
 function postbell(b){
  b.rod([0,0,0],[0,-.124,0],.051,navy)
  b.orb(0,-.344,0,.298,.245,.31,'ffcf33',16,9)
  b.rod([0,-.69,0],[0,-.329,0],.409,'ffb51c',18,.294)
  b.ring(0,-.668,0,.378,.062,'ffda6a')
  b.rod([0,-.671,0],[0,-.983,0],.039,navy)
  b.orb(0,-.936,0,.11,.144,.112,red)
 }
 function mooring(b){
  for(const d of [-1,1]){
   b.rod([d*.948,-.447,0],[d*.948,1.12,0],.122,oak,8)
   b.ring(d*.948,1.019,0,.121,.026,vanilla,9,5)
   b.rod([d*.948,.804,0],[d*.948,1.044,0],.127,red,9)
  }
  for(const y of [.395,.765])b.tube([[-.948,y,0],[0,y-.221,.073],[.948,y,0]],[.032,.044,.033],rope)
 }
 function parasol(b){
  // The posts leave a clear view from the benches to the water.
  b.rod([0,-.41,0],[0,.234,0],2.298,'c59962',10,2.248)
  b.rod([0,.226,0],[0,.332,0],2.178,'ffe2a2',10)
  b.ring(0,.291,0,2.233,.096,vanilla,10,6)
  for(let i=0;i<8;i++){
   const a=i*PI/4
   b.at(0,0,0,a,()=>{
    if(i!==0&&i!==1&&i!==7){
     b.rod([0,.325,1.816],[0,3.03,1.816],.111,vanilla,10)
     for(const [y,k] of [[.63,.16],[2.639,.15],[2.84,.16]])b.ring(0,y,1.816,k,.052,'cc813c',10,6)
     b.rod([0,.327,1.816],[0,.614,1.816],.163,mint,9)
    }
    b.rod([0,3.816,0],[0,2.905,2.31],.086,oak,8)
    if(i===4||i===3||i===5){
     b.box(0,.797,1.31,1.139,.157,.479,oak,.048)
     for(const d of [-1,1])b.box(d*.346,.528,1.319,.109,.48,.226,dark,.033)
     b.box(0,1.133,1.586,1.256,.319,.105,vanilla)
    }
    b.rod([0,2.91,2.039],[0,2.384,2.039],.022,honey,6)
    b.orb(0,2.384,2.039,.124,.163,.126,i%2?'ffb021':'f07d79')
    b.orb(0,2.201,2.039,.048,.058,.049,honey)
    b.scope(transform(0,3.567,1.136,.0,.438),()=>{
     b.orb(0,0,0,.876,.233,1.474,i%2?'e56575':'ff9191',16,7,.017,0,.777)
     b.orb(0,-.043,1.112,.594,.203,.476,i%2?'ffb596':'ffd395',11,6)
    })
   })
  }
  b.ring(0,2.941,0,2.067,.074,honey,24,6)
  b.rod([0,3.048,0],[0,4.206,0],2.123,'d64166',20,.062)
  b.orb(0,4.101,0,.423,.253,.423,honey)
  b.orb(0,4.381,0,.238,.306,.238,'9ce5d3')
 }
 function blossom(b){
  b.tube([[0,-.218,0],[-.106,.841,.056],[.186,1.723,0],[0,2.974,0]],[.36,.246,.21,.106],'70362a',9)
  for(let i=0;i<6;i++)b.at(0,0,0,i*1.047+.162,()=>{
   b.rod([0,.13,0],[0,.043,.728],.222,oak,8,.061)
   b.rod([0,1.148+.17*(i%3),0],[0,2.314,1.313],.154,'713230',7,.062)
   b.leaf(0,0,.263,.27,.723,.212,.18,.12,i%2?'7ebb38':'63a83f')
  })
  for(let j=0;j<12;j++){
   const a=j*2.396,r=j===11?0:1.421-.060*j,h=2.257+j*.147
   const w=b.rand(.914,1.161)
   b.orb(sin(a)*r,h,r*cos(a),w,w*.757,w*.857,(u,v,k)=>Sculpt.mix(j%3===0?'cc4964':'e45e76',j>8?'ffd7ce':'ffb8b8',.544+.39*v-.076*u),11,7,.256,.11)
   for(let d=0;d<3;d++){
    const t=a+.53*(d-1)
    b.orb(sin(a)*r+.921*sin(t),h+.12-.15*d,r*cos(a)+.806*cos(t),.134,.111,.124,d%2?'ffdde0':'fed1b8',7,4,.136,.127)
   }
  }
 }
 function lotus(b){
  b.orb(0,.028,0,.426,.043,.389,'54a85c',14,5)
  for(let i=0;i<8;i++)b.at(0,0,0,i*PI*.25,()=>{
   b.scope(transform(0,.122,.14,0,-.496),()=>{
    b.orb(0,0,0,.071,.057,.147,i%2?'fff2d7':'ff919d',9,5,.013,.04)
   })
  })
  b.orb(0,.187,0,.107,.092,.108,honey)
 }
 function rush(b){
  for(let i=0;i<7;i++){
   const a=i*2.39,h=b.rand(.36,.94),x=.22*cos(a),z=.193*sin(a)
   b.leaf(x,0,z,a,.288,.088,h*.716,.191,i%2?'4eb483':'93c947',.199)
   if(i%2)continue
   b.tube([[x,-.118,z],[x-.061,h*.47,z],[x+.056,h,z]],[.021,.022,.021],'91b856',5,.09)
   b.orb(x+.061,h-.09,z,.067,.21,.064,'b75a2d',7,5,0,.145)
  }
 }
 function keys(b,c){
  b.box(0,.02,0,.987,.18,1.484,'884334',.066)
  b.box(0,.093,0,.971,.109,1.441,honey,.052)
  b.box(0,.176,0,.912,.158,1.365,c,.107)
  for(const d of [-1,1])b.orb(0,.247,.521*d,.061,.043,.059,vanilla)
  for(let j=0;j<5;j++)b.at(0,0,0,j*PI*.4,()=>b.orb(0,.263,.126,.077,.022,.116,vanilla,8,4))
  b.orb(0,.277,0,.087,.025,.087,honey,8,4)
 }
 function library(){
  const lib={}
  const add=(name,draw)=>draw(lib[name]=new Form(304+17*Object.keys(lib).length))
  for(let i=0;i<3;i++)add('quay'+i,b=>board(b,i))
  add('quayLamp',b=>post(b,true))
  add('quayPost',b=>post(b,false))
  add('quayCord',b=>b.tube([[-.5,.544,0],[-.245,.391,0],[0,.34,0],[.245,.391,0],[.5,.544,0]],
   [.031,.039,.04,.039,.031],rope,7))
  add('goldWheat',grain);add('landmarkOven',oven);add('strawBale',straw)
  add('orchardFence',border);add('landmarkSpire',spire);add('paperStake',stake)
  add('landmarkCitrus',tree);add('landmarkPress',press);add('orangeTub',basket)
  add('landmarkBeacon',lighthouse);add('barrel',barrel)
  add('quayRailing',mooring);add('quayBell',buoy)
  add('landmarkParasol',parasol);add('landmarkCherry',blossom)
  add('lotus',lotus);add('rush',rush)
  add('lanePost',b=>{
   b.box(0,.172,0,.59,.437,.563,'c1a177',.106)
   b.rod([0,.27,0],[0,2.29,0],.14,dark,9,.106)
   for(const y of [.41,.486,1.97,2.155])b.rod([0,y,0],[0,y+.074,0],.146,y>1?rope:honey,8)
   b.rod([0,2.228,0],[0,2.33,0],.325,oak,10,.346)
   b.rod([0,2.311,0],[0,2.398,0],.341,honey,10,.278)
  })
  return lib
 }
 return {library,orange,leaves,optics,postbell,keys}
})()
