'use strict'
// Houses and working landmarks for the high camera. No painted billboards.
// Doors, eaves, sails and the brass bell share their anchors with picking.
const TownFacades=(()=>{
 const {Form,transform,V,tint,mix}=Sculpt
 const {Z,buildings,districtPins}=TownProjection
 const {PI,sin,cos}=Math,TAU=PI*2
 function village(studio,contact,dynamic){
  let b=new Form(84762)
  function mount(x,v,a,size,r,fn){
   const d=size*r
   contact(x+.08*d,v,d*1.39,d*.98,.69)
   b.scope(transform(x,0,Z(v),a,0,0,size),fn)
  }
  function mast(x,y,z){
   b.rod([x,y,z],[x,y+1.79,z],.076,'af6e2b',9,.061)
   b.orb(x,y+1.86,z,.177,.177,.177,'ffc332')
   b.tube([[x+.05,y+1.49,z],[x+.54,y+1.51,z-.06],[x+.95,y+1.46,z+.16],[x+1.45,y+1.67,z+.14],[x+1.96,y+1.69,z-.08]],[.37,.39,.326,.264,.05],'ef3339',9,t=>t*.12,.31)
  }
  function arched(w,h,x,y,z,frame,door){
   for(const [d,c] of [[.098,frame],[0,door]]){
    b.box(x,y+(h-w/2-d)*.5,z-d*.35,w+2*d,h-w/2+d,.16,c,.062)
    b.rod([x,y+h-w/2,z-.042],[x,y+h-w/2,z+.068-d*.41],w/2+d,c,15)
   }
  }
  function roof(r,y,h,col){
   const ribs=[r*.99,r,r*.912,r*.738,r*.427,.111]
   const levels=[0,.119*h,.34*h,.56*h,.815*h,h]
   b.tube(levels.map(d=>[0,y+d,0]),ribs,(i,t)=>tint(col,.83+.167*t-(i%3===0?.084:0)),36)
   for(let j=0;j<2;j++)b.ring(0,y+levels[2+j],0,ribs[2+j],.039,tint(col,.729),36,5)
   b.ring(0,y+.103,0,r*.994,.076,tint(col,1.018),36,6)
   b.ring(0,y-.012,0,r*.958,.069,'a23223',36,6)
   b.orb(0,y+h,0,.185,.15,.185,'f8b43b')
  }
  // Mill at the head of the north path.
  const [millX,millV]=districtPins[0]
  mount(millX,millV,0,1.084,3.64,()=>{
   b.rod([0,.01,0],[0,.54,0],2.66,'cba876',32,2.51)
   b.ring(0,.48,0,2.505,.113,'ebd6a8',37)
   b.rod([0,.43,0],[0,4.28,0],2.45,'ffe6af',36,1.87)
   b.ring(0,4.18,0,1.96,.109,'8e4225',32)
   b.ring(0,3.94,0,1.932,.06,'c28348',32)
   for(const a of [-1.06,1.01,2.08,-2.06]){
    b.at(0,0,0,a,()=>{
     arched(.51,.92,0,1.62,2.205,'a46a38','4e6171')
     b.box(0,1.98,2.34,.529,.053,.054,'ffe7b6',.02)
     b.box(0,2.13,2.34,.054,.788,.06,'ffe7b6',.02)
    })
   }
   arched(.94,1.74,0,.22,2.365,'f4cf81','94512e')
   b.orb(.278,1.04,2.47,.089,.089,.092,'ffc039')
   roof(2.45,4.16,2.64,'f0412e');mast(0,6.75,0)
   b.rod([0,4.46,1.68],[0,4.46,2.64],.615,'b66931',16,.46)
  })
  const tower=studio.item(b)
  tower.geometry.translate(-millX,0,-Z(millV));tower.position.set(millX,0,Z(millV))
  b=new Form(8476)
  const rotor=new Form(131)
  for(let i=0;i<4;i++)rotor.scope(transform(0,0,0,0,0,i*PI/2),()=>{
   rotor.box(0,2.33,0,.226,4.57,.187,'b46f38',.069)
   for(const s of [-1,1]){
    rotor.rod([s*.191,.52,.038],[s*.805,4.51,.045],.054,'d09251',6,.065)
   }
   for(let j=0;j<5;j++){
    const u=j*.788+.883
    rotor.box(0,u,.097,.151+u*.331,.813,.132,j%2?'ffedcd':'fff1d1',.044)
   }
   rotor.box(0,4.51,.045,1.629,.122,.172,'f8d6a5',.047)
  })
  rotor.orb(0,0,.135,.785,.785,.413,'bc6326',20,12)
  rotor.orb(0,0,.331,.693,.693,.367,'ffb32c',20,12)
  rotor.orb(0,0,.594,.391,.391,.137,'ffcd45',15,9)
  const wheel=studio.item(rotor,studio.porcelain,false)
  let yaw=0
  function orient(angle){
   tower.rotation.y=yaw=angle
   wheel.position.set(millX+2.921*sin(yaw),4.835,Z(millV)+2.921*cos(yaw))
  }
  orient(0)
  wheel.scale.setScalar(1.088)
  dynamic.push(t=>wheel.rotation.set(-.415,yaw,.754-t*.409,'YXZ'))
  // A low lighthouse and a lantern with a warm rotating lens.
  const [lx,lv]=districtPins[2]
  mount(lx,lv,-.202,1,2.608,()=>{
   b.rod([0,.031,0],[0,.475,0],2.21,'e9ccb1',30,2.02)
   const walls=[.405,1.61,2.73,3.88,4.67]
   for(let i=0;i<4;i++){
    const h=walls[i],k=walls[i+1]
    b.rod([0,h,0],[0,k,0],1.884-.139*h,i%2?'ee4331':'fff1d3',32,1.884-.139*k)
   }
   b.ring(0,.419,0,1.8,.129,'e7b69c',30)
   arched(.722,1.306,0,.37,1.731,'ffcf85','864014')
   for(let a of [.83,-1.05])b.at(0,0,0,a,()=>{
    b.rod([0,3.19,1.28],[0,3.19,1.566],.231,'bf8452',14)
    b.rod([0,3.19,1.567],[0,3.19,1.62],.176,'265666',14)
   })
   b.rod([0,4.45,0],[0,4.68,0],1.47,'aa3827',32,1.67)
   b.rod([0,4.68,0],[0,4.86,0],1.68,'f45836',32)
   b.rod([0,4.85,0],[0,6.01,0],.864,'ffd669',24)
   for(let j=0;j<12;j++){
    const a=j*TAU/12
    b.rod([1.52*cos(a),4.78,1.52*sin(a)],[1.52*cos(a),5.35,1.52*sin(a)],.048,'b7512f',6)
    if(j%2===0)b.rod([.89*cos(a),4.73,.89*sin(a)],[.89*cos(a),6.08,.89*sin(a)],.08,'954d29',7)
   }
   b.ring(0,5.36,0,1.52,.056,'e58e4c',26)
   roof(1.39,5.95,1.48,'ec392d')
   b.orb(0,7.49,0,.241,.279,.241,'ffd34f')
  })
  const lens=new Form()
  lens.orb(0,0,1.006,.451,.44,.182,'fffabf',12,8)
  const glow=studio.item(lens,undefined,false)
  glow.position.set(lx,5.411,Z(lv))
  dynamic.push(t=>glow.rotation.y=t*1.92)
  function house(x,v,angle,scale,kind){
   mount(x,v,angle,scale,3.17,()=>{
    b.box(0,.28,0,4.061,.556,3.81,'d2a368',.16)
    b.box(0,1.287,0,3.972,2.32,3.748,'ffe4ae',.19)
    arched(.88,1.645,0,.19,1.874,'f2c374','965135')
    b.box(0,.119,2.072,1.67,.231,.68,'ddad6b',.1)
    b.orb(.243,.98,1.959,.086,.086,.086,'ffc02b')
    for(const s of [-1,1]){
     b.box(1.24*s,1.377,1.865,.696,.759,.168,'a9652f',.084)
     b.box(1.24*s,1.413,1.935,.521,.565,.063,'489196',.026)
     b.box(1.24*s,1.379,1.98,.573,.081,.079,'ffe5a8',.026)
     b.box(s*1.965,1.307,0,.144,.967,.885,'aa642c',.065)
     b.box(s*2.046,1.338,0,.06,.769,.74,'597270',.026)
    }
    const clay=kind==='forge'?'d84627':kind==='guild'?'db2727':'e73928'
    for(const s of [-1,1]){
     b.scope(transform(0,3.53,0,0,.588*s),()=>{
      b.box(0,-.104,1.32*s,4.735,.25,2.78,'9a4529',.082)
      // Same rolled eaves as the walking scene. Coarser spacing suits
      // a 45 px miniature and leaves room for the chimney and pennant.
      b.at(0,0,0,-PI/2,()=>{
       for(let i=0;i<5;i++)for(let j=0;j<4;j++){
        const cc=tint(clay,b.rand(.903,1.046))
        CityKit.pantile(b,s,(j*.683+.317)*s,.066+(4-j)*.016,(i-2)*.97,.682,.975,cc)
       }
      })
     })
    }
    for(let i=0;i<5;i++){
     const x=(i-2)*.969
     b.rod([x-.506,3.674,0],[x+.506,3.674,0],.233,tint(clay,i%2?.953:1.026),11,.19)
    }
    const cx=kind==='forge'?1.237:-1.219
    b.box(cx,3.336,-.583,.853,1.78,.9,'ffdfa2',.104)
    b.box(cx,4.139,-.583,1.001,.335,1.05,'fff0c4',.109)
    b.box(cx,4.313,-.583,.631,.055,.636,'7b4a2c',.026)
    if(kind==='guild')mast(1.244,3.76,0)
    if(kind==='forge')b.box(cx,4.588,-.583,.65,.785,.65,'874b30',.095)
   })
  }
  house(...buildings[0].slice(0,2),.202,.94,'guild')
  house(...buildings[4].slice(0,2),.059,.801,'forge')
  house(12.17,35.65,-.431,.88)
  house(23.92,21.24,-.319,.85)
  mount(21.99,35.17,.177,.659,2.523,()=>{
   b.rod([0,0,0],[0,2.407,0],1.984,'ffdea0',23,1.867)
   arched(.693,1.33,0,.075,1.926,'e0a866','9d5826')
   roof(2.392,2.294,2.183,'ee402b')
  })
  // Bell arch. Leave a clear opening through the middle of the path.
  mount(...buildings[1].slice(0,2),-.526,.846,2.895,()=>{
   for(const x of [-1.749,1.749]){
    b.box(x,1.597,0,.895,3.25,1.059,'ffdf9a',.165)
    b.box(x,.315,0,1.215,.67,1.407,'c69352',.09)
    b.box(x,3.163,0,1.232,.34,1.329,'d28e55',.113)
   }
   b.box(0,3.583,0,4.981,.584,1.255,'ad5623',.125)
   b.box(0,4.056,0,5.102,.567,1.598,'ef462a',.168)
   b.rod([0,3.352,0],[0,2.696,0],.17,'a2592b')
   b.tube([[0,1.807,0],[0,1.904,0],[0,2.15,0],[0,2.775,0],[0,2.943,0]],[.917,.9,.685,.565,.21],'ffb326',18)
   b.ring(0,1.85,0,.868,.1,'ffda3f')
   b.orb(0,1.585,0,.268,.256,.28,'a75322')
  })
  // The party's open book and the striped travelling outfitter.
  mount(...buildings[2].slice(0,2),.244,.821,2.406,()=>{
   b.rod([0,0,0],[0,1.024,0],1.681,'c69665',20,1.46)
   b.ring(0,.942,0,1.578,.162,'ffe2a2')
   for(const s of [-1,1])b.scope(transform(0,1.274,0,-.02,-.42,.165*s),()=>{
    b.box(s*.941,0,0,1.966,.27,2.405,'914161',.093)
    b.box(s*.912,.226,0,1.704,.286,2.16,'fff2c5',.092)
    for(let i=-1;i<2;i++)b.box(s*.968,.384,i*.408,1.173,.029,.083,'c99563',.014)
   })
  })
  mount(...buildings[3].slice(0,2),-.451,.993,2.62,()=>{
   b.box(0,.99,0,3.34,1.788,2.639,'c57e36',.173)
   b.box(0,1.58,1.441,3.67,.229,.564,'f5b463',.074)
   for(let j=-2;j<=2;j++){
    const shade=j%2===0?'f04831':'ffedc0'
    b.scope(transform(j*.787,2.779,-.105,0,.24),()=>{
     b.box(0,0,0,.8,.47,3.589,shade,.167)
     b.orb(0,-.133,1.664,.398,.384,.237,shade,10,6,.0,0,.92)
    })
   }
   for(const s of [-1,1]){
    b.rod([1.58*s,0,1.061],[1.58*s,2.568,1.061],.082,'7d4621')
    b.orb(1.21*s,.689,1.509,.451,.441,.178,'6f3616')
   }
  })
  mount(...buildings[5].slice(0,2),.284,.872,1.953,()=>{
   b.box(0,.74,0,2.931,1.422,1.393,'99531c',.105)
   b.scope(transform(0,1.701,0,0,-.431),()=>{
    b.box(0,0,0,3.257,.334,2.283,'cf843b',.121)
    b.box(0,.198,0,2.812,.061,1.989,'ffe195',.034)
    b.box(.326,.235,0,1.946,.038,1.367,'6acfc2',.042)
   })
   mast(-1.359,1.854,-.806)
  })
  mount(...buildings[6].slice(0,2),0,1,3.447,()=>{
   for(const [r,cnt] of [[3.49,24],[2.7,18]]){
    for(let i=0;i<cnt;i++)b.at(0,0,0,TAU*(i+.483)/cnt,()=>{
     b.box(0,.026,r-.413,2*PI*(r-.396)/cnt-.01,.221,.823,b.pick(['e1bd93','ebc6a0','dcb991','ebcfac']),.052)
    })
   }
   b.rod([0,-.006,0],[0,.074,0],3.418,'bfa176',40)
   b.rod([0,.03,0],[0,.503,0],2.009,'b78851',38,1.981)
   b.ring(0,.474,0,1.947,.224,'f8ddb4',38,9)
   b.rod([0,.457,0],[0,.526,0],1.756,'06a6c3',32)
   b.ring(0,.545,0,1.415,.03,'76eafd',28,5)
   b.rod([0,.528,0],[0,1.244,0],.621,'e1cca1',20,.317)
   b.ring(0,1.275,0,.682,.116,'ffefd3')
   b.rod([0,1.05,0],[0,1.351,0],.329,'8ce5e6',20,.738)
   b.orb(0,1.558,0,.306,.638,.32,'dbffff')
   for(let j=0;j<6;j++)b.at(0,0,0,j*TAU/6,()=>{
    b.tube([[0,1.28,.496],[0,1.31,.848],[0,1.165,.999],[0,.56,1.139]],[.114,.089,.067,.101],'9af5fa',6)
   })
  })
  studio.item(b)
  return orient
 }
 return {village}
})()
