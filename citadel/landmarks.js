'use strict'
/*
 * One independent kit per region, in metres. Origin is the centre of the
 * footprint. All instances use the same transform for the game and Blender.
 * Moving accessories live in their own batches, pivoted at local (0,0,0).
 */
const Landmarks=(()=>{
 const {Form,transform,tint,mix}=Sculpt,{sin,cos,PI}=Math,TAU=2*PI
 const cream='ffebbe',dark='5d3834',oak='b5662f',paint='dd3931',gold='ffc03c',brass='d0882c',pine='07585d',tea='229785',blue='246fa9'
 function object(list,key,draw,seed=810){
  const b=list[key]=new Form(seed+key.length*35);draw(b)
  return b
 }
 const sideways=(b,x,y,z,fn)=>b.scope(transform(x,y,z,0,PI/2),fn)
 const tilt=(b,x,y,z,a,fn)=>b.scope(transform(x,y,z,0,0,a),fn)
 function hubcap(b,x,y,z,r=.6,c=blue){
  b.rod([x,y,z-.16],[x,y,z],r,c,20,r*.96)
  sideways(b,x,y,z,()=>b.ring(0,0,0,r,.084*r,gold,24))
  b.rod([x,y,z],[x,y,z+.163],r*.44,brass,6,r*.426)
  b.rod([x,y,z+.153],[x,y,z+.181],r*.258,gold,6)
 }
 function archWindow(b,x,y,z,a,r=.45,lit=false){
  b.at(x,y,z,a,()=>{
   const inner=lit?'ffd153':'214e64'
   for(const [k,h,c] of [[1,0,dark],[.82,.058,cream],[.68,.11,inner]]){
    b.box(0,0,h,2*r*k,r*2.1*k,.135,c,.058)
    b.rod([0,.87*r*k,h-.058],[0,.87*r*k,h+.068],r*k,c,15)
   }
   b.box(0,-1.06*r,.061,r*2.53,r*.25,.46,oak,.049)
   b.box(0,r*.24,.19,r*.113,r*2.56,.067,'884637',.023)
   b.box(0,.47*r,.19,r*1.72,r*.126,.061,oak,.02)
   b.orb(-r*.34,r*.98,.194,r*.11,r*.225,.03,'fff1ba',7,4)
  })
 }
 function door(b,x,z,k,c=tea){
  b.scope(transform(x,0,z,0,0,0,k),()=>{
   b.box(0,.95,-.04,1.97,2.14,.34,dark,.14)
   b.rod([0,1.81,-.2],[0,1.81,.13],.975,dark,24)
   for(let j=-3;j<=3;j++){
    const ht=1.76+.85*Math.sqrt(1-(j/3.6)**2)
    b.box(j*.229,ht*.5,.145,.228,ht,.13,tint(c,j%2?.91:1.04),.036)
   }
   for(const j of [-1,1])b.box(0,1+j*.54,.238,1.75,.138,.092,'cd7c37',.025)
   b.orb(.51,.98,.31,.112,.106,.11,gold,11,6)
   // Small glazed porthole, recessed behind a timber cross.
   b.rod([0,2.019,.192],[0,2.019,.261],.293,oak,16)
   b.rod([0,2.019,.257],[0,2.019,.282],.214,'ffcc53',16)
   b.box(0,2.019,.295,.516,.052,.045,dark,.019)
   b.box(0,2.019,.295,.051,.494,.041,dark,.019)
   b.box(0,.07,.39,2.16,.22,.94,'d19668',.081)
  })
 }
 function light(b,x,y,z,k,c='ffd24e'){
  b.scope(transform(x,y,z,0,0,0,k),()=>{
   b.rod([0,.82,0],[0,1.31,0],.064,dark,7)
   b.orb(0,.04,0,.466,.678,.466,c,10,7,.013,0,.72)
   for(let j of [-1,1]){
    b.rod([0,j*.52,0],[0,j*.62,0],.42,dark,10,.4)
    b.rod([0,j*.62,0],[0,j*.831,0],.4,brass,10,.16)
   }
   for(let i=0;i<5;i++){
    const a=TAU*i/5,x=cos(a)*.39,z=sin(a)*.39
    b.rod([x,-.53,z],[x,.53,z],.027,dark,5)
   }
   b.orb(-.16,.29,.447,.112,.21,.039,'fffff4',6,4)
  })
 }
 function rope(b,a,q,sag,r,c,n=12){
  const p=Array.from({length:n+1},(_,j)=>a.map((w,i)=>w+(q[i]-w)*j/n-(i===1?sag*sin(PI*j/n):0)))
  b.tube(p,p.map(()=>r),c,6,.022);return p
 }
 function streamers(b,a,q,sag,colors,n=7){
  const p=rope(b,a,q,sag,.038,'945427',n*2)
  for(let j=0;j<n;j++){
   const [x,y,z]=p[2*j+1]
   const col=colors[j%colors.length]
   b.at(x,y,z,b.rand(-.36,.31),()=>{
    b.tube([[0,.024,0],[0,-.1,.035],[.061,-.52,.14],[.12,-.81,.17]],[.057,.061,.038,.011],col,7,t=>.165*t,4.25)
    b.box(.029,-.065,.085,.323,.063,.053,cream,.021,.101)
   })
  }
 }
 function roof(b,y,r,colors,n=7,rise=2.75){
  for(let j=0;j<n;j++){
   const t=j/n,w=r*(1-t*.88),h=rise/n
   b.tube([[0,y-.07+j*h,0],[0,y+j*h,0],[0,y+.094+j*h,0],[0,y+j*h+h*1.41,0]],
    [w*.97,w,w*.99,w-r*.98/n],(i,f)=>tint(colors[j%colors.length],(.816+.183*f)*(.95+.055*cos(i*6.91))),22,0,1,.014)
  }
  b.rod([0,y+rise,0],[0,y+rise+.58,0],.116,brass,9,.095)
  b.orb(0,y+rise+.62,0,.17,.18,.17,gold)
 }
 function timberFence(b,c,poles=3){
  const w=2.6/(poles-1)
  for(let j=0;j<poles;j++){
   const x=j*w-1.3,y=b.rand(1.05,1.47)
   b.rod([x,-.21,0],[x,y,0],.18,c,9,.15)
   b.rod([x,y-.13,0],[x,y-.068,0],.16,cream,9)
  }
  for(const t of [.41,.92])b.box(0,t,.16,2.86,.17,.184,oak,.039,0,.04)
 }
 function windMill(b){
  b.tube([[0,-.52,0],[0,.32,0],[0,1.17,0],[0,4.21,0],[0,5.73,0]],[2.39,2.38,2.27,2,1.79],
   (i,t)=>mix('c59979','fff1bd',.16+.84*t),24)
  for(const [y,r,w,c] of [[.19,2.31,.23,'d89362'],[.64,2.29,.085,oak],[3.24,2.065,.15,'914b28'],[5.41,1.83,.184,oak],[5.59,1.87,.091,brass]]){
   b.ring(0,y,0,r,w,c,24)
  }
  for(let i=0;i<12;i++){
   const a=i*TAU/12
   if(i%2)archWindow(b,sin(a)*2.21,1.85,cos(a)*2.21,a,.38)
   if(i%3===1)archWindow(b,sin(a)*1.91,4.26,cos(a)*1.91,a,.32)
   if(i%2===0)b.rod([sin(a)*2.38,.34,cos(a)*2.38],[sin(a)*1.811,5.42,cos(a)*1.811],.083,oak,8)
  }
  door(b,0,2.33,.97,'328985')
  roof(b,5.53,2.47,['cd3b25','ef5332','d93820'],6,2.61)
  b.rod([0,5.12,1.61],[0,5.12,2.97],.29,dark,12)
  for(const i of [-1,1]){
   const x=i*1.59
   b.box(x,1.27,1.89,.93,.34,.67,oak,.074)
   for(let j=0;j<6;j++){
    const y=b.rand(1.52,1.84),u=x+b.rand(-.36,.36)
    b.orb(u,1.55,2.01,.23,.19,.198,'75b632',7,4,.13,.052)
    b.orb(u,y,2.056,.121,.138,.12,j%2?'fff7de':'ff6240',7,4,.046,.054)
   }
  }
 }
 function millSails(b){
  for(let j=0;j<4;j++)tilt(b,0,0,0,j*PI*.5,()=>{
   b.box(0,1.83,0,.17,4.1,.17,oak,.043)
   b.box(-.496,2.57,-.04,.884,2.33,.111,'fff4ca',.049,0,.035)
   for(let i=0;i<5;i++)b.box(-.478,1.44+.55*i,.061,.96,.058,.101,brass,.016)
   b.box(-.924,2.57,.037,.093,2.42,.148,oak,.033)
   b.box(-.489,3.395,.024,.814,.3,.087,'e84332',.014)
  })
  b.orb(0,0,0,.473,.473,.363,oak,14,7)
  hubcap(b,0,0,.39,.339)
 }
 function waterWheel(b){
  for(const j of [-1,1])sideways(b,0,0,j*.67,()=>{
   b.ring(0,0,0,2.01,.148,oak,32,8)
   b.ring(0,0,0,1.76,.069,'fab967',32,6)
  })
  for(let u=0;u<16;u++)tilt(b,0,0,0,TAU*u/16,()=>{
   b.box(0,2.11,0,.43,.12,1.57,u%2?'d88644':'ae5933',.042)
   if(u%2===0)for(let j of [-1,1])b.box(0,1,j*.67,.13,2.06,.13,'8a4728',.032)
  })
  b.rod([0,0,-2.6],[0,0,1.14],.24,dark,12)
  hubcap(b,0,0,1.19,.34,tea)
 }
 function basket(b){
  b.tube([[0,-.1,0],[0,.66,0],[0,.82,0]],[.54,.69,.71],(i,t)=>tint('e8a651',i%2?.68+.42*t:.89+.17*t),16)
  for(let y of [.17,.65,.78])b.ring(0,y,0,.53+y*.24,.047,'844427',18)
  for(let j=0;j<19;j++){
   const k=j*2.4,r=.51*Math.sqrt(j/19),x=cos(k)*r,z=sin(k)*r,y=1.13-.33*r
   b.orb(x,y,z,.218,.215,.207,j%4?'ea3c26':'feac19',9,5,.022)
   b.leaf(x,y+.187,z,k,.145,.055,.09,.04,'93b73a',0)
   b.rod([x,y+.173,z],[x+.027,y+.272,z],.019,'653117',5)
  }
 }
 function well(b,p){
  for(let i=0;i<3;i++)for(let j=0;j<12;j++){
   const a=j*TAU/12+i*PI/12
   b.at(1.25*sin(a),.19+i*.38,1.25*cos(a),a,()=>b.box(0,0,0,.66,.37,i===2?.48:.39,tint(p.stone,b.rand(.94,1.19)),.056))
  }
  b.rod([0,.5,0],[0,.62,0],1.113,'36dbe6',22)
  for(let side of [-1,1]){
   b.box(side*1.19,1.8,0,.177,3.53,.183,oak)
   tilt(b,side*.86,3.19,0,-side*.48,()=>{
    b.box(0,0,0,2.18,.18,2.35,oak,.042)
    for(let j=0;j<9;j++)b.box(0,.14,-1.02+j*.25,2.23,.194,.27,j%2?'d04a24':'ed652e',.073)
   })
  }
  b.rod([-1.56,2.36,0],[1.56,2.36,0],.1,'6e391e')
  b.rod([0,2.36,0],[0,1.29,0],.031,'d9974f',5)
  b.rod([0,1.1,0],[0,1.59,0],.27,oak,11,.34)
  b.ring(0,1.55,0,.337,.035,brass,12)
 }

 function tidePost(b,a=0,h=2.64,lantern=true){
  b.rod([0,-.35,0],[0,h,0],.37,oak,12,.31)
  b.rod([0,h-.045,0],[0,h+.031,0],.315,'f5bd70',12,.309)
  for(const y of [.33,.46,h-.372,h-.25,h-.13])b.ring(0,y,0,y<1?.372:.323,.061,'efb451',12,5)
  for(let j=0;j<5;j++)b.leaf(0,.2,0,j*2.4,1.06,.21,b.rand(-.18,.17),b.rand(.24,.62),'58b530',.06)
  if(lantern)b.at(0,h,0,a,()=>{
   b.box(.31,-.25,0,1.57,.165,.32,'ae542b')
   light(b,.897,-1,0,.64)
   b.rod([0,-.25,.07],[0,-.25,.341],.078,brass,7)
  })
 }
 function lifebuoy(b,x,y,z,r){
  sideways(b,x,y,z,()=>{
   b.ring(0,0,0,r,r*.29,'fb5135',32,8)
   b.ring(0,0,0,r*1.38,r*.052,cream,32,6)
   for(let j=0;j<4;j++){
    const a=j*PI/2+.54
    const pts=Array.from({length:7},(_,i)=>[r*cos(a+i*.106),0,r*sin(a+i*.106)])
    b.tube(pts,pts.map(()=>r*.3),'fff5db',10)
   }
  })
 }
 function shell(b,scale=1,col='ffada3'){
  b.scope(transform(0,.12,0,0,0,0,scale),()=>{
   for(let i=-5;i<=5;i++)tilt(b,0,0,0,i*.207,()=>{
    const t=1.91-.009*i*i
    b.tube([[0,0,0],[0,.53,.14],[0,t*.61,.21],[0,t*.89,.08],[0,t,-.04]],
     [.112,.147,.204,.226,.09],(j,u)=>mix(j%3?'e66f67':'d58558',col,.12+.93*u),9,0,1.21)
   })
   b.orb(0,.36,.35,.48,.48,.48,'fff5e7',16,10)
   b.orb(-.13,.64,.62,.108,.11,.112,'ffffff',7,5)
  })
 }
 function harbor(b){
  for(const d of [-1,1])b.at(2.3*d,0,0,0,()=>tidePost(b,d*1.93,4.46,false))
  b.box(0,3.89,-.108,6.15,.315,.54,'93471e',.07,0,.06)
  b.box(0,4.14,-.108,5.82,.19,.55,'cd7b3a',.06,0,.04)
  streamers(b,[-2.33,3.66,.125],[2.33,3.66,.125],.53,['ff6541',cream,blue,gold,tea])
  lifebuoy(b,-2.274,2.02,.55,.648)
  b.at(2.39,.05,.52,.05,()=>shell(b,.606))
  b.at(0,3.874,.215,0,()=>shell(b,.55,'fff1ca'))
  b.orb(0,4.042,.497,.106,.103,.105,'ffe5ae')
  light(b,1.76,2.871,.11,.628)
 }
 function dockFence(b,n){
  for(let j of [-1,1]){
   b.rod([j*1.35,-.26,0],[j*1.35,1.45,0],.166,oak)
   for(let i=0;i<3;i++)b.ring(j*1.35,1.04+i*.123,0,.168,.06,cream,9,4)
  }
  rope(b,[-1.35,1.23,0],[1.35,1.23,0],.49,.081,'e4a559')
  if(n)lifebuoy(b,-.56,.86,.169,.432)
 }
 function lightHouse(b){
  b.rod([0,-1.4,0],[0,.45,0],2.21,'626a6b',16,2.1)
  b.ring(0,.46,0,2.08,.18,'fbd594',22)
  for(let j=0;j<6;j++){
   const r=1.97-j*.115,y=.4+1.28*j
   b.rod([0,y,0],[0,y+1.283,0],r,j%2?'e53d30':'fff2c9',24,r-.115)
   if(j>1){
    const a=j*.99+.65
    archWindow(b,sin(a)*(r-.031),y+.51,cos(a)*(r-.031),a,.32,true)
   }
  }
  door(b,0,1.84,.92,blue)
  b.rod([0,8,0],[0,8.38,0],1.58,'1a4e60',20,1.96)
  b.rod([0,8.38,0],[0,9.98,0],1.17,'fbaf30',22,1.19)
  b.orb(0,9.13,0,1.243,.634,1.244,'fff2ad',22,7)
  for(let j=0;j<12;j++){
   const a=j*TAU/12,x=sin(a),z=cos(a)
   if(j%2)b.rod([1.21*x,8.29,1.21*z],[1.21*x,9.96,1.21*z],.097,'31414c')
   b.rod([x*1.86,8.21,z*1.86],[x*1.86,9.17,z*1.86],.059,'344a48',6)
  }
  b.ring(0,9.14,0,1.86,.063,'fff1ca',24)
  roof(b,9.98,1.86,['c83721','f64a31'],4,1.66)
  b.orb(0,12.56,0,.147,.169,.147,brass)
  b.tube([[0,12.335,.01],[.53,12.27,.148],[1.087,12.385,.019],[1.594,12.519,.121]],[.292,.206,.152,.017],'e53820',7,t=>t*.293,.238)
 }
 function skiff(b,wreck=false){
  // Compound hull with a turned-up prow, gunwales and a bowed canvas sail.
  const wood=wreck?'99512c':'e77f32'
  const line=[[-2.74,.88,0],[-2.31,.6,0],[-1.22,.47,0],[0,.41,0],[1.61,.52,0],[2.3,.84,0],[2.98,1.46,0]]
  b.tube(line,[.31,.73,.83,.88,.79,.51,.018],(i,t,v)=>mix('833e22',wood,Math.max(0,v.y+.19)),14,0,1.42)
  for(const sign of [-1,1]){
   const q=line.map(([x,y,z],i)=>[x,y+.37,sign*[.41,.925,1.14,1.19,1.069,.664,0][i]])
   b.tube(q,q.map(()=>.135),wreck?'e5a461':'fbe6ce',8)
   const p=q.map(([x,y,z])=>[x,y-.3,z*.984])
   b.tube(p,p.map(()=>.144),wreck?'723622':tea,9)
  }
  b.orb(-.09,1.073,0,2.54,.29,1.044,'995126',16,7,.038)
  for(const x of [-1.83,-.66,.51,1.62])b.box(x,1.21,0,.34,.1,1.89,'c58445',.04)
  b.rod([-.69,.8,0],[-.69,5.96,0],.138,oak,10,.071)
  b.rod([-2.21,4.62,.04],[1.57,4.62,.04],.092,oak)
  for(let j=0;j<(wreck?4:6);j++){
   const a=(j+.5)/6-.5
   b.tube([[a*3.53-.35,4.57,.11],[a*3.65-.27,3.81,.42],[a*3.89-.19,2.78,.58],[a*3.97-.07,2.04+b.rand(-.1,.16),.41]],
   [.28,.31,.33,.34],wreck?'f1cc84':(j===0||j===5)?'188c87':j%2?'c2d9cc':'d6e5d4',9,.041,.31)
  }
  // Tackle, stitched ochre hem and deck cargo, no badge on the sail.
  if(!wreck){
   for(let j=0;j<6;j++){
    const u=(j-2.5)/6
    b.rod([u*3.53-.35,4.62,-.114],[u*3.53-.35,4.414,.449],.034,'d79341',7)
    b.rod([u*3.979-.391,2.29,.533],[u*3.979+.229,2.29,.549],.034,'ebb350',7)
   }
   for(let i=0;i<3;i++)b.ring(.59,1.354+i*.065,.505,.276,.049,'e4b95e',15,5)
   b.box(-1.785,1.508,-.373,.665,.547,.652,'bb6020',.052)
   for(let j of [-1,1])b.box(-1.785+.203*j,1.508,-.373,.076,.572,.674,'eeb469')
   for(let x of [-2.307,2.166])b.rod([x,1.108,.25],[x,1.512,.25],.081,'77472b')
  }
  rope(b,[-.7,5.79,0],[2.75,1.53,0],.27,.029,'f0ce79')
  rope(b,[-.7,5.79,0],[-2.63,1.4,0],.21,.026,'eeae52')
  b.tube([[-.69,5.55,0],[.02,5.62,.11],[.64,5.46,.06]],[.377,.262,.017],wreck?'413236':'f7512a',8,.13,.23)
  if(!wreck)lifebuoy(b,-1.24,.92,1.15,.369)
 }
 function coral(b,col='ff7254'){
  for(let i=-3;i<=3;i++){
   const a=i*.35,h=1.95-.089*i*i+b.rand(-.4,.14),x=sin(a)*h
   const p=[[0,0,0],[x*.64,h*.46,.08*cos(a)],[x*.95,h*.77,.23*sin(3*a)],[x,h,.25*sin(3*a)]]
   b.tube(p,[.26,.185,.134,.087],(j,t)=>mix(col,'ffe699',t*t*.72),7,.045)
   b.orb(...p[3],.113,.14,.114,'ffb17d',7,4,0,.047)
   for(let k of [-1,1]){
    const q=p[2],xx=q[0]+k*.16,zz=q[2]+k*.26
    b.rod(q,[xx,q[1]+.328,zz],.103,col,6,.082)
    b.orb(xx,q[1]+.328,zz,.093,.118,.093,'ff9370',7,4)
   }
  }
 }
 function hibiscus(b){
  for(let i=0;i<9;i++)b.leaf(0,.19,0,i*2.4,b.rand(.76,1.32),.387,b.rand(-.23,.41),.28,i%2?'289a46':'66ac3d',.1,.34,5)
  for(let i=0;i<3;i++){
   const x=sin(i*2.4)*.53,y=b.rand(.49,1.04),z=cos(i*2.4)*.54
   const col=i===1?'ff7540':'fc3d37'
   b.rod([0,0,0],[x,y,z],.039,'549929',6)
   b.scope(transform(x,y,z,b.rand(-.4,.4),.67),()=>{
    for(let j=0;j<5;j++)b.at(0,0,0,j*TAU/5,()=>b.orb(0,.021,.266,.255,.115,.32,col,9,5,.086,.061))
    b.rod([0,0,0],[.08,.397,0],.039,gold,6)
    for(let j=0;j<5;j++)b.orb(.07+.053*cos(j*1.26),.38+b.rand(-.06,.039),sin(j*1.26)*.053,.049,.071,.048,'ffe746',6,4,.06,.051)
   })
  }
 }

 function lanternCap(b,x,y,z,r,hue=0){
  const col=['b964f6','4ed5e6','ff8fcf','9d86fc'][hue%4]
  const ink=mix('582490',col,.31)
  b.at(x,y,z,0,()=>{
   b.tube([[0,-.31*r,0],[0,-.23*r,0],[0,-.08*r,0],[0,.097*r,0],[0,.43*r,0],[0,.67*r,0],[0,.78*r,0]],
    [.21*r,.66*r,.974*r,r,.81*r,.51*r,.15*r],(i,t)=>t<.31?mix('ffe5b4',col,t*.29):mix(ink,col,t),22,.055,1,.038)
   b.ring(0,-.107*r,0,r*.966,.046*r,'ffdedc',28,5,.056)
   for(let j=0;j<20;j++){
    const a=TAU*j/20,u=r*.77
    b.rod([.21*r*sin(a),-.315*r,.21*r*cos(a)],[.919*r*sin(a),-.146*r,.919*r*cos(a)],r*.026,'ffe2da',5,r*.022)
    if(j%3===0){
     const l=b.rand(.16,.59)*r
     b.tube([[u*sin(a),-.16*r,u*cos(a)],[u*sin(a),-.21*r-l,u*cos(a)]],[.019*r,.013*r],'e6d6eb',5,.123)
     b.orb(u*sin(a),-.23*r-l,u*cos(a),r*.052,r*.081,r*.052,'8affeb',7,5,.022,.139)
    }
   }
   for(let i=0;i<21;i++){
    const a=i*2.4,w=b.rand(.048,.142)*r,d=r*Math.sqrt((i+.7)/21)*.861
    const h=r*(.8-.62*(d/r)**2-.17*(d/r)**4)
    b.orb(d*cos(a),h,d*sin(a),w,w*.56,w,'fff4cc',7,4,.09,.059)
   }
  })
 }
 function rootPillar(b,h=3,r=1,col=0){
  const q=x=>[.23*r*sin(x*4),h*x,.12*r*cos(x*6)]
  const p=[-.1,.11,.28,.51,.76,1].map(q)
  b.tube(p,[.71,.58,.45,.39,.43,.58].map(w=>w*r),(j,t)=>mix('5d4879','ffd2bb',t),13,.034,1,.092)
  for(let j=0;j<7;j++){
   const a=TAU*j/7,s=sin(a)*r,c=cos(a)*r
   b.tube([[.19*s,h*.59,.19*c],[.46*s,h*.26,.46*c],[.78*s,.22,.78*c],[1.36*s,-.09,1.36*c]],[.24*r,.19*r,.14*r,.043*r],'805e98',7)
  }
  const v=q(1)
  lanternCap(b,v[0],v[1],v[2],r*1.36,col)
 }
 function fungalDoor(b){
  for(const side of [-1,1]){
   b.scope(transform(side*2.27,0,0,0,0,side*.11),()=>rootPillar(b,side>0?3.33:4.11,.84,side>0?1:2))
   const q=[[side*2.56,.19,-.42],[side*2.21,2.34,-.13],[side*1.57,3.66,-.03],[side*.64,4.33,.21],[-side*.54,4.2,.25]]
   b.tube(q,[.65,.42,.38,.23,.09],(j,t)=>mix('533166','9779b9',t),11,.043,1,.12)
   for(let i=0;i<3;i++)b.leaf(1.67*side,3.52,-.14,i*1.644+.36,b.rand(.82,1.61),.39,.81,.24,i%2?'f756ab':'4fd5ce',.115)
  }
  b.tube([[-2.11,1.23,0],[-2.11,2.14,.34],[-1.53,3.24,.31],[-.88,3.61,.46],[0,3.74,.45],[.87,3.55,.45],[1.63,3.17,.37],[2.24,1.26,.15]],
   [.28,.21,.18,.14,.126,.15,.167,.27],'4fb1bf',8)
  for(let j=-3;j<=3;j++){
   const x=j*.43,y=3.67-.037*j*j,l=b.rand(.16,.62)
   b.rod([x,y,.47],[x,y-l,.47],.025,'97c5bd',5)
   b.orb(x,y-l,.47,.119,.162,.108,j%2?'f1b4f1':'7cffee',8,5,.034,.11)
  }
  sideways(b,0,3.84,.64,()=>b.ring(0,0,0,.579,.081,'e7b6f4',24))
  b.orb(0,3.77,.664,.121,.223,.097,'ffefbc')
  b.orb(0,3.958,.68,.356,.202,.207,'fe9578',14,7)
  b.orb(-.093,4.05,.828,.102,.071,.067,'ffebbb',8,5)
  b.orb(.163,3.98,.843,.057,.061,.044,'fff6ce',7,5)
 }
 function sporeHut(b){
  b.tube([[0,-.44,0],[0,.46,0],[.26,1.7,0],[.18,3.4,0],[.24,4.37,0]],
   [2.08,2.28,2.05,1.54,1.96],(i,t)=>mix('8157a2','ffe0bb',.39+.57*t),19,0,1,.05)
  lanternCap(b,.34,4.62,0,3.39,2)
  for(let d of [-1,1]){
   archWindow(b,d*1.67+.14,1.68,1.26,d*.91,.51,d===-1)
   rootStool(b,d*2.05,0,.74,.487,d===-1?1:3)
  }
  door(b,0,2.07,.964,'51346e')
  for(let j=0;j<8;j++){
   const a=j*1.96
   const u=2*cos(a),v=2*sin(a)
   b.leaf(u,.14,v,a,1.44,.43,.82,.33,'4dbe9f',.065)
  }
 }
 function rootStool(b,x,y,z,k=1,c=2){
  b.scope(transform(x,y,z,0,0,0,k),()=>rootPillar(b,1.88,.74,c))
 }
 function fallen(b){
  b.tube([[-1.52,.83,.09],[-1.19,.76,0],[.02,.84,-.11],[1.14,.69,.01],[1.48,.56,.17]],[.56,.62,.73,.67,.57],'624378',13,0,1,.09)
  b.rod([-1.49,.83,.09],[-1.56,.83,.09],.519,'ce9dbd',11)
  b.rod([1.41,.56,.17],[1.51,.56,.17],.531,'bc85ac',11)
  for(let i=0;i<6;i++)rootStool(b,b.rand(-1.32,1.28),1.07,b.rand(-.24,.41),b.rand(.15,.4),i)
  for(let j=0;j<10;j++)b.leaf(b.rand(-1.4,1.4),.48,.33,j*.67,b.rand(.43,1.23),.23,.14,.43,j%2?'89efdb':'35aaa8',.046)
 }
 function cocoon(b){
  b.tube([[0,-.23,0],[0,.26,0],[.11,1.63,0],[0,3.38,0],[.26,4.68,0]],
   [.72,1.55,1.71,.84,.03],(i,t)=>mix('3c7bc8','95fff5',t),16,.061,1,.12)
  for(let j=0;j<9;j++){
   const a=TAU*j/9,p=(a,r,h)=>[sin(a)*r,h,cos(a)*r]
   b.tube([p(a,1.23,.1),p(a+.25,1.64,1.28),p(a+.66,1.45,2.43),p(a+.97,1,3.46),p(a+.8,.4,4.36)],
    [.28,.19,.105,.07,.016],j%3?'cb77e7':'ffefd0',7,.082)
  }
  for(let j=0;j<8;j++)b.leaf(0,.23,0,j*2.4,2.5,.76,.69,.77,j%2?'b34497':'5868b3',.108,.23,5)
  // The cocoon bears its own moth.
  for(const d of [-1,1]){
   b.orb(.06+.264*d,2.47,1.89,.269,.29,.112,'ffed9e',10,6)
   b.orb(.06+.203*d,2.095,1.88,.209,.191,.102,'ffb960',10,6)
   b.orb(.06+.31*d,2.48,1.99,.111,.14,.037,'ffd088',9,5)
   b.rod([.06,2.54,1.99],[.06+.139*d,2.76,1.95],.024,'704466',6)
  }
  b.orb(.06,2.31,2.012,.081,.251,.08,'77437a',9,6)
 }
 function frost(b,x,y,z,r=1,col='9ef5ff'){
  b.scope(transform(x,y,z,0,0,0,r),()=>{
   for(let j=0;j<6;j++)tilt(b,0,0,0,TAU*j/6,()=>{
    b.box(0,.47,0,.097,1.01,.078,col,.041)
    for(let s of [-1,1])b.rod([0,.42,0],[s*.26,.69,0],.061,col,6,.04)
   })
   b.orb(0,0,0,.185,.183,.107,'fff8d9',8,4)
  })
 }
 function glacial(b,wide=false){
  const n=wide?8:4
  for(let i=0;i<n;i++){
   const a=TAU*i/n,d=i===0?0:b.rand(.31,.91)
   b.scope(transform(sin(a)*d,0,cos(a)*d,a,i===0?0:b.rand(.07,.52)),()=>{
    const h=i===0?4.36:b.rand(1.1,3.43),r=i===0?.72:b.rand(.246,.53)
    b.tube([[0,-.31,0],[0,h*.19,0],[0,h*.74,0],[.13,h,0]],[r*.86,r*1.12,r*.87,.028],
     (j,t)=>mix('325ec3','e2ffff',.71*t+.085+.19*cos(12.1*j)),6)
    b.rod([0,h*.74,r*.75],[.12,h,.03],.029,'ffffff',5,.01)
   })
  }
  b.orb(-.17,.14,.12,1.16,.39,1.03,'eefbff',11,6,.17)
 }
 function pineGate(b){
  for(const j of [-1,1]){
   b.at(2.31*j,0,0,0,()=>{
    for(let i=0;i<5;i++)b.box(0,.41+i*.78,0,1.13,.77,1.25,i%2?'93c8e0':'738ebc',.139,0,.03)
    b.box(0,3.82,0,1.43,.35,1.48,brass,.09)
    b.box(0,4.16,0,1.58,.39,1.67,'e5f8fa',.173)
    b.rod([0,4.18,0],[0,5.36,0],.516,'5ac9ff',6,.024)
    light(b,0,2.27,.874,.66)
    frost(b,0,3.33,.672,.389,cream)
   })
  }
  b.box(0,3.39,0,4.71,.67,.83,'345479',.091)
  b.box(0,3.84,0,4.76,.315,1.02,'f5f7fa',.143,0,.08)
  for(let i=-12;i<=12;i++){
   const x=i*.175
   b.rod([x,3.353,.39],[x,3.134-b.rand(.13,.71),.37],b.rand(.061,.14),'abe6ff',6,.008)
  }
  sideways(b,0,3.58,.592,()=>b.ring(0,0,0,.846,.11,gold,22))
  frost(b,0,3.58,.694,.82)
 }

 function house(b){
  for(let i=0;i<8;i++){
   const y=.17+i*.4
   for(let side of [-1,1]){
    b.rod([-2.81,y,side*1.87],[2.81,y,side*1.87],.233,i%2?'a34d2c':'b75c32',10)
    b.rod([side*2.43,y,-2.22],[side*2.43,y,2.22],.236,'9e5034',10)
   }
  }
  for(let i=0;i<8;i++){
   const y=3.27+i*.383,r=(8-i)*.314
   b.rod([-r,y,1.87],[r,y,1.87],.22,'ae5130',10)
   b.rod([-r,y,-1.87],[r,y,-1.87],.22,'ae5130',10)
  }
  for(let j of [-1,1]){
   tilt(b,1.49*j,4.37,0,-j*.882,()=>{
    b.box(0,0,0,4.88,.45,5.03,'35465d',.121)
    b.box(0,.36,0,4.95,.42,5.18,'e4f4ff',.195,0,.09)
    for(let k=0;k<12;k++){
     const x=(k-5.5)*.39
     b.orb(x,.486,2.52,.379,.22,.233,'eefdff',8,4,.118)
     b.rod([x,.286,2.51],[x+.29*j,-.06-b.rand(.12,.49),2.5],.082,'a9dff7',6,.02)
    }
   })
   archWindow(b,1.679*j,1.63,2.11,0,.486,true)
   archWindow(b,j*2.59,1.7,-.28,j*1.571,.51,false)
   b.orb(1.93*j,.2,1.86,.91,.49,.91,'eaf7ff',10,6,.088)
  }
  b.box(-1.67,5.21,-.56,.61,2.427,.74,'b25a3a',.086)
  b.box(-1.67,6.39,-.56,.79,.28,.94,'723f39')
  b.box(-1.67,6.56,-.56,.91,.19,1.15,'eefaff',.078,0,.065)
  door(b,0,2,.965,'bd2829');light(b,0,3.28,2.443,.61)
  frost(b,0,4.32,2.065,.69,'ffdd97')
 }
 function snowman(b){
  b.orb(0,.6,0,.86,.84,.85,'f0fbff',16,9,.036)
  b.orb(0,1.57,0,.71,.64,.693,'f8fcff',15,9,.025)
  b.ring(0,1.19,0,.57,.13,paint,16,7)
  b.box(.55,.93,.48,.31,.78,.16,paint,.073)
  b.rod([0,1.51,.54],[.14,1.43,1.31],.151,'ff8526',9,.021)
  for(let j of [-1,1]){
   b.orb(.253*j,1.68,.64,.068,.109,.071,'142541',8,5)
   b.rod([.57*j,.82,0],[j*1.13,1.43,0],.052,dark)
  }
  tilt(b,0,2.07,0,.221,()=>{
   b.rod([0,0,0],[0,.6,0],.412,'285e9a',14,.56)
   b.ring(0,0,0,.459,.09,'5eace0',18)
   b.ring(0,.242,0,.472,.053,'db3021',16)
  })
 }
 function marble(b,k=1,top=true){
  b.scope(transform(0,0,0,0,0,0,k),()=>{
   b.box(0,.24,0,1.813,.77,1.812,'b78658',.11)
   b.box(0,.59,0,1.894,.27,1.894,'ffefcf',.075)
   b.rod([0,.62,0],[0,4.32,0],.66,'fff3d2',16,.493)
   for(let j=0;j<10;j++){
    const a=TAU*j/10
    b.rod([.61*sin(a),.91,.61*cos(a)],[.49*sin(a),4.11,.49*cos(a)],.093,'edc891',7,.076)
   }
   for(const [y,r] of [[.78,.694],[.98,.648],[4.1,.57],[4.24,.748]])b.ring(0,y,0,r,.092,gold,18)
   b.box(0,4.39,0,1.575,.284,1.575,'ffe9c2',.048)
   if(top){
    b.orb(0,4.51,0,.59,.483,.59,brass,14,7,.017)
    b.rod([0,4.69,0],[0,5.02,0],.19,gold,10,.245)
    b.orb(0,5.241,0,.367,.571,.367,'7ddedb',8,5)
    b.ring(0,5.15,0,.37,.061,gold,13)
    b.orb(0,5.739,0,.118,.159,.118,gold)
   }
  })
 }
 function wing(b,x,y,z,flip,r){
  b.scope(transform(x,y,z,0,0,0,r),()=>{
   for(let j=0;j<4;j++){
    const lx=flip*(2.55-.431*j),h=1.79-.67*j
    b.tube([[0,0,-.1+j*.048],[lx*.48,h*.25-j*.15,j*.043],[lx*.81,h*.56-j*.066,j*.06],[lx,h,j*.088]],
     [.24,.363,.255,.016],j%2?'ffedc9':'fff9df',11,.043,.54)
   }
   b.tube([[0,.11,0],[flip*1.28,.59,.017],[flip*2.44,1.6,.037]],[.174,.11,.019],gold,10)
  })
 }
 function orbit(b,r=1){
  sideways(b,0,0,0,()=>{
   b.ring(0,0,0,r,.067*r,gold,48)
   b.ring(0,0,0,r*.73,.026*r,'fff3ca',40)
   for(let j=0;j<12;j++){
    const a=TAU*j/12
    b.rod([r*.82*sin(a),0,r*.82*cos(a)],[r*1.18*sin(a),0,r*1.18*cos(a)],r*.047,brass,7,r*.018)
    b.orb(r*cos(a),0,r*sin(a),r*.087,r*.115,r*.087,j%3?'ffce5b':'56e6e5',8,5)
   }
  })
  b.rod([.26*r,.39*r,0],[0,0,0],.024*r,'dd6e38',6,.156*r)
  b.rod([-.26*r,-.39*r,0],[0,0,0],.024*r,'fff3aa',6,.156*r)
  b.orb(0,0,r*.104,r*.116,r*.116,r*.1,'935228',9,6)
 }
 function sunGate(b){
  for(let j of [-1,1]){
   b.at(j*2.28,0,0,0,()=>marble(b,.8,false))
   wing(b,j*.98,3.65,0,j,.884)
   light(b,j*2.28,2.61,.542,.52,'5dedec')
  }
  sideways(b,0,2.56,-.55,()=>{
   b.ring(0,0,0,2.27,.198,'f3b733',36)
   b.ring(0,0,0,2.04,.061,'f8f0b6',36)
  })
  b.at(0,4.06,.05,0,()=>orbit(b,.985))
 }
 function pavilion(b){
  for(let j=0;j<3;j++)b.rod([0,.31*j-.12,0],[0,.31*j+.22,0],3.7-j*.32,j===1?'e5af6f':'ffedce',20)
  for(let j=0;j<8;j++){
   const a=j*TAU/8+PI/8
   b.at(sin(a)*2.54,.8,cos(a)*2.54,a,()=>marble(b,1,false))
  }
  b.rod([0,5.16,0],[0,5.81,0],3.44,cream,22,3.64)
  b.ring(0,5.67,0,3.64,.118,gold,22)
  b.tube([[0,5.76,0],[0,6.54,0],[0,7.98,0],[0,8.83,0],[0,9.39,0]],
    [3.13,3.06,2.43,1.16,.13],(j,t)=>mix(j%4?'dc9427':'eeb856','ffde68',t),36,0,1,.036)
  for(let j=0;j<8;j++){
   const a=j*TAU/8
   const coords=[[5.78,3.165],[6.54,3.112],[7.92,2.46],[8.85,1.2],[9.39,.13]].map(([y,r])=>[r*sin(a),y,r*cos(a)])
   b.tube(coords,[.083,.12,.139,.143,.112],cream,7)
  }
  b.rod([0,8.822,0],[0,9.899,0],.186,gold,11,.405)
  b.orb(0,10.054,0,.592,.736,.592,'9cf4ee',12,7)
  b.ring(0,10.064,0,.585,.089,gold,21)
  b.rod([0,10.65,0],[0,11.223,0],.255,gold,9,.049)
  b.orb(0,2.12,0,.93,.93,.93,'76dce9',17,10)
  b.ring(0,2,0,1.22,.09,gold,27)
  b.scope(transform(0,2.13,0,.836,.883,.12),()=>b.ring(0,0,0,1.084,.043,cream,26))
 }
 function drifting(b){
  b.orb(0,-.17,0,2.73,.81,2.05,'91c17a',15,7,.081)
  b.tube([[0,-4.92,0],[.41,-2.6,0],[0,-1.4,0],[0,-.31,0]],
    [.11,1.12,1.78,2.56],(i,t)=>mix('80599d','ffc986',t),11,0,1,.184)
  b.at(.3,.31,-.17,0,()=>marble(b,.81))
  for(let j=0;j<6;j++){
   const a=TAU*j/6
   b.orb(1.53*cos(a),.51,1.38*sin(a),.589,.43,.59,'e5b042',8,5,.144,.074)
  }
 }

 function library(ch){
  const list={},p=Masonry.themes[ch]
  const add=(k,fn)=>object(list,k,b=>fn(b,p))
  if(ch===0){
   add('landmarkMill',windMill);add('sails',millSails);add('wheel',waterWheel)
   add('basket',basket);add('landmarkWell',well)
   add('vineFence',b=>timberFence(b,'955e34'))
  }else if(ch===1){
   add('arch',harbor)
   add('pillar',b=>tidePost(b,.07,3.12))
   add('ruin',b=>tidePost(b,0,1.73,false))
   add('wall',b=>dockFence(b,true));add('lowwall',b=>dockFence(b,false))
   add('spire',b=>{coral(b);b.at(.53,.07,.414,0,()=>shell(b,.72))})
   add('landmarkTower',lightHouse)
   add('landmarkBoat',b=>skiff(b));add('landmarkWreck',b=>skiff(b,true))
   add('shell',b=>shell(b,.75));add('coral',b=>coral(b))
   add('reef',b=>coral(b,'ba72d4'));add('hibiscus',hibiscus)
   add('driftstar',b=>b.scope(transform(0,.009,0,0,-PI/2),()=>b.star(0,0,0,.386,'ff7b36',.115)))
   add('mooring',b=>lifebuoy(b,0,.45,0,.48))
  }else if(ch===2){
   add('arch',fungalDoor);add('pillar',b=>rootPillar(b,3.24,.85,1))
   add('spire',b=>rootPillar(b,4.51,1.36,2))
   add('ruin',b=>rootPillar(b,1.87,.81,3))
   add('wall',fallen);add('lowwall',fallen);add('landmarkHome',sporeHut)
   add('landmarkCocoon',cocoon);add('landmarkMother',b=>rootPillar(b,5.04,3.017,2))
  }else if(ch===3){
   add('arch',pineGate);add('pillar',b=>glacial(b,false));add('spire',b=>glacial(b,true))
   add('landmarkLodge',house);add('snowman',snowman)
   add('wall',b=>{timberFence(b,'663238');b.box(0,1.119,.134,2.93,.231,.43,'f8fcff',.106,0,.117)})
   add('landmarkIce',b=>{glacial(b,true);b.at(1.93,0,-1.65,.39,()=>glacial(b,false))})
  }else{
   add('arch',sunGate);add('pillar',b=>marble(b,.83));add('spire',b=>marble(b,1.25))
   add('ruin',b=>marble(b,.31,false))
   add('landmarkPalace',pavilion)
   add('landmarkOrrery',b=>orbit(b,3.14))
   add('landmarkIsle',drifting)
   add('landmarkWing',b=>{for(let j of [-1,1])wing(b,0,1.41,0,j,1.17);b.orb(0,1.47,.277,.497,.631,.312,'8deaff',11,5)})
  }
  return list
 }
 const install=s=>library(s.chapter)
 return {library,install,hubcap,archWindow,door,light,streamers,roof,rope,wing,marble,orbit,basket,skiff}
})()

