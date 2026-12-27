'use strict'
// Rigid-skin meshes retain the original body rig and its simulated cape. One
// world-space depth test per pixel, even on slopes and behind the stone arch.
const Players3D=(()=>{
 const T=THREE,heroScale=.816
 function knight(u){
  const g=Tailor.geometry('knight','sword')
  // Z-up model rig -> Y-up landscape. Triangle positions and cape are shared
  // between the main pass and sun pass. The UI viewer reuses the same rig.
  const vs=Knight.skin({
   declarations:`
   uniform mat4 modelViewMatrix,projectionMatrix,modelMatrix,uLight;
   uniform float uTexelWorld;
   uniform vec3 uSun;
   out vec4 vShade;
   out vec3 scenePoint;`,
   project:`
   vec4 rig=vec4(world.x,world.z,-world.y,1.);
   scenePoint=(modelMatrix*rig).xyz;
   vec3 normalW=normalize(mat3(modelMatrix)*vec3(normal.x,normal.z,-normal.y));
   float slope=clamp(dot(normalW,uSun),0.,1.);
   vShade=uLight*vec4(scenePoint+normalW*min(.069,uTexelWorld*(1.87-1.38*slope*slope)),1.);
   gl_Position=projectionMatrix*modelViewMatrix*rig;`
  })
  const fs=Knight.portrait({
   declarations:`
   uniform mat4 modelMatrix;
   in vec4 vShade;
   in vec3 scenePoint;
   ${Paintbox.spellLight}
   uniform highp sampler2DShadow uDepth;
   uniform vec3 uHit,uFlare,uThread,uLegend;
   uniform vec4 uSpark;
   uniform vec2 uMirror;
   uniform float uPass,uShadowPixel,uNight,uGrey,uCompanionTone;
   ${Paintbox.shadowKernel}`,
   frame:`
    vec3 axis=normalize(mat3(modelMatrix)*vec3(n.x,n.z,-n.y));
    n=vec3(axis.x,-axis.z,axis.y);`,
   mirror:`
   if(uMirror.x>0.){
    vec3 silver=mix(vec3(.63,.58,.78),vec3(1.,.979,.938),clamp(.13+.57*key+.29*n.z+.43*ao,0.,1.));
    silver+=.26*fres*vec3(1.,.53,.81)+.19*rim+.08*glint;
    silver=mix(silver,color.rgb,.16*(1.-fres));
    color.rgb=mix(color.rgb,silver,uMirror.x);
    color.a=uMirror.y;
   }`,
   scene:`
    float sun=shade();
    vec3 delta=scenePoint-uHit;
    float spill=1.-smoothstep(0.,10.,dot(delta,delta));
    vec3 theatre=mix(vec3(.663,.771,.946),vec3(1.021,1.,.982),sun);
    lit=lit*theatre+pigment*vec3(.364,.277,.193)*rim*rim*sun*ao;
    // A little cool sky stays on the far edge in shade. Ground contact
    // is local to the rig so neither of the two players can tint the other.
    lit+=fres*sky*(.48+.52*sun)*mix(vec3(.148,.136,.136),vec3(.041,.36,.527),uNight);
    lit*=.74+.26*smoothstep(.0,.265,world.z);
    lit+=uFlare*spill*spill*.58;
    if(uSpellCount>0)lit+=spellLight(scenePoint,vec3(n.x,n.z,-n.y));
    if(uCompanionTone>.0)lit=mix(lit,lit*vec3(.748,.791,.811)+.018,uCompanionTone);
    if(uThread.r>0.)lit=mix(lit,uThread*dot(lit,vec3(.31,.58,.11)),.54*clothTone*smoothstep(.11,.39,bright));
    if(uSpark.w>.0){
     vec3 d=uSpark.xyz-scenePoint;
     float k=uSpark.w*(1.-smoothstep(.026,1.05,dot(d,d)));
     lit+=vec3(.66,.247,.057)*k*k*(.29+.71*max(0.,dot(d,vec3(n.x,n.z,-n.y))*inversesqrt(.001+dot(d,d))));
    }
    lit+=uLegend*fres*smoothstep(.28,.85,bright);
    if(uGrey>.5)lit=vec3(dot(lit,vec3(.28,.63,.09)));`
  })
  const uniform={
   uSpark:{value:new T.Vector4()},uCompanionTone:{value:0},uSpells:u.uSpells,uSpellCount:u.uSpellCount,uSpellHue:u.uSpellHue,
   uMirror:{value:new T.Vector2(0,1)},uLegend:{value:new T.Vector3()},uThread:{value:new T.Vector3()},uDepth:u.uDepth,uSun:u.uSun,uTexelWorld:u.uTexelWorld,uShadowPixel:u.uShadowPixel,uLight:u.uLight,uPass:u.uPass,uFlare:u.uFlare,uHit:u.uHit,uNight:u.uNight,uGrey:u.uGrey,
   pitch:{value:.663},thumbnail:{value:0},gesture:{value:new T.Vector4()},joint:{value:new Float32Array(168)},cloth:{value:new Float32Array(9)},ground:{value:0},
   tint:{value:new T.Vector3(1.03,.98,.9)},cue:{value:new T.Vector4()}
  }
  const m=new T.RawShaderMaterial({vertexShader:vs,fragmentShader:fs,glslVersion:T.GLSL3,uniforms:uniform,side:T.DoubleSide})
  const actor=new T.Mesh(g,m)
  actor.frustumCulled=false;actor.layers.enable(1);actor.renderOrder=1
  actor.scale.setScalar(heroScale)
  actor.spellTip=new T.Vector3()
  const transition=PoseBlend.player()
  actor.setPose=(h,x,y,z,clock,animate)=>{
   const {id,index}=h
   // Some greetings only have four headings. A diagonal offset into a
   // four-heading clip otherwise turns every joint into NaN during blending.
   const dirs=model.moves[id].dirs
   const dir=Object.hasOwn(dirs,h.dir)?h.dir:typeof resolveDir==='function'?resolveDir(id,h.dir):Object.keys(dirs)[0]
   const role=h.role||job,hand=h.leisure?Gallery[role].kit:h.branch||discipline().id
   actor.geometry=Tailor.geometry(role,h.leisure?null:hand)
   // A short follow-through keeps the rod extended while the blast clears it.
   // Only the displayed pose is held; combat still fires on the original key.
   const held=id==='E01'&&h.spell&&SpellStage.owns(h.spell)&&role==='mage'&&index>=5
   const spell=h.spell?.i?.id,time=h.t*20
   let key=held?5:index
   let fraction=held?.13*Math.sin(Math.min(Math.PI,(time-5)*.46)):Math.max(0,time-index)
   const sky=id==='E02'&&(spell==='G06'&&role==='mage'||spell==='G24'&&role==='ranger')
   const ground=id==='E02'&&role==='mage'&&(spell==='G02'||spell==='G11')
   if((sky||ground)&&index>=7){
    // Let the gaze and grip linger through a directed release. The final
    // recovery blends back into the original key before locomotion resumes.
    const t=Math.min(1,Math.max(0,(time-11)/5)),ease=t*t*(3-2*t)
    const eased=7+Math.min(ground?1.09:.63,(ground?.31:.148)*(time-7))
    const pose=eased+(time-eased)*ease
    key=Math.min(index,Math.floor(pose))
    fraction=Math.max(0,pose-key)
   }
   let data=Knight.sample(id,dir,key,fraction,role,hand,id==='E01'||id==='E02'||id==='E03'?actor.spellTip:null,spell)
   if(sky){
    const lift=Math.max(0,Math.min(1,(time-1)/5,(16-time)/4))
    new T.Quaternion().fromArray(data,4).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-.39*lift)).toArray(data,4)
   }
   if(id==='A01'&&hand===Gallery[role].kit){
    // Lift the chin toward the high camera. The upper face stays visible
    // under hat brims. The reference pose in the guild has no such tilt.
    const raise=({knight:.129,warrior:.19,mage:.23,ranger:.21,assassin:.17})[role]
    new T.Quaternion().fromArray(data,4).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-raise)).toArray(data,4)
   }
   if(h.leisure)data=Tailor.leisure(data,role,h.leisure)
   else if(!h.role)data=transition(data,role,hand,id,dir,clock,animate)
   actor.rotation.y=h.angle||0
   const jet=actor.material.uniforms
   jet.uSpark.value.w=0
   jet.uCompanionTone.value=h.friend?(h.leisure?.11:1):0
   const dye=h.role?0:profile?.thread8?.[role]||0
   jet.uLegend.value.fromArray(!h.role&&phase==='fight'&&hero?.legend9?({sun:[.82,.24,.04],rime:[.25,.69,.89],leaf:[.25,.71,.18],tide:[.09,.45,.89],moon:[.6,.27,.96]})[hero.legend9]||[0,0,0]:[0,0,0])
   jet.uThread.value.fromArray([[0,0,0],[1.92,.74,.44],[.25,1.39,1.51],[.84,1.53,.52],[1.35,.78,1.94],[1.82,1.28,.36]][dye]||[0,0,0])
   if(data.length>192)jet.gesture.value.fromArray(data,192)
   else jet.gesture.value.set(0,0,0,1)
   jet.joint.value.set(data.subarray(0,168));jet.cloth.value.set(data.subarray(168,177));jet.cue.value.fromArray(h.lights||[0,0,0,0])
   const f=h.flash?1.46:1,chap=u.uChapter.value
   jet.tint.value.set(1.082*f,(chap===2?.91:1.013)*f,(chap===0?.87:1.01)*f)
   const unit=heroScale*3.43/256
   actor.position.set(x+data[190]*unit,y+.014+data[189]*unit/.79,z+data[191]*unit/.62)
  }
  return actor
 }
 const moves=Paintbox.vs+`
 attribute vec4 ink;
 attribute float socket;
 attribute float finish;
 flat out int glaze;
 uniform vec4 pose[36];
 uniform vec3 hue;
 ${Bearing.light}
 void main(){
   int i=int(socket+.5)*3;
   mat3 skin=transpose(mat3(pose[i].xyz,pose[i+1].xyz,pose[i+2].xyz));
   vec3 v=skin*position+vec3(pose[i].w,pose[i+1].w,pose[i+2].w);
   // The jelly and joint animation can scale non-uniformly. Use the
   // cofactor matrix rather than scaling the normals along with the body.
   vec3 n=mat3(cross(skin[1],skin[2]),cross(skin[2],skin[0]),cross(skin[0],skin[1]))*normal;
   glaze=int(finish+.5);
   vec3 point=(modelMatrix*vec4(v.x,v.z,-v.y,1.)).xyz;
   n=normalize(transpose(inverse(mat3(modelMatrix)))*vec3(n.x,n.z,-n.y));
   emit(point,n,tell(ink.rgb*hue),ink.a);
 }`
 const shaded=Paintbox.light+`
 ${Paintbox.jellyLight}
 flat in int glaze;
 uniform float wet;
 uniform float flash;
 uniform float ghost;
 uniform float danger;
 uniform float surface;
 void main(){
   if(uPass>.5){gl_FragColor=vec4(1.);return;}
   vec3 n=normalize(vN);
   if(dot(n,viewDir)<-.02)n=-n;
   vec3 tint=illuminate(vPigment,n,.17+.83*vK,.088,.237);
   float rim=pow(1.-max(0.,dot(n,viewDir)),3.);
   // Delicate contact tinting at the seams. Preserve hue in highlights.
   float sky=max(n.y,0.);
   float value=dot(vPigment,vec3(.257,.648,.095));
   tint+=vPigment*(.087+.16*rim+.052*sky)+vec3(.031,.041,.056)*sky*vK;
   tint+=vec3(.117,.126,.133)*rim*sky;
   tint+=.061*smoothstep(.76,.98,value)*vK;
   if(max(vPigment.r,max(vPigment.g,vPigment.b))<.24)tint*=.82;
   // Material response stays underneath all combat cues, wetness and flash.
   // Codes come from the forge bake. Keep the historical jelly fallback.
   if(glaze==1||glaze==2){
    float light=max(0.,dot(n,vec3(-.281,.899,.332)));
    float facet=pow(light,46.)+.47*pow(max(0.,dot(n,vec3(.862,.246,.436))),76.);
    if(glaze==1){
     tint+=vec3(.317,.186,.058)*sky*(.24+.76*rim)+vec3(.68,.55,.31)*facet;
     tint=mix(tint,vPigment,.071);
    }else{
     tint+=vec3(.137,.281,.315)*rim+.423*facet;
     tint=mix(tint,vPigment,.21);
    }
   }else if(glaze==3){
    tint+=vPigment*vec3(.116,.25,.124)+vec3(.217,.087,.016)*sky;
   }else if(glaze==4){
    tint+=vec3(.094,.101,.107)*(.34+.66*sky)*vK;
   }else if(glaze==5||surface==1.){
    float gel=glaze==5?1.:smoothstep(.39,.599,vPigment.b-vPigment.r)*smoothstep(.54,.72,vPigment.b);
    tint=jellyLight(tint,n,gel);
   }
   if(surface==2.){
    float stripe=smoothstep(.14,.52,vPigment.r-vPigment.g);
    tint=mix(tint*vec3(.946,.924,.876),tint*vec3(1.,.919,.849)+vec3(.042,.003,.011),.592*stripe);
   }
   tint+=vec3(1.,.32,.15)*danger*(.28+rim);
   tint=mix(tint,vec3(.42,.89,1.),wet*(.48+.27*rim));
   tint=mix(tint,vec3(1.11,1.01,.91),.72*flash);
   if(ghost>.0&&hash2(floor(gl_FragCoord.xy)).x>ghost)discard;
   gl_FragColor=vec4(tint,1.);
 }`
 // Different silhouettes occupy the same collision roles. Keep the health
 // markers above the local crown, horns, or wings at every zoom setting.
 const reach=[
  [.94,.83,.61,1.2,.53,.54,1.27,1.32,.77],
  [.86,.78,.74,1.12,.53,.54,1.28,1.22,.74],
  [.94,.81,.68,1.16,.53,.54,1.19,1.28,.69],
  [.96,.82,.69,1.14,.53,.54,1.29,1.24,.76],
  [.88,.82,.67,1.19,.53,.54,1.25,1.28,.71]
 ]
 const clearances=[
  [1.59,1.95,2.67,3.12,1.38,1.58,3.39,3.51,2.17],
  [1.53,1.92,1.92,2.42,1.38,1.58,3.15,3.46,2.29],
  [1.63,1.94,2.54,2.92,1.38,1.58,3.14,3.5,2.62],
  [1.52,1.85,2.42,2.66,1.38,1.58,3.15,3.02,2.35],
  [1.54,1.83,2.71,3.12,1.38,1.58,3.31,3.77,2.56]
 ]
 function modelFor(name,chapter,id){
  const def=(typeof realmFigures!=='undefined'&&realmFigures[chapter+'_'+id])||figures3D[name],g=new T.BufferGeometry()
  const a=Knight.decode(def.vertices,Uint8Array),v=new DataView(a.buffer)
  const n=a.length/14,xyz=new Float32Array(n*3),nor=new Float32Array(n*3),ink=new Uint8Array(n*4),parts=new Uint8Array(n),finishes=new Uint8Array(n)
  for(let j=0;j<n;j++){
   for(let k=0;k<3;k++){
    xyz[j*3+k]=v.getInt16(j*14+k*2,true)/4096
    nor[j*3+k]=v.getInt8(j*14+6+k)/127
    ink[j*4+k]=a[j*14+10+k]
   }
   ink[j*4+3]=a[j*14+13]
   const slot=a[j*14+9]
   parts[j]=slot&15;finishes[j]=slot>>>4
  }
  for(const [key,attr,num,normalized] of [['position',xyz,3],['normal',nor,3],['ink',ink,4,true],['socket',parts,1],['finish',finishes,1]])g.setAttribute(key,new T.BufferAttribute(attr,num,!!normalized))
  g.setIndex(new T.BufferAttribute(Knight.decode(def.indices,def.indexSize===2?Uint16Array:Uint32Array),1))
  const frames=def.poses.map(f=>new Float32Array(f.flat()))
  return {g,frames,surface:id===9?2:chapter===0&&id===0?1:0}
 }
 function figure(u,base){
  const uniforms={...u,bearing:{value:new T.Vector4(0,0,0,0)},surface:{value:base.surface},pose:{value:new Float32Array(144)},flash:{value:0},wet:{value:0},danger:{value:0},ghost:{value:0},hue:{value:new T.Vector3(1,1,1)}}
  const mat=new T.ShaderMaterial({uniforms,vertexShader:moves,fragmentShader:shaded,side:T.DoubleSide})
  const actor=new T.Mesh(base.g,mat)
  actor.frustumCulled=false;actor.layers.enable(1)
  actor.setPose=(m,x,y,z)=>{
   const v=(m.walk??0)%12,j=m.pose??(m.flash?13:m.ready?12:Math.floor(v))
   const a=base.frames[j]||base.frames[0],b=base.frames[(j+1)%12]||a,t=j>=12?0:v-Math.floor(v)
   const p=uniforms.pose.value
   for(let i=0;i<a.length;i++)p[i]=a[i]+(b[i]-a[i])*t
   if(m.vendor&&a.length===144){
    // The merchant has twelve rigid joints, including a separate blink pivot,
    // two paws, the stock on the counter and both hanging lanterns.
    const {wave,bow,blink,toss}=m.vendor
    for(let i=0;i<a.length;i++){
     p[i]+=(base.frames[12][i]-p[i])*wave
     p[i]+=(base.frames[13][i]-p[i])*bow
    }
    for(const k of [38,42,46])p[k]*=1-.94*blink
    for(let k=0;k<3;k++){
     const life=Math.max(0,Math.min(1,(toss-.074*k)/.38))
     p[(8+k)*12+11]+=.154*Math.sin(Math.PI*life)
    }
   }
   uniforms.wet.value=m.frozen?1:m.wet?.35:0;uniforms.flash.value=m.flash?(m.glint?.29:.53):0
   uniforms.ghost.value=m.ghost||0;uniforms.danger.value=m.danger||0
   const grade=m.hue||[1.015,1.01,1]
   uniforms.hue.value.fromArray(grade)
   const recoil=m.reaction
   actor.position.set(x+(recoil?.x||0),y+.012+(recoil?.rise||0)+(m.surge?.rise||0),z+(recoil?.z||0))
   actor.rotation.set((recoil?.z||0)*.57+(m.surge?.pitch||0),m.yaw||0,-(recoil?.x||0)*.57+(m.surge?.roll||0),'ZXY')
   actor.scale.setScalar(m.scale||1)
   uniforms.bearing.value.set(0,0,0,0)
   if(m.bearing)Bearing.apply(p,m.bearing,actor,uniforms.bearing.value)
   const squash=(m.squash||0)+(recoil?.squash||0)
   if(squash){actor.scale.y*=1-squash;actor.scale.x*=1+squash*.62;actor.scale.z*=1+squash*.62}
  }
  return actor
 }
 function mount(world){
  const {scene,uniform:u}=world,hero=knight(u)
  // Preserve each rig's current joints, cloth and facial animation in
  // the sun view. Share its uniform records so the linker can remove all
  // lighting varyings from the position-only program. The world restores
  // the original material before drawing either player's view.
  function addActor(mesh){
   const lit=mesh.material
   const pass=new lit.constructor({
    vertexShader:lit.vertexShader,glslVersion:lit.glslVersion,uniforms:lit.uniforms,
    fragmentShader:lit.isRawShaderMaterial?
     'precision highp float; out vec4 color; void main(){color=vec4(1.);}':
     'void main(){gl_FragColor=vec4(1.);}',
    side:lit.side,colorWrite:false
   })
   world.depthParts.push({mesh,lit,pass})
   scene.add(mesh)
  }
  addActor(hero)
  let reflection,partner
  // Draw only the fragments behind an opaque body, then the real player
  // covers the visible part. The same rig drives both draws. No extra sun
  // pass, proxy character, stencil buffer or full-screen render target.
  const occluded=new Map()
  function sight(a,actors,second=false){
   if(!a)return
   let back=occluded.get(a)
   const active=a.visible&&actors?.some(m=>{
    // The near edge must be able to cover the torso in this camera.
    // A slime behind the boots or a distant familiar needs no second rig.
    const big=m.k===3||m.k===6||m.k===7
    const x=m.x-a.position.x,z=m.z-a.position.z
    if(big){
     const r=.91+(m.whale18?1.55:1.07)*m.scale
     return z>-r&&z<r+1.6&&Math.abs(x)<r
    }
    const r=.85*m.scale
    if(Math.abs(x)>.65+r||z<-r||z>3.25||m.scale<.34)return false
    const top=(clearances[world.data.chapter]?.[m.k]||2)*.92+(m.flying||0)
    const dy=world.data.height(m.x,m.z)-a.position.y
    return z*world.sn<(dy+top-.55)*world.cs+.36
   })
   if(!active){if(back)back.visible=false;return}
   if(!back){
    const aa=u.uCovered.value
    const matte=new T.RawShaderMaterial({
     vertexShader:a.material.vertexShader,uniforms:a.material.uniforms,glslVersion:T.GLSL3,
     fragmentShader:`precision highp float;
      out vec4 color;
      void main(){
       ${aa?'':'if(mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.)<1.)discard;'}
       color=vec4(${second?'0.47,1.,.989':'1.,.909,.549'},.51);
      }`,
     side:T.DoubleSide,depthWrite:false,depthFunc:T.GreaterDepth,alphaToCoverage:aa
    })
    back=new T.Mesh(a.geometry,matte)
    back.frustumCulled=false;back.renderOrder=.5
    back.name=second?'sight/partner':'sight/lead'
    a.add(back);occluded.set(a,back)
   }
   back.geometry=a.geometry
   back.visible=true
  }
  const echoes=[]
  function silhouette(){
   // One depth prepass makes the entire articulated model translucent as
   // a unit. Back faces, the inside of the hood and covered limbs stay hidden.
   const a=knight(u)
    a.layers.set(0);a.renderOrder=91
    Object.assign(a.material,{transparent:true,forceSinglePass:true,depthWrite:false,depthFunc:T.EqualDepth})
    const shell=new T.Mesh(a.geometry,new T.RawShaderMaterial({
     vertexShader:a.material.vertexShader,uniforms:a.material.uniforms,glslVersion:T.GLSL3,
     fragmentShader:'precision highp float; out vec4 color; void main(){color=vec4(0.);}',
     side:T.DoubleSide,transparent:true,forceSinglePass:true,colorWrite:false,depthWrite:true
    }))
    shell.frustumCulled=false;shell.renderOrder=90
    a.add(shell);scene.add(a)
    return a
  }
  function replayGhosts(list){
   let n=0
   // The translucent striker must use the same articulated mesh and held
   // weapon as the real attack. Reuse depth shells instead of a 2D portrait.
   if(list)for(let i=list.length-1;i>=0&&n<4;i--){
    const f=list[i]
    if(f.type!=='ghost'||!model.moves[f.id])continue
    const t=f.t/f.life,alpha=.59*Math.sin(Math.PI*Math.sqrt(t))
    if(alpha<.028)continue
    const a=echoes[n]??=silhouette()
    const k=Math.max(0,Math.min(f.index-4+f.t*14,model.moves[f.id].n-1))
    const x=f.x/METRE,z=f.y/METRE
    a.visible=true;n++
    a.setPose({role:job,branch:discipline().id,id:f.id,dir:f.dir,t:k/20,index:Math.floor(k)},x,world.data.height(x,z),z)
    a.children[0].geometry=a.geometry
    a.material.uniforms.uMirror.value.set(.48+.37*t,alpha)
    a.material.uniforms.uThread.value.set(1.1,.32,1.68)
    world.shadowFoot(x,z,.61,.33,.36*alpha)
   }
   for(let j=n;j<echoes.length;j++)echoes[j].visible=false
  }
  function reflect(f,h){
   reflection??=silhouette()
   const t=f.t,clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>(x=clamp(x),x*x*(3-2*x))
   const key=7+2.1*ease(t/.132),glaze=ease((t-.057)/.076),alpha=1-.21*glaze-.79*ease((t-.218)/.352)
   const pose={role:f.role,branch:f.branch,dir:f.dir,id:'E02',t:key/20,index:Math.floor(key),spell:{i:{id:'G27'}}}
   const a=reflection,p=f.a
   a.visible=true;a.setPose(pose,p.x,p.y,p.z)
   a.children[0].geometry=a.geometry
   a.material.uniforms.uMirror.value.set(glaze,alpha)
   a.material.uniforms.uThread.value.copy(hero.material.uniforms.uThread.value)
   world.shadowFoot(p.x,p.z,.69,.43,.51*alpha)
   if(h.spell?.i?.id==='G27'&&h.id==='E02'){
    hero.visible=t>=.106
    hero.material.uniforms.uMirror.value.set(1-ease((t-.092)/.1),1)
   }
  }
  const citizens=[]
  const reveals=new Map()
  // Key each arrival to the represented character, never to visibility.
  // Camera pans and changes of zoom therefore never restart the same entrance.
  function arrive(key,subject,state,delay=0,duration=.36){
   const time=state.time||0
   if(!subject){reveals.delete(key);return 1}
   if(reveals.get(key)?.subject!==subject)reveals.set(key,{subject,at:time})
   const f=reveals.get(key)
   if(state.motion===false)f.at=time-2
   const p=Math.max(0,Math.min(1,(time-f.at-delay)/duration))
   return .018+.982*(1+(p-1)**2*(2.43*(p-1)+1.43))
  }
  const greeting={near:false,start:-9,sale:-9,goods:null,paid:null}
  function seller(pos,state,t){
   const c=greeting
   const near=!!state.marketFocus||Math.hypot(state.x-pos.x,state.z-pos.z)<4.05
   if(near&&!c.near)c.start=t
   if(c.goods!==state.goods||c.paid!==state.paid){
    c.goods=state.goods;c.paid=state.paid;c.sale=t
   }
   c.near=near
   if(!state.motion)return
   const k=Math.max(0,Math.min(1,(t-c.start)/1.84)),toss=t-c.sale
   const wave=Math.sin(Math.PI*k)**.64*(.73+.26*Math.sin(k*Math.PI*7))
   const bow=state.paid?Math.sin(Math.PI*Math.min(1,toss/.765)):0
   const blink=Math.max(0,1-Math.abs(t%3.819-2.398)/.095)
   return {wave,bow,blink,toss}
  }
  const pool=Object.entries(figures3D).map(([name],i)=>({name,base:modelFor(name,world.data.chapter,i),batch:[],count:0}))
  // Reuse the contact atlas. Snow takes a shallow print from the actual
  // sole, never from elapsed walking time, a predicted step or a sound cue.
  const impressions=[],lastSole=[]
  let pressedAt=-1
  function powder(s,state){
   const t=state.time
   if(!state.motion||state.mode==='camp'||t<pressedAt||t-pressedAt>.47){
    lastSole.length=impressions.length=0
   }
   if(!state.motion||state.mode==='camp')return
   if(!state.paused&&t!==pressedAt){
    pressedAt=t
    const sample=s.samples
    for(let seat=0;seat<2;seat++){
     const a=seat?partner:hero,h=seat?state.partner:state.hero
     if(!h||!a?.visible||a.scale.x<heroScale*.989||h.id!=='C01'&&h.id!=='A02'){
      lastSole[seat]=null
      continue
     }
     const old=lastSole[seat],x=a.position.x,z=a.position.z
     const walk=old&&Math.hypot(old.x-x,old.z-z)
     const limbs=a.material.uniforms.joint.value,step={x,z}
     lastSole[seat]=step
     for(const boot of [4,12]){
      const k=boot*8,rot=new T.Quaternion().fromArray(limbs,k+4)
      const base=Tailor.sole(h.role||job,boot,rot)
      if(!base)continue
      const rise=limbs[k+2]+base.z
      step[boot]=rise<(old?.[boot] ? .064 : .034)
      if(!step[boot]||old?.[boot]||!walk||walk>1.54)continue
      const heel=new T.Vector3(limbs[k],0,-limbs[k+1]).multiply(a.scale).applyQuaternion(a.quaternion).add(a.position)
      const i=Atlas.index(heel.x,heel.z)
      if(sample.deck[i]>-80||sample.water[i]<.1||sample.pool[i]<.12||sample.stone[i]<.05)continue
      if(impressions.some(b=>Math.hypot(heel.x-b.x,heel.z-b.z)<.33))continue
      const v=new T.Vector3(1,0,0).applyQuaternion(rot)
      v.set(v.x,0,-v.y).applyQuaternion(a.quaternion)
      impressions.push({x:heel.x,z:heel.z,angle:Math.atan2(v.z,v.x),t})
      if(impressions.length>12)impressions.shift()
     }
    }
   }
   while(impressions.length&&t-impressions[0].t>=1.34)impressions.shift()
   const ctx=world.foot,pix=320/world.uniform.uFeetWidth.value
   for(const mark of impressions){
    const age=(t-mark.t)/1.34
    ctx.save()
    ctx.translate(160+(mark.x-world.x)*pix,160+(mark.z-world.z)*pix)
    ctx.scale(pix,pix);ctx.rotate(mark.angle)
    ctx.globalAlpha=.423*Math.min(1,(1-age)*1.57)
    ctx.fillStyle='white'
    ctx.beginPath();ctx.ellipse(.087,0,.201,.155,0,0,Math.PI*2);ctx.fill()
    ctx.beginPath();ctx.ellipse(-.166,0,.097,.115,0,0,Math.PI*2);ctx.fill()
    ctx.restore()
   }
  }
  // A broad body shadow and two small contact patches share the same
  // underfoot atlas. Work from the posed ankles rather than the walk timer
  // so a held greeting, stagger or leap agrees with the rendered boots.
  const toe=new T.Vector3(),forward=new T.Vector3(),ankle=new T.Quaternion()
  function groundActor(a,x,z,rise,role){
   if(!a.visible||rise<=.02)return
   const limbs=a.material.uniforms.joint.value
   const size=a.scale.x,level=a.position.y-world.data.height(x,z),air=Math.max(0,level-.02)
   world.shadowFoot(x,z,size*1.24+air*.19,size*.851+air*.19,rise*.53/(1.+air*1.7))
   for(let boot=4;boot<=12;boot+=8){
    const k=boot*8
    ankle.fromArray(limbs,k+4)
    if(!Tailor.sole(role,boot,ankle,toe))continue
    const gap=Math.max(0,level+size*(limbs[k+2]+toe.z)-.02)
    if(gap>=.32)continue
    toe.set(limbs[k]+toe.x,0,-limbs[k+1]-toe.y).multiplyScalar(size).applyQuaternion(a.quaternion)
    forward.set(1,0,0).applyQuaternion(ankle)
    const angle=Math.atan2(-forward.y,forward.x)-a.rotation.y
    const rx=size*(.569-.16*Math.abs(forward.z))+gap*.53,rz=size*.429+gap*.47
    world.shadowFoot(a.position.x+toe.x,a.position.z+toe.z,rx,rz,.907*rise*(1-gap/.32),angle)
   }
  }
  function place(state){
   const {data:s}=world,{x,z,sites,hero:h}=state
   hero.visible=!!h
   hero.material.uniforms.uMirror.value.set(0,1)
   if(reflection)reflection.visible=false
   replayGhosts(state.ghosts)
   if(h){
    const amt=state.port19?1:arrive('lead',(h.role||job)+'/'+(h.branch||discipline().id),state,.02,.367)
    hero.scale.setScalar(heroScale*amt)
    hero.setPose(h,x,s.height(x,z)+.52*(1-amt),z,state.time,state.motion!==false&&!state.paused)
    const step=state.motion!==false&&typeof SpellStage!=='undefined'&&SpellStage.mirror.look()
    if(step)reflect(step,h)
    groundActor(hero,x,z,amt,h.role||job)
   }
   const p=state.partner
   const appear=arrive('duet',p?.role,state)
   if(partner)partner.visible=!!p
   if(p){
    if(!partner)addActor(partner=knight(u))
    partner.scale.setScalar(heroScale*appear)
    partner.setPose(p,p.x,s.height(p.x,p.z)+.52*(1-appear),p.z,state.time,state.motion!==false&&!state.paused)
    partner.material.uniforms.uThread.value.set(.25,1.39,1.51)
    groundActor(partner,p.x,p.z,appear,p.role||job)
   }
   if(s.chapter===3&&!state.city)powder(s,state)
   for(let k of pool)k.count=0
   function add(which,m,height=0){
    const base=pool[which],i=base.count++
    if(!base.batch[i])addActor(base.batch[i]=figure(u,base.base))
    const a=base.batch[i];a.visible=true
    a.setPose(m,m.x,s.height(m.x,m.z)+height,m.z)
   }
   for(const m of state.actors||[]){
    if(m.whale18)continue
    if(Math.abs(m.x-x)>world.width*.66||Math.abs(m.z-z)>world.width*.74)continue
    add(m.k,m,m.flying||0)
    let r=(m.k===0?.88:m.k===1?.65:.69)*m.scale
    world.shadowFoot(m.x,m.z,r*1.2,r*.92,m.k>=4&&m.k<=5?.48:.83)
   }
   if(state.city){
    const {van,people}=state.city,t=world.clock
    const cart=arrive('counter',van,state,.234,.51)
    add(9,{x:van.x,z:van.z,yaw:-.413+.26*(1-cart),scale:.951*cart,walk:t*3.24,vendor:seller(van,state,t)},Math.max(0,.189*(1-cart)))
    world.shadowFoot(van.x,van.z,2.431*cart,1.301*cart,.931*cart)
    for(let j=0;j<people.length;j++){
     const p=people[j],a=citizens[j]??=knight(u)
     if(!a.parent)addActor(a)
     a.visible=Math.abs(world.x-p.x)<world.width*.54+1.3&&Math.abs(world.z-p.z)<world.width*.5+2.523
     const rise=arrive('friend'+j,p.role,state,.13+j*.08,.36)
     if(!a.visible)continue
     const id=p.id||'A01',sec=(p.time??t+p.delay)%(model.moves[id].n/20)
     a.scale.setScalar(.695*rise)
     a.setPose({...p,friend:true,id,t:sec,index:Math.floor(sec*20)},p.x,s.height(p.x,p.z)+(1-rise)*.6,p.z)
     groundActor(a,p.x,p.z,rise,p.role||job)
    }
   }
   sight(hero,state.actors);sight(partner,state.actors,true)
   const sale=sites&&(state.mode==='camp'||state.merchant)
   const cart=arrive('cart',sale&&sites[2],state,.106,.48)
   const beacon=arrive('door',sale&&!state.panel&&sites[1],state,.147,.525)
   if(sale){
    const [a,b,c]=sites,t=world.clock
    add(9,{x:c.x,z:c.z,yaw:(-.43-.26*(1-cart))*world.islands.west,scale:.925*cart,walk:t*3.24,vendor:seller(c,state,t)},Math.max(0,.22*(1-cart)))
    world.shadowFoot(c.x,c.z,2.38*cart,1.31*cart,.93*cart)
    if(!state.panel){
     add(10,{x:b.x,z:b.z,scale:beacon*(.39+.011*Math.sin(t*2.73)),yaw:Math.sin(t*1.46)*.18},1.39+.16*Math.sin(t*2.34))
     world.shadowFoot(b.x,b.z,1.26*beacon,.74*beacon,.32)
    }
   }
   for(const k of pool)for(let i=k.count;i<k.batch.length;i++)k.batch[i].visible=false
  }
  // Follow the final pose after interpolation, including a second local
  // or remote traveller. Z-up joint coordinates use the same swizzle as
  // the vertex shader. A lantern cannot drift away during a dodge.
  function hand(seat,left=true){
   const a=seat===1?hero:partner
   if(!a?.visible)return
   const r=a.material.uniforms.joint.value,k=left?80:144
   return new T.Vector3(r[k],r[k+2],-r[k+1]).multiply(a.scale).applyQuaternion(a.quaternion).add(a.position)
  }
  function carry(seat,t){
   const a=seat===1?hero:partner
   if(!a?.visible)return
   const left=hand(seat,true),right=hand(seat,false)
   // Prefer the wrist in front of the chest or outside its silhouette.
   // A dead band keeps the light on that wrist through the running cycle.
   const score=p=>.76*(p.z-a.position.z)+.67*Math.abs(p.x-a.position.x)+.26*(p.y-a.position.y)
   const diff=score(left)-score(right)
   if(a.carryLeft==null||Math.abs(diff)>.32)a.carryLeft=diff>0
   const p=a.carryLeft?left:right
   const side=p.x-a.position.x
   p.x+=.329*Math.tanh(6*side)
   p.z+=.329+.435*Math.max(0,Math.min(1,(a.position.z-p.z)*2))
   p.y+=.202+.04*Math.sin(t*6.24)
   a.material.uniforms.uSpark.value.set(p.x,p.y,p.z,1+.15*Math.sin(t*4.3))
   return p
  }
  return {place,pool,hero,hand,carry,get reflection(){return reflection}}
 }
 // A second pose, sharing only the immutable costume buffers. The model
 // in the street keeps its current animation, angle and cloth simulation.
 function miniature(world,{role,branch}={}){
  const a=knight(world.uniform)
  a.material.uniforms.uLight={value:new T.Matrix4().makeTranslation(400,0,0)}
  a.setPose({id:'A01',dir:'S',index:0,t:0,role,branch},0,0,0,0,false)
  return a
 }
 return {mount,miniature,heroScale,size:(chapter,k)=>reach[chapter][k],clearance:(chapter,k)=>clearances[chapter][k]}
})()
