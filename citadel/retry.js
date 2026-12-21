'use strict'
// Practice the last threat in the existing workshop. No live inventory,
// quest progress, save writes, loot, or time from the failed run is used.
const Retry=(()=>{
 function describe(m,ram,zone){
  const kind=zone?'area':ram?'rush':m.k===4?'shot':m.guardian15?'sweep':'claw'
  const hint={area:zone?.inner?'站進圓心，或退到圈外':zone?.start?'往光帶兩側走':'離開紅圈再反擊',
   rush:m.charge?.lesson?'實線亮起才向側面走':'往衝線旁邊走',
   shot:'箭出手前舉盾，把它彈回去',sweep:'繞到背後，等牠掃空',claw:'離開扇形，回身反擊'}[kind]
  const brief={kind,hint,guard:!!m.guardian15,lesson:!!m.charge?.lesson,
   type:m.type??10,wind:m.charge?.wind??m.swing15??.64}
  if(zone){
   const delta=p=>({x:p.x-hero.x,y:p.y-hero.y})
   const {r,inner,el,life,ice}=zone
   brief.zone={...delta(zone),r,inner,el,life,ice}
   if(zone.start)Object.assign(brief.zone,{start:delta(zone.start),end:delta(zone.end)})
  }
  return brief
 }
 function valid(q){
  const point=o=>o&&Number.isFinite(o.x)&&Math.abs(o.x)<1900&&Number.isFinite(o.y)&&Math.abs(o.y)<1900
  const z=q?.zone
  return q&&['rush','sweep','shot','area','claw'].includes(q.kind)&&
   Number.isInteger(q.type)&&!!actors[q.type]&&q.wind>0&&q.wind<5&&
   (!z&&q.kind!=='area'||q.kind==='area'&&point(z)&&z.r>0&&z.r<900&&z.life>0&&z.life<15&&
    Number.isFinite(z.inner)&&z.inner>=0&&(!z.start||point(z.start)&&point(z.end)))
 }
 function open(){
  if(lab||trial||modal||phase!=='lose'||!valid(run.fellTo?.drill))return
  const hint=run.fellTo.drill
  lab={practice:true,replay:hint,bagOpen,real:snapshot(),history:historyStack,
   bench:{},tab:'G',sample:-1,held:null,summary:null,original:hero.hp}
  resetField();phase='shop';historyStack=[];run=structuredClone(run);delete run.encounter
  wave=1;run.wounds=0;stash=Array(slots).fill(null)
  inventory=structuredClone(inventory).filter(i=>i.id[0]!=='C')
  hero.hp=hero.max;start()
  stageStats.gate={lines:0,rush:0,evaded:0,wall:0,sweeps:0,breaks:0}
  remaining=0;landings=[];bossWave=false
  lab.origin=toGame(destination())
  next()
 }
 function next(){
  const q=lab.replay,p=lab.origin
  Object.assign(hero,p,{inv:0,dash:0,flash:0,guard:0,shield:0,hp:hero.max,dir:'E',chill:0,pending:null})
  const length=q.kind==='rush'||q.kind==='shot'||q.kind==='area'?225:48
  let pos
  for(let j=0;j<8;++j){
   const r=castSpot(p,turned({x:1,y:0},j*PI/4),length)
   if(!pos||dist(r,p)>dist(pos,p))pos=r
   if(dist(pos,p)>=length-1)break
  }
  const m=mob(q.type,pos.x,pos.y)
  m.max=m.hp=1e8;m.practice=true;m.cool=0
  mobs=[m];droplets=[];hazards=[];bolts=[];tasks=[];fx=[]
  hero.steps15.queue=[]
  lab.ex={m,at:elapsedFight+.74,hp:hero.hp,parries:stageStats.parries}
  playMove('A01','E')
  world3D.snap=true
  say(q.hint)
 }
 function tick(dt){
  const ex=lab?.ex
  if(!ex)return
  const m=ex.m,q=lab.replay
  if(ex.end){
   if(elapsedFight>=ex.end)next()
   return
  }
  if(elapsedFight<ex.at)return
  if(!ex.fire){
   ex.fire=elapsedFight
   const aim=direction(hero.x-m.x,hero.y-m.y)
   if(q.kind==='rush'){
    m.guardian15=q.guard;m.chargeLesson=q.lesson
    startRush(m);m.charge.wind=q.wind
   }else if(q.kind==='shot'){
    m.cast=0;m.draw={aim,life:.96,t:0}
   }else if(q.zone){
    const z=q.zone,from=p=>({x:hero.x+p.x,y:hero.y+p.y})
    const [tone,rim,color]=Seasons.palette[z.el]||Seasons.palette.bolt
    hazards=[{...z,...from(z),m,tone,rim,color,t:0,damage:25,
     start:z.start?from(z.start):undefined,end:z.end?from(z.end):undefined}]
   }else m.wind={aim,left:q.wind,duration:q.wind}
  }
  if(m.charge)moveRush(m,dt)
  else if(m.draw)hoverBee(m,dt)
  else if(m.wind){
   const {aim}=m.wind
   if((m.wind.left-=dt)>0)return
   m.wind=null
   const d=dist(m,hero)
   if(d<touchRange(m)+16&&clearShot(m,hero,.13)&&(hero.x-m.x)*aim.x+(hero.y-m.y)*aim.y>=d*Math.cos(1.18))
    attackPlayer(m)
  }
  if(!m.charge&&!m.wind&&!m.draw&&!hazards.length&&!droplets.length){
   ex.end=elapsedFight+1.65
   say(hero.hp<ex.hp?'再試一次':stageStats.parries>ex.parries?'精準格擋':'成功避開傷害')
  }
 }
 return {describe,valid,open,tick}
})()
