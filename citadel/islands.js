'use strict'
// The same placement list drives instancing, obstacle queries, the plan and the Blender survey.
function islandDressing(Atlas){
 const {cos,sin,PI:pi}=Math,TAU=pi*2
 const {Q,N,H,smooth,noise,index,clamp}=Atlas
 function build(s){
  const map=s.book,ch=s.chapter,seed=map.seed,random=Atlas.rng(seed)
  const value=(a,b)=>a+random()*(b-a),int=(a,b)=>Math.floor(value(a,b))
  const sample=(k,x,z)=>s.samples[k][index(x,z)]
  const batches={},obstacles=[],dressing=[],trinkets=[],sparks=[],banners=[],ponds=[],ambience=[],trail=[],dapple=new Uint8Array(N*H*4)
  const cells=new Map(),camp=s.zones[0],direction=s.routes[0].at(.21)
  const west=direction.x<camp.x?-1:1
  const [ax,az,dx,dz,cx,cz]=[
   [-4.97,-2.38,4.4,-4.49,5.26,3.05],
   [-4.56,-3.41,4.61,-5.46,5.56,2.37],
   [4.57,-2.59,-5.3,-5.57,-5.52,2.44],
   [4.97,-3.21,-6.63,-3.45,-4.4,4.02],
   [4.64,-2.69,-3.64,-5.04,-5.57,2.92]
  ][ch]
  const sites=[[ax,az],[dx,dz],[cx,cz]].map(([x,z])=>({x:x+camp.x,z:z+camp.z}))
  function put(key,x,z,a=0,sx=1,sy=sx,sz=sx,y=s.height(x,z),tilt=0,roll=0,flag=0){
   const row={key,x,z,y,a,sx,sy,sz,tilt,roll,flag}
   ;(batches[key]??=[]).push(row)
   return row
  }
  function ink(x,z,r,f,slot=0){
   const rr=r*Q,u=x*Q,v=z*Q
   for(let j=Math.max(0,Math.floor(v-rr));j<Math.min(H,Math.ceil(v+rr));j++){
    for(let i=Math.max(0,Math.floor(u-rr));i<Math.min(N,Math.ceil(u+rr));i++){
     const w=1-((i-u)*(i-u)+(j-v)*(j-v))/(rr*rr)
     if(w>0){
      const k=(j*N+i)*4+slot
      dapple[k]=Math.min(255,dapple[k]+Math.round(255*w*w*f))
     }
    }
   }
  }
  function solid(x,z,r,tag='ruins',prop=null){
   const ob={x,z,r,tag,prop}
   obstacles.push(ob)
   for(let j=Math.floor((z-r-1.4)/4);j<=Math.floor((z+r+1.4)/4);j++)for(let i=Math.floor((x-r-1.4)/4);i<=Math.floor((x+r+1.4)/4);i++){
    const k=i+j*64
    if(!cells.has(k))cells.set(k,[])
    cells.get(k).push(ob)
   }
   ink(x,z,r*1.62,.84);ink(x,z,r*3.3,.22)
   return ob
  }
  const empty=[]
  const nearby=(x,z)=>cells.get(Math.floor(x/4)+Math.floor(z/4)*64)||empty
  const clear=(x,z,r)=>!nearby(x,z).some(o=>!o.prop?.broken&&(o.x-x)**2+(o.z-z)**2<(r+o.r)**2)
  function ruin(key,x,z,a=0,k=1){
   const y=sample('ground',x,z)
   const p=put(key,x,z,a,k,k,k,y-.11)
   if(key==='arch'){
    for(let sign of [-1,1])solid(x+2.31*sign*k*cos(a),z-2.31*sign*k*sin(a),k*.77)
   }else if(key==='lowwall'||key==='wall'){
    for(let j of [-1,0,1])solid(x+j*k*cos(a),z-j*k*sin(a),.53*k)
   }else solid(x,z,(key==='flag'?.18:key==='sign'?.22:key==='crystal'?.68:.798)*k)
   return p
  }
  function loot(key,x,z,a=0,k=1,from=0,kind=''){
   const p=put(key,x,z,a,k),id=trinkets.length
   const item={id,key,x,z,a,k,p,broken:false,from,kind}
   trinkets.push(item)
   if(key==='chest'){
    item.lid=put('lid',x,z,a,k)
    item.lid.spin='hinge'
    item.lid.opened=null
    item.sunkey=put('sunkey',x,z,a,k)
    item.sunkey.spin='unlock'
    item.sunkey.hidden=true
    item.sunkey.flight=null
   }
   solid(x,z,(key==='pot'?.45:key==='crate'?.67:.82)*k,key,key==='chest'?null:item)
   return item
  }
  function low(x,z,k=.95){
   const y=sample('ground',x,z)
   put('bush'+int(0,3),x,z,value(0,TAU),k,k,k,y-.08)
   ink(x,z,1.3*k,.65)
  }
  function tree(x,z,k=1,variant=int(0,3),specimen=false){
   const y=sample('ground',x,z)
   if(z>camp.z+4&&Math.abs(x-camp.x)<8.1&&z<camp.z+16.5){
    if(z>camp.z+9.2&&z<camp.z+13.6&&Math.abs(x-camp.x)<5.6){low(x,z,k);return}
    k*=.72
   }
   if(z>A.z-1&&z<camp.z+2&&Math.abs(x-A.x)<3.17){low(x,z,.84);return}
   put('tree'+variant,x,z,value(0,TAU),k,k,k,y-.12)
   ink(x,z,3.36*k,.49);ink(x,z,1.85*k,.56)
   if(s.space(x,z)<1.6||specimen)solid(x,z,.58*k,'tree')
   dressing.push({x,z,r:k*2.3,kind:'tree'})
   if(random()<.67)low(x+.72,z+.36,k*.94)
   if(random()<.49)ambience.push({x,z,y:y+3.2*k,k:random()})
  }
  function stones(x,z,r,n=5){
   for(let j=0;j<n;j++){
    const a=value(0,TAU),w=value(.24,1)*r,xx=x+cos(a)*w,zz=z+sin(a)*w,k=value(.17,.43)*r
    put('rock'+int(1,4),xx,zz,a,k,k*.47,k*.71,sample('ground',xx,zz)-.075)
    ink(xx,zz,k*1.34,.68)
   }
  }
  // Anchor the first view to a stone arch, flower-lined path and a provision cart.
  const A=sites[0],B=sites[1],C=sites[2],ang=west*[.53,.33,.41,.31,.48][ch]
  ruin('arch',A.x,A.z,ang,[.92,.92,.88,.88,.87][ch])
  for(let j=0;j<4;j++){
   const d=.34+j*.44
   const x=A.x+sin(ang)*d,z=A.z+cos(ang)*d
   for(let t of [-1,0,1])put(ch===1?'plank':'trim',x+t*1.05*cos(ang),z-t*1.05*sin(ang),ang,1.053,.32+j*.034,.52,s.height(A.x,A.z)+.119-j*.091)
  }
  ruin('lowwall',A.x-2.9*west,A.z+2.43,.88*west,.93)
  ruin('ruin',A.x+2.43*west,A.z-2.4,.34*west,.89)
  ruin('wall',A.x+4.31*west,A.z-3.85,ang*.89,.92)
  ruin('pillar',C.x+2.55*west,C.z+3.38,ang-.25,.73)
  ruin('lowwall',C.x+1.48*west,C.z+4.59,ang,.91)
  for(let j=0;j<6;j++){
   const x=camp.x-(1+j*1.64)*west,z=camp.z+.98+j*1.19
   ink(x,z,2.71,.83,1)
   put('paver',x+value(-1,1),z+value(-.6,.6),ang+.11,.63,.66,.61,s.height(x,z)-.012)
  }
  for(let [dx,dz,k] of [[-9,1,.97],[-7,-6,1.36],[-4,-8,1.19],[0,-8.6,1],[4,-9.8,1.2],[-10,-2,1.13],[-11,7,.72],[11,8,.89],[9,-7.66,.78],[8,12,.79],[-6,13,.77]]){
   const x=camp.x+dx*west,z=camp.z+dz
   if(sample('water',x,z)>.5&&sample('track',x,z)>1.2)tree(x,z,k)
  }
  for(const [dx,dz] of [[-8,.3],[-6,-.68],[-2.62,-4.9],[-1.38,-5.96],[3,-6.8],[7.8,-3],[9,1.8],[5.7,6.13],[-7.8,6.5],[-1.34,8]]){
   const x=camp.x+dx*west,z=camp.z+dz
   if(sample('water',x,z)>.21&&sample('track',x,z)>1.34)low(x,z,value(.9,1.41))
  }
  for(let i=0;i<2;i++)loot(i?'pot':'crate',C.x+(i?1.11:2.11)*west,C.z+(i?1.45:1.2),.27+i,.86)
  for(let i=0;i<3;i++){
   const u=west*(1.58+i*.89)
   loot('pot',camp.x-u,camp.z-1.91-(i===1?.76:1.57)+value(-.12,.14),.21,.73+i*.068)
  }
  for(let j=0;j<4;j++)ink(camp.x+j*.84*west,camp.z-j*.43,2.1,.48,1)
  // Physical bridges have a centreline grade and gentle crown shared by navigation.
  for(const br of s.bridges){
   const vx=cos(br.a),vz=sin(br.a),L=br.length,w=br.w,stone=br.style!=='timber'
   const at=(t,d)=>[br.start.x+vx*t*L-vz*d,br.start.z+vz*t*L+vx*d]
   const y=t=>br.start.h+t*br.delta+.17*sin(pi*t)
   const n=Math.ceil(L/(stone?1.07:.52))
   for(let j=0;j<n;j++){
    const t=(j+.5)/n,[x,z]=at(t,0),h=y(t)
    const pitch=Math.atan((br.delta+.17*pi*cos(pi*t))/L)
    if(stone){
     for(let r=0;r<3;r++){
      const [px,pz]=at(t,(r-1)*w/3)
      put((r+j)%3===2?'trim':'block',px,pz,-br.a,L/n+.012,.34,w/3-.012,h-.173,0,pitch)
     }
    }else put(j%4===1?'beam':'plank',x,z,-br.a,L/n-.018,.16,w+value(-.11,.11),h-.076,0,pitch)
   }
   for(const end of [0,1]){
    const [x,z]=at(end+(end?1:-1)*.292/L,0),h=y(end)
    put(stone?'threshold':'bridgeEnd',x,z,-br.a,.626,.34,w+.067,h-.125,0,end?.069:-.069)
    const [mx,mz]=at(end+(end?-.44:.44)/L,0)
    put(stone?'block':'beam',mx,mz,-br.a,.998,.65,w-.139,h-.504,0,Math.atan(br.delta/L))
   }
   const count=Math.ceil(L/2.57)
   for(const side of [-1,1]){
    for(let j=0;j<=count;j++){
     const t=j/count,[x,z]=at(t,(w*.5-.145)*side),h=y(t)
     if(stone){
      put('block',x,z,-br.a,.61,2.84,.64,h-.45)
      put('trim',x,z,-br.a,.79,.24,.78,h+1.04)
      if(br.style==='sky'){
       put('gold',x,z,-br.a,.774,.264,.765,h+.845)
       put('gold',x,z,-br.a,.716,.199,.72,h-1.82)
       if(j&&j<count)put('pendant',x,z,-br.a,.79,1,.79,h-1.84)
      }
     }else{
      put('rod',x,z,-br.a,.34,2.95,.34,h-.48)
      put('wrap',x,z,-br.a,.38,.24,.38,h+.77)
     }
     if(j<count){
      const mid=(j+.5)/count,[u,v]=at(mid,(w*.5-.145)*side),pitch=Math.atan((y((j+1)/count)-h)*count/L)
      put(stone?'block':'beam',u,v,-br.a,L/count+.08,stone?.61:.123,stone?.31:.15,y(mid)+(stone?.31:.76),0,pitch)
      put(stone?'trim':'beam',u,v,-br.a,L/count+.23,stone?.28:.41,stone?.42:.29,y(mid)-.31,0,pitch)
     }
    }
   }
  }
  for(const a of s.steps){
   const count=Math.ceil(a.length/.53)
   for(let i=0;i<count;i++){
    const d=((i+.5)/count-.5)*a.length
    const x=a.x+cos(a.a)*d,z=a.z+sin(a.a)*d
    for(let j of [-1,0,1])put('trim',x-j*sin(a.a)*a.w/3,z+j*cos(a.a)*a.w/3,-a.a,a.length/count+.016,.32,a.w/3-.028,s.height(x,z)-.102)
   }
  }
  // Major silhouettes hug the north sides of the clearings. A low arc of
  // stone sprigs along the south edge leaves the centre open to aim and roll.
  for(const v of s.zones.slice(1)){
   const {x,z,r,i,boss}=v
   const feature=(key,u,d,a=0,k=1)=>{
    const xx=x+u,zz=z+d
    if(sample('water',xx,zz)<.14||s.bridges.some(b=>Math.hypot(xx-b.x,zz-b.z)<b.length*.51))return
    if(sample('track',xx,zz)<.22&&key!=='arch')return
    return ruin(key,xx,zz,a,k)
   }
   if(boss){
    const a=i===4?-.11:i===8?.22:0,side=i===12?1.5:1.18
    if(i===8&&ch===0){
     tree(x+1.65,z-r*.68,2.24,1,true)
     for(let j of [-1,1])tree(x+j*4.47,z-r*.79,1.36,2,true)
    }else if(i===12&&ch!==0||ch===2){}else feature('arch',0,-r*.69,a,side)
    for(let side of [-1,1])for(let j=0;j<3;j++){
     const q=(j+1)*.41
     feature(j===1?'spire':'pillar',side*r*.786*sin(q),-r*.735*cos(q),-a+side*.18,1.28-j*.15)
    }
    for(let j=0;j<32;j++){
     const a=j*TAU/32,xx=x+cos(a)*r*.576,zz=z+sin(a)*r*.576
     if(ch===0&&j%8===0)put('paver',x+(xx-x)*1.117,z+(zz-z)*1.117,pi/2-a,.83,.85,.68,s.height(xx,zz)-.053)
    }
    for(let j of [-1,1])feature('flag',j*r*.432,-r*.57,j*-.1,1.2)
   }else if(i===1&&ch===0){
    feature('arch',-.64,-r*.53,-.36,.91)
    feature('wall',-4,-r*.6,-.36,.93)
    feature('pillar',3.48,-r*.48,-.35,.84)
   }else if(i===5&&ch===0){
    for(let j=0;j<15;j++){
     const xx=x+value(-r*.81,r*.81),zz=z-r*value(.53,.87)
     if(sample('track',xx,zz)>.89&&clear(xx,zz,.68)){
      const k=value(.68,2.13)
      put('cap'+int(0,3),xx,zz,value(0,TAU),k);solid(xx,zz,.38*k,'tree')
     }
    }
   }else if(i===9&&ch===0){
    feature('ruin',6,-7,.4)
   }else if(ch===0&&![2,3,5,9].includes(i)||ch===3&&[1,5,9,10].includes(i)||ch===4&&[1,3,5,9].includes(i)){
    for(let j=-2;j<=2;j++)feature(j%2?(i===7?'spire':'wall'):(i===10?'ruin':'pillar'),j*2.64,-r*.68+Math.abs(j)*.85,j*.12,value(.63,1.04))
   }
   // Pairs of breakables on the edge, never on the primary run line.
   for(let j=0;j<5;j++){
    const a=i*1.64+Math.floor(j/2)*2.12+j*.119
    const xx=x+cos(a)*r*.664,zz=z+sin(a)*r*.664
    if(clear(xx,zz,.93)&&sample('track',xx,zz)>1&&sample('water',xx,zz)>.51)loot(j%3===1?'crate':'pot',xx,zz,-a,value(.77,1.09),i)
   }
   for(let j=0;j<28;j++){
    const a=j*.92,d=value(.74,.99)*r,xx=x+cos(a)*d,zz=z+sin(a)*d
    if(sample('track',xx,zz)>1.5&&sample('water',xx,zz)>.8&&clear(xx,zz,.91)){
     if(j%4===0)stones(xx,zz,1.5)
     if(j%3===0)low(xx,zz,value(.67,1.29))
     if(j%5===0&&zz<z-.31*r)tree(xx,zz,value(.71,1.21))
    }
   }
  }
  for(const sh of s.shrines){
   const {x,z,from,kind}=sh
   const n=(sh.i+ch)%2
   for(let side of [-1,1])ruin(n?'ruin':'pillar',x+side*2.56,z-2.62,side*.33,n?.92:.77)
   if(kind==='chest')loot('chest',x,z-1.55,-.27,1,from,kind)
   else if(kind==='ward')ruin('crystal',x,z-2.11,.22,.93)
   else if(kind==='spring')low(x-1.8,z-1.72,1.09)
   sparks.push({x,z,y:s.height(x,z)+.83,kind})
  }
  for(const path of s.routes){
   if(!path.side){
    const p=path.at(.22),x=p.x+sin(p.a)*3.37,z=p.z-cos(p.a)*3.37
    if(path.from>0&&clear(x,z,.54)&&sample('water',x,z)>.57)ruin('sign',x,z,-p.a,.92)
   }
   for(let i=0;i<path.length;i+=value(.5,1.53)){
    const p=path.at(i/path.length),d=(random()<.5?1:-1)*value(path.side?.65:1.44,path.side?1.74:3.37)
    const x=p.x+sin(p.a)*d,z=p.z-cos(p.a)*d
    if(sample('deck',x,z)>-80||sample('stone',x,z)<.56||sample('water',x,z)<.23)continue
    if(random()<.38)stones(x,z,value(.31,.75),int(2,5))
    else if(random()<.31)put('paver',x,z,pi*.5-p.a+value(-.23,.23),value(.38,.99),.66,value(.32,.96),s.height(x,z)-.021)
   }
  }

  ornaments(s,{put,solid,clear,ink,tree,low,stones,ruin,loot,sites,sample})
  // Outward dry slopes, river ledges, coastal boulders and the floating
  // islands' undercuts. Group by habitat rather than scattering a uniform lawn.
  for(let iz=0;iz<180;iz+=2.37)for(let ix=0;ix<200;ix+=2.37){
   const x=ix+value(-.72,.72),z=iz+value(-.72,.72)
   const i=index(x,z),{land,water,ground}=s.samples
   const gap=land[i],bank=water[i],y=ground[i]
   if(gap>19||gap<.51||!clear(x,z,.83))continue
   const m=noise(x*.23,z*.23)
   if(map.abyss&&gap>.52){
    if(gap<1.31&&y>s.height(x,z)-3.27&&s.samples.deck[i]<-80){
     const q=value(1.53,2.23)
     put('rock1',x,z,value(0,TAU),1.18,q,.97,s.height(x,z)-q-1.19)
    }
    continue
   }
   if(bank<.48){
    if(!map.abyss&&bank>-1.8&&random()<.77){
     const k=value(.46,1.53)
     put('rock'+int(0,4),x,z,value(0,TAU),k,k*.82,k*.86,s.samples.waveY[i]-.57+value(-.18,.23))
    }
    continue
   }
   if(random()<.41+.22*m&&gap>1.7&&bank>1.21)tree(x,z,value(.65,1.22))
   else if(gap<3.1&&random()<.6)low(x,z,value(.8,1.78))
   else if(random()<.61){
    const k=value(.8,2.26)
    put('rock'+int(0,4),x,z,value(0,TAU),k,k*value(.63,1.23),k,y-.33)
    ink(x,z,k*1.44,.72)
   }
  }
  // A broken stone seam sits at the actual intersection of the river and bank.
  if(!map.abyss){
   const bankRnd=Atlas.rng(seed+1778)
   for(let iz=1;iz<180;iz+=1.08)for(let ix=1;ix<200;ix+=1.06){
    const x=ix+.61*bankRnd(),z=iz+.61*bankRnd(),i=index(x,z),{ground,water,waveY,deck,pool,land}=s.samples
    if(water[i]<-.96||water[i]>1.32||pool[i]<1.11||deck[i]>-89||land[i]<.15)continue
    if(map.sea&&noise(x*.24,z*.24)<.27){
     if(water[i]>.34&&bankRnd()>.21)continue
     const rr=1.13+bankRnd()*.67,t=Math.max(.64,Math.min(4,s.height(x,z)-waveY[i]))
     put('rock1',x,z,bankRnd()*TAU,rr,t*1.02,rr*.84,waveY[i]-.17);continue
    }
    const scale=(.47+.62*bankRnd())*(map.sea?.91:1.16)
    const h=Math.max(.4,s.height(x,z)-waveY[i]),t=Math.max(.64,Math.min(4.11,h*(map.sea?1.14:.87)))
    const k=bankRnd()<.54?1:bankRnd()<.43?2:3
    put('rock'+k,x,z,bankRnd()*TAU,scale,t*(.64+.37*bankRnd()),scale*.73,waveY[i]-.14-t*.084)
    if(water[i]>.51&&bankRnd()>.51)put('sprout',x,z,bankRnd()*TAU,.81,.74,.81,waveY[i]+t*.6)
   }
  }
  for(let j=0;j<111000;j++){
   const x=value(1,199),z=value(1,179),i=index(x,z),{ground,water,land,track,deck,stone}=s.samples
   const bank=water[i],gap=land[i],y=ground[i],d=track[i]+.28*noise(2*x,2*z)
   if(d<-.43||Math.abs(y-sample('ground',x+.23,z))>.141||Math.abs(y-sample('ground',x,z+.23))>.14||gap>7.2||deck[i]>-80||bank<.26||stone[i]<-.15||dapple[4*i+1]>70||dapple[4*i]>179)continue
   const density=noise(x*.72,z*.72)
   const mid=gap<-6,coast=bank<1.07
   if(mid&&d>2.7&&random()>.49+density*.26)continue
   let k=value(.58,1.22),angle=value(0,TAU),key,kind=random()
   if((gap>-3.12||coast||density>.44)&&kind<.061){
    if(d<.38)continue
    key=random()<.41?'fern':'sprout'
    k*=gap< -1.31?.66:.98
    ink(x,z,.77*k,.34)
   }else if(kind<.214&&density>-.19&&ch!==3||ch===3&&kind<.046){
    const f=noise(x*.43+4.6,z*.43)
    key='flowers'+(f>.52?3:f>.1?0:f>-.27?1:2)
    if(mid)k*=.82
    if(d>.44&&key!=='flowers3'&&random()<.13){
     ponds.push({x,z,y,k:value(0,TAU)})
    }
   }else if(kind>.967&&gap>-3.81&&d>.64){
    key=ch===1?'hibiscus':ch===3||ch===4?'sprout':'cap'+int(0,3);k*=ch===2?.59:ch===1?.49:ch===3||ch===4?.91:.29
   }else{
    key='grass'+(gap>-1.67&&random()<.42?1:j%2===1?0:2)
    k*=.97+.18*density
   }
   put(key,x,z,angle,k,k,k,y-.018)
  }
  for(const w of map.falls){
   const [x,z,h]=w
   for(let side of [-1,1]){
    for(let i=0;i<5;i++)put('rock'+int(0,4),x+side*(3.3+i*1.12),z+value(-1.7,1.6),value(0,TAU),value(1.67,2.45),value(3,h+1),2.21,sample('waveY',x,z)-.63)
   }
  }
  for(const p of s.bridges)for(let side of [-1,1]){
   const a=p.start.x-sin(p.a)*side*(p.w*.5+.34),z=p.start.z+cos(p.a)*side*(p.w*.5+.34)
   low(a,z,.93)
  }
  if(!map.abyss&&!map.sea){
   const exterior=Atlas.rng(seed+41)
   for(let j=-28;j<209;j+=2.93)for(let i=-28;i<229;i+=2.93){
    if(i>=0&&i<200&&j>=0&&j<180)continue
    const x=i+exterior()*1.8,z=j+exterior()*1.8
    const a=Atlas.margin(s,x,z)
    if(a.water<.39)continue
    const k=.71+exterior()*.61
    const key=exterior()<.69?'tree'+Math.floor(3*exterior()):'rock1'
    put(key,x,z,exterior()*TAU,k,k,k,a.ground-.37)
   }
  }
  if(map.abyss){
   for(const key of Object.keys(batches)){
    if(!/^(grass|sprout|flowers|bush|fern|rock|paver|tree)/.test(key))continue
    batches[key]=batches[key].filter(p=>p.y>s.height(p.x,p.z)-.58||key==='rock1'&&p.sy>1.3&&p.y+1.2*p.sy>s.height(p.x,p.z)-1.25)
   }
  }
  return {batches,obstacles,dressing,trinkets,sites,sparks,ponds,ambience,dapple,nearby,clear,west,ink,put,ruin,solid}
 }
 // Authored vista slots keep the centre of each open field free, including
 // the standing area for a second enemy squad. All offsets are in map metres.
 function ornaments(s,kit){
  const {put,solid,clear,ink,tree,low,stones,ruin,loot,sites,sample}=kit
  const ch=s.chapter,random=Atlas.rng(s.book.seed*19),zone=i=>s.zones[i]
  const water=(x,z)=>sample('water',x,z),ground=(x,z)=>sample('ground',x,z),tide=(x,z)=>sample('waveY',x,z)
  function build(i,key,dx,dz,k=1,a=0,r=1,h=0){
   const t=zone(i),b=r*k
   for(let off of [0,.9,-.9,1.9,-1.9,3.3,-3.3,5,-5,7.8,-7.8,10.4,-10.4]){
    const x=t.x+dx+off,z=t.z+dz
    if(sample('track',x,z)<b*.86||water(x,z)<b*.69||!clear(x,z,b))continue
    if(Math.hypot(x-t.x,z-t.z)<Math.min(7,t.r*.48)+b&&i!==0)continue
    const q=put(key,x,z,a,k,k,k,ground(x,z)+h-.083)
    if(b>.03)solid(x,z,b,key)
    ink(x,z,Math.max(.35,b*1.46),.48);return q
   }
  }
  function waterProp(i,key,dx,dz,k,a,type,h=0){
   const t=zone(i),x=t.x+dx,z=t.z+dz
   if(water(x,z)>-1.23||sample('deck',x,z)>-90)return
   const p=put(key,x,z,a,k,k,k,tide(x,z)+h)
   p.spin=type;p.seed=random()*TAU
   return p
  }
  function perch(parent,key,x,y,z,spin,k=1){
   if(!parent)return
   const a=parent.a,v=parent.sx,x1=parent.x+v*(cos(a)*x+sin(a)*z),z1=parent.z+v*(cos(a)*z-sin(a)*x)
   const u=k*v
   const p=put(key,x1,z1,a,u,u,u,parent.y+y*v);p.spin=spin;p.seed=.52
  }
  if(ch===0){
   const q=build(2,'landmarkMill',-4.65,-11.54,.97,.38,2.27)
   perch(q,'sails',0,5.12,2.92,'mill')
   const v=build(6,'landmarkMill',6.42,-10.61,.76,-.41,2.29)
   perch(v,'sails',0,5.12,2.91,'mill')
   build(7,'landmarkWell',-5,-6.4,.99,.32,1.56)
   build(10,'landmarkWell',4,-8.11,1.09,-.24,1.5)
   build(1,'landmarkWell',-8.12,-4.38,.72,.55,1.52)
   for(let i of [2,3,6]){
    for(let z of [-1,1])for(let j=0;j<3;j++){
     const v=zone(i),x=v.x+z*(8.5+j*1.34),y=v.z-5+3*j
     if(sample('track',x,y)>1.55&&water(x,y)>1.12&&clear(x,y,1.68))tree(x,y,.7+random()*.31,2,true)
     build(i,'basket',x-v.x+.94,y-v.z+.91,.64+.26*random(),.57,.556)
    }
    for(let j=0;j<3;j++)build(i,'vineFence',-4.11+j*2.8,-zone(i).r*.68,.87,.065,1.195)
   }
   build(0,'basket',3.13,4.31,.72,.21,.54)
   const b=s.bridges[0]
   const x=b.x+sin(b.a)*(b.w*.53+1.22),z=b.z-cos(b.a)*(b.w*.53+1.22)
   const w=put('wheel',x,z,-b.a+.28,.93,.93,.93,tide(x,z)+1.756)
   w.spin='wheel';w.seed=.14
   for(let j of [-1,1]){
    const u=x+sin(w.a)*j*1.13,v=z+cos(w.a)*j*1.13
    put('beam',u,v,w.a,.47,3.36,.51,w.y-1.156)
    put('wrap',u,v,w.a,.65,.13,.69,w.y+.38)
   }
  }else if(ch===1){
   for(let i of [4,11])build(i,'landmarkTower',i===4?-5:3.2,i===4?-11.6:-8.57,i===4?.86:.624,i===4?.45:-.3,2.13)
   for(let i of [2,5,7,10]){const p=build(i,'landmarkWreck',i===7?-4.11:4.53,i===5?-7:-8,i===7?1.56:.87,-.31+i*.16,1.94,-.58);if(p)p.roll=-.24}
   for(let i of [0,1,2,4,5,7,9,10]){
    const d=zone(i)
    for(let j=0;j<22;j++){
     const a=TAU*j/22,dz=d.r*(.8+random()*.35)*sin(a),dx=d.r*(.8+random()*.35)*cos(a),x=d.x+dx,z=d.z+dz
     if(water(x,z)<-.54&&water(x,z)>-4&&sample('deck',x,z)<-80){
      const u=.89+random()*.58
      put(j%2?'reef':'coral',x,z,a,u,u,u,tide(x,z)-.54)
     }else if(water(x,z)>.42&&sample('track',x,z)>1){
      const k=.68+random()*.58
      put(j%3?'hibiscus':'shell',x,z,a,k,k,k,ground(x,z)-.123)
      ink(x,z,k*.87,.42)
     }
    }
    for(let [x,z] of [[-8.3,-2.42],[-3.85,6.79],[7.37,4.83],[2.62,-7.93]])build(i,'hibiscus',x,z,1,-.1,0)
    for(let j=0;j<12;j++){
     const t=random()*TAU,r=d.r*(.48+.46*random()),x=d.x+r*cos(t),z=d.z+r*sin(t)
     if(water(x,z)>0&&clear(x,z,.34))put('driftstar',x,z,t,.46+random()*.58)
    }
   }
   for(let i of [0,1,2,3,4,5,7,8,9,10,11,12]){
    const v=zone(i)
    for(const [dx,dz] of [[-v.r-3,-4],[v.r+3,-4],[-7,-v.r-1.4],[7,-v.r-1.51]]){
     if(waterProp(i,'landmarkBoat',dx,dz,.72+random()*.441,-.48+random(),'boat',-.53))break
    }
   }
   for(let i of [1,3,6,9,10,12]){
    build(i,'shell',0,-8.72,i===12?2.27:1.42,.12,1.19)
    for(let j of [-1,1])build(i,'coral',j*4.4,-8.23,1.53,j*.38,.72)
   }
  }else if(ch===2){
   for(const i of [1,3,6,9,10]){
    build(i,'landmarkHome',i===1?-3.56:5.73,i===1?-9.67:-8.76,i===1?.83:1,i===1?.24:-.54,2.26)
    build(i,'wall',-7.71,-5.46,.98,.36,1.28)
   }
   for(const i of [2,4,5,8,10,12])build(i,'landmarkMother',0,-zone(i).r*.72,i===12?1.43:.984,.53,1.65)
   for(const i of [1,2,3,5,7,8,11,12]){
    for(let side of [-1,1])build(i,'landmarkCocoon',side*(i===8?10.35:8.27),i===8?-8.54:-6.31,i===8?1.13:.74,side*-.21,1.71)
   }
  }else if(ch===3){
   build(0,'snowman',-1.58,-4.06,.86,.36,.72)
   for(const i of [1,2,5,6,7,10,12]){
    build(i,'landmarkLodge',i===1?-5.5:4.5,-zone(i).r*.68,.92,i===1?.21:-.37,2.76)
    if(i===6)build(i,'landmarkLodge',-6.14,-9.21,.99,.36,2.79)
    build(i,'snowman',-7.42,-3.65,.92,.61,.736)
   }
   for(const i of [2,3,4,7,8,9,11,12]){
    for(let side of [-1,1])build(i,'landmarkIce',side*6.9,-zone(i).r*.69,i===9?2.21:1.26,-.27,1.7)
   }
  }else{
   for(let i of [1,4,6,8,9,12]){
    const v=zone(i)
    const p=build(i,'landmarkPalace',i%2?-2:0,-v.r*.768,i===12?1.29:.86,i%2?.293:0,3.21)
    if(p)perch(p,'landmarkOrrery',0,7.62,-1.18,'orbit',1.54)
   }
   for(let i of [2,3,5,6,7,8,10,11,12]){
    build(i,'landmarkWing',-6.59,-7.12,.84,.5,1.4)
    build(i,'landmarkWing',6.66,-7.12,.84,-.51,1.4)
    if(i===10||i===5){
     const p=build(i,'landmarkOrrery',0,-10.87,1.58,.44,0,4.22)
     if(p){p.spin='orbit';p.seed=.16}
    }
   }
   for(let j=0;j<372;j++){
    const x=random()*200,z=random()*180,g=s.space(x,z)
    if(g<5.8)continue
    const l=.61+random()*.61
    const p=put('landmarkIsle',x,z,random()*TAU,l,l,l,s.height(x,z)-5.11-random()*5)
    p.spin='float';p.seed=random()*TAU
   }
  }
 }

 return {build}
}
const Islands=islandDressing(Atlas)
