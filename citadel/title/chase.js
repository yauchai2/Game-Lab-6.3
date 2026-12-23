// FARBOUND · The map chase. World units follow the two camera gates.
// The stage uses +x right, +y downhill and +z toward the camera.
;(function (host) {
'use strict'
// Build-time outlines and 12 Hz rail keys. See the pose map below.
const shapes=/*COVER_KEYS*/null
const PI=Math.PI,TAU=2*PI,{sin,cos,sqrt,abs,max,min,pow}=Math
const mix=(a,b,t)=>a+(b-a)*t, clamp=(v,l=0,h=1)=>max(l,min(h,v))
const S=t=>(t=clamp(t),t*t*(3-2*t)),ease=(a,b,x)=>S((x-a)/(b-a))
function cat(a,b,c,d,t){return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))}
function at(v,t){
 t=clamp(t)*(v.length-1)
 const k=t|0,h=v.length-1
 return cat(v[max(0,k-1)],v[k],v[min(h,k+1)],v[min(h,k+2)],t-k)
}
function phase(keys,f){
 let i=0
 while(i<keys.length-2&&f>=keys[i+1])i++
 return i+(f-keys[i])/(keys[i+1]-keys[i])
}
// Each pose holds [helmet x, y, roll in mrad], the cape tail x and
// eight pairs of upper/lower rail heights, then the plume in the same
// format. All cloth coordinates are relative to the helmet pivot.
function cycle(keys,frame,store){
 const fine=frame*keys.length/192,n=fine|0, k=keys.length
 const a=keys[(n+k-1)%k],b=keys[n%k],c=keys[(n+1)%k],d=keys[(n+2)%k]
 for(let i=0;i<a.length;i++)store[i]=cat(a[i],b[i],c[i],d[i],fine-n)
 return store
}
function point(o,x,y,z){o.position.set(x,y,z);return o}
function size(o,x,y=x,z=x){o.scale.set(x,y,z);return o}
function pose(o,x,y,z,angle=0){o.rotation.z=angle;return point(o,x,y,z)}
function mount(parent,child){parent.add(child);return child}
function createStage(THREE,canvas,options={}){
 const T=THREE,low=!!options.light,geo=new Set(),materials=new Set()
 const scene=new T.Scene(),camera=new T.OrthographicCamera(0,1280,0,-720,1,3600)
 camera.position.z=1500
 const renderer=options.renderer||new T.WebGLRenderer({canvas,antialias:true,alpha:false,premultipliedAlpha:false,preserveDrawingBuffer:!!options.stills,powerPreference:'low-power'})
 renderer.setPixelRatio(1);renderer.setClearColor(0x1ad5db)
 const root=new T.Group()
 scene.add(root);root.scale.y=-1
 const add=(parent=root)=>mount(parent,new T.Group())
 const vec=(x,y,z)=>new T.Vector3(x,y,z)
 const up=vec(0,1,0)
 function mesh(parent,geometry,material){
  materials.add(material);geo.add(geometry)
  const obj=new T.Mesh(geometry,material)
  obj.frustumCulled=false
  return mount(parent,obj)
 }
 const rgb=n=>new T.Vector3((n>>16&255)/255,(n>>8&255)/255,(n&255)/255)
 const passV=`
 varying vec3 nrm,world,p0;
 varying vec2 tex;
 void main(){
  nrm=normalMatrix*normal;
  vec4 p=modelMatrix*vec4(position,1.);
  world=vec3(p.x,-p.y,p.z);p0=position;tex=uv;
  gl_Position=projectionMatrix*viewMatrix*p;
 }`
 const headF=`
 varying vec3 nrm,world,p0; varying vec2 tex;
 float sat(float t){return clamp(t,0.,1.);}
 float sq(float t){return t*t;}
 vec3 front(){vec3 n=normalize(nrm);return n.z<0.?-n:n;}
 float hashP(vec2 q){return fract(52.982*fract(dot(q,vec2(.06711056,.00583715))))-.5;}
 float lit(vec3 n){return sat(.47+.53*dot(n,normalize(vec3(.57,.91,.58))));}
 `
 function paint(frag,values={},flat=false){
  return new T.ShaderMaterial({side:T.DoubleSide,vertexShader:passV,fragmentShader:headF+frag,
   uniforms:Object.fromEntries(Object.entries(values).map(([k,v])=>[k,{value:v}])),toneMapped:false,transparent:flat,depthWrite:!flat})
 }
 function satin(lo,mid,hi,spec=.04,rim=.2,detail='',values={}){
  return paint(`uniform vec3 lowC,midC,highC; uniform vec2 sheen;
  void main(){
   vec3 n=front();
   float l=lit(n);
   float back=pow(sat(1.-n.z),3.);
   vec3 color=mix(lowC,midC,smoothstep(.025,.705,l));
   color=mix(color,highC,smoothstep(.56,1.04,l));
   float shine=pow(sat(dot(n,normalize(vec3(.33,.72,.69)))),20.);
   vec3 rimColor=vec3(1.,.97,.85);
   color=mix(color,vec3(1.,.994,.93),sheen.x*shine);
   color=mix(color,rimColor,back*sheen.y*(.65+.38*n.y));
   color+=pow(max(0.,dot(n,normalize(vec3(-.66,.77,.032)))),6.)*(.073+.22*back);
   $DETAIL
   gl_FragColor=vec4(color+hashP(gl_FragCoord.xy)*.005,1.);
  }`.replace('$DETAIL',detail),{lowC:rgb(lo),midC:rgb(mid),highC:rgb(hi),sheen:new T.Vector2(spec,rim),...values})
 }
 const dye=(hex)=>paint('uniform vec3 dye;void main(){gl_FragColor=vec4(dye,1.);}',{dye:rgb(hex)})
 const sphere=new T.SphereGeometry(1,low?30:62,low?21:42)
 const little=new T.SphereGeometry(1,low?14:26,low?10:18)
 function ell(parent,mat,x,y,z,sx,sy=sx,sz=sx,angle=0,high=false){
  return size(pose(mesh(parent,high||sx>26?sphere:little,mat),x,y,z,angle),sx,sy,sz)
 }
 function rod(parent,mat,x,y,z,r){
  const sh=mesh(parent,new T.CylinderGeometry(1,1,1,low?10:16,1,false),mat)
  sh.connect=(a,b,d=r)=>{
   const e=vec(b[0]-a[0],b[1]-a[1],b[2]-a[2])
   size(sh,d,e.length(),d);sh.quaternion.setFromUnitVectors(up,e.normalize())
   point(sh,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2)
  }
  return point(sh,x,y,z)
 }
 // A closed loft swept along u. Shared vertices give the rolling edge a continuous normal.
 function surface(parent,mat,nu,nv,closed=true){
  const g=new T.BufferGeometry(),row=nv+(closed?0:1),len=(nu+1)*row
  const attr=new T.BufferAttribute(new Float32Array(len*3),3)
  attr.setUsage(T.DynamicDrawUsage)
  const uv=new T.BufferAttribute(new Float32Array(len*2),2),ix=[]
  for(let i=0;i<=nu;i++)for(let j=0;j<row;j++){
   let a=i*row+j,b=i*row+(j+1)%row
   uv.setXY(a,i/nu,j/nv)
   if(i<nu&&(closed||j<nv))ix.push(a,a+row,b+row,a,b+row,b)
  }
  g.setAttribute('position',attr);g.setAttribute('uv',uv);g.setIndex(ix)
  let o=mesh(parent,g,mat),buf=attr.array
  const v=vec()
  o.rebuild=(fn,normals=true)=>{
   let k=0
   for(let i=0;i<=nu;i++){
    let u=i/nu
    for(let j=0;j<row;j++){
     let a=j/nv;fn(u,closed?a*TAU:a,v,i,j)
     buf[k++]=v.x;buf[k++]=v.y;buf[k++]=v.z
    }
   }
   attr.needsUpdate=true
   if(normals)g.computeVertexNormals()
   return o
  }
  return o
 }
 // A profile along a curved, elliptical centre line. Length controls do not stretch the camera.
 function form(parent,mat,X,Y,Z,R,D,steps=32,sides=28){
  const o=surface(parent,mat,steps,sides)
  let a,b,z,w,d,c,s
  return o.rebuild((u,t,v,i,j)=>{
   if(j===0){
    a=at(X,u);b=at(Y,u);z=at(Z,u);w=max(.04,at(R,u));d=max(.04,at(D,u))
    let angle=Math.atan2(at(Y,u+.001)-at(Y,u-.001),at(X,u+.001)-at(X,u-.001))
    c=cos(angle);s=sin(angle)
   }
   v.set(a+s*w*cos(t),b-c*w*cos(t),z+d*sin(t))
  })
 }
 const cream=satin(0x986546,0xf4d094,0xfff5d8,.22,.46)
 const skin=satin(0xae7251,0xfcd695,0xfff6d7,.25,.41)
 const pearl=satin(0xb2815f,0xfde0aa,0xfffbed,.32,.38)
 const armMat=satin(0x966042,0xffdb9e,0xfff9dc,.16,.34,`
  color*=1.-.167*exp(-sq((p0.x+41.)/8.));
  color*=1.-.11*exp(-sq((p0.x-9.)/9.)-sq((p0.y+8.)/5.));
 `)
 const footMat=satin(0x986445,0xf3cb95,0xfff6d4,.21,.42,`
  color*=1.-.19*exp(-sq((p0.y+16.)/12.)-sq((p0.x-3.)/17.));
 `)
 const ankleMat=satin(0x966141,0xfcdcaa,0xfff5d6,.18,.33,`
  float k=tex.x;
  float grad=smoothstep(.08,.97,lit(n));
  vec3 shorts=mix(vec3(.022,.072,.096),vec3(.112,.312,.408),grad);
  shorts*=.49+.59*smoothstep(.24,.53,k);
  shorts+=.045*exp(-sq((k-.436)/.027));
  color*=1.-.24*exp(-sq((k-.463)/.112));
  color*=1.-.1*exp(-sq((k-.82)/.09));
  color=mix(shorts,color,smoothstep(.472,.495,k));
 `)
 const breeches=satin(0x04161c,0x0e3240,0x28596e,.04,.1,
  'color*=.72+.28*smoothstep(.31,.67,tex.x);')
 const seam=satin(0x6a1004,0xca2719,0xff4630,.02,.04)
 const grass=satin(0x498824,0x8ebf20,0xc2e836,.03,.11)
 const branch=satin(0x345717,0x6b9823,0xabd92c)
 const gold=satin(0xd76802,0xffb51c,0xffea68,.25,.23)
 let width=0,height=0,footer=0,W=1280,H=720,ratio=16/9,portrait=0,offX=0,offY=0
 const keysW=new Float32Array(37),keysT=new Float32Array(37),poseKey=new Float32Array(37)
 const blend=(a,b)=>mix(a,b,portrait)
 const X=(a,b)=>offX+blend(a,b),Y=(a,b)=>offY+blend(a,b)
 const chaser=add(),jelly=add(),wind=add(),far=add(),wordmark=add()

 // Sign set in relief. Cream caps on an offset turquoise extrusion, no image plane.
 const title=add(wordmark)
 const ivory=dye(0xfff8df)
 const signSide=paint('void main(){vec3 n=front();gl_FragColor=vec4(.0,.606+.053*n.x,.61+.035*n.x,1.);}')
 function lettering(parent,polys){
  const pieces=[]
  for(const [outer,...holes] of polys){
   const path=(p,ring)=>{
    p.moveTo(ring[0],ring[1])
    for(let i=2;i<ring.length;i+=2)p.lineTo(ring[i],ring[i+1])
    p.closePath();return p
   }
   const s=path(new T.Shape(),outer)
   s.holes=holes.map(r=>path(new T.Path(),r))
   pieces.push(s)
  }
  const depth=31
  const g=new T.ExtrudeGeometry(pieces,{depth,bevelEnabled:false,steps:1})
  const pos=g.attributes.position
  for(let i=0;i<pos.count;i++){
   const z=pos.getZ(i)
   pos.setXYZ(i,pos.getX(i)-1088,pos.getY(i)-103+1.02*(depth-z),z)
  }
  g.computeVertexNormals()
  const m=[ivory,signSide]
  m.forEach(mat=>materials.add(mat))
  // combine equal material groups
  const tmp=g.groups,indices=[],groups=[]
  for(let id=0;id<2;id++){
   const offset=indices.length
   for(const r of tmp)if(r.materialIndex===id)for(let n=r.start;n<r.start+r.count;n++)indices.push(n)
   groups.push({start:offset,count:indices.length-offset,materialIndex:id})
  }
  g.setIndex(indices);g.groups=groups
  return mesh(parent,g,m)
 }
 lettering(title,shapes.letters)
 function setType(corner){
  const ox=offX+blend(642,362),oy=blend(116,191)+offY*.48
  const sx=blend(.368,.297),sy=blend(.35,.277)
  // The top and right edges of D are at 67 and 1015 in the title mesh.
  // Ease the mark in and down only when it would meet the sound button.
  const pad=corner?max(0,min(ox+1015*sx-W*corner.x,H*corner.y-oy-67*sy)):0
  const scale=1-pad/(1015*sx)
  size(point(title,ox,oy+pad+(1-scale)*67*sy,0),sx*scale,sy*scale,.38)
  wordmark.position.z=-246
 }
 const skyMat=paint(`uniform float vertical;
 void main(){
  float h=1.-tex.y;
  vec3 w=mix(vec3(.119,.816,.838),vec3(.12,.846,.872),h);
  vec3 t=mix(vec3(.048,.834,.884),vec3(.08,.882,.925),h);
  vec3 c=mix(w,t,vertical)+.014*(1.-sq(2.*tex.x-1.));
  gl_FragColor=vec4(c+hashP(gl_FragCoord.xy)*.006,1.);
 }`,{vertical:0})
 const sky=mesh(far,new T.PlaneGeometry(1,1),skyMat)
 const shadeK=new T.Vector4(),shadeS=new T.Vector4(),blooms=[vec(),vec(),vec()]
 const turfMat=paint(`uniform vec4 boot,drop;uniform vec3 flora[3];uniform float tilt;
 float smear(vec2 q,vec4 center,float span){
  vec2 a=q-center.xy;
  a.y-=a.x*center.z; a/=vec2(span,mix(8.3,10.5,tilt));
  float t=dot(a,a);
  return (.44*exp(-t*.992)+.56*(1.-smoothstep(.564,1.286,t)))*center.w;
 }
 void main(){
  vec2 p=world.xy;
  float e=tex.y;
  float light=pow(1.-e,2.);
  vec3 c=mix(mix(vec3(.637,.883,.235),vec3(.521,.897,.18),tilt),vec3(.828,.962,.295),light);
  c+=vec3(.084,.038,.119)*exp(-e*15.);
  c+=vec3(.021,.025,.007)*(sin(tex.x*5.2+e)+.4*cos(tex.x*7.3-e*4.));
  float s=max(smear(p,boot,mix(140.,133.,tilt)),smear(p,drop,mix(79.,76.,tilt)));
  for(int i=0;i<3;i++){
   vec2 v=p-flora[i].xy;
   v.y+=mix(.04,.22,tilt)*v.x;
   s=max(s,.58*exp(-dot(v/vec2(44.,6.4),v/vec2(44.,6.4)))*flora[i].z);
  }
  c=mix(c,c*vec3(.275,.635,.137),s);
  gl_FragColor=vec4(c+hashP(gl_FragCoord.xy)*.01,1.);
 }`,{boot:shadeK,drop:shadeS,flora:blooms,tilt:0})
 const turf=surface(far,turfMat,92,2,false)
 const hills=[[651,638,631,628,627,629,631,632,632,629,624,618,612,605,598,590,578,565,552,540,529,520,513],
             [1050,1032,1016,1000,985,970,957,941,921,900,878,852,825,800,778,757,737,719,703]]
 let roll=0
 function bank(p,x){
  const row=hills[p],width=p?720:1280,y=row.length-1
  const u=(x-width/2)/(p?1.08:1)+width/2
  const v=clamp(u,0,width)
  return at(row,v/width)+(u-v)*(u>0?(p?-.33:-.074):(p?-.43:-.226))
 }
 function ground(x){
  const s=x-W*.5
  return offY+mix(bank(0,s+640),bank(1,s+360),portrait)
   +roll*blend(4.7,6.4)*cos(s/195+.42)
 }
 const gradient=x=>(ground(x+2)-ground(x-2))*.25
 function hillsAt(f){
  const t=f/192
  roll=.57*sin(t*TAU)+.43*sin(t*TAU*2)
  turf.rebuild((u,v,o)=>{
   const x=(W+4)*u-2
   o.set(x,mix(ground(x),H+2,v),-695+v*470)
  },false)
 }
 // Soft-edged cloud volumes and two banking swallows.
 const cloudMat=paint(`void main(){
  vec3 n=front();
  float t=smoothstep(40.,74.,p0.y)-n.y*.133-.07*n.z;
  vec3 color=mix(vec3(1.,.99,.939),vec3(.71,.883,.863),sat(t));
  color+=.026*n.x+.006*hashP(gl_FragCoord.xy);
  gl_FragColor=vec4(color,1.);
 }`)
 const cumulus=sculpt([[[-71,56,0],[70,56,0],14.1],
  [[-46,41,-1],[-43,46,0],21.4],[[0,37,0],[3,40,0],37.2],
  [[37,47,0],[46,48,0],17.9],[[51,56,0],[63,56,0],15.6]],9,low?6.4:3.95)
 {
  const p=cumulus.attributes.position
  for(let k=0;k<p.count;k++){
   const x=p.getX(k),y=p.getY(k)
   if(y>52)p.setY(k,52+(y-52)*.72+3.2*cos(.027*x))
  }
  cumulus.computeVertexNormals()
 }
 const clouds=[mesh(wind,cumulus,cloudMat),mesh(wind,cumulus,cloudMat)]
 const wingMat=dye(0xfffef9)
 function swallow(){
  const a=add(wind)
  ell(a,wingMat,-1,0,0,11,4,3,-.22)
  ell(a,wingMat,8,-2,.5,5.5,2.45,2,-.1)
  for(const side of [-1,1]){
   ell(a,wingMat,-12,3+side*1.52,0,9,.9,1,-.3+side*.103)
   const pinion=form(a,wingMat,[.5,0,-3,-10,-18],[0,4*side,10*side,15*side,19*side],[0,0,0,0,0],[4,5.6,4.2,2,.04],[1.6,1.7,1.2,.8,.05],12,8)
   pinion.name='wing'
  }
  return a
 }
 const birds=[swallow(),swallow()]
 const petalMat=satin(0xe3b986,0xfff9d7,0xffffff,.26,.46)
 function flowers(){
  const group=add(far)
  for(const [k,x,y,s] of [[0,-31,3,.68],[1,34,2,.7],[2,0,-1,1]]){
   const fl=point(add(group),x,y,k)
   size(fl,s);fl.rotation.z=(k-1)*.09
   const stem=26
   rod(fl,branch,0,0,0,1.45).connect([0,0,0],[0,-stem,-1])
   const head=point(add(fl),0,-stem,0)
   head.rotation.x=-.72;head.rotation.z=.12*k
   for(let j=0;j<6;j++){
    const t=TAU*j/6
    ell(head,petalMat,12*cos(t),12*sin(t),0,8,7.3,7,t)
   }
   ell(head,gold,0,0,5,8.5,8.6,6)
  }
  return group
 }
 const buds=[flowers(),flowers(),flowers()]
 const blades=[]
 const sprigMat=satin(0x81b829,0xa4d637,0xc0e544,.01,.01)
 for(let i=0;i<6;i++){
  const g=add(far)
  for(let s=-1;s<=1;s++){
   const a=s==0?9:s<0?15:13
   ell(g,sprigMat,s*9,-a*.74,0,3.9,a,1.4,s*.49)
  }
  blades.push(g)
 }
 function landscape(f,look){
  const t=f/192,turn=t*TAU
  for(let i=0;i<2;i++){
   const c=clouds[i]
   const drift=.5-.5*cos(turn)
   const x=i?W+118-156*portrait*drift:X(92,124)-blend(14,38)*drift
   const y=blend(242,434)+offY*.62+28*i+blend(3,6)*sin(turn+i*.5)
   size(point(c,x+look*6,y,-935+i*100),blend(1,.93)*(i?.69:1))
   c.visible=x<W+103&&x>-105
   const b=birds[i],bx=X(i?1131:1181,i?584:643),by=blend(i?179:148,i?442:404)+offY*.58
   const flap=TAU*(t*(i?8:7)+.116*i),s=(i?.7:.993)*blend(1,1.17)
   const glide=(i?24:31)*sin(2*turn)*(.44-.34*cos(turn))
   size(pose(b,bx+glide+look*9,by+(i?6:9)*sin(turn)+2.6*sin(flap),-770+i*13,-.04+.15*sin(flap)),s*1.17,s,s)
   let n=0
   for(const part of b.children)if(part.name==='wing')part.rotation.x=((n++===0)?1:-1)*(.03+1.257*(.5-.5*cos(flap)))
  }
  const span=max(W*.5+134,blend(752,740))
  const seed=blend(466,239)
  const period=3*span
  for(let k=0;k<buds.length;k++){
   const obj=buds[k]
   const dist=(seed+span*(k-t+4.5))%period-period*.5
   const x=W*.5+dist
   const depth=ease(seed+33,seed-430,dist)
   const y=ground(x)+blend(89,265)+depth*blend(133,36)
   const sc=blend(1.016,.96)*(1+depth*.18)
   obj.visible=x>=-98&&x<=W+98&&y<H+98
   size(pose(obj,x,y,-91,.082*sin(turn*3+dist*.012)-.04*look),sc)
   blooms[k].set(x-3,y+1,obj.visible?1:0)
  }
  for(let i=0;i<blades.length;i++){
   const x=(W+132)*((i*.163+1.045-t)%1)-65
   const y=ground(x)+blend(132,375)+(i%3-1)*37
   const v=.79*ease(.51,.938,x/W)+.23*ease(.21,0,x/W)
   size(pose(blades[i],x,y,-118,.111*sin(turn*2+i)),v)
   blades[i].visible=v>.03&&y<H+55
  }
 }

 // Smooth union of swept joints. Build the glove and boot as watertight surfaces
 // once so that knuckles blend without seams on stretched fingers.
 function sculpt(sticks,k,spacing=low?3.6:2.4){
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity]
  const rods=sticks.map(([a,b,r])=>{
   for(let i=0;i<3;i++){lo[i]=min(lo[i],a[i]-r,b[i]-r);hi[i]=max(hi[i],a[i]+r,b[i]+r)}
   const [x,y,z]=a,u=b[0]-x,v=b[1]-y,w=b[2]-z
   return [x,y,z,u,v,w,1/max(.0001,u*u+v*v+w*w),r]
  })
  const [nx,ny,nz]=hi.map((h,i)=>Math.ceil((h-lo[i]+2*k+4)/spacing)+3)
  const off=lo.map(x=>x-k-spacing-1),sz=nx*ny,total=sz*nz
  const field=new Float32Array(total),ids=new Int32Array(total).fill(-1)
  let v=0
  for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
   const a=x*spacing+off[0],b=y*spacing+off[1],c=z*spacing+off[2]
   let F=1e5
   for(let j=0;j<rods.length;j++){
    const s=rods[j],dx=a-s[0],dy=b-s[1],dz=c-s[2]
    const q=clamp((dx*s[3]+dy*s[4]+dz*s[5])*s[6])
    const D=sqrt((dx-s[3]*q)**2+(dy-s[4]*q)**2+(dz-s[5]*q)**2)-s[7]
    const u=max(0,1-abs(D-F)/k);F=min(F,D)-k*.25*u*u
   }
   field[v++]=F
  }
  const corners=[0,1,nx,nx+1,sz,sz+1,sz+nx,sz+nx+1],pos=[],ix=[]
  for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){
   const i=z*sz+y*nx+x
   let mask=0
   for(let j=0;j<8;j++)if(field[i+corners[j]]<0)mask|=1<<j
   if(mask===0||mask===255)continue
   let X=0,Y=0,Z=0,n=0
   for(let j=0;j<8;j++)for(let a=1;a<=4;a*=2){
    if(j&a)continue
    const b=j|a
    if(!(((mask>>j)^(mask>>b))&1))continue
    let s=field[i+corners[j]],t=s/(s-field[i+corners[b]])
    X+=(j&1)+(a===1?t:0);Y+=((j>>1)&1)+(a===2?t:0);Z+=((j>>2)&1)+(a===4?t:0);n++
   }
   ids[i]=pos.length/3
   pos.push((x+X/n)*spacing+off[0],(y+Y/n)*spacing+off[1],(z+Z/n)*spacing+off[2])
   for(let d=0;d<3;d++){
    if(!((mask^(mask>>(1<<d)))&1))continue
    const u=d===0?nx:d===1?sz:1,w=d===0?sz:d===1?1:nx
    const a=ids[i],b=ids[i-u],c=ids[i-u-w],e=ids[i-w]
    if(min(a,b,c,e)>=0)mask&1?ix.push(a,b,c,a,c,e):ix.push(a,e,c,a,c,b)
   }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals()
  return g
 }
 const skull=add(chaser)
 const helmMat=satin(0xa57755,0xf6d69f,0xfff9ea,.225,.41,`
  vec2 a=p0.xy*vec2(81.,69.);
  float x=a.x,y=a.y;
  float edge=sq(max(0.,x-37.)*.037)*.76;
  vec2 q=abs(vec2(x-51.,y+5.8-edge))-vec2(43.4,7.6)+3.3;
  vec2 r=abs(vec2(x-56.4+.086*y+max(0.,y-17.)*max(0.,y-17.)*.0043,y-19.9))-vec2(7.35,22.4)+3.;
  float d=min(length(max(q,vec2(0.)))+min(max(q.x,q.y),0.)-3.3,length(max(r,vec2(0.)))+min(max(r.x,r.y),0.)-3.);
  color*=1.-.155*exp(-max(0.,d)*.65);
  color+=.085*exp(-.84*abs(d-2.))*smoothstep(-10.,5.,y);
  color=mix(color,mix(vec3(.088,.057,.045),vec3(.237,.166,.11),sat(.24+n.x*.32+n.y*.32))*(.83+.17*smoothstep(-18.,-7.,y)),1.-smoothstep(-.55,.55,d));
  vec2 v=vec2((x+36.)*.048,(y-9.)*.048);
  color*=1.-.36*exp(-dot(v,v)*.85);
  color*=1.-.175*smoothstep(22.,72.,y)*(1.-smoothstep(-40.,64.,x));
  color*=1.-.115*exp(-sq((x+10.)/17.)-sq((y+71.)/10.));
 `)
 ell(skull,helmMat,0,0,0,81,69,75,0,true)
 ell(skull,pearl,-37,9.5,69,20,19.5,11.5,0,true)
 ell(skull,cream,-4,-69,-3,19,9,19,0,true)
 const crestMat=satin(0x9a1c0e,0xe32b1d,0xff614f,.054,.34,`
  float p=smoothstep(-.18,.90,n.y);
  color+=vec3(.042,.012,0.)*p;
  color*=1.-.17*exp(-sq((tex.x-.975)*14.)); color*=1.-.19*exp(-sq((tex.y-.242)*16.));
  color+=vec3(.059,.015,.008)*pow(sat(-n.y),5.);
 `)
 const tuft=surface(chaser,crestMat,low?41:71,low?20:36)
 const capeMat=satin(0x911509,0xf03122,0xff6a53,.03,.21,`
  float fold=.5-.5*cos(tex.y*6.283185);
  float top=1.-smoothstep(.43,.61,fold);
  vec3 red=mix(vec3(.604,.099,.032),vec3(.82,.152,.064),smoothstep(.39,1.,fold));
  red+=.43*(color-vec3(.925,.192,.133));
  color=mix(red,mix(color,vec3(1.,.21,.181),.174),top);
  color*=1.-.155*smoothstep(-246.,-92.,p0.x);
  color+=vec3(.091,.061,.064)*pow(1.-fold,8.);
  color*=1.-.145*exp(-sq((fold-.092)*10.))*smoothstep(.095,.52,tex.x);
  color+=.082*exp(-sq((fold-.015)*31.));
  color+=.136*vec3(1.,.9,.71)*exp(-sq((fold-.32)*8.))*(1.-smoothstep(.57,.78,tex.x));
  color*=1.-.179*exp(-sq((p0.x+81.)/45.)-sq((p0.y-37.)/14.));
  color=mix(color,mix(vec3(.761,.112,.063),vec3(1.,.326,.21),sat(.135+lit(n))),smoothstep(.724,.898,tex.x));
  color+=vec3(.065,.056,.034)*pow(sat(n.y),4.);
 `)
 const cape=surface(chaser,capeMat,low?46:66,low?34:54)
 const chest=add(chaser)
 const dress=satin(0x10304f,0x2262a1,0x3a80ce,.047,.15,`
  color*=1.-.32*(1.-smoothstep(-25.,10.,p0.y));
  color*=1.-.355*exp(-sq((p0.y-3.)/14.)-sq((p0.x-17.)/42.));
  color*=1.-.072*exp(-sq((tex.x-.50)/.088));
  color+=.036*exp(-sq((tex.x-.549)/.033));
 `)
 const hemY=[-53,-48,-35,-17,-6,4,11,17,22,25,26,26,25,23,20,16]
 const hemR=[9,29,42,45,46,51,56,62,67,71,70,67,62,51,34,.1]
 const hem=surface(chest,dress,low?27:48,low?28:52)
 hem.rebuild((u,a,o)=>{
  const h=at(hemY,u),r=at(hemR,u)
  o.set(r*cos(a),h+sin(a)*r*(.118+ease(.22,.66,u)*.256),r*.737*sin(a))
 })
 ell(chest,breeches,0,10,-10,48,29,38)
 ell(chaser,seam,-32,50,-12,50,10,34,.094,true)
 const glove=sculpt([
  [[-12,0,0],[8,0,-.2],16.9],[[4,-9,-3],[15,-25,-3],8.75],
  [[12,-6,2],[32,-7,2],8.55],[[10,6,1],[29,10,.8],9.1],[[11,11,-6],[23,14,-5],6.8],
  [[-7,-1,0],[-23,-1,0],15.8],
  [[-30,0,0],[-40,0,0],19.25]
 ],6.3)
 const shoe=sculpt([[[0,0,0],[31,-1,0],17.8],[[2,-7,0],[2,-10,0],15.7],[[9,-3,0],[25,-5,0],14.5]],6.4)
 const legs=[],arms=[]
 function legMesh(){
  const leg=surface(chaser,ankleMat,low?20:32,low?17:26)
  const radii=[.1,14,22,24,24.55,25,25,25,25,24.7,24.6,24.4,24.1,23.9,23.6,22.9,20,19.5,19.4,19.53,19.5,19.46,19.44,19.4,19.35,19.2,18.9,18.5,17,15,11.5,6,.1]
  leg.flex=(hx,hy,kx,ky,ex,ey,z)=>{
   let x,y,s,c,r
   leg.rebuild((u,a,p,i,j)=>{
    if(j===0){
     const t=clamp((u-.063)/.854),v=1-t
     const round=.69
     const e=(t-.5)*2
     const t0=v*v,t1=t*t,bend=2*t*v*(1+round)
     x=t0*hx+t1*ex+bend*kx-round*t*v*(hx+ex)
     y=t0*hy+t1*ey+bend*ky-round*t*v*(hy+ey)
     const tilt=(.34+.21*ease(.0,.4,Math.abs(u-.5)))*e
     const dir=Math.atan2((ey-hy)*.5+tilt*(hy+ey-2*ky),(ex-hx)*.5+tilt*(hx+ex-2*kx))
     c=cos(dir);s=sin(dir);r=at(radii,u)
     if(u<.063){x-=c*8*(1-u/.063);y-=s*8*(1-u/.063)}
     else if(u>.917){x+=c*8*(u-.917)/.083;y+=s*8*(u-.917)/.083}
    }
    p.set(x-s*r*cos(a),y+c*r*cos(a),z+r*sin(a))
   })
  }
  return leg
 }
 for(let i=0;i<2;i++){
  const near=i===0
  const foot=mesh(chaser,shoe,footMat)
  legs.push({foot,leg:legMesh(),near})
  const sleeveMat=satin(0x0f2a45,0x2561a9,0x438cda,.047,.21,`
   color*=.82+.18*smoothstep(-56.,23.,p0.x);
   color*=1.-.18*exp(-sq((p0.y+18.)/8.)-sq((p0.x+34.)/43.));
   color*=1.-.2*exp(-sq((p0.y-14.)/10.)-sq((p0.x+36.)/42.));
   color+=.049*exp(-sq((p0.y-18.)/2.2));
  `)
  const reach=add(chaser)
  const hand=mesh(reach,glove,near?armMat:pearl)
  const sleeve=form(reach,sleeveMat,[-69,-64,-54,-45,-24,-2,12,25,27,27.3],[4,6,5,4,2,0,0,0,0,0],[0,0],
   [1,13,18,20,22,24,23.6,22.4,20,2],[1,15,19,22,24,26.6,24.2,22,19.5,1],34,low?21:32)
  point(hand,67,0,.5)
  arms.push({reach,hand,near})
 }
 const steps0=[0,15,26,37,47,58,68,78.6,89.1,100.6,114.2,125.8,138.9,151.8,164,178.6,192]
 const steps1=[0,16.6,29,41.7,54,66,78,92,106,122,137.8,151,165,178.7,192]
 // The wide and tall clips contain sixteen and fourteen steps respectively.
 // Preserve the planted foot across a resize, then settle into the new
 // cadence over the next stride. A full left/right pair repeats every 2.
 let cadence=null,offset=0,switched=0
 function gait(f){
  const next=portrait>.55?steps1:steps0
  const raw=phase(next,f)
  let drift=offset*(1-ease(0,1.4,now-switched))
  if(cadence&&next!==cadence&&!options.reduced){
   const gap=phase(cadence,f)+drift-raw
   offset=drift=gap-2*Math.round(gap*.5)
   switched=now
  }
  cadence=next
  return raw+drift+(raw+drift<0?2:0)
 }
 // One physical boot moves through support, lift, recovery and extension.
 const ankleX=[23,22,14,1,-17,-43,-65,-84,-105,-119,-130,-125,-106,-94,-74,-46,-19,1,13,22,23]
 const ankleY=[154,157,161,167,175,186,187,173,154,137,127,127,130,135,143,146,144,145,149,152,154]
 const bootAngle=[-.87,-.78,-.55,-.24,-.11,-.01,.34,.96,1.63,2.02,2.1,2.1,2.03,1.8,1.39,.75,.18,-.25,-.63,-.82,-.87]
 function locomotion(f,time,K,effort,follow){
  const sk=chaser.scale.x,x0=chaser.position.x,y0=chaser.position.y
  const clock=gait(f)
  const sweep=sin(clock*PI),rise=cos(clock*TAU)
  pose(chest,-43+3*rise,86,10,.149+.043*sweep+.06*effort-.095*portrait)
  const headAngle=K[2]/1000-.037*ease(82,168,beat(637-cueW(f,2),814-cueT(f,2)))
  skull.rotation.z=headAngle-effort*.083-follow*.036
  for(let i=0;i<2;i++){
   const {foot,leg,near}=legs[i]
   const phase=((clock+i)%2)*.5
   const x=at(ankleX,phase),a=at(bootAngle,phase)-.14*portrait
   let y=at(ankleY,phase)-portrait*(x+34)*.21-effort*16
   const toe=X=>((ground(x0+sk*X)+blend(24.5,29)-y0)/sk)-16
   const high=min(toe(x),toe(x+31*cos(a))-31*sin(a))
   y=min(high,y)
   const stance=ease(.21,.405,phase*2)*(1-ease(.63,.81,phase*2))
   y=mix(y,high,stance*(1-effort))
   let s=near?1.01:.98
   const z=near?-1:-41
   size(pose(foot,x,y,z,a),s)
   const hx=near?-35:-63,hy=108
   const dx=x+5*sin(a),dy=y-6*cos(a)
   const dl=max(Math.hypot(dx-hx,dy-hy),14)
   const back=ease(-31,-114,x)
   const fold=(5+10*back+11*ease(.59,.757,phase)*(1-ease(.757,.926,phase)))
   const kx=mix(hx,dx,.538)+fold*(dy-hy)/dl
   const ky=mix(hy,dy,.526)-fold*(dx-hx)/dl+4
   leg.flex(hx,hy-5,kx,ky,dx,dy,z)
  }
  for(const {reach,hand,near} of arms){
   const shift=blend(0,7)+max(0,(-.12-headAngle)*154)
   let angle=near?.195+.046*sweep:.008+.055*cos(clock*PI)
   angle-=.038*follow+(near?.102:.116)*portrait+shift*.0038+effort*.18
   const x=near?-11:38,y=(near?69:52)-shift*.19-effort*10
   pose(reach,x,y,near?64:-48,angle)
   reach.scale.x=1.025+.023*follow+effort*.133+.017*(near?1:-1)*sweep
   hand.rotation.z=(near?-.035:-.15)+.044*sweep-effort*.087
   hand.rotation.x=(near?.13:-.14)+.075*sweep
  }
  ribbons(f,time,K,effort)
 }
 // The crest and cape have independent near and far rails. Sweeping in the
 // direction of travel keeps an inside bend from turning the surface inside out.
 const stations=[0,.016,.08,.18,.30,.45,.6,.75,.90,1]
 function ribbons(f,time,K,lunge){
  const sc=chaser.scale.x,neck=skull.rotation.z
  const headX=69*sin(neck)-4,headY=-68*cos(neck)
  const x1=K[20]/sc,capY=K[21]/sc
  const tx=[0,.014,.08,.18,.30,.45,.6,.75,.90,.973,1]
  const top=[capY+3],base=[capY+3.1],back=[K[4]/sc+14],rim=[K[4]/sc+13.8]
  for(let j=0;j<8;j++){
   top.push(K[21+j*2]/sc-(j===1?1:j===2?1:0));base.push(K[22+j*2]/sc+(j===2?.75:j===3?3:j===4?1:0))
   rim.push(K[4+j*2]/sc);back.push(K[5+j*2]/sc)
  }
  top.push(headY-24,headY-6);base.push(headY-1,headY-5)
  back.push(49);rim.push(44)
  let X,Y,Z,s,c,w,d
  tuft.rebuild((u,a,v,i,j)=>{
   if(j===0){
    const x=at(tx,u)
    X=mix(x1,headX+6.6,x)
    const r=at(base,u),b=at(top,u)
    Y=.5*(b+r)-9*lunge*(1-x)
    w=max(.05,(r-b)*.5)
    d=.81*w
   }
   v.set(X,Y+w*cos(a),-6+d*sin(a)*(1.-.08*sin(a*2-.282))+6*sin(u*PI))
  })
  const start=K[3]/sc
  const farDrop=clamp((back[3]-back[2]-16)/57)
  const hem=[mix(back[1],back[3]-28,farDrop),mix(back[1],back[3]-5,farDrop),
   mix(back[2],back[3]-1,farDrop),.56*back[3]+.44*back[4]-2*farDrop,.68*back[4]+.32*back[5],
   .69*back[5]+.31*back[6],back[6],back[7],back[8],back[9]]
  let elbow
  cape.rebuild((u,a,p,i,j)=>{
   if(j===0){
    s=at(stations,u);X=mix(start,1,s)
    c=1-ease(.37,.978,s)
    const wave=17*lunge*(1-s)
    Y=mix(at(rim,u)-wave+3.3*sin(6*s-.3)-1.8*sin(s*PI)-2*ease(.06,.2,s),37+9*ease(.73,.96,s),ease(.55,.86,s))
    const span=max(3,at(hem,u)-wave-Y)
    d=min(span*.26,4.65)
    w=span
    const edge=ease(.018,.164,s)
    elbow=mix(6,min(46,max(7,.392*span)),edge)+11*c*ease(.16,.50,s)+6*ease(.34,.55,s)*(1-ease(.61,.78,s))
    Z=79+23*ease(.23,.74,s)
   }
   const b=(1-cos(a))*.5
   const depth=(162+15*sin(PI*s))*(1-.53*s**4)
   const tail=(8+21*farDrop)*ease(.27,.78,b)
   const leading=1-ease(.006,.12,s)
   const px=X+c*(tail+leading*(8*sin(PI*b)+2*sin(2*PI*b)))+2*leading+8*b*(1-ease(.02,.11,s))
   const curl=1-ease(0,.46,b)
   const farEdge=ease(.46,1,b)
   const py=Y+(elbow+6*sin(PI*s))*curl+farEdge*(w-d)+d*(1-sin(a))-.79
   const collar=ease(.626,.832,s)
   const finish=ease(.889,1,s)
   const shoulder=45.8+4.27*ease(.785,1,s)+1.4*lunge
   const edge=shoulder+(6.54*cos(a)-2.7*sin(a))*(1-finish)
   const neckZ=102+10*sin(a)*(1-finish)
   p.set(px-6.25*finish,mix(py,edge,collar),mix(Z-depth*b+8*sin(b*TAU),neckZ,collar))
  })
 }

 // Centers, contact and take-off keys. The two shoots have different landings.
 // [source frame, x, underside, crown height, gaze, map lift]
 const leapW=[
  [0,808,586,107,1,0],[4,807,595,111,1,.28],[8,806,621,127,1,.67],
  [10,807,636,121,1,.6],[12,809,637,96,.45,.32],[14,809,611,123,1,.1],
  [20,810,558,113,1,-.16],[23,810,559,109,1,.19],[28,811,623,141,1,.57],
  [31,812,636,96,.37,.02],[33,813,627,109,.9,-.1],[39,809,563,117,1,-.4],
  [42,808,563,108,.99,-.18],[47,809,603,141,.92,.67],[50,808,635,118,.54,.95],
  [52,807,637,96,-.2,.66],[55,804,588,133,-.85,.02],[61,801,562,124,-1,-.12],
  [64,798,568,126,-1,-.33],[70,797,620,140,-1,.37],[73,795,637,98,-.9,.75],
  [75,796,619,121,-.76,.36],[81,804,566,121,.54,-.1],[85,805,567,116,1,.45],
  [91,804,632,118,1,.97],[93,805,637,94,.68,.43],[96,806,589,133,.97,-.16],
  [102,806,557,115,1,.07],[105,805,566,115,1,.64],[111,806,633,132,.95,.88],
  [113,809,636,105,.1,.38],[116,814,637,125,.6,.12],[119,818,637,99,.81,.09],
  [123,822,603,127,1,-.03],[131,827,563,129,1,-.17],[136,825,570,138,1,.76],
  [141,822,628,125,.45,.9],[144,816,637,92,.04,.41],[146,811,610,135,.95,.26],
  [150,809,509,142,1,.23],[156,805,444,125,1,-.1],[161,807,415,110,1,-.15],
  [164,810,416,110,1,.03],[168,813,449,122,1,.68],[173,813,558,143,.94,1],
  [176,811,632,128,.67,.9],[178,810,637,82,-.07,.6],[181,810,637,118,.62,.67],
  [185,810,637,121,.9,.62],[187,809,638,103,1,.4],[192,808,586,107,1,0]]
 const leapT=[
  [0,560,729,106,1,0],[5,560,728,102,1,.55],[10,562,753,122,1,.91],
  [16,565,796,142,1,.61],[20,564,811,115,.45,.38],[22,563,813,97,-.1,.09],
  [25,558,801,127,.87,-.22],[31,554,725,143,1,-.15],[36,552,694,116,1,.02],
  [41,551,694,107,1,.36],[47,554,727,125,1,.15],[54,563,805,128,.94,-.06],
  [57,565,813,96,.65,.18],[60,564,810,109,.1,.28],[65,561,802,132,-.57,.58],
  [70,560,808,127,-.85,.64],[75,555,809,120,-1,.48],[81,556,808,129,-.8,.12],
  [88,556,812,115,.15,.21],[94,553,818,91,.78,.36],[96,553,803,134,1,.19],
  [100,551,732,154,1,.14],[106,552,685,149,1,.24],[115,555,635,119,1,.08],
  [122,556,630,111,1,-.03],[127,556,634,113,1,.35],[136,561,660,114,1,.69],
  [143,565,708,142,1,.82],[150,570,803,129,1,.92],[154,567,812,97,.65,.84],
  [156,565,814,94,.31,.46],[159,561,813,112,.47,.25],[165,551,762,121,1,.08],
  [169,552,754,115,1,.27],[176,559,811,138,1,.77],[181,562,817,102,.66,.34],
  [186,562,787,126,1,-.15],[192,560,729,106,1,0]]
 // Smooth monotone cubics conserve the marked apex and ground contacts
 // even when the original camera timing changes around the loop.
 function spline(row){
  const times=row.map(k=>k[0]),last=row.length-1
  const tangent=row.map((key,i)=>key.map((v,j)=>{
   const a=i?i-1:last-1,c=i===last?1:i+1
   const p=(v-row[a][j])/(times[i]-times[a]+(i===0?192:0))
   const q=(row[c][j]-v)/(times[c]-times[i]+(i===last?192:0))
   return p*q<=0?0:2*p*q/(p+q)
  }))
  return (f,j)=>{
   const u=phase(times,f),i=Math.min(u|0,last-1),t=u-i
   return mix(row[i][j],row[i+1][j],S(t))
    +t*(1-t)*(times[i+1]-times[i])*mix(tangent[i][j],-tangent[i+1][j],t)
  }
 }
 const cueW=spline(leapW),cueT=spline(leapT)
 function beat(a,b){return mix(a,b,ease(.39,.61,portrait))}
 function leap(f,j){return (j===1?blend:beat)(cueW(f,j),cueT(f,j))}
 function squeeze(f,points){
  let d=99
  for(const p of points)d=min(d,abs(f-p))
  return 1-ease(1.15,2.92,d)
 }
 const pool=satin(0x146da1,0x2dbbf1,0x5cd5ff,.035,.68,`
  float fres=1.-sat(n.z);
  color=mix(color,vec3(.35,.82,.98),pow(fres,2.)*.24);
  color+=vec3(.142,.049,-.055)*smoothstep(.42,1.,-n.y)*(.5+fres*.5);
  color+=vec3(.303,.33,.32)*pow(sat(dot(n,normalize(vec3(-.47,.66,.69)))),70.);
  color+=vec3(.07,.08,.092)*pow(sat(dot(n,normalize(vec3(-.6,.35,.79)))),25.);
  color+=vec3(.034,.062,.082)*pow(sat(dot(n,normalize(vec3(.23,-.43,.91)))),30.);
  float m=exp(-sq((p0.y+47.)/14.)-sq((p0.x-31.)/24.));
  color*=1.-.22*m;
  color*=1.-.19*exp(-sq((p0.x+12.)/17.)-sq((p0.y+105.)/11.));
 `)
 const tearMat=satin(0x207bba,0x44cdf6,0x8fefff,.17,.68)
 const leafMat=satin(0x4c910f,0x91cd19,0xd5f83a,.12,.42,
  'color*=1.-.09*exp(-sq((tex.y-.25)*35.));')
 const paperMat=paint(`void main(){
  vec2 uv=tex;
  float x=uv.x,y=uv.y;
  vec3 n=front();
  float fold=(.896+.14*lit(n))-.11*exp(-4.*x)+.032*sin(7.*x+3.*y);
  vec3 color=mix(vec3(.997,.811,.426),vec3(1.035,.94,.65),1.-y*.72)*fold;
  vec2 q=(uv-vec2(.53,.462))*vec2(1.,.938);
  q=vec2(q.x+.37*q.y,q.y-.135*q.x);
  vec2 c=vec2(.71*q.x-.71*q.y,.71*q.x+.71*q.y);
  vec2 l=vec2(min(abs(c.x),abs(c.y)),max(abs(c.x),abs(c.y)));
  float edge=min(min(x,y),min(1.-x,1.-y));
  color*=1.-.13*(1.-smoothstep(.0,.046,edge));
  color=mix(color,vec3(.971,.342,.161)*fold,1.-smoothstep(.029,.044,length(vec2(l.x,max(l.y-.179,0.)))));
  gl_FragColor=vec4(color+hashP(gl_FragCoord.xy)*.008,1.);
 }`)
 const fudge=satin(0xb0601b,0xe89931,0xffc95c)
 const white=satin(0xb89d83,0xfff2d7,0xfffff9,.22,.24)
 const iris=satin(0x0f1d25,0x18252a,0x364047,.051,.03)
 const blob=surface(jelly,pool,low?32:54,low?36:60),sprout=add(jelly)
 const tipY=[0,.015,.04,.086,.159,.252,.352,.46,.578,.692,.79,.874,.936,.98,.996,1]
 const tipW=[.01,.092,.217,.376,.549,.685,.812,.916,.987,1,.94,.819,.652,.424,.24,.003]
 const tipOff=[-13,-12,-8,-6,-1,2,3,2,0,-1,-4,-6,-7,-8,-8,-8]
 blob.rebuild((u,a,p)=>{
  const d=at(tipW,u)
  p.set(at(tipOff,u)+d*cos(a)*67,(at(tipY,u)-1)*107,d*sin(a)*58)
 })
 function leaf(side){
  const o=surface(sprout,leafMat,low?21:34,low?18:28)
  const vx=side<0?-60:28,vy=side<0?-13:-38
  const L=Math.hypot(vx,vy)
  return o.rebuild((u,a,p)=>{
   const t=(1-cos(PI*u))*.5
   const r=pow(max(0,4*t*(1-t)),.544)*(.63+.68*t)
   const cx=t*vx+(side>0?-4.1:1.8)*sin(PI*t),cy=t*vy-(side>0?3.5:8.7)*sin(PI*t)
   const v=(side<0?12.1:11.2)*r*cos(a)
   const seam=1-.158*Math.exp(-((cos(a)*5)**2))*sin(PI*t)
   p.set(cx-v*vy/L,cy+v*vx/L,(r*7.6+.07)*sin(a)*seam+1.6*sin(PI*t))
  })
 }
 const leaves=[leaf(-1),leaf(1)]
 ell(sprout,leafMat,.3,.8,0,3.5,7,3.9,.08)
 const eyes=[]
 for(let i=0;i<2;i++){
  const socket=add(jelly)
  const glance=new T.Vector2()
  const white=satin(0xc29874,0xfff0d9,0xfffff9,.22,.24,`
   vec2 eye=(p0.xy-eyesight)*vec2(3.52,1.51);
   float rim=length(eye);
   vec3 ink=mix(vec3(.054,.083,.104),vec3(.146,.179,.195),lit(n));
   ink+=.087*pow(sat(dot(n,normalize(vec3(.29,.53,.797)))),7.);
   color=mix(color,ink,1.-smoothstep(.96,1.076,rim));
  `,{eyesight:glance})
  white.fragmentShader='uniform vec2 eyesight;\n'+white.fragmentShader
  const eyeball=ell(socket,white,0,0,0,11.2,13.6,7.9,0,true)
  const arch=form(socket,iris,[-10,-5,1,6,10],[1,-2,-3,-2,1],[0,0],[.36,1.66,1.86,1.54,.33],[.35,1.66,1.87,1.59,.33],16,9)
  point(arch,0,0,4)
  eyes.push({socket,eyeball,glance,arch})
 }
 const chart=add(jelly),mouth=ell(jelly,iris,27,-50,61,6.5,1.65,2,-.17)
 const paper=surface(chart,paperMat,low?24:44,12,false)
 const deckle=surface(chart,fudge,low?24:44,1,false)
 const drops=[]
 for(let i=0;i<9;i++){
  const gem=form(root,tearMat,[0,1,5,12,20,28,34,37],[0,0],[0,0],[1,5,9,11.5,10.2,7,4,.13],[1,5,9,11.5,10.2,7,4,.13],17,14)
  drops.push(gem)
 }
 const impacts=[[11.8,31.6,51.8,72.7,92.7,112.6,119,144,178,187],[22,57.9,75,94.5,155,181]]
 function animateSlime(f,time,energy,focus,gazeX,gazeY,tuck){
  const s=blend(1,.945),alt=leap(f,3)*(1-.13*tuck)
  const x=offX+leap(f,1)+energy*blend(28,19)
  const climb=sin(time*TAU*1.75)
  const yLand=ground(x)+blend(30,32)
  const moon=offY+blend(637,814)+beat(cueW(f,2)-637,cueT(f,2)-814)+tuck*10
  const yMin=offY*.48+blend(278,327)+blend(61,63)+s*alt
  const lift=max(0,yLand-moon)
  const altitude=max(62,yLand-yMin)
  const jumpLift=energy*min(blend(73,100),max(0,altitude-lift)*.72)
  const arc=lift*(1-.17*(1-ease(.0,.53,portrait))*ease(96,208,lift))
  const peak=yLand-arc-jumpLift
  const y=(peak+yMin+Math.hypot(peak-yMin,18))*.5
  const w=pow(107/alt,.49)*(1-energy*.045)
  const h=alt/107+energy*.069
  const turn=mix(leap(f,4),gazeX,focus)
  const spin=leap(f,5)-.21*tuck
  const closed=max(tuck,ease(.06,.90,beat(squeeze(f,impacts[0]),squeeze(f,impacts[1])))*(1-ease(.11,.38,energy)))
  pose(jelly,x,y,0,climb*.022-.059*energy)
  size(jelly,s)
  size(blob,w,h,w)
  point(sprout,-13*w,-107*h+1.5,0)
  sprout.rotation.z=-.14*spin+.126*sin(time*TAU*2)-.21*energy+.13*turn-.13
  const shake=.23*sin(f*.36)*sin(f*PI/192)+closed*.23+energy*.24
  leaves[0].rotation.z=shake;leaves[1].rotation.z=-.84*shake
  for(let i=0;i<eyes.length;i++){
   const {socket,eyeball,glance,arch}=eyes[i]
   const ox=mix(-21,8,turn*.5+.5)+i*(34-2*turn)
   const oy=i===0?-68:-74
   const oz=49.2-.0088*ox*ox-i*2.7
   pose(socket,ox*w,oy*h,oz*w,-.47*turn+.073*climb)
   socket.rotation.y=.39*ox/40
   size(eyeball,11.34-i*1.27,13.66*max(.016,1-closed*1.116),7.95)
   eyeball.visible=closed<.704
   arch.visible=closed>=.69
   glance.set(.665*turn,.412*focus*gazeY-.152*(1-focus))
  }
  const lip=mix(6,24,leap(f,4)*.5+.5)
  pose(mouth,lip*w+1,-50*h+.5,57*w,-.19+.076*spin)
  pose(chart,lip*w-1,-50*h,60*w,.091*(1-turn)+.026*sin(time*TAU*2.5))
  const top=spin*19+4*sin(time*TAU*3.5)
  function sheet(u,v,p){
   const torn=max(0,1-abs(u-.792)*21)*6.8+max(0,1-abs(u-.735)*27)*2.7
   const d=sin(u*PI)
   const flap=spin+.18*energy
   p.set(67.5*u+41*v-7*v*u-3.1*d-v*7*flap+3*sin(PI*v),
    (-14+top*.24)*u+(50-10*u-torn*ease(.8,1,v))*v-3.4*d*(1-v)-v*26*flap-5*sin(PI*v)*flap+2.6*sin(u*7+time*TAU*4)*u,
    9*v+16*u+12*sin(u*PI)*(1-v)+7*sin(PI*v))
  }
  paper.rebuild(sheet)
  deckle.rebuild((u,v,p)=>{sheet(u,1,p);p.y+=v*1.92;p.z-=v*2.2})
  const a=clamp((yLand-y)/105)
  shadeS.set(x-31,ground(x)+blend(26,41),gradient(x)*.73,(.87-a*.17))
  mist(f,x,y,s,energy)
 }
 function mist(f,x,y,s,energy){
  const anchor=ground(x)+blend(27,36)
  const age=timeSince(f,impacts[portrait>.55?1:0])
  const push=clamp((anchor-y)/150)
  for(let j=0;j<drops.length;j++){
   const o=drops[j]
   o.visible=false
   if(j<2){
    const amp=.75+.19*sin(f*.38)*sin(f*PI/192)
    const dx=j===0?-117:-132
    const dy=j===0?-39:-11
    const z=j===0?1.01:.463
    const u=sin(f*.41+j*.4)*sin(PI*f/192)
    const y1=y+(dy+u*15+j*push*4+push*15)*s
    const h0=ease(0,13,anchor-y1+3)
    if(h0>.04){
     o.visible=true
     size(pose(o,x+s*(dx-10*u)-12*energy,y1,3+j,-.52*push+.18+u*.42),z*h0,z*h0*amp,z*h0)
    }
   }else if(energy>.02&&j<6){
    const a=(j-2)/3
    const dx=-62-48*energy-31*a
    const dy=-36+(-51+122*a)*energy+12*sin(PI*energy+a)
    const d=energy*(.47-.17*a)
    size(pose(o,x+s*dx,y+s*dy,22+j,.53-1.26*a),d,d,d)
    o.visible=true
   }else if(age<5.72&&energy<.18){
    const n=j-2,a=age/5.72
    const sign=(j&1)?-1:1
    const shift=54+(28+6*n)*a
    const xx=x+shift*sign-6*a
    const yy=ground(xx)+blend(26,33)-4*a*(1-a)*(18+11*(n%4))
    const v=(.48-.036*n)*sin(PI*a)**.53*(1-ease(0,.18,energy))
    if(v>.02){
     size(pose(o,xx,yy,26+n,-1.8+sign*(a*1.4+.25)),v,v,v)
     o.visible=true
    }
   }
  }
 }
 function timeSince(f,sequence){
  let value=200
  for(const x of sequence)value=min(value,(f-x+192.98)%192)
  return value
 }


 const input={x:-320,y:-320,on:false,kick:-10,excited:-10,hover:0,look:0}
 let now=0
 function resize(w,h,dpr=1,reserve=0,corner=null){
  if(width===w&&height===h&&footer===reserve&&renderer.getPixelRatio()===dpr)return setType(corner)
  width=w;height=h;ratio=w/h;footer=reserve
  portrait=clamp((1280-720*ratio)/(560*(ratio+1)))
  W=max(1280-560*portrait,(720+560*portrait)*ratio)
  H=W/ratio
  offY=(H-(720+560*portrait))*.56-(options.play?blend(39,0):0)
  // The lowest boot in each camera gate must clear the actual button,
  // including any bottom safe area. Leave the unadorned shot unchanged.
  if(footer>0){
   const lowest=offY+blend(668,1005)
   H=max(H,lowest/(1-min(.42,footer/h)))
   W=H*ratio
  }
  offX=(W-(1280-560*portrait))*.5
  camera.right=W;camera.bottom=-H;camera.updateProjectionMatrix()
  renderer.setPixelRatio(dpr)
  renderer.setSize(w,h,false)
  size(point(sky,W*.5,H*.5,-1293),W+3,H+3,1)
  skyMat.uniforms.vertical.value=portrait;turfMat.uniforms.tilt.value=portrait
  setType(corner)
 }
 // A boot, leaf, or the tip of the map can move well outside the body.
 // Use samples of the last rendered pose near the silhouette. No GPU
 // readback or hit-test work is needed while the player is just watching.
 const parts=actor=>{
  const meshes=[]
  actor.traverse(o=>{if(o.isMesh)meshes.push(o)})
  return meshes
 }
 const riderParts=parts(chaser),slimeParts=parts(jelly)
 function nearParts(meshes,x,y,pad){
  for(const o of meshes){
   if(!o.visible)continue
   const m=o.matrixWorld.elements,p=o.geometry.attributes.position.array
   const step=3*max(1,Math.floor(p.length/681))
   for(let i=0;i<p.length;i+=step){
    const dx=m[0]*p[i]+m[4]*p[i+1]+m[8]*p[i+2]+m[12]-x
    if(abs(dx)>pad)continue
    const dy=m[1]*p[i]+m[5]*p[i+1]+m[9]*p[i+2]+m[13]+y
    if(dx*dx+dy*dy<=pad*pad)return true
   }
  }
  return false
 }
 function hit(x,y){
  const pt=canvas.getBoundingClientRect()
  input.x=W*(x-pt.left)/pt.width;input.y=H*(y-pt.top)/pt.height;input.on=true
  const k=chaser.position,b=jelly.position
  const a=input.x-k.x,c=input.y-k.y,u=input.x-b.x,v=input.y-b.y
  const over=(x,y,rx,ry)=>(x/rx)**2+(y/ry)**2<1
  if(over(u+6,v+55,85,81))return 'slime'
  if(over(a+10,c,102,95)||over(a+45,c-98,101,63))return 'knight'
  const pad=clamp(9*W/pt.width,19,26)
  if(abs(u)<185&&abs(v+88)<165&&nearParts(slimeParts,input.x,input.y,pad))return 'slime'
  if(abs(a+75)<282&&abs(c-31)<254&&nearParts(riderParts,input.x,input.y,pad))return 'knight'
  return ''
 }
 function jump(who,at=now){
  if(!who||at-input.kick<.898)return false
  input.kick=at;input.who=who;input.excited=at+(who==='knight'?0:.094)
  return true
 }
 function draw(t=0,wall=t,dt=1/60){
  now=wall
  const tm=(t%8+8)%8,f=tm*24
  const w=cycle(shapes.landscape,f,keysW),p=cycle(shapes.portrait,f,keysT)
  for(let i=0;i<poseKey.length;i++)poseKey[i]=blend(w[i],p[i])
  const K=poseKey
  const gap=Math.hypot(input.x-jelly.position.x,input.y-jelly.position.y+58)
  const factor=1-Math.exp(-min(dt,.1)*10)
  input.hover+=((input.on?1-ease(180,419,gap):0)-input.hover)*factor
  input.look+=((input.on?clamp((input.x/W-.5)*2,-1,1):0)-input.look)*factor
  const dx=clamp((input.x-jelly.position.x)/66,-1,1)
  const dy=clamp((input.y-jelly.position.y+58)/66,-1,1)
  // Treat the two gestures as a call and response, keeping the next
  // natural stride and landing on the filmed beat.
  const still=!!options.reduced
  const u=clamp((wall-input.kick)/.82),v=clamp((wall-input.excited)/.72)
  const reach=input.who==='knight'
  const effort=still?0:sin(PI*v)**2*(reach?1:.65)
  const energy=still?0:sin(PI*clamp((u-.108)/.892))**1.64*(reach?.54:1)
  const tuck=still?0:sin(PI*clamp(u/.18))**2
  const peek=still?(u<.176?1:0):effort*(reach?.9:.38)
  const follow=still?0:input.hover
  const sk=blend(1,.945)
  const x=K[0]+offX+effort*26+follow*3,y=K[1]+offY-effort*13
  size(point(chaser,x,y,0),sk)
  hillsAt(f);landscape(f,still?0:input.look)
  locomotion(f,tm,K,effort,follow)
  shadeK.set(x-87*sk,ground(x-42)+blend(26,44),gradient(x-40)*.73-.02,clamp(.89+(y-offY-blend(466,750))*.004,.68,.995))
  animateSlime(f,tm,energy,max(peek,follow),mix(dx,-1,peek),mix(dy,.04,peek),tuck)
  renderer.render(scene,camera)
 }
 function dispose(){
  for(const g of geo)g.dispose()
  for(const m of materials)m.dispose?.()
  scene.clear()
  if(!options.renderer){
   renderer.dispose()
   if(options.release)renderer.forceContextLoss?.()
  }
 }
 return {draw,resize,dispose,hit,jump,reset(){cadence=null;offset=0;input.kick=input.excited=-10;input.on=false;input.look=input.hover=0},blur(){input.on=false},
  get stars(){return [[chaser.position.x/W,chaser.position.y/H],[jelly.position.x/W,(jelly.position.y-56)/H]]},
  get stats(){return {...renderer.info.render,...renderer.info.memory}}}
}
// The game and the standalone artwork use the same gesture and visibility code.
function mountCover(canvas,settings={}){
 const media=matchMedia('(prefers-reduced-motion: reduce)')
 const opt={play:true,release:true,
  reduced:media.matches||settings.motion===false,
  light:matchMedia('(pointer:coarse)').matches||window.innerWidth*window.innerHeight<370000}
 const stage=createStage(host.THREE,canvas,opt)
 const events=[]
 const on=(el,type,fn)=>{el.addEventListener(type,fn);events.push(()=>el.removeEventListener(type,fn))}
 let live=true,paused=false,frame=0,tick=0,previous=null,width=0,height=0
 let dim=1,latest=0,press=null,count=0,slow=0,blink=0
 function resize(){
  if(!live||paused)return
  const box=canvas.getBoundingClientRect()
  if(press&&(width!==box.width||height!==box.height))reset()
  width=box.width;height=box.height
  if(width<1||height<1)return
  const quality=opt.light?2.23e6:4.46e6
  const dpr=min(max(devicePixelRatio||1,1.25),2.75,Math.sqrt(quality/(width*height)))*dim
  const top=settings.action?.getBoundingClientRect().top
  const sound=settings.volume?.getBoundingClientRect()
  const corner=sound?{x:(sound.left-box.left-7)/width,y:(sound.bottom-box.top+7)/height}:null
  stage.resize(width,height,dpr,top==null?0:box.bottom-top+8,corner)
  stage.draw(tick,tick,0)
 }
 function queue(){
  if(live&&!paused&&!opt.reduced&&!frame&&!document.hidden)
   frame=host.requestAnimationFrame(paint)
 }
 function paint(ms){
  frame=0
  if(!live||paused||document.hidden||opt.reduced)return
  const step=previous===null?0:(ms-previous)/1000
  previous=ms
  const dt=clamp(step,0,.082)
  tick+=dt
  if(step>0&&step<.17&&dim>.69&&width*height>400000){
   count++;if(step>.026)slow++
   if(count===80){
    if(slow>48){dim*=.818;resize()}
    slow=count=0
   }
  }
  if(width>0&&height>0)stage.draw(tick,tick,dt)
  queue()
 }
 function cancel(){
  if(frame)host.cancelAnimationFrame(frame)
  frame=0;previous=null
  press=null;stage.blur()
 }
 function visible(){
  cancel()
  if(!document.hidden){resize();queue()}
 }
 function reduced(){
  opt.reduced=media.matches||settings.motion===false
  cancel()
  stage.reset()
  if(opt.reduced)tick=0
  resize();queue()
 }
 function hit(e){
  const who=stage.hit(e.clientX,e.clientY)
  canvas.style.cursor=who?'pointer':settings.play?'default':'auto'
  return who
 }
 function react(who='slime'){
  if(!live||paused||!who)return false
  const time=performance.now()
  if(time<latest)return false
  if(opt.reduced){
   if(blink)clearTimeout(blink)
   stage.reset()
   stage.jump(who,time*.001+1)
   stage.draw(0,time*.001+1,0)
   blink=setTimeout(()=>{if(live&&!paused&&opt.reduced)stage.draw(0,time*.001+2,0)},168)
  }else if(!stage.jump(who,tick))return false
  latest=time+890
  settings.reaction?.(who)
  return true
 }
 function reset(){press=null;stage.blur();canvas.style.cursor=''}
 function move(e){
  if(!live||paused||!e.isPrimary)return
  if(press&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>16)press.slid=true
  if(e.pointerType!=='touch'&&!opt.reduced)hit(e)
 }
 function down(e){
  if(press||!e.isPrimary)return reset()
  if(!live||paused||e.button!==0||e.ctrlKey)return
  press={x:e.clientX,y:e.clientY,id:e.pointerId,who:hit(e)}
  canvas.setPointerCapture?.(e.pointerId)
 }
 function up(e){
  if(!press||press.id!==e.pointerId)return
  const p=press;press=null
  if(e.pointerType==='touch')stage.blur()
  if(!live||paused||p.slid||Math.hypot(e.clientX-p.x,e.clientY-p.y)>16)return
  if(p.who)react(p.who)
  else settings.empty?.()
 }
 function lost(e){
  e.preventDefault()
  if(!live||paused)return
  stop()
  settings.fallback?.()
 }
 function stop(){
  if(!live||paused)return
  paused=true;cancel()
  if(blink)clearTimeout(blink)
  for(const off of events.splice(0))off()
  observer.disconnect()
 }
 function dispose(){
  if(!live)return
  stop();live=false;stage.dispose()
 }
 const observer=new ResizeObserver(resize)
 try{
  resize()
  observer.observe(canvas)
  if(settings.action)observer.observe(settings.action)
  if(settings.volume)observer.observe(settings.volume)
  on(canvas,'pointerdown',down);on(canvas,'pointermove',move);on(canvas,'pointerup',up)
  on(canvas,'pointercancel',reset)
  on(canvas,'pointerleave',()=>{if(!press)reset()})
  on(canvas,'webglcontextlost',lost)
  on(document,'visibilitychange',visible)
  on(host,'blur',reset);on(host,'resize',resize)
  on(media,'change',reduced)
  queue()
 }catch(e){dispose();throw e}
 return {react,stop,dispose,get stars(){return stage.stars},get reduced(){return opt.reduced}}
}
function responseSound(a,who){
 if(!a)return
 const slime=who==='slime',time=a.currentTime
 const notes=slime?[[0,570,1160,.107],[.071,840,1350,.114]]:[[0,310,498,.123],[.097,588,759,.152]]
 for(const [dt,start,end,length] of notes){
  const osc=a.createOscillator(),gain=a.createGain(),t=time+dt
  osc.type='sine';osc.frequency.setValueAtTime(start,t)
  osc.frequency.exponentialRampToValueAtTime(end,t+length*.62)
  gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.043,t+.01)
  gain.gain.exponentialRampToValueAtTime(.0001,t+length)
  osc.connect(gain).connect(a.destination);osc.start(t);osc.stop(t+length+.012)
 }
}
host.WindChase={createStage,mountCover,responseSound}
})(window)
