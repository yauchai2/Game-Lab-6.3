const assert=require('node:assert/strict')
require('./scene-fixture.cjs')(async(p,capture)=>{
 const check=await p.evaluate(()=>{
  const failures=[],tests=[]
  const ok=(q,s)=>q?tests.push(s):failures.push(s)
  home=false;job='knight';profile=blankSky();profile.completed=31;profile.clears=50
  prefs.selectedChapter=1
  window.arena15=(c,w,mode=0,seed=713)=>{
   prefs.selectedChapter=c;profile.routes={[c]:{mode}}
   reset(false,0);journey.seed=seed;phase='shop';wave=w
   const a=destination()
   Object.assign(hero,toGame(a))
   start();enterClearing();hero.inv=0;Wilds.tick(.01)
   landEnemies(2)
   return Landplay.read()
  }
  window.at15=t=>{elapsedFight=run.encounter.origin+t;Wilds.tick(.016)}
  let g=arena15(1,1)
  const centre={x:g.x,y:g.y}
  Object.assign(mobs[0],centre)
  at15(1.3);ok(!hero.chill,'tide warning is harmless')
  at15(3.625);ok(hero.chill>0&&mobs[0].wet>0&&stageStats.land.wet>0,'tide wets both')
  hero.chill=0;at15(3.7);ok(!hero.chill,'once per wave')
  at15(9);ok(!g.pincer,'single first tide')
  g=arena15(1,3);const sign=g.dx
  at15(7.31);ok(!g.pincer&&Math.abs(g.dx+sign)<.001,'returning crest')
  g=arena15(1,6);at15(12.8)
  ok(g.pincer&&!hero.chill,'double tide preserves centre')
  g=arena15(2,1)
  let cap=run.encounter.nodes[0]
  Object.assign(hero,{x:cap.x-60,y:cap.y})
  at15(.31);ok(hero.shield===12,'green shelter')
  Landplay.attack(hero,{x:1,y:0},98,1)
  ok(!cap.gone,'normal attack preserves green')
  at15(3.51)
  Object.assign(mobs[0],loc(hero))
  slash(24,130,1.5,'slash')
  if(!cap.gone){
   anim.aim={x:1,y:0};slash(24,130,1.5,'slash')
  }
  ok(cap.gone&&mobs[0].stun>0,'strike opens a gap')
  at15(5.2);ok(!hero.chill,'broken bloom cannot pulse')
  g=arena15(2,3)
  cap=run.encounter.nodes[0]
  elementAt('G02',cap,61)
  ok(cap.gone&&g.rubble.length>0,'fire shatters a cap')
  g=arena15(2,1)
  cap=run.encounter.nodes[0]
  Object.assign(hero,loc(cap));at15(4.82)
  ok(!hero.chill,'bloom warning')
  at15(4.9);ok(hero.chill>0,'purple pulse')
  g=arena15(3,1)
  const pos=(u,v)=>Landplay.world(g,u,v)
  const pillar=run.encounter.nodes[0]
  Object.assign(pillar,pos(-45,0))
  Object.assign(hero,pos(48,0))
  const opposite=pos(-131,0)
  ok(Wilds.cover(opposite,hero),'ice shelter blocks sight')
  at15(4.22)
  ok(!hero.chill&&stageStats.land.cover>0,'ice shadow')
  anim.aim={x:-g.dx,y:-g.dy};slash(33,164,1.3,'slash')
  ok(!pillar.gone,'light strike preserves cover')
  slash(33,164,1.3,'heavy')
  ok(pillar.gone&&stageStats.land.broken>0,'heavy breaks cover')
  at15(11.42);ok(hero.chill>0,'no shadow after break')
  g=arena15(4,1)
  Object.assign(hero,pos(0,-g.r*.34))
  at15(.2);ok(Landplay.stride(-g.dx,-g.dy,.01)===1,'wind warm-up')
  at15(1.1)
  const aim=JSON.stringify(anim.aim)
  ok(Landplay.stride(-g.dx,-g.dy,.01)>1&&Landplay.stride(g.dx,g.dy,.01)<1,'opposing directions')
  ok(JSON.stringify(anim.aim)===aim,'wind preserves aim')
  at15(5);ok(Landplay.stride(g.dx,g.dy,.01)===1,'wind moves across')
  g=arena15(4,10)
  const themes=[]
  for(const t of [0,8,15,23]){at15(t);themes.push(g.kind)}
  ok(themes.join()==='4,1,3,4','finale plays in sequence')
  for(let c=0;c<5;c++){
   const first=arena15(c,1,2).kind
   const next=arena15(c,5,2).kind
   g=arena15(c,9,2)
   ok(first!==next&&g.list.join()===[first,next].join(),'route '+c)
   for(let j=0;j<=3;j++){
    at15(7.2*j+1.17)
    Wilds.models()
    const show=island.tokens8.filter(p=>!p.hidden)
    ok(show.length===run.encounter.nodes.length&&show.every(p=>p.biome15===g.kind),'prop set '+c+'-'+j)
   }
  }
  // Immunity must filter out bad effects only. A dodge through shelter
  // still grants the companion their own ward, even with the leader down.
  g=arena15(2,1)
  ok(Duet.start('couch','mage'),'second player joins')
  const ally=Duet.actor()
  cap=run.encounter.nodes[0]
  Object.assign(ally,loc(cap),{ward:0,roll:.35,inv:.39})
  Object.assign(hero,loc(cap))
  expireShield(hero);at15(.31)
  ok(ally.ward===2.5&&hero.shield===12,'simultaneous shelter in a roll')
  ally.ward=0;at15(.41);ok(!ally.ward,'same mushroom only once')
  at15(4.9);ok(!ally.chill,'roll through spore blast')
  at15(7.2+3.5)
  ally.inv=ally.roll=0;at15(7.2+4.9)
  ok(ally.chill>0,'unprotected spore blast')
  ally.ward=0;expireShield(hero)
  ok(Duet.down(mobs[0],9,false,null,'S'),'leader down')
  Landplay.attack(ally,{x:1,y:0},8,PI,true)
  ok(cap.gone&&ally.ward===3&&!hero.shield,'companion handles broken mushroom alone')
  Duet.stop()
  // Legacy in-flight trips retain the previous circle hazards.
  prefs.selectedChapter=3;reset(false,0);phase='shop';wave=1;delete run.rules15
  start();enterClearing();Wilds.tick(.01)
  ok(!Landplay.read()&&run.encounter.nodes.length>0,'legacy trip')
  return {failures,tests:tests.length}
 })
 console.log(check)
 assert.deepEqual(check.failures,[])
 for(const [i,t] of [[1,3.8],[2,4.21],[3,3.68],[4,1.9]]){
  const key=await p.evaluate(([i,t])=>{
   arena15(i,1);at15(t)
   elapsed+=6;frameStep=.02;world3D.snap=true
   paintField();elapsed+=1.6;paintField();paintField()
   return Adventure8.state().ground15.kind
  },[i,t])
  assert.equal(i,key)
  await capture('terrain-'+i)
 }
 console.log('PASS tides, caps, ice, wind, five expedition sequences, old trips')
}).catch(e=>{console.error(e);process.exitCode=1})
