'use strict'
// Static flow field for wayfinding, a second field for a pack chasing the knight.
// Diagonal steps may never cut through a corner. Straight lines take precedence.
const Footpaths=(()=>{
 const Q=2,n=Atlas.W*Q+1,h=Atlas.D*Q+1,total=n*h
 const cell=(x,z)=>Atlas.clamp(Math.round(x*Q),0,n-1)+n*Atlas.clamp(Math.round(z*Q),0,h-1)
 const node=i=>({x:(i%n)/Q,z:(i/n|0)/Q})
 const nexts=[1,-1,n,-n,n+1,n-1,-n+1,-n-1]
 function network(s,d){
  const packed=new Uint8Array(total),canWalk=(x,z,r=.43)=>s.can(x,z,r)&&d.clear(x,z,r)
  let serial=0
  function rebuild(){
   for(let j=0;j<total;j++){
    const x=(j%n)/Q,z=(j/n|0)/Q
    // Cell centres are half a metre apart. Leave a half-step chord's
    // clearance at round posts so two clear endpoints cannot hide a snag.
    packed[j]=+(s.samples.land[Atlas.index(x,z)]<=-.472&&d.clear(x,z,.487))
   }
   serial++
  }
  rebuild()
  function closest(x,z){
   const at=cell(x,z)
   if(packed[at])return at
   for(let r=1;r<56;r++){
    let id=-1,dist=1e6
    for(let k=-r;k<=r;k++)for(let i of [at+k-n*r,at+k+n*r,at+k*n-r,at+k*n+r]){
     if(!packed[i])continue
     const u=node(i),w=(x-u.x)**2+(z-u.z)**2
     if(w<dist){id=i;dist=w}
    }
    if(id>=0)return id
   }
   return cell(s.zones[0].x,s.zones[0].z)
  }
  function direct(x,z,px,pz,r=.32){
   const dx=px-x,dz=pz-z,span=Math.max(Math.abs(dx),Math.abs(dz)),count=Math.ceil(span*3.1)
   // The coarse samples can span an entire corner near a bank. Check the
   // first few walking steps before committing to a distant waypoint.
   if(r>.4&&span>.08)for(let d=.075;d<Math.min(span,.31);d+=.075){
    if(!canWalk(x+d*dx/span,z+d*dz/span,r-.001))return false
   }
   for(let i=1;i<count;i++)if(!canWalk(x+i*dx/count,z+i*dz/count,r))return false
   return true
  }
  function field(safe=false){
   const queue=new Uint32Array(total),dist=new Int16Array(total),parent=new Int32Array(total),metres=new Float32Array(total)
   let count=0,c=0,end=-1,current=-1,ex=0,ez=0
   function find(x,z){
    const target=closest(x,z)
    ex=x;ez=z
    if(end===target&&current===serial)return
    end=target;current=serial
    count=1;c=0
    queue[0]=end;parent[end]=end;dist.fill(-1);dist[end]=0;metres[end]=0
   }
   // Grow this field only as far as the requested cell, preserving BFS order.
   function reach(i){
    while(c<count&&dist[i]<0){
     const k=queue[c++]
     for(let j=0;j<8;j++){
      const q=k+nexts[j]
      if(!packed[q]||dist[q]>=0)continue
      if(j>3&&(!packed[k+nexts[j%2]]||!packed[k+nexts[j>5?3:2]]))continue
      // A half-metre grid can straddle a notch in the bank. Both endpoints
      // fit, but the interpolated mid-point can still block a walking body.
      if(safe){
       const a=node(k),b=node(q)
       if(!canWalk((a.x+b.x)/2,(a.z+b.z)/2,.434))continue
      }
      parent[q]=k;queue[count++]=q;dist[q]=dist[k]+1
      metres[q]=metres[k]+(j<4?1:Math.SQRT2)/Q
     }
    }
   }
   function steer(x,z,limit=7){
    if(Math.hypot(x-ex,z-ez)<limit*1.5&&direct(x,z,ex,ez,.427))return {x:ex,z:ez}
    let i=closest(x,z),best=node(i)
    reach(i)
    if(dist[i]<0)return best
    for(let j=0;j<limit*Q&&i!==end;j++){
     i=parent[i]
     const p=node(i)
     // The walking capsule has a 0.427 m radius. Do not smooth its
     // route across a canal edge if only the centre line would fit.
     if(!direct(x,z,p.x,p.z,.427)&&(j>0||Math.hypot(best.x-x,best.z-z)>.16))break
     best=p
    }
    return best
   }
   function path(x,z){
    let i=closest(x,z)
    const p=[]
    reach(i)
    if(dist[i]<0)return p
    for(let j=0;i!==end&&j<total;j++){
     p.push(node(i));i=parent[i]
    }
    p.push(node(end));return p
   }
   function length(x,z){
    const i=closest(x,z)
    reach(i)
    return dist[i]<0?-1:metres[i]
   }
   // Resolve an isolated ledge only when leaving combat. Prefer a short
   // step with line of sight over a closer point across a rock.
   function landing(x,z){
    const k=closest(x,z)
    reach(k)
    const here=node(k)
    if(dist[k]>=0&&canWalk(x,z,.425)&&direct(x,z,here.x,here.z,.427))return {x,z}
    let point=null,score=Infinity
    for(let ring=0;ring<=20&&score>(ring-.75)/Q;ring++){
     const consider=i=>{
      if(!packed[i])return
      reach(i)
      if(dist[i]<0)return
      const p=node(i),r=Math.hypot(x-p.x,z-p.z)
      if(r>=score)return
      const cost=r+(direct(x,z,p.x,p.z,.423)?0:2)
      if(cost<score){score=cost;point=p}
     }
     const id=cell(x,z)
     if(!ring)consider(id)
     else for(let j=-ring;j<ring;j++){
      consider(id+j-n*ring);consider(id-j+n*ring)
      consider(id-ring-j*n);consider(id+ring+j*n)
     }
    }
    return point||here
   }
   return {find,steer,path,length,landing}
  }
  function push(x,z,r=.415){
   let p=s.snap(x,z,r)
   for(let j=0;j<4;j++){
    let move=false
    for(let o of d.nearby(p.x,p.z)){
     if(o.prop?.broken)continue
     let dx=p.x-o.x,dz=p.z-o.z,d2=dx*dx+dz*dz
     if(d2<(o.r+r)**2){
      move=true
      if(d2<1e-8){dx=1;dz=0;d2=1}
      const k=(r+o.r+.002)/Math.sqrt(d2)
      p.x=o.x+dx*k;p.z=o.z+dz*k
     }
    }
    if(!move||canWalk(p.x,p.z,r-.005))break
    p=s.snap(p.x,p.z,r)
   }
   if(!canWalk(p.x,p.z,.25))p=node(closest(p.x,p.z))
   return p
  }
  // Keep small steps local. Projection at a concave bank can otherwise snap
  // to a different side of the rock. Prefer a legal tangential slide.
  function slide(x,z,dx,dz,r=.427){
   const len=Math.hypot(dx,dz)
   if(!canWalk(x,z,r-.017))return push(x+dx,z+dz,r)
   const trial=push(x+dx,z+dz,r)
   const max=len+.027
   if(Math.hypot(trial.x-x,trial.z-z)<=max&&canWalk(trial.x,trial.z,r-.012))return trial
   const tries=dx*dx>dz*dz?[[dx,0],[0,dz]]:[[0,dz],[dx,0]]
   for(const [u,v] of tries)if((u||v)&&canWalk(x+u,z+v,r-.007))return {x:x+u,z:z+v}
   // At a sloped edge neither individual axis need be legal. Look for a
   // short tangential step with positive progress and the same capsule size.
   if(len>.0001)for(const angle of [.44,.78,1.08,1.33]){
    const c=Math.cos(angle),s=Math.sin(angle)
    for(const k of [s,-s]){
     const u=x+dx*c-dz*k,v=z+dz*c+dx*k
     if(canWalk(u,v,r)&&direct(x,z,u,v,r))return {x:u,z:v}
    }
   }
   return {x,z}
  }
  return {packed,field,nearest:closest,canWalk,direct,push,slide,rebuild,hunt:field(),way:field(true)}
 }
 return {network,node,cell,Q,n,h}
})()
if(typeof module!=='undefined'&&module.exports)module.exports=Footpaths
