'use strict'
// The game map and printable plan share the ground survey, buildings,
// camera and selection targets. No permanent overlay in town.
const Windcross=(()=>{
 const {PI,sin,cos,hypot}=Math
 const stops=TownSurvey.districts.map(({spot:[x,z]})=>({x:800+20*x,y:720+20*z}))
 function* drawing(a,res,refine){
  const map=document.createElement('canvas')
  map.width=1600;map.height=1440
  const b=map.getContext('2d'),rnd=Atlas.rng(4134)
  const {links,basin,routes}=TownSurvey
  b.setTransform(20,0,0,20,800,720)
  b.lineCap=b.lineJoin='round'
  function blob(x,z,w,h,ink){
   b.fillStyle=ink;b.beginPath();b.ellipse(x,z,w,h,0,0,2*PI);b.fill()
  }
  function line(path,col,r){
   b.strokeStyle=col;b.lineWidth=r;b.beginPath()
   path.forEach(([x,z],i)=>b[i?'lineTo':'moveTo'](x,z));b.stroke()
  }
  function path(arr){return Atlas.spline(arr,.21).map(v=>[v.x,v.z])}
  function symbol(x,z,angle,k,fn){
   b.save();b.translate(x,z);b.rotate(angle);b.scale(k,k);fn();b.restore()
  }
  const paper=b.createLinearGradient(-34,-32,31,35)
  paper.addColorStop(0,'#54b6ba');paper.addColorStop(1,'#238d9f')
  b.fillStyle=paper;b.fillRect(-40,-36,80,72)
  for(let n=0;n<630;n++){
   const x=82*rnd()-41,z=74*rnd()-37
   line([[x,z],[x+.21,z+.1],[x+.54+rnd(),z]],n%2?'#9aede66e':'#a7e6d588',.05+.11*rnd())
  }
  const off=document.createElement('canvas')
  off.width=80*res;off.height=72*res
  const q=off.getContext('2d'),pixels=q.createImageData(off.width,off.height)
  const col=s=>parseInt(s,16)
  const bank=['92ce6c','d7dc68','98d578','98d27e','a8dc8d'].map(col)
  const water=[col('92ead2'),col('65d4ca'),col('59c0bb')]
  const size=off.width*off.height,stripe=off.width*6
  for(let n=0;n<size;n++){
   if(refine&&n%stripe===0)yield
   const x=n%off.width/res-40,z=(n/off.width|0)/res-36
   const {part,shore}=TownSurvey.bank(x,z)
   const d=Atlas.noise(x*.86,z*.86),w=hypot(.934*x,z*1.019)-17.82
   const core=Math.max(w+.6*d,-Math.max(15.283-x,Math.abs(z-7.237)-2.091),-Math.max(13.785-x,Math.abs(z+7.557)-2.61))
   const distance=hypot(x,z)<40?-Atlas.sample(a.s.samples.water,x+100,z+90):Math.min(core,shore+.55*d)
   const i=shore<core?part+1:0
   const height=Atlas.noise(x*.43+6.54,z*.33+3.23)+.26*d+.12*(rnd()-.5)
   let color=distance>3?0:distance>2.16?water[2]:distance>1.36?water[1]:distance>.78?water[0]:distance>.56?0xe4ffdf:distance>-.04?0xf4d286:distance>-.27?0xffe9a8:distance>-.76?0xcde57f:bank[i]
   if(!color)continue
   const k=1+height*.071
   for(let j=0;j<3;j++)pixels.data[4*n+j]=(color>>(16-8*j)&255)*k
   pixels.data[4*n+3]=distance>1?Math.max(0,255-80*(distance-1)):255
  }
  q.putImageData(pixels,0,0);b.drawImage(off,-40,-36,80,72)
  function road(nodes,w){
   const p=path(nodes);line(p,'#af863a70',w+.39);line(p,'#f2ce80',w+.2);line(p,'#ffe6a5',w)
  }
  const loop=Array.from({length:61},(_,i)=>[14.43*sin(i*PI/30),13.37*cos(i*PI/30)])
  road(loop,1.22)
  for(const p of [[[.6,16],[.13,10.4],[0,2.57],[6.17,-2.8],[6.18,-17]],
   [[-16.82,5.24],[-13.32,4.95],[-10,2.21],[-4.5,1.87],[0,2.57],[6.52,5.6],[13.43,7.2],[16.8,7.2]],
   [[-10,2],[-6.445,5.83],[0,2.57]]])road(p,2.08)
  routes.forEach(p=>road(p,1.83))
  blob(0,2.57,4.63,4.63,'#fff3b4');blob(0,2.57,3.35,3.35,'#d7aa64');blob(0,2.57,3.01,3.01,'#f2d999')
  for(let i=0;i<8;i++)symbol(0,2.57,i*PI/4,1,()=>blob(0,1.46,.41,.98,'#faefb7'))
  for(const l of links){
   const p=path(l.nodes),r=l.width
   line(p,'#985d38',r);line(p,'#edb66c',r-.41)
   for(let i=1;i<p.length-1;i+=3){
    const [x,z]=p[i]
    symbol(x,z,Math.atan2(p[i+1][1]-z,p[i+1][0]-x),1,()=>{
     line([[0,-r*.431],[0,r*.431]],'#bd7845',.112)
     if(i%12===1)for(let k of [-1,1])blob(0,k*r*.473,.197,.197,'#784f33')
    })
   }
  }
  function tree(x,z,r,type=0){
   blob(x+.186,z+.325,r*1.09,r*.935,'#36583363')
   const p=[['#337557','#489558','#87c45a'],['#c36980','#ed8995','#ffc2b7'],['#398054','#65a854','#94c64d']][type]
   blob(x,z,r,r,p[0]);blob(x-.14*r,z-.194*r,.886*r,.77*r,p[1]);blob(x-.31*r,z-.41*r,.41*r,.331*r,p[2])
   if(type===2)for(const d of [0,2.2,4.4])blob(x+r*.601*cos(d),z+r*.483*sin(d),r*.188,r*.188,'#ff9223')
  }
  for(const [key,items] of Object.entries(a.d.batches)){
   if(!/^(tree|bush)/.test(key))continue
   for(const o of items){
    const x=o.x-100,z=o.z-90
    if(hypot(x,z)<18.22)tree(x,z,o.sx*(key[0]==='t'?1.36:.49))
   }
  }
  for(const o of a.d.batches.landmarkSpire)tree(o.x-100,o.z-90,.779*o.sx)
  for(const [x,z,r] of TownSurvey.cherries)tree(x,z,r*1.61,1)
  for(const [x,z,r] of TownSurvey.grove)tree(x,z,r*1.49,2)
  for(const [j,[x,z]] of TownSurvey.pads.entries()){
   b.fillStyle=['#d64f56','#ef9235','#85ae20','#248c97','#945da9'][j];b.fillRect(x-.43,z-.68,.86,1.36)
  }
  for(const o of a.d.batches.goldWheat)line([[o.x-100,o.z-90],[o.x-99.79,o.z-90.523]],'#f4a32a',.322)
  const pavilion=a.d.batches.landmarkParasol[0]
  for(const [r,color] of [[2.28,'#ba4848'],[1.97,'#ff94a2'],[1.33,'#ed697b'],[.52,'#ffdd7c']])blob(pavilion.x-100,pavilion.z-90,r,r,color)
  function roof(x,z,w,h,a,k){
   symbol(x,z,a,1,()=>{
    b.fillStyle='#6e4b3a66';b.fillRect(-w/2+.28,-h/2+.41,w,h)
    b.fillStyle='#fff1c6';b.fillRect(-w/2-.096,-h/2-.096,w+.192,h+.192)
    b.fillStyle=k[0];b.fillRect(-w/2,-h/2,w,h)
    b.fillStyle=k[1];b.fillRect(-w/2,-h/2,w,h*.472)
    line([[-w/2,0],[w/2,0]],'#f7c581',.21)
    for(const d of [-1,1])line([[d*w*.49,-h/2],[d*.274*w,0],[d*.49*w,h/2]],'#5e292638',.151)
   })
  }
  for(const [k,items] of Object.entries(a.d.batches))if(/^landmark(Guild|Forge|Home)/.test(k))for(const o of items){
   roof(o.x-100,o.z-90,(k.endsWith('Guild')?5.5:4.21)*o.sx,3.31*o.sx,-o.a,k==='landmarkGuild'?['#be482c','#fa6736']:k.endsWith('2')?['#10666f','#2eafa2']:['#a7452d','#e2883c'])
  }
  // Distinct silhouettes are legible before any labels are switched on.
  // All the bearings below come from the same anchors as the 3D models.
  for(const o of a.d.batches.landmarkTower){
   const x=o.x-100,z=o.z-90
   blob(x+.28,z+.35,o.sx*1.9,o.sx*1.9,'#395e4755')
   for(const [r,color] of [[2,'#fbe3ab'],[1.82,'#135383'],[1.33,'#247fb3'],[.84,'#43a2c3'],[.32,'#ffd557']])blob(x,z,o.sx*r,o.sx*r,color)
  }
  for(const o of a.d.batches.landmarkSkiff)if(!a.d.settlement.includes(o)&&Math.abs(o.x-100)<37.5){
   symbol(o.x-100,o.z-90,-o.a,o.sx,()=>{
    blob(.1,.18,1.23,2.67,'#12675a6b')
    blob(0,0,1.04,2.51,'#ffe5a3');blob(0,0,.86,2.31,'#a95434')
    line([[-.641,.75],[.641,.75]],'#f7c172',.23)
    b.fillStyle='#fffceb';b.beginPath()
    b.moveTo(-1.28,-.56);b.quadraticCurveTo(0,-2.27,1.28,-.56);b.lineTo(1.174,.36);b.quadraticCurveTo(0,-.371,-1.192,.36);b.fill()
   })
  }
  const around=(site,draw)=>symbol(site.x-100,site.z-90,0,1,draw)
  around(CityMap.source,()=>{
   for(const [r,color] of [[2.004,'#ce9b5e'],[1.837,'#fff7c9'],[1.548,'#26769a'],[1.402,'#4bcaca'],[.838,'#e5f4cf'],[.551,'#f6b54f']])blob(0,0,r,r,color)
  })
  around(CityMap.sites.find(v=>v.id==='stars').obj,()=>{
   symbol(0,0,-.167,1,()=>{
    b.fillStyle='#9a502e';b.fillRect(-1.72,-1.09,3.44,2.32)
    for(const d of [-1,1]){
     b.fillStyle='#fffae5';b.fillRect(d>0?.038:-1.48,-1,1.442,2)
     for(const y of [-.44,0,.44])line([[d*.427,y],[d*1.122,y]],'#ccad68',.116)
    }
    line([[0,-.896],[0,1.4]],'#ac3927',.165)
   })
  })
  around(CityMap.van,()=>{
   symbol(0,0,.228,1,()=>{
    b.fillStyle='#9c562c85';b.fillRect(-1.99,-.662,4.29,2)
    for(let j=0;j<9;j++){
     const x=-2.241+j*.498
     b.fillStyle=j%2?'#fff9e4':'#d44627'
     b.fillRect(x,-1,.504,1.9)
     blob(x+.249,.868,.25,.258,j%2?'#f8e4b7':'#b0382c')
    }
    line([[-2.15,-.739],[2.15,-.739]],'#fffade92',.17)
   })
  })
  around(CityMap.gate,()=>{
   symbol(0,0,.097,1,()=>{
    line([[-2.15,0],[2.15,0]],'#774b31',.65)
    for(const d of [-1,1])blob(d*2.13,0,.646,.646,'#c94826')
    roof(0,0,2.11,1.45,0,['#126b6d','#21a293'])
    blob(0,.96,.49,.49,'#ffbe25')
   })
  })
  roof(-.568,-28.825,3.81,2.15,-.108,['#9a4426','#e15e2d'])
  blob(-8.628,-27.831,1.98,1.98,'#d35632')
  for(let i=0;i<4;i++)symbol(-8.628,-27.831,.64+i*PI/2,1,()=>{
   line([[0,0],[0,3.21]],'#75462e',.29)
   line([[-.21,.81],[-.21,3.21]],'#fff0b7',.64)
  })
  blob(-8.628,-27.831,.47,.47,'#ffcb39')
  for(const o of a.d.batches.landmarkPress){
   const x=o.x-100,z=o.z-90
   blob(x+.293,z+.343,2.32,2.21,'#944b2470')
   blob(x,z,2.34,2.28,'#ed7f19');blob(x-.21,z-.34,2.074,1.831,'#ffb323')
   symbol(x,z-.521,-.582,1,()=>blob(.686,.04,1.134,.49,'#23804d'))
  }
  for(let j=0;j<5;j++)blob(TownSurvey.beacon[0],TownSurvey.beacon[1],2.54-j*.51,2.54-j*.51,['#f8e5ce','#ae4030','#fcfcdb','#d55534','#ffd747'][j])
  for(let j=0;j<4;j++)blob(basin[0]+1.9*cos(j*1.748),basin[1]+1.35*sin(j*1.748),.36,.264,'#649845')
  blob(0,2.57,.34,.34,'#fffcde')
  b.fillStyle='#e4ffed';b.font='900 1.24px Travel, sans-serif';b.textAlign='center';b.fillText('N',35.6,-31.496)
  line([[34.79,-28.236],[35.6,-30.832],[36.373,-28.236],[35.6,-28.871],[34.79,-28.236]],'#fffadf',.209)
  line([[-35.42,31.287],[-25.42,31.287]],'#fff6d2',.24)
  for(const i of [0,5,10])line([[-35.42+i,30.949],[-35.42+i,31.625]],'#fff6d2',.16)
  b.fillText('10 m',-30.42,33.059)
  return map
 }
 // Survey once. The quick wash and the final paper use identical paths
 // and building positions. Split fine shoreline shading across frames.
 let sheet,redraw,working=false
 function art(city,ready){
  if(!sheet||working)redraw=ready
  if(sheet)return sheet
  working=true
  const cityData=city||CityMap.create()
  sheet=drawing(cityData,3,false).next().value
  const finish=drawing(cityData,14,true)
  function refine(){
   const until=performance.now()+4.25
   do{
    const q=finish.next()
    if(q.done){
     sheet=q.value
     const notify=redraw
     working=false;redraw=null;notify?.(sheet)
     return
    }
   }while(performance.now()<until)
   requestAnimationFrame(refine)
  }
  requestAnimationFrame(refine)
  return sheet
 }
 // A closer look at the square. The map pins point at buildings, while a
 // walk ends just in front of the counter, within reach of the action key.
 const closeScale=2.09,origin=2.05
 const details=[
  ['guild','公會','在冒險公會換一位夥伴，或調整職業流派。','#b5492c','M4 21V9L12 3L20 9V21H15V14H9V21Z M2 10L12 2L22 10'],
  ['gate','城門','敲響城門的鐘，出發冒險或繼續上次的旅程。','#94541e','M4 17Q6 15 6 10Q6 5 12 5Q18 5 18 10Q18 15 20 17Z M12 3V5 M10 20Q12 22 14 20'],
  ['stars','天賦','翻開廣場的大書，分配旅團天賦點。','#704a92','M12 7Q8 4 2 5V18Q8 17 12 20Q16 17 22 18V5Q16 4 12 7V20'],
  ['shop','旅裝','整理旅裝，把下次出發要帶的物品放進背包。','#a34650','M8 6C8 1 16 1 16 6 M4 19V10Q4 6 9 6H15Q20 6 20 10V19Q20 21 18 21H6Q4 21 4 19Z M8 21V14H16V21 M10 10H14'],
  ['smith','工坊','先試排背包，再到草靶前試招。練習不會消耗道具。','#54618c','M4 21L13 12 M9 8L17 16L21 12L13 4Q9 0 4 6Q7 6 9 8Z'],
  ['harbor','碼頭','在航海圖選擇目的地，或回到走過的島嶼。','#20769e','M12 14V3L4 14Z M16 7L20 14H16 M3 17H21L17 21H7Z'],
  ['font','噴泉','沿著水聲找回信件。帶回收藏後，可在噴泉邊強化。','#16796a','M3 14Q12 24 21 14Z M12 14V6 M5 9Q5 4 9 8Q12 10 12 14Q12 10 15 8Q19 4 19 9 M12 3V3.5 M9 21H15']
 ]
 const sights=details.map(([id,short,caption,color,path])=>{
  const s=CityMap.sites.find(p=>p.id===id)
  const name=id==='harbor'?'碼頭':s.name
  const spot=[s.x-100,s.z-90]
  const x=800+(s.obj.x-100)*20*closeScale,y=720+(s.obj.z-90-origin)*20*closeScale-117
  return {id,short,name,spot,x,y,caption,color,path}
 })
 function symbol(i,span){
  const s=sights[i],ns='http://www.w3.org/2000/svg'
  const svg=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path')
  svg.setAttribute('viewBox','0 0 32 32')
  svg.setAttribute('aria-hidden','true')
  for(const [key,val] of Object.entries({d:s.path,transform:'translate(4 4)',fill:'none',stroke:'#fffcef','stroke-width':'2.3','stroke-linejoin':'round','stroke-linecap':'round'}))p.setAttribute(key,val)
  svg.append(p);span.replaceChildren(svg)
 }
 function mark(c,i,active){
  const {x,y,path,color}=sights[i]
  c.save()
  c.translate(x,y);c.lineJoin=c.lineCap='round'
  const r=active?59:51
  c.fillStyle=active?'#ffcc3c':'#fffafa'
  c.beginPath();c.moveTo(-24,r-6);c.lineTo(0,r+27);c.lineTo(24,r-6);c.fill()
  if(active){
   c.fillStyle='#ffcc3c'
   c.beginPath();c.arc(0,0,r+17,0,PI*2);c.fill()
  }
  c.fillStyle='#fffafa';c.strokeStyle='#704e2838';c.lineWidth=5
  c.beginPath();c.arc(0,0,r+6,0,PI*2);c.stroke();c.fill()
  c.fillStyle=color;c.beginPath();c.arc(0,0,r,0,PI*2);c.fill()
  c.scale(r/16,r/16);c.translate(-12,-12)
  c.strokeStyle='#fffcef';c.lineWidth=2.3;c.stroke(new Path2D(path))
  c.restore()
 }
 function draw(ctx,bitmap,selected=-1,path=[],player=null,close=false){
  const scale=close?closeScale:1,top=close?origin:0
  const px=x=>800+20*(x-100)*scale,py=z=>720+20*(z-90-top)*scale
  if(close)ctx.drawImage(bitmap,800-800/scale,720+20*top-720/scale,1600/scale,1440/scale,0,0,1600,1440)
  else ctx.drawImage(bitmap,0,0)
  if(path.length){
   ctx.save();ctx.lineWidth=14;ctx.strokeStyle='#57301ac7';ctx.lineCap='round';ctx.lineJoin='round'
   ctx.beginPath()
   for(const {x,z} of path)ctx.lineTo(px(x),py(z))
   ctx.stroke()
   ctx.lineWidth=8;ctx.strokeStyle='#fff9cf';ctx.setLineDash([6,24]);ctx.stroke();ctx.restore()
  }
  ctx.save();ctx.textAlign='center';ctx.textBaseline='middle'
  if(close)sights.forEach((_,i)=>mark(ctx,i,i===selected))
  else stops.forEach(({x,y},j)=>{
   const active=j===selected,r=active?39:33
   ctx.fillStyle='#172b2b58';ctx.beginPath();ctx.arc(x,y+6,r+4,0,2*PI);ctx.fill()
   ctx.fillStyle='#fffceb';ctx.beginPath();ctx.arc(x,y,r+4,0,2*PI);ctx.fill()
   ctx.fillStyle=TownSurvey.districts[j].color;ctx.beginPath();ctx.arc(x,y,r,0,2*PI);ctx.fill()
   ctx.fillStyle='white';ctx.font='1000 44px Travel, sans-serif';ctx.fillText(j+1,x,y+2)
  })
  if(player){
   const x=px(player.x),y=py(player.z)
   for(const [r,fill] of [[27,'#163549'],[24,'#fffaf0'],[17,'#189de6']]){
    ctx.fillStyle=fill;ctx.beginPath();ctx.arc(x,y,r,0,2*PI);ctx.fill()
   }
  }
  ctx.restore()
 }
 return {art,stops,draw,sights,symbol}
})()
