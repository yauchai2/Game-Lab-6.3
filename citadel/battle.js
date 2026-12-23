'use strict'
const defaults=[54,68,52,555,49],pace=[59,66,95,47,99]
let hero,mobs,landings=[],fx,coins,skills,remaining,spawn,anim,combo,elapsedFight
let hazards,tasks,waveSize,stageStats,enemyIndex,bossWave,clearing=0
const walking=['A01','C01','C02','C03','A02','F07','C05','C06','C07']
const stageNames=['花溪遺跡','回音石階','暮火渡口','無盡花溪']
const area=()=>Math.min(3,Math.floor((wave-1)/4))
const isBoss=()=>Dungeons.boss()
const groveBoss=()=>['赤焰守衛','潮晶領主','炎冠魔王','復燃的炎冠'][area()]
const mobCount=()=>Dungeons.foes()
function reset(persist=true,stance=Voyage.stance()){ 
 clearing=0;bagOpen=false;bolts=[];droplets=[];clearActions();wave=1;gold=profile.wallet||0;phase='ready';modal='';goal=null;keys={};elapsedFight=0
 $('toast').hidden=true;resetBag(stance)
 hero={x:narrow?281:412,y:narrow?382:439,dir:'NE',hp:180,max:180,shield:0,dash:0,dashTime:1.8,guard:0,inv:0,spin:0,leap:0,lunge:0,flash:0}
 hero.max=hero.hp=maxLife();hero.dashTime=build().dash
 mobs=[];landings=[];fx=[];skills=[];coins=[];hazards=[];tasks=[]
 playMove('A01',home?'S':'SE');combo=0;restarting=false;markItems=[];salePending=null
 journeyReset()
 if(persist){saveGame();renderUI()}
}
// Only the workshop replays a wave's creature sequence. Cosmetic particles,
// combat rolls and the player's position must never change the roster.
function foeRandom(){
 if(!lab)return Adventure8.enemy()
 lab.seed=(lab.seed||10007)*16807%2147483647
 return lab.seed/2147483647
}
const chooseFoe=pool=>pool[Math.floor(foeRandom()*pool.length)]
function mob(type,x,y){
 const k=actors[type][6]
 const pressure=bound((wave-7)/5,0,1)
 const scaling=(1+.155*(wave-1)+.009*Math.max(0,wave-6)**2)*(1+.24*pressure)
 const elite=k!==3&&(wave===3&&enemyIndex===2||wave>=5&&(enemyIndex+1)%(wave<9?7:5)===0)
 let hp=elite?Math.round(defaults[k]*scaling*(1.68+.34*pressure)):k===3?Math.round(defaults[k]*(.60+.22*wave)*(wave===4?.74:wave===8?.86:1+.48*pressure)*Math.max(1,wave/12)):Math.round(defaults[k]*scaling)
 hp=Math.round(hp*Dungeons.vitality(k))
 return {uid:++enemyIndex,type,x,y,k,hp,max:hp,elite,walk:foeRandom()*12,wind:null,charge:null,flow:null,sprint:2+foeRandom()*3,enraged:false,seed:foeRandom()*TAU,cool:.35,flash:0,slow:0,rate:0,stun:0,frozen:0,
  chant:0,cast:(wave>=9&&elite?.45:1.8)+foeRandom()*(wave>=9&&elite?.45:2.4),castCount:0,wet:0,immune:0,fire:0}
}
function start(){
 if(!prep()||modal||drag)return
 const leaving=atCamp()&&!atHome()&&!!bought&&!trial&&!lab
 const walkingTo=leaving&&goal
 if(atHome()){
  if(pausedJourney)return resumeTrip()
  const pin=journey.pin
  home=false;reset(false);journey.pin=pin;syncWorld()
 }
 if(lab){lab.summary=null;lab.seed=10007+wave*211;lab.test=snapshot();lab.historyBeforeTest=historyStack}
 Longway.prepare();Postwhale.attach()
 if(!lab&&!trial)Relics.prepare()
 WayCamp.pack()
 // Save the unopened encounter. A power loss before the first live frame
 // must still replay the same fork, enemy pack, loot history and supply.
 const fresh=Techniques.enabled()
 if(!fresh)Adventure8.enter()
 if(!trial&&!lab)run.school9=Schools.at()
 saveGame()
 if(fresh)Adventure8.enter()
 historyStack=[];resetChoice()
 Contact.reset()
 clearing=0;bagOpen=false;phase='fight';clearActions(leaving);$('field').style.cursor=''
 bolts=[];droplets=[];hitPause=cameraKick=screenPulse=skillSlot=0;$('toast').hidden=true
 goal=null;spawn=1.15;elapsedFight=0;combo=0
 const b=build()
 Object.assign(hero,{...b,aimHint:0,hp:bound(b.max-missingLife(),1,b.max),dir:'NE',inv:.7,dash:0,dashTime:b.dash,spin:0,leap:0,lunge:0,guard:0,shield:0,shieldMax:0,flash:0,charge:0,firstSpell:false,
  cloak:false,potion:false,springUntil:0,watch:false,firstHeal:false,fast:0,chill:0,immune:0,hood:false,lastSwing:0,nextHeal:0,leafProc:0,moonProc:0,charged:false,undertow:0,notices:{},paths:pathLinks(),moon:equippedCut('T11'),fold:equippedCut('T12'),trace:null,cometUntil:0,bloom:null,river:equippedCut('T10'),ray:null,shade:equippedCut('T07'),rupture:equippedCut('T08'),glide:null,inDanger:false})
 hero.shieldFrom=null;hero.wards15=fresh?[]:null;resetTalent()
 hero.quick15=Techniques.enabled()&&run.supply15==='C02'
 hero.resist15=Techniques.enabled()&&run.supply15==='C04'
 delete run.supply15
 const ward=(!trial&&!lab&&wave===1&&Village.has(0)?12:0)+(Road.expedition()===0?20:0)+(run.friend9?14:0)+(run.spareWard?30:0)+12*count('A08')+(bonus('dawn')?50:0)
 delete run.spareWard
 if(!lab&&!trial&&wave===10&&Dungeons.size()===10&&run.wind11>=1&&!run.bird){
  grantShield(26,40);say('順風加護 · 護盾 +26')
 }
 if(ward)grantShield(hero.shield+ward,Math.max(hero.guard||0,bonus('dawn')?8:6))
 skills=orderedSpells().map(i=>({...stats(i),zones:[],cd:0,casts:0,damage:0,healed:0,absorbed:0}))
 mobs=[];landings=[];fx=[];coins=[];hazards=[];tasks=[];enemyIndex=0
 stageStats={talents:0,kills:0,coins:0,taken:0,damage:0,combos:0,bursts:0,reflects:0,parries:0,guards:0,paths:0,healed:0,absorbed:0,sources:{}}
 Techniques.begin();Chronicle.begin();Keepsakes.begin()
 waveSize=remaining=mobCount();bossWave=isBoss()
 hero.riposteUntil=0;hero.lastKO=-10;hero.streak=0;hero.school=null;Schools.begin()
 Relics.begin()
 FirstSteps.start()
 if(trial)setTrailStage()
 else{beginLeg();Postroad.prepare();Longway.message()}
 if(leaving&&walkingTo)leg.follow=true
 playMove('A01','NE')
 sound('start')
 // A traveller may have just brewed a potion at critically low health.
 // Heal on departure in that case, before the next contact can knock them out.
 if(!lab&&!trial)berryIfNeeded()
 renderUI()
}
function spawnEnemy(boss=false,px,py,greeter=false,forcedType=null){
 if(remaining<=0)return
 const p=px!=null?{x:px,y:py}:spawnPoint(boss)
 constrain(p)
 const bee=wave>=3&&enemyIndex%9===2
 const enemy=mob(forcedType??(boss?0:greeter?2:bee?10:chooseFoe(Adventure8.types())),p.x,p.y)
 if(greeter)enemy.greeter=true
 else if(Adventure8.state()?.path&&enemyIndex===1&&!boss){enemy.elite=true;enemy.hp=enemy.max=Math.round(enemy.max*1.45)}
 if(!lab&&!trial&&!greeter){
  if((Road.activeRoad(4)||Road.expedition()===1||Adventure8.state()?.rare)&&enemyIndex===1&&!boss){enemy.elite=true;enemy.hp=enemy.max=Math.round(enemy.max*1.35)}
  if((enemy.elite||boss)&&journey.chapter>0){
   enemy.omen=Math.floor(Adventure8.dice(810+enemyIndex)()*3)
   if(enemy.omen===0)enemy.sprint*=.55
   if(enemy.omen===2)enemy.cast*=.75
  }
 }
 // The guard before a chapter boss signals the same ground pattern once.
 // Clearing it quickly interrupts the cast. No extra enemies or loot.
 if(!boss&&!greeter&&!trial&&!lab&&wave===Dungeons.size()-1&&enemyIndex===3){
  enemy.preview=true
  if(!enemy.elite){enemy.elite=true;enemy.hp=enemy.max=Math.round(enemy.max*1.55)}
 }
 if(boss&&wave>=8)enemy.cast=run.oath11===2?.2:.65
 if(stageStats.pursuit)Scout.enlist(enemy)
 Duet.tune(enemy)
 const pause=Math.min(5,landings.filter(a=>a.age<=0).length)*.057
 landings.push({enemy,age:-pause,warning:boss?.68:enemy.carrier?.21:.36,show:boss?.46:enemy.carrier?.447:.297})
 remaining--
}
// Entry clock belongs to the simulation, so pausing, reduced motion and a
// dropped display frame cannot change the window available to the player.
function landEnemies(dt){
 for(let i=0;i<landings.length;){
  const a=landings[i],m=a.enemy
  a.age+=dt
  if(a.enemy.carrier)Scout.landing(a,dt)
  if(a.age<a.warning+a.show){i++;continue}
  landings.splice(i,1)
  m.cool=Math.max(m.cool,.46)
  mobs.push(m)
  if(prefs.motion){
   dust(m.x,m.y)
   sparkle(m.x,m.y-9,m.k===3?'#ffd269':'#fff0b6',m.k===3?17:4)
  }
  if(m.k===3){sound('heavy',m.x);if(prefs.motion)cameraKick=Math.max(cameraKick,1.38)}
 }
}
function rewardMaterials(){
 const drops={M01:1}
 if(wave%3===0)drops.M02=1
 if(wave%2===1)drops.M03=1
 if(wave%4===2)drops.M04=1
 for(const [id,n] of Object.entries(drops))materials[id]+=n
 return drops
}
function shuffled(pool){
 const a=[...pool],random=Techniques.enabled()&&!trial&&!lab?Adventure8.dice(1510):Math.random
 for(let j=a.length-1;j>0;j--){const n=Math.floor(random()*(j+1));[a[j],a[n]]=[a[n],a[j]]}
 return a
}
function recordWave(rewards){
 const record={wave,...rewards,...stageStats,seconds:elapsedFight,
  lines:skills.map(s=>({id:s.i.id,name:nameOf(s.i),form:s.form,casts:s.casts,damage:s.damage,healed:s.healed,absorbed:s.absorbed,
   hits:s.hits15,firstHit:s.firstHit15,firstCast:s.firstCast15}))}
 run.record.push(record);if(run.record.length>20)run.record.shift()
 run.seconds+=elapsedFight
 return record
}
// Grant a safety net after repeated heavy losses. Keep the legacy save
// key without depicting a companion.
// Record this once. Rearranging equipment later cannot toggle eligibility.
// Expedition tuning is based on the starting discipline, never on input device or pilot.
const damageTaken={
 knight:[1.12,1.13,1.17],warrior:[1.035,1,.92],
 mage:[.81,.80,.78],ranger:[.92,.82,.89],assassin:[1.02,1.09,1.01]
}
// Four costly waves bring a rescue. Shield and range change typical exposure.
// The weapon coefficients are fixed. Prior injuries earn assistance separately.
const skyExposure={
 knight:[1.01,.956,1.095],warrior:[1.09,1.01,1.02],
 mage:[.826,.842,.88],ranger:[.92,.856,.96],assassin:[1.055,.96,1.08]
}
const regionalImpact=[1,.95,.94,1,.95]
const strain={
 knight:[.15,.10,.055],warrior:[.27,.245,.47],
 mage:[.36,.34,.35],ranger:[.255,.42,.18],assassin:[.42,.31,.36]
}
// The two eight-zone routes offer only seven prior fights to assess
// attrition. Count repeated chips on shield and heavy weapons as well.
const eightZoneStrain={knight:[.135,.095,.042],warrior:[.13,.15,.47]}
const lightArmour=()=>['mage','ranger','assassin'].includes(job)
function birdCompanion(){
 return !lab&&!trial&&wave<=12&&run.bird===true
}
function finishWave(){
 $('toast').hidden=true
 if(lab)return labResult(true)
 if(Road.expedition()>=0)run.clock11=(run.clock11||0)+elapsedFight
 collectAll()
 const base=10+(bossWave?6:0)+Math.round(count('R04')*2)+(bonus('harvest')?5:0)
 gold+=base
 // Supper remains available after automatic recovery.
 const rest=(wave>=9?12:27)+(bossWave?26:0)+(bonus('harvest')?20:0)
 if(!lab&&!trial&&Dungeons.size()===10){
  const load={knight:.17,warrior:.84,mage:.88,ranger:.66,assassin:1.27}
  run.wind11=(run.wind11||0)+stageStats.taken/hero.max/load[job]
 }
 // Judge repeat losses at normal-difficulty damage. Otherwise choosing
 // Legendary by itself makes the second life easier to earn than on Heroic.
 const injuries=stageStats.taken/(1+.15*Dungeons.level())
 if(!lab&&!trial&&wave<=7&&injuries>=hero.max*(lightArmour()?.33:.39)){
  run.heavyWaves=(run.heavyWaves||0)+1
  if(run.heavyWaves>=2)run.bird=true
 }
 const threshold=Dungeons.size()===8&&eightZoneStrain[job]||strain[job]
 if(!lab&&!trial&&wave<=11&&injuries>=hero.max*threshold[run.stance??0]){
  run.hardWaves=(run.hardWaves||0)+1
  if(run.hardWaves>=4)run.bird=true
 }
 const floor=lab||trial||wave<3?0:Dungeons.boss(wave+1)?1:
  birdCompanion()&&wave<12?.95:wave<=8?.80:wave<12?.55:0
 let heal=gainHealth(Math.max(rest,Math.ceil(hero.max*floor)-hero.hp))
 const supper=hero.hp<hero.max*.6&&automatic('C03')&&consumeItem('C03')
 if(supper)heal+=gainHealth(Math.round(hero.max*.3))
 prepareLife()
 report=recordWave({gold:base+stageStats.coins,heal,supper,drops:rewardMaterials()})
 run.cleared=wave
 Relics.settle(report)
 awardStars(report)
 if(journey.totems){profile.stars+=journey.totems*2;report.stars+=journey.totems*2;journey.totems=0}
 prefs.best=Math.max(wave,prefs.best);saveSettings()
 const won=wave===Dungeons.size()
 Postroad.settle(won)
 const crossingRecord=won&&Longway.active()?{...(profile.best11||{})}:null
 Dungeons.settle(won)
 if(crossingRecord){profile.best11=crossingRecord;Longway.settle()}
 Lodge.record(true)
 if(!won){wave++;marketRoll=0;roll();FieldNotes.mark("offer",{next:wave,offers:[...offers]})}
 const choices=shuffled(Object.keys(boons).filter(k=>!bonus(k))).slice(0,3)
 run.choices=bossWave&&!won?choices:[]
 phase=won?'victory':run.choices.length?'blessing':'shop'
 resetChoice();clearActions();bagOpen=false;bolts=[];droplets=[];combo=0;coins=[];skills=[];tasks=[];hazards=[];fx=[]
 campAfterWave(won)
 Object.assign(hero,{shield:0,dash:0,flash:0,chill:0,dir:'SE',glide:null,ray:null,pending:null})
 playMove(won?'A08':'B05','SE');sound(won&&report.prize?'keepsake':'win');saveGame();renderUI()
 if(!won&&phase==='shop')campReward()
}
function chooseBoon(k){
 if(phase!=='blessing'||!run.choices.includes(k))return
 perks.push(k);run.choices=[]
 phase='shop';bagOpen=true;changed();shopAction('G06');sound('forge');say('獲得 '+boons[k][0])
}
function endless(){
 if(!(profile.completed&16))return say("完成雲海神域後開放")
 if(phase!=='victory'||Lodge.isolated())return
 // Taking the extra trail should not skip the last letter back in town.
 if(report?.home18===4&&report.first18)profile.lastLetter18=true
 if(Techniques.enabled())run.return18=0
 wave++;phase='shop';bagOpen=true
 // Reuse the ordinary release path, including its walkability correction.
 campAfterWave(false);Postwhale.attach()
 marketRoll=0;roll();resetChoice();changed();playMove('A01','SE')
}
function hit(m,value,color='#ffb32a',slow=0,s=null,source=profession().utility[anim?.id==='E07'?0:anim?.id==='D08'?1:2],event=null){
 if(m.hp<=0)return
 if(m.carrier&&['smoke','ward'].includes(leg?.trap16?.kind)&&dist(m,leg.trap16)<leg.trap16.r)value*=.68
 value=Duet.strike(m,value,event)
 Postroad.strike(m,event)
 if(m.cover18>elapsedFight&&!event?.heavy)value*=.76
 if(event?.main&&hero.riposteUntil>elapsedFight){
  hero.riposteUntil=0;value*=1.32
  if(prefs.motion)hitPause=Math.max(hitPause,.055)
  sound('stagger',m.x)
 }
 if(event?.heavy&&prefs.motion)hitPause=Math.max(hitPause,job==='warrior'?.073:.044)
 if(m.breakUntil>elapsedFight)value*=m.k===3?1.17:1.25
 if(Road.expedition()>0)value*=Road.expedition()===1?1.12:1.15
  if(!lab&&!trial&&Road.activeRoad(2))value*=1.18
 if(m.omen===1&&m.hp>m.max*.68)value*=.85
 Crossing.stagger(m,event)
 if(m.k===3&&hero.school&&m.hp>0&&!m.guardian15){
  if(!trial&&!lab&&wave>=8&&wave===Dungeons.size()&&event?.main){
   // Retaliate against sustained attacks from one position. Moving interrupts the charge.
   if(!m.lockPoint||dist(hero,m.lockPoint)>106||elapsedFight-m.lockAt>2.2){
    m.lockPoint=loc(hero);m.lockCount=0
   }
   m.lockAt=elapsedFight
   if(++m.lockCount>=4&&!(m.lockRest>elapsedFight)){
    m.lockRest=elapsedFight+2.8;m.lockCount=0
    hazards.push({...loc(hero),m,ice:false,el:'bolt',tone:'#6736c4',rim:'#f2ffff',color:'#9ac4ff',t:0,damage:wave===10?46:32,r:115,life:1.15,inner:0})
    effect('text',hero.x,hero.y-95,.8,{str:'移動避雷',color:'#ffc669'});sound('alert',hero.x)
   }
  }
  const stack=(event?.heavy?3:event?.main||s?.i?1:0)
  m.posture=(m.posture||0)+stack
  if(m.posture>=19&&!(m.breakUntil>elapsedFight)){
   m.posture=0;m.breakUntil=elapsedFight+1.45
   m.stun=Math.max(.48,m.stun);m.wind=null
   effect('combo',m.x,m.y-127,.78,{str:'破防',color:'#ffe763'});sound('stagger');if(prefs.motion)hitPause=Math.max(hitPause,.056)
  }
 }
 if((m.k===3||m.elite)&&Relics.has('sun'))value*=1.12
 // Late bosses resist repeated hits within a short burst. A pause to
 // reposition restores the full damage allowance.
 if(m.k===3&&wave>=8&&!trial){
  if(!(m.braceUntil>elapsedFight)){m.braceUntil=elapsedFight+1;m.burstDamage=0;m.braced=false}
  const room=Math.max(0,m.max*(wave===8?.17:.052)-m.burstDamage)
  m.burstDamage+=value
  if(value>room){
   if(!lab&&wave===10&&!m.braced&&!(m.rebound>elapsedFight)&&m.burstDamage>m.max*.065){
    m.rebound=elapsedFight+3.8
    hazards.push({...loc(hero),m,ice:false,el:'solar',tone:'#d3500b',rim:'#fff7af',color:'#ffbd28',t:0,damage:48,r:132,life:1.06,inner:0})
    effect('text',m.x,m.y-137,.92,{str:'反照 · 停手移位',color:'#ffe790'})
   }
   value=room+(value-room)*.055
   if(!m.braced){m.braced=true;effect('text',m.x,m.y-100,.75,{str:'架勢強化',color:'#ffe7a0'})}
  }
 }
 const y=m.y-(m.k===3?72:34),dealt=Math.min(m.hp,value)
 if(!lab&&!trial&&!stageStats.damage)FieldNotes.mark("first-hit",{seconds:elapsedFight})
 Chronicle.touch(event,s,value-dealt)
 Techniques.onHit(m,event,s,dealt,value-dealt)
 stageStats.damage+=dealt;run.damage+=dealt;if(s)s.damage+=dealt
 if(!s?.i){
  const key=s?.source||source
  stageStats.sources[key]=(stageStats.sources[key]||0)+dealt
 }
 if(s?.i&&s.casts>0&&s.powered!==s.casts){
  s.powered=s.casts;gainEnergy()
  if(Relics.has('moon')&&elapsedFight>=hero.moonProc){hero.moonProc=elapsedFight+4;gainEnergy()}
 }
 if(hero.paths.cinder&&s?.i&&tagged(s.i,'火焰'))m.fire=4
 m.hp-=value;m.flash=.105
 Keepsakes.note(m,s,event)
 if(slow){
  m.rates??=new Map()
  m.rates.set(slow,elapsedFight+2)
  m.rate=Math.max(...m.rates.keys());m.slow=2
 }
 if(event?.main||event?.contact)FirstSteps.mark('attack')
 const emphasis=Contact.mark(m,value,color,event,s)
 const closeHits=fx.filter(f=>f.type==='text'&&f.target===m.uid&&f.t<.24).length
 effect('text',m.x+Math.random()*14-7+(closeHits%2?13:-7),y-16-(closeHits%3)*19,.66,{str:String(Math.round(value)),target:m.uid,color,emphasis})
 sparkle(m.x,y,color,emphasis?4:2)
 if(m.hp<=0){
  if(m.carrier&&stageStats.pursuit){
   const s=stageStats.pursuit
   s.down=elapsedFight
   if(!s.shots&&s.tell&&!s.counter)s.counter='出手前擊退'
  }
  Crossing.finish(m)
  Schools.death(m)
  stageStats.kills++;run.kills++
  if(elapsedFight-(hero.lastKO??-10)>.8)hero.streak=0
  hero.lastKO=elapsedFight;hero.streak=(hero.streak||0)+1
  if(hero.streak>=3&&hero.streak%3===0){effect('combo',hero.x,hero.y-110,.62,{str:hero.streak+' 連破',color:'#ffe284'});sound('pick')}

  if(!trial&&!lab&&wave<=12&&!m.crystal&&stageStats.kills%5===0&&hero.hp>0&&hero.hp<hero.max*.55){
   healPlayer(birdCompanion()?43:wave<=8?30:17)
   sparkle(hero.x,hero.y-40,'#94ef64',8)
  }
  if(!m.crystal&&hero.hp<hero.max&&Relics.has('leaf')&&elapsedFight>=hero.leafProc){
   healPlayer(6);hero.leafProc=elapsedFight+3
  }
  if(prefs.motion&&!m.crystal)effect('vanish',m.x,m.y,.26,{body:m})
  sparkle(m.x,y,'#ffe959',13);dust(m.x,m.y)
  if(m.k===3||m.uid%3===0)coins.push({x:m.x,y:m.y,born:elapsed})
 }
}
function collectCoin(p){
 gold++;stageStats.coins++
 if(stageStats.coins%5===0&&active('A06'))healPlayer(count('A06')*3)
 if(p){sparkle(p.x,p.y,'#ffed49',6);effect('coin',p.x,p.y-15,.43,{});sound('coin')}
}
function collectAll(fly=false){
 for(const p of coins)collectCoin(fly?p:null)
 coins=[]
}
function sealField(){
 if(!prefs.motion){finishWave();return}
 // Give the last contact, coin flights and victory pose their final frames.
 clearing=bossWave?1:.67;clearActions();bolts=[];droplets=[];tasks=[];hazards=[]
 collectAll(true)
 sparkle(hero.x,hero.y-63,'#fff4a1',22)
 sound('socket',hero.x)
}
function constrain(p){return groundBody(p)}
function consumeItem(id){
 const i=inventory.find(i=>i.id===id)
 if(!i)return false
 inventory.splice(inventory.indexOf(i),1)
 if(phase==='fight'&&stageStats.technique?.matches&&id!=='C07')stageStats.technique.brews++
 return true
}
function berryIfNeeded(){
 const h=hero
 if(h.potion||h.hp<=0||h.hp>=h.max*.35||!consumeItem('C01'))return
 h.potion=true;healPlayer(35);say('紅莓藥水 · 自動回復')
 sound('skill');sparkle(h.x,h.y-55,'#ffb6a0',12)
}
function activate(id){
 if(clearing||modal||phase!=='fight'||!['C02','C04'].includes(id)||!active(id))return
 if(id==='C02'){
  if(!skills.some(s=>s.cd>0))return say('沒有冷卻中的技能')
  for(const s of skills)s.cd=Math.max(0,s.cd-1.5)
  say('技能冷卻縮短 1.5 秒')
 }else{
  hero.chill=0;hero.immune=3;say('免疫減速 3 秒')
 }
 consumeItem(id);sound('skill');sparkle(hero.x,hero.y-40,'#47ffe0',16);renderUI()
}
const perfectSpan=.36
const guardActive=()=>['B02','B03','C05','C06','C07','D07'].includes(anim.id)||anim.id==='B01'&&anim.index>=2
function attackPlayer(m,areaHit=0,ice=false,ram=false,zone=null){
 if(Duet.leadDown())return
 const h=hero
 if(phase!=='fight'||h.inv>0||!areaHit&&m.cool>0)return
 if(!areaHit)m.cool=m.k===3?1.2:1.05
 const finale=wave===Dungeons.size()&&wave>=8&&!trial&&!lab
 // Spread out chained hits in the cloud arena. The safety net
 // grants a rescue without prolonging invulnerability on consecutive hits.
 const summit=finale&&wave===10
 h.inv=summit?(lightArmour()?.60:.52):birdCompanion()?(lightArmour()?.65:.57):finale&&lightArmour()?.50:wave>=9?.34:.38
 const blocking=guardActive()
 const dir=facing(m.x-h.x,m.y-h.y)
 const face=vector(h.dir)
 if(blocking&&!areaHit&&(m.x-h.x)*face.x+(m.y-h.y)*face.y>=-5){
  stageStats.guards++
  const perfect=elapsedFight-h.blockTime<perfectSpan
  playMove(perfect?'D07':'B03',dir)
  Contact.defend(m,perfect?'perfect':'guard')
  afterParry(perfect);return perfect?'perfect':'held'
 }
 const veil=skills.some(s=>s.i.id==='G26'&&inZone(h,s))
 const exposure=!lab&&!trial&&wave>=8&&wave<=12?(terrain.chapter===4&&Dungeons.size()===10?skyExposure:damageTaken)[job][run.stance??0]:1
 // Late elites punish standing still. Manual block resolves before this hit.
 const impact=!lab&&!trial&&wave>=9&&wave<=11&&m.elite?1+.18*(wave-8):1
 const region=wave===12&&terrain.chapter===3&&!lab&&!trial?.82:wave>=8&&wave<=12&&!lab&&!trial?regionalImpact[terrain.chapter]:1
 const aid=summit&&birdCompanion()?({knight:.81,warrior:.83,ranger:1.02,mage:1.08,assassin:.90})[job]:birdCompanion()?(lightArmour()?.77:job==='warrior'?.94:.85):1
 const dmg=Math.max(1,Math.round((FirstSteps.opening()&&!stageStats.taken?.5:1)*(Road.activeRoad(2)&&!trial&&!lab?1.12:1)*(Road.expedition()===2?1.15:1)*Dungeons.power()*(run.oath11===1&&!trial&&!lab?1.18:1)*(summit&&!birdCompanion()?(run.wind11>=1?.925:m.k===3&&m.hp<m.max*.36?1.63:1.13):1)*region*impact*exposure*aid*(veil?.5:1)*(areaHit||((m.k===3?(wave===4?13:18):7)+wave*.94)*(ram?1.3:m.elite?1.14:1))-h.defense))
 // The final boss also pierces passive wards in melee. Manual guards still work.
 const blockable=finale&&m.k===3?Math.ceil(dmg*(areaHit?.16:.39)):areaHit&&m.k===3&&wave>=8?Math.ceil(dmg*.55):dmg
 const absorbed=Math.min(blockable,h.shield),lost=Math.min(h.hp,dmg-absorbed)
 stageStats.absorbed+=absorbed
 useWard(absorbed)
 const ward=absorbed>0&&h.shieldFrom?.i?.id==='G07'
 if(ward)SpellStage.elements.wardImpact(m)
 h.hp=Math.max(0,h.hp-lost);h.flash=.12;stageStats.taken+=lost
 if(lost>0)Keepsakes.cold(h)
 if(lost&&stageStats.technique?.matches){
  const t=stageStats.technique
  t.last={at:elapsedFight,interval:t.last?elapsedFight-t.last.at:null,lost,absorbed,
   locked:!!m.charge?.locked,seen:m.visible15??null,source:m.guardian15&&!ram?'sweep':ram?'rush':m.k===4?'shot':areaHit?'area':'claw'}
 }
 if(job==='warrior'&&lost)focusGain()
 if(!h.hood&&active('A02')){h.hood=true;h.fast=3}
 if(ice&&h.immune<=0)h.chill=2.35
 effect('text',h.x,h.y-102,.68,{str:lost?'−'+Math.ceil(lost):'格擋',color:lost?'#ff4c32':'#62faff'})
 Contact.defend(m,lost?'hurt':'guard',ward&&!lost)
 if(lost||!ward)sound(lost?'hurt':'guard',h.x)
 screenPulse=lost?.29:0
 if(h.hp<=0){
  if(birdCompanion()&&!run.rescue&&!run.revived&&!active('C05')){
   run.rescue=true;h.hp=Math.ceil(h.max*.95);h.inv=2
   playMove('F08',dir);say('旅途守護 · 每趟一次');sound('forge');renderUI();return
  }
  if(!run.revived&&consumeItem('C05')){
   run.revived=true;h.hp=Math.ceil(h.max*.25);h.inv=1
   playMove('F08',dir);say('不死鳥之羽 · 再戰');sound('forge');renderUI();return
  }
  if(Duet.down(m,areaHit,ram,zone,dir))return
  return loseEncounter(m,areaHit,ram,zone,dir)
 }
 if(!h.cloak&&h.hp/h.max<.3&&active('A07')){h.cloak=true;grantShield(30*count('A07'),4)}
 berryIfNeeded()
 if(walking.includes(anim.id)&&lost)playMove(m.k===3?'F01':'A06',dir)
}
function loseEncounter(m,areaHit,ram,zone,dir){
  if(lab){labResult(false);return}
  const h=hero
  run.fellTo={kind:m.k,area:!!areaHit,ram,...stageStats.technique?.last}
  if(Techniques.enabled())run.fellTo.drill=Retry.describe(m,ram,zone)
  FieldNotes.mark("last-hit",{foe:m.k,area:!!areaHit,ram,contact:stageStats.technique?.last})
  $('toast').hidden=true;phase='lose';Lodge.record(false);clearActions();h.pending=null;resetChoice()
  WayCamp.fallen()
  recordWave({lost:true,gold:stageStats.coins,heal:0,drops:{}})
  playMove('A07',dir);sound('lose');saveGame();renderUI()
}
function warning(m){Seasons.tell(m)}
function exposed(p,a){
 if(a.start)return along(p,a.start,a.end)<=a.r
 const d=dist(p,a)
 return d<=a.r&&(!a.inner||d>=a.inner)
}
const touchRange=m=>m.k===3?79:m.elite?53:45
function startRush(m){
 const h=Duet.aim(m),a=direction(h.x-m.x,h.y-m.y)
 const reach=Math.min(m.k===3?360:260,dist(m,h)+53)
 const start={x:m.x,y:m.y},end={x:m.x+a.x*reach,y:m.y+a.y*reach}
 stopAtWall(m,end);constrain(end)
 m.visible15=null
 m.charge={start,end,aim:a,t:0,wind:m.omen===0?.67:m.k===3?.92:.75}
 if(m.guardian15||m.chargeLesson){m.charge.wind=1;m.charge.lesson=true;stageStats.gate.rush++}
 if(!lab&&!trial&&!profile.clears&&wave===1&&!leg.taughtRush){
  leg.taughtRush=true
  m.charge.wind+=.35
 }
 m.flow=null;sound('alert',m.x)
}
function moveRush(m,dt){
 const c=m.charge
 c.t+=dt
 Crossing.lock(m,c)
 if(c.t<c.wind)return
 const p=Math.min(1,(c.t-c.wind)/.32),prev={x:m.x,y:m.y}
 if(!m.flow){m.flow=c.aim;sound('dash',m.x)}
 m.x=c.start.x+(c.end.x-c.start.x)*p;m.y=c.start.y+(c.end.y-c.start.y)*p
 if(prefs.motion&&Math.floor(p*8)>Math.floor((p-dt/.32)*8))dust(m.x,m.y)
 if(Wilds.rush(m)){Crossing.wall(m);return}
 m.walk=(m.walk+dt*32)%12
 Duet.rush(m,c,prev)
 if(phase!=='fight')return
 if(!c.touched&&!Duet.leadDown()&&along(hero,prev,m)<(m.k===3?53:35)){
  c.touched=true
  const response=attackPlayer(m,0,false,true)
  if(response==='perfect')Crossing.posture(m)
  if(anim.id==='D07'){m.stun=.94;m.charge=m.flow=null;m.sprint=5;return}
 }
 if(p>=1&&m.guardian15){
  if(!c.touched)stageStats.gate.evaded++
  m.charge=m.flow=null;m.next15='sweep';Crossing.recover(m,.68);return
 }
 if(p>=1&&!c.touched&&m.k===3){m.breakUntil=elapsedFight+1.4;effect('gift',m.x,m.y-116,.6,{str:'反擊！',color:'#ffe28d'})}
 if(p>=1){m.charge=m.flow=null;m.sprint=m.enraged?3.7:5;m.stun=.38;m.cool=.58}
}
function updateEnemy(m,dt){
 if(m.practice)return
 const h=Duet.aim(m)
 for(const k of ['chant','cool','flash','slow','stun','wet','immune','frozen','fire'])m[k]-=dt
 if(m.rates?.size){
  for(const [rate,until] of m.rates)if(until<=elapsedFight)m.rates.delete(rate)
  m.rate=Math.max(0,...m.rates.keys())
 }
 // Bosses can be interrupted briefly, but repeated casts cannot suppress
 // every late warning. Continue the cast timer during crowd control.
 if(m.hp<=0)return
 if(m.guardian15){
  if(m.frozen>0){m.frozen=0;Crossing.posture(m,.5)}
  if(m.stun>0&&!(m.open15>elapsedFight||m.rest15>elapsedFight))m.stun=0
 }
 if(m.carrier&&Scout.tick(m,dt))return
 if(m.preview&&!m.wind&&!m.charge&&m.stun<=0&&m.frozen<=0&&dist(m,h)<365&&clearShot(m,h)){
  m.preview=false
  Seasons.tell(m,true)
 }
 if(m.omen===2&&m.cast>0)m.cast-=dt*.18
 if(m.stun>0||m.frozen>0){
  if(m.k===3&&wave>=8&&!m.charge&&!m.wind){
   m.cast-=dt
   if(m.cast<=0&&dist(m,h)<560&&clearShot(m,h,.14))warning(m)
  }
  return
 }
 if(Scout.foreground()&&!m.wind&&!m.charge&&!m.draw&&m.k!==3){
  m.cool=Math.max(m.cool,.18)
  m.cast=Math.max(m.cast,.26)
 }
 if(m.step16&&Vanguard.step(m,dt)||Crossing.guard(m,dt))return
 if(m.k===4){if(!leading(m,dt))hoverBee(m,dt);constrain(m);return}
 if(m.k===3&&!m.enraged&&m.hp<=m.max*.48){
  m.enraged=true;m.sprint=1;m.cast=Math.min(m.cast,wave>=8?.28:1.3)
  const kind=Seasons.profile().elements[Seasons.tier()],frost=kind==='ice',color=Seasons.palette[kind][2]
  effect('combo',m.x,Math.max(107,m.y-155),1.25,{str:Postwhale.here(m)?'逆風雙封':Seasons.profile().shouts[Seasons.tier()]+'覺醒',color})
  sparkle(m.x,m.y-83,color,21)
  effect('nova',m.x,m.y,.48,{color,r:124,inner:103});sound(frost?'glacial':'crash',m.x)
 }
 if(m.charge){moveRush(m,dt);return}
 if(m.wind){
  m.wind.left-=dt
  if(m.wind.left<=0){
   const a=m.wind.aim
   m.wind=null
   const r=dist(m,h)
   if(r<touchRange(m)+16&&clearShot(m,h,.13)&&(h.x-m.x)*a.x+(h.y-m.y)*a.y>=r*.38){if(h===hero)attackPlayer(m);else Duet.hurt(m)}
   m.cool=Math.max(.72,m.cool)
  }
  return
 }
 const r=dist(m,h)||1
 // Ease bodies apart while walking. Rolls, leaps and thrusts can cross the front line.
 const body=m.k===3?55:33
 if(r<=86&&FirstSteps.inviting(m)){m.cool=.8;return}
 if(r<body&&!h.glide&&!(h.roll>0)&&!['E07','C08','A03'].includes(anim.id)){
  const dx=(m.x-h.x)/r||0,dy=(m.y-h.y)/r||0
  const gap=body-r
  const push=Math.min(dt*236,gap*(m.k===3?.88:.66))
  const pt=walkmap.slide(h.x/METRE,h.y/METRE,-dx*push/METRE,-dy*push/METRE)
  h.x=pt.x*METRE;h.y=pt.z*METRE
  const separate=Math.min(dt*382,gap-push)
  m.x+=dx*separate;m.y+=dy*separate
 }
 if(m.k===3||m.k===0&&wave>=3||m.elite&&(wave>=9||!lab&&!trial&&wave>=5)){
  m.cast-=dt
  if(m.cast<=0&&r<560&&clearShot(m,h,.14))warning(m)
 }
 if((m.k===2&&wave>=2||m.k===3&&wave>=4||m.elite)&&m.cool<=0){
  m.sprint-=dt
  if(m.sprint<=0&&clearShot(m,h)&&r>112&&r<(m.k===3?380:285)){startRush(m);return}
 }
 if(r>touchRange(m)){
  m.walk=(m.walk+dt*(m.k===0?15:m.k===3?15.7:21)*(m.slow>0?1-m.rate:1))%12
  const f=dt*pace[m.k]*Seasons.profile().tempo[m.k]*(m.enraged?1.35:1)*Math.min(1.8,1+wave*.035)*(m.slow>0?1-m.rate:1)/r
  walkEnemy(m,h,f*Wilds.pace(m),r)
 }else if(m.cool<=0){
  const duration=m.k===3?(wave===4?.78:.54):m.elite?.35:FirstSteps.opening()?.78:wave<=4?.55:.42
  m.visible15=null;m.swing15=duration;m.wind={left:duration,duration,pair:h!==hero,aim:direction(h.x-m.x,h.y-m.y)}
 }
 for(const other of mobs){
  if(m===other)continue
  const d=dist(m,other)||1,min=m.k===3||other.k===3?60:44
  if(d<min){m.x+=(m.x-other.x)/d*(min-d)*dt*4;m.y+=(m.y-other.y)/d*(min-d)*dt*4}
 }
 constrain(m)
}
function update(dt){
 elapsed+=dt
 if(atHome()){Town.step(dt);Duet.tick(dt);return}
 stepEnvironment(dt)
 cameraKick=Math.max(0,cameraKick-7*dt);screenPulse=Math.max(0,screenPulse-dt)
 if(phase==='fight'&&hitPause>0){hitPause-=dt;return}
 Duet.tick(dt)
 SpellStage.tick(dt)
 for(const f of fx)f.t+=dt
 fx=fx.filter(f=>f.t<f.life)
 if(clearing>0){
  const old=clearing;clearing=Math.max(0,clearing-dt)
  if(old>.48&&clearing<=.48){Relics.sweep();playMove('A08','SE')}
  if(clearing<=.48)advance(dt)
  if(!clearing)finishWave()
  return
 }
 advance(dt)
 if(atCamp()){moveHero(dt);walkCamp(dt);return}
 if(phase!=='fight')return
 if(trial){trialCheck(dt);return}
 elapsedFight+=dt
 const h=hero
 for(const prop of ['inv','dash','guard','flash','spin','leap','lunge','fast','chill','immune','undertow'])h[prop]=Math.max(0,h[prop]-dt)
 if(h.trace&&(elapsedFight>=h.trace.expires||h.dash<=0))h.trace=null
 if(h.guard<=0)expireShield(h)
 if(!h.glide)moveHero(dt)
 Techniques.track(dt)
 journeyStep(dt)
 landEnemies(dt)
 if(leg.active&&remaining>0&&(spawn-=dt)<=0&&!Crossing.reinforce()){
  const train=FirstSteps.opening()
  const crowd=mobs.length+landings.length
  if(train&&crowd>=4)spawn=.31
  else{
   // Groups open a window for a spread or a finisher. Reserve the next
   // spawn interval for recovery. Keep the original roster and headcount.
   const group=!lab&&!trial&&!bossWave&&wave>=2&&crowd<5
   const amount=group?Math.min(remaining,wave>=5&&crowd<3?3:2):1
   for(let j=0;j<amount;j++)spawnEnemy()
   spawn=train?1.52:amount*Math.max(.55,1.18-wave*.035)
  }
 }
 updateSkills(dt)
 if(stageStats.pursuit)Scout.ground(dt)
 if(lab?.practice)Lodge.practiceSupport()
 if(!lab&&phase==='fight'){
  if(h.chill>0&&automatic('C04')&&active('C04'))activate('C04')
  if(automatic('C02')&&active('C02')&&elapsedFight>=(h.springUntil||0)&&skills.reduce((n,s)=>n+Math.max(0,s.cd),0)>=3){
   activate('C02');h.springUntil=elapsedFight+1.6
  }
 }
 mobs=mobs.filter(m=>m.hp>0)
 for(const m of mobs){
  updateEnemy(m,dt)
  if(phase!=='fight')return
 }
 if(lab?.ex)Retry.tick(dt)
 tickDrops(dt)
 Dungeons.tick(dt);Wilds.tick(dt);Postroad.step(dt);Postwhale.step();Keepsakes.tick();Schools.tick()
 if(phase!=='fight')return
 for(const a of hazards){
  if(a.m.hp<=0)continue
  a.t+=dt
  if(a.t>=a.life){
   Seasons.erupt(a)
   for(const pet of allies())if(exposed(pet,a)){pet.hp-=a.damage;pet.hit=.18}
   Duet.danger(a)
   if(exposed(h,a))attackPlayer(a.m,a.damage,a.ice,false,a)
   if(phase!=='fight')return
  }
 }
 hazards=hazards.filter(a=>a.t<a.life&&a.m.hp>0)
 Relics.tick()
 for(let j=coins.length-1;j>=0;j--)if(elapsed-(coins[j].born??-1)>.19&&dist(coins[j],h)<54)collectCoin(coins.splice(j,1)[0])
 if(leg.active&&!mobs.length&&!landings.length&&remaining===0)sealField()
}
