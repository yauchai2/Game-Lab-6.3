'use strict'
// The simulation owns aim, travel, wall clipping, hits and chain order. This layer
// samples those events in world metres; it never selects a victim or rolls RNG.
const SpellStage=(()=>{
 const T=THREE,vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
 const mix=(a,b,u)=>a+(b-a)*u,sat=x=>Math.min(1,Math.max(0,x)),soft=x=>(x=sat(x),x*x*(3-2*x))
 const noise=i=>{const k=Math.sin(i*91.771+23.2)*43758.54;return k-Math.floor(k)}
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const moving=()=>prefs.motion&&!reduced.matches
 const traces=[]
 let serial=0,world,quiet
 const palette={G02:0xff7024,G03:0x50caff,G05:0x33f5da,G07:0x59b9ff,G08:0x81ec32,G11:0x4bddff,
  G01:0xff740c,G04:0xbc64ff,G06:0xff7952,G12:0x81efff,G24:0x5efad9,G27:0xff509b}
 function owns(s){return s&&s.form!=='T09'&&Object.hasOwn(palette,s.i?.id)}
 function spark(color){
  for(const id in palette)if(magicColors[id]===color)return true
  return false
 }
 function projectile(p){return p.id==='G01'||p.id==='G03'||p.id==='G04'&&p.orbit}
 function reset(){traces.length=0;serial=0}
 function tick(dt){
  let n=0
  for(const f of traces)if((f.t+=dt)<f.life)traces[n++]=f
  traces.length=n
 }
 function add(kind,life,data){
  if(traces.length>=144){
   // Decorative contacts can retire early in a crowd. Prefer keeping the
   // active casts, their impacts, and the visible knockback in progress.
   const j=traces.findIndex(f=>['scorch','windHit','cold','rime','vortex','lastMotes'].includes(f.kind))
   if(j<0)traces.shift()
   else traces.splice(j,1)
  }
  const f={kind,t:0,life,seed:++serial,...data}
  traces.push(f)
  return f
 }
 function at(p,h){
  const x=p.x/METRE,z=p.y/METRE
  return vec(x,terrain.height(x,z)+h,z)
 }
 // Take the point on the rig at the release key, independent of rendering rate.
 function muzzle(){
  if(!anim?.spell||!['E01','E02','E03'].includes(anim.id))return at(hero,1.12)
  const index=anim.id==='E02'?7:5
  const tip=vec(),d=Knight.sample(anim.id,anim.dir,index,0,job,discipline().id,tip,anim.spell.i.id)
  const k=Players3D.heroScale,s=k*3.43/256
  return at(hero,.014).addScaledVector(tip,k).add(vec(s*d[190],s*d[189]/.79,s*d[191]/.62))
 }
 function center(m){return at(m,m.k===3?1.62:m.k===4?1.29:1.02)}
 function link(a,b,hop,k,hit=true){
  const start=hop?center(a):muzzle(),end=center(b)
  const scale=k<1?.72:1
  add('link',.36,{start,end,hop,scale,hit})
  if(hit){
   add('hit',.63,{point:end,arc:true,hop,scale})
   sound('zap'+Math.min(4,hop),b.x)
  }
 }
 // Save data contains live projectiles. Keep renderer-only vectors out of
 // their object graph; a restored shot acquires a fresh history on demand.
 const trails=new WeakMap()
 function trail(p){
  let v=trails.get(p)
  if(!v){
   v={size:(p.scale<1?.75:1)*(p.orbit?.61:p.s.p>1?.78:1),wake:[]}
   trails.set(p,v)
  }
  return v
 }
 function emerge(p){
  if(!p.orbit&&p.id===anim?.spell?.i.id&&p.scale===1)trails.set(p,{muzzle:muzzle()})
 }
 function launch(p,index){
  const v=trail(p)
  if(!p.orbit){
   v.muzzle=muzzle()
   v.wake.push({pos:v.muzzle,t:0})
   if(!index&&p.id==='G03')elements.nock(v.muzzle,v.size)
   else if(!index)add('gate',.31,{point:v.muzzle,axis:vec(Math.cos(p.angle+(p.s.p-1)*.11),0,Math.sin(p.angle+(p.s.p-1)*.11)),scale:v.size})
  }
 }
 function track(p){
  const v=trail(p)
  const a=at(p,1.12)
  // Let a close cast emerge from the wand, then match the projectile exactly.
  if(v.muzzle&&!p.back&&p.travel<2.5*METRE){
   const u=sat(p.travel/(2.5*METRE))
   a.x+=(2.5-p.travel/METRE)*p.vx
   a.z+=(2.5-p.travel/METRE)*p.vy
   a.lerp(v.muzzle,1-u)
  }
  const pts=v.wake
  pts.push({pos:a,t:p.t})
  while(pts.length>2&&pts[1].t<p.t-.22)pts.shift()
 }
 function strike(p,m){
  const v=trail(p)
  if(p.id==='G03'){
   if(!p.returns&&!p.orbit)v.connected=true
   return elements.shatter(center(m),v.size,m.x)
  }
  const arc=p.id==='G04'
  add('hit',arc?.56:.66,{point:center(m),arc,scale:v.size,hop:0})
  if(!p.returns&&!p.orbit)v.connected=true
  sound(arc?'zap0':'fireHit',m.x)
 }
 function finish(p){
  const v=trail(p)
  if(p.orbit)return
  if(p.id==='G03'){
   if(!v.connected&&!p.back)elements.shatter(at(p,1.12),v.size*.58,p.x,p.travel+1<p.max?'wall':'miss')
   return elements.trail(v.wake,p.t,v.size)
  }
  if(!v.connected&&!p.back){
   const wall=p.travel+1<p.max
   add('hit',.37,{point:at(p,1.04),scale:v.size*(wall?.69:.39),arc:false,miss:true})
   if(wall)sound('fireWall',p.x)
  }
  add('wake',.135,{pts:v.wake,time:p.t,scale:v.size})
 }

 // One dynamic mesh. Solid pigment and emissive falloff share premultiplied
 // blending. Transparent contours depth-test against the hill, actors and walls.
 const scene=new T.Scene(),geometry=new T.BufferGeometry()
 // Leave space for overlapping volleys, the reflected step and their echoes
 // on dense waves. Upload only live vertices and keep 16-bit indices.
 const stride=10,capacity=61440,data=new Float32Array(capacity*stride)
 const buffer=new T.InterleavedBuffer(data,stride).setUsage(T.DynamicDrawUsage)
 for(const [key,n,start] of [['position',3,0],['tint',4,3],['shape',3,7]]){
  geometry.setAttribute(key,new T.InterleavedBufferAttribute(buffer,n,start))
 }
 const indices=new Uint16Array(capacity/4*6)
 for(let i=0,j=0;i<capacity;i+=4,j+=6)indices.set([i,i+1,i+2,i+2,i+1,i+3],j)
 geometry.setIndex(new T.BufferAttribute(indices,1))
 const wardPhase=new T.Vector4(),wardTouch=new T.Vector4()
 const mat=new T.ShaderMaterial({
  uniforms:{wardPhase:{value:wardPhase},wardTouch:{value:wardTouch}},
  transparent:true,depthWrite:false,depthTest:true,side:T.DoubleSide,forceSinglePass:true,
  blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
  vertexShader:`
   attribute vec4 tint;
   attribute vec3 shape;
   varying vec4 ink;
   varying vec3 form;
   void main(){
    ink=tint;form=shape;
    gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   uniform vec4 wardPhase,wardTouch;
   varying vec4 ink;
   varying vec3 form;
   void main(){
    vec2 uv=form.xy;
    float r=length(uv),w=abs(uv.y),mode=form.z;
    vec4 c=ink;
    if(mode<.5){
     c*=1.-smoothstep(.85,1.,w);
    }else if(mode<1.5){
     float s=max(0.,1.-r);
     c*=s*s*(1.+.7*s);
    }else if(mode<2.5){
     // Taper from a rounded nose into a hot centre and a pointed tail.
     float d=length(vec2(uv.x,uv.y*(1.24-.70*uv.x)));
     c*=1.-smoothstep(.6,1.,d);
    }else if(mode<3.5){
     float s=1.-smoothstep(.92,1.,r);
     float h=length(uv-vec2(.16,.12));
     vec3 shell=mix(vec3(1.,.43,.024),vec3(1.,.78,.12),smoothstep(-.8,.7,uv.y));
     shell=mix(shell,vec3(1.,.90,.12),1.-smoothstep(.61,.90,h));
     shell=mix(shell,vec3(1.,1.,.67),1.-smoothstep(.27,.72,h));
     shell+=vec3(.0,.12,.29)*(1.-smoothstep(.04,.45,h));
     c.rgb*=shell;
     c*=s;
    }else if(mode<4.5){
     c*=exp(-5.2*w*w);
    }else if(mode<5.5){
     c*=1.-smoothstep(.78,1.,r);
    }else if(mode<6.5){
     float d=uv.x;
     float heat=1.-smoothstep(.16,.91,w+.21*d);
     vec3 flame=mix(vec3(1.,.255,.012),vec3(1.,.78,.025),heat);
     flame=mix(flame,vec3(1.,.99,.42),1.-smoothstep(.24,.43,w+.23*d));
     float s=1.-smoothstep(.65,1.,w);
     c*=s*(1.-.41*d*d);
     c.rgb*=flame;
    }else if(mode<7.5){
     // Continuous ionised sheath. Keep the central filament brighter than
     // the glow at the edge, even against a sunny patch of grass.
     float s=1.-smoothstep(.08,1.,w);
     vec3 voltage=mix(vec3(.64,.3,1.),vec3(1.,1.,1.),1.-smoothstep(.24,.67,w));
     c*=s;
     c.rgb*=voltage;
    }else if(mode<8.5){
     float q=w+.65*uv.x;
     vec3 fire=mix(vec3(1.,.36,.29),vec3(1.,.63,.42),1.-smoothstep(.53,1.04,q));
     fire=mix(fire,vec3(1.,.92,.59),1.-smoothstep(.37,.74,q));
     c.rgb*=fire;
     c*=1.-smoothstep(.81,1.,w);
    }else if(mode<9.5){
     // A small tilted fleck of ice with a blue underside and a bright
     // bevel. Avoid a radial symbol on top of each individual shard.
     vec2 p=vec2(uv.x+.15*uv.y,uv.y);
     float d=max(abs(p.y)-.88,abs(p.x)*1.45+abs(p.y+.09)*.72-.72);
     float aa=clamp(.53*fwidth(d),.018,.12);
     vec3 base=mix(vec3(.19,.58,1.),vec3(.78,.98,1.),smoothstep(-.55,.74,p.y-.6*p.x));
     c.rgb*=mix(base,vec3(.97,1.,1.),1.-smoothstep(.03,.19,abs(p.x+.04)));
     c*=1.-smoothstep(-aa,aa,d);
    }else if(mode<10.5){
     float s=1.-smoothstep(.16,1.,r);
     c.rgb*=.91+.13*uv.y;
     c*=s;
    }else if(mode<11.5){
     // The outside of the rotating blade is a narrow polished edge.
     // The wider pink face splits into a second fine ridge near the tip.
     float d=uv.y,along=uv.x;
     float shine=smoothstep(.06,.62,along);
     vec3 rose=mix(vec3(.96,.018,.29),vec3(1.,.15,.60),smoothstep(-.98,-.25,d));
     float face=1.-smoothstep(.26,.57,abs(d-.26)+.38*(1.-shine));
     float bevel=1.-smoothstep(.012,.12,abs(d-.76));
     float ridge=1.-smoothstep(.016,.145,abs(d+.28+.41*along));
     rose=mix(rose,vec3(1.19,1.03,1.1),max(max(bevel*.87,face),ridge*.73*shine));
     c.rgb*=rose;
     c*=smoothstep(-1.,-.37,d)*(1.-smoothstep(.71,.98,d));
    }else if(mode<13.5){
     // One quad per contact. The three caustic arcs open with the glints
     // instead of spending hundreds of ribbon vertices per struck enemy.
     float split=mode-12.;
     float sector=fract(atan(uv.y,uv.x+1e-6)*.47746483+1.);
     float portion=sector/(1.-.42*split);
     float gap=1.-smoothstep(.94,1.,portion);
     float mask=mix(1.,gap,smoothstep(0.,.16,split));
     float d=abs(r-.83333),aa=clamp(.6*fwidth(r),.003,.045);
     float width=.037*mix(.53,1.,sin(3.14159*min(portion,1.)))*ink.a;
     float line=1.-smoothstep(width-aa,width+aa,d);
     c.rgb*=vec3(1.,1.,.92)*line+vec3(.53,.23,.44)*exp(-467.*d*d);
     c.a*=line;
     c*=mask;
    ${elementShader}
    }
    gl_FragColor=c;
   }`
 })
 const mesh=new T.Mesh(geometry,mat)
 mesh.frustumCulled=false;scene.add(mesh)
 let count=0,opacity=1
 function vertex(x,y,z,c,a,cover,u,v,kind){
  const i=count++*stride
  a*=opacity
  data[i]=x;data[i+1]=y;data[i+2]=z
  data[i+3]=(c>>16)*a/255;data[i+4]=((c>>8)&255)*a/255;data[i+5]=(c&255)*a/255
  data[i+6]=a*cover;data[i+7]=u;data[i+8]=v;data[i+9]=kind
 }
 const eye=vec(),up=vec(),east=vec(1,0,0)
 function quad(p,x,y,angle,c,a,cover,kind){
  if(count>=capacity||a<.002||x<=0||y<=0)return
  const cs=Math.cos(angle),sn=Math.sin(angle)
  for(let j=0;j<4;j++){
   const u=2*(j&1)-1,v=(j&2)-1,dx=u*x*cs-v*y*sn,dy=u*x*sn+v*y*cs
   vertex(p.x+dx,p.y+dy*up.y,p.z+dy*up.z,c,a,cover,u,v,kind)
  }
 }
 const glow=(p,r,c,a)=>quad(p,r,r,0,c,a,0,1)
 function flare(p,angle,length,width,c,a){
  quad(p,length*1.23,width*2.5,angle,c,a*.43,0,1)
  quad(p,length,width,angle,c,a,.83,2)
 }
 function light(p,energy,hue=energy<0?0x9147ff:0xff5e08){
  energy=Math.abs(energy)*opacity*(brush.busy?.62:1)*(brush.danger?.8:1)
  if(quiet||energy<.02)return
  const {uSpells:l,uSpellCount:n,uSpellHue:c}=world.uniform
  let i=n.value
  if(i===4){
   i=0
   for(let k=1;k<4;k++)if(l.value[k].w<l.value[i].w)i=k
   if(l.value[i].w>energy)return
  }else n.value++
  l.value[i].set(p.x,p.y,p.z,energy)
  c.value[i].set((hue>>16)/255,((hue>>8)&255)/255,(hue&255)/255)
 }
 // A centreline is in 3D, the band expands perpendicular to the view and
 // tangent. A shared normal at each knot avoids cracks through a sharp turn.
 const tangent=vec()
 function band(line,width,c,a,cover=1,kind=0){
  const last=line.length-1
  if(last<1||a<=.001||count+last*4>capacity)return
  let lx,ly,lz,hx,hy,hz
  for(let j=0;j<=last;j++){
   const p=line[j],r=width*p.w
   tangent.subVectors(line[Math.min(last,j+1)],line[Math.max(0,j-1)]).cross(eye).setLength(r)
   const dx=tangent.x,dy=tangent.y,dz=tangent.z
   if(j){
    vertex(lx,ly,lz,c,a,cover,(j-1)/last,-1,kind);vertex(hx,hy,hz,c,a,cover,(j-1)/last,1,kind)
    vertex(p.x-dx,p.y-dy,p.z-dz,c,a,cover,j/last,-1,kind);vertex(p.x+dx,p.y+dy,p.z+dz,c,a,cover,j/last,1,kind)
   }
   lx=p.x-dx;ly=p.y-dy;lz=p.z-dz;hx=p.x+dx;hy=p.y+dy;hz=p.z+dz
  }
 }
 function point(p,w){p.w=w;return p}
 function gate(f){
  const {point:p,t,axis}=f,k=f.scale,u=t/f.life
  if(quiet)return
  const fade=1-soft((u-.43)/.57),r=(.33+.92*(1-(1-u)**3))*k
  light(p,.52*fade)
  glow(p,1.53*k,0xff7215,.29*fade)
  // A pair of counterweighted crescents peeling away from the rod.
  const side=vec(-axis.z,0,axis.x).multiplyScalar(.88).addScaledVector(axis,-.49)
  for(let j=0;j<2;j++){
   const line=[],n=30
   for(let i=0;i<=n;i++){
    const a=i/n,theta=j*PI+u*2.42+(a-.5)*3.43*(1-.64*soft((u-.47)/.5))
    const d=r*(.86+.15*a+.042*Math.sin(theta*3+u*6))
    const v=p.clone().addScaledVector(side,d*Math.cos(theta)).addScaledVector(axis,.12*a)
    v.y+=d*Math.sin(theta)
    line.push(point(v,Math.sin(PI*a)**.6*(.54+.75*a)))
   }
   band(line,.37*k,0xff550c,fade*.44,0,4)
   band(line,.246*k,0xffffff,fade,.96,6)
   band(line,.105*k,0xffd743,fade*(1-soft((u-.31)/.43))*.59,0,4)
  }
 }
 function flame(pts,time,k,fade=1,back=false){
  if(quiet||pts.length<2)return
  const head=pts.at(-1),age=time-head.t,span=.19
  const length=head.t-Math.max(time-span,pts[0].t)
  if(length<.005)return
  let idx=pts.length-1
  const spine=[],fork=[]
  const stretch=sat(pts.at(-1).pos.distanceTo(pts[0].pos)*.55)
  for(let i=0;i<=24;i++){
   const u=i/24,when=head.t-u*length
   while(idx>1&&pts[idx-1].t>when)idx--
   const a=pts[idx-1],b=pts[idx],pos=a.pos.clone().lerp(b.pos,sat((when-a.t)/(b.t-a.t||1)))
   const wave=Math.sin(14*u-29*time)+.37*Math.sin(25*u-51*time)
   const w=Math.pow(1-u,.72)*(.96+.20*wave)*k*stretch
   pos.addScaledVector(up,(.09*u+.126*wave)*k*u*stretch)
   spine.push(point(pos,w))
   fork.push(point(pos.clone().addScaledVector(up,k*stretch*(.32+.128*wave)*Math.sin(u*PI*1.25)),w*(1-u*.42)))
  }
  const e=fade*(1-sat(age/span))
  for(const line of [fork,spine]){
   const b=line===spine?1:.58
   band(line,.75*b,0xff4c0a,e*.55,0,4)
   band(line,.48*b,0xffffff,e*.94,.94,6)
   if(back)band(line,.24*b,0xffc341,e*.7,0,4)
  }
  // The faster the trail, the longer the incandescent wisps can be.
  const travel=spine[0].distanceTo(spine[24])
  for(let j=0;j<10&&travel>.52;j++){
   const h=(time*3+noise(j))%1,v=spine[Math.floor(h*23)].clone()
   v.addScaledVector(up,(j%2?1:-1)*(.37+noise(j+11)*.45)*k*h)
   flare(v,Math.atan2((spine[0].z-spine[8].z)*up.z,spine[0].x-spine[8].x),.14*k,.048*k,0xffd741,e*Math.sin(PI*h))
  }
 }
 function flight(p){
  const v=trail(p)
  const q=v.wake.at(-1)?.pos||at(p,1.12),k=v.size
  if(p.id==='G03')return elements.dart(p,v,q)
  if(p.id==='G04'){
   const pts=v.wake.map((a,i)=>point(a.pos.clone(),(i+1)/v.wake.length))
   if(!quiet)beam(pts,k,.84)
   glow(q,.8,0xb44aff,.68);quad(q,.17,.17,0,0xf8ffff,1,1,5)
   light(q,-.61);return
  }
  flame(v.wake,p.t,k,1,p.back)
  const r=.515*k*(quiet?.83:1+.048*Math.sin(p.t*51))
  light(q,.76*k)
  glow(q,3.13*r,0xff6705,quiet?.14:.48)
  quad(q,r*1.04,r,Math.atan2(up.z*p.vy,p.vx),0xffffff,1,1,3)
  glow(q,r*1.6,0xffcc35,.24)
 }
 function beam(line,k,a){
  if(!quiet){
   band(line,.53*k,0x9027ff,.41*a,0,4)
   band(line,.293*k,0xc063ff,.58*a,0,4)
  }
  band(line,.169*k,0xffffff,a,.90,7)
  band(line,.081*k,0xecefff,a*.67,0,4)
 }
 function arc(f){
  const {hop,start:a,end:b,seed,scale}=f,t=f.t-Math.min(hop,4)*.026
  if(t<0)return
  const u=t/(hop?.23:.26),fade=1-soft((u-.52)/.48)
  if(!fade)return
  const d=b.clone().sub(a),len=d.length(),k=scale*(hop?.85:1)
  const side=vec().crossVectors(d,eye).normalize()
  const sweep=quiet?1:sat(.32+t*31),points=[]
  const n=Math.min(23,Math.max(5,Math.ceil(len*2.8))),clock=quiet?0:t*22
  const pulse=quiet?0:Math.sin(t*48+seed)
  for(let j=0;j<=n;j++){
   const x=j/n*sweep,v=x*n,lo=Math.floor(clock),s=soft(clock-lo)
   const z=seed*13+j
   const rnd=mix(noise(z+lo*53),noise(z+(lo+1)*53),s)-.5
   const amp=Math.min(len*.102,.48)*Math.sin(x*PI)**.55*(quiet?.52:1)
   const p=a.clone().addScaledVector(d,x)
   p.addScaledVector(side,amp*(.54*Math.sin(v*.98+seed+clock*.68)+rnd*.94))
   p.y+=.12*amp*Math.sin(v*1.4+seed)
   points.push(point(p,quiet?.77:.83+.29*noise(z)+.21*Math.sin(x*PI*3-t*45)))
  }
  if(!quiet){
   for(let j=0;j<(len>3?2:1);j++){
    const branch=[],begin=j?Math.floor(n*.55):0,num=Math.max(3,Math.floor(n*.42))
    for(let i=0;i<=num;i++){
     const v=i/num,p=points[begin+i].clone()
     p.addScaledVector(side,(j?1:-1)*Math.sin(v*PI)*(.13+.29*noise(seed+i)+pulse*.085)*k)
     branch.push(point(p,.35+.52*Math.sin(v*PI)))
    }
    beam(branch,k*.41,fade*.87)
   }
  }
  beam(points,k*(.97+.1*pulse)*(1-.49*soft(u)),fade)
  if(!hop){
   light(a,-.92*fade)
   glow(a,1.49*k,0xa234ff,(quiet?.23:.54)*fade)
   flare(a,.87,.65*k,.097*k,0xfffaff,fade)
   flare(a,-.72,.49*k,.072*k,0xf4edff,fade)
  }
  if(!quiet){
   const p=points[Math.round(n*sat(t*8))]
   glow(p,.64*k,0xe6beff,fade*.46)
   if(!f.hit)glow(b,.42,0xaa46ff,fade*.5)
  }
 }
 function burst(f){
  const {arc,scale:k,seed,point:origin,miss}=f
  const t=f.t-(arc?Math.min(f.hop,4)*.026:0)
  if(t<0)return
  const u=sat(t/f.life),power=1-soft(t/(arc?.14:.18))
  // Set the flash just in front of the surface; particles then arc freely
  // through the depth buffer and can pass behind other actors and scenery.
  const p=origin.clone().addScaledVector(eye,.68)
  const hue=arc?0x9c48ff:0xff670a
  light(origin,(arc?-1:1)*power*k*.9)
  glow(p,k*(quiet?.55:1.49),hue,power*(quiet?.2:.45))
  if(quiet)return
  if(!arc&&!miss&&t<.31){
   // Scalloped orange rim exposed by the first white flash, then torn open.
   const phase=t/.31,edge=(1-soft((phase-.27)/.73))*soft(phase*7)
   for(let j=0;j<6;j++){
    const line=[]
    for(let i=0;i<=8;i++){
     const v=i/8,b=TAU*(j+v*.94)/6+.48*phase+seed,r=k*(.36+.47*soft(phase*1.65)+.085*Math.sin(b*5))
     const q=p.clone().addScaledVector(east,Math.cos(b)*r).addScaledVector(up,Math.sin(b)*r)
     line.push(point(q,Math.sin(v*PI)*k))
    }
    band(line,.214,0xff6412,edge*.9)
    band(line,.107,0xffcc33,edge*.9)
   }
  }
  if(power>.003){
   const r=k*(arc?.31:.55)*(.68+.53*Math.sin(PI*sat(t/.19)))
   const wt=soft(t/.065)
   for(let j=0;j<(arc?2:3);j++){
    const a=1.4+(noise(j+seed)-.5)*1.35,d=r*(.6+noise(j+seed)*.49)
    flare(p,a,d,.067*k,arc?0xfdfaff:0xfff377,power)
   }
   if(!arc){
    quad(p,r*(.62+.48*wt),r*(1.25-.28*wt),0,0xffe050,power,1,5)
    glow(p,1.35*r,0xffbb1f,power*.69)
   }
   glow(p,.81*k,arc?0xf0dcff:0xffffb0,power*.46)
  }
  const number=miss?4:arc?8:15
  for(let j=0;j<number;j++){
   const h=seed*79+j*11.82,d=noise(h),e=noise(h+2),w=noise(h+3)
   const age=sat((u-.07*w)/(.65+.35*e))
   if(!age||age===1)continue
   const s=1-(1-age)**2.85,angle=TAU*(j+.78*d)/number
   const dx=Math.cos(angle),dy=arc?Math.sin(angle):.36+.73*Math.sin(angle)
   const distance=k*(arc?1.16:1.74)*(.54+.60*e)
   const q=p.clone().addScaledVector(east,dx*distance*s)
    .addScaledVector(up,dy*distance*s+.42*age-.64*age*age)
    .addScaledVector(eye,(w-.5)*s*1.65)
   if(q.y<world.data.height(q.x,q.z)+.025)continue
   const fade=(1-soft((age-.39)/.61))*(arc?.8+.2*Math.sin(t*45+h):1)
   const radius=k*(arc?.042:.053)*(.58+.64*d)*(1-.58*age)
   const size=k*(arc?.18:.28)*(.68+.52*e)*(1-age)**1.16
   const a=Math.atan2(dy+.17-.41*age,dx)
   glow(q,4.52*radius,hue,.42*fade)
   flare(q,a,size+radius,radius*1.32,arc?0xc785ff:0xff9d28,fade)
   flare(q,a,size*.88+radius*.82,radius*.74,arc?0xfffaff:0xfffbbc,fade)
  }
 }
 // Arbitrarily oriented surfaces use a triangle strip with shared colours
 // along each edge. A repeated corner is a triangle (rocks, leaves, tips).
 function patch(a,b,c,d,base,outer,alpha=1,end=alpha,cover=1){
  if(count>=capacity)return
  vertex(a.x,a.y,a.z,base,alpha,cover,0,0,0);vertex(b.x,b.y,b.z,outer,end,cover,0,0,0)
  vertex(c.x,c.y,c.z,base,alpha,cover,0,0,0);vertex(d.x,d.y,d.z,outer,end,cover,0,0,0)
 }
 // Parametric surfaces with continuous texture coordinates across the seam.
 function section(a,b,c,d,alpha,cover,kind,x0,x1,y0=0,y1=1){
  if(count>=capacity||alpha<.002)return
  vertex(a.x,a.y,a.z,0xffffff,alpha,cover,x0,y0,kind)
  vertex(b.x,b.y,b.z,0xffffff,alpha,cover,x0,y1,kind)
  vertex(c.x,c.y,c.z,0xffffff,alpha,cover,x1,y0,kind)
  vertex(d.x,d.y,d.z,0xffffff,alpha,cover,x1,y1,kind)
 }
 const draw={areaOpacity:k=>{opacity=k},vec,mix,sat,soft,noise,traces,add,at,muzzle,center,quad,glow,flare,light,band,point,patch,eye,up,east,reduced}
 const area=createAreaSpells(draw),mirror=createMirrorStep(draw)
 const brush=createCombatBrush(draw)
 const guildArt=createGuildArt(brush)
 let flights,impacts,finishers
 const zone=id=>id==='G02'||id==='G05'||id==='G12'||guildArt.owns(id)
 const drawsBolt=p=>projectile(p)||flights?.supports(p)
 function eventArt(f){
  const t=sat(f.t/f.life)
  if(f.motif&&SchoolArt.trace(brush,f,t))return true
  switch(f.type){
   case 'missile':
    if(f.style==='G09'||f.style==='G10')flights.petShot(f)
    else flights.shard(f)
    break
   case 'rain':flights.rain(f);break
   case 'cry':case 'refraction':guildArt.zoneHit(f,t);break
   case 'pull':guildArt.zoneHit(f,t);break
   case 'ray':drawChannel(brush,f,t);break
   case 'fold':guildArt.fold(f,t);break
   case 'finisher':finishers.draw(f,t);break
   default:return impacts.draw(f,t)
  }
  return true
 }
 const painted=new WeakSet()
 function battleArt(){
  flights??=createFlightArt(brush)
  impacts??=createImpactArt(brush)
  finishers??=createFinisherArt(brush,impacts)
  brush.busy||=count>capacity*.58
  if(droplets.length)paintDrops(brush)
  for(const p of bolts)if(flights.supports(p)){
   brush.rewind();flights.fly(p,trails.get(p)?.muzzle)
  }
  for(const s of skills){
   if(guildArt.owns(s.i.id))for(const z of s.zones){
    opacity=brush.fieldGain
    brush.rewind();guildArt.field(s,z)
    opacity=1
   }
   if(s.zone?.pets){brush.rewind();guildArt.summon(s)}
   if(s.mine){brush.rewind();guildArt.sealGem(s)}
  }
  if(hero.trace&&!clearing){brush.rewind();guildArt.returnGate(hero.trace)}
  if(hero.bloom){brush.rewind();guildArt.spring(hero.bloom)}
  if(hero.school)Schools.draw(brush)
  if(hero.shield>0&&!elements.guarded()){brush.rewind();impacts.barrier()}
  brush.rewind();finishers.windup()
  brush.rewind();impacts.motion()
  for(const f of fx){
   brush.rewind()
   if(eventArt(f))painted.add(f)
  }
 }
 const elements=createElementSpells({...draw,...area.surface,section,wardTouch,wardPhase})
 function charge(){
  if(quiet||!anim?.spell||!['E01','E02','E03'].includes(anim.id))return
  const release=anim.id==='E02'?7:5
  if(anim.index>=release)return
  const actor=world.players.hero
  const p=actor.spellTip.clone().multiplyScalar(actor.scale.x).add(actor.position)
  const u=soft(anim.t*20/release),id=anim.spell.i.id,arc=id==='G04'
  if(!owns(anim.spell))return guildArt.windup(p,id,u)
  if(id==='G27')return mirror.charge(p,u)
  if(elements.charge(id,p,u))return
  const hue=palette[id],cold=id==='G12'||id==='G24'
  light(p,.7*u,id==='G01'?0xff5e08:arc?0x9147ff:hue)
  glow(p,.77*u,hue,.64*u)
  quad(p,.18*u,.18*u,0,cold?0xf1ffff:arc?0xfff6ff:0xffffac,u,1,5)
  for(let i=0;i<5;i++){
   const a=u*2+i*TAU/5,r=.88*(1-u)+.11
   const v=p.clone().addScaledVector(east,Math.cos(a)*r).addScaledVector(up,Math.sin(a)*r)
   flare(v,a+.56,.133,.034,cold?0xb3ffff:arc?0xf5caff:0xffd66a,Math.sin(u*PI))
  }
 }
 function prepare(w){
  count=0;opacity=1;world=w;quiet=!moving()
  w.uniform.uSpellCount.value=0
  if(phase!=='fight')return
  eye.set(0,w.sn,w.cs);up.set(0,w.cs,-w.sn)
  // Preserve clean space for a hostile tell. Reduce broad area fills
  // before projectiles, hit frames or the silhouette of the caster.
  let fields=0
  for(const s of skills)fields+=s.zones?.length||0
  brush.quiet=quiet
  brush.danger=!!window.Tide?.arena()?.boss?.sweep.length||hazards.length>0||mobs.some(m=>m.wind||m.charge||m.draw)
  brush.busy=bolts.length>9||fx.length>96||fields>=5||traces.length>38
  brush.fieldGain=(brush.danger?.61:1)*Math.max(.49,1/Math.sqrt(Math.max(1,fields*.62)))
  area.prepare(quiet,brush.fieldGain)
  elements.prepare(quiet,brush.fieldGain)
  mirror.prepare(quiet)
  charge()
  for(const f of traces){
   if(f.kind==='gate')gate(f)
   if(f.kind==='link')arc(f)
   if(f.kind==='wake')flame(f.pts,f.time+f.t,f.scale,1-f.t/f.life)
  }
  for(const p of bolts)if(projectile(p))flight(p)
  for(const f of traces)if(f.kind==='hit')burst(f)
  if(window.Tide?.flight())TideFX.draw(brush)
  battleArt()
 }
 function render(w){
  if(!count)return
  geometry.setDrawRange(0,count/4*6)
  buffer.clearUpdateRanges()
  buffer.addUpdateRange(0,count*stride);buffer.needsUpdate=true
  const gl=w.gl,clear=gl.autoClear
  gl.autoClear=false
  try{gl.render(scene,w.camera)}finally{gl.autoClear=clear}
 }
 return {get vertices(){return count},owns,spark,area,mirror,elements,moving,reduced:()=>reduced.matches,projectile,drawsBolt,zone,painted:f=>painted.has(f),reset,tick,launch,emerge,link,track,strike,finish,prepare,render,retire(){geometry.dispose();mat.dispose()}}
})()

// Small, immediate-mode brushes for the world-space combat pass. All widths
// and heights are metres. Scratch points live only until the next rewind:
// never retain one on an attack, an actor, a save or a delayed callback.
function createCombatBrush(draw){
 const {vec,band,patch,sat,soft,noise,flare,quad,glow,eye,up,east}=draw
 const {sin,cos,PI}=Math
 const pool=[],line=[]
 let cursor=0
 function v(x=0,y=0,z=0,w=1){
  const p=pool[cursor]??=vec()
  cursor++;p.w=w
  return p.set(x,y,z)
 }
 function world(x,z,h=.08){return v(x,terrain.height(x,z)+h,z)}
 function foot(p,h=.08,back=0){return world(p.x/METRE,(p.y+back)/METRE,h)}
 function offset(o,a,r,h=0){return v(o.x+cos(a)*r,o.y+h,o.z+sin(a)*r)}
 function floor(o,a,r,h=.08){return world(o.x+cos(a)*r,o.z+sin(a)*r,h)}
 function screen(o,a,r){return v().copy(o).addScaledVector(east,cos(a)*r).addScaledVector(up,sin(a)*r)}
 function color(css,fallback=0xffc666){
  if(typeof css!=='string'||css[0]!=='#')return fallback
  const hex=css.slice(1,7)
  return hex.length===3?parseInt(hex.replace(/./g,'$&$&'),16):parseInt(hex,16)
 }
 function stroke(n,sample,width,c,alpha,core=0,cover=1){
  if(alpha<.005||width<=0)return
  const mark=cursor
  for(let i=0;i<=n;i++)line[i]=sample(i/n,i)
  line.length=n+1
  band(line,width,c,alpha,cover)
  if(core)band(line,width*.34,core,alpha,.82)
  cursor=mark
 }
 // Two independent lips on a curled strip. The inner edge falls away
 // and the blade catches the light along a much thinner outer bevel.
 function crescent(o,a,sweep,r,width,h,rise,c,edge,alpha,n=16,slant=0){
  if(alpha<.005||r<=0)return
  const mark=cursor
  let prev,bevel,lip
  for(let i=0;i<=n;i++){
   const u=i/n,b=a+sweep*u,k=Math.sin(PI*u),d=r*(1-.12*(1-u)**2)
   const height=h+rise*(u-.5)+slant*k
   const w=width*Math.pow(k,.66)*(.46+.78*u)
   const p=offset(o,b,d-w,height-w*.33),q=offset(o,b,d-w*.22,height),s=offset(o,b,d,height+w*.08)
   if(i){
    patch(prev,bevel,p,q,c,c,alpha*.05,alpha*.86,.86)
    patch(bevel,lip,q,s,edge,edge,alpha,alpha*.86,.88)
   }
   prev=p;bevel=q;lip=s
  }
  cursor=mark
 }
 // Faceted dart, shard or leaf. Ridges and back faces remain legible
 // in silhouette, including on bright sand and snow.
 function facet(p,q,r,dark,lit,alpha,waist=.4){
  if(alpha<.005||r<=0)return
  const mark=cursor
  const axis=v().subVectors(q,p),side=v().crossVectors(axis,eye).setLength(r)
  if(side.lengthSq()<1e-9)side.copy(east).multiplyScalar(r)
  const m=v().lerpVectors(p,q,waist),ridge=v().copy(m).addScaledVector(eye,r*.48)
  const a=v().addVectors(m,side),b=v().subVectors(m,side)
  patch(p,a,ridge,q,dark,lit,alpha,alpha)
  patch(p,b,ridge,q,lit,0xfffeec,alpha*.95,alpha)
  cursor=mark
 }
 function debris(o,r,seed,t,c,accent,alpha,n=7){
  if(draw.quiet||alpha<.01)return
  for(let i=0;i<n;i++){
   const a=i*2.4+seed,k=noise(i+seed),u=sat(t*(1.1+.53*k))
   if(u>=1)continue
   const p=floor(o,a,r*(.19+(.5+.32*k)*(2-u)*u),.13+4*u*(1-u)*(.31+.69*k))
   const f=alpha*(1-soft((u-.57)/.43))
   facet(p,screen(p,a+u*7,.09+.2*k),.028+.034*k,c,accent,f)
  }
 }
 function rim(o,r,c,alpha,h=.09,n=36,width=.025){
  stroke(n,u=>floor(o,u*2*PI,r,h),width,c,alpha)
 }
 function step(o,r,age,c,alpha){
  if(age>=1||alpha<.012)return
  const u=draw.quiet?1:1-(1-age)**3
  const d=r*(.25+.75*u)
  for(let i=0;i<3;i++)crescent(o,i*2*PI/3+.33*u,1.97,d,r*(.045+.17*(1-u)),.1,.07,c,0xfff4d7,alpha*(1-age),12)
 }
 return Object.assign(draw,{v,world,foot,offset,floor,screen,color,stroke,crescent,facet,debris,rim,step,
  rewind(){cursor=0},allocated:()=>pool.length})
}
