'use strict'
// The game map and printable plan share the ground survey, buildings,
// camera and selection targets. No permanent overlay in town.
const Windcross=(()=>{
 const {PI,sin,cos,hypot}=Math
 const stops=TownSurvey.districts.map(({spot:[x,z]})=>({x:800+20*x,y:720+20*z}))
 function art(a=CityMap.create()){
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
  off.width=1120;off.height=1008
  const q=off.getContext('2d'),pixels=q.createImageData(off.width,off.height)
  const col=s=>parseInt(s,16)
  const bank=['92ce6c','d7dc68','98d578','98d27e','a8dc8d'].map(col)
  const water=[col('92ead2'),col('65d4ca'),col('59c0bb')]
  for(let n=0;n<off.width*off.height;n++){
   const x=n%1120/14-40,z=(n/1120|0)/14-36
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
  for(const [x,z] of [[-1.25,-2.176],[-6.45,5.83],[6.58,5.684],[6.17,-2.8]]){
   blob(x,z,1.53,1.53,'#fff7c9');blob(x,z,1.16,1.16,'#22766c');blob(x-.11,z-.15,.68,.68,'#68d8d1')
  }
  for(const d of [-1,1])blob(6.17+d*1.93,-2.8,.63,.63,'#ffd45e')
  roof(-.568,-28.825,3.81,2.15,-.108,['#9a4426','#e15e2d'])
  blob(-8.628,-27.831,1.98,1.98,'#d35632')
  for(let i=0;i<4;i++)symbol(-8.628,-27.831,.64+i*PI/2,1,()=>{
   line([[0,0],[0,3.21]],'#75462e',.29)
   line([[-.21,.81],[-.21,3.21]],'#fff0b7',.64)
  })
  blob(-8.628,-27.831,.47,.47,'#ffcb39')
  roof(-30.221,-6.706,4.02,3.75,-.28,['#e2631f','#ffa631'])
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
 function draw(ctx,bitmap,selected=-1,path=[],player=null){
  ctx.drawImage(bitmap,0,0)
  if(path.length){
   ctx.save();ctx.lineWidth=14;ctx.strokeStyle='#57301ac7';ctx.lineCap='round';ctx.lineJoin='round'
   ctx.beginPath()
   for(const {x,z} of path)ctx.lineTo((x-60)*20,(z-54)*20)
   ctx.stroke()
   ctx.lineWidth=8;ctx.strokeStyle='#fff9cf';ctx.setLineDash([6,24]);ctx.stroke();ctx.restore()
  }
  ctx.save();ctx.textAlign='center';ctx.textBaseline='middle'
  stops.forEach(({x,y},j)=>{
   const active=j===selected,r=active?39:33
   ctx.fillStyle='#172b2b58';ctx.beginPath();ctx.arc(x,y+6,r+4,0,2*PI);ctx.fill()
   ctx.fillStyle='#fffceb';ctx.beginPath();ctx.arc(x,y,r+4,0,2*PI);ctx.fill()
   ctx.fillStyle=TownSurvey.districts[j].color;ctx.beginPath();ctx.arc(x,y,r,0,2*PI);ctx.fill()
   ctx.fillStyle='white';ctx.font='1000 44px Travel, sans-serif';ctx.fillText(j+1,x,y+2)
  })
  if(player){
   const x=(player.x-60)*20,y=(player.z-54)*20
   for(const [r,fill] of [[27,'#163549'],[24,'#fffaf0'],[17,'#189de6']]){
    ctx.fillStyle=fill;ctx.beginPath();ctx.arc(x,y,r,0,2*PI);ctx.fill()
   }
  }
  ctx.restore()
 }
 return {art,stops,draw}
})()
