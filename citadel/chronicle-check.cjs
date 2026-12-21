const assert=require('node:assert/strict')
require('./scene-fixture.cjs')(async(p,capture)=>{
 const status=async()=>p.evaluate(()=>({save:localStorage.getItem(storageKey),campaign:JSON.stringify({run,inventory,profile,stash,materials,phase,gold,wave})}))
 const has=async(expr)=>assert.ok(await p.evaluate(expr),expr)
 await p.evaluate(()=>{
  profile=blankSky();job='ranger';home=true;Voyage.set(job,0);prefs.selectedChapter=0
  reset(false,0);start()
  const win=()=>{Object.assign(hero,toGame(destination()));finishWave()}
  win()
  chooseShop(2);autoPlace(storeItem);start();win()
  if(!offers.includes('W26'))throw Error('shortbow missing')
  chooseShop(offers.indexOf('W26'));autoPlace(storeItem)
  window.forge15=()=>findCrafts(1).find(e=>e.rule.out==='W25'&&!e.reason)
  Paper.craft(forge15())
 })
 await has('Techniques.resolve().form==="pair"&&!!forge15()')
 await capture('craft15')
 assert.match(await p.locator('dialog.stitch').innerText(),/省 3 格.*走射兩拍 → 蓄力展翼/)
 await p.click('dialog.stitch .green')
 await has('Techniques.resolve().form==="wing"&&run.made15.includes("W19+W26")')
 await p.keyboard.press('z')
 await has('Techniques.resolve().form==="pair"&&!run.made15')
 await p.evaluate(()=>{
  performCraft(forge15());start();enterClearing()
  const m=Object.assign(mob(2,hero.x+70,hero.y),{hp:1e5,max:1e5,practice:true})
  mobs=[m];landings=[]
  hit(m,20,'#fc8',0,null,'弓',{main:true,charge:true,type:'longbow'})
  const t=stageStats.technique
  if(!t.matches['W19+W26']?.count)throw Error('forged arm was not recorded')
  finishWave();Town.back(true);Lodge.open()
 })
 await p.getByRole('button',{name:'配方',exact:true}).click()
 const q=p.locator('[data-recipe="W19+W26"]')
 await q.locator('summary').click()
 assert.match(await q.innerText(),/已用過.*|第一次用上/)
 await q.locator('button').click()
 await has('profile.targets15["ranger.0"]==="W19+W26"&&saveOK')
 await capture('discovery15')
 await p.keyboard.press('Escape')
 await p.evaluate(()=>{pausedJourney=null;moveToRole('knight',0)})
 await has('!run.tracked')
 await p.evaluate(()=>moveToRole('ranger',0))
 await has('run.tracked==="W19+W26"&&wishedId()==="W26"')
 for(const k of ['rush','sweep','shot','claw','area','lane']){
  await p.evaluate(k=>{
   home=false;reset(false,0);wave=4;phase='shop';start()
   const o=loc(hero)
   const m=mob(k==='shot'?10:k==='claw'?1:0,o.x+40,o.y)
   const area=k==='area'||k==='lane'
   const z=area?{...o,r:92,inner:0,life:1,ice:false,el:'bolt'}:null
   if(k==='lane')Object.assign(z,{start:{x:o.x-160,y:o.y},end:{x:o.x+160,y:o.y}})
   Object.assign(m,{guardian15:k==='rush'||k==='sweep',cool:0,swing15:.85})
   if(k==='rush')m.charge={wind:1,lesson:true,locked:true}
   {
    inventory=inventory.filter(i=>!i.id.startsWith('C'))
    hero.hp=1;hero.guard=hero.shield=hero.inv=0;run.rescue=true
    attackPlayer(m,area?40:0,false,k==='rush',z)
   }
  },k)
  await has('phase==="lose"&&Retry.valid(run.fellTo.drill)&&saveOK')
  if(k==='rush')await capture('retry15')
  const snap=await status()
  await p.click('#drill15')
  await has('lab?.practice&&!!lab.ex&&phase==="fight"')
  await p.evaluate(()=>{
   for(let j=0;j<63;j++)update(1/60)
   paintField()
  })
  if(k==='rush')await capture('retry-scene15')
  await p.evaluate(()=>{
   for(let j=0;j<210&&!lab.ex.end;j++)update(1/60)
  })
  const sample=await p.evaluate(()=>[hero.hp,hero.max,lab.ex.end,lab.replay.kind,elapsedFight])
  assert.ok(sample[0]<sample[1]&&sample[2],k+' '+JSON.stringify(sample))
  await p.click('#endPractice')
  await has('!lab&&phase==="lose"')
  assert.deepEqual(await status(),snap)
 }
 await p.getByRole('button',{name:'戰報',exact:true}).click()
 await has('modal==="stats"&&!!document.querySelector(".evidence15")')
 await capture('report15')
 console.log('PASS forging after pickup, undo, first activation, tracking per class, 6 free last-threat practices without profile or pack edits')
}).catch(e=>{console.error(e);process.exitCode=1})
