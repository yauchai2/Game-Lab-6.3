'use strict'
// The five expedition routes consume two receipts, never a hit counter on
// each projectile. Everything between launch and contact is checkpoint data.
const TideRelay=(()=>{
 const kits={
  knight:{name:'飛盾封港',slot:2,school:1,skill:'G13',partner:'G15',mod:'S02',other:'S01',host:'G13',color:0xffb642,tip:'擲出飛盾後向側面跑，接盾封住退路。',rows:'G13:22 G15:11 S02:23 S03:21 W09:24'},
  warrior:{name:'回山裂岸',slot:1,school:1,skill:'G16',partner:'G17',mod:'S05',other:'S07',host:'A01',color:0xf97935,tip:'把地裂打向岸壁，戰吼再震一次。',rows:'G16:22 G17:11 S05:33 S09:12 A01:24 W05:413'},
  mage:{name:'雷走潮線',slot:1,school:1,skill:'G04',partner:'G11',mod:'S02',other:'S07',host:'G01',color:0x729bff,tip:'潮汐潑濕敵人，三秒內接上雷弧。',rows:'G04:12 G11:231 S02:12 S03:21 G01:42 W01:31'},
  ranger:{name:'穿林折返',slot:0,school:0,skill:'G22',partner:'G23',mod:'S01',other:'S02',host:'G22',color:0x4bdec1,tip:'先放棘網，穿林箭離手後橫移接箭。',rows:'G22:120 G23:231 S01:13 S03:21 W19:40'},
  assassin:{name:'兩岸裁影',slot:0,school:3,skill:'G27',partner:'G25',mod:'S07',other:'S04',host:'A01',color:0xc093ff,tip:'翻滾留影，再用鏡影步穿過敵群。',rows:'G27:22 G25:321 S07:12 S06:13 A01:20 W02:241'}
 }
 const timing=Object.freeze({window:4,cooldown:2.4})
 const kit=()=>kits[job]
 const state=()=>Tide.flight()?.relay
 const xy=(p,x=0,y=0)=>({x:p.x+x,y:p.y+y})
 const ptr=(p,d,l,v=0)=>xy(p,l*d.x-v*d.y,l*d.y+v*d.x)
 const pointDir=(p,q)=>direction(q.x-p.x,q.y-p.y)
 const turn=(d,a)=>({x:d.x*Math.cos(a)-d.y*Math.sin(a),y:d.y*Math.cos(a)+d.x*Math.sin(a)})
 function setup(bag=inventory){
  const k=kit(),spec=run.tide19||{},row=Schools.info()
  const host=bag.find(q=>q.cut===row[2]),gem=bag.find(q=>q.id===k.skill)
  const req=bag.find(q=>q.id===row[3]),paired=!!(gem&&fusion(gem,bag))
  const mods=gem?[k.mod,k.other].filter(id=>bag.some(q=>support(q)&&linksTo(q,gem,bag).includes(id))):[]
  const mod=spec.mod==='none'?null:spec.mod?mods.find(id=>id===spec.mod):mods[0]
  const active=!!(Schools.at()===k.school&&host&&req&&gem&&!spec.off&&Resonance.ready(row,bag))
  return {k,host,req,gem,mod,mods,paired,active,row}
 }
 function create(){
  const {k,mod,paired,gem,active}=setup()
  return {skill:k.skill,gem:gem?.uid||0,mod:mod||'',paired,active,
   cooldown:0,count:0,next:0,events:[],hits:0,kills:0,amount:0,focus:0,
   recent:[],best:0,lastSpell:-1,history:[],rhythm:0,elapsed:0}
 }
 function spell(s,m){
  const r=state()
  if(!r?.active||s?.i?.uid!==r.gem||!s.casts||r.lastSpell===s.casts||!leg.active||!Tide.canAct())return
  r.lastSpell=s.casts
  if(elapsedFight<r.cooldown)return
  const c=s.tideCast||{}
  r.receipt={at:elapsedFight,where:xy(m),uid:m.uid,wet:m.wet>0,from:c.from||xy(hero),to:c.to||xy(m),d:c.d||pointDir(hero,m)}
  pair(r)
 }
 function main(p,h,d,id){
  const r=state()
  if(!r?.active||!leg.active||elapsedFight<r.cooldown||!Tide.canAct())return
  r.chord={at:elapsedFight,p:xy(p),h:xy(h),d:xy(d),uid:id}
  pair(r)
 }
 function cast(s,d){
  if(s.i.uid!==state()?.gem)return
  s.tideCast={from:xy(hero),d:xy(d)}
 }
 function blink(s,a,b){
  if(s.tideCast){s.tideCast.from=xy(a);s.tideCast.to=xy(b)}
 }
 function dodge(p){
  const r=state()
  if(r)r.step={...xy(p),at:elapsedFight}
 }
 function nearby(p){
  return mobs.filter(m=>m.hp>0&&!m.crystal&&!m.practiceHidden&&clearShot(p,m,.06))
   .sort((a,b)=>dist(a,p)-dist(b,p)||a.uid-b.uid)
 }
 function ray(from,d,length){
  const to=ptr(from,d,length)
  stopAtWall(from,to,.06)
  return to
 }
 function pair(r){
  const c=r.chord,s=r.receipt,now=elapsedFight
  if(!c||!s||Math.abs(c.at-s.at)>timing.window+1e-7||r.cooldown>now)return
  r.chord=r.receipt=null
  const q=(hero.power+97*(1+.125*Number(!!r.mod)+.125*Number(r.paired))*(1+.16*Dungeons.level()))/2
  const a=xy(s.from),o=xy(s.where)
  let d=pointDir(a,o)
  if(dist(a,o)<15)d=dist(a,s.to)>10?pointDir(a,s.to):s.d
  if(['warrior','ranger','knight'].includes(job)&&s.d&&Math.hypot(s.d.x,s.d.y)>.73)d=direction(s.d.x,s.d.y)
  if(!d||!Number.isFinite(d.x)||Math.hypot(d.x,d.y)<.5)d=c.d
  if(Math.hypot(d.x,d.y)<.5)d=vector(hero.dir)
  const enemies=nearby(o),body=enemies.find(m=>m.tidePart&&dist(o,m)<130)
  const single=body&&!enemies.some(m=>m.uid!==body.uid&&m.tideSlot!==body.tideSlot&&dist(o,m)<METRE*5)
  const t=r.track={at:now,job,mod:r.mod,k:r.count++,q,damage:0,count:0,bonus:0,ids:[],receipts:{},lanes:[],origin:xy(c.p),from:a,dir:d,endpoint:o}
  r.cooldown=now+timing.cooldown;r.elapsed=now;r.events=[]
  function path(start,end,begin,span,width,kind,factor=1,earned=false,back=false,lock=0){
   if(dist(start,end)<3)end=xy(end,3)
   const line={a:xy(start),b:xy(end),begin,span,width,kind,factor,earned,back,lock,passed:[],i:t.lanes.length}
   t.lanes.push(line)
   return line
  }
  if(single){
   path(a,body,.02,.21,42,'focus',1,false,false,body.uid);r.focus++
  }else if(!r.mod){
   path(a,ray(a,d,Math.min(354,dist(a,o)+108)),.05,.43,49,'core')
  }else if(job==='mage'){
   // At most four fronts. Wet connections get the short, bright secondary beat.
   const seeds=nearby(o).filter(m=>dist(o,m)<178).slice(0,r.mod==='S02'?4:3)
   const used=new Set(seeds.map(m=>m.uid))
   if(!seeds.length)path(a,o,.04,.23,46,'electric')
   for(const [i,seed] of seeds.entries()){
    let start=seed
    const t0=.01+.048*i
    path(o,seed,t0,.124,58,'electric',1,s.wet||seed.wet>0,false,seed.uid)
    if(r.mod==='S07'){
     path(o,seed,t0+.36,.16,64,'electric',.45,s.wet,true)
     continue
    }
    for(let k=1;k<=2;k++){
     const choices=nearby(start).filter(m=>!used.has(m.uid)&&dist(m,start)<=METRE*3.8)
     // Prefer conduction along the wave and keep the front moving away from the caster.
     const score=m=>Number(m.wet>0)*135+((m.x-start.x)*d.x+(m.y-start.y)*d.y)*.72-dist(m,start)*.42
     const next=choices.sort((l,b)=>score(b)-score(l)||l.uid-b.uid)[0]
     if(!next)break
     used.add(next.uid)
     const conduct=!!(start.wet>0||next.wet>0)
     const lane=path(start,next,t0+.137*k,.137,53,'electric',.82**(conduct?k-1:k),conduct,false,next.uid)
     lane.hop=k;start=next
    }
   }
  }else if(job==='warrior'){
   for(let i=-1;i<=1;++i){
    const v=turn(d,i*.345),end=ray(a,v,415)
    const bounce=dist(a,end)<408
    path(a,end,.045+.036*Math.abs(i),.405,r.mod==='S05'?94:72,'rock',1,bounce)
    if(bounce){
     const normal=Tide.normal(end)
     const reflected=turn({x:normal.x?-v.x:v.x,y:normal.y?-v.y:v.y},i*.22)
     path(end,ray(end,reflected,209),.51,.32,70,'rock',1,true,true)
    }else if(r.mod==='S07')path(a,end,.405,.37,76,'rock',.45,false,true)
   }
  }else if(job==='knight'){
   const ahead=nearby(a).map(m=>(m.x-a.x)*d.x+(m.y-a.y)*d.y).filter(n=>n>0)
   const reach=bound(Math.max(dist(a,o)+114,...ahead),216,383),v=turn(d,-.31),w=turn(d,.31)
   const left=ray(a,v,reach),right=ray(a,w,reach)
   path(a,left,.02,.23,77,'shield')
   path(left,right,.25,.23,73,'shield')
   const last=path(right,a,.51,.32,77,'shield',1,false,true)
   last.recall=true
   for(const [i,p]of[left,right].entries()){
    if(r.mod==='S01')path(o,ray(o,turn(d,(i?1:-1)*.45),218),.195,.34,63,'shield',.86)
    else{
     const n=nearby(p).find(m=>dist(m,p)<179&&dist(m,p)>51)
     if(n)path(p,n,.31+i*.18,.21,52,'shield',.82,false,false,n.uid)
    }
   }
  }else if(job==='ranger'){
   path(a,o,.01,.18,53,'arrow')
   for(let i of [-1,1]){
    const end=ray(o,turn(d,i*(r.mod==='S01'?.453:.13)),327)
    const target=r.mod==='S02'?nearby(end).find(m=>dist(end,m)<179):null
    const p=target||end
    path(o,end,.18,.25,60,'arrow',r.mod==='S01'?.86:1)
    if(target)path(end,p,.43,.12,51,'arrow',.82)
    if(setup().gem?.cut==='T01'){
     const back=path(p,a,.56,.33,57,'arrow',1,false,true)
     back.recall=true;back.out=pointDir(o,p)
    }
   }
  }else{
   const l=r.step&&now-r.step.at<4?r.step:a,b=s.to||o
   const v=dist(l,b)>1?pointDir(l,b):d
   const w=dist(l,b)>2*METRE
   for(const i of [-1,1]){
    const start=ptr(l,v,-57,-i*91),end=ptr(b,v,85,i*91)
    stopAtWall(l,start,.12);stopAtWall(b,end,.12)
    path(start,end,.04+.105*(i+1),.235,69,'shade',1,w)
    const again=path(end,start,.4+.105*(i+1),.24,65,'shade',r.mod==='S04'?1:.45,w,true)
    if(r.mod==='S04')again.chase=true
   }
  }
  TideSound.play('rush',.48,o)
  if(r.count===1)Tide.flash(kit().name)
 }

 function hurt(r,t,lane,m,outer){
  const key=m.tidePart?'slot'+m.tideSlot:m.uid
  let b=t.receipts[key]
  if(!b&&t.ids.length>=18||t.count>=24)return
  const first=!b,focused=lane.kind==='focus'
  if(!first&&(b.second||b.lane===lane.i))return
  const earned=lane.earned||!first&&job==='warrior'&&b.lane!==lane.i
  const normal=!m.elite&&!m.tidePart&&m.k!==3
  const extra=normal&&earned&&!b?.bonus
  if(!first&&!lane.back&&!extra)return
  let n=focused?2.75:!first?Math.min(.55,1.65*lane.factor):1.65*lane.factor*(outer?.75:1)
  if(extra){n+=.75;t.bonus++}
  const cap=m.tidePart?2.75:normal?2.95:2.20
  const raw=Math.min(cap-(b?.amount||0),n)
  if(raw<=0)return
  if(first)t.ids.push(key)
  t.receipts[key]={lane:lane.i,bonus:extra||!!b?.bonus,second:!first,amount:(b?.amount||0)+raw}
  const damage=t.q*raw*(m.elite&&!m.tidePart?.55:1),before=stageStats.damage
  hit(m,damage,'#'+kit().color.toString(16).padStart(6,'0'),0,null,kit().name,{tide:true,token:t.k,pass:lane.i})
  const dealt=stageStats.damage-before
  if(!dealt)return
  t.count++;t.damage+=dealt;r.hits++;r.amount+=dealt
  if(m.hp<=0)r.kills++
  r.events.push({p:xy(m),at:elapsedFight,kill:m.hp<=0,focus:focused,lane:lane.i})
 }
 function tick(dt){
  const r=state()
  if(!r||!leg.active)return
  const now=elapsedFight,t=r.track
  if(r.chord&&now-r.chord.at>timing.window)r.chord=null
  if(r.receipt&&now-r.receipt.at>timing.window)r.receipt=null
  if(!t)return
  const age=now-t.at
  if(age>1.55){
   r.history.push([t.k,t.count,t.ids.length,t.bonus,Math.round(t.damage)])
   if(r.history.length>24)r.history.shift()
   r.track=null;r.events=[];return
  }
  for(const line of t.lanes){
   const u=(age-line.begin)/line.span
   if(u<0||line.done)continue
   if(!line.started){
    if(line.recall){
     line.b=xy(hero)
     const dx=hero.x-t.from.x,dy=hero.y-t.from.y
     if(line.out){
      const d=pointDir(line.b,line.a)
      line.earned=-d.x*line.out.x-d.y*line.out.y<Math.cos(25*PI/180)
     }else line.earned=Math.abs(dx*t.dir.y-dy*t.dir.x)>=1.5*METRE
    }else if(line.chase)line.b=ptr(line.b,pointDir(t.from,hero),Math.min(117.5,dist(t.from,hero)))
    if(line.lock){
     const m=mobs.find(m=>m.uid===line.lock&&m.hp>0)
     if(m&&dist(m,line.b)<75&&(!line.hop||dist(line.a,m)<=METRE*3.8))line.b=xy(m)
    }
    stopAtWall(line.a,line.b,.08)
    line.started=true;line.head=xy(line.a)
   }
   const p=line.head
   const q=line.head=xy(line.a,(line.b.x-line.a.x)*Math.min(u,1),(line.b.y-line.a.y)*Math.min(u,1))
   const list=mobs.filter(m=>m.hp>0&&!m.crystal&&!m.practiceHidden&&!line.passed.includes(m.uid))
    .filter(m=>line.kind!=='focus'||m.uid===line.lock)
    .filter(m=>along(m,p,q)<=line.width&&clearShot(q,m,.04))
    .sort((a,b)=>dist(a,p)-dist(b,p)||a.uid-b.uid)
   for(const m of list){
    line.passed.push(m.uid)
    hurt(r,t,line,m,job==='warrior'&&r.mod==='S05'&&along(m,p,q)>72)
   }
   if(u>=1)line.done=true
  }
  if(!t.cap&&age>.58&&r.events.length){
   t.cap=xy(r.events.at(-1).p);t.capAt=age
   TideSound.play('crack',.32,t.cap)
  }
 }
 function killed(m){
  const r=state()
  if(!r||m.tidePart||m.crystal)return
  r.recent=r.recent.filter(n=>elapsedFight-n<1.5-1e-8)
  if(!m.elite)r.recent.push(elapsedFight)
  r.best=Math.max(r.best,r.recent.length)
 }
 return {kits,kit,timing,state,setup,create,cast,blink,dodge,spell,main,tick,killed}
})()
