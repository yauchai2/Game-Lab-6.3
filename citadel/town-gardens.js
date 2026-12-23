'use strict'
// Soft, clustered silhouettes first. Leaves, the small hedge flowers and the
// orange pips are picked out by the sun when the camera flies in closer.
const TownGardens=(()=>{
 const {Form,transform,tint,mix}=Sculpt,{Z}=TownProjection
 const {PI,sin,cos,sqrt}=Math,TAU=PI*2
 const orchard=[[7.26,11.06,1.67],[10.17,10.03,1.94],[12.73,12.21,1.58],[15.83,9.38,1.87],[18.88,8.43,1.79]]
 const sakura=[[39.83,35.35,2.21],[45.49,33.51,1.97],[51.93,35.66,2.26],[53.4,39.89,1.67],[41.32,41.16,1.84]]
 const copses=[
  [5.69,12.16,.67],[7.93,14.29,.97],[13.24,8.23,.85],[19.67,12.46,.51],
  [36.64,10.77,1.35],[39.15,9.73,1.51],[42.05,8.41,1.52],[44.01,7.89,1.24],[54.8,9.19,1.05],[57.45,11.86,1.58],[58.65,14.39,1.28],[45.8,19.31,.82],
  [68.31,13.72,1.07],[71.12,9.03,.99],[72.52,7.05,.72],[77.6,12.18,.73],[79.41,10.56,.7],[71.48,24.69,1.32],[55.43,29.08,1.029],[57.66,28.76,.81],[69.86,25.47,.73],[67.04,20.42,.61],
  [8.96,31.35,1.43],[10.05,32.65,.87],[11.89,25.01,.71],[21.42,23.64,.707],[24.04,18.99,1.09],[26.12,18.39,1.37],[31.37,20.66,.8],[32.53,30.06,.87],[30.88,32.08,1.06],[29.11,36.26,.72],[26.82,38.79,1.14],[20.11,40.08,1.38],[17.32,39.66,1.41],[11.39,37.69,.8],[12.77,32.91,.54],
  [37.87,38.97,.91],[47.61,41.81,.94],[58.16,38.24,.68]
 ]
 const flowers=[
  [10.29,14.62,.39],[15.55,11.87,.374],[19.91,11.91,.29],[6.37,10.34,.251],
  [38.08,15.94,.378],[42.62,19.38,.421],[47.52,19.07,.259],[56.61,13.71,.29],[53.14,7.76,.33],[40.36,10.91,.31],
  [70.61,10.83,.49],[77.86,11.84,.306],[78.29,8.43,.31],[62.95,27.87,.423],[54.24,26.29,.27],[69.22,19.99,.224],
  [42.57,34.15,.31],[48.91,34.48,.461],[48.47,40.53,.31],[56.29,35.14,.313],[37.19,38.03,.268],[60.19,37.9,.31],
  [10.71,32.98,.263],[16.46,38.02,.357],[21.31,31.99,.358],[28.46,36.67,.269],[31.82,31.11,.326],[28.63,28.46,.247],[20.87,23.65,.29],[16.71,29.66,.27],[17.77,26.78,.32],[27.64,20.82,.322],[31.78,25.47,.27],[15.58,20.91,.314]
 ]
 function grove(studio,contact){
  const b=new Form(96674)
  function tree(x,v,r,kind=0){
   contact(x+.12*r,v,1.43*r,r*1.09,.73)
   const pink=kind===2
   b.scope(transform(x,.013,Z(v),0,0,0,r),()=>{
    b.tube([[0,0,0],[-.026,.41,.023],[.081,.804,0],[.053,1.346,0]],[.182,.111,.129,.07],pink?'7f4931':'855120',8)
    const top=pink?1.292:1.033
    if(pink){
     b.rod([0,.537,0],[-.421,1.069,.102],.086,'8c4d31',7,.048)
     b.rod([0,.701,0],[.392,1.063,.172],.087,'955031',7,.053)
    }
    const leaf=(a,h,s)=>mix(a,h,Math.min(1,Math.max(0,s)))
    const a=pink?'c43b6d':kind===1?'166120':'1e6c22'
    const d=pink?'ffadc3':kind===1?'9ac91d':b.pick(['83c31d','9dcc23','85c521','a8ce25'])
    function tuft(i,j,k,R,col,main){
     const hue=col||(pink?b.pick(['ff8fac','ffacc2','ffb0c0','ffafbe','ff92a3']):tint(d,b.rand(.917,1.071)))
     b.orb(i,j+top,k,R*(pink?1.12:1),R*(pink?.956:1.185),R,(x,y,z,w)=>{
      const t=.559+.44*y+.598*j-.149*z-.105*x
      return tint(leaf(a,hue,t),.925+.081*y+.417*(w-1))
     },main?12:8,main?8:5,pink?.19:.138,0,.97)
    }
    tuft(0,0,0,.861,d,true)
    const count=pink?11:7
    for(let i=0;i<count;i++){
     const a=i*TAU/count
     tuft(.639*cos(a),b.rand(-.161,.132),.617*sin(a),b.rand(.368,.506))
    }
    for(let j=0;j<(pink?8:4);j++){
     const a=j*2.4,dist=pink?.497:.434
     tuft(dist*cos(a),b.rand(.35,.529),dist*sin(a),b.rand(.361,.521))
    }
    tuft(.033,.688,-.083,.41)
    if(pink){
     for(let j=0;j<49;j++){
      const t=j*2.4,z=b.rand(-.612,.959),a=sqrt(1-z*z)
      const [u,h,k]=[.899*a*cos(t),.895*a*sin(t),.899*z]
      if(h<-.35||k<-.7)continue
      const y=top+h*.991
      b.orb(u,y,k,.178,.169,.173,h>.53?'ffc7d1':'ff91a9',6,4,.139)
     }
    }
    if(kind===1){
     const start=b.rand(-1,1)
     for(let j=0;j<5;j++){
      const a=j*TAU/5+start
      const dx=.965*cos(a),dz=.97*sin(a),y=top+b.rand(-.139,.31)
      b.orb(dx,y,dz,.233,.239,.232,'ff9407',10,7)
      b.orb(dx-.106,y+.188,dz+.04,.064,.049,.076,'ffdc49',6,4)
      b.leaf(dx,y+.2,dz,a+2.2,.285,.082,.082,.07,'44761a',0)
     }
     b.orb(-.369,top+.959,.338,.217,.239,.221,'ff9903',10,7)
     b.leaf(-.369,top+1.149,.338,2.41,.309,.111,.1,.071,'59911a',0)
    }
   })
  }
  for(const [x,v,r] of copses)tree(x,v,r)
  for(const [x,v,r] of orchard)tree(x,v,r,1)
  for(const [x,v,r] of sakura)tree(x,v,r,2)
  // Irregular little pale stones and flowering cushions along the trail.
  for(const [x,v,r] of flowers){
   contact(x,v,r*2,.997*r,.41)
   for(const [a,h,k] of [[0,0,1.24],[1.98,.54,.717],[1.2,1.24,.548]]){
    const X=x+a*r,zz=Z(v+h*r),s=r*k
    for(let j=0;j<5;j++){
     const t=(j+.53)*TAU/5
     b.orb(X+cos(t)*s*.581,.063+s*.181,zz+sin(t)*s*.591,.396*s,.229*s,.398*s,'ffffef',7,4,.027)
    }
    b.orb(X,.097+r*.343,zz,.308*s,.229*s,.309*s,'ffc420',7,4)
   }
  }
  for(const [x,v,r] of [[8.48,27.84,.376],[26.64,27.77,.521],[28.14,30.39,.521],[12.26,30.61,.447],[20.75,34.04,.435],[14.39,37.97,.507],[33.37,26.78,.41],[20.58,20.07,.466],[49.39,40.02,.56],[43.79,41.71,.478],[51.53,37.99,.481],[37.59,34.43,.442],[70.48,17.49,.41],[72.02,22.19,.496],[60.94,25.54,.317],[62.51,28.24,.41],[66.89,15.31,.628],[75.44,12.57,.375],[57.19,19.16,.593],[48.11,9.01,.341],[36.98,15.06,.575],[10.76,13.88,.49],[15.65,6.69,.379]]){
   contact(x,v,1.68*r,1.26*r,.43)
   b.orb(x,.44*r,Z(v),r,r*.828,r,'659f1a',9,5,.18)
   b.orb(x-.74*r,.303*r,Z(v)+.33*r,.627*r,.56*r,.641*r,'78b521',8,5,.15)
  }
  studio.item(b)
 }
 function corn(studio,contact){
  const b=new Form(3869),p=studio.paint
  function patch(rows,count){
   const line=Atlas.spline(rows,.2)
   const strand=t=>Atlas.along(line,t)
   p.lineWidth=2.37;p.lineCap='round';p.strokeStyle='#9c9f2c'
   p.beginPath();p.moveTo(...rows[0])
   for(const {x,z} of line)p.lineTo(x,z)
   p.stroke()
   for(let j=0;j<count;j++){
    const q=strand(j/(count-1))
    for(let k=-3;k<=3;k++){
     if(Math.abs(k)===3&&j%2||k*k>3&&(j===0||j+1===count))continue
     const h=b.rand(.77,1.187),l=k*.405
     const x=q.x+sin(q.a)*l+b.rand(-.1,.1),z=Z(q.z-cos(q.a)*l+b.rand(-.1,.1))
     const gold=b.pick(['ffc30e','ffc720','ffdf3a','ffc221','ffc70f','ec9719'])
     b.tube([[x,0,z],[x+.051,h*.55,z-.044],[x+.137,h,z-.108],[x+.214,h+.206,z-.17],[x+.318,h+.334,z-.242],[x+.415,h+.392,z-.306]],[.069,.103,.154,.171,.133,.056],(i,t)=>mix('915114',gold,t*1.33+.07),6,t=>.052*t)
     if((j+k)%2===0)b.orb(x+.18,h+.139,z-.082,.086,.157,.119,'ffe46d',6,4,.129,.017)
     if(k%2===0)b.leaf(x,.039,z,b.rand(-.48,1.42),.53,.136,.956,.114,'fdbe16',.035,.19,2)
    }
   }
  }
  function fence(anchors,n){
   const strand=Atlas.spline(anchors,.21)
   let last
   for(let i=0;i<=n;i++){
    const {x,z:v}=Atlas.along(strand,i/n),z=Z(v)
    b.rod([x,0,z],[x,.937,z],.117,'975423',8,.122)
    b.orb(x,.933,z,.127,.048,.124,'ffcb89',8,4)
    if(last)b.rod([x,.578,z],[last[0],.578,last[1]],.094,'d69a57',7)
    last=[x,z]
   }
  }
  patch([[40.85,13.96],[41.58,12.12],[44.15,9.83]],13)
  patch([[52.61,18.56],[55.61,17.77],[57.63,15.67]],15)
  fence([[42.22,16.18],[39.43,15.57],[38.33,13.12],[39.36,11.28],[42.91,8.81]],10)
  fence([[52.29,20.31],[56.31,19.69],[58.81,17.82],[59.35,14.87]],9)
  studio.item(b)
 }
 return {grove,corn}
})()
