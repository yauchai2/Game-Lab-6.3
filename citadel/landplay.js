'use strict'
// Timed terrain uses the arena's axes, not the camera's. Simulation, aiming,
// warnings and replays read the same small, serialisable encounter record.
const Landplay=(()=>{
 const places=['','潮線','菌傘','冰脊','風道']
 const tips=['','跟在白浪後，讓敵人迎浪','綠環護身，紫環亮起可打破菌傘','躲在冰柱背後，重擊可碎冰','沿箭尾順風跑，逆風換另一側']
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
  const from=terrain.zones[Math.max(0,stageNumber()-1)]||journey.rest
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
 function guarded(){
  return hero.inv>0||anim.id==='C08'||hero.immune>0
 }
 function chill(t){
  hero.chill=Math.max(t,hero.chill)
  if(prefs.motion)sparkle(hero.x,hero.y,'#adf3ff',5)
 }
 function partner(){
  const p=window.Duet?.actor()
  return p?.hp>0&&!p.roll&&!p.inv&&!(p.warm18>elapsedFight)?p:null
 }
 function tide(g){
  if(g.phase<1.35||g.phase>=5.91)return
  const p=partner()
  if(p&&!g.mateSweep&&wet(g,p)){g.mateSweep=true;p.chill=Math.max(p.chill,.38)}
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
   if(dist(hero,p)<171&&!hero.shield){grantShield(20,3);stageStats.land.shelter++}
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
   if(state.ready&&!p.cool&&d<p.r&&!hero.shield){
    grantShield(12,2.5);p.cool=period;stageStats.land.shelter++
   }
   if(!state.burst){p.burst=false;continue}
   if(p.burst)continue
   p.burst=true
   if(prefs.motion)burstVisual(p,132,'#e794fe')
   if(peer&&dist(peer,p)<=132&&!peer.ward)peer.chill=Math.max(peer.chill,.52)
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
  if(peer&&inside(peer)&&!(g.mateIce&1<<row.i)){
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

 // Ground decals are composited BEFORE red enemy warnings. White crests,
 // green pockets and segmented ice do not rely on colour alone.
 function trace(c,points,colour,size){
  c.beginPath()
  for(const [x,y] of points)c.lineTo(x,y)
  c.lineWidth=size;c.strokeStyle=colour;c.stroke()
 }
 function arrows(c,x,y,sign,col){
  for(let j=0;j<2;j++){
   const a=x+sign*j*19
   trace(c,[[a-12*sign,y-16],[a,y],[a-12*sign,y+16]],col,5)
  }
 }
 function surf(c,g){
  const r=g.r,t=g.phase,peak=front(g),bright=t>1.35
  c.globalAlpha=bound(Math.min(t*3,(6.35-t)*2),0,1)
  if(!c.globalAlpha)return
  for(let i=0;i<1+Number(g.pincer);i++){
   c.save();if(i)c.scale(-1,1)
   const u=Math.max(-r+48,peak)
   const fade=c.createLinearGradient(u-96,0,u+62,0)
   fade.addColorStop(0,'#5ecff400');fade.addColorStop(.55,'#139cdc87');fade.addColorStop(1,'#89f0fafa')
   c.fillStyle=fade;c.fillRect(u-96,-r,156,2*r)
   for(let j=0;j<2;j++){
    const a=[]
    for(let y=-r;y<=r+10;y+=10)a.push([u+48-j*21+7*Math.sin(y*.039+t*4),y])
    trace(c,a,j?'#c6fcffc2':'#f6ffff',j?3:6)
   }
   for(let y=-r+63;y<r;y+=197)arrows(c,u+(bright?86:121),y,1,'#ebfcff')
   c.restore()
  }
 }
 function blooms(c,g,nodes){
  for(const p of nodes){
   if(p.gone)continue
   const {u,v}=axis(g,p),{open,q,burst}=cap(g,p)
   const r=open?132:p.r
   if(!open&&p.cool)continue
   dot(c,u,v,r,r,open?burst?'#cf4adb88':'#b83fc73f':'#47ffb457')
   dot(c,u,v,r,r,open?'#712287':'#0e9075',7)
   dot(c,u,v,r-2,r-2,open?'#ffd1fb':'#c5ffce',3.8)
   if(open){
    const f=bound((q-2.65)/2.2,0,1)
    dot(c,u,v,r*f,r*f,'#ffedc5',4)
    for(let j=0;j<8;j++){
     const z=j*TAU/8
     dot(c,u+Math.cos(z)*105,v+Math.sin(z)*105,7,7,'#fff8d9')
    }
   }else{
    trace(c,[[u-13,v+52],[u+13,v+52]],'#f4fff8',7)
    trace(c,[[u,v+39],[u,v+65]],'#f4fff8',7)
   }
  }
 }
 function cracks(c,g,nodes){
  const row=ice(g),r=g.r
  if(row){
   const v=row.v,f=row.f,b=row.half
   c.fillStyle=f>.77?'#008fe999':'#5de6ff50';c.fillRect(-r,v-b,2*r,2*b)
   for(const side of [-1,1]){
    trace(c,[[-r,v+b*side],[r,v+b*side]],'#2265889f',9)
    trace(c,[[-r,v+b*side],[r,v+b*side]],'#eafdff',4)
   }
   const sweep=-r+2*r*Math.min(1,f/.77)
   c.save();c.beginPath();c.rect(-r,v-b,sweep+r,2*b);c.clip()
   for(let u=-r;u<r;u+=105){
    const w=Math.sin(u*.34),j=Math.cos(u*.09)
    const spine=[[u+24*j,v-b],[u-32*w,v-.48*b],[u+21*j,v+21*w],[u+34*w,v+b*.45],[u-20*j,v+b]]
    trace(c,spine,'#347e9bb5',6)
    trace(c,[spine[2],[u-41,v+32*j],[u-63,v+j*68]],'#3662809f',3)
    trace(c,spine,'#f4fffe',2.8)
   }
   c.restore()
   for(let x=-r+59;x<r;x+=110)arrows(c,x,v,1,'#ecffffc7')
  }
  for(const o of nodes)if(!o.gone){
   const {u,v}=axis(g,o)
   const light=c.createLinearGradient(u,0,u+252,0)
   light.addColorStop(0,'#04645eba');light.addColorStop(1,'#47dba87d')
   c.fillStyle=light;c.fillRect(u,v-61,252,122)
   trace(c,[[u,v-61],[u+252,v-61],[u+252,v+61],[u,v+61]],'#a7ffdb',4.6)
   c.save();c.translate(u+166,v);c.rotate(-Math.atan2(g.dy,g.dx))
   trace(c,[[-18,-17],[0,-25],[18,-17],[17,3],[10,15],[0,21],[-10,15],[-17,3],[-18,-17]],'#daffe4',5)
   c.restore()
  }
 }
 function gusts(c,g){
  const r=g.r,sign=g.phase>3.6?1:-1,q=g.phase-(sign>0?3.6:0)
  const h=r*.22,m=r*.34*sign,ready=q<.86
  c.globalAlpha=bound(Math.min(.48+q,(3.6-q)*5),0,1)
  c.fillStyle=ready?'#ffeb8c24':'#fff29a65';c.fillRect(-r,m-h,2*r,2*h)
  c.setLineDash(ready?[15,14]:[])
  for(const y of [m-h,m+h])trace(c,[[-r,y],[r,y]],'#ffeab2',4)
  c.setLineDash([])
  const u=ready||!prefs.motion?0:(q-.86)*230*sign%165
  for(let j=-r-110;j<r+110;j+=165){
   arrows(c,j+u,m,sign,'#9b6018ad')
   arrows(c,j+u,m-3,sign,'#fffce8')
   for(const s of [-1,1])trace(c,[[j+u-24,m+h*.54*s],[j+u+23,m+h*.54*s]],'#fffacbc7',3)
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
