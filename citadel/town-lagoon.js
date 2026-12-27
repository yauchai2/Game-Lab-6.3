'use strict'
// Daylight for the town miniature. Share the renderer and the dither texture
// with HillWorld. A single shadow pass lights the fixed scenery. The shoreline
// distance field ties the little white breakers to the actual model outline.
const TownLagoon=(()=>{
 const T=THREE,{W,H,Z,S,sea}=TownProjection
 const vary=`
  uniform sampler2D uNoise,uPaint,uShore;
  uniform highp sampler2DShadow uDepth;
  uniform float uShadowPixel;
  uniform float uTime;
  uniform mat4 uLight;
  varying vec3 w,n,c;
  varying vec2 uvMap;
 `
 const vertex=vary+`
  attribute vec4 ink;
  void main(){
   w=(modelMatrix*vec4(position,1.)).xyz;
   n=normalMatrix*normal;
   n=n*mat3(viewMatrix);
   c=ink.rgb;
   uvMap=w.xz/vec2(84.,59.81012658227848);
   float wave=sin(w.z*2.2-w.x*.55+uTime*2.95);
   w.x+=ink.a*(wave+.3*sin(uTime*5.+w.z));
   gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
  }
 `
 const shade=Paintbox.depthFilter+`
  const vec3 sunDir=vec3(-.43992,.86259,-.25015);
  float shadow(vec3 N){
   float tilt=max(0.,dot(N,sunDir));
   vec3 q=w+N*(94.*uShadowPixel*(1.79-1.32*tilt*tilt));
   return filteredShadow((uLight*vec4(q,1.)).xyz*.5+.5);
  }
 `
 const clay=vary+shade+`
  void main(){
   vec3 N=normalize(n);
   vec3 L=sunDir;
   vec3 V=vec3(.0,.79,.6131);
   float up=N.y*.5+.5,key=dot(N,L);
   #ifdef DAWN
    float day=1.;
   #else
    float day=shadow(N);
   #endif
   float direct=smoothstep(-.2,1.05,key);
   float rim=pow(1.-min(1.,abs(dot(N,V))),3.);
   vec3 paint=c;
   #ifdef GRASS
    vec3 turf=texture2D(uPaint,uvMap).rgb;
    vec3 flecks=texture2D(uNoise,w.xz*.137).rgb-.5;
    float land=smoothstep(.01,.72,N.y)*(1.-smoothstep(.02,.24,-w.y));
    paint*=mix(vec3(1.),turf*(1.+flecks.r*.08+flecks.b*.124+flecks.g*.05),land);
   #endif
   vec3 sky=mix(vec3(.41,.416,.45),vec3(.679,.737,.786),up);
   sky*=mix(vec3(.816,.881,.959),vec3(1.),day);
   vec3 sun=day*(direct*.328+.065)*vec3(1.116,.947,.671);
   vec3 color=paint*(sky+sun)+vec3(.134,.082,.039)*pow(1.-up,2.);
   color+=vec3(.98,.71,.31)*day*(rim*.21+.015)*smoothstep(-.1,.76,key);
   // Keep the side facing the sea cool and the paths warm.
   color+=vec3(.129,.149,.173)*max(.0,N.z)*(.56+.44*up);
   color+=paint*vec3(.225,.195,.132)*max(0.,dot(N,vec3(.54,-.25,.72)));
   color+=vec3(1.,.95,.86)*pow(max(.0,dot(normalize(L+V),N)),24.)*.087*day;
   color+=vec3(.016,.084,.091)*(1.-smoothstep(-1.6,-.32,w.y));
   gl_FragColor=vec4(color,1.);
  }
 `
 const currents=vary+shade+`
  void main(){
   vec2 st=w.xz;
   float t=uTime;
   vec3 swell=texture2D(uNoise,st*vec2(.018,.027)+vec2(.0,-.012)*t).rgb;
   vec3 rip=texture2D(uNoise,st*vec2(.029,.058)+vec2(-.009,.015)*t+swell.r*.018).rgb;
   float curl=(rip.g-.5)*.88+(swell.g-.5)*.61;
   float coast=texture2D(uShore,uvMap+vec2(rip.r-.5,curl)*.004).r;
   float lit=shadow(vec3(0.,1.,0.));
   float roll=swell.r*.34+swell.g*.17+rip.r*.29+.093;
   float flicker=smoothstep(.63,.81,.64*rip.g+.36*swell.g);
   float deep=clamp(roll*.66+.184+sin(.24*st.x+st.y*.57)*.054+.055*rip.b,0.,1.);
   vec3 blue=mix(vec3(.006,.314,.517),vec3(.015,.674,.743),deep);
   blue+=vec3(0.,.027,.026)*(1.-smoothstep(0.,.86,uvMap.y));
   float green=smoothstep(.17,1.04,coast);
   vec3 ocean=mix(blue,vec3(.031,.817,.783)+vec3(.123,.092,.088)*rip.r,green);
   ocean+=vec3(.011,.076,.098)*(flicker+.47*curl);
   float lip=coast+curl*.053+.046*(swell.r-.5);
   ocean*=.69+.31*lit;
   float ring=1.-smoothstep(.013,.043,abs(lip-.745-.021*sin(t*2.6+st.y*.68-st.x*.32)));
   float thin=1.-smoothstep(.005,.027,abs(lip-.622-.043*sin(t*1.88+st.x*.58)));
   float broken=smoothstep(.403,.621,rip.r*.46+.54*swell.g);
   float froth=ring*(.346+.676*broken)+thin*smoothstep(.59,.74,swell.r)*broken*.36+smoothstep(.82,.96,lip)*(.182+.537*broken);
   ocean=mix(ocean,vec3(.93,1.,.997),min(1.,froth));
   float sparkle=smoothstep(.73,.82,rip.g*.6+swell.g*.4)*smoothstep(.66,.77,rip.b);
   ocean+=vec3(.291,.328,.37)*sparkle;
   gl_FragColor=vec4(ocean,1.);
  }
 `
 function paper(w,h){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  const ctx=canvas.getContext('2d',{alpha:false})
  ctx.scale(w/W,h/H)
  return ctx
 }
 function texture(ctx){
  const t=new T.CanvasTexture(ctx.canvas)
  t.flipY=false
  t.minFilter=T.LinearMipMapLinearFilter
  return t
 }
 function studio(scene,noise){
  const sun=new T.OrthographicCamera(-47,47,43,-43,.1,210),cx=W/2,cz=Z(H/2)
  sun.position.set(cx-51,100,cz-29)
  sun.lookAt(cx,0,cz);sun.updateMatrixWorld()
  sun.layers.set(1)
  const size=window.innerWidth<=650?1536:2048
  const depth=new T.WebGLRenderTarget(size,size)
  depth.texture.minFilter=depth.texture.magFilter=T.NearestFilter
  depth.depthTexture=new T.DepthTexture(size,size,T.UnsignedIntType)
  depth.depthTexture.compareFunction=T.LessEqualCompare
  depth.depthTexture.minFilter=depth.depthTexture.magFilter=T.LinearFilter
  const silhouette=new T.MeshDepthMaterial({side:T.DoubleSide})
  const paint=paper(2048,1152),shore=paper(1536,864)
  const u={uShadowPixel:{value:1/size},uNoise:{value:noise},uTime:{value:0},uDepth:{value:depth.depthTexture},uPaint:{value:texture(paint)},uShore:{value:texture(shore)},uLight:{value:new T.Matrix4().multiplyMatrices(sun.projectionMatrix,sun.matrixWorldInverse)}}
  const mat=(fragmentShader,defines={})=>new T.ShaderMaterial({side:T.DoubleSide,vertexShader:vertex,fragmentShader,uniforms:u,defines})
  const bronze=mat(clay),porcelain=mat(clay,{DAWN:1}),grass=mat(clay,{GRASS:1}),water=mat(currents)
  let dirty=true
  function bake(gl){
   if(!dirty)return
   const old=gl.getRenderTarget()
   try{
    scene.overrideMaterial=silhouette
    gl.setRenderTarget(depth)
    gl.render(scene,sun)
    dirty=false
   }finally{scene.overrideMaterial=null;gl.setRenderTarget(old)}
  }
  function item(b,material=bronze,casts=true){
   const mesh=new T.Mesh(b.mesh(),material)
   scene.add(mesh)
   if(casts)mesh.layers.enable(1)
   return mesh
  }
  function finish(){
   u.uPaint.value.needsUpdate=true;u.uShore.value.needsUpdate=true
   const ground=new Sculpt.Form()
   ground.box(cx,sea-.06,cz,512,.12,512,'ffffff',0)
   item(ground,water,false)
  }
  function dispose(){
   for(const o of [depth,silhouette,u.uPaint.value,u.uShore.value,bronze,porcelain,water,grass])o.dispose()
  }
  return {item,paint,shore,grass,porcelain,finish,bake,time:u.uTime,invalidate(){dirty=true},dispose}
 }
 return {studio}
})()
