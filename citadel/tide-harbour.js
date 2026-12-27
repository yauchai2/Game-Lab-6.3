'use strict'
// The dock, back and bell tower use the same walk plane. The island's
// scenery and navigation are suspended together while the player is aboard.
const TideHarbour=(()=>{
 const {V,group,hinge,mesh,o,rock,box,rod,rope,cyl,ring,lathe,between,bush,bell,beacon,house,barrel,pole,ropeKnot,barnacles,bake,rnd,cream,navy,slate,red,rust,pale,sea,jade,mint,white,wood,oak,iron,gold,brass,orb}=TideSculpt
 const T=THREE,C=Math.cos,S=Math.sin
 function seaFloor(w,parent){
  const u={...w.uniform,uPort:{value:V()},uDeep:{value:-.96}}
  const surface=new T.PlaneGeometry(135,142,88,88)
  surface.rotateX(-PI/2)
  const sea=new T.Mesh(surface,new T.ShaderMaterial({uniforms:u,vertexShader:Paintbox.vs+`
    uniform vec3 uPort;
    uniform float uDeep;
    void main(){
     vec3 a=position;
     float t=uTime;
     float p=a.x*.72+a.z*1.37+t*1.5;
     float q=a.x*.9-a.z*.48-t*.94;
     a.y+=.11*sin(p)+.089*cos(q)+uDeep;
     vec3 n=normalize(vec3(-.079*cos(p)+.08*sin(q),1.,-.15*cos(p)-.043*sin(q)));
     emit((modelMatrix*vec4(a,1.)).xyz,n,a,1.);
    }`,fragmentShader:Paintbox.light+`
    uniform vec3 uPort;
    uniform float uDeep;
    float tideNoise(vec2 p){
     vec2 i=floor(p),f=fract(p);
     f=f*f*(3.-2.*f);
     return mix(mix(hash2(i).x,hash2(i+vec2(1.,0.)).x,f.x),
                mix(hash2(i+vec2(0.,1.)).x,hash2(i+1.).x,f.x),f.y);
    }
    void main(){
     vec2 a=vW.xz-uPort.xz;
     float t=uTime*.66;
     float fog=smoothstep(9.,48.,-a.y);
     float cell=tideNoise(a*vec2(.77,2.16)+vec2(.11*t,t));
     float wave=tideNoise(a*vec2(.28,.43)+vec2(-.18*t,.56*t));
     float rip=tideNoise(a*vec2(1.68,8.1)+vec2(-.14*t,.76*t));
     float band=sin(1.38*a.y+a.x*.37+t*1.82);
     float edge=max(abs(a.x)-10.1,abs(a.y)-4.4);
     float wake=1.-smoothstep(.0,2.4,abs(edge-.36+cell*.48));
     vec3 c=mix(vec3(.045,.482,.619),vec3(.16,.793,.788),wave*.85+wake*.36+vN.z*.74);
     c*=.86+.14*shade();
     c+=vec3(.064,.093,.076)*smoothstep(.52,.64,cell);
     c+=vec3(.098,.157,.16)*smoothstep(.62,.69,cell+vN.z*.39);
     c+=vec3(.43,.39,.34)*smoothstep(.87,.943,rip+.097*band+vN.z*.53);
     float foam=smoothstep(.79,.84,(cell+wave*.3)*wake+band*.112);
     c=mix(c,vec3(.842,.989,.907),foam);
     c=mix(c,vec3(.778,.944,.918),fog*.94);
     gl_FragColor=vec4(c,1.);
    }`}))
  sea.position.z=-26;parent.add(sea)
  return u
 }
 function smallWorld(w,g,palette){
  const far=group(g)
  for(let i=0;i<20;i++){
   const j=i%2?-1:1,x=j*(i<8?rnd(21.6,31):rnd(5,29)),z=i<8?rnd(-38,-9):rnd(-49,-32)
   const f=group(far,x,-1.8,z,0,rnd(0,6))
   const s=rnd(.72,1.49)
   f.scale.setScalar(s)
   const h=rnd(3.6,9.5)
   for(let n=0;n<3;n++){
    const a=(n-1)*2.29,b=h*(n===1?1:rnd(.36,.85))
    o(f,a,b*.07,.47*n,2.28,b,2.09,['487982','4d8580','57948b'][n])
    o(f,a,b*.82,.47*n,1.49,b*.278,1.38,['79b36a','8cc866','91c456'][n])
    if(b>4.5){
     o(f,a+.22,1.05*b,.5*n,.6,1.52,.52,'427956')
     o(f,a-.52,1.05*b,.59*n,.49,.81,.46,'679f4a')
    }
   }
   for(let n=0;n<4;n++)rock(f,rnd(-5,5),.26,rnd(-3,4),1.6,.98,.77,'497781',.07,n*.6)
   o(f,0,.37,0,6.3,.55,5,'c8d788')
   o(f,0,.24,0,7.04,.42,5.42,'9de7ce')
  }
  for(let i=0;i<14;i++){
   const f=group(far,rnd(-32,32),rnd(7,14),rnd(-41,-24))
   for(let n=0;n<5;n++)o(f,(n-2)*1.6,.46*S(n),.22,2.57,1.18+rnd(0,1.09),1.44,'fffbe2')
  }
  bake(far,palette,false)
  const birds=[]
  for(let n=0;n<5;n++){
   const a=group(g),wings=[]
   o(a,0,0,0,.13,.109,.29,white);o(a,0,.043,-.24,.093,.089,.103,white)
   rod(a,[0,.048,-.29],[0,.022,-.431],.05,gold,.005,6)
   for(const j of [-1,1]){
    const w=hinge(a)
    wings.push(w);between(w,[0,0,0],[j*.51,.24,-.04],.086,white,1.4)
    between(w,[j*.43,.215,-.04],[j*.92,.12,.075],.067,white,1.45)
    between(w,[j*.73,.172,.025],[j*1.04,.03,.17],.042,slate,1.77)
   }
   bake(a,palette,false);birds.push({a,wings,n})
  }
  return birds
 }
 function bollard(g,x,z,h,flame=false){
  const f=group(g,x,0,z)
  cyl(f,0,h*.5-.25,0,.143,.187,h+.54,wood,12)
  for(let i of [-.066,.062,.167])cyl(f,0,h-.24+i,0,.157,.164,.061,i>0?cream:'c28c50',12)
  cyl(f,0,h,0,.159,.159,.052,'ebaf64',12)
  if(flame){
   cyl(f,0,h+.11,0,.28,.19,.13,navy,10)
   cyl(f,0,h+.36,0,.18,.14,.4,orb,7)
   cyl(f,0,h+.631,0,.046,.316,.23,red,8)
   o(f,0,h+.78,0,.078,.093,.082,gold)
  }
 }
 function deck(g,x0,z0,sx,sz,elev,type=0){
  const floor=group(g,x0,elev,z0)
  const nx=Math.ceil(sx/.536),w=sx/nx,d=sz/Math.ceil(sz/2.8)
  box(floor,0,-.34,0,sx+.061,.45,sz+.06,type===1?'70372d':'77412e')
  const hues=[['d88c49','e39953','de9554','de9149','d28246'],['cb7840','d88448','e69951','d98749'],['b76136','d17a41','d99049','c87540']]
  const cols=hues[type]
  for(let x=0;x<nx;x++){
   const left=(x+.5)*w-sx*.5
   let z=-sz*.5
   while(z<sz*.5-.001){
    let m=Math.min(sz*.5-z,d*rnd(.79,1.32))
    if(sz*.5-z-m<.69)m=sz*.5-z
    const y=rnd(-.007,.001)
    box(floor,left,y-.081,z+m*.5,w-.013,.162,m-.017,cols[Math.floor(rnd()*cols.length)],0,0,rnd(-.012,.012))
    if(rnd()<.69){
     for(let i=0;i<(type===2?1:2);i++){
      const l=rnd(.14,.52)*m
      box(floor,left+rnd(-.18,.18),y+.003,z+rnd(l*.52,m-l*.52),rnd(.009,.03),.004,l,i?'eeac67':'c57746',0,rnd(-.014,.014))
     }
    }
    if(x%2===0||rnd()<.32)for(const j of [1,-1])cyl(floor,left-.094*j,y+.004,z+m*.5+j*(m*.5-.104),.026,.031,.009,'865135',6)
    z+=m
   }
  }
  for(const j of [-1,1]){
   box(floor,0,-.28,j*(sz*.5+.026),sx,.32,.1,'9c5534')
   box(floor,0,-.14,j*(sz*.5+.048),sx,.101,.11,'f5bd71')
  }
 }
 function rails(g,sx,sz,flame,low=false){
  const n=Math.ceil(sx/1.57),d=sx/n
  for(const j of [-1,1]){
   for(let i=0;i<=n;i++){
    const x=i*d-sx*.5
    if(Math.abs(x)<1.94||j===1&&Math.abs(x)<4.19)continue
    const high=j<0?.65:.33,z=j*(sz/2+.04)
    bollard(g,x,z,high,flame&&j<0&&(i<=1||i>=n-1))
    if(!low&&i<n&&(x<-3.52||x>1.94)&&!(j===1&&x<0&&x>-5.9)){
     rope(g,[[x,high-.11,z],[x+.5*d,high-.31,z+.052*j],[x+d,high-.11,z]],.037,cream)
    }
   }
   for(let i=-2;i<3;i++)bollard(g,j*(sx*.5+.033),i*1.44,.45,i===-2&&flame)
  }
 }
 function dock(g,palette,pack){
  const f=group(g),z=pack?10.41:8.68,x=pack?20.38:20.17
  deck(f,0,0,x,z,0)
  deck(f,0,z*.5+7,3.72,14,-.053)
  if(pack)deck(f,0,-z*.5-3.62,3.72,7.24,-.04)
  rails(f,x,z,true)
  for(const j of [-1,1]){
   for(let i=0;i<8;i++){
    const a=z*.5+1.4*i
    bollard(f,j*1.82,a,.51)
    rope(f,[[1.82*j,.408,a],[1.82*j,.22,a+.7],[1.82*j,.408,a+1.4]],.035,cream)
   }
   pole(f,j*9.87,0,-z*.5,2.46,j)
   if(pack){
    const row=group(f,j*7.08,-.54,-8.11,0,j*.18)
    deck(row,0,0,6.82,4.27,0)
    house(row,.46*j,.008,-.4,1.22)
    barrel(row,-1.44*j,0,.25,1.03);barrel(row,-2.18*j,0,.64,.86)
    pole(row,-2.9*j,0,.6,2.97,-j)
    bush(row,1.67*j,0,.88,.94)
    for(let k=0;k<8;k++)rock(row,j*(2.61+rnd(0,1.99)),-.69,rnd(-2.4,1.97),1,.89,1.02,slate,rnd(),rnd())
   }
  }
  bake(f,palette)
  return f
 }
 function post(g,j,palette){
  const f=group(g,j*5.42,0,-1.85)
  for(let i=0;i<3;i++){
   const a=i*TAU/3-.5
   cyl(f,.26*C(a),.503,.26*S(a),.243,.261,1.01,i===2?'8a432e':'a95836',10)
   cyl(f,.26*C(a),1.03,.26*S(a),.225,.243,.07,'ffcf87',10)
  }
  for(let i=0;i<3;i++)ring(f,0,.58+i*.132,0,.504,.085,cream)
  for(const y of [.13,1.08])cyl(f,0,y,0,.576,.603,.164,slate,14)
  const tied=hinge(f)
  cyl(tied,0,1.19,0,.549,.59,.127,brass,18)
  ring(tied,0,1.38,0,.397,.121,brass,0)
  ropeKnot(tied,0,.938,.59,.882)
  bake(f,palette)
  return {f,tied,j}
 }
 function winch(g,j,palette){
  const f=group(g,j*4.64,0,-1.25)
  cyl(f,0,.12,0,1.05,1.14,.24,slate,12)
  cyl(f,0,.26,0,.889,1.05,.14,brass,12)
  for(const s of [-1,1]){
   box(f,s*.727,.77,0,.23,1.09,.72,wood)
   cyl(f,s*.744,1.26,0,.382,.382,.27,'a25630',12,0,0,PI/2)
  }
  const axle=hinge(f,0,1.15,0)
  cyl(axle,0,0,0,.5,.5,1.51,brass,16,0,0,PI/2)
  cyl(axle,0,0,0,.153,.153,2.26,navy,16,0,0,PI/2)
  for(const s of [-1,1]){
   cyl(axle,s*.602,0,0,.665,.665,.138,red,16,0,0,PI/2)
   ring(axle,s*.67,0,0,.591,.059,gold,0,PI/2)
   box(axle,s*1.11,s*.198,0,.089,.73,.132,brass)
   rod(axle,[s*1.11,s*.544,0],[s*1.416,s*.544,0],.098,wood,.114)
  }
  for(let k=0;k<8;k++)ring(axle,(k-3.5)*.135,0,0,.513,.079,cream,0,PI/2)
  const latch=hinge(f)
  ropeKnot(latch,0,1.05,.61,.82)
  bake(f,palette)
  return {f,j,axle,latch}
 }
 // A marine pill bug. Both rows share one indexed body and one shadow draw.
 function colony(parent,palette){
  const f=new T.Group(),body='3c2559',plum='622e91'
  for(let i=0;i<3;i++){
   const a=1-.13*i
   o(f,0,.492-.054*i,-.085-.191*i,.492*a,.442*a,.296, i===1?'a66cda':plum)
   o(f,-.074,.868-.108*i,-.101-.218*i,.131,.064,.106,i?'d7a2ff':'f9c48b')
   for(let j of [-1,1])o(f,j*(.413-.044*i),.156,-.192*i,.135,.114,.112,body)
  }
  o(f,0,.486,.222,.45,.428,.35,body)
  o(f,0,.446,.391,.391,.321,.226,'231635')
  for(let j of [-1,1]){
   o(f,j*.155,.503,.602,.081,.137,.054,'ffce88',0,j*.12,-j*.12)
   o(f,j*.147,.561,.641,.043,.063,.021,white)
   o(f,j*.159,.236,.553,.079,.115,.047,cream,.17,0,-j*.32)
   rod(f,[j*.21,.78,.21],[j*.36,1.02,.31],.043,body,.034,7)
   o(f,j*.36,1.02,.31,.084,.084,.091,'fa846d')
   o(f,j*.411,.165,.293,.162,.126,.18,'9460ca')
  }
  const model=bake(f,palette).children[0]
  const batch=new T.InstancedMesh(model.geometry,palette,16)
  batch.frustumCulled=false;batch.layers.enable(1)
  batch.setColorAt(0,new T.Color(1,1,1))
  batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
  batch.name='索蠹';parent.add(batch)
  return batch
 }
 function shell(g,palette){
  const f=group(g)
  o(f,0,-2.91,-.24,11.46,2.64,6.67,rust)
  cyl(f,0,-.904,0,10.82,11.41,1.35,red,24).scale.z=.606
  deck(f,0,0,17.38,9.28,0,1)
  for(let i=0;i<26;i++){
   const a=i*TAU/26,x=C(a)*10.2,z=S(a)*5.76
   if(Math.abs(x)<2&&z>0)continue
   o(f,x,-.74,z,1.59,.94,1.14,i%2?red:'f86e3a',0,-a,.19)
   if(Math.abs(x)>9.18)barnacles(f,x,-.06,z,.92)
  }
  deck(f,0,6.8,3.62,4.55,-.081,1)
  rails(f,17.44,9.27,false)
  deck(f,0,-6.43,11.43,3.72,-.04)
  for(const j of [-1,1]){
   pole(f,j*8.36,0,-4.43,3.21,j)
   house(f,j*4.23,0,-6.52,1.27)
   for(let k=0;k<8;k++)bush(f,j*(5.6+rnd(.01,3.34)),0,-rnd(4.86,6.27),rnd(.62,1.39))
   barrel(f,j*2.61,0,-5.42,.88)
   const a=j*8.36
   rope(f,[[a,2.96,-4.43],[a*.81,2.25,-4.59],[a*.56,2.86,-5.9]],.051,cream)
   for(let i=0;i<=6;i++)cyl(f,a*(.967-.06*i),2.46-.43*S(i*.526),-4.39-Math.pow(i/6,2)*1.5,.178,.014,.39,[mint,red,cream,gold][i%4],4)
  }
  // The lantern platform rises like a sluice gate as the winches unwind.
  const lift=hinge(f,0,0,-6.79)
  beacon(lift,0,0,0,1.54)
  for(const j of [-1,1]){
   cyl(lift,2.23*j,-2.73,0,.225,.285,5.65,wood,12)
   for(let k=1;k<=5;k++)cyl(lift,2.23*j,-k,0,.245,.294,.13,k%2?brass:cream,12)
  }
  box(lift,0,-.11,0,5.24,.27,2.98,wood)
  box(lift,0,-.027,1.45,5.37,.12,.17,gold)
  bake(f,palette)
  f.userData.lift=lift
  return f
 }
 function bellDeck(g,palette){
  const f=group(g)
  cyl(f,0,-1.64,0,9.44,10.01,2.88,'963d30',32).scale.z=.667
  cyl(f,0,-.76,0,9.96,10.04,.5,red,32).scale.z=.667
  deck(f,0,0,17.1,8.63,0,2)
  deck(f,0,8.1,3.53,7.86,-.061,1)
  rails(f,17.1,8.65,true)
  for(const j of [-1,1]){
   const x=2.46*j
   cyl(f,x,2.05,-3.47,.205,.268,4.08,'90372b')
   for(const y of [.32,3.51])cyl(f,x,y,-3.47,.314,.333,.41,brass,14)
   for(let k=0;k<5;k++)ring(f,x,1.14+k*.085,-3.47,.25,.051,cream)
   rod(f,[x,.18,-3.48],[j*3.34,.02,-4.29],.13,wood)
   pole(f,j*7.88,0,-4.24,3.24,j)
   rope(f,[[x,4.51,-3.47],[j*5.6,2.16,-4.34],[j*7.88,2.99,-4.24]],.074,cream)
   for(let i=0;i<8;i++){
    const t=(i+.5)/8
    cyl(f,j*(2.46+5.42*t),4.196-1.521*t-1.39*S(t*PI),-3.53-.91*t,.214,.003,.52,[red,mint,gold,cream][i%4],4)
   }
  }
  box(f,0,4.07,-3.37,6.73,.42,.73,wood)
  box(f,0,4.346,-3.374,7.05,.205,.93,red)
  box(f,0,4.49,-3.374,7.22,.116,1.02,brass)
  rope(f,[[0,4.3,-3.39],[0,4.26,-2.34],[0,3.53,-2.29]],.152,cream)
  const gong=hinge(f,0,4.14,-2.28)
  bell(gong,0,-2.119,0,1.766)
  for(let i=0;i<12;i++){
   const a=i*TAU/12
   o(gong,S(a)*1.17,-2.527,C(a)*1.17,.048,.076,.055,cream)
  }
  const crust=[]
  for(let i=0;i<4;++i){
   const scale=hinge(gong)
   for(let j=0;j<8;j++){
    const a=i*PI*.5+j*PI/16
    const h=-2.612+.093*S(3*a)
    o(scale,S(a)*1.32,h,C(a)*1.32,.243,.254+.059*S(5*a),.206,j%3?'422553':'602e7b',0,a,-.24)
    if(!(j%2))o(scale,S(a)*1.48,h+.068,C(a)*1.48,.092,.087,.067,'e489ca',0,a)
   }
   crust.push(scale)
  }
  bake(f,palette)
  return {f,gong,crust}
 }
 // Folding mast at the pier. Its striped spars swing down first. The
 // three timber skids settle level before either actor crosses the joint.
 function mast(g,palette){
  const f=group(g,0,0,-4.27)
  for(const j of [-1,1]){
   cyl(f,j*1.61,.26,0,.121,.166,.66,slate,10)
   cyl(f,j*1.61,.44,0,.247,.247,.28,brass,14,0,0,PI/2)
  }
  const boom=hinge(f)
  for(const j of [-1,1]){
   rod(boom,[j*1.41,-.07,0],[j*1.41,-.07,-4.83],.175,oak,.12)
   for(let i=0;i<6;i++){
    const z=-.22-i*.842
    rod(boom,[j*1.41,-.07,z],[j*1.41,-.07,z-.165],.188,i%2?red:cream,.188)
   }
   rope(boom,[[j*1.44,.14,0],[j*1.47,.46,-2.32],[j*1.44,.18,-4.54]],.042,cream)
  }
  rod(boom,[0,-.36,0],[0,-.36,-4.91],.293,oak,.2)
  for(let i=0;i<13;i++){
   const z=-(i+.49)*.37
   box(boom,0,-.047,z,2.74,.164,.343,[wood,'c8783d','e19542'][i%3])
   for(const j of [-1,1])cyl(boom,j*1.15,.043,z,.045,.042,.017,gold,6)
  }
  for(let i=0;i<3;i++)for(const j of [-1,1])
   box(boom,j*.23,.046,-1.06-i*1.21,.62,.021,.112,cream,0,-.61*j)
  bake(f,palette)
  return {f,boom}
 }
 function skiff(g,palette,j){
  const f=group(g),paint=j>0?sea:red
  // Keel and gunwale are tapered independently so the bow catches the light.
  for(const [h,w,l,a,c] of [[.19,.814,1.73,.46,navy],[.31,.839,1.86,.37,paint],[.54,.809,1.87,.184,cream],[.63,.72,1.71,.121,wood]])
   o(f,0,h,0,w,a,l,c)
  for(const side of [-1,1])for(let k=0;k<2;k++){
   const z=-.76+k*1.29
   ring(f,.805*side,.446,z,.174,.067,'173849',0,PI/2)
   rod(f,[.75*side,.75,z],[.817*side,.51,z],.038,cream)
  }
  box(f,0,.784,-.82,1.21,.112,.29,oak)
  barrel(f,.24,.65,.88,.58)
  rod(f,[0,.56,0],[0,3.88,0],.089,wood,.043)
  rod(f,[0,3.35,-.12],[0,3.58,1.36],.048,oak)
  rod(f,[0,1,-.22],[0,1,1.55],.052,oak)
  box(f,0,3.76,.42,.059,.263,.82,paint,.1)
  // Each band follows the same curved sail profile.
  for(let n=0;n<12;n++){
   const u=(n+.5)/12
   const col=n===1||n===2||n===9?paint:cream
   box(f,-.254*S(PI*u),1.11+u*2.24,.69,.085,.217,1.35+.25*(1-u),col,.066,0,.322*C(PI*u))
  }
  rope(f,[[0,3.76,0],[.025,1.81,-1.01],[0,.73,-1.67]],.024,cream)
  for(let i=0;i<6;i++)o(f,.12,1.04+i*.259,-.725+i*.078,.068,.131,.675-i*.083,cream,-.17)
  bake(f,palette,false)
  return f
 }
 function barrier(g,palette){
  const f=group(g)
  for(let k=0;k<13;k++){
   const z=-5.12+k*.49,y=.69+.048*C(k*.35)
   cyl(f,0,y,z,.226,.249,2*y,wood,10)
   cyl(f,0,2*y,z,.232,.245,.064,oak,12)
   if(k%3===0)ring(f,0,2*y-.18,z,.24,.07,cream)
  }
  for(const j of [-1,1])box(f,j*.23,.98,-2.12,.14,.17,6.39,red)
  return bake(f,palette)
 }
 return {mast,skiff,seaFloor,colony,smallWorld,dock,shell,bellDeck,barrier,post,winch}
})()
