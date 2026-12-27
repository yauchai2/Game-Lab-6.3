'use strict'
// The source rig uses Z up, with +Y receding from the camera. Pivot (256,352).
const Knight=(()=>{
 const camera=`
   if(ground==1){
     // Orthographic projection of the whole rig onto the clearing.
     vec3 foot=vec3(world.xy-vec2(.46,.38)*(world.z+height/61.),0.);
     gl_Position=vec4(foot.x/3.43,foot.y*.57735027/3.43-.375-height/256.,0.,1.);
     return;
   }
   gl_Position=vec4(world.x/3.43,dot(world,vec3(0,sin(pitch),cos(pitch)))/3.43-.375,
    dot(world,vec3(0,cos(pitch),-sin(pitch)))*.145,1.);
   if(lens.w>0.)gl_Position.xy=(vec2(world.x,dot(world.yz,vec2(sin(pitch),cos(pitch))))-lens.xy)*lens.zw;`
 function skin({declarations='',project=camera}={}){
 return `${declarations?'':'#version 300 es'}
 precision highp float;
 ${declarations}
 layout(location=0) in vec3 pos;
 layout(location=1) in vec3 norm;
 layout(location=2) in vec3 albedo;
 layout(location=3) in float bone;
 layout(location=4) in vec3 wink;
 layout(location=5) in float finish;
 flat out int coat;
 uniform vec4 joint[42];
 uniform vec3 cloth[3];
 uniform vec4 lens;
 uniform highp int ground;
 uniform float height;
 uniform vec4 gesture;
 uniform float pitch;
 out vec3 pigment,normal,world;
 flat out int part;
 vec3 rotate(vec3 p,vec4 q){return p+2.*cross(q.xyz,cross(q.xyz,p)+q.w*p);}
 mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
 // Primary skin groups are bones 0–20. Additional rigid pieces inherit one
 // parent bone and a small elastic displacement from their attachment point.
 void main(){
   coat=int(finish+.5);
   int groupId=int(bone+.5);
   part=groupId<=20?groupId:((groupId<24||groupId==28||groupId==31)?0:
     (groupId==25||groupId==30)?3:(groupId==29||groupId>=32)?1:2);
   if(groupId>=35)part=(groupId<37?7:5)+(groupId%2==0?8:0);
   int id=part*2;
   vec4 tr=joint[id],q=joint[id+1];
   vec3 p=pos,n=norm/126.;
   float phase=cloth[1].z,run=clamp((cloth[1].y-7.)/51.,0.,1.);
   // Neutral model sheets suppress the animation channels. Curved
   // sleeves and knees still follow their actual two-segment pivots.
   if(gesture.x>=0.){
   if(groupId==21){
     p+=(wink/8192.)*gesture.x;
   }else if(groupId==22){
     p.z+=gesture.y*(abs(p.y)-.31)*.048+gesture.x*.005;
   }else if(groupId==23){
     p.z+=gesture.y*.038*(.10-abs(p.y));
   }else if(groupId==24||groupId==26||groupId==27){
     float t=groupId==27?abs(p.y)/.749:(groupId==26?abs(p.z)/.807:abs(p.z-.075)/.955);
     p.x-=gesture.z*max(1.-t,0.);
   }else if(groupId==25){
     p*=gesture.w;
   }else if(groupId==28){
     float w=smoothstep(.52,1.24,p.z);
     mat2 r=turn(w*(.03*sin(phase)+radians(cloth[0].x)*.49));
     p.xz=r*(p.xz-vec2(0,.52))+vec2(0,.52);n.xz=r*n.xz;
     p.z+=w*(cloth[0].y*.31+.02*sin(phase+w));
     p.y+=w*clamp(cloth[0].z,-.5,.5)*.16;
   }else if(groupId==29){
     float v=clamp((.94-p.z)/1.31,0.,1.);
     float u=v*v;
     float wave=sin(phase-3.4*v+p.y*.89);
     p.z+=u*(.39*run+cloth[2].y*.42+(.049+.078*run)*wave);
     p.x-=u*(.304*run+(.054+.071*run)*cos(phase-2.64*v+p.y*1.78));
     p.y+=u*(cloth[2].x*.575+run*.19+.072*sin(phase));
     n.xz=turn(-u*(.23*run+.09*wave))*n.xz;
   }else if(groupId==30){
     p.x+=.026*sin(phase);
     p.y+=.009*sin(phase*2.);
   }else if(groupId==31){
     p.z+=smoothstep(.29,.85,length(p.yz))*(.005+.019*run)*sin(phase+2.4*p.y);
   }else if(groupId==32||groupId==33){
     float w=smoothstep(.29,1.57,p.y);
     float a=phase-3.75*w+float(groupId-32)*1.128;
     p.z+=w*(.175*run+(.084+.071*run)*sin(a));
     p.x-=w*(.5*run+.113*cos(a));
     p.y+=w*(.113*cloth[2].x+.05*sin(a-1.5));
     n.yz=turn(-w*.174*cos(a))*n.yz;
   }else if(groupId==34){
     // Reserve enough room under each side of the tabard for a bent knee.
     vec4 undo=q*vec4(-1,-1,-1,1);
     vec3 k=rotate((p.y<0.?joint[28].xyz:joint[12].xyz)-tr.xyz,undo);
     float extent=clamp(length(k.xy)+.25-length(p.xy),0.,.275);
     p.xy+=normalize(p.xy+vec2(.0001))*(extent*smoothstep(.065,.736,k.z+.532)
      *(1.-smoothstep(.10,.37,abs(k.z-p.z)))*smoothstep(.14,.55,length(p.xy)));
   }
   }
   if(groupId>=35){
     // Smooth two-segment skin, with the elbow or knee at the fillet.
     // Compute the bend in the first bone's space. Axial twist of either
     // joint is harmless because every section of this loft is circular.
     vec3 dir=rotate(rotate(vec3(0,0,1),joint[id+3]),q*vec4(-1,-1,-1,1));
     float radial=max(length(dir.xy),.00001);
     vec2 axis=dir.xy/radial;
     float extent=(groupId<37?.231:.137);
     float d=p.z-((groupId==37||groupId==38)?.379:.36);
     float u=clamp(.5+.5*d/extent,0.,1.),t=max(0.,d-extent)+extent*u*u;
     float t2=joint[id+2].w;
     vec2 sc=normalize(vec2(u*t2*radial,mix(tr.w,t2*dir.z,u)));
     float reach=dot(p.xy,axis),dotN=dot(n.xy,axis);
     float wave=sin(3.14159265*u);
     p.xy+=t*t2*dir.xy+(reach*(sc.y-1.)-wave*wave*(1.-dir.z)*extent*.129)*axis;
     p.z+=(t*(t2*dir.z-tr.w)-sc.x*reach)/tr.w;
     n.xy+=axis*(dotN*(sc.y-1.)+sc.x*n.z);
     n.z=(n.z*sc.y-sc.x*dotN)*tr.w;
   }
   p.z*=tr.w;n.z/=tr.w;
   world=rotate(p,q)+tr.xyz;normal=rotate(n,q);pigment=albedo;
   if(groupId==29)world.z=max(.028,world.z);
   ${project}
 }`
 }
 const vertex=skin()
 // One material response for the live rig, the portraits and the atlas.
 // The world supplies its own shadow and spell hooks. Do not patch numeric
 // literals in the portrait shader when assembling the world program.
 function portrait({declarations='',frame='',scene='',mirror=''}={}){
 return `${declarations?'':'#version 300 es'}
 precision highp float;
 ${declarations}
 in vec3 pigment,normal,world;
 flat in int part,coat;
 uniform vec4 joint[42];
 uniform highp int ground;
 uniform vec3 tint;
 uniform highp int thumbnail;
 uniform float pitch;
 uniform vec4 cue;
 out vec4 color; vec3 rotate(vec3 p,vec4 q){return p+2.*cross(q.xyz,cross(q.xyz,p)+q.w*p);}
 float occ(int i,float r,vec3 n){
   vec3 v=joint[2*i].xyz-world;
   float d=max(length(v),.001);
   return 1.-.52*clamp(dot(n,v)/d+.3,0.,1.)*min(1.,r*r/(d*d));
 }
 void main(){
   if(thumbnail==1&&part!=0)discard;
   if(ground==1){color=vec4(.05,.028,.008,.275);return;}
   vec3 eye=vec3(0,-cos(pitch),sin(pitch));
   vec3 localN=normalize(normal),n=localN;
   ${frame}
   if(dot(n,eye)<0.){n=-n;localN=-localN;}
   vec3 light=normalize(vec3(-.594,-.59,.86));
   float key=pow(max(0.,.78*dot(n,light)+.22),1.56);
   float rim=max(0.,dot(n,normalize(vec3(.56,.65,.69))));
   float fres=pow(1.-clamp(dot(n,eye),0.,1.),3.);
   float halfDot=max(0.,dot(n,normalize(eye+light)));
   float glint=pow(halfDot,19.);
   float ao=occ(0,.78,localN)*occ(1,.51,localN)*occ(2,.52,localN)*occ(10,.19,localN)*occ(18,.19,localN);
   float sky=clamp(.48+.53*n.z,0.,1.);
   // Broad ivory key, cooler sky and light reflected from the path.
   vec3 fill=mix(vec3(.446,.278,.205),vec3(.465,.54,.716),sky);
   float port=max(0.,dot(n,normalize(vec3(.925,-.53,.12))));
   fill+=vec3(.182,.201,.267)*port*port;
   vec3 lit=pigment*(fill+vec3(.799,.671,.545)*key+vec3(.562,.506,.38)*rim*rim);
   float bright=max(pigment.r,max(pigment.g,pigment.b));
   float clothTone=smoothstep(.15,.48,bright-min(pigment.r,min(pigment.g,pigment.b)));
   float upEdge=sky*sky*fres;
   // IDs match the authored panels in atelier/finish.py. A mask, a
   // helmet and skin can now share a pigment without sharing a gloss.
   if(coat==1){
    lit+=pigment*vec3(.156,.084,.055)*(.95-.64*key)+.017*glint;
   }else if(coat==2){
    lit+=vec3(1.,.806,.655)*(.041*glint+.066*upEdge);
    lit+=pigment*.127*max(0.,-n.x);
   }else if(coat==3){
    float mask=smoothstep(.11,.41,bright);
    lit+=mask*(vec3(1.,.975,.887)*(.172*glint+.18*pow(halfDot,93.))+vec3(.095,.134,.183)*fres);
   }else if(coat==4||coat==5){
    float skyLine=smoothstep(.16,.33,reflect(-eye,n).z);
    lit+=pigment*(.18*skyLine+.142*key);
    lit+=vec3(1.,.963,.838)*(.30*pow(halfDot,57.)+.091*glint+.146*fres);
    if(coat==5)lit+=pigment*(.386+.62*fres);
   }else if(coat==6){
    lit+=.012*glint;
   }else if(coat==7){
    lit=vec3(1.,.966,.876);
   }else if(coat==8){
    // Ivory under a brim keeps a warm fill as the face turns away.
    lit=mix(lit,pigment,vec3(.68,.52,.47))+.016*glint;
   }else{
    // Soft nap near grazing angles instead of a wet outline.
    lit+=vec3(.021,.023,.034)*glint+vec3(.106,.097,.078)*upEdge;
   }
   lit*=ao;
   ${scene}
   // Light the actual moving parts. Preserve their albedo, occlusion and depth.
   if(part==3 && cue.x!=0.){
     vec3 local=rotate(world-joint[6].xyz,joint[7]*vec4(-1,-1,-1,1));
     float edge=smoothstep(.24,1.4,local.x);
     vec3 flame=cue.x>0.?vec3(1.,.48,.04):vec3(.16,.60,1.);
     lit+=flame*abs(cue.x)*(.22+1.4*edge)*(.6+.45*fres);
   }
   if(part==2 && cue.y!=0.){
     vec3 local=rotate(world-joint[4].xyz,joint[5]*vec4(-1,-1,-1,1));
     float edge=smoothstep(.325,.458,length(local.yz));
     vec3 lightColor=cue.y>0.?vec3(1.,.77,.16):vec3(.08,.68,1.);
     lit+=lightColor*abs(cue.y)*(.085+edge+fres*.55);
   }
   if((part==4||part==12)&&cue.z>0.)lit+=vec3(.42,.12,.95)*cue.z*(.24+.66*fres+.37*key);
   if(cue.w>0.)lit+=vec3(1.,.79,.3)*cue.w*fres;
   if(part==0){
      float lower=clamp((joint[0].z-world.z)*1.46,.0,1.);
      lit*=1.-.086*lower;
      lit+=.042*vec3(.43,.69,1.)*lower*fres;
      lit+=vec3(.075,.041,.018)*max(.0,n.x*-.59-n.y*.623+n.z*.17)*pigment;
   }
   lit=mix(lit,vec3(.86)+.14*(1.-exp(-max(lit-.86,vec3(0.))/.28)),step(vec3(.86),lit));
   if(max(max(pigment.r,pigment.g),pigment.b)<.025)lit=mix(lit,pigment,.83);
   color=vec4(pow(max(lit*tint,vec3(.0)),vec3(.45455)),1.);
   ${mirror}
 }`
 }
 const fragment=portrait()
 function decode(s,Type){
   // Web releases supply unpacked binary buffers. The offline file keeps base64.
   if(s instanceof Uint8Array)return new Type(s.buffer,s.byteOffset,s.byteLength/Type.BYTES_PER_ELEMENT)
   const data=atob(s),a=new Uint8Array(data.length)
   for(let j=0;j<data.length;j++)a[j]=data.charCodeAt(j)
   return new Type(a.buffer)
 }
 const poses=decode(model.poses,Float32Array)
 const surface=document.createElement('canvas')
 surface.width=surface.height=864
 let gl=surface.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true})
 let aperture,thumbOnly,stamp,garment,gesture,pitch,viewPitch,vertexBuffers,indexStore,indexType,joints,cloth,ground,height,tint,cue,size,last=-1,lastGrade=-1,lastBlend=-1
 const unlit=[0,0,0,0],lastLight=[0,0,0,0]
 function init(){
   const program=gl.createProgram()
   for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader)
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
    gl.attachShader(program,shader)
   }
   gl.linkProgram(program)
   if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
   gl.useProgram(program)
   aperture=gl.getUniformLocation(program,'lens')
   joints=gl.getUniformLocation(program,'joint[0]');cloth=gl.getUniformLocation(program,'cloth[0]')
   ground=gl.getUniformLocation(program,'ground')
   height=gl.getUniformLocation(program,'height')
   tint=gl.getUniformLocation(program,'tint')
   cue=gl.getUniformLocation(program,'cue')
   stamp=-1;thumbOnly=gl.getUniformLocation(program,'thumbnail')
   gesture=gl.getUniformLocation(program,'gesture')
   pitch=gl.getUniformLocation(program,'pitch')
   vertexBuffers=Tailor.streams.map(({type,gl:format,stride,fields,key})=>{
    const buffer=gl.createBuffer(),bytes=type.BYTES_PER_ELEMENT
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
    for(const [,location,size,offset] of fields){
     gl.enableVertexAttribArray(location)
     gl.vertexAttribPointer(location,size,gl[format],false,bytes*stride,bytes*offset)
    }
    return {key,buffer}
   })
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexStore=gl.createBuffer())
   garment='';viewPitch=-1;gl.enable(gl.DEPTH_TEST);last=-1
 }
 if(gl){
  try{init()}catch(e){console.warn('Switching to the bundled animation atlas',e);gl=null}
 }
 const bank=new Map(),backup=document.createElement('canvas')
 backup.width=backup.height=256
 const bctx=backup.getContext('2d')
 function sprite(id,d,j){
  const key=id+d
  if(!bank.has(key)){
   if(bank.size>=14)bank.delete(bank.keys().next().value)
   const img=new Image();img.src=window.spriteBank[key];bank.set(key,img)
  }
  const img=bank.get(key)
  if(img.naturalWidth){
   bctx.clearRect(0,0,256,256)
   bctx.drawImage(img,j%4*256,Math.floor(j/4)*256,256,256,0,0,256,256)
  }
  return backup
 }
 surface.onwebglcontextlost=e=>{e.preventDefault();last=-1}
 surface.onwebglcontextrestored=()=>{if(gl)init()}
 // Gameplay samples exact event frames. Draw between the supplied 20 Hz
 // keyframes with shortest-path quaternion interpolation for each joint.
 const motionOff=new Float32Array([0,0,0,1])
 const mix=new Float32Array(model.stride),grades=[[1.08,.98,.81],[.84,.95,1.1],[1.15,.85,.72],[1.02,1,.88],[.9,.84,1.1],[1.04,1.045,1.054]]
 function tween(move,o,index,t){
   const v=index+1<move.n?o+model.stride:o-index*model.stride
   for(let j=0;j<model.stride;j++){
     let delta=poses[v+j]-poses[o+j]
     if(j===168||j===171||j===173){
       const period=j===173?2*Math.PI:360
       delta-=Math.round(delta/period)*period
     }
     mix[j]=poses[o+j]+t*delta
   }
   for(let j=4;j<168;j+=8){
     let dp=0
     for(let c=j;c<j+4;c++)dp+=poses[o+c]*poses[v+c]
     if(dp<0)for(let c=j;c<j+4;c++)mix[c]=(1-t)*poses[o+c]-t*poses[v+c]
     const n=Math.hypot(mix[j],mix[j+1],mix[j+2],mix[j+3])||1
     for(let c=j;c<j+4;c++)mix[c]/=n
   }
   // A socket on a rotating joint describes an arc. Interpolating the
   // baked screen points directly would pull the tip through the model.
   for(const [b,d,j] of [[24,1.386,177],[24,.285,179],[16,.12,181]]){
     const x=mix[b+4],y=mix[b+5],z=mix[b+6],w=mix[b+7]
     const px=mix[b]+d*(1-2*(y*y+z*z))
     const py=mix[b+1]+d*2*(x*y+z*w),pz=mix[b+2]+d*2*(x*z-y*w)
     mix[j]=256+px*256/3.43
     mix[j+1]=352-(py*.57735027+pz*.81649658)*256/3.43
   }
   return mix
 }
 function blade(id,dir,time){
   const m=model.moves[id],t=Math.max(0,Math.min(m.n-1,time)),i=Math.floor(t)
   const o=m.dirs[dir]+i*model.stride
   const p=sample(id,dir,i,t-i)
   return [p[177]+p[190],p[178]+p[191]-p[189],p[179]+p[190],p[180]+p[191]-p[189]]
 }
 function frame(id,dir,index,blend=0,grade=0,shadow=true,glow=unlit,role=job,branch=discipline().id,elevation=.61547970867,head=false,photo=null){
   const move=model.moves[id],o=move.dirs[dir]+model.stride*index
   if(!Number.isInteger(o)||index>=move.n||index<0)throw Error('Unknown frame '+[id,dir,index])
   const bt=gl&&(index+1<move.n||move.loop)?Math.min(1,Math.max(0,blend)):0
   const neutral=!!photo?.stand
   const data=neutral?new Float32Array(Gallery[role].stand):sample(id,dir,index,bt,role,branch)
   if(neutral)data[192]=-1
   const key=shadow?grade:-1-grade
   if(photo&&gl){
     // Rotate about the soles. The cloth, props, eye shapes and body share
     // one orthographic lens even when the selected clip was filmed sideways.
     const v=new THREE.Vector3(),r=new THREE.Quaternion(),axis=new THREE.Vector3(0,0,1)
     const rot=new THREE.Quaternion().setFromAxisAngle(axis,photo.yaw-(neutral?Math.PI/2:0))
     for(let j=0;j<168;j+=8){
       v.fromArray(data,j).applyQuaternion(rot).toArray(data,j)
       r.fromArray(data,j+4).premultiply(rot).toArray(data,j+4)
     }
     if(surface.width!==photo.w||surface.height!==photo.h){
       surface.width=photo.w;surface.height=photo.h;gl.viewport(0,0,photo.w,photo.h)
     }
     gl.uniform4f(aperture,photo.x,photo.y,2*photo.h/(photo.w*photo.span),2/photo.span)
     last=-1
   }else if(gl&&(surface.width!==864||surface.height!==864)){
     surface.width=surface.height=864;gl.viewport(0,0,864,864);last=-1
   }
   const set=neutral?role+'-bare':branch
   if(gl&&garment!==set){
     const pack=Tailor.pieces(role,neutral?null:branch)
     for(const {key,buffer} of vertexBuffers){
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,pack[key],gl.STATIC_DRAW)
     }
     indexType=pack.i.BYTES_PER_ELEMENT===2?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT
     gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexStore);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,pack.i,gl.STATIC_DRAW)
     size=pack.i.length;garment=set;last=-1
   }
   if(gl&&stamp!==head){gl.uniform1i(thumbOnly,+head);stamp=head;last=-1}
   if(gl&&viewPitch!==elevation){gl.uniform1f(pitch,elevation);viewPitch=elevation;last=-1}
   if(gl&&(last!==o||lastBlend!==bt||lastGrade!==key||glow.some((v,i)=>v!==lastLight[i]))){
     gl.uniform4fv(gesture,data.length>192?data.subarray(192):motionOff)
     gl.uniform4fv(cue,glow)
     for(let j=0;j<4;j++)lastLight[j]=glow[j]
     gl.uniform4fv(joints,data,0,168)
     gl.uniform3fv(cloth,data,168,9)
     gl.uniform1f(height,data[189]);gl.uniform3fv(tint,grades[grade])
     gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
     if(shadow){
       gl.uniform1i(ground,1);gl.drawElements(gl.TRIANGLES,size,indexType,0)
       gl.clear(gl.DEPTH_BUFFER_BIT)
     }
     gl.uniform1i(ground,0);gl.drawElements(gl.TRIANGLES,size,indexType,0)
     last=o;lastBlend=bt;lastGrade=key
     if(photo){gl.uniform4f(aperture,0,0,0,0);last=-1}
   }
   return {image:gl?surface:sprite(id,dir,index),points:data.subarray(177,189),rise:data[189],ox:data[190],oy:data[191]}
 }
 function sample(id,dir,index,blend=0,role=job,branch=discipline().id,tipOut,spellId){
   const m=model.moves[id],o=m.dirs[dir]+index*model.stride
   const k=blend>0&&(index+1<m.n||m.loop)?Math.min(1,blend):0
   const raw=k?tween(m,o,index,k):poses.subarray(o,o+model.stride)
   return Tailor.fit(raw,id,dir,index+k,role,branch,tipOut,spellId)
 }
 return {frame,blade,surface,available:!!gl,vertex,fragment,skin,portrait,decode,sample}
})()
