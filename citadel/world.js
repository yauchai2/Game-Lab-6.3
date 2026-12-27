'use strict'
// Orthographic camera over a real 3D scene. The same transform is used for
// picking, sockets, particle overlays and off-screen bearings.
class HillWorld{
 constructor(canvas){
  const T=THREE
  this.canvas=canvas
  const gl=this.gl=new T.WebGLRenderer({canvas,alpha:false,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:false,stencil:false})
  gl.info.autoReset=false
  this.dpr=0;this.resize(1.5)
  this.scene=new T.Scene()
  this.camera=new T.OrthographicCamera(-10,10,6,-6,.5,145)
  this.camera.layers.enable(2);this.camera.layers.enable(3)
  this.sun=new T.OrthographicCamera(-20,20,20,-20,.5,126)
  this.sun.layers.set(1)
  this.angle=38*Math.PI/180;this.sn=Math.sin(this.angle);this.cs=Math.cos(this.angle)
  this.focus=new T.Vector3();this.target=new T.Vector3()
  this.noise=Paintbox.paintNoise()
  this.shadowSize=1536
  const d=this.depth=new T.WebGLRenderTarget(this.shadowSize,this.shadowSize)
  d.texture.minFilter=d.texture.magFilter=T.NearestFilter
  d.depthTexture=new T.DepthTexture(this.shadowSize,this.shadowSize,T.UnsignedIntType)
  d.depthTexture.compareFunction=T.LessEqualCompare
  d.depthTexture.minFilter=d.depthTexture.magFilter=T.LinearFilter
  // Moving props can keep their lit material in the sun pass. Even
  // with uPass set, WebKit validates every sampler before drawing.
  // A one-texel comparison target avoids sampling the attached depth map.
  this.noShadow=new T.DepthTexture(1,1,T.UnsignedIntType)
  this.noShadow.compareFunction=T.LessEqualCompare
  this.noShadow.needsUpdate=true
  this.footCanvas=document.createElement('canvas');this.footCanvas.width=this.footCanvas.height=320
  // This small alpha mask crosses from Canvas2D into WebGL. A CPU-backed
  // source avoids synchronising two GPU contexts in the middle of a draw.
  this.foot=this.footCanvas.getContext('2d',{willReadFrequently:true})
  const sole=this.soleInk=this.foot.createRadialGradient(0,0,.05,0,0,1)
  sole.addColorStop(0,'white');sole.addColorStop(.35,'#ffffffc0');sole.addColorStop(1,'#ffffff00')
  this.feet=new T.CanvasTexture(this.footCanvas)
  this.feet.generateMipmaps=false;this.feet.flipY=false;this.feet.minFilter=T.LinearFilter
  this.x=0;this.z=0;this.y=0;this.zoom=1;this.width=20;this.heroPos=new T.Vector3()
  this.look=0;this.dirty=true;this.snap=true;this.clock=0
  this.showShadow=true;this.castTime=-1;this.casts=0;this.frame=0
 }
 resize(f){
  f=Math.min(2,Math.max(.67,f))
  if(f===this.dpr)return
  this.dpr=f
  if(this.depth){
   this.shadowSize=f<1?1024:f>1.66?2048:1536
   this.depth.setSize(this.shadowSize,this.shadowSize)
   if(this.uniform)this.uniform.uShadowPixel.value=1/this.shadowSize
  }
  this.gl.setSize(Math.round(f*1200),Math.round(f*676),false)
 }
 retireScene(){
  if(!this.data)return
  const resources=new Set()
  this.scene.traverse(m=>{
   if(m.geometry)resources.add(m.geometry)
   if(m.material)resources.add(m.material)
   if(m.isInstancedMesh)resources.add(m)
  })
  for(const row of this.depthParts)resources.add(row.pass)
  for(const resource of resources)resource.dispose()
  for(const k of ['uContact','uFields','uAlter','uCourt'])this.uniform[k].value.dispose()
 }
 lost(){
  // Remove the old renderer's dispose listeners while the context is lost.
  // The CPU geometry and maps stay attached and re-upload on the next draw.
  this.retireScene()
  this.depth.dispose();this.noShadow.dispose();this.feet.dispose();this.noise.dispose()
  Tailor.retire();ItemModels.retire();GroundMarks.retire();SpellStage.retire()
  window.TownGuide?.lost()
 }
 load(s,d){
  if(this.data===s)return
  if(this.data?.city)window.TownGuide?.release()
  const T=THREE
  this.retireScene()
  this.scene.clear();this.port19=null
  this.data=s;this.islands=d;this.foundAt=null
  const u=this.uniform=Paintbox.pigment(s,d,this.noise)
  u.uCovered={value:!!this.gl.getContext().getContextAttributes()?.antialias}
  u.uFeet.value=this.feet;u.uShadowPixel.value=1/this.shadowSize
  this.scene.background=new T.Color([.24,.53,.84,.69,.49][s.chapter],.75,.91)
  const ground=Paintbox.terrain(s,u)
  // Tiles use world coordinates and do not move. A sphere overestimates a
  // shallow patch, especially through a vertical crop. Bound the full apron
  // as well as the survey grid once, never while panning.
  this.lowWater=0
  for(const tile of ground.children){
   tile.geometry.computeBoundingBox()
   this.lowWater=Math.min(this.lowWater,tile.geometry.boundingBox.min.y)
  }
  this.tiles=ground.children
  // Keep the exact casting silhouette, including wind, arrival and wheat.
  // The sun needs positions and depth only. Use the same vertex program
  // so the renderer can discard lighting inputs and all colour work.
  this.depthParts=[]
  const masks=new Map()
  const caster=(mesh,kind)=>{
   if(!mesh.layers.isEnabled(1))return
   const lit=mesh.material
   if(!masks.has(kind))masks.set(kind,new T.ShaderMaterial({
    vertexShader:lit.vertexShader,fragmentShader:'void main(){gl_FragColor=vec4(1.);}',
    uniforms:u,defines:lit.defines,side:T.DoubleSide,colorWrite:false
   }))
   this.depthParts.push({mesh,lit,pass:masks.get(kind)})
  }
  for(const tile of this.tiles)caster(tile,'land')
  this.scene.add(ground)
  const list={...Botany.grow(s.chapter),...Masonry.library(s.chapter)}
  if(typeof Landmarks!=='undefined')Object.assign(list,Landmarks.install(s,d))
  if(s.city)Object.assign(list,CityKit.library(),Riverside.library())
  this.pieces=[]
  const rand=Atlas.rng(338)
  for(const [key,b] of Object.entries(list)){
   const rows=d.batches[key]||[]
   if(!rows.length&&key!=='open'&&key!=='coin')continue
   const g=b.mesh(),m=Paintbox.form(u,key)
   const cap=Math.max(12,Math.min(7000,rows.length+16))
   const mesh=new T.InstancedMesh(g,m,cap)
   const field=new T.InstancedBufferAttribute(new Float32Array(cap*3),3).setUsage(T.DynamicDrawUsage)
   g.setAttribute('variety',field)
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   mesh.frustumCulled=false;mesh.count=0
   mesh.layers.set(0)
   if(!/^(grass|flowers|sprout|paver)/.test(key))mesh.layers.enable(1)
   this.scene.add(mesh)
   caster(mesh,m.defines.BARLEY?'barley':'scenery')
   let scale=0
   for(const p of rows){
    scale=Math.max(scale,Math.abs(p.sx),Math.abs(p.sy),Math.abs(p.sz))
    p.matrix=Sculpt.transform(p.x,p.y,p.z,p.a,p.tilt,p.roll).scale(new T.Vector3(p.sx,p.sy,p.sz))
    const l=rand()*.118+.941,t=rand()-.5
    p.ink=[l+.114*t,l+.052*t,l-.089*t]
   }
   if(rows.some(p=>p.spin))for(const p of rows)if(p.spin)p.animated=new T.Matrix4()
   g.computeBoundingBox()
   const center=g.boundingBox.getCenter(new T.Vector3()),half=g.boundingBox.getSize(new T.Vector3()).multiplyScalar(.5)
   let gust=0
   for(let i=3;i<b.ink.length;i+=4)gust=Math.max(gust,b.ink[i])
   // Rotate about the anchor, not the box centre. Moving props may also
   // translate while they unlock, open or drift. The broad pass only rejects
   // an anchor if its whole swept sphere and its longest shadow are outside.
   const spin=rows.some(p=>p.spin)
   const radius=(center.length()+half.length())*scale+gust*5+(spin?4:0)
   this.pieces.push({key,mesh,field,rows,radius,cap,spin,moving:[],
    bounds:{center,half,gust},casters:[],drawn:0})
  }
  this.shore=new T.Group()
  this.shore.add(...this.scene.children.slice())
  this.scene.add(this.shore)
  if(typeof Players3D!=='undefined')this.players=Players3D.mount(this)
  const propsAt=this.scene.children.length
  if(typeof Weather!=='undefined')this.weather=Weather.mount(this)
  if(typeof Parcels!=='undefined')this.parcels=Parcels.mount(this)
  for(const p of this.scene.children.slice(propsAt))this.shore.add(p)
  this.snap=this.dirty=true;this.checkX=this.checkZ=-100;this.stepSun=-1
 }
 // Orthographic projection of a rotated local box. Keep the complete
 // entrance animation, wind sway and camera travel between broad scans.
 // Results are 2 for the picture, 1 for the sun alone and 0 for neither.
 projected(m,{center:c,half:h,gust},ratio,penumbra,slope){
  const {abs}=Math,{sn,cs}=this
  const ux=sn*m[2]-cs*m[1],uy=sn*m[6]-cs*m[5],uz=sn*m[10]-cs*m[9]
  const ox=m[0]*c.x+m[4]*c.y+m[8]*c.z
  const x=m[12]-this.x+ox,y=sn*(m[14]-this.z)-cs*(m[13]-this.y)+ux*c.x+uy*c.y+uz*c.z
  const ex=abs(m[0])*h.x+abs(m[4])*h.y+abs(m[8])*h.z
  const ez=abs(m[2])*(h.x+abs(c.x))+abs(m[6])*(h.y+abs(c.y))+abs(m[10])*(h.z+abs(c.z))
  const ey=abs(ux)*h.x+abs(uy)*h.y+abs(uz)*h.z
  const w=this.width*this.slice*.5+ex+1.1+gust*5+.064*(ex+abs(ox))
  const t=this.width*(338/1200)+ey+1.24+gust*5+.064*sn*ez
  if(abs(x)<=w&&abs(y)<=t)return 2
  // A cast ray goes left and down. If it misses the expanded view on
  // either screen axis or its perpendicular, it cannot contribute shade.
  if(x< -w-penumbra||y>t+penumbra||abs(x+ratio*y)>w+penumbra+ratio*(t+penumbra))return 0
  const top=m[13]+m[1]*c.x+m[5]*c.y+m[9]*c.z+abs(m[1])*h.x+abs(m[5])*h.y+abs(m[9])*h.z
  // At the lowest receiving plane a tall crown is foreshortened. Its
  // screen depth depends on its Z extent plus the horizontal sun travel,
  // not the full height of the tree a second time.
  const drop=Math.max(0,top-this.lowWater+.45+gust*2)
  const bottom=sn*(m[14]-this.z+ez)+cs*(this.y-this.lowWater)+(slope-cs)*drop
  const limit=this.width*338/1200+1.4+gust*5+penumbra
  return +(x<=w+penumbra+drop*slope*ratio&&bottom>=-limit)
 }
 clipTerrain(sun,soft){
  // Include movement before the next scan, wave displacement, sun texel
  // snapping, and the soft edge of the shadow. In screen space sunlight
  // travels left and down. Sweep every candidate to below the lowest
  // possible receiver so the shadow of an invisible hill is never clipped.
  const x=this.x,y=this.y,z=this.z,s=this.sn,c=this.cs
  const rx=this.width*this.slice*.5+1.14+soft
  const ry=this.width*338/1200+1.37+soft
  const dx=sun.x/sun.y,dy=c-s*sun.z/sun.y
  for(const m of this.tiles){
   const {min:a,max:b}=m.geometry.boundingBox
   const left=a.x-x,right=b.x-x,top=s*(a.z-z)-c*(b.y-y),bottom=s*(b.z-z)-c*(a.y-y)
   const water=m.layers.isEnabled(2)
   const shown=left<=rx&&right>=-rx&&top<=ry&&bottom>=-ry
   // Water is in layer 2 and never writes depth to the sun pass.
   if(!shown&&!water){
    const reach=b.y-this.lowWater+4
    m.visible=right>=-rx&&top<=ry&&left-dx*reach<=rx&&bottom+dy*reach>=-ry
   }else m.visible=shown
   if(!water){
    if(shown)m.layers.enable(0)
    else m.layers.disable(0)
   }
  }
 }
 cull(){
  if(!this.dirty&&Math.abs(this.checkX-this.x)<.74&&Math.abs(this.checkZ-this.z)<.74&&Math.abs(this.checkY-this.y)<.35&&Math.abs(this.lastWidth-this.width)<.65)return
  this.checkX=this.x;this.checkZ=this.z;this.checkY=this.y;this.lastWidth=this.width
  const sun=this.uniform.uSun.value,ratio=sun.x/(this.cs*sun.y-this.sn*sun.z)
  const penumbra=.13+this.width*.008
  this.clipTerrain(sun,penumbra)
  const slope=this.cs-this.sn*sun.z/sun.y
  const frameX=this.width*this.slice*.5+1.2+penumbra,frameY=this.width*338/1200+1.4+penumbra
  for(const part of this.pieces){
   const {field,mesh,rows,cap,radius}=part
   const rx=frameX+radius,ry=frameY+radius
   const {casters,bounds}=part,shadow=mesh.layers.isEnabled(1)
   let cnt=0;part.moving.length=0;casters.length=0
   for(let j=0;j<rows.length;j++){
    const p=rows[j]
    const x=p.x-this.x
    if(x< -rx||p.hidden)continue
    const y=(p.z-this.z)*this.sn-(p.y-this.y)*this.cs
    if(y>ry)continue
    if(x>rx||y< -ry){
     if(!shadow)continue
     const drop=(p.y+radius-this.lowWater+.45)*slope
     if(x>rx+drop*ratio||y< -ry-drop)continue
    }
    if(p.spin)part.moving.push([cnt,p])
    else if(bounds){
     const pass=this.projected(p.matrix.elements,bounds,ratio,penumbra,slope)
     if(pass!==2){
      if(pass&&shadow)casters.push(p)
      continue
     }
    }
    mesh.setMatrixAt(cnt,p.matrix);field.setXYZ(cnt,p.ink[0],p.ink[1],p.ink[2]);cnt++
    if(cnt===cap)break
   }
   // Pack the camera instances first. The depth pass also draws the tail
   // of pieces whose shadows reach the visible ground from outside the shot.
   part.drawn=cnt
   for(const p of casters){
    if(cnt===cap)break
    mesh.setMatrixAt(cnt,p.matrix);field.setXYZ(cnt,p.ink[0],p.ink[1],p.ink[2]);cnt++
   }
   part.total=mesh.count=cnt;mesh.visible=!!cnt
   mesh.instanceMatrix.clearUpdateRanges();field.clearUpdateRanges()
   if(cnt){
    mesh.instanceMatrix.addUpdateRange(0,cnt*16);field.addUpdateRange(0,cnt*3)
    mesh.instanceMatrix.needsUpdate=field.needsUpdate=true
   }
  }
  this.dirty=false
 }
 animateProps(){
  const t=this.clock,turn=this.spinMat??=new THREE.Matrix4()
  for(const group of this.pieces){
   if(!group.spin||!group.moving.length)continue
   for(const [j,p] of group.moving){
    const a=p.animated.copy(p.matrix)
    if(p.spin==='welcome'){
     // One small, damped swing after coming to a stop. Keyed to the
     // local idle timer, independent of travel and physics.
     const u=(this.state.city?.greeting??0)-.75
     if(this.state.motion&&u>0&&u<2.2)a.multiply(turn.makeRotationZ(.34*Math.sin(8*u)*Math.exp(-1.7*u)))
    }else if(p.spin==='mill'||p.spin==='wheel'||p.spin==='orbit'){
     const v=p.spin==='mill'?-.336:p.spin==='wheel'?.598:.167
     const front=p.spin==='mill'&&this.state.city?.breeze
     const advance=front?bound((front.t-.24-.054*Math.hypot(p.x-front.x,p.z-front.z))/1.69,0,1):0
     a.multiply(turn.makeRotationZ(t*v+p.seed-advance*advance*(3-2*advance)*2*Math.PI))
    }else if(p.spin==='unlock'){
     const from=p.flight
     const age=from&&this.state.motion?Math.max(0,this.state.time-from.start):1
     if(age>=.68){
      p.hidden=true;p.flight=null;this.dirty=true
      a.makeScale(.001,.001,.001)
     }else{
      const u=Math.min(1,age/.36),s=u*u*(3-2*u),q=Math.max(0,Math.min(1,(age-.36)/.15))
      const k=Math.max(.001,Math.min(1,age/.078,(.68-age)/.14))
      a.makeTranslation(
       from.x*(1-s)+(p.x+.721*Math.sin(p.a))*s,
       from.y*(1-s)+(p.y+.79)*s+.96*Math.sin(Math.PI*u),
       from.z*(1-s)+(p.z+.721*Math.cos(p.a))*s)
      a.multiply(turn.makeRotationY(p.a+1.4*(1-s)))
       .multiply(turn.makeRotationZ(-Math.PI*.5*q*q*(3-2*q)))
       .multiply(turn.makeScale(k,k,k))
     }
    }else if(p.spin==='hinge'){
     const v=p.opened===null?0:this.state.motion===false?1:Math.min(1,Math.max(0,(this.state.time-p.opened)/.48))
     const turnOpen=1+(v-1)*(v-1)*(2.52*(v-1)+1.52)
     a.multiply(turn.makeTranslation(0,.88,-.57)).multiply(turn.makeRotationX(-1.75*turnOpen))
    }else if(p.spin==='folio'){
     a.multiply(turn.makeRotationY(.219*Math.sin(.978*t))).multiply(turn.makeRotationZ(.054*Math.sin(t+.36)))
     a.elements[13]+=.069*Math.sin(t*1.62+p.seed)
    }else if(p.spin==='gift'){
     const age=this.state.motion===false?2:Math.max(0,this.state.time-(p.unwrapped??0))
     const u=Math.min(1,age/.535),k=Math.max(.003,1+Math.pow(u-1,2)*(2.61*(u-1)+1.61))
     a.multiply(turn.makeScale(k,k,k))
     a.elements[13]+=.358*Math.sin(Math.PI*u)
     if(p.kick!=null&&this.state.motion!==false){
      const tick=this.state.time-p.kick
      if(tick>=0&&tick<.57)a.multiply(turn.makeRotationX(-.44*Math.sin(tick*18)*Math.exp(-tick*5)))
      else p.kick=null
     }
    }else if(p.spin==='spring'){
     a.multiply(turn.makeRotationZ(.041*Math.sin(2.759*t)))
     a.elements[13]+=.051*Math.sin(t*2.193)
    }else if(p.spin==='gleam'){
     a.multiply(turn.makeRotationX(-.535)).multiply(turn.makeRotationY(.413*Math.sin(t*1.76+p.seed))).multiply(turn.makeRotationZ(.146*Math.sin(t*2.479+2*p.seed)))
     a.elements[13]+=.127*Math.sin(t*2.494+p.seed)
    }else if(p.spin==='boat'){
     a.multiply(turn.makeRotationZ(.058*Math.sin(t*1.2+p.seed)))
     a.elements[13]+=Math.sin(t*1.47+p.seed)*.079
     if(this.state.city?.swell!=null&&p.x>130){
      const age=this.state.city.swell-.52-.055*Math.hypot(p.x-134,p.z-95)
      if(age>0&&age<2){
       const wave=Math.sin(age*Math.PI*.5)*Math.sin(age*5.76)
       a.multiply(turn.makeRotationX(.102*wave));a.elements[13]+=.142*wave
      }
     }
    }else if(p.spin==='float')a.elements[13]+=Math.sin(t*.67+p.seed)*.54
    group.mesh.setMatrixAt(j,a)
   }
   const m=group.mesh.instanceMatrix
   m.clearUpdateRanges();m.addUpdateRange(0,group.total*16);m.needsUpdate=true
  }
 }
 frameAt(state,dt){
  const span=state.span||(state.mode==='boss'?29.7:state.mode==='combat'?26.4:19.8)
  window.Duet?.frame(state,span)
  if(state.mode==='camp'&&typeof Practice!=='undefined')Practice.frame(state,span)
  const {camera:cam,uniform:u,sn,cs,data:s}=this
  const {x,z,mode,time,zoom=1,paused=false,motion=true}=state
  this.state=state
  const slice=state.slice??1
  if(slice!==this.slice){this.dirty=true;this.slice=slice}
  if(this.foundAt==null)this.foundAt=time
  if(!motion)this.foundAt=time-1
  u.uSceneAge.value=Math.min(1,Math.max(0,time-this.foundAt))
  const y=s.height(x,z)
  this.heroPos.set(x,y,z)
  u.uHero.value.copy(this.heroPos)
  const mate=state.partner
  if(mate)u.uCompanion.value.set(mate.x,s.height(mate.x,mate.z),mate.z,1)
  else u.uCompanion.value.w=0
  // 19.8 / 26.4 = 0.75 exactly. Framing changes, avatar geometry does not.
  const targetWidth=span*zoom
  const a=1-Math.exp(-dt*(targetWidth>this.width?3.6:2.3))
  this.width=(this.snap||!motion||paused)?targetWidth:this.width+a*(targetWidth-this.width)
  this.units=1200/this.width
  const tx=x+(state.panel?this.width*.216:0)+(state.offsetX||0),tz=z+(state.offsetZ||0)
  this.target.set(tx,y+(state.aimHeight??.82),tz)
  if(this.snap||paused||!motion||this.focus.distanceTo(this.target)>10)this.focus.copy(this.target)
  else this.focus.lerp(this.target,1-Math.exp(-dt*10.4))
  this.snap=false;this.hasPanel=!!state.panel
  this.x=this.focus.x;this.y=this.focus.y;this.z=this.focus.z
  cam.left=-this.width*.5;cam.right=-cam.left;cam.top=this.width*338/1200;cam.bottom=-cam.top
  cam.position.set(this.x,this.y+sn*57,this.z+cs*57)
  cam.lookAt(this.focus);cam.updateProjectionMatrix();cam.updateMatrixWorld()
  const gust=state.city?.breeze
  u.uGust.value.set(gust?.x??0,gust?.z??0,gust?.t??-10)
  if(motion)this.clock=time
  u.uMotion.value=+motion;u.uTime.value=this.clock;u.uGrey.value=+!!state.grey
  if(!state.port19){this.ripples(state);this.cull();this.animateProps()}
  this.foot.clearRect(0,0,320,320);u.uFeetOrigin.value.set(this.x,this.z);u.uFeetWidth.value=this.width*1.157
  if(this.players)this.players.place(state)
  if(state.port19)TideStage.feet(this)
  // The actor pass imprints posed feet. Keep the old single stamp
  // available for the body-free environment viewer.
  if(!this.players||!state.hero)this.shadowFoot(x,z,.76,.51,.98)
  if(this.weather&&!state.port19)this.weather.place(state)
  if(this.parcels&&!state.port19)this.parcels.place(state)
  this.feet.needsUpdate=true
 }
 project(x,z,h=0,y){
  const u=this.units
  return {x:600+(x-this.x)*u,y:338+((z-this.z)*this.sn-((y??this.data.height(x,z))+h-this.y)*this.cs)*u}
 }
 unproject(px,py,h=0){
  const x=this.x+(px-600)/this.units,v=this.z+(py-338)/(this.units*this.sn)
  let z=v
  for(let i=0;i<9;i++){
   const wanted=v+(this.data.height(x,z)+h-this.y)*this.cs/this.sn
   if(Math.abs(wanted-z)<.001)break
   z+=.81*(wanted-z)
  }
  return {x,z}
 }
 // The leader already emits wet contacts and pointer splashes. The second
 // traveller steps independently, with no events added to the network.
 ripples(state){
  const u=this.uniform.uRipples.value,list=state.splashes
  u[0].w=0
  if(!list||!state.motion){this.wetMate=null;return}
  const p=state.partner,s=this.data.samples
  let n=0
  const wake=(x,z,t,r)=>{
   const f=t/.78
   if(n>=u.length||f<0||f>=1)return
   u[n++].set(x,z,(.24+f)*r,1-f)
  }
  if(!p||this.wetMate&&(state.time<this.wetMate.t||state.time-this.wetMate.t>=.78))this.wetMate=null
  if(p&&(p.id==='C01'||p.id==='A02')&&!state.paused){
   const i=Atlas.index(p.x,p.z)
   if(s.water[i]<0&&s.deck[i]<=-80&&(this.data.chapter!==3||s.pool[i]>=.58)){
    const a=this.wetMate
    if(!a||state.time-a.t>.21&&Math.hypot(p.x-a.x,p.z-a.z)>.61)
     this.wetMate={x:p.x,z:p.z,t:state.time}
   }
  }
  if(this.wetMate)wake(this.wetMate.x,this.wetMate.z,state.time-this.wetMate.t,.73)
  for(let i=list.length-1;i>=0&&n<u.length;i--){
   const a=list[i]
   wake(a.x/METRE,a.y/METRE,a.t,a.r/METRE)
  }
  if(n<u.length)u[n].w=0
 }
 shadowFoot(x,z,rx,rz,alpha,angle=0){
  const s=320/this.uniform.uFeetWidth.value,c=this.foot
  c.save();c.translate(160+(x-this.x)*s,160+(z-this.z)*s)
  if(angle)c.rotate(angle)
  c.scale(rx*s,rz*s)
  c.globalAlpha=alpha;c.fillStyle=this.soleInk;c.fillRect(-1,-1,2,2);c.restore()
 }
 render(){
  const {uniform:u,gl,scene,camera,depth,sun,focus}=this
  gl.info.reset()
  // Stage the mask before binding either render target.
  gl.initTexture(this.feet)
  const span=Math.max(15,this.width*.81)
  const quantum=span*2/this.shadowSize
  u.uTexelWorld.value=quantum
  const aim=Sculpt.V(this.x,this.y-1,this.z)
  sun.left=sun.bottom=-span;sun.right=sun.top=span
  sun.position.copy(aim).addScaledVector(u.uSun.value,61);sun.lookAt(aim)
  sun.updateProjectionMatrix();sun.updateMatrixWorld()
  // Round in the two axes of the light, including elevation changes.
  // Snapping world X/Z would still leave both projected axes drifting.
  const p=sun.projectionMatrix.elements,v=sun.matrixWorldInverse.elements
  for(const i of [12,13])p[i]+=(Math.round(v[i]/quantum)*quantum-v[i])/span
  sun.projectionMatrixInverse.copy(sun.projectionMatrix).invert()
  u.uLight.value.multiplyMatrices(sun.projectionMatrix,sun.matrixWorldInverse)
  u.uPass.value=1;u.uDepth.value=this.noShadow
  for(const {mesh,total} of this.pieces)if(mesh.count!==total){
   mesh.count=total;mesh.visible=!!total
  }
  for(const {mesh,pass} of this.depthParts)mesh.material=pass
  gl.setRenderTarget(depth);gl.render(scene,sun)
  for(const {mesh,lit} of this.depthParts)mesh.material=lit
  u.uDepth.value=depth.depthTexture;u.uPass.value=0
  for(const {mesh,drawn} of this.pieces)if(mesh.count!==drawn){
   mesh.count=drawn;mesh.visible=!!drawn
  }
  gl.setRenderTarget(null)
  // Preserve screen-space projection (including picking). The private
  // portrait frame only discards fragments hidden beyond both edges.
  if(this.slice<1){
   const {width,height}=gl.domElement
   const edge=Math.floor(width*(1-this.slice)/2)
   gl.setScissor(edge,0,width-2*edge,height);gl.setScissorTest(true)
   gl.render(scene,camera)
   gl.setScissorTest(false);gl.setScissor(0,0,width,height)
  }else gl.render(scene,camera)
  this.frame++
 }
}
