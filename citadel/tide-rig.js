'use strict'
// Harbour craft. Each hinge owns one indexed mesh, including all of its
// paint, knots, rivets and trim. Only the hinges survive in the live rig.
const TideSculpt=(()=>{
const T=THREE,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),C=Math.cos,S=Math.sin
let seed=20262524
const rnd=(a=0,b=1)=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0,a+(b-a)*seed/4294967296)
const material=new Map()
const mat=(hex,p={})=>{
 if(hex?.isMaterial)return hex
 const k=String(hex)+JSON.stringify(p)
 if(material.has(k))return material.get(k)
 const m={isMaterial:true,color:new T.Color('#'+hex),roughness:.81,...p};material.set(k,m);return m
}
function place(g,obj,x=0,y=0,z=0,rx=0,ry=0,rz=0){
 g.add(obj);obj.position.set(x,y,z);obj.rotation.set(rx,ry,rz);return obj
}
function hinge(g,...args){const h=group(g,...args);h.userData.joint=true;return h}
function group(g,...args){return place(g,new T.Group(),...args)}
function mesh(g,geo,color,...args){
 const m=new T.Object3D();m.geometry=geo;m.pigment=mat(color);return place(g,m,...args)
}
const unit=new T.SphereGeometry(1,21,14),cub=new T.BoxGeometry(1,1,1),poly=new T.DodecahedronGeometry(1,0)
const small=new T.SphereGeometry(1,10,6),detail=new T.SphereGeometry(1,32,20)
const o=(g,x,y,z,a,b,c,col,...angles)=>{const m=mesh(g,a>2?detail:a>.39?unit:small,col,x,y,z,...angles);m.scale.set(a,b,c);return m}
const rock=(g,x,y,z,a,b,c,col,...angles)=>{const m=mesh(g,poly,col,x,y,z,...angles);m.scale.set(a,b,c);return m}
const box=(g,x,y,z,a,b,c,col,...angles)=>{const m=mesh(g,cub,col,x,y,z,...angles);m.scale.set(a,b,c);return m}
const cyl=(g,x,y,z,a,b,h,col,segments=32,...angles)=>mesh(g,new T.CylinderGeometry(a,b,h,Math.min(segments,22)),col,x,y,z,...angles)
const ring=(g,x,y,z,rad,w,col,rx=PI/2,ry=0,rz=0,arc=TAU)=>mesh(g,new T.TorusGeometry(rad,w,6,28,arc),col,x,y,z,rx,ry,rz)
function rod(g,start,end,rad,c,tail=rad,n=18){
 const a=V(...start),b=V(...end),diff=b.clone().sub(a),mid=a.add(b).multiplyScalar(.5)
 const m=cyl(g,mid.x,mid.y,mid.z,tail,rad,diff.length(),c,n)
 m.quaternion.setFromUnitVectors(V(0,1,0),diff.normalize());return m
}
function rope(g,ps,rad,color,closed=false){
 const path=new T.CatmullRomCurve3(ps.map(q=>V(...q)),closed)
 return mesh(g,new T.TubeGeometry(path,Math.max(ps.length*3,9),rad,6,closed),color)
}
function lathe(g,pts,c,x,y,z,ang=0){
 return mesh(g,new T.LatheGeometry(pts.map(a=>new T.Vector2(...a)),36),c,x,y,z,0,0,ang)
}
function between(g,start,end,rad,c,squash=1){
 const a=V(...start),b=V(...end),diff=b.clone().sub(a),mid=a.add(b).multiplyScalar(.5)
 const m=o(g,mid.x,mid.y,mid.z,rad,diff.length()*.59,rad*squash,c)
 m.quaternion.setFromUnitVectors(V(0,1,0),diff.normalize());return m
}
const cream='fff0c6',navy='173149',slate='34546a',red='eb4c32',rust='a33231',pale='ffa261',sea='1b94a6',jade='2bc3b3',mint='80efe2',white='fff9e7',wood='915135',oak='d18b50',iron='21354a',gold=mat('ffc454',{roughness:.36,metalness:.25}),brass=mat('ca7821',{roughness:.35,metalness:.35}),orb=mat('fff1a2',{emissive:0xffda62,emissiveIntensity:1.45,roughness:.3}),black=mat('131727',{roughness:.35})
function bush(g,x,y,z,s=1){
 for(let i=0;i<5;i++){
  const a=i*2.4,rad=s*(i?.36:0)
  o(g,x+rad*C(a),y+.21*s,z+rad*S(a),s*.38,s*(i?.48:.71),s*.37,['6fbe63','97cd50','4fa36a','77c84b','80b744'][i],S(a)*.65,0,-C(a)*.65)
 }
}
function barrel(g,x,y,z,s){
 let b=group(g,x,y,z)
 cyl(b,0,.45,0,.37,.39,.9,'c17f45',14);for(const h of [.17,.74])cyl(b,0,h,0,.4,.4,.075,slate,14)
 b.scale.setScalar(s)
}
function bell(g,x,y,z,s=1){
 const k=group(g,x,y,z)
 k.scale.setScalar(s)
 ring(k,0,1.12,0,.27,.095,brass,0)
 lathe(k,[[0,-.66],[.7,-.69],[.87,-.66],[.87,-.55],[.69,-.34],[.56,.18],[.55,.47],[.36,.78],[.15,.85],[0,.88]],gold,0,0,0)
 ring(k,0,-.52,0,.78,.069,'fff5ab');ring(k,0,.3,0,.548,.048,brass)
 ring(k,0,-.19,0,.64,.06,brass)
 o(k,0,-.77,0,.23,.31,.22,brass);o(k,0,.07,.618,.198,.18,.076,'fff4a1')
}
function ropeKnot(g,x,y,z,s,rot=0){
 const q=group(g,x,y,z,0,0,rot);q.scale.setScalar(s)
 ring(q,0,0,0,.36,.109,'883836',0)
 o(q,0,0,.05,.325,.314,.25,mat('ff7057',{emissive:0xae2812,emissiveIntensity:.32}))
 for(let j of [-1,1]){
  rope(q,[[j*.03,.02,.23],[j*.64,.35,.075],[j*.87,-.03,.02],[j*.69,-.27,.034],[.08*j,-.11,.2]],.104,cream)
  rod(q,[0,-.06,.05],[j*.47,-.78,.102],.14,red,.08)
 }
}
function beacon(g,x,y,z,s){
 const f=group(g,x,y,z);f.scale.setScalar(s)
 cyl(f,0,.24,0,1.5,1.62,.48,slate,24)
 for(let j=0;j<5;j++){
   cyl(f,0,.94+j*.91,0,1.20-.097*j,1.30-.097*j,.92,j%2?red:white)
 }
 for(let j=0;j<3;j++){
   const a=j*.64-.28,h=1.06+j*1.72,r=1.244-j*.19
   const q=group(f,S(a)*r,h,C(a)*r,0,a)
   o(q,0,0,0,.247,.295,.109,brass)
   o(q,0,0,.084,.196,.24,.08,navy)
   o(q,-.034,.081,.16,.066,.087,.025,'62dce9')
 }
 for(const j of [.42,4.9])ring(f,0,j,0,j>2?.94:1.29,.075,cream)
 cyl(f,0,5.11,0,1.23,1.04,.28,navy)
 cyl(f,0,5.31,0,1.28,1.3,.17,cream)
 cyl(f,0,6.1,0,.733,.819,1.45,orb,12)
 for(let i=0;i<12;i++){
  const a=i*TAU/12
  cyl(f,1.2*C(a),5.69,1.2*S(a),.035,.038,.62,slate,9)
  if(i%2===0)cyl(f,.775*C(a),6.07,.775*S(a),.052,.05,1.51,navy,10)
 }
 ring(f,0,6,0,1.20,.052,red);ring(f,0,5.72,0,1.2,.027,slate)
 cyl(f,0,6.87,0,1.08,1.13,.14,navy,24)
 cyl(f,0,7.25,0,.23,1.23,.76,red,24)
 o(f,0,7.54,0,.368,.224,.368,red)
 cyl(f,0,8,0,.041,.061,1,gold,12)
 o(f,0,8.49,0,.118,.118,.118,gold)
 rope(f,[[.02,8.36,0],[.58,8.22,.08],[1.15,8.18,.05],[1.58,8.28,-.07]],.046,red)
 for(let i=0;i<13;i++)box(f,.11+i*.118,8.1-i*.003-.1*S(i*.25),.06*S(i*.35),.127,.47-i*.031,.08,[red,red,cream,red][Math.floor(i/3)%4])
}

function barnacles(g,x,y,z,s){
 const q=group(g,x,y,z,1.18,.12,.06);q.scale.setScalar(s)
 for(let i=0;i<3;i++){
  const a=i*TAU/3
  cyl(q,C(a)*.26,0,S(a)*.25,.154,.25,.33,cream,9)
  cyl(q,C(a)*.26,.168,S(a)*.25,.096,.108,.019,'9f6561',10)
 }
}
function eye(g,j){
 const e=hinge(g,j*1.98,5.1,4.34,.04,0,-.135*j)
 between(e,[0,-.34,-.04],[0,1.45,0],.43,rust);between(e,[0,-.13,.076],[0,1.6,.03],.35,red)
 o(e,0,1.36,.02,1.04,1.12,.91,'c0342b')
 const lid=hinge(e,0,1.36,.23)
 o(lid,0,.005,-.005,.96,.982,.86,cream)
 o(lid,-j*.14,-0.05,0.512,.667,.772,.41,'17424c')
 o(lid,-j*.134,0.051,0.53,.61,.681,.451,black)
 o(lid,-j*.12-.16,0.305,0.897,.145,.165,.091,white)
 o(lid,-j*.12+.139,-0.204,0.947,.063,.084,.041,cream)
 between(e,[-j*.75,1.87,.81],[j*.875,2.28,.36],.195,'8b3532',.82)
 return {e,lid,j}
}
function pincer(g,j){
 const q=hinge(g)
 o(q,0,0,0,2.42,2.01,1.68,rust)
 o(q,0,.28,.05,2.435,2.03,1.68,'ef5030')
 o(q,j*.367,.95,.18,2.04,1.61,1.53,red)
 const top=[j*1.97,2.71,0],tip=[j*.39,4.64,.21],base=[j*1.08,.48,0]
 between(q,base,top,1.22,'f2502a',1.014)
 o(q,...top,1.086,1.16,1.06,'ef532d')
 between(q,[j*2.16,2.38,.03],[j*1.47,3.94,.29],.86,'f55f36',1.02)
 rod(q,[j*1.69,3.48,.219],tip,.78,cream,.091)
 o(q,j*1.69,3.48,.218,.775,.797,.767,'ffa372')
 o(q,...tip,.13,.125,.135,cream)
 const jaw=hinge(q)
 const inA=[-j*1.86,1.21,.52],inB=[-j*2.18,2.78,.98],inC=[-j*1.13,3.81,1.08]
 between(jaw,[-j*1.23,.12,.14],inA,1.12,'df452c');o(jaw,...inA,1.12,1.03,1.08,red)
 between(jaw,inA,inB,.837,'f75533');o(jaw,...inB,.7,.77,.72,'ff925a')
 rod(jaw,inB,inC,.703,cream,.06)
 o(jaw,...inC,.09,.097,.094,cream)
 for(let i=0;i<3;i++)o(q,j*(.82+i*.26),1.7+i*.53,.36,.22,.22,.46,cream)
 for(let i=0;i<5;i++)o(q,j*(.44+i*.27),.42+i*.23,1.68-.143*i,.18-.017*i,.15,.079,'ff9b5e')
 o(q,0,-1.02,.53,1.53,.94,1.022,'ff9161')
 const c=hinge(q,0,-1.45,.03,0,0,j*.076)
 for(let index=0;index<3;index++)ring(c,0,-.2+index*.22,0,1.596,.144,index===1?'eba254':'fee0a3').scale.set(1,.86,1)
 ropeKnot(c,0,0,1.56,1.26,-j*.18)
 barnacles(q,j*1.32,-.31,1.39,.9)
 return {palm:q,jaw,knot:c,j}
}
function crab(g){
 const stalks=[],legs=[]
 const h=hinge(g)
 for(let j of [-1,1]){
   for(let k=0;k<4;k++){
    const step=3.2-k*2.23
    const a=[j*3.72,3,step-.5],b=[j*(6.24+k*.49),3.61+.56*(k%2),step-.8],c=[j*(8.38+k*.78),1.82,step-1.18],end=[j*(8.95+k*.92),-.38,step-.71]
    const limb=hinge(h)
    legs.push({limb,k,j})
    between(limb,a,b,.81,'993d35');o(limb,...b,.74,.73,.75,red)
    between(limb,b,c,.77,k%2?red:'d64a2a')
    rod(limb,c,end,.587,'a83028',.16)
    o(limb,...c,.65,.657,.656,'fc7346')
    ring(limb,c[0],c[1]-.45,c[2],.533,.097,cream)
   }
 }
 o(h,0,3.19,-.11,5.664,2.95,4.67,'892d35')
 o(h,0,3.01,.256,5.857,2.2,4.78,'ffbc7c')
 for(let i=0;i<3;i++)o(h,0,1.77+.596*i,1.1,3.93+.37*i,.873,3.355+.237*i,i===1?'f3af69':'ffcc8c')
 o(h,0,4.46,-.28,6.41,2.76,5.207,'c63f2c')
 o(h,0,4.89,-.4,6.28,2.891,5.145,'f46032')
 for(let j of [-1,1]){
  for(let k=0;k<3;k++){
    const a=.43+k*.51
    o(h,j*S(a)*5.54,5.45,4.82*C(a)-.49,1.75,1.48,1.03,k===1?'fa6738':'ee4b33',0,j*a,.16*j)
    if(k)rod(h,[j*S(a)*5.72,5.95,4.41*C(a)-.34],[j*S(a)*7.067,6.92,4.61*C(a)-.74],.58,'ff9760',.074)
  }
  o(h,j*3.87,4,3.74,1.68,.95,1.002,red,.04,-.13*j,.08*j)
  for(let i=0;i<3;i++)o(h,j*(3.08+i*.46),4.21+(i%2)*.21,4.683-i*.012,.138,.11,.092,pale)
  stalks.push(eye(h,j))
  o(h,j*.47,3.58,5.17,.47,.24,.217,'ffc684',0,0,.15*j)
  rope(h,[[j*.4,4.49,4.95],[j*.82,5.7,5.18],[j*.63,6.87,5.56],[j*.47,7.55,5.19]],.076,'a82f29')
  o(h,j*.47,7.55,5.19,.173,.165,.14,cream)
  barnacles(h,4.74*j,5.687,3.36,.85)

 }
 o(h,0,3.428,5.22,.47,.148,.147,'692935')
 o(h,0,4.27,4.72,3.43,.834,.96,'f04628')
 for(const j of [-1,1]){
  const p=[[5.31*j,7.36,1.59],[4.27*j,6.17,3.977],[3.47*j,4.25,4.98],[2.19*j,3.23,5.03],[0,2.96,5.21]]
  rope(h,p,.177,'b16028')
  rope(h,p.map(([x,y,z])=>[x,y+.136,z+.12]),.125,cream)
 }
 const tag=hinge(h,0,3.1,5.325)
 bell(tag,0,-1.1,0,1.047)
 // A stone breakwater, lighthouse, winch, roofs and driftwood at the rim.
 o(h,0,6.7,-.244,5.616,1.22,4.47,'a4412d')
 cyl(h,0,7.12,-.22,5.13,5.64,.76,'434956',18).scale.z=.81
 for(let i=0;i<24;i++){
  const a=i*TAU/24,c=C(a),s=S(a)
  const w=rock(h,c*5.18,7.25+rnd(-.22,.13),s*4.105-.27,1.11,rnd(.62,.91),.817,['4c5d65','6a7474','516470'][i%3],rnd(-.12,.12),PI/2-a,rnd(-.16,.16))
  if(i%2===0&&zvisible(s))bush(h,c*4.81,7.63,s*3.951-.29,.84)
 }
 function zvisible(k){return k<.79}
 cyl(h,0,7.76,-.24,5.21,5.09,.28,'8bb848',26).scale.z=.805
 // Cut through the grass with a deck and a curved handrail.
 for(let i=0;i<16;i++)box(h,(i-7.5)*.454,8.003,1.175,.433,.172,4.18-Math.abs(i-7.5)*.097,i%2?'ce8749':'c37a40')
 for(let i=0;i<=12;i++){
   const a=(i-6)*.171
   const x=4.71*S(a),z=3.89*C(a)-.27
   cyl(h,x,8.105,z,.094,.13,.81,wood,10)
   cyl(h,x,8.546,z,.126,.127,.119,cream,10)
   if(i<12){
    let b=a+.171
    rope(h,[[x,8.427,z],[4.71*S((a+b)/2),8.256,3.89*C((a+b)/2)-.27],[4.71*S(b),8.427,3.89*C(b)-.27]],.036,cream)
   }
 }
 for(let j of [-1,1]){
  for(let i=0;i<5;i++)bush(h,j*rnd(3.22,4.46),7.94,rnd(-2.42,2.12),rnd(.5,.9))
  barrel(h,j*2.65,8.1,1.68,.95)
  let winch=group(h,3.19*j,8.49,1.01,0,0,0)
  cyl(winch,0,0,0,.36,.36,.88,brass,23,0,0,PI/2)
  for(let i=0;i<5;i++)ring(winch,(i-2)*.13,0,0,.36,.068,'edd6a3',0,PI/2)
  rope(h,[[j*3.18,8.623,1.52],[j*4.21,8.61,2.29],[j*5.31,7.36,1.59]],.081,'ffe49b')
  pole(h,3.34*j,7.87,-.97,3.402,j)
 }
 beacon(h,-.24,7.973,-.881,1.014)
 house(h,2.37,7.94,-.09,.77)
 house(h,-2.26,7.961,-1.1,.67)
 for(let j of [-1,1]){
   const x=3.34*j
   rope(h,[[x,11.06,-.97],[x*.71,10.65,-.45],[x*.32,11.13,-.48]],.032,cream)
   for(let i=0;i<=4;i++){
    const t=i/4
    cyl(h,x*(.96-.611*t),10.849-.37*S(t*PI),-.79+.473*t,.162,.01,.365,[mint,red,cream,'ffae27','56cec6'][i],4)
   }
 }
 return {h,stalks,legs,tag}
}
function pole(g,x,y,z,len,d){
 cyl(g,x,y+len/2,z,.062,.076,len,wood,10)
 o(g,x,y+len,z,.127,.127,.127,gold)
 box(g,x+d*.526,y+len-.47,z,1.05,.554,.066,d<0?jade:red,0,d*-.22,.05*d)
 box(g,x+d*.289,y+len-.47,z+.028,.162,.574,.072,cream,0,d*-.22,.05*d)
}
function house(g,x,y,z,s){
 const h=group(g,x,y,z,0,.233)
 h.scale.setScalar(s)
 box(h,0,.75,0,2.13,1.5,1.63,'f9cf8b')
 for(let j of [-1,1]){
  box(h,0,1.91,j*.49,2.49,.26,1.46,'24647a',.56*j)
  box(h,.597*j,.791,.847,.56,.581,.03,navy)
  box(h,.597*j,.791,.872,.443,.45,.04,orb)
 }
 rod(h,[-1.31,2.369,0],[1.31,2.369,0],.15,navy)
}

function surface(w){
 return new T.ShaderMaterial({
  uniforms:w.uniform,vertexShader:Paintbox.vs+`
   attribute vec4 paint;
   varying vec3 sight;
   void main(){
    vec3 pos=position,localNormal=normal,ink=paint.rgb;
    #ifdef USE_INSTANCING
      pos=(instanceMatrix*vec4(pos,1.)).xyz;
      mat3 basis=mat3(instanceMatrix);
      localNormal=basis*(normal/vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2])));
      ink*=instanceColor;
    #endif
    vec3 wp=(modelMatrix*vec4(pos,1.)).xyz;
    vec3 n=normalize(normalMatrix*localNormal);
    sight=n;
    emit(wp,normalize(n*mat3(viewMatrix)),ink,paint.a);
   }`,
  fragmentShader:Paintbox.light+Paintbox.inkPass+`
   varying vec3 sight;
   uniform sampler2D uFeet;
   uniform vec2 uFeetOrigin;
   uniform float uFeetWidth;
   uniform vec4 uCompanion;
   uniform float uTide;
   void main(){
    if(uPass>.5){gl_FragColor=vec4(1.);return;}
    vec3 n=normalize(vN),v=normalize(sight);
    vec3 sun=normalize(mix(uSun,vec3(-.52,.81,.38),.38));
    float direct=dot(n,sun);
    float key=smoothstep(-.40,1.,direct);
    float sh=shade();
    float ao=.91+.09*smoothstep(-.7,.7,n.y);
    float rim=pow(1.-abs(v.z),3.);
    vec3 color=vPigment*mix(vec3(.72,.72,.857),vec3(1.109,1.115,1.071),key*sh)*ao;
    color+=vec3(.06,.075,.087)*(.25+.75*max(n.y,0.));
    color+=mix(vec3(.03,.05,.09),vec3(.15,.16,.15),key)*rim;
    float gloss=pow(max(dot(n,normalize(sun+vec3(0.,.4,.81))),0.),mix(31.,17.,vK));
    color+=vec3(1.,.92,.81)*gloss*(.084+.49*vK)*sh;
    vec2 feet=(vW.xz-uFeetOrigin)/uFeetWidth+.5;
    if(vW.y<.14&&vW.y>-.36&&max(abs(feet.x-.5),abs(feet.y-.5))<.5)
      color*=1.-.39*texture2D(uFeet,feet).a;
    if(vK>.96)color=max(color,vec3(1.,.934,.63));
    if(uSpellCount>0)color+=spellLight(vW,n)*.87;
    vec3 d=vW-uHit;
    color+=uFlare*(.46*(1.-smoothstep(0.,6.,dot(d,d))));
    float fog=smoothstep(13.,46.,distance(vW.xz,uHero.xz));
    color=mix(color,vec3(.746,.928,.93),fog*.94);
    // Keep the silhouette and landing of the player readable behind a wrist.
    if(vW.y>.36&&vW.y<7.5){
      vec3 delta=vW-uHero;
      vec3 eye=mat3(viewMatrix)*delta;
      vec3 pe=mat3(viewMatrix)*(vW-uCompanion.xyz);
      float mask=length((eye.xy-vec2(0.,.65))*vec2(1.,.76));
      if(uCompanion.w>.0&&pe.z>.42)mask=min(mask,length((pe.xy-vec2(0.,.65))*vec2(1.,.76)));
      if((eye.z>.42||uCompanion.w>.0&&pe.z>.42)&&mask<1.06&&fract(dot(floor(gl_FragCoord.xy),vec2(.357,.625)))>.08+.92*smoothstep(.42,1.06,mask))discard;
    }
    if(abs(vW.y)<.135)color=inlay(color);
    gl_FragColor=vec4(color,1.);
   }`
 })
}
function bake(root,palette,cast=true){
 const z=V(),n=V(),normal=new T.Matrix3()
 function merge(g){
  const chunks=[],joints=[]
  let count=0,elements=0
  function scan(node,matrix){
   if(node.userData.joint){
    if(node.parent!==g)throw Error('Unrooted harbour hinge')
    joints.push(node);return
   }
   node.updateMatrix()
   const frame=new T.Matrix4().multiplyMatrices(matrix,node.matrix)
   if(node.geometry){
    const geo=node.geometry
    chunks.push({geo,frame,ink:node.pigment})
    count+=geo.attributes.position.count;elements+=geo.index?.count||geo.attributes.position.count
   }
   for(const child of node.children)scan(child,frame)
  }
  for(const child of g.children)scan(child,new T.Matrix4())
  g.clear()
  if(count){
   const xyz=new Float32Array(count*3),norm=new Float32Array(count*3)
   const rgb=new Uint8Array(count*4),index=new (count>65535?Uint32Array:Uint16Array)(elements)
   let v=0,k=0
   for(const {geo,frame,ink} of chunks){
    const pt=geo.attributes.position,nl=geo.attributes.normal,num=pt.count
    normal.getNormalMatrix(frame)
    const a=ink.color.clone().convertLinearToSRGB()
    const spec=ink.emissiveIntensity>1?255:Math.max(0,Math.round((.84-ink.roughness)*315))
    const map=geo.index?.array
    for(let j=0;j<(map?map.length:num);j++)index[k++]=v+(map?map[j]:j)
    for(let j=0;j<num;j++,v++){
     z.fromBufferAttribute(pt,j).applyMatrix4(frame).toArray(xyz,v*3)
     n.fromBufferAttribute(nl,j).applyNormalMatrix(normal).toArray(norm,v*3)
     rgb[v*4]=Math.round(255*a.r);rgb[v*4+1]=Math.round(255*a.g);rgb[v*4+2]=Math.round(255*a.b);rgb[v*4+3]=spec
    }
   }
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.BufferAttribute(xyz,3))
   geo.setAttribute('normal',new T.BufferAttribute(norm,3))
   geo.setAttribute('paint',new T.BufferAttribute(rgb,4,true))
   geo.setIndex(new T.BufferAttribute(index,1))
   geo.computeBoundingSphere()
   const part=new T.Mesh(geo,palette)
   if(cast)part.layers.enable(1)
   g.add(part)
  }
  for(const h of joints){merge(h);g.add(h)}
 }
 merge(root)
 return root
}
function buildCrab(w,parent,palette){
 const base=hinge(parent),body=crab(base),arms=[]
 for(const j of [-1,1]){
  const a=pincer(base,j),upper=hinge(base),elbow=hinge(base),lower=hinge(base)
  o(upper,0,0,0,1.07,.602,1.04,'c03a32')
  o(elbow,0,0,0,1.31,1.25,1.24,'a33a32');o(elbow,0,.18,.11,1.24,1.16,1.18,'d84c36')
  o(lower,0,0,0,1.23,.6,1.24,red)
  o(lower,0,-.27,0,1.19,.27,1.163,'f4633f')
  arms.push({...a,upper,elbow,lower})
 }
 bake(base,palette)
 return {base,...body,arms}
}
function stretch(node,a,b){
 node.position.copy(a).lerp(b,.5)
 const v=b.clone().sub(a)
 node.scale.y=Math.max(.01,v.length())
 node.quaternion.setFromUnitVectors(V(0,1,0),v.normalize())
}
function animate(rig,b,t,pose){
 const {h,stalks,legs,tag,arms,base}=rig
 const {rise,vigor,hit,turn,finale}=pose
 h.position.y=.13*S(t*1.65)-.19*hit
 h.rotation.z=.012*S(1.4*t)+.034*turn;h.rotation.y=-.03+.031*S(t*.85)
 base.rotation.x=.04*(1-rise)
 tag.rotation.z=.25*S(t*1.91)+hit*.61
 for(const {k,j,limb}of legs){
  const a=3.6*t+1.47*k+1.15*j
  limb.rotation.z=j*(.025+.08*(1-rise))*Math.max(0,S(a))
  limb.rotation.y=(.032+.075*(1-rise))*C(a)
 }
 for(const {e,j,lid}of stalks){
  const blink=Math.max(0,1-Math.abs((t+j*.016)%4.215-.172)/.114)
  e.rotation.z=-j*(.145+.047*S(t*1.3)+.077*hit)-.04*turn
  e.rotation.y=pose.look*.22-j*.093;e.rotation.x=.035+.083*S(t*1.64+j*.32)
  lid.scale.y=1-.92*Math.max(blink,hit*.57)
 }
 for(const a of arms){
  const {upper,elbow,lower,j,palm,knot,jaw}=a
  const which=j>0?1:0,hand=pose.hands[which]
  const {pos,spin,yaw,tilt,reach,shut,scale}=hand
  palm.position.copy(pos);palm.rotation.set(tilt,yaw,spin)
  palm.scale.set(scale*(1+.093*shut),scale*(1-.107*shut),scale)
  jaw.rotation.z=-j*(.012+.05*S(2*t+j)+.15*shut)
  knot.visible=!b||b.left[which]>.01
  const origin=V(j*4.42,3.5,1.01)
  const joint=V(j*(7.36+reach*1.1),2.01+pos.y*.28,Math.max(2.17,pos.z*.45))
  stretch(upper,origin,joint)
  elbow.position.copy(joint)
  stretch(lower,joint,pos)
 }
}
function resetSeed(){seed=20262524}
return {V,group,hinge,mesh,o,rock,box,rod,rope,cyl,ring,lathe,between,bush,bell,beacon,house,barrel,pole,ropeKnot,barnacles,bake,surface,buildCrab,animate,resetSeed,rnd,cream,navy,slate,red,rust,pale,sea,jade,mint,white,wood,oak,iron,gold,brass,orb}
})()
