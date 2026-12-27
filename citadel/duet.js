'use strict'
// One simulation, one world, two independent rigs. Coordinates are in battle
// units, including in the harbour. The transport only ever supplies buttons.
const Duet=window.Duet=(()=>{
 const styles={
  knight:  {name:'守望',note:'揮劍震退，替兩人擋下一擊',reach:105,beat:.48,hit:1.06,lo:2,cd:6,tone:'#ffd164'},
  warrior: {name:'落雷斧',note:'重斧震地，擊暈身邊敵人',reach:122,beat:.7,hit:1.48,lo:3,cd:5,tone:'#ff9851'},
  mage:    {name:'霜橋',note:'冰晶在敵人間跳躍，留下一片寒霜',reach:380,beat:.62,hit:1.2,lo:1,cd:5.5,tone:'#b8ecff'},
  ranger:  {name:'分羽',note:'向前齊射，箭矢穿過整排敵人',reach:420,beat:.44,hit:.86,lo:1,cd:4,tone:'#b9f577'},
  assassin:{name:'掠影',note:'閃至敵人身旁，斬擊後短暫無敵',reach:97,beat:.29,hit:.64,lo:1,cd:4.5,tone:'#91f8ec'}
 }
 let role='ranger',mode='',mate=null,anchor,saveLead=null,help=0,clock=0,rest=0,wasFighting=false,observed
 let pick=-1,agreed=-1,hand='',oldMask=0,queued=0,mask=0
 const active=()=>!!mode&&!lab&&!trial&&!ended()
 const leadDown=()=>!!saveLead&&active()
 const actor=()=>active()?mate:null
 const canInvite=()=>initialized&&!trial&&!lab&&!drag&&!ended()&&!clearing&&!window.skillLab
 const owner=()=>atHome()?toGame(Town.where):hero
 const arena=()=>phase==='fight'&&leg?.active
 const floor=()=>atHome()?Town.map.walk:walkmap
 const position=p=>world3D.project(p.x/METRE,p.y/METRE,2.56)
 const alone=()=>!active()||!mate||mate.hp<=0
 const body=n=>n===1?hero:mate
 const accent=['#ffd15f','#72f4e5']
 function resetKeys(){mask=queued=oldMask=0;if(mate){mate.hold=0;mate.forward=null}}
 function read(bits){
  // Latch the rising edge for a tap between two simulation frames.
  queued|=bits&~mask;mask=bits
 }
 function place(){
  const lead=owner(),grid=floor()
  if(!grid||!lead)return
  const origin=toMetres(lead)
  for(const [dx,dz] of [[1.65,.58],[-1.65,.58],[0,-1.68],[0,1.68],[0,0]]){
   const pos=grid.slide(origin.x,origin.z,dx,dz,.42)
   if((dx||dz)&&Math.hypot(pos.x-origin.x,pos.z-origin.z)<1.1)continue
   Object.assign(mate,toGame(pos));break
  }
  if(arena())groundBody(mate)
  mate.appeared=elapsed;mate.inv=Math.max(mate.inv,.76)
 }
 function recruit(){
  const base=guild[role],max=base.life
  mate={role,branch:base.kit[0].id,max,hp:max,x:0,y:0,inv:.85,ward:0,cd:0,dash:0,swing:0,flash:0,chill:0,
   hold:0,roll:0,streak:0,id:'A01',t:0,dir:'S',ability:0}
  anchor=hero;observed=floor();saveLead=null;help=rest=0;hand='';wasFighting=false
  place()
 }
 // A seat belongs to the current leg. Pairing again (even in another
 // class) carries injuries and dodge recovery. Cooldowns count simulation
 // time, not how long an invitation was open. Never serialize the channel,
 // player controls, names, addresses or the opponent's active casts.
 const bounded=(n,max)=>Number.isFinite(n)?bound(n,0,max):0
 function remember(){
  if(!active()||phase!=='fight'||!mate||!wasFighting||anchor!==hero)return
  const p=mate,at=elapsedFight
  const abilities=jobs.map((k,j)=>k===role?at+p.ability:bounded(leg.seat18?.abilities?.[j],at+8))
  leg.seat18={at,health:p.hp/p.max,x:p.x,y:p.y,abilities,
   cd:p.cd,dash:p.dash,inv:p.inv,chill:p.chill,ward:p.ward,guard:p.guard18||0,warm:p.warm18||0}
 }
 function provision(p){
  const life=guild[role].life+Math.round(Math.max(0,hero.max-guild[job].life)*.65)
  p.hp=bound(life-(p.max-p.hp),1,life);p.max=life
  p.cd=p.dash=p.ability=p.roll=p.warm18=p.guard18=p.ward=0
  p.cast=p.echo18=null;p.inv=.95;p.intro=elapsed
  const slot=leg.seat18
  if(!slot||!Number.isFinite(slot.health)||slot.at>elapsedFight||!(slot.at>=0))return
  const delay=elapsedFight-slot.at
  p.hp=slot.health>0?Math.max(1,Math.round(life*bounded(slot.health,1))):0
  for(const k of ['cd','dash','inv','chill','ward'])p[k]=bounded(slot[k]-delay,8)
  p.guard18=bounded(slot.guard,elapsedFight+6);p.warm18=bounded(slot.warm,elapsedFight+6)
  p.ability=bounded(slot.abilities?.[jobs.indexOf(role)]-elapsedFight,styles[role].cd)
  if(dist(slot,hero)<METRE*10&&!Dungeons.out(slot.x,slot.y)&&
     walkmap.canWalk(slot.x/METRE,slot.y/METRE,.42)){p.x=slot.x;p.y=slot.y}
  if(!p.hp)p.id='A07'
 }
 function fallback(){
  // One emergency hand-off per leg, shared by reload and disconnect. If
  // a second cable drops while down, leave a dodge window but no free heal.
  hero.hp=leg.relief18?1:Math.max(hero.hp,Math.ceil(hero.max*.32))
  hero.inv=1.6;leg.relief18=true;saveLead=null;help=0
  freeHand();playMove('F08')
 }
 function tune(m){
  if(!m||m.hp<=0||m.practice||m.crystal||m.carrier)return
  const factor=active()?(m.k===3?1.56:m.elite?1.49:1.34):1
  if((m.pairScale||1)===factor)return
  const max=Math.max(1,Math.round(m.max*factor/(m.pairScale||1)))
  m.hp=m.hp/m.max*max;m.max=max;m.pairScale=factor
 }
 function retune(){
  if(phase!=='fight')return
  for(const m of mobs)tune(m)
  for(const a of landings)tune(a.enemy)
 }
 function start(kind,key){
  if(!canInvite()||!jobs.includes(key)||!['couch','host'].includes(kind))return false
  if(mode)return mode===kind&&key===role
  mode=kind;role=key
  settling=null;resetKeys();freeHand();recruit()
  // The arrival frame can be painted before the next simulation step.
  // A returning seat must already carry its injuries and recovery there,
  // even if the connection closes again before that first step.
  if(phase==='fight'&&leg?.seat18){provision(mate);wasFighting=true}
  retune()
  return true
 }
 function stop(){
  remember()
  if(saveLead&&phase==='fight')fallback()
  if(mode==='couch')CouchPads.clear()
  settling=null;mode='';saveLead=null;mate=anchor=observed=null;help=0;agreed=pick=-1
  resetKeys();freeHand();retune();marks()
 }
 function restore(v){
  // Input devices and peers never survive reload. A live fight must always
  // be completable alone, even if the other player cannot return.
  saveLead=null;help=0
  if(v.leadWaiting&&hero.hp<=1)fallback()
  if(mode)recruit()
  retune()
 }
 function aim(m){
  if(alone())return hero
  if(saveLead)return mate
  if(m.wind)return m.wind.pair?mate:hero
  // The opening lesson faces P1. Stopping at P2's shoulder makes its
  // first target unreachable for a stationary bow or spear thrust.
  if(FirstSteps.inviting(m))return hero
  const hd=dist(m,hero),pd=dist(m,mate)
  if(pd<hd*.91&&clearShot(m,mate,.13))return mate
  return hero
 }
 function down(m,damage,ram,zone,dir){
  if(alone()||saveLead)return false
  saveLead={m,damage,ram,zone,dir}
  hero.hp=1;hero.inv=14;hero.pending=null;hero.glide=null
  freeHand();help=0;clock=12
  playMove('A07',dir);sound('alert',hero.x)
  return true
 }
 function revive(n){
  const h=body(n)
  h.hp=Math.max(h.hp,Math.ceil(h.max*.35));h.inv=2
  if(n===1){saveLead=null;freeHand();playMove('F08')}
  else{h.roll=0;h.id='F08';h.t=0}
  help=0;sound('rescue18',h.x)
  effect('nova',h.x,h.y,.48,{color:'#9affda',r:88,inner:70})
 }
 function defeated(){
  const d=saveLead
  if(!d)return
  saveLead=null;hero.hp=0;hero.inv=0
  loseEncounter(d.m,d.damage,d.ram,d.zone,d.dir)
 }
 function rescue(dt){
  if(!saveLead&&mate.hp>0){help=0;return}
  if(saveLead&&mate.hp<=0)return defeated()
  if(saveLead&&(clock-=dt)<=0)return defeated()
  const ally=saveLead?1:2
  const together=dist(hero,mate)<=104&&clearShot(hero,mate)
  help=bound(help+(together?dt/1.08:-dt*1.8),0,1)
  if(help>=1)revive(ally)
 }
 function hurt(m,value=0,ice=false,ram=false){
  if(alone()||phase!=='fight'||mate.inv>0||(!value&&m.cool>0))return
  if(!value)m.cool=m.k===3?1.18:1.05
  const p=mate,base=guild[role],raw=value||((m.k===3?18:7)+wave*.94)*(ram?1.3:m.elite?1.14:1)
  const loss=Math.max(1,Math.round(raw*Dungeons.power()-base.armour))
  p.inv=.53
  if(p.ward>0){p.ward=0;sound('guard',p.x);effect('nova',p.x,p.y,.3,{r:63,inner:48,color:'#a3eeff'});return}
  p.hp=Math.max(0,p.hp-loss);p.flash=.14
  if(ice)p.chill=2
  effect('text',p.x,p.y-98,.65,{str:'−'+loss,color:'#ff855f'})
  Keepsakes.cold(p);sound('hurt',p.x)
  if(!p.hp){
   p.cast=null;p.roll=p.t=help=0;p.id='A07'
   if(saveLead)defeated()
  }
 }
 function rush(m,c,prev){
  if(!alone()&&!c.mateTouched&&along(mate,prev,m)<(m.k===3?53:35)){
   c.mateTouched=true;hurt(m,0,false,true)
  }
 }
 function drop(p,prev){
  if(p.back||alone()||along(mate,prev,p)>=25)return false
  if(!saveLead&&along(hero,prev,p)<25&&dist(prev,hero)<=dist(prev,mate))return false
  hurt({...p.owner,cool:0});return true
 }
 function danger(a){if(!alone()&&exposed(mate,a))hurt(a.m,a.damage,a.ice)}
 function strike(m,value,event){
  if(alone()||saveLead||value<1)return value
  const side=event?.duet?2:1
  // The close succession of two different players' strikes creates a
  // single break. No recursive hit or second roll of loot is involved.
  if(m.struckBy&&m.struckBy!==side&&elapsedFight-m.struckAt<.86&&rest<=0){
   rest=2.65
   Borrow.care(mate)
   m.stun=Math.max(m.stun,m.k===3?.14:.55)
   m.breakUntil=Math.max(m.breakUntil||0,elapsedFight+1.15)
   mate.ability=Math.max(0,mate.ability-1)
   effect('combo',m.x,m.y-102,.76,{str:'合擊',color:'#85fff3'})
   effect('nova',m.x,m.y,.32,{r:86,inner:61,color:'#85fff3'});sound('stagger',m.x)
   stageStats.duet=(stageStats.duet||0)+1
   value+=Math.min(hero.power*1.1,value*.77+8)
  }
  m.struckBy=side;m.struckAt=elapsedFight
  return value
 }
 const targets=(p,r)=>nearest(p).filter(m=>!m.crystal&&dist(m,p)<=r&&clearShot(p,m,.13))
 function pose(p,id,dt,rate=1){
  if(id!==p.id){p.id=id;p.t=0}
  const life=model.moves[id].n/20
  p.t+=dt*rate
  if(model.moves[id].loop)p.t%=life
  else p.t=Math.min(life-.001,p.t)
 }
 function cast(p,special){
  const skill=styles[role],ranged=skill.reach>=300
  const range=special?({assassin:263,warrior:180,knight:165,mage:420,ranger:465})[role]:skill.reach
  const victim=targets(p,range+14)[0]
  if(!victim&&special&&!['knight','warrior'].includes(role))return
  const a=victim?direction(victim.x-p.x,victim.y-p.y):vector(p.dir)
  p.dir=facing(a.x,a.y)
  const beat=special?.56:skill.beat/Math.min(1.32,1+(wave-1)*.035)
  const id=special?(ranged?'E02':'D08'):ranged?'E01':(++p.streak%3===0?'D01':p.streak%2?'A04':'A05')
  p.cast={a,id,range,special,beat,at:0,fired:false}
  p.t=0;p.cd=beat
  if(special)p.ability=skill.cd
 }
 function fire(p,c){
  const skill=styles[role],color=skill.tone,s=c.special,v=targets(p,c.range+15)
  const power=(17+.48*hero.power+2.4*(wave-1))*(1+Math.min(.34,(hero.max-guild[job].life)*.0015))
  const arc=m=>((m.x-p.x)*c.a.x+(m.y-p.y)*c.a.y)/Math.max(.01,dist(m,p))
  const flash=(a,b)=>effect('bolt',a.x,a.y-36,.2,{tx:b.x,ty:b.y-37,color})
  function blow(m,k,chill=0){
   hit(m,Math.max(1,Math.round(power*k)),color,chill,null,'同行・'+guild[role].name,
    {duet:true,from:loc(p),type:p.branch,contact:true,heavy:s})
  }
  Landplay.attack(p,c.a,c.range,1.05,s,role==='mage'&&s)
  if(s){
   sound('forge',p.x)
   if(role==='knight'||role==='warrior'){
    effect('nova',p.x,p.y,.45,{r:c.range,inner:c.range-24,color})
    if(role==='knight'){
     p.ward=5
     if(!saveLead)grantShield(hero.shield+Math.ceil(hero.max*.11),5)
    }
    for(const m of v){
     if(m.k!==3){m.stun=Math.max(m.stun,role==='warrior'?1.4:.67);m.wind=null}
     if(role==='knight'&&m.k!==3){
      const a=direction(m.x-p.x,m.y-p.y)
      const target={x:m.x+58*a.x,y:m.y+58*a.y}
      stopAtWall(m,target);Object.assign(m,target);constrain(m)
     }
     blow(m,role==='warrior'?2.85:1.63)
    }
   }else if(role==='mage'){
    let from=p
    const struck=new Set()
    for(let i=0;i<5;i++){
     const next=targets(from,i===0?c.range:160).find(m=>!struck.has(m))
     if(!next)break
     struck.add(next);flash(from,next);blow(next,1.93,.55)
     effect('nova',next.x,next.y,.43,{r:78,color,inner:40})
     for(const other of targets(next,79))if(!struck.has(other))blow(other,.43,.37)
     from=next
    }
   }else if(role==='ranger'){
    const spread=wave<3?3:wave<6?5:7
    const angle=Math.atan2(c.a.y,c.a.x),done=new Set()
    for(let i=0;i<spread;i++){
     const t=angle+(i-(spread-1)*.5)*.23
     const end={x:p.x+c.range*Math.cos(t),y:p.y+c.range*Math.sin(t)}
     stopAtWall(p,end,.09);flash(p,end)
     for(const m of v)if(!done.has(m)&&along(m,p,end)<41){blow(m,2.46);done.add(m)}
    }
   }else if(v[0]){
    const a=direction(v[0].x-p.x,v[0].y-p.y),end={x:v[0].x-36*a.x,y:v[0].y-36*a.y}
    stopAtWall(p,end);flash(p,end);Object.assign(p,end);groundBody(p)
    p.inv=.77
    for(const m of targets(p,109)){flash(p,m);blow(m,m===v[0]?3.15:1.18)}
   }
   if(skill.reach>=300&&v[0])c.center=loc(v[0])
   Borrow.trace(p,c,v,power)
   return
  }
  const list=v.filter(m=>arc(m)>(skill.reach>=300?.7:-.13)).slice(0,skill.lo)
  for(const m of list){
   if(skill.reach>=300)flash(p,m)
   blow(m,skill.hit,role==='mage'?.12:0)
  }
  Borrow.trace(p,c,list,power)
  if(!list.length&&skill.reach>=300){
   const end={x:p.x+c.a.x*skill.reach,y:p.y+c.a.y*skill.reach}
   stopAtWall(p,end);flash(p,end)
  }
 }
 function move(p,dt,bits,press){
  const x=+!!(bits&2)-!!(bits&1),y=+!!(bits&8)-!!(bits&4),steering=!!(x||y)
  const field=phase==='fight',inTown=atHome()
  const k=guild[role]
  if(press&32)p.forward=vector(p.dir)
  if(p.forward&&steering)p.forward=direction(x,y)
  if(!(bits&32))p.forward=null
  p.hold=p.forward?p.hold+dt:0
  const run=p.hold>=.16,moving=steering||run
  const v=steering?direction(x,y):p.forward||vector(p.dir)
  let speed=(inTown?265:240*k.speed)*(run?1.55:1)*(p.chill>0?.6:1)
  if(field&&moving&&!p.roll)speed*=Landplay.stride(v.x,v.y,dt,p)
  if(press&32&&field&&p.dash<=0){
   p.cast=null;p.dash=k.dash;p.inv=.39;p.roll=.37;p.vec=v;p.dir=facing(v.x,v.y)
   p.t=0;sound('dash',p.x);Borrow.roll(p);Keepsakes.dodge(p,hazards.some(a=>exposed(p,a)))
  }
  if(p.roll>0){
   const t=1-p.roll/.37
   p.roll=Math.max(0,p.roll-dt)
   speed=550+363*Math.sin(t*PI)
   pose(p,'C08',dt,model.moves.C08.n/7.45)
  }else{
   if(moving&&!p.cast)p.dir=facing(v.x,v.y)
   if(field&&p.cd<=0&&!p.cast){
    if((bits|press)&64&&p.ability<=0)cast(p,true)
    else if((bits|press)&16)cast(p,false)
   }
   if(p.cast){
    const c=p.cast
    c.at+=dt;speed*=.67
    pose(p,c.id,dt,model.moves[c.id].n/(20*c.beat))
    if(!c.fired&&c.at>=c.beat*.36){c.fired=true;fire(p,c)}
    if(c.at>=c.beat-.004)p.cast=null
   }else pose(p,moving?(run?'A02':'C01'):'A01',dt,run?1.21:1.1)
  }
  if(moving||p.roll>0){
   const a=p.roll>0?p.vec:v,step=speed*dt/METRE
   const next=floor().slide(p.x/METRE,p.y/METRE,a.x*step,a.y*step,.415)
   const dest=toGame(next),r=dist(owner(),dest)
   if(window.Tide?.arena()||r<9.2*METRE||r<=dist(owner(),p))Object.assign(p,dest)
  }
  if(arena())Dungeons.boundary(p)
 }
 const offering=()=>phase==='shop'&&!bought&&offers.length===4&&window.TrailUI?.active()
 function marks(){
  for(const b of document.querySelectorAll('.finds .fieldDrop[data-loot]')){
   const n=+b.dataset.loot,id=offers[n]
   if(mode&&n===pick&&id){
    b.dataset.mate=n===agreed?'yes':'pick'
    b.dataset.borrow='2P '+Borrow.labelFor(id,run.borrow18?.at(-1)===Borrow.letters(id))+(n===agreed?' ✓':'')
   }else{delete b.dataset.mate;delete b.dataset.borrow}
  }
 }
 function borrow(id){
  if(!active())return
  Borrow.award(hand===wave+'|'+offers.join()&&agreed>=0?offers[agreed]:id)
  agreed=pick=-1;hand='';marks()
 }
 function offerKey(){
  const next=wave+'|'+offers.join()
  if(hand!==next){hand=next;pick=agreed=-1;marks()}
 }
 function choose(j,confirm=false){
  if(!active()||!offering()||j<0||j>3||!Number.isInteger(j))return
  offerKey()
  pick=j;if(confirm){agreed=j;sound('socket')}
  marks()
 }
 // Keep the four drops in front of the party clear. Take a short, walkable
 // step to the side during the existing finish animation. Never force a
 // path through a prop, or delay choosing, borrowing or turning the page.
 let settling
 function meetBeside(p){
  const a=toMetres(hero),b=toMetres(p),dx=b.x-a.x,dz=b.z-a.z
  if(Math.abs(dx)>4.6||(dz<-.12&&Math.hypot(dx,dz)>2.65)||(Math.abs(dx)>1.52&&dz<.36))return
  const sign=dx<0?-1:1
  for(const [x,z] of [[1.98,-.36],[-1.98,-.36],[1.73,.06],[-1.73,.06],[1.45,-1.32],[-1.45,-1.32]]){
   const u=a.x+x*sign,v=a.z+z
   if(!walkmap.canWalk(u,v,.44)||!walkmap.direct(b.x,b.z,u,v,.42))continue
   if(!walkmap.direct(a.x,a.z,u,v,.38))continue
   const dest=toGame({x:u,z:v})
   if(Dungeons.out(dest.x,dest.y))continue
   if(dist(p,hero)>1.12*METRE&&along(hero,p,dest)<1.05*METRE)continue
   return dest
  }
 }
 function gather(p,dt){
  if(settling?.actor!==p||settling.leg!==leg){
   settling={actor:p,leg,spot:meetBeside(p)}
   if(!prefs.motion&&settling.spot)Object.assign(p,settling.spot)
   p.roll=p.hold=0;p.cast=p.forward=null
  }
  const q=settling.spot
  if(q){
   const d=dist(p,q)
   if(d>2){
    const step=Math.min(d,dt*METRE*7.5)
    const dx=(q.x-p.x)/d,dy=(q.y-p.y)/d
    const next=walkmap.slide(p.x/METRE,p.y/METRE,dx*step/METRE,dy*step/METRE,.415)
    const dest=toGame(next)
    if(dist(dest,q)<d-.1){
     Object.assign(p,dest);p.dir=facing(dx,dy)
     pose(p,'A02',dt,1.25)
     return
    }
   }
   settling.spot=null
  }
  p.dir=p.x<hero.x?'SE':'SW'
  pose(p,'A01',dt)
 }
 function tick(dt){
  if(!active())return
  if(anchor!==hero){recruit();retune()}
  const p=mate,field=phase==='fight'
  if(observed!==floor()){observed=floor();place()}
  if(wasFighting!==field){
   if(field){
    provision(p)
   }else{
    if(saveLead)revive(1)
    p.hp=Math.round(Math.min(p.max,Math.max(.61*p.max,p.hp+32)));p.cast=null;p.roll=0
   }
   wasFighting=field
  }
  const press=queued|(mask&~oldMask);oldMask=mask;queued=0
  const offer=offering()
  if((offer||clearing>0&&wave!==Dungeons.size())&&p.hp>0)gather(p,dt)
  else settling=null
  if(offer){
   p.hold=0;p.forward=null
   offerKey()
   if(press&15)choose(pick===-1?(press&5?3:0):(4+pick+(press&5?-1:1))%4)
   if(press&16)choose(Math.max(0,pick),true)
   return
  }
  if(hand){hand='';pick=agreed=-1;marks()}
  if(!field&&!atCamp()||clearing>0)return
  for(const k of ['inv','cd','ability','ward','dash','flash','chill'])p[k]=Math.max(0,p[k]-dt)
  rest=Math.max(0,rest-dt)
  if(field){
   rescue(dt)
   Borrow.tick(p)
   if(phase!=='fight')return
  }
  // Do not permanently leave a fallen companion behind a locked gate.
  if(window.Tide?.arena()){
   if(!Tide.canAct()){p.cast=null;p.roll=0;pose(p,p.hp>0?'A01':'A07',dt);return}
  }else if(dist(p,owner())>10.1*METRE)place()
  if(p.hp<=0){pose(p,'A07',dt);return}
  move(p,dt,mask,press)
  if(!field&&atHome()){
   const q=toMetres(p)
   TownLife.step(q,1)
   if(press&16)TownLife.touch(TownLife.closest(q),1)
  }
  if(field){
   for(let i=coins.length-1;i>=0;i--)if(elapsed-(coins[i].born??-1)>.19&&dist(coins[i],p)<54)collectCoin(coins.splice(i,1)[0])
  }
 }
 function frame(state,span){
  if(!active()||!mate||!state.hero||state.homecoming||modal==='viewer'||anchor!==hero)return
  const p=mate,q=toMetres(p),delta={x:q.x-state.x,z:q.z-state.z}
  if(!state.port19&&Math.hypot(delta.x,delta.z)>11||state.panel)return
  const id=p.id,t=p.t
  state.partner=Contact.pose({...q,role:p.role,branch:p.branch,id,t,index:Math.floor(t*20),dir:resolveDir(id,p.dir),flash:p.flash>0},true)
  if(state.port19)return
  // Keep both travellers on a portrait screen when a landmark eases
  // the camera sideways. For a long horizontal split, widen a little.
  if(narrow){
   const visible=Math.min(.42,innerWidth/innerHeight*676/1200)
   const needed=(Math.abs(delta.x)+2.68)/(span*visible)
   state.zoom=Math.max(state.zoom,needed)
   const slack=Math.max(0,(span*state.zoom*visible-Math.abs(delta.x)-2.68)/2)
   state.offsetX=bound(state.offsetX||0,-slack,slack)
  }
  state.offsetX=(state.offsetX||0)+delta.x*.5
  state.offsetZ=(state.offsetZ||0)+delta.z*.5
  state.zoom=Math.max(state.zoom||1,1.02+Math.min(.25,Math.hypot(delta.x,delta.z)*.026))
 }
 // Off-screen or overlapping travellers need a locator. Keep a little
 // hysteresis at the edge of a crossing so the two shapes do not flicker.
 let crossing=false,remembered,markUntil=0,side=1
 function markers(first,second,size){
  const dx=second.x-first.x,dy=second.y-first.y
  if(remembered!==mate){
   remembered=mate;crossing=false;markUntil=0;side=1
  }
  const near=Math.abs(dx)<size*(crossing?2.95:2.48)&&Math.abs(dy)<size*(crossing?3.92:3.2)
  if(near&&!crossing)markUntil=elapsed+1.16
  crossing=near
  if(Math.abs(dx)>size*.42)side=dx<0?-1:1
 }
 const hud=(target=ctx)=>drawRings(target)
 function drawRings(ctx){
  if(!active()||!mate||!world3D?.state?.partner||modal)return
  const lead=owner(),heads=[position(lead),position(mate)],size=bound(world3D.units*.56,17,30)
  markers(heads[0],heads[1],size)
  const half=narrow?Math.min(600,innerWidth/innerHeight*338):600
  ctx.save()
  for(const n of [1,2]){
   const p=n===1?lead:mate,col=accent[n-1],a=heads[n-1],down=n===1?!!saveLead:!mate.hp
   const b=world3D.project(p.x/METRE,p.y/METRE,.07)
   const sign=n===1?-side:side,outside=Math.abs(b.x-600)>half-9||a.y>671||b.y<5
   const edge=outside?Math.atan2((a.y+b.y)*.5-338,b.x-600):0
   const dx=sign*(crossing?Math.max(0,28-.5*Math.abs(heads[1].x-heads[0].x)):0)
   const x=bound(a.x+dx,638-half,562+half),y=bound(a.y-4,18,640)
   ctx.save()
   ctx.lineCap='round'
   // One broad gold stitch, two short turquoise stitches. They stay
   // recognisable in greyscale, even when two feet share a position.
   if(outside||crossing||down||job===mate.role||elapsed-mate.appeared<1.6){
    const start=sign===1?.34:PI-1.39
    ctx.beginPath()
    if(outside){
     ctx.save();ctx.translate(x,y+22);ctx.rotate(edge)
     ctx.moveTo(-4,-6);ctx.lineTo(3,0);ctx.lineTo(-4,6);ctx.restore()
    }else{
     const span=n===1?1.05:.38
     ctx.ellipse(b.x,b.y,size,size*world3D.sn,0,start,start+span)
     if(n===2){
      const t=start+1.05-span
      ctx.moveTo(b.x+size*Math.cos(t),b.y+size*world3D.sn*Math.sin(t))
      ctx.ellipse(b.x,b.y,size,size*world3D.sn,0,t,start+1.05)
     }
    }
    ctx.lineWidth=5;ctx.strokeStyle='#382819a8';ctx.stroke()
    ctx.lineWidth=2.9;ctx.strokeStyle=col;ctx.stroke()
   }
   if(down){
    const radius=world3D.units*104/METRE
    ctx.lineWidth=3;ctx.strokeStyle='#fff7dc88'
    ctx.beginPath();ctx.ellipse(b.x,b.y,radius,radius*world3D.sn,0,0,TAU);ctx.stroke()
    ctx.lineWidth=6;ctx.strokeStyle='#8affdb'
    ctx.beginPath();ctx.ellipse(b.x,b.y,radius,radius*world3D.sn,0,-PI/2,-PI/2+TAU*help);ctx.stroke()
    label(ctx,'靠近救援'+(n===1?' '+Math.ceil(clock):''),bound(x,668-half,532+half),y,19,'#ffffde','#583925')
   }else{
    const title=!saveLead&&n===2&&phase==='fight'&&elapsed-mate.intro<2.52&&Borrow.summary()
    const show=outside||!saveLead&&mate.hp>0&&(elapsed-mate.appeared<1.6||crossing&&elapsed<markUntil)
    if(n===2&&phase==='fight'&&!outside&&(mate.hp<mate.max||mate.ability>0)){
     const x=bound(a.x+dx,630-half,570+half)-25,y=bound(a.y+(show||title?8:-1),28,648)
     ctx.lineWidth=7;ctx.strokeStyle='#3b291dba';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+50,y);ctx.stroke()
     ctx.lineWidth=4;ctx.strokeStyle=mate.hp<mate.max*.28?'#ff7854':col
     ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+50*mate.hp/mate.max,y);ctx.stroke()
     if(mate.ability>0){
      ctx.lineWidth=2;ctx.strokeStyle='#fff4ac'
      ctx.beginPath();ctx.moveTo(x,y+6);ctx.lineTo(x+50*(1-mate.ability/styles[role].cd),y+6);ctx.stroke()
     }
    }
    if(title||show)label(ctx,n+'P'+(title?' · '+title:''),title?bound(x,680-half,520+half):x,title&&crossing?Math.max(15,y-23):y,16,col,'#302819',3)
   }
   ctx.restore()
  }
  ctx.restore()
 }
 return {start,stop,remember,active,actor,aim,tick,read,resetKeys,canInvite,frame,hud,tune,down,hurt,danger,drop,rush,strike,leadDown,restore,styles,offering,choose,borrow,
  get mode(){return mode},get role(){return role},get pick(){return pick},get agreed(){return agreed},get rescue(){return help}}
})()
