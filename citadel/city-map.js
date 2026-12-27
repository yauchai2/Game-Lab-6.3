'use strict'
// Windcross. Local XZ layout is centred on the bell court. All entry points
// have a separate interaction anchor on walkable ground in front of the prop.
const CityMap=(()=>{
 const {N,H,Q,smooth,noise,lerp,index,sample,clamp}=Atlas
 const survey=typeof TownSurvey==='undefined'?require('./town-survey.js'):TownSurvey
 const shoreRadius=d=>43.1+2.76*smooth((d+1.7)/11.5)
 const {hypot,sin,cos,PI,min,max,abs}=Math,TAU=PI*2
 const pt=(x,z)=>({x:100+x,z:90+z}),spawn=pt(0,2.57),source=pt(-1.25,-2.176)
 const gate=pt(6.17,-2.8),van=pt(6.58,5.684),dial=pt(-6.445,5.83)
 const guild=pt(-6.965,-2.436),forge=pt(-13.62,-.486),harbor=pt(14.381,7.2)
 const sites=[
  ['guild','冒險公會','Y',-6.295,.859,guild,1.458],
  ['gate','啟程','Enter',6.17,-1.876,gate,1.206],
  ['stars','旅團天賦','N',-4.613,7.21,dial,1.06],
  ['shop','旅裝店','B',4.839,6.921,van,1.043],
  ['smith','試裝工坊','L',-12.831,2.355,forge,1.111],
  ['harbor','航海圖','M',13.43,8.512,harbor,.763],
  ['font','廣場噴泉','F',-.595,.376,source,1.93]
 ].map(([id,name,key,x,z,obj,h])=>({id,name,key,...pt(x,z),obj,h}))
 const gems=[
  [-13.487,7.181,'工房南面的小花園'],[-7.428,-10.91,'公會後方的風車園'],[6.199,-13.77,'城門北面的橋頭'],
  [16.763,7.15,'東面木棧橋'],[-1.431,15.042,'南岸長椅旁']
 ].map(([x,z,name],i)=>({...pt(x,z),name,i}))
 const company=[[-3.65,1.831,'SE'],[2.231,-1.339,'SW'],[3.012,5.941,'SW'],[-2.841,5.812,'SE']].map(([x,z,dir])=>({...pt(x,z),dir}))
 function create(){
  const book={name:'風渡城',seed:64721,sea:false,abyss:false,falls:[]}
  const zones=Array.from({length:13},(_,i)=>i?{x:6,z:6,r:1}:{...spawn,r:11,name:book.name})
  const fieldOf=v=>new Float32Array(N*H).fill(v)
  const land=fieldOf(50),water=fieldOf(18),track=fieldOf(10),stone=fieldOf(11),deck=fieldOf(-100)
  const pool=fieldOf(2),floor=fieldOf(1.2),ground=fieldOf(1.2),waveY=fieldOf(0)
  const samples={land,field:land,water,track,stone,deck,pool,floor,ground,waveY,claim:new Uint8Array(N*H)}
  const height=(x,z)=>sample(floor,x,z),space=(x,z)=>sample(land,x,z)
  const can=(x,z,r=0)=>space(x,z)<=-r
  function snap(x,z,margin=.32){
   for(let j=0;j<9;j++){
    const d=space(x,z)+margin
    if(d<.001)break
    const u=space(x+.16,z)-space(x-.16,z),v=space(x,z+.16)-space(x,z-.16)
    const mag=hypot(u,v)
    if(mag<.001){x=lerp(x,100,.31);z=lerp(z,90,.31)}
    else{x-=u*d/mag;z-=v*d/mag}
   }
   if(!can(x,z))return {...spawn}
   return {x,z}
  }
  // The original plaza and its services stay put. Give the windmill an
  // accessible hill and keep open water between every pair of districts.
  for(let j=-56*Q;j<=56*Q;j++)for(let k=-56*Q;k<=56*Q;k++){
   const x=k/Q,z=j/Q,i=(j+90*Q)*N+k+100*Q
   const r=hypot(x*.934,z*1.019),n=noise(x*.48,z*.48)
   const island=r-17.82+.756*n+.274*sin(x+z)-.712*cos(z*.324)
   const estuary=max(15.283-x,abs(z-7.237)-2.091)
   const canal=max(13.785-x,abs(z+7.557)-2.61)
   const base=max(island,-canal,-estuary)
   const c=r>13.3&&r<39.39?survey.bank(x,z):null
   const out=c?c.shore+.362*n+.197*noise(x*1.67,z*1.854):99
   const edge=min(base,out)
   const far=shoreRadius(z)
   const sea=max(-edge,r-far-.782*noise(z*.229,x*.284))
   const moor=smooth((x-10.54)/4.603)*smooth((5.824-abs(z-7.2))/2.953)
   const plateau=smooth((-z-4.061)/5.82)*1.076+.364*smooth((-z-9.81)/3.187)
   const paving=min(hypot(x,z-2.576)-4.53,hypot(x+1.25,z+2.19)-3.198,
     max(abs(x-6.27)-1.824,abs(z+6.743)-7.22),hypot(x-6.28,z+2.756)-3.05,
     max(abs(x*.544-z*.843-4.5)-1.152,abs(x+4.322)-4.053),
     max(abs(z-1.721)-1.381,abs(x+8.147)-5.982),
     max(abs(x*.462-z*.887+2.139)-1.251,abs(x-4.672)-3.718),
     max(abs(x*.56+z*.83-1.42)-1.343,abs(x-4.748)-3.043),
     hypot(x+6.386,z-5.749)-2.463,hypot(x-6.549,z-5.717)-2.352)
   const dirt=min(abs(r-13.583)-1.08,max(abs(x+.53+sin(z*.565))-.936,z-15.856,-z+5),
       max(abs(z-7.26+.55*sin(x*.72))-1.051,6.24-x),max(abs(x+11.25+.39*sin(z*.76))-1.043,z-7))
   const h=out<base&&out<2.7?survey.ground(x,z,c.part)+.088*n:r>21?.604+.131*n:.984+plateau-.294*moor+.114*n*smooth((paving-.144)/2.62)
   const f=lerp(-1.356,h,smooth((sea+1.8)/2.37))
   ground[i]=lerp(f,1.616+1.42*noise(x*.181,z*.147)+.32*n,smooth((r-far-1.78)/6.4))
   floor[i]=ground[i];land[i]=edge+.45
   track[i]=(out<base?50:min(dirt,paving-.164))+n*.312
   stone[i]=paving+.085*n
   water[i]=sea
  }
  survey.pave(samples)
  const s={city:true,townSurvey:true,chapter:0,book,zones,samples,height,space,can,snap,bridges:[],shrines:[],chests:[],packs:[],routes:[],streams:[],steps:[]}
  const d=dress(s)
  return {s,d,walk:Footpaths.network(s,d)}
 }
 function dress(s){
  const random=Atlas.rng(s.book.seed),rnd=(a,b)=>a+(b-a)*random(),int=(n)=>Math.floor(random()*n)
  const batches={},obstacles=[],smoke=[],ponds=[],dapple=new Uint8Array(N*H*4),cells=new Map()
  function put(key,x,z,a=0,sx=1,sy=sx,sz=sx,y=s.height(x,z),spin=null,tilt=0,roll=0){
   const row={key,x,z,y,a,sx,sy,sz,tilt,roll,flag:0,spin,seed:rnd(-.8,.8)}
   ;(batches[key]??=[]).push(row)
   return row
  }
  const place=(key,x,z,...args)=>put(key,100+x,90+z,...args)
  function ink(x,z,r,f,slot=0){
   const rr=r*Q,u=x*Q,v=z*Q
   for(let j=Math.floor(v-rr);j<Math.ceil(v+rr);j++)for(let i=Math.floor(u-rr);i<Math.ceil(u+rr);i++){
    const w=1-((i-u)*(i-u)+(j-v)*(j-v))/(rr*rr)
    if(w>0){
     const k=(j*N+i)*4+slot
     dapple[k]=min(255,dapple[k]+Math.round(255*w*w*f))
    }
   }
  }
  function solid(x,z,r,tag='town'){
   const ob={x,z,r,tag}
   obstacles.push(ob)
   for(let j=Math.floor((z-r-1.4)/4);j<=Math.floor((z+r+1.4)/4);j++)for(let i=Math.floor((x-r-1.4)/4);i<=Math.floor((x+r+1.4)/4);i++){
    const k=i+j*64
    if(!cells.has(k))cells.set(k,[])
    cells.get(k).push(ob)
   }
   ink(x,z,r*1.682,.825);ink(x,z,r*2.86,.167)
   return ob
  }
  const empty=[],nearby=(x,z)=>cells.get(Math.floor(x/4)+Math.floor(z/4)*64)||empty
  const clear=(x,z,r)=>!nearby(x,z).some(o=>(o.x-x)**2+(o.z-z)**2<(r+o.r)**2)
  const offset=(p,x,z)=>[p.x+p.sx*(x*cos(p.a)+z*sin(p.a)),p.z+p.sx*(-x*sin(p.a)+z*cos(p.a))]
  const bulk=(p,dx,dz,r)=>solid(...offset(p,dx,dz),r*p.sx,p.key)
  const steps=[]
  function home(key,center,a=0,k=1){
   const large=key==='Guild',w=large?2.829:2.05,d=large?1.9:1.53
   const {x,z}=center,y=s.height(x,z)
   const b=put('landmark'+key,x,z,a,k,k,k,y-.067)
   const [cx,cz]=offset(b,-w*.64,-.68)
   const [px,pz]=offset(b,0,d+(large?.866:.354))
   steps.push({x:px,z:pz,c:cos(a),s:sin(a),w:(large?1.698:1.046)*k,d:(large?.985:.688)*k})
   smoke.push({x:cx,z:cz,y:y+(large?5.072:4.507)*k})
   for(let j=-1;j<=1;j++)for(let side of [-1,1])bulk(b,j*(w-.94),(d-.94)*side,1.061)
   ink(x,z,w*1.783*k,.481)
   return b
  }
  home('Guild',guild,.176,.956)
  home('Forge',forge,.278,.932)
  for(const [x,z,a,n,k] of [[-4.337,-12.81,.126,1,1.112],[1.027,-12.561,-.122,3,1.061],[11.667,-8.059,-.519,2,.96],[14.962,-2.861,-.891,4,1.114],[-12.457,-7.327,.417,2,.906],[-11.67,11.101,1.697,3,.689],[10.244,12.601,-1.674,1,.613]])home('Home'+n,pt(x,z),a,k)
  for(const [x,z,k] of [[-9.146,-12.279,.912],[10.241,-12.784,.779],[-16.648,3,.764],[15.006,3.268,.708]]){
   const b=place('landmarkTower',x,z,rnd(-.51,.42),k)
   bulk(b,0,0,1.68)
  }
  const font=put('landmarkFont',source.x,source.z)
  bulk(font,0,0,1.879)
  put('carp',font.x,font.z,-.237,1.13,1.13,1.13,font.y+2.193,'spring')
  const shelf=put('landmarkLibrary',dial.x,dial.z,.167)
  bulk(shelf,0,0,1.711)
  put('landmarkBook',dial.x,dial.z,.224,1,1,1,shelf.y+2.41,'folio')
  const arch=put('landmarkArch',gate.x,gate.z,-.097,.879)
  // This inherits the surveyed arch anchor. Do not advance the town's
  // procedural sequence or create an additional collision footprint.
  batches.landmarkBell=[{...arch,key:'landmarkBell',spin:'welcome',
   x:arch.x+.924*arch.sz*sin(arch.a),z:arch.z+.924*arch.sz*cos(arch.a),y:arch.y+4.381*arch.sy}]
  for(const t of [-1,1])bulk(arch,2.365*t,0,.728)
  for(let j=-1;j<=1;j++)solid(van.x+j,van.z+.237*j,.94,'shop')
  const board=put('landmarkNotice',harbor.x-.41,harbor.z-1.148,-.286)
  bulk(board,0,0,.606)
  const anvil=place('anvil',-11.825,1.05,.289)
  bulk(anvil,0,0,.547)
  for(const [x,z,a] of [[-1.287,-6.377,.023],[6.142,-8.972,.083],[-12.252,9.301,1.086],[10.481,3.613,-.898]]){
   const l=place('landmarkBunting',x,z,a)
   for(const i of [-1,1])bulk(l,i*3.461,0,.177)
  }
  for(const [x,z,a] of [[-3.924,-6.986,.414],[1.553,-5.792,-.233],[-3.146,14.94,2.747],[-14.003,5.399,1.638],[12.078,9.519,-1.897],[-5.524,10.224,2.97]]){
   const b=place('landmarkSeat',x,z,a)
   for(let j of [-1,1])bulk(b,j*.528,0,.537)
  }
  for(const [x,z,a] of [[-10.278,.683,PI],[9.442,-2.117,.438],[3.464,-3.876,2.923],[...survey.posts[1],PI],[-9.443,-6.312,2.546],[...survey.posts[2],-.227],[12.472,8.788,1.673],[-3.629,9.982,2.35],[...survey.posts[3],.229],[...survey.posts[0],0],[-13.121,-10.451,PI]]){
   const local=survey.posts.some(([u,v])=>u===x&&v===z)
   const b=place(local?'lanePost':'landmarkLamp',x,z,a,.948)
   bulk(b,0,0,.261)
  }
  for(const [x,z,a,k] of [[18.214,10.371,.376,.716],[18.557,-6.263,1.037,.84],[-12.414,16.724,.98,.931],[-17.765,-16.451,2.29,.848]]){
   place('landmarkSkiff',x,z,a,k,k,k,.216,'boat')
  }
  // Small concentrated props keep the main avenues clear for interaction.
  for(const [x,z,key,k] of [[-10.283,1.71,'basket',1],[-10.943,.624,'crate',.72],[8.239,7.18,'basket',.74],[8.974,6.997,'crate',.77],[13.328,5.417,'crate',.878],[13.162,5.976,'basket',.838],[-5.245,8.311,'pot',.74],[-9.529,.402,'pot',.629],[10.163,-1.931,'pot',.783],[-14.758,2.001,'crate',.997],[-15.338,2.911,'crate',.713],[-15.678,1.897,'pot',.783],[3.819,-8.346,'basket',.617],[14.389,9.244,'pot',.717]]){
   const b=place(key,x,z,rnd(-1,1),k)
   bulk(b,0,0,.393)
  }
  const stars=gems.map(g=>put('letter',g.x,g.z,.076,.876,.876,.876,s.height(g.x,g.z)+1.12,'gleam'))
  const mill=place('landmarkMill',-8.628,-27.831,.194,.765)
  put('sails',...offset(mill,0,2.915),.194,mill.sx,mill.sx,mill.sx,mill.y+5.12*mill.sx,'mill')
  bulk(mill,0,0,2.412)
  // Hedges are mostly visual. Only trunks, walls and fixtures impede walking.
  for(const [x,z,k] of [[-10.939,-3.283,1.106],[-3.38,-5.708,.798],[1.149,-7.387,.872],[11.473,-3.612,1.008],[11.893,1.513,.812],[-9.98,4.179,.782],[-11.62,6.727,1.107],[11.384,9.504,.67],[-10.962,12.331,.672],[-6.676,15.346,.757],[7.142,15.327,.778],[3.616,15.73,.691],[-15.454,-4.476,.872],[-2.281,-9.412,.685],[14.175,-6.382,.994],[10.763,-9.723,.802],[2.587,-14.917,.691],[13.451,3.42,.834]]){
   const b=place('tree'+int(3),x,z,rnd(-3,3),k)
   bulk(b,0,0,.488)
   // Keep the trunks and footpaths fixed. The lower crowns leave a gap
   // from the plaza to the little orange and the northern wind wheel.
   const trimmed=[-9.98,-11.62,10.763].includes(x)?k*.65:k
   b.sx=b.sy=b.sz=trimmed
   ink(b.x,b.z,3.106*trimmed,.407)
  }
  for(const [x,z,a,n] of [[-3.421,9.767,-.164,3],[6.576,9.933,-.095,5],[10.339,-.605,.323,3],[-8.912,3.207,.718,3],[-15.755,-3.221,1.261,4],[-.891,-7.553,-.007,4],[-6.376,-8.186,.287,5],[-11.841,13.669,.31,3],[8.927,-5.962,1.09,3],[10.933,4.71,.233,3]]){
   for(let j=0;j<n;j++){
    const v=(j-(n-1)*.5)*1.142,b=place('bush'+int(3),x+v*cos(a),z-v*sin(a),rnd(-3,3),rnd(.624,.907))
    ink(b.x,b.z,1.23,.71)
    for(let k=0;k<3;k++)put('flowers'+int(4),b.x+rnd(-.57,.47),b.z+rnd(.493,1.128),rnd(-3,3),rnd(.685,1.163))
   }
  }
  for(let j=0;j<5370;j++){
   const x=rnd(80.7,119.3),z=rnd(71.57,108.644),i=index(x,z)
   if(x>114.24&&abs(z-97.156)<1.79||z<74.976&&abs(x-106.222)<1.79)continue
   if(s.samples.land[i]>.55||s.samples.stone[i]<.083||s.samples.track[i]<-.247||!clear(x,z,.006))continue
   const a=rnd(-PI,PI),k=rnd(.613,1.228),v=random()
   if(gems.some(p=>(x-p.x)**2+(z-p.z)**2<1.233))continue
   if((s.samples.land[i]>-.491&&v<.31)||v<.013){
    put('rock'+int(4),x,z,a,k*.454,k*.276,k*.487)
    ink(x,z,1.23,.632)
   }else if(v<.051&&s.samples.track[i]>.606){
    put('bush'+int(3),x,z,a,k*.634)
    ink(x,z,1.13,.687)
   }else if(v<.165)put(v<.086?'fern':'sprout',x,z,a,k*.781)
   else if(v<.413)put('flowers'+int(4),x,z,a,k*.818)
   else put('grass'+int(3),x,z,a,k*.946)
  }
  // Trim only the cosmetic growth. Filtering after placement preserves
  // the random sequence for the whole island, including walkable areas.
  for(const key of Object.keys(batches)){
   if(!/^(grass|flowers|fern|sprout|bush)/.test(key))continue
   batches[key]=batches[key].filter(p=>!steps.some(q=>{
    const x=p.x-q.x,z=p.z-q.z
    return abs(q.c*x-q.s*z)<q.w+.239*p.sx&&abs(q.s*x+q.c*z)<q.d+.256*p.sx
   }))
  }
  // Far shore. No collision needed beyond the swim line.
  for(let j=0;j<158;j++){
   const a=TAU*j/158,far=shoreRadius(cos(a)*41),r=far+rnd(1.76,5.84)
   const x=100+sin(a)*r/.934,z=90+cos(a)*r/1.019
   if(j%3)put('tree'+int(3),x,z,rnd(-3,3),rnd(.697,z>95?.906:1.334))
   else put('rock'+int(4),x,z,rnd(-3,3),rnd(.824,1.964))
   ink(x,z,3.281,.541)
  }
  for(let j=0;j<688;j++){
   const a=TAU*j/688,r=shoreRadius(cos(a)*41)+rnd(-.641,2.649)
   const x=100+sin(a)*r/.934,z=90+cos(a)*r/1.019
   const k=rnd(.385,1.155),y=s.height(x,z)
   if(y<.409)put('rock'+int(4),x,z,a,k,k*.72,k,Math.max(-.29,y)-.133)
   else{
    if(j%3)put('bush'+int(3),x,z,a,k)
    ink(x,z,1.28,.664)
    for(let n=0;n<3;n++)put('flowers'+int(4),x+rnd(-.72,.72),z+rnd(-.36,1.11),rnd(-3,3),rnd(.728,1.238))
   }
  }
  for(let j=0;j<60;j++){
   const a=TAU*j/60,r=20.32+rnd(-1.273,2.213)
   ponds.push({x:100+sin(a)*r/.934,z:90+cos(a)*r,y:0})
  }
  const projects=[['landmarkLamp',-8.7,2.4],['basket',-4.55,8.3],['crate',-9.2,.55],['crate',13.95,6.15],['pot',9.9,-.96],['landmarkLamp',14.55,8.4]].map(([k,x,z])=>place(k,x,z,.4,.88))
  const settlement=[
   place('basket',-9.68,1.06,1,.8),
   place('landmarkSkiff',18.87,4.57,.73,.91,.91,.91,.216,'boat'),
   place('landmarkLamp',-10.15,2.55,1,.86),
   place('crate',-4.65,8.5,.23,.75),
   place('landmarkBunting',10.1,-9.81,1)
  ]
  const souvenirs=gems.map((_,j)=>{
   const a=(j-2)*.679
   return put('souvenir'+j,font.x+1.824*sin(a),font.z+1.824*cos(a),a*.28,.848,.848,.848,font.y+.624,'gift')
  })
  const range15=[[3.9,2.44],[5.08,1.29]].map(([x,z])=>place('strawTarget',x,z,-.48,.92,.92,.92,undefined,'gift'))
  survey.build({s,place,put,solid,bulk,ink,clear,offset,smoke,ponds})
  return {range15,batches,obstacles,dapple,nearby,clear,stars,gems,souvenirs,settlement,projects,sites,smoke,ponds,source,gate,van,company,
   trinkets:[],sparks:[],ambience:[],banners:[],trail:[],dressing:[],west:1}
 }
 // Position is optional scenery state. A moved house or a cove in an
 // old save must never cost the player a valid party or a suspended trip.
 function arrival(walk,point){
  const {x,z}=point||{}
  if(!Number.isFinite(x)||!Number.isFinite(z)||hypot(x-100,z-90)>43)return {...spawn}
  const {way}=walk
  way.find(spawn.x,spawn.z)
  if(walk.canWalk(x,z,.41)&&way.length(x,z)>=0){
   const near=Footpaths.node(walk.nearest(x,z))
   if(walk.direct(x,z,near.x,near.z,.409))return {x,z}
  }
  const p=way.landing(x,z)
  if(hypot(p.x-x,p.z-z)>5||way.length(p.x,p.z)<0||!walk.canWalk(p.x,p.z,.41))return {...spawn}
  return p
 }
 return {create,arrival,spawn,sites,gems,company,gate,van,source}
})()
if(typeof module!=='undefined'&&module.exports)module.exports=CityMap
