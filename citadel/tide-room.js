'use strict'
// Rehearsal owns temporary inventory, progress, clocks and inputs. No drops
// or medals enter the travel save, including if a player quits at the bell.
const TideRoom=window.TideRoom=(()=>{
 let saved=null,move={x:0,y:0},advanceAt=0
 const steering=()=>move
 const active=()=>lab?.tide
 function kitItems(k,t){
  inventory=k.rows.split(' ').map(row=>{
   const [id,p]=row.split(':')
   return {...make(id,1+Number(p[0]),Number(p[1])),r:Number(p[2]||0)}
  })
  // The supports share one mask. Moving the orbit gem to the lightning
  // rod frees the two cells occupied by the fireball gem.
  if(t.mod===k.other)inventory.find(i=>i.id===k.mod).id=k.other
  if(t.orbit)inventory=inventory.filter(i=>i.id!==k.host)
  // Alternate stances use a matching physical implement in the same bag.
  if(!handPiece()){
   const old=inventory.find(i=>i.id[0]==='W')
   const rest=inventory.filter(i=>i!==old)
   const id=discipline().items.find(id=>canWear(id))
   const item=vacancy({...make(id),uid:old?.uid||nextId++},rest,old)
   if(item)inventory=rest.concat(item)
  }
  const get=id=>inventory.find(i=>i.id===id)
  get(t.orbit?k.skill:k.host).cut=Schools.info()[2]
  const a=get(k.skill),b=get(k.partner)
  a.mate=b.uid;b.mate=a.uid
  run.order=[b.uid,a.uid]
  stash=Array(slots).fill(null)
 }
 function launch(o={}){
  if((lab&&!active())||trial||drag||!initialized&&!window.skillLab)return false
  const role=Object.hasOwn(TideRelay.kits,o.job)?o.job:job
  if(!saved)saved={real:snapshot(),profile,history:historyStack,chapter:prefs.selectedChapter,pausedJourney,home,bagOpen,elapsed}
  Tide.leave();resetField()
  job=role
  const k=TideRelay.kit()
  const t={mode:o.mode||'boss',layout:o.layout||'split',auto:!!o.auto,job,off:!!o.off,basic:!!o.basic,stance:o.stance??k.slot,
   pause:false,drill:o.drill||0,seed:o.seed||0,mod:o.mod===k.other?k.other:'',orbit:job==='mage'&&!!o.orbit,show:true}
  lab={tide:t,practice:true,bench:{},tab:'G',sample:-1,real:saved.real,history:saved.history,summary:null}
  home=false;pausedJourney=null;profile=blankSky();profile.clears=26;profile.completed=31
  prefs.selectedChapter=1;profile.routes={1:{mode:2,level:Dungeons.level(),variant:0}}
  profile.schools9={[job]:k.school};historyStack=[]
  reset(false,t.stance);run.school9=k.school;run.tide19=Tide.fresh()
  run.tide19.mod=t.mod;run.tide19.off=t.off
  phase='shop';wave=t.mode==='shoal'?11:t.mode==='route'?(o.zone||9):12
  if(!t.basic){
   kitItems(k,t)
   // Two prior blessing choices are available on the normal twelve-area route.
   perks=['sword','arcane']
  }
  hero.max=hero.hp=maxLife()
  move={x:0,y:0};advanceAt=0
  start()
  if(t.seed)lab.seed=t.seed
  if(t.drill&&Tide.arena()?.boss){
   const b=Tide.arena().boss
   b.act=t.drill
   for(let i=0;i<(t.drill-1)*2;i++)b.left[i]=0
   TideCrab.skip()
  }
  world3D.snap=true
  return !!Tide.arena()
 }
 function close(){
  if(!saved)return
  if(active()?.ui)TidePanel.clear()
  const s=saved
  Tide.leave();resetField()
  saved=null;lab=null
  job=s.real.job;home=s.home;profile=s.profile;pausedJourney=s.pausedJourney
  prefs.selectedChapter=s.chapter;bagOpen=s.bagOpen;elapsed=s.elapsed
  applySnapshot(s.real);historyStack=s.history
  playMove(atCamp()?'A01':'B06','E');renderUI()
 }
 function result(clear,stopped=false){
  const t=active()
  if(!t||t.result)return
  t.result={clear,stopped,seconds:elapsedFight};t.pause=true
  clearActions()
 }
 // The demonstration uses the same aim, cooldowns, impact frames and
 // movement as a player. It never changes health or calls hit() directly.
 function pilot(dt){
  const t=active(),p=Tide.arena()
  if(!t?.auto||!p||!Tide.canAct()||t.pause||t.result||hitPause>0||modal)return
  const b=p.boss,time=elapsedFight
  const ranged=['mage','ranger'].includes(job)||['buckler','stars'].includes(discipline().id)
  const pos=Tide.at(hero),r=TideRelay.state()
  const targets=nearest().filter(m=>!m.crystal)
  let m=targets.find(a=>clearShot(hero,a,.14))
  move={x:0,y:0}
  if(p.wall&&time<1.61){
   const q=Tide.here(-1.64,2.45)
   if(dist(q,hero)>26)move=direction(q.x-hero.x,q.y-hero.y)
   return
  }
  if(!b&&!p.wall&&p.pack.drill&&(job==='mage'&&time<1.52||job==='ranger'&&time<1.79)){
   move={x:1,y:0}
   return
  }
  if(!m){
   if(p.wall&&targets.length)move=direction(-pos.x,2.36-pos.z)
   return
  }
  if(b){
   if(b.act===1){
    const arm=targets.find(q=>q.alias)
    if(arm&&dist(hero,arm)<(ranged?430:170))m=arm
   }
   if(b.act===2&&r?.active){
    const leech=targets.find(q=>q.leech!=null)
    if(leech)m=leech
   }
  }
  const d=dist(hero,m),a=direction(m.x-hero.x,m.y-hero.y,d)
  const focus=!b&&!t.basic
  const reach=ranged?focus?94:223:55
  // Aim through the centre of visible targets rather than chasing the
  // closest flank with a returning disk or a fan of arrows.
  if(focus&&(job==='knight'||job==='ranger')&&targets.length>=7){
   const group=targets.filter(q=>clearShot(hero,q,.14))
   if(group.length){
    const x=group.reduce((s,q)=>s+q.x-hero.x,0),y=group.reduce((s,q)=>s+q.y-hero.y,0)
    if(Math.hypot(x,y)>1)Object.assign(a,direction(x,y))
   }
  }
  const moving=d>reach
  if(moving)move=a
  if(r?.track&&['knight','ranger'].includes(job)&&!b&&time-r.track.at<.61)
   move={x:-r.track.dir.y,y:r.track.dir.x}
  if(b){
   const w=b.sweep.find(a=>a.at<=time&&a.end>=time)
   if(w){
    const echo=w.kind==='echo',left=w.end-time
    const threat=TideCrab.unsafe(w,hero)
    if(echo&&Math.abs(hero.x-w.p.x)>28)move={x:Math.sign(w.p.x-hero.x),y:0}
    if((echo||threat)&&left<=.245&&hero.dash<=0){
     const s=Tide.at(w.p)
     if(echo)move={x:0,y:-1}
     else if(w.kind==='slam'||w.kind==='brood'){
      move=direction((pos.x>0?-1:1)*.75,pos.z<1?1:-1)
     }else move={x:pos.x>s.x?1:-1,y:0}
     action('Space',move)
     return
    }
    if(echo&&Math.abs(hero.x-w.p.x)>28||threat&&left<.35)return
   }
  }
  if(focus&&ranged&&p.wall&&time>3.76&&hero.inv<=0&&hero.dash<=0&&targets.filter(m=>dist(m,hero)<118).length>=3){
   const out=pos.x<0?1:-1
   move=direction(out*3.7,3.38-pos.z)
   action('Space',move)
   return
  }
  if(!readyMove()||time<advanceAt)return
  const index=id=>skills.findIndex(s=>s.i.id===id&&s.cd<=0)
  const k=TideRelay.kit(),spell=index(k.skill),other=index(k.partner)
  let n=-1
  if(!b&&p.pack.drill&&time<1.21)return
  if(!b&&r?.active&&job==='assassin'&&!r.step&&hero.dash<=0&&d<126){
   move=a;action('Space',a);advanceAt=time+.19;return
  }
  if(focus&&job==='ranger'&&spell>=0&&hero.school.n>=2&&d<295)n=spell
  else if(focus&&job==='knight'&&spell>=0&&d<270&&hero.school.n>=1)n=spell
  else if(focus&&job==='knight'&&other>=0&&d<295&&hero.school.n>=2)n=other
  else if(focus&&job==='mage'&&other>=0&&d<156&&hero.school.n>=1)n=other
  else if(focus&&job==='mage'&&spell>=0&&d<246&&hero.school.n>=3)n=spell
  else if(focus&&(job==='knight'||job==='mage')&&hero.school.n<3)n=-1
  else if(!b&&job==='warrior'&&spell>=0&&d<186)n=spell
  else if(!r?.chord&&r?.active&&!r?.receipt&&r.cooldown<=time&&time<1.6&&!b&&d<320&&ranged)n=-1
  else if((r?.chord||!r?.active||d<(ranged?270:123))&&other>=0&&spell>=0&&job!=='assassin')n=other
  else if(spell>=0&&d<(ranged?325:156)&&(r?.chord||!r?.active||r?.count>0||time>4))n=spell
  else if((spell<0||!r?.active)&&d<(ranged?290:138))n=skills.findIndex(s=>s.cd<=0&&s.i.id!=='G08'&&s.i.id!=='G07')
  if(n>=0){action(n,a);advanceAt=time+.18;return}
  if((run.radiance||0)>=maxEnergy&&d<155&&(!r?.chord||r?.receipt)){action('KeyR',a);advanceAt=time+.24;return}
  if(d>reach+30&&(!ranged||d>305))return
  action('KeyJ',a);advanceAt=time+.15
 }
 return {launch,close,result,active,steering,pilot,menu:o=>TidePanel.menu(o)}
})()
