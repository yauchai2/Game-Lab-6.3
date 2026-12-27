'use strict'
// Three stepping lights tied to the actual walkable polyline.
const Waywind=(()=>{
 const T=THREE,capacity=3,dots=[]
 let spray,target,trail,hot=false
 function scatter(w){
  const g=new T.BufferGeometry()
  for(const key of ['position','glint'])g.setAttribute(key,new T.BufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage))
  const material=new T.ShaderMaterial({
   transparent:true,depthWrite:false,
   uniforms:{diameter:{value:1}},
   vertexShader:`
    attribute vec3 glint;
    uniform float diameter;
    varying vec2 light;
    void main(){
     light=glint.yz;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     gl_PointSize=diameter*glint.x;
    }`,
   fragmentShader:`
    varying vec2 light;
    void main(){
     vec2 p=abs(gl_PointCoord*2.-1.);
     float r=dot(p,p);
     float core=1.-smoothstep(.023,.059,r);
     float edge=1.-smoothstep(.066,.1,r);
     float glow=exp(-5.*r);
     vec3 tint=mix(vec3(.91,.49,.04),vec3(1.,.912,.36),core);
     tint+=vec3(.11,.15,.48)*(1.-smoothstep(.001,.021,r));
     gl_FragColor=vec4(tint,light.x*min(1.,edge+.37*glow));
    }`
  })
  const mesh=new T.Points(g,material)
  mesh.name='waylights';mesh.frustumCulled=false;mesh.renderOrder=4
  w.scene.add(mesh)
  return mesh
 }
 function batch(w,b,id,n){
  const g=b.mesh(),m=new T.InstancedMesh(g,Paintbox.form(w.uniform,id),n)
  const colors=new T.InstancedBufferAttribute(new Float32Array(n*3).fill(1),3)
  colors.setUsage(T.DynamicDrawUsage)
  g.setAttribute('variety',colors)
  m.count=0;m.name=id;m.frustumCulled=false;m.visible=false
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  m.layers.enable(1)
  w.scene.add(m)
  return m
 }
 function smooth(t){
  t=bound(t,0,1)
  return t*t*(3-2*t)
 }
 // Capture the walkable route once. Camera and hero motion can change which
 // stretch is lit, but never the coordinates of an individual drifting light.
 function trace(q){
  const p=q.origin,raw=q.route?.(p.x,p.z)
  const nodes=raw?.length>1?raw:[p,q.point],segments=[]
  let len=0,x=nodes[0].x,z=nodes[0].z
  for(let i=1;i<nodes.length;i++){
   const b=nodes[i],c=nodes[i+1]||b
   // Round the half-metre grid corners without cutting across river banks.
   const bx=i===nodes.length-1?b.x:(nodes[i-1].x+2*b.x+c.x)/4
   const bz=i===nodes.length-1?b.z:(nodes[i-1].z+2*b.z+c.z)/4
   const d=Math.hypot(bx-x,bz-z)
   if(d<.001)continue
   segments.push({x,z,dx:(bx-x)/d,dz:(bz-z)/d,start:len,d})
   len+=d;x=bx;z=bz
  }
  return {segments,len,age:0,fade:1,focus:0}
 }
 function locate(a,p){
  let nearest=Infinity,along=0
  for(const s of a.segments){
   const x=p.x-s.x,z=p.z-s.z,u=bound(x*s.dx+z*s.dz,0,s.d)
   const dist=(x-u*s.dx)**2+(z-u*s.dz)**2
   if(dist<nearest){nearest=dist;along=s.start+u}
  }
  a.focus=along
  return nearest
 }
 function paint(w,q,dt){
  dots.length=0
  if(spray?.parent!==w?.scene){spray=trail=null;hot=false}
  if(!w?.data)return
  const active=q&&q.mode!=='gate',moving=prefs.motion
  if(!active){
   hot=false
   if(!trail)return
   trail.fade-=dt/.23
   if(!moving||modal||phase==='fight'&&leg?.active||trail.fade<=0){
    spray.visible=false
    target=trail=null
    return
   }
  }else{
   spray??=scatter(w)
   // Reroute only for a changed objective or a substantial departure.
   if(!trail||target.mode!==q.mode||target.route!==q.route||target.site!==q.site||
      target.goal!==q.goal||!trail.len||locate(trail,q.origin)>36){
    hot=false
    trail=trace(q)
   }
   target=q
   trail.fade=Math.min(1,trail.fade+dt/.32)
  }
  const a=trail
  if(!a.len){spray.visible=false;return}
  if(!modal&&moving)a.age+=dt
  const g=spray.geometry,pos=g.attributes.position,light=g.attributes.glint
  spray.material.uniforms.diameter.value=bound(w.units*.81,34,49)*w.gl.domElement.width/1200
  // The same arc distance supplies height, hit target and depth. There
  // is always a lit point at the short route's actionable distance.
  const left=a.len-a.focus
  const step=Math.max(.01,Math.min(1.26,left*.238))
  const pause=hot||target.waiting||target.mode==='letter'
  let count=0,j=0
  for(let i=0;i<3&&left>.12;i++){
   const r=a.focus+Math.min(left*.94,step*(i+1.05))
   while(j+1<a.segments.length&&r>a.segments[j].start+a.segments[j].d)j++
   const s=a.segments[j],v=r-s.start
   const xx=s.x+v*s.dx,zz=s.z+v*s.dz
   const turn=moving?Math.max(0,Math.sin(a.age*4.45-.917*i))**3:0
   const h=.126+.093*turn
   pos.setXYZ(count,xx,w.data.height(xx,zz)+h,zz)
   const alpha=smooth(a.fade)*(pause?.914:.477+.17*turn)
   light.setXYZ(count,(hot?1.27:.961)+.205*turn,alpha,turn)
   count++
   if(active)dots.push(w.project(xx,zz,h))
  }
  // Town and camp expose a precise, nearby activation point. A distant
  // objective behind a wall is never an invisible, clickable fourth light.
  if(active&&count&&Number.isFinite(target.x+target.z)){
   const p=w.project(target.x,target.z,target.h??.14)
   if(dots.some(q=>Math.hypot(p.x-q.x,p.y-q.y)<Math.max(26,w.units*.9)))dots.push(p)
  }
  g.setDrawRange(0,count)
  spray.visible=count>0
  pos.needsUpdate=light.needsUpdate=true
 }
 function hit(p){
  return !!p&&!!dots.length&&dots.some(a=>Math.hypot(a.x-p.x,a.y-p.y)<Math.max(20,world3D.units*.53))
 }
 function hover(p){hot=hit(p);return hot}
 return {paint,hit,hover,batch,get visible(){return !!dots.length},get atForge(){return target?.mode==='spring'&&this.visible}}
})()

// One instanced mesh per landscape. The base of each piece sits just outside
// the playable edge. A ridge is low on the flanks and tallest across roads.
const LivingRim=(()=>{
 let mesh,points,zone,last,exit
 function departure(q,r){
  // A voyage can change islands, and the final clearing has no exit.
  // Do not direct either player to a decorative road in these cases.
  if(wave===Dungeons.size()||Longway.active()&&Longway.current(wave+1)!==journey.chapter)return
  const next=stageNumber(wave+1)
  const road=terrain.routes.find(t=>!t.side&&(t.from===q.i&&t.to===next||t.to===q.i&&t.from===next))
  if(!road)return
  const out=road.from===q.i
  let end=0,dist=Infinity
  for(const p of road.line){
   const d=Math.abs(r-Math.hypot(p.x-q.x,p.z-q.z))
   if(d<dist){dist=d;end=p.t}
  }
  const sample=u=>road.at(out?u*end:1-(1-end)*u)
  return {tip:sample(1),sample}
 }
 const scale=new THREE.Vector3()
 function sculpt(chapter){
  const b=new Sculpt.Form(137)
  switch(chapter){
   case 0:
    // Two woven roots. One breaks into fresh leaf sprays at the crown.
    b.tube([[-.79,-.28,0],[-.59,.34,-.04],[-.24,.52,.08],[.22,.26,.15],[.54,.43,0],[.8,-.22,0]],
      [.3,.24,.216,.24,.21,.28],'86502f',9,0,1,.068)
    b.tube([[-.57,-.21,.14],[-.32,.22,.12],[.07,.56,-.076],[.44,.68,0],[.71,1.04,.14]],
      [.28,.2,.153,.108,.013],'b37237',8,0,1,.061)
    b.tube([[-.04,.5,.02],[-.23,.78,.03],[-.2,1.11,.076]],[.14,.09,.008],'835332',7)
    for(let i=0;i<6;i++)b.leaf(.3-.09*i,.58+.021*i,0,i*2.4,.51,.19,.22+.18*(i%2),.12,i%2?'9fd33f':'439942',.043)
    break
   case 1:{
    // Sweep one continuous crest across the deck. The profile curls back
    // toward the beach, so the foam is visible from either end of a bridge.
    const profile=[
     [-.31,-.53,'176396'],[.08,-.39,'178abc'],[.35,-.09,'17bec6'],
     [.59,-.065,'1bced0'],[.78,-.24,'56e8de'],[.71,-.51,'9afcf1'],
     [.79,-.59,'fffef4'],[.98,-.49,'f4ffff'],[1.12,-.22,'c7ffff'],
     [1.04,.025,'54e8ec'],[.79,.24,'17c4dc'],[.46,.39,'0d9dc8'],
     [.07,.54,'197eb2'],[-.31,.64,'1c6790']
    ]
    const {V}=Sculpt,l=profile.length
    const point=(u,j)=>{
     const [y,z]=profile[j],tip=Math.max(0,y)
     const level=.88+.147*Math.cos(u*TAU)+.073*Math.sin(u*TAU*2)
     return V(u*1.83+tip*.082,y*level,z+tip*.12*Math.sin(u*TAU+.42))
    }
    for(let i=0;i<=14;i++){
     const u=i/14-.5
     for(let j=0;j<l;j++){
      const dy=point(u,Math.min(j+1,l-1)).sub(point(u,Math.max(0,j-1)))
      const dx=point(u+.01,j).sub(point(u-.01,j))
      const a=b.pt(point(u,j),dy.cross(dx).normalize(),profile[j][2])
      if(i&&j)b.quad(a-l-1,a-l,a,a-1)
     }
    }
    for(const side of [-1,1]){
     const base=side===-1?0:14*l
     for(let a=0;a<l/2-1;a++){
      const q=[a,a+1,l-a-2,l-a-1].map(k=>base+k)
      b.quad(...(side===1?q:q.reverse()))
     }
    }
    for(const [u,r] of [[-.39,.17],[-.24,.19],[-.1,.155],[.06,.26],[.23,.16],[.37,.14]]){
     const p=point(u,7)
     b.orb(p.x,p.y-.021,p.z+.037,r*1.19,r*.64,r*.89,'f5ffff',7,4)
    }
    for(const [x,y,z,r] of [[-.36,1.22,-.58,.071],[.2,1.43,-.26,.06],[.52,1.02,-.69,.095],[.31,.78,-.82,.044]]){
     b.orb(x,y,z,r,1.24*r,r,'abffff',6,4)
    }
    break
   }
   case 2:
    // Mycelium twists under a group of luminous spotted caps.
    b.tube([[-.88,-.13,0],[-.5,.29,0],[0,.19,-.08],[.44,.22,.08],[.91,-.04,0]],[.13,.24,.2,.24,.1],'684a89',7)
    for(const i of [-1,0,1]){
     const x=i*.51,h=i===0?1.07:i<0?.61:.43,k=i===0?1:.71
     b.rod([x*.8,-.12,0],[x,h,0],.22*k,'ebc2f2',8,.12)
     b.orb(x,h-.026,0,.47*k,.12*k,.43*k,'ffdaac',10,5)
     b.orb(x,h+.10,0,.49*k,.279*k,.45*k,i?'8250b9':'bc58cf',11,6)
     for(let j=0;j<4;j++)b.orb(x+.26*k*Math.cos(j*1.57),h+.10+.23*k,.24*k*Math.sin(j*1.57),.074*k,.048*k,.069*k,'fff2ae',6,4)
    }
    break
   case 3:
    for(const i of [-1,0,1]){
     const x=i*.485,h=i===0?1.68:i<0?.91:1.22
     b.tube([[x,-.24,0],[x,.14,0],[x*1.13,h*.61,0],[x*1.39,h,-.1]],[.42,.37,.267,.005],
      (k,t)=>t>.96?'f3ffff':t>.5?k%2?'b3efff':'72bfef':k%2?'5098dc':'346bba',5)
    }
    b.orb(.04,.068,.11,.85,.192,.33,'e3f4ff',10,5,.14)
    break
   case 4:
    // A row of sun-temple stones hangs over the cloud bridge.
    b.box(0,.065,0,1.57,.36,.61,'aca2ae',.065)
    b.box(0,.31,0,1.49,.135,.5,'de9932',.036)
    b.box(0,.69,0,1.34,.58,.419,'fbebca',.065)
    b.box(0,1,0,1.43,.114,.51,'e8b34e',.032)
    b.box(0,1.126,0,.47,.165,.431,'ffe795',.027)
    for(const s of [-1,1]){
     b.scope(Sculpt.transform(0,.707,s*.222,0,0,PI*.25),()=>{
      b.box(0,0,0,.39,.39,.066,'ce8c25',.038)
      b.box(0,0,s*.054,.244,.244,.094,'52dcca',.025)
     })
    }
  }
  return b
 }
 function layout(w,q){
  const ch=journey.chapter
  if(mesh?.parent!==w.scene)mesh=Waywind.batch(w,sculpt(ch),'wallRim',128)
  zone=q;points=[];last=leg
  const edge=q.r-.65,r=edge+.31,n=Math.ceil(TAU*r/1.42)
  exit=departure(q,r)
  const roads=[]
  for(const road of terrain.routes){
   if(road.from!==q.i&&road.to!==q.i)continue
   let best=null,gap=Infinity
   for(const s of road.line){
    const d=Math.abs(Math.hypot(s.x-q.x,s.z-q.z)-r)
    if(d<gap){gap=d;best=s}
   }
   if(best&&gap<2)roads.push(best)
  }
  const rand=Atlas.rng(151+q.i*347+ch),organic=ch!==4
  for(let j=0;j<n;j++){
   const a=TAU*j/n,dx=Math.sin(a),dz=Math.cos(a)
   const x=q.x+r*dx,z=q.z+r*dz
   // Do not erect a second wall in a river, over a cliff or through buildings.
   if(!terrain.can(x,z,.08)||!terrain.can(x-dx*.54,z-dz*.54,.03)||!island.clear(x,z,.095))continue
   const portal=roads.some(p=>Math.hypot(p.x-x,p.z-z)<3.9)
   const v=.82+rand()*.27,offset=organic?(rand()-.5)*.36:0
   const turn=organic?(rand()-.5)*(ch===2?.94:ch===3?.58:.32):0
   const bend=organic?(rand()-.5)*(ch===3?.45:.23):0
   const height=organic?(portal?(ch===1?1.34:1.15):.60)*(.74+.48*rand()+.18*Math.cos(a*9)):portal?1.22:.65
   points.push({x:x+dx*offset,z:z+dz*offset,y:terrain.height(x,z),a,turn,bend,scale:height,
    release:exit?Math.max(0,1-Math.hypot(x-exit.tip.x,z-exit.tip.z)/7):0,
    width:organic?1+rand()*.13:1,v,phase:rand()*TAU,u:j/n})
  }
 }
 function frame(w){
  if(window.Tide?.arena()||!leg.active||lab||trial||phase!=='fight'){
   if(mesh)mesh.visible=false
   last=null;return
  }
  const q=destination(),ch=journey.chapter
  if(zone!==q||last!==leg||mesh?.parent!==w.scene)layout(w,q)
  const age=elapsedFight-(leg.closedAt||0),motion=prefs.motion
  const t=motion?w.clock:0
  if(exit&&motion&&clearing>0){
   const u=1-clearing/(bossWave?1:.67)
   const p=exit.sample(.12+.88*Atlas.smooth(u))
   w.uniform.uReflection.value.set(p.x,p.z,.71*Math.sin(Math.PI*u),0)
  }
  const tint=mesh.geometry.getAttribute('variety')
  let count=0
  for(const p of points){
   const dx=p.x-w.x,dz=p.z-w.z
   if(Math.abs(dx)>w.width*.61+2||Math.abs(dz)>w.width*.82+3)continue
   const open=(clearing-.254*p.release-.054*p.u)/.36
   const k=motion?Atlas.smooth(clearing?open:(age-.26*p.u)/.45):1
   if(k<=0)continue
   const sway=Math.sin(t*2.8+p.a*13+p.phase*.32)
   const s=k*p.scale*(1+(ch===1?.26:ch===2?.055:0)*sway)
   const lift=ch===4?.044*(1+sway):0
   const rise=(1-k)*(ch===4?-1.27:ch===3?-.76:-.22)
   // Pack only visible instances. Keep the original colours when the camera pans.
   const hint=clearing?.39*p.release*(1-k):0
   tint.setXYZ(count,p.v+hint,ch===2?p.v*(1+.16*Math.sin(p.phase)):p.v,ch===0?p.v*.91:p.v)
   const pose=Sculpt.transform(p.x,p.y+rise+lift,p.z,p.a+p.turn,ch===1?-.18*sway:hint*(ch===4?0:2.14),p.bend)
   mesh.setMatrixAt(count++,pose.scale(scale.set(p.width,s,1)))
  }
  tint.needsUpdate=true
  mesh.visible=!!count;mesh.count=count;mesh.instanceMatrix.needsUpdate=true
 }
 return {frame}
})()
