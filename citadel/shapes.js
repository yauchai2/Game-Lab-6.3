'use strict'
// Small reusable pieces, built in Y-up metres. Colour includes hand-authored
// local occlusion. Positive alpha stores wind weight. Negative values tag
// rigid finishes on an entire surface without adding a vertex attribute.
const Sculpt=(()=>{
 const T=THREE,PI=Math.PI,TAU=2*PI,sin=Math.sin,cos=Math.cos
 const pal=new Map()
 function rgb(code){
  if(typeof code!=='string')return code
  if(!pal.has(code))pal.set(code,[0,2,4].map(i=>parseInt(code.slice(i,i+2),16)/255))
  return pal.get(code)
 }
 function tint(color,l=1,add=[0,0,0]){
  const c=rgb(color)
  return [c[0]*l+add[0],c[1]*l+add[1],c[2]*l+add[2]]
 }
 function mix(a,b,t){a=rgb(a);b=rgb(b);return a.map((x,i)=>x*(1-t)+b[i]*t)}
 const V=(a,b,c)=>new T.Vector3(a,b,c)
 function transform(x,y,z,a=0,b=0,c=0,s=1){
  return new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(b,a,c,'YXZ')),V(s,s,s))
 }
 // A four-step face grid represents a rounded box. Each bevel has one
 // position and one normal along a shared edge. Keep those vertices once
 // (56 instead of 96) but split the hard normals of an unbevelled box.
 function boxTemplate(rounded){
  const vertices=[],indices=[],edges=new Map(),n=rounded?4:2
  for(let k=0;k<3;k++)for(const side of [-1,1]){
   const face=[],a=(k+1)%3,b=(k+2)%3
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const p=[0,0,0];p[k]=side>0?n-1:0;p[a]=i;p[b]=j
    const code=p[0]+4*p[1]+16*p[2]
    let id=rounded?edges.get(code):undefined
    if(id===undefined){
     const dir=rounded?p.map(q=>q===0?-1:q===3?1:0):[0,0,0]
     dir[k]=side
     id=vertices.length
     vertices.push({sign:p.map(q=>q<n/2?-1:1),normal:V(...dir).normalize()})
     if(rounded)edges.set(code,id)
    }
    if(i&&j){
     const u=face.length,tl=face[u-n-1],tr=face[u-n],bl=face[u-1]
     if(side>0)indices.push(tl,tr,bl,tr,id,bl)
     else indices.push(tl,bl,tr,bl,id,tr)
    }
    face.push(id)
   }
  }
  return {vertices,indices}
 }
 const roundedBox=boxTemplate(true),sharpBox=boxTemplate(false)
 class Form{
  constructor(seed=1){
   this.pos=[];this.nor=[];this.ink=[];this.idx=[]
   this.mat=new T.Matrix4();this.normal=new T.Matrix3();this.stack=[]
   this.rng=Atlas.rng(seed)
  }
  rand(lo=0,hi=1){return lo+this.rng()*(hi-lo)}
  pick(a){return a[Math.floor(this.rng()*a.length)]}
  get size(){return this.pos.length/3}
  scope(m,fn){
   this.stack.push(this.mat)
   this.mat=this.mat.clone().multiply(m);this.normal.getNormalMatrix(this.mat)
   fn(this);this.mat=this.stack.pop();this.normal.getNormalMatrix(this.mat);return this
  }
  at(x,y,z,a,fn){return this.scope(transform(x,y,z,a),fn)}
  pt(p,n,c,wind=0){
   const a=p.applyMatrix4(this.mat),b=n.applyMatrix3(this.normal).normalize()
   const [r,g,d]=rgb(c)
   this.pos.push(a.x,a.y,a.z);this.nor.push(b.x,b.y,b.z);this.ink.push(r,g,d,wind)
   return this.size-1
  }
  tri(a,b,c){this.idx.push(a,b,c)}
  quad(a,b,c,d){this.idx.push(a,b,d,b,c,d)}
  // Latitude mesh with a controllable superellipsoid profile. Its small
  // asymmetry keeps a grove from looking like identical stacked spheres.
  orb(x,y,z,sx,sy,sz,col,n=10,k=6,warp=0,wind=0,profile=1){
   const start=this.size,phase=this.rand(0,6.28),power=(v,p)=>Math.sign(v)*Math.pow(Math.abs(v),p)
   for(let j=0;j<=k;j++){
    const b=PI*(j/k-.5),v=sin(b),r=cos(b)
    for(let i=0;i<n;i++){
     const a=i/n*TAU,u=r*cos(a),w=r*sin(a)
     const m=1+warp*(.44*sin(u*5+v*3+phase)+.31*sin(w*6-v*2+phase*2)+.24*sin(6*(u-w)+v*4))
     const px=power(u,profile),py=power(v,profile),pz=power(w,profile)
     const c=typeof col==='function'?col(u,v,w,m):tint(col,.91+.09*v)
     this.pt(V(x+sx*px*m,y+sy*py*m,z+sz*pz*m),V(power(u,2-profile)/sx,power(v,2-profile)/sy,power(w,2-profile)/sz),c,wind)
     if(j){
      const d=start+j*n+i,e=start+j*n+(i+1)%n
      if(j>1)this.tri(d-n,d,e-n)
      if(j<k)this.tri(d,e,e-n)
     }
    }
   }return this
  }
  // Rounded, chamfered masonry with a restrained hand-cut bevel.
  box(x,y,z,sx,sy,sz,color,bevel=.055,wind=0,warp=0){
   const half=[sx*.5,sy*.5,sz*.5],r=Math.max(0,Math.min(bevel,Math.min(...half)*.96)),phase=this.rand(0,6.28)
   const start=this.size,template=r?roundedBox:sharpBox
   const a=half[0]-r,b=half[1]-r,c=half[2]-r
   for(const {sign,normal} of template.vertices){
    const nn=normal.clone(),pp=V(sign[0]*a,sign[1]*b,sign[2]*c).addScaledVector(nn,r)
    if(warp){
     pp.y+=warp*(sin(phase+pp.x*.84+pp.z*2.1)*.6+cos(phase*3+pp.x*4.7-pp.z*.7)*.36)
     pp.x+=warp*.48*sin(pp.y*2.7+phase+pp.z)
     pp.z+=warp*.34*sin(pp.y*1.1-phase+1.7*pp.x)
    }
    const f=typeof color==='function'?color(pp,nn):tint(color,.945+.055*pp.y/half[1]+.037*Math.max(0,nn.y))
    pp.x+=x;pp.y+=y;pp.z+=z
    this.pt(pp,nn,f,wind)
   }
   for(const index of template.indices)this.idx.push(start+index)
   return this
  }
  tube(points,radii,col,n=8,wind=0,ratio=1,grooves=0){
   const p=points.map(v=>V(...v)),base=this.size
   let across
   for(let j=0;j<p.length;j++){
    const d=p[Math.min(j+1,p.length-1)].clone().sub(p[Math.max(0,j-1)]).normalize()
    if(!across)across=Math.abs(d.y)<.92?V(0,1,0):V(1,0,0)
    const bit=d.clone().cross(across).normalize()
    across=bit.clone().cross(d).normalize()
    const t=j/(p.length-1),radius=radii[j],slope=((radii[j-1]??radius)-(radii[j+1]??radius))/(p[Math.min(j+1,p.length-1)].distanceTo(p[Math.max(0,j-1)])||1)
    for(let i=0;i<n;i++){
     const a=TAU*i/n
     const nor=across.clone().multiplyScalar(cos(a)).addScaledVector(bit,sin(a)*ratio)
     const pos=p[j].clone().addScaledVector(nor,radius*(1+grooves*cos(5*a+.75*t)))
     const c=typeof col==='function'?col(i,t,nor,j):tint(col,(.83+.17*t)*(1+grooves*.5*cos(5*a)))
     // The ellipse scales positions along the bitangent. Normals transform
     // by the reciprocal scale, otherwise narrow sails light up edge-on.
     if(ratio>0&&ratio!==1)nor.addScaledVector(bit,sin(a)*(1/ratio-ratio))
     this.pt(pos,nor.addScaledVector(d,slope),c,typeof wind==='function'?wind(t):wind)
     if(j){
      const a=base+j*n+i,b=base+j*n+(i+1)%n
      this.quad(a-n,b-n,b,a)
     }
    }
   }
   for(const end of [0,1]){
    const j=end?p.length-1:0,id=base+j*n,normal=p[j].clone().sub(p[end?j-1:1]).normalize()
    const center=this.pt(p[j],normal,typeof col==='function'?col(0,end,normal,j):col,typeof wind==='function'?wind(end):wind)
    for(let i=1;i<=n;i++){const u=id+i-1,w=id+i%n;if(end)this.tri(center,u,w);else this.tri(center,w,u)}
   }
   return this
  }
  rod(a,b,r,c,n=9,R=r){return this.tube([a,b],[r,R],c,n)}
  ring(x,y,z,r,t,color,n=22,k=6,wind=0){
   const b=this.size
   for(let i=0;i<n;i++){
    const a=i*TAU/n,d=b+i*k,e=b+(i+1)%n*k
    for(let j=0;j<k;j++){
     const u=j*TAU/k,v=r+t*cos(u)
     this.pt(V(x+v*cos(a),y+t*sin(u),z+v*sin(a)),V(cos(u)*cos(a),sin(u),cos(u)*sin(a)),color,wind)
     this.quad(d+j,d+(j+1)%k,e+(j+1)%k,e+j)
    }
   }return this
  }
  // A soft folded leaf with a luminous tip and raised midrib, pointing along +Z at zero.
  leaf(x,y,z,a,length,width,rise,bow,color,wind=.08,fold=.27,steps=3){
   const start=this.size,ux=sin(a),uz=cos(a)
   for(let i=0;i<=steps;i++){
    const t=i/steps,f=Math.sin(t*PI),g=length*t
    for(let j=-1;j<=1;j++){
     const w=j*(.024+Math.pow(Math.max(f,0),.75))*width
     const p=V(x+g*ux+w*uz,y+rise*t+bow*f-Math.abs(w)*fold,z+g*uz-w*ux)
     const tilt=(rise+bow*PI*cos(t*PI))/Math.max(.01,length)
     const norm=V(-ux*tilt+uz*fold*j,1,-uz*tilt-ux*fold*j)
     const hue=typeof color==='function'?color(t,j):tint(color,(.7+.36*t+.09*f)*(j===0?1.1:j===1?.92:1))
     const id=this.pt(p,norm,hue,typeof wind==='function'?wind(t):wind*(.3+.7*t))
     if(i&&j>-1)this.quad(id-4,id-1,id,id-3)
    }
   }
   return this
  }
  // Faceted five-point relief facing the camera at a zero rotation.
  star(x,y,z,r,color='ffcc31',depth=r*.29,points=5){
   const n=points*2,inner=points===4?.33:.54
   for(let corner=0;corner<n;corner++){
    const a=corner*TAU/n,b=(corner+1)*TAU/n,rx=(corner%2?inner:1)*r,ry=(corner%2?1:inner)*r
    const p=V(x+sin(a)*rx,y+cos(a)*rx,z),q=V(x+sin(b)*ry,y+cos(b)*ry,z)
    for(let sign of [1,-1]){
     const c=V(x,y,z+sign*depth),nn=q.clone().sub(c).cross(p.clone().sub(c)).normalize().multiplyScalar(sign)
     const m=this.pt(c,nn,tint(color,1.15)),o=this.pt(p.clone(),nn,color),s=this.pt(q.clone(),nn,color)
     if(sign===1)this.tri(m,s,o);else this.tri(o,s,m)
    }
   }return this
  }
  mesh(){
   const g=new T.BufferGeometry()
   for(const [name,list,n] of [['position',this.pos,3],['normal',this.nor,3],['ink',this.ink,4]])g.setAttribute(name,new T.Float32BufferAttribute(list,n))
   g.setIndex(this.idx);g.computeBoundingSphere();return g
  }
 }
 const finish=Object.freeze({water:-.01,stream:-.02,foam:-.03,pane:-.04,light:-.05,prism:-.06,pearl:-.07,brass:-.08})
 return {Form,transform,V,tint,rgb,mix,finish}
})()
