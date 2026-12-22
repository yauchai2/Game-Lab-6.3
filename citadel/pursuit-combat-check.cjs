// Close each stance's opening line, then isolate one reinforcement so a
// specific move can be checked at multiple timesteps without random crowds.
// Production damage, skill handling, sight clipping and timers stay intact.
'use strict'
const assert=require('node:assert/strict')
require('./scene-fixture.cjs')(async p=>{
 const report=await p.evaluate(()=>{
  const check=(v,s)=>{if(!v)throw Error(s)}
  const rows=[],patterns=new Set()
  world3D.load=function(s,d){this.data=s;this.islands=d}
  prefs.motion=false
  function zone(role,index,c=2){
   job=role;home=false;modal='';profile=blankSky();profile.clears=2
   prefs.selectedChapter=c;Voyage.set(job,index);reset(false,index)
   journey.seed=16273;wave=3;run.flourish=2;run.lastPick=3
   start()
   const dest=toGame(destination())
   Object.assign(hero,{x:dest.x-244,y:dest.y,inv:0})
   enterClearing()
   check(stageStats.formation16===Vanguard.kind(),'formation '+discipline().id)
   check(remaining+landings.length===waveSize,'wave size')
   check(landings.filter(a=>a.enemy.order16).length===3,'mismatched line')
   const shapes=Vanguard.group(Vanguard.kind())
   const front=landings.filter(a=>a.enemy.order16).map(a=>a.enemy).sort((a,b)=>a.seat16-b.seat16)
   for(let n=0;n<3;n++){
    check(Math.abs(dist(hero,front[n])-Math.hypot(...shapes[n]))<.01,'target range')
    check(!Dungeons.out(front[n].x,front[n].y)&&clearShot(hero,front[n]),'invalid front')
   }
   remaining=12
   landings=[];mobs=[];leg.active=true;leg.closedAt=0
   Adventure8.state().nodes=[]
  }
  function combat(id,dt=1/60,behaviour='idle'){
   const [kind]=Scout.patterns[id]
   const r=stageStats.pursuit={go:true,front:enemyIndex,spawned:false,id,mode:'duel',hits:0,shots:0,counter:'',avoided:0,turned:0}
   elapsedFight=6;leg.trap16=null;remaining=4;droplets=[];fx=[];mobs=[];landings=[]
   const centre=toGame(destination())
   Object.assign(hero,{...centre,immune:0,inv:0,hp:hero.max})
   spawnEnemy(false,centre.x+170,centre.y,false,2)
   const m=landings[0].enemy
   check(m.carrier?.id===id,'missing '+id)
   const s=m.carrier,tell=()=>[s.phase,s.life,s.t,r.shots].join('/')
   let acted=false
   for(let j=0;j<7/dt;j++){
    elapsedFight+=dt
    if(landings.length){landEnemies(dt);continue}
    if(!acted&&s.phase==='wind'&&behaviour==='sidestep'){
     hero.y+=m.y<hero.y?151:-151;acted=true
    }
    if(!acted&&s.phase==='second'&&behaviour==='net'){
     classPulse({i:{id:'G23'},casts:1},loc(m),117);acted=true
    }
    if(!acted&&s.phase==='wind'&&behaviour==='pillar'){
     Adventure8.state().nodes=[{x:(s.origin.x+s.focus.x)/2,y:(s.origin.y+s.focus.y)/2,r:40,low:true}]
     acted=true
    }
    if(!acted&&s.phase==='wind'&&behaviour==='smash'){
     Adventure8.state().nodes=[{x:s.origin.x+s.aim.x*77,y:s.origin.y+s.aim.y*77,r:45,slot:0}]
     acted=true
    }
    if(s.phase!=='done')Scout.tick(m,dt)
    if(leg.trap16&&behaviour==='lure'&&!acted){
     const q=leg.trap16
     const nearby=mob(1,q.x+22,q.y)
     mobs.push(nearby);acted=true
    }
    if(leg.trap16&&behaviour==='away'&&!acted){
     m.x+=175;acted=true
    }
    Scout.ground(dt);tickDrops(dt)
    check(Scout.valid({stageStats,leg,droplets},s),id+' invalid '+tell())
    if(s.phase==='done'&&!droplets.length)break
   }
   check(s.phase==='done'&&r.tell>=6,id+' no release '+tell())
   if(behaviour==='idle')check(r.shots>0,id+' no ordinary attack '+tell()+' '+r.counter)
   if(behaviour==='net')check(acted&&r.shots===1&&r.counter==='棘網截停','failed root '+JSON.stringify(r))
   if(behaviour==='lure')check(acted&&r.turned===1&&mobs[1].slow>0&&hero.chill<.25,'trap')
   if(behaviour==='away')check(!leg.trap16&&r.counter,'kept cover')
   if(behaviour==='pillar'||behaviour==='smash')check(r.counter,id+' ignored cover')
   if(behaviour==='sidestep')check(r.shots&&r.hits===0,'retargeted after warning')
   Adventure8.state().nodes=[]
   patterns.add(id)
   return [id,r.shots,r.counter]
  }
  for(const role of jobs)for(let n=0;n<3;n++){
   zone(role,n)
   const id=discipline().id
   const pair=Pursuit.pairs[id]
   check(pair.every(v=>canWear(v)&&!active(v)),'unavailable offer '+id)
   const actions=pair.map(v=>combat(v))
   for(const v of pair)check(combat(v,1/30)[1]===combat(v,1/120)[1],'fps '+v)
   rows.push([id,Vanguard.kind(),actions])
  }
  for(const k of Object.keys(Scout.patterns))if(!patterns.has(k))combat(k)
  combat('W26',1/60,'net')
  combat('G23',1/60,'lure');combat('G20',1/60,'lure')
  combat('G26',1/60,'away');combat('G14',1/60,'away')
  for(const k of ['W01','W09','W19'])combat(k,1/60,'pillar')
  for(const k of ['W19','G24','W05','G21','G17'])combat(k,1/60,'sidestep')
  for(const c of [2,3]){
   zone('warrior',1,c)
   delete Adventure8.state().nodes
   Wilds.tick(1/60)
   check(Landplay.read()?.kind===c,'terrain '+c)
   combat('W05',1/60,'smash')
   check(stageStats.land.broken>0,'ground intact '+c)
  }
  return {rows,all:patterns.size}
 })
 assert.equal(report.rows.length,15)
 assert.equal(report.all,30)
 console.log('OK · 15 opening lines, 30 offer sides at 30/60/120Hz, '+report.all+' carrier items, 15 counters')
}).catch(e=>{console.error(e);process.exitCode=1})
