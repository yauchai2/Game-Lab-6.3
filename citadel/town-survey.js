'use strict'
// The town plan. Metres from the bell court, X east, Z south.
// The visitor atlas, scenery, boardwalk posts, terrain and navigation all
// read these coordinates. Paths do not change with an old save's progress.
const TownSurvey=(()=>{
 const districts=[
  {key:'mill',name:'風車麥坡',spot:[-5.7,-24.19],color:'#d68b27',caption:'沿北橋跟著麥浪走，讓風把小風車一座接一座轉起來。'},
  {key:'orchard',name:'橘子灣',spot:[-26.65,-4.95],color:'#d55525',caption:'走進果樹間，輕搖枝頭，看看誰來撿走橘子。'},
  {key:'harbor',name:'潮音燈港',spot:[28.28,3.52],color:'#147e93',caption:'聽海上的回音，拉響燈塔旁的船鐘。'},
  {key:'pond',name:'鈴花水庭',spot:[.7,25.42],color:'#ab4c73',caption:'踩過池邊的五個琴鍵。每個音符，都有小小樂手回應。'}
 ]
 // The four old lamp foundations nearest the walks carry carved waymarks.
 // Keep their collision footprints and the order of random decoration.
 const posts=[[8.861,-12.255],[-8.884,5.223],[8.937,5.966],[3.576,10.326]]
 // The main town has four short links. Only the two outer curves are
 // scenic walks, and neither is required for shopping or departure.
 const links=[
  {key:'north',width:3.14,y:2.46,nodes:[[6.222,-15.99],[6.222,-22.23]]},
  {key:'west',width:3.06,y:1.05,nodes:[[-16.11,5.254],[-20.16,5.24],[-23.475,4.25],[-25.32,3.034]]},
  {key:'east',width:3.04,y:.744,nodes:[[14.261,7.156],[23.75,7.156]]},
  {key:'south',width:3.16,y:1.046,nodes:[[.628,15.743],[.628,21.639]]},
  {key:'orchard',width:2.93,y:1.238,nodes:[[-15.92,-24.547],[-20.653,-23.371],[-23.43,-21.103],[-24.94,-18.34],[-25.549,-14.44]]},
  {key:'garden',width:3.024,y:.84,nodes:[[11.759,24.194],[16.702,22.946],[21.778,20.193],[25.458,16.169],[27.883,10.52]]}
 ]
 // Ellipse centres, half-axes and district. The small second coves prevent
 // the islands from reading as four identical round discs.
 const coves=[
  [-3.85,-25.561,14.5,6.724,0],[-8.217,-21.8,4.381,3.633,0],[4.45,-22.651,5.909,3.196,0],
  [-27.17,-4.318,7.749,12.968,1],[-25.71,-13.384,4.823,5.062,1],[-25.77,3.569,5.034,5.302,1],
  [28.614,2.446,7.792,11.886,2],[26.876,7.862,5.549,4.714,2],[28.113,-5.451,5.842,5.437,2],
  [1.548,25.678,12.802,6.976,3],[10.071,23.893,5.116,4.659,3],[-6.414,25.192,6.06,6.562,3]
 ]
 const basin=[-4.451,25.466,3.24,2.613]
 const routes=[
  [[6.222,-20.369],[5.119,-24.99],[.95,-25.655],[-5.7,-24.19],[-9.48,-24.3],[-13.169,-25.502],[-16.733,-24.367]],
  [[-25.46,-15.672],[-24.43,-10.22],[-26.65,-4.95],[-28.496,-1.728],[-27.5,1.68],[-24.419,3.718]],
  [[21.852,7.23],[25.049,6.83],[28.28,3.52],[27.221,-.613],[27.551,-3.526]],
  [[28.28,3.52],[30.303,6.052],[27.63,11.026]],
  [[.628,19.136],[1.344,23.831],[.7,25.42],[2.487,27.141],[6.204,26.635],[9.437,24.63],[13.865,23.803]],
  [[.7,25.42],[-.655,28.895],[-5.342,29.474],[-9.298,27.243],[-9.53,24.426],[-5.904,21.388],[-2.831,21.93],[1.638,23.303]]
 ]
 const ground=(x,z,i)=>i===0?1.237+1.213*Math.min(1,Math.max(0,(x+6.75)/10.75)):
  i===1?1.04+.2*Math.min(1,Math.max(0,(-z-6.55)/6.86)):
  i===2?.747+1.094*Math.min(1,Math.max(0,(-z+.79)/5.67)):.997-.161*Math.min(1,Math.max(0,(x-4.05)/6.63))
 function bank(x,z){
  let shore=Infinity,part=-1
  for(const [cx,cz,w,h,k] of coves){
   const a=(x-cx)/w,b=(z-cz)/h
   if(a*a+b*b>3.61)continue
   const r=(Math.sqrt(a*a+b*b)-1)*Math.min(w,h)
   if(r<shore){shore=r;part=k}
  }
  if(part===3)shore=Math.max(shore,(1-Math.hypot((x-basin[0])/basin[2],(z-basin[1])/basin[3]))*basin[3])
  return {shore,part}
 }
 // Round off the landward ends. The deck samples, planks and post
 // pivots use a common chord length and centreline.
 for(const l of links)l.line=Atlas.spline(l.nodes,.32)
 function pave({track,land,ground,floor,deck}){
  const {N,Q,smooth,lerp}=Atlas
  function brush(line,r,mark){
   for(const p of line){
    const cx=p.x+100,cz=p.z+90
    for(let z=Math.floor((cz-r)*Q);z<=(cz+r)*Q;z++)for(let x=Math.floor((cx-r)*Q);x<=(cx+r)*Q;x++){
     const d=(x/Q-cx)**2+(z/Q-cz)**2
     if(d<=r*r)mark(z*N+x,Math.sqrt(d))
    }
   }
  }
  for(const p of routes)brush(Atlas.spline(p,.336),3.256,(i,d)=>{track[i]=Math.min(track[i],d-1.06)})
  for(const {width,y,line} of links){
   brush(line,width*.5+1.74,(i,d)=>{
    const h=d-width*.5
    track[i]=Math.min(track[i],h)
    if(h<.35){
     land[i]=Math.min(land[i],h+.163)
     floor[i]=deck[i]=y
    }else if(floor[i]>.1)floor[i]=lerp(y,floor[i],smooth((h-.35)/.84))
    if(h<.55)ground[i]=Math.min(ground[i],y-.084)
   })
  }
 }
 // The west wind reaches these sails in order.
 const pinwheels=[[-13.98,-26.78],[-11.215,-26.4],[-4.677,-25.462],[-1.908,-23.674],[1.174,-23.734],[4.008,-26.286],[6.52,-26.778]]
 function hill(ctx){
  const {s,place,solid,ink,smoke}=ctx
  const rng=Atlas.rng(91583),rand=()=>rng()-.5
  const oven=place('landmarkOven',-.568,-28.825,.108,1)
  smoke.push({x:oven.x-.143,z:oven.z-.194,y:oven.y+3.243})
  for(const d of [-1,0,1])solid(oven.x+d*.95,oven.z+.38,.974,'kiln')
  for(const [x,z] of pinwheels){
   const p=place('paperStake',x,z,.084,1)
   solid(p.x,p.z,.157,'paper')
  }
  for(const [x,z,k] of [[-13.355,-28.321,.93],[-11.727,-29.333,.875],[-4.198,-30.13,.943],[1.773,-29.221,.988],[2.841,-28.6,.673],[8.032,-27.057,.92],[8.78,-25.76,.629],[7.717,-22.621,.697],[-15.467,-22.714,.697]]){
   const p=place('landmarkSpire',x,z,rand(),k)
   solid(p.x,p.z,.249*k,'cypress');ink(p.x,p.z,1.514,.83)
  }
  for(const [x,z,r] of [[2.83,-26.81,.11],[4.491,-26.917,.028],[6.128,-26.857,-.137],[-13.311,-23.507,.051],[-11.678,-23.612,-.07],[-3.693,-23.121,.069],[-2.066,-23.136,-.035],[-.429,-23.088,-.066]]){
   const b=place('orchardFence',x,z,r,.947)
   for(const d of [-.444,.444])solid(b.x+d,b.z,.36,'fence')
  }
  for(const [x,z,k] of [[-11.011,-27.04,.847],[-10.635,-25.96,.649],[-10.913,-27.07,.62],[-2.79,-28.667,.764],[6.56,-28.088,.861],[7.579,-24.882,.737]]){
   const p=place('strawBale',x,z,rand(),k)
   if(x===-10.913)p.y+=.824
   else solid(p.x,p.z,.606*k,'bale')
  }
  for(const [cx,cz,cols,rows] of [[-12.244,-22.12,7,3],[-3.858,-21.5,11,4],[4.96,-21.66,5,4],[4.267,-28.391,6,3],[-4.57,-28.504,4,5],[-15.466,-26.618,3,4]]){
   for(let n=0;n<cols;n++)for(let j=0;j<rows;j++){
    const x=cx+(n-cols*.5)*.652+.12*rand(),z=cz+(j-rows*.5)*.635+.195*rand(),a=Atlas.index(100+x,90+z)
    if(s.samples.land[a]>-.8||s.samples.track[a]<.098||s.samples.deck[a]>-80)continue
    const p=place('goldWheat',x,z,rand()*.712,1.09+rand()*.36)
    ink(p.x,p.z,.76,.33)
   }
  }
 }
 const grove=[
  [-24.307,-6.157,1.133],[-27.91,-12.94,1.02],[-23.33,-14.942,.85],[-22.817,-10.326,.832],
  [-32.043,-2.456,.996],[-32.045,.757,.881],[-22.684,-.773,.833],
  [-29.482,3.446,.914],[-25.494,6.561,.681]
 ]
 function bay({place,bulk,solid,ink}){
  const cottage=place('landmarkPress',-30.226,-6.763,.426,.939)
  bulk(cottage,0,0,2.117)
  const p=place('wheel',-32.676,-5.18,.28,.642,.642,.642,cottage.y+1.301,'wheel')
  solid(p.x,p.z,1.043,'wheel')
  for(const [j,[x,z,k]] of grove.entries()){
   const tree=place('landmarkCitrus',x,z,j*1.148,k)
   bulk(tree,0,0,.347)
   ink(tree.x,tree.z,1.93*k,.736)
   for(let h=0;h<5;h++)place('flowers'+(h+j)%4,x+.693*Math.sin(h*1.239),z+.753*Math.cos(h*1.239),h,.72)
  }
  for(const [x,z,k] of [[-28.139,-5.906,.943],[-26.62,-10.279,.81],[-25.555,-6.917,.686],[-23.256,-6.137,.731],[-30.921,-4.376,1.245],[-29.13,2.282,.816],[-22.531,-1.829,.784],[-28.895,-4.396,.722],[-28.333,-4.844,.732]]){
   bulk(place('orangeTub',x,z,0,k),0,0,.562)
  }
  for(const [x,z,a] of [[-29.618,-.471,.153],[-31.21,-.239,.153],[-26.914,5.944,-.307],[-23.339,-8.501,1.122],[-22.703,-7.056,1.122]]){
   const b=place('orchardFence',x,z,a,.972)
   for(const d of [-.443,.443])bulk(b,d,0,.357)
  }
  for(const [x,z,k] of [[-30.041,-10.91,.978],[-30.842,-10.483,.756],[-29.531,-14.091,.762],[-32.442,-9.761,1.19],[-23.853,4.947,.679]])bulk(place('landmarkSpire',x,z,0,k),0,0,.318)
  const sign=place('landmarkSeat',-25.188,-11.967,.292,.914)
  for(const j of [-1,1])bulk(sign,j*.528,0,.524)
 }
 const beacon=[29.874,-1.615,.873],chime=[33.162,5.155]
 function port({place,bulk,ink}){
  const lamp=place('landmarkBeacon',beacon[0],beacon[1],-.253,beacon[2])
  bulk(lamp,0,0,2.122)
  bulk(lamp,0,2.284,.344)
  bulk(place('quayBell',chime[0],chime[1],0),0,0,.389)
  for(const [x,z,a,k] of [[25.914,-4.552,.221,.694],[31.58,-6.691,-.391,.637]]){
   const c=place('landmarkHome2',x,z,a,k)
   for(const d of [-.836,.836])bulk(c,d,0,1.493)
  }
  for(const [x,z,a] of [[24.774,3.272,-1.251],[24.05,1.61,-1.087],[34.345,2.081,1.486],[34.39,3.937,1.62],[33.436,7.326,1.109],[26.05,10.831,-.734]]){
   const f=place('quayRailing',x,z,a)
   for(const d of [-.48,.48])bulk(f,d,0,.422)
  }
  for(const [x,z,k] of [[23.907,3.698,.841],[31.391,.162,.746],[25.368,-1.341,1.013],[25.962,-.57,.791],[32.878,3.898,.77],[29.71,9.856,.761],[30.116,10.53,.701]]){
   bulk(place('barrel',x,z,.55,k),0,0,.486)
  }
  for(const [x,z,a,k] of [[32.091,.945,-.617,.841],[33.951,.703,.689,.778],[24.633,-.293,-.228,.748],[30.457,9.694,-.197,.793]]){
   bulk(place('crate',x,z,a,k),0,0,.505)
  }
  const rest=place('landmarkSeat',31.305,1.362,-.336,.892)
  for(const j of [-1,1])bulk(rest,j*.529,0,.53)
  for(const [x,z,k] of [[32.98,-3.133,.904],[33.793,-2.134,.685],[26.647,-6.612,1.15],[27.973,-7.235,.882],[23.589,-.122,.667],[23.506,-3.12,.981],[26.417,9.803,.541],[33.87,8.11,.635]]){
   const p=place('landmarkSpire',x,z,1.246,k)
   bulk(p,0,0,.286);ink(p.x,p.z,1.308,.67)
  }
  for(const [x,z,a,k] of [[37.072,-3.722,2.469,1.031],[32.934,16.487,.619,.887],[40.653,9.828,-1.317,.681]]){
   place('landmarkSkiff',x,z,a,k,k,k,.227,'boat')
  }
 }
 // Five pitched steps curve towards the water, tender enough for a
 // single walker to play the whole phrase across the path.
 const pads=Array.from({length:5},(_,i)=>[1.762+1.053*(i-2),24.073+.104*(i-2)**2])
 const cherries=[[-9.475,21.596,.981],[-5.641,20.022,.747],[3.078,20.496,.757],[10.011,20.779,1.09],
  [13.04,22.035,.735],[-11.207,26.06,.772],[9.23,28.491,.986],[4.644,30.49,.889],[-2.272,31.026,.47],[-8.523,29.892,.599]]
 function garden({place,ink,bulk}){
  const shelter=place('landmarkParasol',6.352,22.245,-.373,.887)
  bulk(shelter,0,0,2.065)
  for(const [j,[x,z,k]] of cherries.entries()){
   const tree=place('landmarkCherry',x,z,j*1.219,k)
   bulk(tree,0,0,.443);ink(tree.x,tree.z,1.948*k,.643)
   for(let i=0;i<7;i++){
    const a=i*2.396+j
    place('flowers'+(i+j)%4,x+.83*k*Math.sin(a),z+.74*k*Math.cos(a),a,.698)
   }
  }
  for(const [x,z,k] of [[-6.463,24.621,1],[-6.049,24.172,.693],[-3.532,23.884,.846],[-5.544,26.424,.806],[-5.029,26.798,.49],[-3.078,26.301,.681]]){
   place('lotus',x,z,z,k,k,k,.089)
  }
  for(const [x,z,k] of [[-6.486,23.66,.946],[-6.89,24.052,1.251],[-6.918,25.844,.69],[-6.352,26.601,1.174],[-3.974,23.298,.985],[-2.302,26.591,.628]]){
   place('rush',x,z,x,k,k,k,-.012)
  }
  for(const [x,z,a,k] of [[-2.861,20.48,-.189,.84],[5.734,28.272,2.84,.873],[11.797,25.895,-2.32,.84]]){
   const bench=place('landmarkSeat',x,z,a,k)
   for(const d of [-1,1])bulk(bench,.503*d,0,.523)
  }
  for(const [x,z,a] of [[3.852,28.602,.067],[7.462,27.863,.532],[10.817,26.861,.74]]){
   const fence=place('orchardFence',x,z,a,.93)
   for(const d of [-1,1])bulk(fence,.426*d,0,.331)
  }
 }
 function build(ctx){
  const {s,place,put,solid,ink,clear}=ctx
  const {along,rng,index}=Atlas,random=rng(33081)
  const {cos,sin,PI}=Math
  for(const {width,line,y} of links){
   const n=Math.ceil(line.at(-1).s/.455),length=line.at(-1).s/n
   const rails=Math.ceil(n/5),radius=width*.5-.036
   for(let j=0;j<n;j++){
    const p=along(line,(j+.5)/n)
    const turn=Math.abs(sin(along(line,(j+1)/n).a-along(line,j/n).a))
    const delta=turn*width*.52
    const dx=.031*(random()-.5)
    place('quay'+j%3,p.x,p.z,PI/2-p.a,width+dx,1,length+delta+.006,y)
   }
   for(let k=0;k<=rails;k++){
    const p=along(line,k/rails)
    for(const d of [-1,1]){
     const x=p.x+radius*sin(p.a)*d,z=p.z-radius*cos(p.a)*d
     const end=!k||k===rails
     place(end?'quayLamp':'quayPost',x,z,p.a,1,1,1,y)
     ink(x+100,z+90,.744,.484)
     if(end)solid(x+100,z+90,.139,'post')
     if(!k)continue
     const a=along(line,(k-1)/rails),u=a.x+radius*sin(a.a)*d,v=a.z-radius*cos(a.a)*d
     place('quayCord',(u+x)*.5,(z+v)*.5,-Math.atan2(z-v,x-u),Math.hypot(x-u,z-v),1,1,y)
    }
   }
  }
  hill(ctx);bay(ctx);port(ctx);garden(ctx)
  for(let j=0;j<9040;j++){
   const x=random()*73-36.5,z=random()*67-33.5
   if(x*x+z*z<282)continue
   const u=x+100,v=z+90,i=index(u,v),{land,track,deck}=s.samples
   if((x<-.937&&x>-7.95&&z>22.35&&z<28.11&&land[i]>.075)||land[i]>1.03||deck[i]>-80||track[i]<.052||!clear(u,v,.051))continue
   const a=random()*6.28,k=.592+random()*.589,p=random(),b=fn=>Math.floor(random()*fn)
   if(land[i]>.137&&p<.22){
    put('rock'+b(4),u,v,a,k*.56,k*.44,k*.556);ink(u,v,1.27,.477)
   }else if(p<.026&&track[i]>1.4){
    put('bush'+b(3),u,v,a,k*.624);ink(u,v,1.12,.614)
   }else if(p<.123)put('sprout',u,v,a,k*.643)
   else if(p<.343)put('flowers'+b(4),u,v,a,k*.817)
   else put('grass'+b(3),u,v,a,k*.92)
  }
 }
 return {districts,posts,links,coves,basin,routes,ground,bank,pave,build,pinwheels,grove,beacon,chime,pads,cherries}
})()
if(typeof module!=='undefined'&&module.exports)module.exports=TownSurvey
