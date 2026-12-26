'use strict'
// Timed terrain uses the arena's axes, not the camera's. Simulation, aiming,
// warnings and replays read the same small, serialisable encounter record.
const Landplay=(()=>{
 const places=['','潮線','菌傘','冰脊','風道']
 const tips=['','跟在白浪後，讓敵人迎浪','綠環護身，紫環亮起可打破菌傘','躲在冰柱背後，重擊可碎冰','跟著金葉順風跑，逆風換另一側']
 const period=7.2
 function themes(c,n,w,seed){
  if(n===12){
   // Alternate two already learnt rules. The final leg weaves them in time,
   // so a cover obstacle never obscures a moving safe corridor.
   const random=Adventure8.rng(seed,1,731),first=c||1+Math.floor(random()*4)
   const next=Adventure8.choice([1,2,3,4].filter(v=>v!==first),random)
   return w<=4?[first]:w<=8?[next]:[first,next]
  }
  if(c===4&&n===10&&w>=7)return w===10?[4,1,3]:[4,w===7?1:3]
  return c?[c]:[]
 }
 function upcoming(w=wave){
  if(typeof Longway!=='undefined'&&Longway.active()&&w<=12){
   const c=Longway.current(w),prev=Longway.current(w-2)
   return [...new Set([c,w>=9?prev:0])].filter(Boolean)
  }
  return Techniques.enabled()&&!trial&&!lab?themes(journey.chapter,Dungeons.size(),w,journey.seed):[]
 }
 const forecast=(w=wave)=>upcoming(w).map(j=>places[j]).join('、')
 function setup(a){
  const list=upcoming()
  if(!list.length)return
  const z=destination(),r=(z.r-.68)*METRE,rng=Adventure8.dice(736)
  const from=run.return18!=null?journey.rest:terrain.zones[Math.max(0,stageNumber()-1)]||journey.rest
  const angle=Math.atan2(z.z-from.z,z.x-from.x)+PI*(rng()<.5?.5:-.5)
  const g=a.ground15={...toGame(z),r,angle,list,cycle:-1,phase:0,
   advanced:wave>=3||Dungeons.size()===12,flanks:wave>=6||Dungeons.size()===12,
   fixtures:a.nodes.map(p=>({x:p.x,y:p.y})),rubble:[]}
  stageStats.land={list,turns:0,tide:0,wet:0,shelter:0,burst:0,cover:0,broken:0,cold:0,wind:0}
  turn(a,g,0)
 }
 function read(){
  if(phase!=='fight'||!leg.active||lab||trial)return null
  return Adventure8.state()?.ground15||null
 }
 function turn(a,g,k){
  const c=g.list[k%g.list.length],flip=g.advanced&&k%2===1
  const theta=g.angle+(flip?PI:0)+(g.flanks&&k%3===2?PI/2:0)
  g.dx=Math.cos(theta);g.dy=Math.sin(theta);g.cycle=k
  g.pincer=c===1&&g.flanks&&k%2===1
  if(g.kind!==c){
   g.kind=c
   a.nodes=(c===3||c===2)?g.fixtures.map((p,i)=>({...p,slot:i,r:c===2?83:40,cool:0,gone:g.rubble.includes(c*10+i)})):[]
  }
  g.swept=g.mateSweep=false;g.shivers=g.mateIce=0
  stageStats.land.turns++
 }
 function axis(g,p){
  const x=p.x-g.x,y=p.y-g.y
  return {u:x*g.dx+y*g.dy,v:y*g.dx-x*g.dy}
 }
 function world(g,u,v){
  return {x:g.x+u*g.dx-v*g.dy,y:g.y+u*g.dy+v*g.dx}
 }
 // The travelling wave retreats well before the clock wraps. Both currents
 // end at the gold sandbar, leaving a safe central step on double tides.
 function front(g,t=g.phase){
  const end=g.pincer?-115:g.r+80
  return -g.r-80+(end+g.r+80)*bound((t-1.35)/4.55,0,1)
 }
 function wet(g,p){
  const u=axis(g,p).u
  return Math.abs((g.pincer?-Math.abs(u):u)-front(g))<=53
 }
 // Factor out the pulse so rendering cannot advance a bloom.
 function cap(g,p){
  const q=(g.phase+(g.advanced?p.slot*2.2:0))%period
  return {q,open:q>=2.65&&q<5.5,burst:q>=4.85&&q<5.5,ready:q<2.65||q>=6}
 }
 function ice(g){
  const q=(g.phase-.85)/1.85,i=Math.floor(q)
  if(i<0||i>2)return null
  return {i,f:q-i,v:(i-1)*g.r*.60,half:g.r*.302}
 }
 function shade(g,p,nodes){
  const b=axis(g,p)
  return nodes.some(o=>{
   if(o.gone)return false
   const a=axis(g,o)
   return b.u>a.u&&b.u<a.u+252&&Math.abs(a.v-b.v)<61
  })
 }
 function wind(g,p){
  const v=axis(g,p).v
  if(Math.abs(Math.abs(v)-.34*g.r)>g.r*.22)return 0
  const second=g.phase>3.6,q=g.phase-(second?3.6:0)
  if(q<.86||q>3.42)return 0
  const sign=second?1:-1
  return Math.sign(v)===sign?sign:0
 }
 function stride(x,y,dt,p=hero){
  const g=read()
  if(!g||g.kind!==4||p===hero&&!walking.includes(anim.id))return 1
  const sign=wind(g,p)
  if(!sign)return 1
  const tail=sign*(g.dx*x+g.dy*y)/(Math.hypot(x,y)||1)
  if(tail>.4&&p===hero)stageStats.land.wind+=dt
  return 1+(tail>0?.39:.19)*tail
 }
 function pace(g,p){
  const sign=wind(g,p)
  if(!sign)return 1
  return 1+.27*sign*bound((axis(g,hero).u-axis(g,p).u)/Math.max(1,dist(hero,p)),-1,1)
 }
 const leading=()=>hero.hp>0&&!window.Duet?.leadDown?.()
 function guarded(){
  return !leading()||hero.inv>0||anim.id==='C08'||hero.immune>0
 }
 function chill(t){
  hero.chill=Math.max(t,hero.chill)
  if(prefs.motion)sparkle(hero.x,hero.y,'#adf3ff',5)
 }
 // Dodging keeps an ally safe from hazards, but must not prevent them
 // picking up the ward on the same patch of ground.
 function partner(){
  const p=window.Duet?.actor()
  return p?.hp>0?p:null
 }
 const vulnerable=p=>p&&!p.roll&&!p.inv&&!(p.warm18>elapsedFight)
 function tide(g){
  if(g.phase<1.35||g.phase>=5.91)return
  const p=partner()
  if(vulnerable(p)&&!g.mateSweep&&wet(g,p)){g.mateSweep=true;p.chill=Math.max(p.chill,.38)}
  if(!g.swept&&wet(g,hero)&&!guarded()){
   g.swept=true;stageStats.land.tide++;chill(.38)
  }
  for(const m of mobs)if(m.tide15!==g.cycle&&wet(g,m)){
   m.tide15=g.cycle;m.wet=Math.max(1.65,m.wet)
   m.rates??=new Map()
   m.rates.set(.4,elapsedFight+1.2)
   m.slow=Math.max(m.slow,1.2);m.rate=Math.max(m.rate,.4);stageStats.land.wet++
   if(prefs.motion)sparkle(m.x,m.y,'#8ff6ff',3)
  }
 }
 function breakNode(g,p){
  if(p.gone)return
  p.gone=true;g.rubble.push(g.kind*10+p.slot)
  stageStats.land.broken++
  if(g.kind===3){
   for(const m of mobs)if(m.k!==3&&dist(m,p)<145)m.frozen=Math.max(m.frozen,.82)
   effect('burst',p.x,p.y,.35,{r:139,color:'#a7edff'});sound('glacial',p.x)
  }else{
   for(const m of mobs)if(m.k!==3&&dist(m,p)<168)m.stun=Math.max(1.15,m.stun)
   burstVisual(p,162,'#a9ffba')
   if(leading()&&dist(hero,p)<171&&!hero.shield){grantShield(20,3);stageStats.land.shelter++}
   const ally=partner()
   if(ally&&dist(ally,p)<171)ally.ward=Math.max(ally.ward,3)
   sound('resonance',p.x)
  }
 }
 function spores(g,nodes,dt){
  for(const p of nodes){
   if(p.gone)continue
   p.cool=Math.max(0,p.cool-dt)
   const d=dist(p,hero),state=cap(g,p)
   if(mobs.some(m=>m.fire>0&&dist(m,p)<p.r)){breakNode(g,p);continue}
   const peer=partner()
   if(peer&&state.ready&&!peer.ward&&dist(peer,p)<p.r&&p.wardAt18!==g.cycle){
    peer.ward=2.5;p.wardAt18=g.cycle
   }
   if(state.ready&&!p.cool&&d<p.r&&leading()&&!hero.shield){
    grantShield(12,2.5);p.cool=period;stageStats.land.shelter++
   }
   if(!state.burst){p.burst=false;continue}
   if(p.burst)continue
   p.burst=true
   if(prefs.motion)burstVisual(p,132,'#e794fe')
   if(vulnerable(peer)&&dist(peer,p)<=132&&!peer.ward)peer.chill=Math.max(peer.chill,.52)
   if(d<=132&&!guarded()&&!hero.shield){stageStats.land.burst++;chill(.52)}
   for(const m of mobs)if(m.k!==3&&dist(m,p)<=132)m.stun=Math.max(.57,m.stun)
  }
 }
 function attack(h,d,reach,angle,heavy=false,fire=false){
  const g=read()
  if(!g||g.kind!==2&&!(g.kind===3&&heavy))return
  for(const p of Adventure8.state().nodes){
   if(p.gone||!heavy&&!fire&&!cap(g,p).open)continue
   const l=dist(p,h)
   if(l>reach+30||l>32&&(p.x-h.x)*d.x+(p.y-h.y)*d.y<l*Math.cos(angle))continue
   breakNode(g,p)
  }
 }
 function frost(g,nodes){
  const row=ice(g)
  if(!row||row.f<.77)return
  const inside=p=>Math.abs(axis(g,p).v-row.v)<=row.half
  const peer=partner()
  if(vulnerable(peer)&&inside(peer)&&!(g.mateIce&1<<row.i)){
   g.mateIce|=1<<row.i
   if(!shade(g,peer,nodes))peer.chill=Math.max(peer.chill,.55)
  }
  if(inside(hero)&&!guarded()&&!(g.shivers&1<<row.i)){
   g.shivers|=1<<row.i
   if(shade(g,hero,nodes))stageStats.land.cover++
   else{stageStats.land.cold++;chill(.55)}
  }
 }
 function tick(a,dt){
  const g=a.ground15,t=Math.max(0,elapsedFight-a.origin),k=Math.floor(t/period)
  if(g.cycle!==k)turn(a,g,k)
  g.phase=t-k*period
  if(g.kind===1)tide(g)
  if(g.kind===2)spores(g,a.nodes,dt)
  if(g.kind===3)frost(g,a.nodes)
 }

 // Render on the ground before enemy warnings. The centre of each coloured
 // band is the same moving front used by wet(), ice() and wind(). Contrasting
 // silhouettes carry the same information when motion or colour is reduced.
 function trace(c,points,colour,size){
  c.beginPath()
  for(const [x,y] of points)c.lineTo(x,y)
  c.lineWidth=size;c.strokeStyle=colour;c.stroke()
 }
 function pool(c,x,y,r,inner,rim){
  const grad=c.createRadialGradient(x,y,0,x,y,r)
  grad.addColorStop(0,inner);grad.addColorStop(.77,rim);grad.addColorStop(1,'#ffffff00')
  dot(c,x,y,r,r,grad)
 }
 // A wind-borne leaf. The pale curled tail is visible even on grass with
 // very little contrast. Its tip always points in the direction of travel.
 function leaf(c,x,y,size,roll,fill='#ffd256',edge='#975120'){
  c.save();c.translate(x,y);c.rotate(roll);c.scale(size,size)
  c.fillStyle=fill;c.strokeStyle=edge;c.lineWidth=2.3
  c.beginPath();c.moveTo(19,0);c.bezierCurveTo(2,-11,-10,-16,-19,0)
  c.bezierCurveTo(-6,13,5,7,19,0);c.closePath();c.fill();c.stroke()
  trace(c,[[-23,3],[-6,-1],[9,-1]],'#fff8cb',2.8)
  c.restore()
 }
 function surf(c,g){
  const r=g.r,t=g.phase,peak=front(g),drift=prefs.motion?t*3.5:0
  c.globalAlpha=bound(Math.min(t*3,(6.35-t)*2),0,1)
  if(!c.globalAlpha)return
  for(let i=0;i<1+Number(g.pincer);i++){
   c.save();if(i)c.scale(-1,1)
   const u=Math.max(-r+24,peak),fade=c.createLinearGradient(u-92,0,u+63,0)
   fade.addColorStop(0,'#00acb700');fade.addColorStop(.28,'#0070b47a')
   fade.addColorStop(.82,'#23d7edd1');fade.addColorStop(.91,'#b9fff4af');fade.addColorStop(1,'#ffffff00')
   c.fillStyle=fade;c.fillRect(u-92,-r,155,2*r)
   const crest=y=>7*Math.sin(y*.04+drift)+3*Math.sin(y*.11-drift*.54)
   const wave=[]
   for(let y=-r;y<=r+8;y+=8)wave.push([u+44+crest(y),y])
   trace(c,wave,'#00698378',11);trace(c,wave,'#f8ffff',6)
   for(let j=0;j<2;j++){
    const step=j?161:119
    for(let y=-r;y<=r;y+=step){
     const v=y+Math.sin(y*.42)*20
     const x=u+(j?-41:16)+crest(v)
     const run=step*(.39+.19*Math.sin(v*13+drift*.35))
     c.beginPath();c.moveTo(x-7,v);c.quadraticCurveTo(x+18,v+run*.5,x-12,v+run)
     c.strokeStyle=j?'#c6fcff9e':'#ffffffc7';c.lineWidth=j?3:4;c.stroke()
     dot(c,x-10,v+run+14,5,6,'#fafcffd6')
     dot(c,x-19,v+run+23,2.6,3.4,'#ffffffe6')
     if(!j)dot(c,u+40+crest(v),v,9,13,'#f5ffff')
    }
   }
   // A small shoal ahead of the foam is the wind-up, not an extra hazard.
   for(let v=-r+80;v<r;v+=240){
    const x=u+74+5*Math.sin(v+drift)
    trace(c,[[x-12,v-12],[x+2,v],[x-12,v+12]],'#03667c7f',6)
    trace(c,[[x-12,v-12],[x+2,v],[x-12,v+12]],'#fffceb',3)
   }
   c.restore()
  }
 }
 function blooms(c,g,nodes){
  for(const p of nodes){
   if(p.gone)continue
   const {u,v}=axis(g,p),{open,q,burst,ready}=cap(g,p)
   const r=open?132:p.r
   const second=partner()
   if(!open&&(!ready||p.cool&&(!second||second.ward||p.wardAt18===g.cycle)))continue
   // A spent cap cannot strike twice. Keep its sleeping interval clear.
   if(open&&p.burst&&burst)continue
   if(open){
    const f=bound((q-2.65)/2.2,0,1)
    pool(c,u,v,r,'#72157149','#ff82cc42')
    dot(c,u,v,r,r,'#551951',7.7)
    dot(c,u,v,r,r,'#ffa7d8',3.65)
    c.beginPath();c.arc(u,v,r-7,-PI*.5,TAU*f-PI*.5)
    c.strokeStyle='#fff1c4';c.lineWidth=4;c.stroke()
    for(let j=0;j<6;j++){
     const rad=r-7-6*f
     c.save();c.translate(u,v);c.rotate(TAU*j/6)
     trace(c,[[rad+6,-7],[rad-4,0],[rad+6,7]],'#51183b',7)
     trace(c,[[rad+6,-7],[rad-4,0],[rad+6,7]],'#ffedc3',4);c.restore()
    }
   }else{
    pool(c,u,v,r,'#32746719','#96ffcc3d')
    c.save();c.lineCap='round'
    for(let i=0;i<4;i++){
     c.beginPath();c.arc(u,v,r,PI*i*.5+.21,PI*(i+1)*.5-.21)
     c.lineWidth=7.4;c.strokeStyle='#125455db';c.stroke()
     c.lineWidth=3.6;c.strokeStyle='#c8ffda';c.stroke()
    }
    c.restore()
   }
  }
 }
 function cracks(c,g,nodes){
  const row=ice(g),r=g.r
  if(row){
   const v=row.v,f=row.f,b=row.half,split=f>=.77
   const blue=c.createLinearGradient(0,v-b,0,v+b)
   blue.addColorStop(0,'#00afd646');blue.addColorStop(.14,split?'#007fbcab':'#24bddc4b')
   blue.addColorStop(.56,split?'#0083c08c':'#23b2d640');blue.addColorStop(.91,split?'#00b5c798':'#54c6ea43')
   blue.addColorStop(1,'#007bb255')
   c.fillStyle=blue;c.fillRect(-r,v-b,2*r,2*b)
   for(const side of [-1,1]){
    const edge=[]
    for(let u=-r;u<r+16;u+=16)edge.push([u,v+(b+4*Math.sin(u*.72)+2*Math.cos(u*.14))*side])
    trace(c,edge,'#16607899',6);trace(c,edge,'#efffff',3.2)
   }
   const sweep=-r+2*r*Math.min(1,f/.77)
   c.save();c.beginPath();c.rect(-r,v-b,sweep+r,2*b);c.clip()
   const fault=[]
   for(let u=-r;u<r+75;u+=47){
    const w=Math.sin(u*.37),j=Math.cos(u*.077)
    const x=u+11*w,y=v+(.21*j-.13*w)*b
    fault.push([x,y])
    if(w>.12){
     const dir=j>0?1:-1
     const branch=[[x,y],[x-13,v+b*.48*dir],[x+31*j,v+b*.7*dir],[x+17,v+b*dir]]
     trace(c,branch,split?'#075e8cba':'#269bc994',5)
     trace(c,branch,'#eeffff',1.7)
     trace(c,[branch[1],[x-46,v+b*.68*dir],[x-55,v+b*.84*dir]],'#efffffdb',2.7)
    }
   }
   trace(c,fault,split?'#07669e':'#177eaaa9',split?13:7)
   trace(c,fault,'#c7ffff',split?5.7:3.7);c.restore()
  }
  for(const o of nodes)if(!o.gone){
   const {u,v}=axis(g,o)
   c.save();c.translate(u,v)
   // A wind shadow with a soft end, broken snow edge and less blowing
   // powder behind the pillar. The two long lips mark the 122-wide shelter.
   const wake=c.createLinearGradient(0,0,254,0)
   wake.addColorStop(0,'#01465da8');wake.addColorStop(.55,'#07898883')
   wake.addColorStop(.9,'#0b8c8365');wake.addColorStop(1,'#1ed7bc1c')
   // The ice itself cannot enter the sheltered rectangle. Cut the fissure
   // out of this layer before drawing the snow banks and any enemy warnings.
   c.save();c.globalCompositeOperation='destination-out';c.fillStyle='#000'
   c.fillRect(0,-61,252,122);c.restore()
   c.beginPath();c.moveTo(0,-28);c.bezierCurveTo(42,-70,155,-51,225,-59)
   c.quadraticCurveTo(252,-28,248,0);c.quadraticCurveTo(254,37,213,58)
   c.bezierCurveTo(173,50,43,73,0,33);c.closePath();c.fillStyle=wake;c.fill()
   for(let j=0;j<5;j++){
    const x=40+43*j,y=(j%2?-1:1)*(22+7*Math.cos(j))
    c.beginPath();c.moveTo(x-13,y+2)
    c.quadraticCurveTo(x,y-5,x+16,y-2);c.strokeStyle='#d6fffda6';c.lineWidth=3;c.stroke()
   }
   for(const flip of [-1,1]){
    c.save();c.scale(1,flip)
    const edge=[[8,53],[44,59],[81,56],[142,61],[184,58],[224,59],[244,53]]
    trace(c,edge,'#058774bf',6);trace(c,edge,'#edfff5',3)
    for(let j=0;j<8;j++){
     const x=18+j*27+5*flip
     const f=5+3*Math.sin(j*2+flip)
     dot(c,x,60,f*1.9,f,'#ecffffdf')
    }
    c.restore()
   }
   c.translate(157,0);c.rotate(-Math.atan2(g.dy,g.dx))
   const sign=[[-18,-17],[0,-25],[18,-17],[17,3],[10,15],[0,21],[-10,15],[-17,3],[-18,-17]]
   trace(c,sign,'#076a6899',8);trace(c,sign,'#f6ffdf',4.2)
   c.restore()
  }
 }
 function gusts(c,g){
  const r=g.r,sign=g.phase>3.6?1:-1,q=g.phase-(sign>0?3.6:0)
  const h=r*.22,m=r*.34*sign,ready=q<.86
  c.globalAlpha=bound(Math.min(.48+q,(3.6-q)*5),0,1)
  c.translate(0,m);c.scale(sign,1)
  const tint=c.createLinearGradient(0,-h,0,h)
  tint.addColorStop(0,'#fffdd900');tint.addColorStop(.3,ready?'#ffb13314':'#ffca4146')
  tint.addColorStop(.68,ready?'#ffe69f2d':'#fbdf6470');tint.addColorStop(1,'#ffffce00')
  c.fillStyle=tint;c.fillRect(-r,-h,2*r,2*h)
  const u=ready||!prefs.motion?0:(q-.86)*214
  for(let j=-1;j<=1;j++){
   const gap=j?251:207,travel=(u*(1+.13*j)+j*77)%gap
   for(let t=-r-gap*2;t<r+gap;t+=gap){
    const x=t+travel,y=j*h*.65+11*Math.sin(.021*x+j*.8)
    c.beginPath();c.moveTo(x-(j?101:153),y+8)
    c.bezierCurveTo(x-85,y-26,x-63,y+18,x-26,y)
    c.strokeStyle='#a26c262e';c.lineWidth=6;c.stroke()
    c.strokeStyle=ready?'#fffeefa3':'#ffffec';c.lineWidth=j?2.7:3.6;c.stroke()
    if(!j)leaf(c,x,y,1.18,Math.cos(x*.046)*.21,'#ffc44a')
    else{
     if(Math.sin(.021*x+j)>.75)leaf(c,x,y,.77,Math.cos(x*.021)*.15,'#ffe590','#c78924')
     else dot(c,x-7,y-4,4,4,'#fffbdf')
     dot(c,x-29,y+8,2.8,3,'#fff3d0')
    }
   }
  }
 }
 function draw(c,g,nodes){
  c.save();c.translate(g.x,g.y);c.rotate(Math.atan2(g.dy,g.dx))
  c.lineJoin='round';c.lineCap='round'
  c.beginPath();c.arc(0,0,g.r,0,TAU);c.clip()
  if(g.kind===1)surf(c,g)
  if(g.kind===2)blooms(c,g,nodes)
  if(g.kind===3)cracks(c,g,nodes)
  if(g.kind===4)gusts(c,g)
  c.restore()
 }
 return {forecast,upcoming,read,setup,tick,attack,stride,pace,draw,tips,axis,world,wind,cap,ice,front,period}
})()
