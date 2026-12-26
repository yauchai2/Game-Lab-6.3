'use strict'
const assert=require('node:assert/strict')
require('./scene-fixture.cjs')(async p=>{
 const ev=s=>p.evaluate(s)
 await ev(String.raw`
  start()
  Object.assign(hero,toGame(destination()));enterClearing()
  remaining=1;landings=[];hazards=[];mobs=[];spawn=1e4
  Duet.start('host','assassin')
  for(let i=0;i<8;i++)update(1/60)
  Object.assign(Duet.actor(),{hp:37,ability:3.5,dash:1.1,inv:0})
  Duet.stop()
 `)
 // Rejoin and leave again in the handshake frame. No update() yet.
 for(let i=0;i<4;i++){
  const before=await ev(`(()=>{
   if(!Duet.start('host','assassin'))throw Error('instant rejoin')
   const {hp,ability,dash,inv}=Duet.actor()
   Duet.stop()
   return [hp,ability,dash,inv]
  })()`)
  assert.equal(before[0],37)
  assert(Math.abs(before[1]-3.5)<1e-6&&before[2]===1.1&&before[3]===0)
 }
 for(const [kind,k] of [['host','assassin'],['couch','knight'],['couch','assassin']]){
  const state=await p.evaluate(([kind,k])=>{
   if(!Duet.start(kind,k))throw Error('reconnect')
   for(let j=0;j<3;j++)update(1/60)
   const {hp,max,ability,inv,dash}=Duet.actor()
   Duet.stop()
   return [Math.abs(hp/max-37/guild.assassin.life)<.01,k!=='assassin'||ability>3&&ability<=3.5,inv===0,dash>.8]
  },[kind,k])
  assert.ok(state.every(Boolean),'state carry '+[k,state])
 }
 await ev(String.raw`
  Duet.start('host','ranger')
  for(let i=0;i<6;i++)update(1/60)
  Duet.hurt(mob(2,hero.x,hero.y),1e4)
  FieldTools.save()
 `)
 assert(await ev('Duet.actor().hp===0&&!!JSON.parse(localStorage.getItem(storageKey)).live'))
 await p.reload()
 if(await p.locator('#venture').count())await p.click('#venture')
 await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&modal==="recover"&&!document.querySelector("#arrival")')
 assert(await ev('!Duet.mode&&!Duet.active()&&hero.hp>0&&leg.seat18.health===0'))
 await p.click('#recoverGo')
 await ev('Duet.start("couch","ranger");update(1/60)')
 assert(await ev('Duet.actor().hp===0'))
 await ev('Object.assign(Duet.actor(),loc(hero));for(let i=0;i<70;i++)update(1/60)')
 assert(await ev('Duet.actor().hp>0'))
 await ev(String.raw`
  const enemy18=mob(2,hero.x,hero.y)
  Duet.down(enemy18,16,false,null,'S');Duet.stop()
 `)
 assert(await ev('hero.hp===Math.ceil(hero.max*.32)&&hero.inv>0&&leg.relief18'))
 await ev(String.raw`
  Duet.start("couch","mage");update(1/60)
  Duet.down(mob(2,hero.x,hero.y),16,false,null,'S')
  Duet.stop()
 `)
 assert(await ev('hero.hp===1&&hero.inv>0&&!Duet.leadDown()&&phase==="fight"'))
 await ev(String.raw`
  finishWave();chooseShop(0);autoPlace(storeItem);start()
  Duet.start('couch','ranger');update(1/60)
 `)
 assert(await ev('wave===2&&phase==="fight"&&!leg.relief18&&Duet.actor().hp===Duet.actor().max'))
 console.log('PASS reconnect, switched class, simultaneous controller change, cooldown, downed reload, rescue, new leg')
})
