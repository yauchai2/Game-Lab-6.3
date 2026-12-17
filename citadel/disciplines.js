'use strict'
// Manual attacks share movement and input buffering. Only an animation contact
// can open a new volley. Each volley owns one hit/trait credit, including echoes.
function resetTalent(){
 Object.assign(hero,{chargePips:0,readyUntil:-1,boonFlash:0,lastTalent:-2,pressHit:0})
 stageStats&&(stageStats.talents=0)
}
const maxPips=()=>({knight:1,warrior:3,mage:3,ranger:2,assassin:1})[job]
const traitReady=()=>hero.chargePips>=maxPips()&&(job!=='assassin'||hero.readyUntil>elapsedFight)
function focusGain(n=1){
 if(trial||clearing)return
 const h=hero,ready=traitReady()
 if(job==='assassin')h.readyUntil=elapsedFight+1.8
 h.chargePips=Math.min(maxPips(),h.chargePips+n)
 if(!ready&&traitReady()){
  h.boonFlash=elapsedFight+.47
  sparkle(h.x,h.y-77,profession().glow,6);sound('focus',h.x)
 }
}
function useFocus(){
 if(!traitReady()||trial)return false
 hero.chargePips=0;stageStats.talents=(stageStats.talents||0)+1
 if(elapsedFight-hero.lastTalent>1){
  hero.lastTalent=elapsedFight
  effect('gift',hero.x,hero.y-131,.72,{str:profession().trait,color:profession().glow})
 }
 sound('trait',hero.x)
 return true
}
function traitMeter(){
 if(trial||!hero.chargePips||job==='assassin'&&hero.readyUntil<=elapsedFight)return
 const n=maxPips(),x=narrow?243:202,y=narrow?96:81,k=profession(),on=traitReady()
 const z=prefs.motion?bound((hero.boonFlash-elapsedFight)/.47,0,1):0
 meter.save();meter.translate(x,y)
 rounded(meter,-21,-11,50+n*14,23,12,'#241c24ab')
 label(meter,k.trait,-1,0,14,on?'#ffefad':'#fefffb','#351c20',2)
 for(let j=0;j<n;j++){
  const px=23+j*14
  meter.save();meter.translate(px,0);meter.rotate(PI*.25)
  rounded(meter,-4.4,-4.4,8.8,8.8,2,j<hero.chargePips?k.glow:'#928890')
  meter.restore()
  if(on&&z>0)shine(meter,px,0,5+z*6,k.glow)
 }
 if(job==='assassin')rounded(meter,-12,8,46*(hero.readyUntil-elapsedFight)/1.8,2,1,k.glow)
 meter.restore()
}
const handCadence={sword:1,lance:.94,buckler:1,maul:.79,axe:.91,fist:1.49,wand:1.04,orb:1.16,codex:.85,longbow:.98,shortbow:1.45,crossbow:.76,daggers:1.35,stars:1.08,crescent:1.02}
function beatRate(id){
 return ['A04','A05','D01','D04'].includes(id)?handCadence[discipline().id]*(hero.school?.boost>elapsedFight?1.24:1):1
}
function schoolShield(amount,time=3,source=null){
 const h=hero,prior=h.shield
 const value=Math.min(Math.max(prior,job==='knight'?32:100),prior+amount)
 if(value<=prior)return
 h.shieldFrom=h.shieldFrom||source
 h.shield=value;h.shieldMax=Math.max(h.shieldMax,value);h.guard=Math.max(h.guard,time)
 sparkle(h.x,h.y-41,'#a3edff',4)
}
const loc=p=>({x:p.x,y:p.y})
const turned=(d,a)=>({x:d.x*Math.cos(a)-d.y*Math.sin(a),y:d.y*Math.cos(a)+d.x*Math.sin(a),range:d.range})
// Movement sweeps the full body along the line. Casts use a thinner
// ray. Keeping those separate prevents an actor from slipping through gaps.
function blinkSpot(from,d,length){
 const p={x:from.x+d.x*length,y:from.y+d.y*length}
 stopAtWall(from,p,.429)
 return p
}
function castSpot(from,d,length){
 const p={x:from.x+d.x*length,y:from.y+d.y*length}
 stopAtWall(from,p,.15);constrain(p);return p
}
function shove(m,p,amount,stun=0){
 if(m.k===3||m.hp<=0)return
 const v=direction(m.x-p.x,m.y-p.y)
 const q={x:m.x+v.x*amount,y:m.y+v.y*amount}
 stopAtWall(m,q,.32);m.x=q.x;m.y=q.y;constrain(m)
 m.stun=Math.max(m.stun,stun)
}
function lingering(m,power,col,n,key,skill=null){
 const end=elapsedFight+n*.56
 if(key==='蝕月毒鏢')m.venom=end
 for(let i=1;i<=n;i++)later(.56*i,()=>{
  if(m.hp>0&&mobs.includes(m))hit(m,power,col,0,skill,key)
 })
}
function learnContact(evt,m){
 if(evt.used||!evt.main)return
 evt.used=true
 Schools.attack(evt,m)
 if(['mage','warrior','ranger'].includes(job))focusGain()
 if(evt.heavy)gainEnergy()
 if(evt.third&&Relics.has('tide')){
  // Preserve the identity of the initiating blow, even on a lethal strike.
  const origin=loc(m)
  later(.065,()=>burst({damage:0,slow:.16,source:'回潮'},origin,117,26,'#52eafc'))
 }
 if(evt.third&&talent('focus'))for(const skill of skills)skill.cd=Math.max(0,skill.cd-.65)
 if(evt.third&&hero.paths.grove&&allies().length){
  healPlayer(6);procPath('grove',hero)
  for(const p of allies()){p.hp=Math.min(p.max,p.hp+6);p.x=hero.x;p.y=hero.y}
 }
}
function attackTouch(e,m,value,kind=e.key,color=e.color){
 if(m.hp<=0)return
 learnContact(e,m)
 hit(m,value,color,0,null,kind,e)
 if(!e.suppress)resolveElements(e.heavy?'heavy':'slash',[m])
}
function impactCircle(e,p,r,value,amount=0,stun=0){
 effect('burst',p.x,p.y,.36,{r,color:e.color})
 strikeScene(p,{x:1,y:0},r,PI)
 for(const m of nearest(p))if(dist(p,m)<=r+(m.k===3?15:0)&&clearShot(p,m,.1)){
  attackTouch(e,m,value)
  shove(m,p,amount,stun)
 }
}
function dart(e,a,power,type,opts={}){
 const p=opts.from||e.from
 bolts.push({arm:type,event:e,speed:opts.speed||985,x:p.x,y:p.y,t:0,vx:a.x,vy:a.y,angle:Math.atan2(a.y,a.x),radius:opts.radius||30,
  power,passed:new Set(),color:opts.color||e.color,travel:0,max:opts.length||615,trail:[],returns:!!opts.returns,
  piercing:!!opts.pierce,explosion:opts.blast||0,chain:opts.chain||0,force:opts.force||0,back:false})
}
function moveDart(p,prev){
 const e=p.event
 if(!lab&&!trial)for(const t of island.trinkets)if(!t.broken&&t.key!=='chest'&&along(toGame(t),p,prev)<31)crack(t)
 for(const m of nearest(prev)){
  if(p.passed.has(m.uid)||along(m,prev,p)>p.radius+(m.k===3?20:0)||!clearShot(prev,m,.09))continue
  p.passed.add(m.uid)
  attackTouch(e,m,p.power,e.key,p.color)
  if(p.back&&e.main&&!e.recall){
   e.recall=true;run.returns=(run.returns||0)+1
   effect('gift',m.x,m.y-68,.53,{str:'回擊',color:'#ffd86a'});sound('focus',m.x)
  }
  if(e.type==='stars'&&e.charge&&!e.copy&&!e.toxin){
   e.toxin=true;m.venom=elapsedFight+3
   lingering(m,p.power*.2,'#95ea6a',3,'毒鏢')
  }
  if(p.force)shove(m,e.from,p.force,.14)
  if(p.chain){
   let from=m
   for(let j=0;j<p.chain;j++){
    const next=nearest(from).find(o=>!p.passed.has(o.uid)&&dist(o,from)<205&&clearShot(from,o))
    if(!next)break
    p.passed.add(next.uid)
    effect('bolt',from.x,from.y-39,.23,{tx:next.x,ty:next.y-39,color:p.color})
    attackTouch(e,next,p.power*.75)
    from=next
   }
  }
  if(!p.piercing&&!p.returns){if(p.explosion)Object.assign(p,loc(m));p.done=true;break}
 }
 if(p.turn){p.turn=false;p.back=true;p.passed.clear();sparkle(p.x,p.y-38,p.color,6)}
 if(!p.done)return
 if(p.explosion){
  const spot=loc(p)
  impactCircle(e,spot,p.explosion,p.power*.63,p.arm==='crossbow'?38:8,.12)
  if(p.arm==='crossbow'&&e.charge)later(.21,()=>impactCircle(e,spot,p.explosion*1.12,p.power*.55,17,.15))
  sound('crash',p.x)
 }
 if(p.arm==='buckler'&&p.back&&dist(hero,p)<42)schoolShield(5)
 sparkle(p.x,p.y-33,p.color,4)
}
function swingHits(e,d,reach,angle,power,each,mode='slash'){
 const origin=e.from
 effect(mode,origin.x,origin.y-44,.29,{angle:Math.atan2(d.y,d.x),reach,color:e.color})
 strikeScene(origin,d,reach,angle)
 let contacted=false
 for(const m of nearest(origin)){
  const range=dist(m,origin)
  if(range>reach+(m.k===3?25:7)||!clearShot(origin,m,.09))continue
  if((m.x-origin.x)*d.x+(m.y-origin.y)*d.y<range*Math.cos(angle)-1)continue
  contacted=true
  const scale=each?each(m,range)||1:1
  attackTouch(e,m,power*scale)
  if(m.k!==3)m.stun=Math.max(m.stun,.09)
 }
 if(contacted)impact(e.heavy?.95:.5)
}
function barrage(e,d,value,style='star',n=6,opts={}){
 for(let j=0;j<n;j++)dart(e,turned(d,TAU*j/n),value,style,opts)
}
function primaryAttack(e,d,base,reach,arc,mode){
 const p=e.from,f=e.type,ch=e.charge,third=e.third
 const strength=base,melee=()=>sound(mode,p.x)
 const extras=()=>sound('release-'+f,p.x)
 switch(f){
  case 'sword':
   melee();swingHits(e,d,reach,arc,base,m=>{shove(m,p,10,.12)},mode);break
  case 'lance':{
   melee()
   const to=castSpot(p,d,ch?252:218)
   effect('streak',p.x,p.y,.28,{tx:to.x,ty:to.y,color:e.color})
   strikeScene(p,d,reach+60,.27)
   for(const m of nearest(p))if(along(m,p,to)<(ch?61:44)+(m.k===3?16:0)&&clearShot(p,m)){
    attackTouch(e,m,base*(dist(m,p)>94?1.35:1));shove(m,p,19,.14)
   }
   break
  }
  case 'buckler':
   extras();dart(e,d,base*.82,f,{returns:true,length:bound(d.range||265,125,418),radius:43,speed:840});break
  case 'maul':{
   const spot=castSpot(p,d,ch?88:72),r=ch?144:114
   impactCircle(e,spot,r,base*1.48,21,ch?.62:.26)
   effect('fissure',spot.x,spot.y,.52,{r,color:e.color});sound('crash',spot.x);impact(1.2)
   break
  }
  case 'axe':
   if(ch)for(const m of nearest(p))if(dist(m,p)<210&&clearShot(p,m))shove(m,p,-38,.12)
   melee();swingHits(e,d,167,third||ch?PI:2.04,base*1.05,m=>{lingering(m,base*.125,'#ff8a51',3,'赤焰');shove(m,p,8,.12)},mode)
   break
  case 'fist':{
   melee()
   const a=castSpot(hero,d,19)
   if(!e.copy)Object.assign(hero,a)
   swingHits(e,d,109,1.27,base*.52)
   later(.108,()=>swingHits(e,d,129,1.34,base*.58,m=>shove(m,p,10,.15),'reverse'))
   break
  }
  case 'wand':
   extras();dart(e,d,base*.88,f,{blast:ch?113:78,speed:763,radius:35})
   break
  case 'orb':
   extras();dart(e,d,base*.97,f,{chain:ch?3:1,speed:885})
   break
  case 'codex':{
   extras()
   const to=castSpot(p,d,bound(d.range||245,0,510))
   const r=ch?116:90
   effect('rune',to.x,to.y,.62,{r,color:e.color})
   for(const t of [.21,.48])later(t,()=>{
    effect('bolt',to.x+12,to.y-203,.23,{tx:to.x,ty:to.y,color:e.color})
    impactCircle(e,to,r,base*.82,0,.1)
    sound('G04',to.x)
   })
   break
  }
  case 'longbow':
   extras();dart(e,d,base*(ch?.92:1.23),f,{pierce:true,returns:ch,length:ch?bound(d.range||330,130,465):811,radius:ch?57:32,speed:1285})
   break
  case 'shortbow':
   extras()
   if(ch)for(let j=-2;j<=2;j++)dart(e,turned(d,j*.125),base*.41,f,{speed:1050})
   else {
    dart(e,d,base*.58,f)
    later(.103,()=>dart(e,d,base*.55,f,{from:e.copy?p:hero}))
   }
   break
  case 'crossbow':
   extras();dart(e,d,base*1.2,f,{blast:92,speed:1150,radius:37,force:0});break
  case 'daggers':{
   melee()
   const mark=m=>m.venom>elapsedFight||m.hp/m.max<.3?1.44:1
   swingHits(e,d,119,1.53,base*.56,mark)
   later(.095,()=>swingHits(e,d,130,1.58,base*.57,mark,'reverse'))
   break
  }
  case 'stars':
   extras()
   for(let j=ch?-2:-1;j<=(ch?2:1);j++)dart(e,turned(d,j*.28),base*.62,f,{length:498,speed:950})
   break
  case 'crescent':
   melee();swingHits(e,d,ch?197:166,ch||third?PI:1.91,base*1.1,m=>shove(m,p,-Math.min(67,dist(m,p)*.48),.25),mode);break
 }
}
function performArm(power,reach,angle,mode){
 const h=hero,d=anim.aim||vector(anim.dir),kit=discipline(),p=loc(h)
 if(journey.chapter===3)Wilds.cover(p,{x:p.x+d.x*300,y:p.y+d.y*300},true)
 const e={key:kit.name,main:true,from:p,type:kit.id,heavy:mode==='heavy',charge:anim.id==='D04',third:anim.id==='D01',color:profession().glow}
 if(!['slash','reverse','heavy'].includes(mode)){
  if(mode==='spin'&&['mage','ranger','assassin'].includes(job)){
   e.main=false
   const leap=anim.id==='E07',n=leap?10:7
   e.key=profession().utility[leap?0:1]
   barrage(e,d,power*.59,job==='mage'?'orb':job==='ranger'?'shortbow':'stars',n,{length:leap?370:264,pierce:true})
   impactCircle(e,p,leap?118:92,power*.51,leap?26:12,.12);sound('moon')
   return true
  }
  if(mode==='thrust'&&anim.id==='A03'&&job!=='knight'){
   if(job==='assassin')focusGain()
   if(job==='mage'||job==='assassin'){
    h.inv=Math.max(h.inv,.31)
    const end=blinkSpot(h,d,69)
    effect('fold',h.x,h.y-43,.33,{tx:end.x,ty:end.y-43})
    Object.assign(h,end)
   }
   if(job==='ranger'){
    e.main=false;e.key='疾行'
    for(let j=-1;j<=1;j++)dart(e,turned(d,.22*j),power*.61,'shortbow',{pierce:true,length:313})
    sound('release-shortbow')
    return true
   }
  }
  return false
 }
 if(job!=='mage'&&useFocus()){
  const f={...e,key:profession().trait,main:false}
  if(job==='knight'){
   schoolShield(12);dart(f,d,power*.86,'sun',{pierce:true,length:319,force:32,radius:51})
  }else if(job==='warrior'){
   impactCircle(f,p,151,power*.84,9,.17);healPlayer(7)
   effect('fissure',p.x,p.y,.49,{r:155,color:'#ff7436'})
  }else if(job==='ranger'){
   for(const j of [-1,1])dart(f,turned(d,.285*j),power*.69,'longbow',{pierce:true,length:550})
  }else if(job==='assassin'){
   h.dash=Math.max(0,h.dash-.74)
   shadowRepeat(f,d,power*.82,reach,angle,mode,.19)
  }
 }
 if(h.moon){
  launchMoon(mode,power,d);bolts.at(-1).event=e
 }else primaryAttack(e,d,power,reach,angle,mode)
 if(e.heavy&&h.shade)shadowRepeat({...e,main:false,key:'幻鋒'},d,power*.7,reach,angle,mode,.36)
 afterStrike(mode,power,d,[],true)
 return true
}
function shadowRepeat(e,d,power,reach,angle,mode,delay){
 const copy={...e,copy:true}
 effect('ghost',copy.from.x,copy.from.y,.63,{d,id:anim.id,dir:anim.dir,index:anim.index})
 later(delay,()=>primaryAttack(copy,d,power,reach,angle,mode))
}
