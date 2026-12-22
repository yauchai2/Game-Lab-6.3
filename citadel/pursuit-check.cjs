// Simulate the deal boundary. The combat and page-loss tests use the same
// deal but never jump over an attack. No table is constructed by hand.
const assert=require('node:assert/strict')
require('./scene-fixture.cjs')(async p=>{
 const detail=await p.evaluate(()=>{
  const check=(v,msg)=>{if(!v)throw Error(msg)}
  const log=[],next=()=>{Object.assign(hero,toGame(destination()));finishWave()}
  function fresh(){
   home=false;profile=blankSky();job='ranger';prefs.selectedChapter=0;modal=''
   reset(false,0);journey.seed=16273;start();next()
   pick(offers.indexOf('S01'));start()
  }
  function pick(j){
   chooseShop(j)
   const p=TrailUI.plan(j),i=storeItem
   check(p.quick?Finds.takeQuick(i):p.host?socketGem(i,p.host):
     p.edit?Packing.commit(i,p.edit):commitPlacement(i,p.q,p.slot),'cannot take '+offers[j])
  }
  const identity=()=>JSON.stringify([inventory,stash,run.roll11,offers,materials,run.flourish,gold,nextId,bought,hero.hp,run.wish15])
  const full=()=>{
   for(let y=0;y<rows;y++)for(let x=0;x<columns;x++)if(openCell(x,y)&&!at(x,y))inventory.push(make('C01',x,y))
   for(let j=0;j<slots;j++)stash[j]=make('C01')
  }
  const rule=gearPairs.find(r=>r.out==='W25')
  for(const scene of ['open','full','wish','narrow'])for(const item of [0,1])for(const go of [false,true]){
   fresh()
   next()
   if(scene==='full'){full();roll();resetChoice();changed()}
   check(validate(snapshot())&&new Set(offers).size===4,'illegal deal')
   const raw=identity(),source=offers.slice(),original=structuredClone(run.roll11)
   if(scene==='full'){
    check(!Pursuit.invite(),'offered blocked gear')
    const slots=[]
    for(const [j,id] of offers.entries()){
     const q=TrailUI.plan(j)
     if((q.quick||q.host)&&!slots.some(k=>Finds.purpose(offers[k])===Finds.purpose(id)))slots.push(j)
    }
    check(slots.length>=2,'no distinct full-bag actions')
    pick(slots[item]);check(!Pursuit.choose(go),'no carrier expected')
    undo();check(identity()===raw,'full-bag undo');pick(slots[item]);start()
    check(phase==='fight'&&!Pursuit.ticket(),'cannot leave full')
    log.push([scene,item,go,'instant or socket']);continue
   }
   check(Pursuit.invite()&&source[0]==='W26'&&source[1]==='G23','pair unavailable')
   for(let i=0;i<3;i++)offers.forEach((_,j)=>TrailUI.plan(j))
   check(identity()===raw,'preview mutated inventory or randomness')
   pick(1-item);Pursuit.choose(!go);undo()
   check(!Pursuit.ticket()&&identity()===raw,'wrong undo')
   const promised=original[1-item]
   pick(item)
   check(validate(snapshot())&&run.flourish===2&&Pursuit.held().id===promised.id,'bad receipt')
   if(scene==='wish'){
    const want=promised.id==='W26'?rule:guildBonds.find(r=>r.a==='G22'&&r.b==='G23')
    applyWish(want,true);check(wishedId()===promised.id,'collision fixture')
   }
   Pursuit.choose(go)
   const goldBefore=gold
   const canWalk=walkmap.canWalk
   // Remove lateral placements only while evaluating the optional turn.
   if(scene==='narrow'){
    const locate=TrailSigns.locate
    try{
     walkmap.canWalk=()=>false
     check(!locate(toMetres(hero)),'unsafe lane')
    }finally{walkmap.canWalk=canWalk}
   }
   start()
   if(scene==='narrow')delete leg.print16
   check(Pursuit.ticket()?.go===go&&goldBefore===gold,'route state')
   Object.assign(hero,toGame(destination()))
   enterClearing();check(stageStats.pursuit.go===go,'not committed')
   check(!Pursuit.choose(!go)&&!historyStack.length,'late change')
   const count=remaining+landings.length+mobs.length
   check(count===waveSize,'extra unit')
   while(remaining>0)spawnEnemy()
   const carrying=landings.filter(a=>a.enemy.carrier)
   check(carrying.length===Number(go)&&!landings[0].enemy.carrier,'carrier replaced opening')
   if(carrying.length)carrying[0].enemy.hp=0
   next()
   check(new Set(offers).size===4&&validate(snapshot()),'invalid return')
   check(!!Pursuit.returned()===go,'unexpected lock')
   check(new Set(offers.filter(Finds.usable).map(Finds.purpose)).size>=2,'no alternative')
   if(go){
    const j=run.lock
    const exact=()=>JSON.stringify(run.roll11[j])===JSON.stringify(promised)&&offers.filter(id=>id===promised.id).length===1
    check(exact(),'lost quality')
    if(scene==='wish')check(run.wish15?.id===promised.id&&!run.wish15.miss,'duplicate wish')
    Lodge.lock((j+1)%4);check(run.lock===j,'second lock')
    const before=identity()
    pick(j)
    check(run.flourish===3&&validate(snapshot())&&!Pursuit.ticket()&&['G23','W26'].every(id=>active(id)),'cannot keep both')
    undo();check(identity()===before&&exact()&&validate(snapshot()),'two-move undo')
    const prev=offers.slice();refresh()
    check(marketRoll===1&&exact()&&offers.filter(id=>prev.includes(id)).length===1&&validate(snapshot()),'bad redraw')
   }
   log.push([scene,item,go,count])
  }
  // Losing health changes the route, not the planner's pin or the player's
  // take. It is safe to reach the captain without a detour.
  for(const low of [true,false]){
   fresh();next();pick(1);applyWish(rule,true)
   if(low){hero.hp=1;prepareLife()}
   const follow=Quartermaster.camp()
   for(let n=0;n<12&&follow();n++){}
   check(run.tracked===rule.key&&bought==='G23','pilot replaced the player choice')
   check(Pursuit.ticket().go===!low,'pilot ignored danger or the pinned recipe')
  }
  // A pre-existing promise wins. A new wish about a carried item merges
  // with it. A guarantee never changes the advertised quality of a return.
  fresh();run.tracked=rule.key;run.wish15={wave:2,key:rule.key,id:'W26',miss:true};next()
  check(!Pursuit.invite()&&offers.includes('W26')&&!run.wish15.miss,'stole wish')
  fresh();next();pick(1);Pursuit.choose(true);start();enterClearing()
  run.dry11=4;next()
  check(run.roll11.some(q=>q.grade>=3)&&run.roll11[run.lock].grade===2,'pity overwrote original')
  Lodge.lock(run.lock);check(!Pursuit.returned()&&run.lock==null,'release')
  const old=offers.slice();refresh();check(offers.every(id=>!old.includes(id)),'redraw four')
  fresh();delete run.rules16;next()
  check(!Pursuit.invite()&&validate(snapshot()),'legacy save')
  return log
 })
 assert.equal(detail.length,16)
 console.log('16 route/order/load cases plus quality, wish, pity, unlock and legacy guards passed')
})
