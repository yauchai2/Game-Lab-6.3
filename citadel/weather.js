'use strict'
// Wind, live water and atmosphere. Nothing is tied to the pixel coordinates
// of the viewport. The world may continue behind an open paper map.
const Weather=(()=>{
 const T=THREE,{Form,rgb,mix,tint,transform,V}=Sculpt,{sin,cos,PI}=Math,TAU=PI*2
 function backdrop(world){
  const {scene,uniform:u,data:s}=world
  const sky=s.book.abyss,sea=s.book.sea
  const sheet=new T.PlaneGeometry(220,220)
  const material=new T.ShaderMaterial({uniforms:u,vertexShader:Paintbox.vs+`
   void main(){
    vec3 p=(modelMatrix*vec4(position.x,0.,position.y,1.)).xyz;
    emit(p,vec3(0.,1.,0.),vec3(1.),1.);
   }`,fragmentShader:Paintbox.light+`
   void main(){
    vec2 p=vW.xz;
    float t=uTime;
    vec3 c;
    if(uChapter==4.){
     vec2 q=p*.0092+vec2(t*-.003,t*.0008);
     vec3 a=brush(q),b=brush(q*2.78+a.rg*.031+vec2(.0,.003*t));
     float field=.82*a.r+.17*b.g+.01*b.b;
     float tint=smoothstep(.03,.72,field);
     c=mix(vec3(.323,.593,.93),vec3(.61,.83,1.),tint);
     vec3 mid=mix(vec3(.72,.77,1.),vec3(1.,.982,.887),smoothstep(.32,.76,field));
     c=mix(c,mid,smoothstep(.42,.64,field));
     float rays=smoothstep(.22,.96,brush(vec2((p.x+p.y*.54)*.0059-.0074*t,.1)).g);
     c+=vec3(.18,.136,.012)*rays;
    }else{
     vec2 q=p*.047+vec2(.008*t,-.015*t);
     vec3 a=brush(q),b=brush(q*4.24+a.rg*.017);
     vec3 col=mix(uChapter==2.?vec3(.21,.19,.49):vec3(.03,.45,.67),uChapter==2.?vec3(.52,.64,.79):vec3(.46,.93,.92),.49*a.x+.35*a.b+.16*b.r);
     c=col+.13*smoothstep(.63,.93,b.b)*a.y;
    }
    gl_FragColor=vec4(c,1.);
   }`,side:T.DoubleSide})
  const floor=new T.Mesh(sheet,material)
  floor.frustumCulled=false;floor.renderOrder=5
  scene.add(floor)
  const clouds=[]
  if(sky){
   const rnd=Atlas.rng(35877)
   const fs=Paintbox.light+`
    void main(){
     vec3 n=normalize(vN);
     vec3 wobble=brush((vW.xz+vW.y*.54)*.027+vec2(uTime*.002,0.));
     float f=smoothstep(-.1,.85,dot(uSun,n)+.16*(wobble.r-.5));
     float rim=pow(1.-max(.0,dot(n,viewDir)),2.);
     vec3 c=mix(vec3(.735,.808,.988),vec3(1.,.987,.926),f*.7+vK*.26);
     c+=vec3(.115,.097,.041)*rim+.03*(wobble.g-.5);
     c=mix(c,vec3(.64,.805,1.),.36*smoothstep(3.8,6.7,uHero.y-vW.y));
     gl_FragColor=vec4(c,1.);
    }`
   const vs=Paintbox.vs+`
    attribute vec4 ink;
    void main(){
     vec3 w=(instanceMatrix*vec4(position,1.)).xyz;
     vec3 n=normalize(mat3(instanceMatrix)*normal);
     emit(w,n,ink.rgb,ink.a);
    }`
   for(let i=0;i<3;i++){
    const b=new Form(532+i*105)
    for(let k=-3;k<4;k++){
     const r=(1.17+2.17*rnd())*(1.16-Math.abs(k)*.17)
     b.orb(k*1.77,-Math.abs(k)*.23,.9*sin(k*4.08),r*1.26,r*.886,r,'ffffff',11,6,.066,.65)
     const rr=.7+1.4*rnd()
     b.orb(k*1.44,-.68,1.95+sin(k*3.7)*.95,rr*1.27,rr*.754,rr,'ffffff',9,6,.092,.46)
    }
    const m=new T.InstancedMesh(b.mesh(),new T.ShaderMaterial({uniforms:u,vertexShader:vs,fragmentShader:fs}),55)
    m.count=0;m.frustumCulled=false;m.renderOrder=3
    clouds.push(m);scene.add(m)
   }
  }
  // Tile indices depend only on world coordinates. Cloud banks slide below
  // the bridges independently of the player's direction and velocity.
  const matrix=new T.Matrix4(),scale=V(1,1,1)
  return function(){
   const x=world.x,z=world.z,t=world.clock
   floor.position.set(x,sky?world.y-11.4:sea?-.13:-3.55,z)
   if(!sky)return
   const dx=t*.31,dz=-t*.053,ax=Math.floor((x-dx)/11),az=Math.floor((z-dz)/8.33)
   for(const c of clouds)c.count=0
   for(let i=ax-3;i<=ax+3;i++)for(let j=az-5;j<=az+3;j++){
    const n=sin(i*488.11+j*711.53)
    if(n<-.29)continue
    const xx=i*11+5.9*n+dx,zz=j*8.33+3.7*sin(i*641.8-j*2111.8)+dz
    if(Math.abs(xx-x)>world.width*.54+12||Math.abs(zz+7.6-z)>world.width*.51+8.2)continue
    const c=clouds[Math.abs(i+2*j)%3],f=.663+.27*cos(44.82*i+35.13*j)
    const h=world.y-5.89+.51*sin(113*i+j*225)
    matrix.makeRotationY(sin(i-j*5.1)*.46).scale(scale.set(f,f*.77,f))
    matrix.setPosition(xx,h,zz)
    c.setMatrixAt(c.count++,matrix)
   }
   for(const c of clouds){c.visible=c.count>0;if(c.visible)c.instanceMatrix.needsUpdate=true}
  }
 }

 // Folded water curtains with a curved lip. The rough rock behind a fall
 // prevents looking through it from the other side of the river.
 function cascades(world){
  const {scene,uniform:u,data:s}=world
  const ch=s.chapter,frozen=ch===3,falls=[]
  for(const [x,z,h] of s.book.falls){
   const base=Atlas.sample(s.samples.waveY,x,z)
   const group=new T.Group(),width=2.31
   group.position.set(x,base,z)
   const b=new Form(87)
   b.orb(.03,h*.4,-1.84,width*1.61,h*.63,2.04,frozen?'6d97c9':'735846',18,10,.072,0,.56)
   b.orb(-1.25,h*.75,-2.77,2.26,h*.39,2.14,frozen?'abcde7':'947563',12,8,.082,0,.7)
   for(let i=-3;i<=3;i++){
    const k=b.rand(.56,1.47)
    b.orb(i*.92,h+.21,-2.85+.26*i,k,.48*k,k*1.09,frozen?'e2f3ff':ch===0?'8ead3d':'6ebec3',9,6,.15)
   }
   for(let sign of [-1,1])for(let i=0;i<4;i++){
    const k=b.rand(.67,1.19)
    b.orb(sign*(width+.31+.77*i),.087,.46+.42*i,k,1.28*k,k*1.16,frozen?'9db7d3':'917465',10,7,.133,0,.74)
   }
   const rock=new T.Mesh(b.mesh(),new T.ShaderMaterial({uniforms:u,vertexShader:Paintbox.vs+`
    attribute vec4 ink;
    void main(){
     vec3 p=(modelMatrix*vec4(position,1.)).xyz;
     emit(p,normal,ink.rgb,1.);
    }`,fragmentShader:Paintbox.light+`
    void main(){if(uPass>.5){gl_FragColor=vec4(1.);return;}
     gl_FragColor=vec4(illuminate(vPigment,normalize(vN),.92,.03,.04),1.);
    }`}))
   rock.layers.enable(1);group.add(rock)
   const curtain=new Form()
   const nx=48,nz=22
   for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
    const a=i/nx,r=j/nz,l=2*a-1
    const px=l*(width*.9+.29*sin(r*PI/2)),py=h+.22-(h+.71)*Math.pow(r,1.74)-.113*l*l
    const pz=-1.8+3.39*(1-Math.pow(1-r,3.09))+.146*sin(l*15.4)-l*l*.64
    const m=curtain.pt(V(px,py,pz),V(.19*cos(px*5),Math.pow(1-r,4)*1.12,r+.03),[a,r,0])
    if(i&&j)curtain.quad(m-nx-2,m-1,m,m-nx-1)
   }
   const stream=new T.Mesh(curtain.mesh(),new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,vertexShader:Paintbox.vs+`
    attribute vec4 ink;
    uniform float uChapter;
    void main(){
     vec3 p=(modelMatrix*vec4(position,1.)).xyz;
     float k=uChapter==3.?.008:.061;
     p.z+=k*sin(p.x*14.+p.y*1.84+uTime*4.1);
     emit(p,normal,ink.rgb,1.);
    }`,fragmentShader:Paintbox.light+`
    void main(){
     float d=vPigment.x,f=vPigment.y,t=uTime*(uChapter==3.?.059:1.);
     vec3 n=brush(vec2(d*.875+.003*sin(t*3.6+f*6.),f*.144-t*.153));
     vec3 foam=brush(vec2(d*.57,f*.38-t*.289));
     float edge=abs(2.*d-1.);
     float strip=smoothstep(.35,.956,.62*n.g+.31*n.r+.31*foam.b);
     float head=1.-smoothstep(.1,.47,f+.124*(n.r-.5));
     float mist=smoothstep(.65,.94,f*.91+.231*foam.g);
     vec3 blue=uChapter==3.?vec3(.345,.688,.95):uChapter==2.?vec3(.188,.46,.81):vec3(.116,.734,.804);
     vec3 c=mix(blue,vec3(.73,.992,1.),.41*strip+.431*head+.21*n.r);
     c=mix(c,vec3(1.),clamp(.75*mist+.25*head+.54*strip+.33*smoothstep(.81,.98,edge),0.,1.));
     gl_FragColor=vec4(c,1.);
    }`}))
   group.add(stream);scene.add(group);falls.push({x,z:z+1.65,y:base,h})
  }
  return falls
 }


 // Low-cost screen-facing motes still take part in the scene depth test.
 // The tiny pinpoint and the soft glow are drawn together to avoid overdraw.
 function air(world,falls){
  const {scene,uniform:u,data:s,islands:d}=world
  const ch=s.chapter,max=900,g=new T.BufferGeometry()
  const loc=new T.BufferAttribute(new Float32Array(max*3),3).setUsage(T.DynamicDrawUsage)
  const ink=new T.BufferAttribute(new Float32Array(max*4),4).setUsage(T.DynamicDrawUsage)
  const paint=new T.BufferAttribute(new Float32Array(max*3),3).setUsage(T.DynamicDrawUsage)
  g.setAttribute('position',loc);g.setAttribute('puff',ink);g.setAttribute('dye',paint)
  const sz={value:40}
  const m=new T.ShaderMaterial({uniforms:{...u,uUnits:sz},transparent:true,depthWrite:false,vertexShader:`
   attribute vec4 puff;
   attribute vec3 dye;
   uniform float uUnits;
   varying vec4 vP;
   varying vec3 vC;
   void main(){
    vP=puff;vC=dye;
    gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
    gl_PointSize=max(1.,puff.x*uUnits);
   }`,fragmentShader:`
   varying vec4 vP;
   varying vec3 vC;
   void main(){
    vec2 p=2.*gl_PointCoord-1.;
    float r2=dot(p,p);
    if(r2>=1.)discard;
    float k=vP.z,a=vP.y;
    vec3 shade=vC;
    if(k<.5){
     float core=1.-smoothstep(.002,.11,r2);
     a*=core+.33*pow(1.-r2,3.);
     shade+=vec3(.34)*core;
    }else if(k<1.5){
     a*=1.-smoothstep(.04,1.,r2);
    }else if(k<2.5){
     a*=(1.-smoothstep(.015,.48,r2))*(1.-r2);
    }else if(k<3.5){
     a*=1.-smoothstep(.25,1.,r2);
    }else if(k<4.5){
     vec2 q=abs(p);
     float h=sin(vP.w),v=cos(vP.w);
     vec2 b=mat2(v,-h,h,v)*p;
     float f=dot(b*vec2(2.5,1.),b*vec2(2.5,1.));
     a*=1.-smoothstep(.37,1.,f);
    }else{
     float f=length(p*vec2(1.,1.53));
     a*=1.-smoothstep(.032,.12,abs(f-.85));
    }
    gl_FragColor=vec4(shade,a);
   }`})
  const dust=new T.Points(g,m)
  dust.frustumCulled=false;dust.renderOrder=12;scene.add(dust)
  const rnd=Atlas.rng(813)
  const data=Array.from({length:310},()=>[rnd(),rnd(),rnd(),rnd(),rnd(),rnd()])
  // Keep the chimney plume out of a face revealed through the roof.
  function clarity(q,x,y,z,r){
   if(z<=q.z||Math.abs(x-q.x)>3.6)return 1
   const dist=Math.hypot(x-q.x,(y-q.y-1.53)*world.cs-(z-q.z)*world.sn)
   return Math.min(1,Math.max(.025,(dist-.73-r*.36)/1.32))
  }
  const chimneys=(d.batches.landmarkLodge||[]).map(p=>({x:p.x+p.sx*(-1.67*cos(p.a)-.56*sin(p.a)),z:p.z+p.sx*(1.67*sin(p.a)-.56*cos(p.a)),y:p.y+6.56*p.sx}))
  if(s.city)chimneys.push(...d.smoke)
  let k=0
  function dot(x,y,z,r,a,c,type=0,s=0){
   if(a<.012||k>=max)return
   const col=rgb(c)
   loc.setXYZ(k,x,y,z);ink.setXYZW(k,r,a,type,s);paint.setXYZ(k,col[0],col[1],col[2]);k++
  }
  const mod=(a,n)=>a-Math.floor(a/n)*n
  const palette=[['fffaac','fffca1','edf49c'],['ffffff','fff9a9','ffd888'],['8affec','efff8a','60ffff','ffa3fe'],['faffff','c8e7ff'],['ffffb7','fff7dc']]
  return function(state){
   const t=world.clock,x=world.x,z=world.z,y=world.y,w=world.width
   sz.value=world.units*world.dpr
   k=0
   const inRange=(xx,zz)=>Math.abs(xx-x)<w*.52+5&&Math.abs(zz-z)<w*.53+9
   const count=[64,40,116,250,51][ch]
   const site=!s.city&&state.mode!=='camp'?leg?.post18:null
   const archer=site?.c===3&&site.given&&mobs.find(m=>m.uid===site.given&&m.post18?.cast>0&&m.hp>0)
   const snow=archer?toMetres(archer):null
   if(state.motion!==false)for(let i=0;i<count;i++){
    const [a,b,c,q,f,v]=data[i]
    const u=t*(.33+.71*f),g=8.74*q
    const speed=ch===3?.93:ch===1||ch===4?.6:.18
    const xx=x+mod(a*39-x+19.5+u*speed+.5*sin(u+g),39)-19.5
    const zz=z+mod(b*35-z+17.5+speed*u*.43+.48*sin(t*1.2+g),35)-17.5
    if(!inRange(xx,zz))continue
    const h=s.height(xx,zz)
    const color=palette[ch][Math.floor(palette[ch].length*q)]
    const flick=.5+.5*sin(2.7*u+g+i)
    let opacity=Math.min(1,Math.max(0,19.5-Math.abs(x-xx)),Math.max(0,17.5-Math.abs(z-zz)))
    if(site){
     const near=Math.min(1,Math.hypot(xx-state.x,zz-state.z)/6)
     opacity*=.23+.77*near
     if(snow)opacity*=Math.min(1,Math.max(0,(Math.hypot(xx-snow.x,zz-snow.z)-2.117)*.5))
     if(ch===3&&site.kind===0&&site.spots.some(p=>Math.hypot(p.x/METRE-xx,p.y/METRE-zz)<1.35))continue
    }
    if(ch===3){
     const e=mod(c-u*(.16+.087*v),1),yv=h+e*6
     dot(xx,yv,zz,.027+.136*q*(1.2-.62*f),(.42+.42*v)*opacity*Math.min(1,(1-e)*12,e*15),color,3)
    }else if(ch===2){
     dot(xx,h+.24+q*2.21+.233*sin(u*2.4),zz,.226+.39*f,(.19+.78*flick)*opacity,color)
    }else if(i%3===1&&ch!==1){
     const e=mod(c-u*.125,1)
     dot(xx+.76*sin(t+v*5.),h+e*5.9,zz,.114+.145*f,.82*opacity*Math.min(1,e*4,(1-e)*5),ch===4?'fff1ab':q>.52?'fbe391':'feeee5',4,t*2.1+g)
    }else{
     dot(xx,h+.17+c*3.6+.15*sin(u*2.4),zz,.09+.176*f,(.18+.74*flick)*opacity,color,i%4===1?2:0)
    }
   }
   for(const p of falls)if(inRange(p.x,p.z)){
    for(let i=0;i<106;i++){
     const [a,b,c,f,q,v]=data[i],r=mod(a+t*(i<26?.47:1.33)*(.64+.58*q),1)
     const w=(b-.5)*4.5
     if(i<26)dot(p.x+w+.65*r,p.y+.17+1.11*r,p.z+.72*c-.13,1.27*r+.93,.4*sin(PI*r),'ddffff',1)
     else dot(p.x+w*(1+.31*r),p.y+.12+(1+v*4)*r*(1-r),p.z-.33+c*1.99*r,.079+.301*q,.91*sin(PI*r),'edffff',3)
    }
    for(let j=0;j<5;j++){
     const r=mod(j*.2+t*.66,1)
     dot(p.x,p.y+.09,p.z+.27,2.43+3.71*r,.53*(1-r),'ecffff',5)
    }
   }
   for(const p of chimneys)if(inRange(p.x,p.z)){
    for(let j=0;j<13;j++){
     const r=mod(j/13+t*.28,1)
     const xx=p.x+2.7*r*r+.22*sin(t*1.79+r*5.41),yy=p.y+r*3.54,zz=p.z+r*.78
     const lead=clarity(world.heroPos,xx,yy,zz,r)
     const other=state.partner?clarity(world.uniform.uCompanion.value,xx,yy,zz,r):1
     dot(xx,yy,zz,.67+r*1.4,.56*(1-r)*Math.min(lead,other),'fbf1e6',1)
    }
   }
   if(s.city){
    const {source,gate}=d,base=s.height(source.x,source.z)
    const {spring}=CityKit
    for(let j=0;j<spring.count;j++){
     const a=j*TAU/spring.count,c=cos(a),v=sin(a)
     for(let n=0;n<9;n++){
      const q=mod(t*1.38+n/9+j*.34678,1)
      const f=spring.radius(q)
      dot(source.x+v*f,base+spring.height(q),source.z+c*f,.094,.83,'e3ffff',3)
     }
     const u=mod(t*1.43+j*1.549,1)
     dot(source.x+v*spring.radius(1),base+spring.level+.017,source.z+c*spring.radius(1),.32+.518*u,.71*(1-u),'d7ffff',5)
    }
    for(let j=0;j<53;j++){
     const a=mod(t*.309+j*.46831,1),b=sin(j*3.13972+1.983*j)*1.729
     dot(gate.x+b,s.height(gate.x,gate.z)+.128+.45*cos(j)+a*(3.39-.126*b*b),
      gate.z+.232*sin(j*3.581),.13+.281*sin(j*1.7981)**2,.924*sin(PI*a),j%3?'fff6ab':'caffff',j%3?0:2)
    }
    for(const star of d.stars)if(!star.hidden){
     dot(star.x,star.y,star.z,1.971,.33,'ffff55',1)
     for(let j=0;j<4;j++){
      const a=t+star.seed+j*5.712
      dot(star.x+.507*sin(a),star.y+.703*cos(a*1.924),star.z+.267*cos(a),.238,.793*sin(a*3.07)**2,'ffffce',2)
     }
    }
   }
   const busy=state.mode==='combat'||state.mode==='boss'
   if(!busy)for(const p of d.sparks)if(inRange(p.x,p.z)){
    for(let i=0;i<11;i++){
     const [a,b,c,f]=data[i],k=mod(a+t*.47,1)
     dot(p.x+1.17*sin(TAU*b),p.y-.68+2.06*k,p.z+c-.51,.14+.26*f,sin(PI*k),'fff6bb',2)
    }
   }
   g.setDrawRange(0,k);dust.visible=k>0
   if(k)for(const b of [loc,ink,paint]){
    b.clearUpdateRanges();b.addUpdateRange(0,k*b.itemSize);b.needsUpdate=true
   }
  }
 }


 function wildlife(world){
  const {scene,data:s,uniform:u,islands:d}=world,ch=s.chapter
  const bird=ch===1||ch===4
  const b=new Form(817)
  const col=bird?'fff8df':ch===0?'ffc327':'88faff',dark=bird?'50394c':'622953'
  b.orb(0,0,0,bird?.089:.028,bird?.078:.036,bird?.38:.163,bird?col:dark,8,5)
  if(bird)b.orb(0,.044,.23,.075,.095,.107,col,7,4)
  if(bird)b.rod([0,.044,.3],[0,.041,.453],.064,'fda423',7,.007)
  for(let j of [-1,1]){
   if(bird){
    b.tube([[0,0,0],[j*.31,.091,.061],[j*.55,.137,.01],[j*.86,.034,-.171]],[.094,.17,.13,.006],(i,t)=>t>.7?'28334d':col,6,1,.295)
    b.leaf(.029*j,0,-.15,j*(PI-.1),.32,.093,-.045,.036,'fff4ea',0)
   }else{
    for(let v of [-1,1]){
     b.orb(.163*j,0,.109*v,v>0?.193:.132,.019,v>0?.143:.095,dark,7,4,0,1)
     b.orb(.158*j,.011,.101*v,v>0?.165:.105,.02,v>0?.12:.089,col,7,4,0,1)
     b.orb(.263*j,.027,.137*v,.027,.014,.036,'fff8ef',5,3,0,1)
    }
   }
  }
  const g=b.mesh(),flap=new T.InstancedBufferAttribute(new Float32Array(36),1).setUsage(T.DynamicDrawUsage)
  g.setAttribute('beat',flap)
  const mat=new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,vertexShader:Paintbox.vs+`
   attribute float beat;
   attribute vec4 ink;
   void main(){
    vec3 p=position;
    p.y+=abs(p.x)*sin(beat)*ink.a;
    p.x*=mix(1.,cos(beat),ink.a);
    vec3 pos=(instanceMatrix*vec4(p,1.)).xyz;
    emit(pos,normalize(mat3(instanceMatrix)*normal),ink.rgb,ink.a);
   }`,fragmentShader:Paintbox.light+`
   void main(){
    if(uPass>.5){gl_FragColor=vec4(1.);return;}
    vec3 c=vPigment*(.815+.23*max(0.,dot(uSun,vN)));
    if(uChapter==2.)c+=.24*vec3(.1,.85,1.);
    gl_FragColor=vec4(c,1.);
   }`})
  const life=new T.InstancedMesh(g,mat,36);life.frustumCulled=false;life.layers.enable(1);scene.add(life)
  const places=bird?s.bridges:d.ponds.filter((_,i)=>i%5===0)
  return function(state){
   const t=world.clock,x=world.x,z=world.z
   life.count=0
   if(state.motion===false||ch===3){life.visible=false;return}
   const radius=world.width*.57
   for(let i=0;i<places.length;i++){
    const p=places[i],r=bird?10:2.5
    if(Math.abs(x-p.x)>radius+r||Math.abs(p.z-z)>radius+r)continue
    if(life.count>=32)break
    const n=i%3===0?2:1
    for(let j=0;j<n;j++){
     const w=i*1.28+j*2.41
     let dx,dy,dz,yaw,pitch,roll,beat,scale
     if(bird){
      const a=t*.432+w
      dx=cos(a)*(7.3+j*2.8);dz=sin(a)*(6.43+j*1.83)
      dy=s.height(p.x,p.z)+3.87+sin(1.76*a)
      yaw=-a;pitch=sin(t*.71+w)*.16;roll=sin(t*.63+w)*.29
      beat=.195+.61*sin(t*8.74+w)*(.5+.5*sin(2*a));scale=.723
     }else{
      const dist=Math.hypot(p.x-state.x,p.z-state.z),near=Math.max(0,1-dist/3)
      const f=t*(1.07+.317*sin(w))+p.k+w
      dx=(.72+near)*sin(f)+.38*sin(f*2.17);dz=.63*cos(f)+.32*sin(f*1.58)
      dy=p.y+.82+1.03*near+.32*sin(f*2+.81)
      yaw=PI/2+f;pitch=.26*sin(f*2.44);roll=.28*cos(f)
      beat=.33+sin(t*25+w)*.972;scale=.54+.24*sin(w)
     }
     const id=life.count++
     life.setMatrixAt(id,transform(p.x+dx,dy,p.z+dz,yaw,pitch,roll,scale));flap.setX(id,beat)
    }
   }
   life.visible=life.count>0
   if(life.visible)life.instanceMatrix.needsUpdate=flap.needsUpdate=true
  }
 }

 function mount(world){
  const sky=backdrop(world),falls=cascades(world),plumes=air(world,falls),wings=wildlife(world)
  return {place(state){sky();plumes(state);wings(state)}}
 }
 return {mount}
})()
