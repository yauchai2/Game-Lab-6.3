'use strict'
// Keep navigation inside the scene. The livery of the bell court carries
// through the landscape as wind-blown leaves, never as a follower or HUD pin.
const Waywind=(()=>{
 const T=THREE
 let spray,target=null,fade=0,hot=false,time=0
 const dots=[]
 function scatter(w){
  const b=new Sculpt.Form(420)
  // A dark underside keeps the leaf readable on pale sand and snow.
  b.leaf(0,-.028,-.34,0,.73,.219,.13,.05,'aa5418',0,.27,6)
  b.leaf(0,0,-.33,0,.71,.202,.134,.065,(t,j)=>j===0?'fff7b4':j<0?'f79c10':'ffdd31',0,.27,6)
  b.rod([0,-.016,-.42],[0,.13,.07],.023,'914611',5,.009)
  const mesh=batch(w,b,'flowersFall',12)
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
 function paint(w,q,dt){
  if(!w?.data)return
  dots.length=0
  if(spray?.parent!==w.scene){spray=target=null;fade=0;hot=false}
  if(!spray&&!q)return
  spray??=scatter(w)
  if(!modal)time+=dt
  const moving=prefs.motion&&!modal
  if(q&&q.mode!=='gate')target=q
  else q=null
  fade=moving?bound(fade+dt*(q?5:-6),0,1):Number(!!q)
  spray.visible=!!(fade&&target)
  if(!spray.visible){hot=false;target=null;return}
  const p=target.origin,next=target.point
  const dx=next.x-p.x,dz=next.z-p.z,span=Math.hypot(dx,dz)||.01
  const x=dx/span,z=dz/span,angle=Math.atan2(x,z),len=Math.min(span,6.7)
  const quiet=!target.waiting&&!hot&&target.mode==='road'
  const n=Math.min(11,Math.max(3,Math.ceil(len*1.52)))
  const colors=spray.geometry.getAttribute('variety')
  const letter=target.mode==='letter'||target.site
  const start=Math.min(.95,len*.35)
  spray.count=0
  for(let i=0;i<n;i++){
   const u=(i/n+(moving?time*.49:.5/n))%1
   const crest=Math.sin(u*PI),r=start+(len-start)*u
   const t=moving?time*4:0
   const sideways=(.09+.12*crest)*Math.sin(r*3.5+t*.56+i)
   const xx=p.x+r*x+sideways*z,zz=p.z+r*z-sideways*x
   const h=.19+crest*(.45+.23*Math.sin(t+i*2.4))
   const size=fade*(.34+.66*crest)*(hot?1.43:quiet?.9:1.16)*Math.min(1,span)
   const m=Sculpt.transform(xx,w.data.height(xx,zz)+h,zz,angle+.22*Math.sin(i+t),-.07,.61*Math.sin(t+i),size)
   spray.setMatrixAt(i,m)
   colors.setXYZ(i,letter?.42:1.18,hot?1.43:1.12,letter?2.1:hot?1.48:1)
   spray.count++
   if(q&&fade>.22)dots.push(w.project(xx,zz,h))
  }
  spray.instanceMatrix.needsUpdate=colors.needsUpdate=true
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
 let mesh,points,zone,last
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
    width:organic?1+rand()*.13:1,v,phase:rand()*TAU,u:j/n})
  }
 }
 function frame(w){
  if(!leg.active||lab||trial||phase!=='fight'){
   if(mesh)mesh.visible=false
   last=null;return
  }
  const q=destination(),ch=journey.chapter
  if(zone!==q||last!==leg||mesh?.parent!==w.scene)layout(w,q)
  const age=elapsedFight-(leg.closedAt||0),motion=prefs.motion
  const t=motion?w.clock:0
  const tint=mesh.geometry.getAttribute('variety')
  let count=0
  for(const p of points){
   const dx=p.x-w.x,dz=p.z-w.z
   if(Math.abs(dx)>w.width*.61+2||Math.abs(dz)>w.width*.82+3)continue
   const k=motion?Atlas.smooth(clearing?(clearing-.17*p.u)/.46:(age-.26*p.u)/.45):1
   if(k<=0)continue
   const sway=Math.sin(t*2.8+p.a*13+p.phase*.32)
   const s=k*p.scale*(1+(ch===1?.26:ch===2?.055:0)*sway)
   const lift=ch===4?.044*(1+sway):0
   const rise=(1-k)*(ch===4?-1.27:ch===3?-.76:-.22)
   // Pack only visible instances. Keep the original colours when the camera pans.
   tint.setXYZ(count,p.v,ch===2?p.v*(1+.16*Math.sin(p.phase)):p.v,ch===0?p.v*.91:p.v)
   const pose=Sculpt.transform(p.x,p.y+rise+lift,p.z,p.a+p.turn,ch===1?-.18*sway:0,p.bend)
   mesh.setMatrixAt(count++,pose.scale(scale.set(p.width,s,1)))
  }
  tint.needsUpdate=true
  mesh.visible=!!count;mesh.count=count;mesh.instanceMatrix.needsUpdate=true
 }
 return {frame}
})()
