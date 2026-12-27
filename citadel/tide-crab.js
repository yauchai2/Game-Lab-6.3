'use strict'
// The controller stores no Object3Ds, closures, input state or wall clock.
// A wrist, its shore post and its HUD all refer to one progress slot.
const TideCrab=(()=>{
 const acts=['','解開腕扣','登背鬆索','借浪敲鐘']
 const names={slam:'落鉗',rake:'貼橋橫掃',surge:'潮水回灌',lean:'抖甲',rope:'牽索',brood:'寄生回縮',echo:'回聲浪',pinch:'雙鉗夾岸',peal:'最後的長鳴'}
 const span={slam:1.2,rake:1.35,surge:1.5,lean:1.45,rope:1.1,brood:1.28,echo:1.3,pinch:1.2,peal:1.6}
 const crossing=13.62,changeAt=.58
 const cur=()=>Tide.arena()?.boss
 const slot=(b,side)=>b.act===3?4:(b.act-1)*2+(side>0?1:0)
 const sideOf=i=>i===4?0:i%2?1:-1
 const alive=(b,side)=>b.left[slot(b,side)]>.0001
 const open=(b,i)=>b.opens[i]>elapsedFight
 const target=(i)=>mobs.find(m=>m.tideSlot===i&&!m.alias&&m.hp>0)
 const center=(side,act)=>act===1?Tide.here(side*5.42,-1.85):act===2?Tide.here(side*4.64,-1.25):Tide.here(0,-2.23)
 function valid(b,roster,landed,level){
  const point=p=>Number.isFinite(p?.x)&&Number.isFinite(p.y)
  if(!b||![1,2,3].includes(b.act)||typeof b.duo!=='boolean'||b.live!==(b.state==='live')||
     !['rise','live','cross','end'].includes(b.state)||![b.age,b.at,b.index,b.next,b.spill,b.slowAt].every(Number.isFinite))return false
  const stats=health(b.duo,level)
  if(![b.left,b.max,b.opens].every(v=>Array.isArray(v)&&v.length===5&&v.every(Number.isFinite))||
     b.left.some((v,i)=>v<0||v>b.max[i]||b.max[i]!==stats[i]||i<2*(b.act-1)&&v>0))return false
  if(![b.sweep,b.foam,b.scars,b.claws,b.stopped,b.broke].every(Array.isArray)||
    b.sweep.length>6||b.foam.length>35||b.scars.length>2||b.claws.length!==2||
    b.stopped.length!==2||b.broke.length>5||!b.attacks||!b.gates)return false
  if(![...b.claws,...b.scars,...b.foam].every(v=>point(v?.p)))return false
  if(b.state==='cross'&&(!point(b.walk)||b.second!=null&&!point(b.second)||b.next<=0||b.act>2)||b.state==='end'&&b.left.some(Boolean))return false
  if(b.sweep.some(z=>!Object.hasOwn(names,z.kind)||!point(z.p)||!Number.isFinite(z.at+z.end+z.r)||
    z.duration!==span[z.kind]||![-1,1].includes(z.side)))return false
  if(b.broke.some(q=>!Number.isInteger(q.slot)||b.left[q.slot]!==0)||new Set(b.broke.map(q=>q.slot)).size!==b.broke.length)return false
  if([...roster,...landed.map(a=>a.enemy)].some(m=>!point(m)||m.leech!=null&&(!point(m.mooring)||b.act!==2||![2,3].includes(m.leech))))return false
  if(!b.live)return !roster.length&&!landed.length
  return b.left.every((v,i)=>!v||Math.floor(i/2)!==b.act-1||
   roster.filter(m=>m.tidePart&&m.tideSlot===i&&!m.alias&&Math.abs(m.hp-v)<.001).length===1)
 }
 const health=(duo,level=Dungeons.level())=>[4790,4790,5080,5080,17280].map(n=>Math.round(n*(duo?1.45:1)*(1+.16*level)))
 const broodHealth=duo=>Math.round((duo?357:248)*(1+.16*Dungeons.level()))
 // Snapshot both seats once, at the first appearance. Switching seats or
 // losing a connection must never add or remove progress on an existing boss.
 function begin(p){
  const duo=Duet.active(),max=health(duo)
  const b=p.boss={act:1,age:0,duo,max,left:[...max],opens:[0,0,0,0,0],at:elapsedFight,live:false,
   state:'rise',index:0,next:0,spill:0,sweep:[],foam:[],scars:[],claws:[],gates:{},stopped:[0,0],
   broke:[],solved:0,attacks:{},weak:0,crushed:0,returns:0,whiff:0,slowAt:0,hit:0,show:0,marks:[]}
  remaining=0;waveSize=5
  b.claws=[{p:center(-1,1),side:-1},{p:center(1,1),side:1}]
  Tide.flash('馱燈巨蟹  ·  潮音燈港',2.62)
  TideSound.play('wave',.72)
  hero.inv=3;clearActions()
 }
 function create(i,pos,alias=false){
  const b=cur()
  const body=mob(0,pos.x,pos.y)
  Object.assign(body,{tidePart:true,tideSlot:i,alias,practice:true,elite:false,hp:b.left[i],max:b.max[i],cast:999,braced:false})
  mobs.push(body)
  return body
 }
 function brood(b,i,side){
  for(let j=0;j<8;j++){
   const v=j%4,k=j>>2
   const p=Tide.here(side*(1.05+v*1.42),.34+k*1.23-.14*Math.cos(v*2.41)+.14*side)
   const m=mob(2,p.x,p.y)
   const n=broodHealth(b.duo)
   Object.assign(m,{leech:i,slot19:j,mooring:loc(p),hp:n,max:n,elite:false,cast:999,practice:true})
   landings.push({enemy:m,age:-k*.35,warning:.25,show:.24})
  }
 }
 function engage(b){
  b.state='live';b.live=true;b.at=elapsedFight;b.index=0;b.next=.46;b.age=0
  b.sweep=[];b.scars=[];b.gates={};b.slowAt=elapsedFight;b.pushUntil=0;b.title=''
  if(b.act===3)create(4,center(0,3))
  else for(const side of [-1,1]){
   const i=slot(b,side)
   create(i,center(side,b.act))
   if(b.act===2)brood(b,i,side)
  }
  if(b.act>1)Tide.placeHero(0,3)
  Tide.flash(['','引鉗落地  ·  攻擊繩扣','打絞盤或清除索蠹','迎浪翻滾  ·  震開鐘殼'][b.act],2.24)
  hero.inv=Math.max(hero.inv,.85)
 }
 function splash(p,kind,side=0){
  const b=cur()
  if(!b)return
  if(b.foam.length>=32)b.foam.shift()
  b.foam.push({p:loc(p),kind,side,at:elapsedFight})
 }
 function share(i,value){
  for(const m of mobs)if(m.tideSlot===i)m.hp=value
 }
 function chip(b,i,value,p){
  if(b.left[i]<=0||!b.live||value<=0)return
  const left=b.left[i]=Math.max(0,b.left[i]-value)
  share(i,left);b.slowAt=elapsedFight
  if(left>.0001)return
  b.left[i]=0;share(i,0)
  const side=sideOf(i)
  b.broke.push({slot:i,at:elapsedFight,method:i===4?(b.returns?'return':'bell'):i<2?(open(b,i)?'wrist':'post'):b.unwind?'brood':'winch'})
  b.solved++
  splash(p,i===4?'chime':'break',side)
  if(i!==4){
   TideSound.play('snap',.89,p)
   Tide.flash(i<2?'腕繩鬆開':'絞盤已解開',1.3)
   for(const m of mobs)if(m.leech===i)m.hp=0
   landings=landings.filter(a=>a.enemy.leech!==i)
   b.sweep=b.sweep.filter(a=>a.side!==side||b.act===3)
   b.scars=b.scars.filter(a=>a.side!==side)
   b.claws[side>0?1:0].released=elapsedFight
  }
  if(b.act===3||!alive(b,-1)&&!alive(b,1))b.pending=true
 }
 // Candidate aliases can be struck by the same segment. Reject the second
 // contact before gainEnergy, hit reactions or a damage receipt.
 function accept(m,event,s,source){
  const b=cur()
  if(!b?.live||b.pending||b.left[m.tideSlot]<=0)return false
  const i=m.tideSlot
  if(i>1)return true
  if(event&&typeof event==='object'&&!event.tide){
   const flag='扣'+i
   if(event[flag]!=null&&event[flag]!==m.uid)return false
   event[flag]=m.uid
  }
  const tag=i+'|'+(event?.tide?'r'+event.token+'-'+event.pass:s?.i?'g'+s.i.uid+'-'+s.casts:event?.duet?'mate':source||'contact')
  const old=b.gates[tag]
  if(old&&old.uid!==m.uid&&elapsedFight-old.at<.068)return false
  b.gates[tag]={uid:m.uid,at:elapsedFight}
  return true
 }
 // Calibrated once against weapon cadence. A shell has the same progress
 // for every player. Added equipment always retains its relative benefit.
 const shellContact={knight:.937,warrior:.759,mage:1.214,ranger:.722,assassin:.833}
 function incoming(m,n,event){
  const b=cur()
  if(!event?.tide)n*=shellContact[event?.duet?Duet.actor()?.role:job]||1
  if(open(b,m.tideSlot)){n*=1.5;b.weak+=n}
  if(b.spill>0){n+=b.spill;b.spill=0;b.transferred=true}
  return n
 }
 function contact(m,value){
  const b=cur(),i=m.tideSlot
  const over=value-b.left[i]
  if(over>0&&i!==4&&!b.transferred)b.spill=Math.min(580,over)
  b.transferred=false;b.hit=elapsedFight;b.last=i
  if(!m.ring19||elapsedFight>m.ring19){
   splash(m,'tap',sideOf(i));m.ring19=elapsedFight+.13
   TideSound.play('tap',.21,m)
  }
  chip(b,i,value,m)
 }
 function leech(m){
  const b=cur(),i=m.leech
  if(!b||m.unwound||i==null||!b.left[i])return
  m.unwound=true;b.crushed++
  const winch=target(i)
  if(winch)splash(m,'line',sideOf(i))
  b.unwind=true;chip(b,i,b.max[i]/8,winch||m);b.unwind=false
 }
 function schedule(b,kind,side,delay=0,index=0){
  const duration=span[kind],at=elapsedFight+delay
  const anchor=loc(hero)
  let p=anchor,r=1.68,dir=side
  if(kind==='slam'){
   p=b.slowAt+14<elapsedFight?center(side,1):anchor
   r=1.64
  }else if(kind==='rake'){p=Tide.here(side*4.95,0);r=5.08}
  else if(kind==='surge'){p=b.scars.find(q=>q.side===side)?.p||center(side,1);r=1.18}
  else if(kind==='lean'){p=Tide.here(0,0);r=8.6}
  else if(kind==='rope'){p=center(side,2);r=.63}
  else if(kind==='brood'){p=Tide.here(side*3.4,.94);r=2.03}
  else if(kind==='echo'){p=Tide.here(b.whiff>=2?0:Math.sin(b.index*1.71)*3.5,0);r=1.4}
  else if(kind==='pinch'){p=Tide.here(side*4.52,0);r=3.88}
  else if(kind==='peal'){p=Tide.here((index-1)*5.32,0);r=2.37}
  b.sweep.push({kind,side,p,r,dir,at,duration,end:at+duration,index,resolved:false,forced:kind==='slam'&&elapsedFight-b.slowAt>14})
 }
 function attack(b){
  let side=b.index%2?1:-1
  if(!alive(b,side))side=-side
  const kind=(b.act===1?['slam','rake','surge','slam']:b.act===2?['lean','rope','brood','rope']:['echo','pinch','echo'])[b.index% (b.act===3?3:4)]
  b.index++
  b.next=b.age+({slam:4.28,rake:3.08,surge:3.6,lean:3.6,rope:2.6,brood:2.9,echo:5.3,pinch:4.2}[kind])
  schedule(b,kind,side)
  if(kind==='pinch')schedule(b,kind,-side,.75,1)
  if(kind==='surge'&&alive(b,-side)&&b.scars.length>1)schedule(b,kind,-side,.6,1)
 }
 function react(b,side,p,length){
  const i=slot(b,side)
  b.opens[i]=elapsedFight+length
  splash(p,'open',side)
  if(i<2){
   const arm=b.claws[side>0?1:0]
   arm.p=loc(p);arm.until=b.opens[i]
   for(const a of mobs)if(a.tideSlot===i&&a.alias)a.hp=0
   if(dist(p,center(side,1))>48)create(i,p,true)
  }
 }
 function unsafe(w,p){
  const a=Tide.at(p),b=Tide.at(w.p)
  switch(w.kind){
   case 'rake':case 'surge':case 'pinch':case 'peal':return Math.abs(a.x-b.x)<w.r
   case 'rope':return along(p,w.p,Tide.here(-w.side*5.44,2.87))<w.r*METRE
   case 'echo':return Math.abs(a.x-b.x)>w.r
   case 'lean':return false
   default:return dist(p,w.p)<w.r*METRE
  }
 }

 function resolve(b,w){
  w.resolved=true
  const {kind,side,p}=w,m=target(slot(b,side))
  if(!m||!b.live||m.hp<=0)return
  const t=elapsedFight,brace=guardActive()&&t-hero.blockTime<=perfectSpan
  const roll=anim.id==='C08'&&hero.inv>0
  const mate=Duet.actor()
  if(kind==='slam'){
   react(b,side,p,2.8)
   b.scars=b.scars.filter(v=>v.side!==side)
   b.scars.push({p:loc(p),side})
   if(!unsafe(w,hero)&&dist(hero,p)<125&&brace)afterParry(true)
   if(prefs.motion)cameraKick=Math.max(cameraKick,1.04)
  }
  if(kind==='rake'){
   const scar=b.scars.find(v=>unsafe(w,v.p))
   if(scar)react(b,side,scar.p,3.8)
  }
  if(kind==='lean'){b.pushUntil=t+1.4;b.pushDir=side}
  if(kind==='echo'){
   const returned=brace||roll&&!unsafe(w,hero)&&vector(hero.dir).y<-.5||
    mate?.hp>0&&mate.roll>0&&!unsafe(w,mate)&&mate.vec?.y<-.5
   if(returned){
    b.whiff=0;b.returns++
    react(b,0,center(0,3),3.5)
    splash(p,'return');Tide.flash('回聲反擊  ·  鐘殼鬆動',1.44)
    if(brace)afterParry(true)
   }else b.whiff++
  }
  const damage=({slam:29,rake:24,surge:22,lean:0,rope:22,brood:20,echo:29,pinch:31,peal:26})[kind]
  let pos=p
  if(kind==='echo')pos=Tide.here(0,-1.2)
  splash(pos,kind,side)
  TideSound.play(['echo','surge','brood','peal'].includes(kind)?'wave':kind==='lean'||kind==='rope'?'rope':'slam',kind==='slam'?.94:.7,p)
  if(!damage)return
  const strike=(actor,j)=>{
   if(!actor||actor.hp<=0||!unsafe(w,actor))return
   if(kind==='pinch'&&b.stopped[j]>t)return
   if(!j&&kind==='echo'&&brace)return
   if(kind==='pinch')b.stopped[j]=t+1
   if(j)Duet.hurt(m,damage)
   else attackPlayer(m,damage,false,false,{tide:kind})
  }
  strike(mate,1)
  if(phase==='fight')strike(hero,0)
 }
 function transition(b){
  b.pending=false;b.live=false;b.age=0
  b.sweep=[];b.pushUntil=0
  b.state=b.act===3?'end':'cross'
  b.walk=loc(hero)
  const mate=Duet.actor()
  b.second=mate?loc(mate):null
  b.next=b.act===3?2.38:2.5
  Tide.clearSurface();clearActions()
  hero.inv=3;hero.dash=0
  if(b.act!==3){
   Tide.flash(b.act===1?'沿桅杆登上背甲':'浮橋升起  ·  前往港鐘',2.02)
   TideSound.play('wave',.75);playMove('A02','N')
  }else{
   playMove('A08','N');Tide.flash('港鐘再次響起',2.3)
   splash(center(0,3),'chime');TideSound.play('bell',.97)
  }
 }
 function tick(p,dt){
  const b=p.boss,t=elapsedFight
  b.foam=b.foam.filter(v=>t-v.at<1.45)
  if(b.pending){transition(b);return}
  b.age+=dt
  if(!b.live){
   if(b.state==='rise'&&b.age+1e-8>=2.8)engage(b)
   else if(b.state==='cross'){
    // Both docks are drawn throughout the crossing. Rebase positions
    // together on the plank. The controls never change their forward axis.
    const u=bound(b.age/b.next,0,1)
    const walk=(actor,start,x)=>{
     const a=Tide.at(start),step=bound(u/.42,0,1)
     const turn=step*step*(3-2*step)
     const z=u<.42?a.z+(-4.13-a.z)*step:-4.13-(crossing-7.13)*(u-.42)/.58
     Object.assign(actor,Tide.here(a.x+(x-a.x)*turn,z+(u>=changeAt?crossing:0)))
    }
    walk(hero,b.walk,0)
    const partner=Duet.actor()
    if(partner)walk(partner,b.second??b.walk,1.1)
    if(u>=1-1e-8){b.act++;engage(b)}
   }else if(b.state==='end'&&b.age+1e-8>=b.next)b.done=true
   return
  }
  for(const m of mobs)if(m.tidePart||m.leech!=null){
   m.flash=Math.max(0,m.flash-dt);m.wet=Math.max(0,m.wet-dt)
   m.immune=Math.max(0,m.immune-dt);m.frozen=Math.max(0,m.frozen-dt)
   if(m.tidePart){
    if(m.alias&&!open(b,m.tideSlot))m.hp=0
    else Object.assign(m,m.alias?b.claws[m.tideSlot].p:center(sideOf(m.tideSlot),b.act))
   }else{
    m.walk+=dt*4
    m.x=m.mooring.x+Math.sin(t*2.3+m.slot19)*6
    m.y=m.mooring.y+Math.cos(t*3.2+m.slot19*.91)*6
   }
  }
  if(b.act===3&&b.left[4]<=b.max[4]*.25&&!b.peal&&!b.sweep.length){
   b.peal=true
   for(let j=0;j<3;j++)schedule(b,'peal',1,j*.59,j)
   b.next=b.age+4.05
  }else if(b.age+1e-8>=b.next&&!b.sweep.length)attack(b)
  if(b.pushUntil>t)for(const h of [hero,Duet.actor()]){
   if(h&&h.hp>0&&h.inv<=0){h.x+=b.pushDir*93*dt;constrain(h)}
  }
  for(const a of b.sweep){
   if(a.resolved||a.at>t)continue
   if(!a.announced){
    b.attacks[a.kind]=(b.attacks[a.kind]||0)+1
    a.announced=true
    TideSound.play('rope',.47,a.p)
   }
   if(a.kind==='slam'&&!a.forced&&t<=a.end-.45){
    a.p=loc(hero)
   }
   if(t+1e-8>=a.end)resolve(b,a)
   if(phase!=='fight'||b.pending)return
  }
  b.sweep=b.sweep.filter(a=>!a.resolved)
  if(Math.floor(t*2)!==Math.floor((t-dt)*2))
   for(const [k,v]of Object.entries(b.gates))if(v.at<t-.4)delete b.gates[k]
 }
 function skip(){
  const b=cur()
  if(b?.state==='rise'){b.age=2.8;return true}
  return false
 }
 return {crossing,changeAt,begin,valid,accept,incoming,contact,leech,tick,skip,cur,unsafe,acts,names,span,center,open,alive,slot,sideOf}
})()
