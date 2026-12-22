// Each recipe is tested through the actual preview, confirmation, archive and
// undo path. The final puzzle starts from the five-by-four workshop example.
'use strict'
const assert=require('node:assert/strict')
require('./scene-fixture.cjs')(async p=>{
 const report=await p.evaluate(()=>{
  const check=(v,s)=>{if(!v)throw Error(discipline().id+' · '+s)}
  const results=[]
  let old=0
  world3D.load=function(s,d){this.data=s;this.islands=d}
  prefs.motion=false
  function prepRoom(role,n){
   profile=blankSky();profile.clears=2;profile.completed=31
   home=false;job=role;modal='';prefs.selectedChapter=0;Voyage.set(role,n)
   reset(false,n);start();finishWave()
  }
  function joined(a,b){
   inventory=[]
   const one=make(a),two=make(b)
   function *spots(i){
    for(let r=0;r<4;r++)for(let y=0;y<rows;y++)for(let x=0;x<columns;x++){
     Object.assign(i,{x,y,r})
     if(fits(i,i))yield i
    }
   }
   for(const i of spots(one)){
    inventory=[i]
    for(const j of spots(two))if(edge(i,j)){
     inventory.push(j);return true
    }
   }
   return false
  }
  for(const k of jobs)for(let n=0;n<3;n++){
   prepRoom(k,n)
   const d=discipline()
   const direct=r=>d.items.includes(r.out)&&[r.a,r.b].includes(d.items[0])&&usableRule(r)
   delete run.rules16
   const legacy=gearPairs.filter(direct)
   check(legacy.length<=1&&!legacy.some(r=>r.stance),'leaked secondary output')
   old+=legacy.length
   run.rules16=1
   const recipes=gearPairs.filter(direct),r=recipes[0]
   check(recipes.length===1&&joined(r.a,r.b),'no adjacent recipe')
   const e=findCrafts(1).find(k=>k.rule===r)
   check(e&&!e.reason,e?.reason||'not in book')
   run.tracked=r.key
   const original=JSON.stringify(inventory),before=nextId
   check(inspectArchive(makeArchive()),'track key')
   Paper.craft(e)
   const box=document.querySelector('.stitch[open]')
   check(box&&before===nextId&&original===JSON.stringify(inventory),'preview mutated inventory')
   const preview=box.textContent
   box.querySelector('footer .green').click()
   check(inventory.length===1&&handPiece()?.id===r.out&&nextId===before+1&&run.tracked==null,'lost output')
   if(r.stance){
    const t=Techniques.resolve()
    check(t.form==='forged'&&preview.includes(t.title)&&preview.includes('本趟'),'mismatched action '+preview)
    check(handPiece().recipe16===r.key,'wrong provenance')
    check(!findCrafts(1).some(x=>x.rule.stance&&x.rule!==r),'wrong stance')
   }
   check(inspectArchive(makeArchive()),'archive after forge')
   undo()
   check(original===JSON.stringify(inventory)&&run.tracked===r.key&&nextId===before,'undo')
   results.push([d.id,r.key,r.out])
  }
  prepRoom('ranger',0)
  profile.completed=0;profile.clears=2;wave=3
  inventory=[['W25',1,1],['G22',3,4],['G23',4,2],['C01',5,1],['S01',3,3]].map(a=>make(...a))
  const piece=stash[0]=make('G24')
  const before=JSON.stringify([inventory,stash]),tech=Techniques.resolve()
  check(inventory.every(i=>fits(i,i))&&tech.form==='wing','workshop setup')
  const plan=Packing.plan(piece)
  check(plan&&plan.move.length===1&&!plan.lost.length&&!plan.changed&&supports(inventory[4],inventory[1],Packing.copyFor(plan)),'lost link')
  check(Packing.commit(piece,plan)&&!stash[0]&&Techniques.resolve().title===tech.title,'bad rearrangement')
  check(inventory.every(i=>fits(i,i))&&!Packing.commit(piece,plan),'stale plan')
  undo()
  check(before===JSON.stringify([inventory,stash]),'expected single undo')
  // Trigger the real hit frames. A correct item card alone cannot prove
  // that a punch paid its marks, a wire recalled or two arrows separated.
  let contacts=0
  for(const role of jobs)for(let n=0;n<3;n++){
   const id=discipline(role,n).id,r=direct16.find(r=>r.stance===id)
   if(!r)continue
   profile=blankSky();profile.completed=31;profile.clears=40
   home=true;job=role;modal='';prefs.selectedChapter=0;Voyage.set(role,n);reset(false,n);start()
   inventory=[vacancy(make(r.out,0,0),[])]
   check(fits(inventory[0],inventory[0])&&handPiece()===inventory[0],'invalid forged hand')
   const mid=toGame(destination()),d=direction(1,0,121)
   for(const fps of [30,60,120]){
    clearActions();playMove('A01','E')
    run.flourish=1;elapsedFight=3
    landings=[];mobs=[];bolts=[];fx=[];tasks=[];skills=[];combo=0;hitPause=0
    Object.assign(hero,{x:mid.x-112,y:mid.y,chargePips:0,glide:null,ray:null,springUntil:0,moon:false,school:null,paths:{}})
    stageStats.sources={};Techniques.begin()
    const h=hero.steps15,t=stageStats.technique
    mobs=[[84,0],[142,0],[257,0],[240,-97],[240,97],[-75,0],[68,79],[68,-79]].map(([x,y])=>Object.assign(mob(2,hero.x+x,hero.y+y),{hp:500000,max:500000,practice:true}))
    const origins=new Set
    function move(time,speed=0){
     for(let j=0;j<Math.round(fps*time);j++){
      elapsedFight+=1/fps;advance(1/fps)
      if(speed&&j<fps*.41)hero.y+=speed/fps
      for(const v of h.queue)if(v.action===(id==='shortbow'?'arrow':'pull16'))origins.add(Math.round(v.p.y))
      Techniques.track(1/fps);updateSkills(1/fps)
     }
    }
    if(id==='fist'){
     for(let j=0;j<3;j++){mobs[0].y=hero.y+14*j;playAimed('A04',d);move(.5)}
    }else {hero.y-=48;move(.21,212)}
    const marks=h.marks16?.length
    playAimed('D04',d);move(1.05,id==='fist'?0:159)
    const pending=h.return16?.nodes.length
    if(id==='orb'){playAimed('D04',d);move(1.15)}
    check(h.plan.form==='forged'&&t.hits>0&&t.damage>0&&!h.queue.length,'no contact '+fps)
    check(t.casts===(id==='orb'?2:1),'extra forged volley '+fps)
    if(id==='fist')check(marks===3&&!h.marks16.length&&origins.size===3,'did not consume three marks')
    if(id==='orb')check(pending>2&&!h.return16&&origins.size>1,'no recall')
    if(id==='shortbow')check(origins.size>=2,'no running volley')
    contacts++
   }
  }
  return {rows:results,old,contacts}
 })
 assert.equal(report.old,12)
 assert.equal(report.rows.length,15)
 assert.equal(report.contacts,9)
 console.log('OK · '+report.old+' → '+report.rows.length+' stance recipes, 9 motion checks, preview, archive, undo, preserved split on repack')
}).catch(e=>{console.error(e);process.exitCode=1})
