'use strict'
const assert=require('node:assert/strict')
require('./scene-fixture.cjs')(async(p,capture)=>{
 const ev=t=>p.evaluate(t)
 await require('./seal-fixture.cjs')(p)
 for(let c=1;c<=4;c++){
  for(const mode of [0,1]){
   const a=await p.evaluate(([c,mode])=>{
    const q=set18(c,mode,!!mode),s=cast18(mode)
    ok18(s&&Postroad.present(q),'missing seal')
    ok18(!Dungeons.out(s.x,s.y)&&walkmap.canWalk(s.x/METRE,s.y/METRE,.58)&&clearShot(hero,s,.23)&&
     hazards.some(h=>h.seal18&&exposed(s,h)&&h.life>=s.life),'mark does not match warning')
    show18()
    return !!Postroad.suggest()
   },[c,mode])
   assert(a)
   if(!mode)await capture('return'+c)
   await ev('reply18('+!!mode+')')
  }
 }
 await ev('set18(2);const spent=cast18();show18();const left=hazards.length;Postroad.step(2);playMove("C08","NE");Object.assign(hero,loc(spent));Postroad.step(.1);ok18(!spent.sent&&!Postroad.present(leg.post18)&&hazards.length===left,"late cancel")')
 await ev('set18(1);leg.post18.done=false;cast18();ok18(!leg.post18.seal18,"missing delivery grants letter")')
 await ev('set18(3,2);cast18();ok18(!leg.post18.seal18,"expedition grants letter")')
 await ev('set18(2);cast18();show18();FieldTools.save()')
 const resume=async()=>{
  await p.reload()
  if(process.env.URL)await p.click('#venture')
  await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero&&!document.querySelector("#arrival")')
  return ev('[phase,modal,!!leg?.post18?.seal18]')
 }
 assert.deepEqual(await resume(),['fight','recover',true])
 await p.click('#recoverGo')
 assert(await ev('prefs.audio=false;const seal=Postroad.present(leg.post18);Object.assign(hero,loc(seal));playMove("C08","NE");Postroad.step(.03);FieldTools.save();seal.by===1'))
 assert.deepEqual(await resume(),['fight','recover',true])
 await p.click('#recoverGo')
 assert(await ev('!Postroad.present(leg.post18)&&leg.post18.seal18.by===1'))
 await ev('leg.post18.seal18.by=9;FieldTools.save()')
 const [mode,modal]=await resume()
 assert(mode!=='fight'&&!modal)
 console.log('PASS all four finale patterns, shortcuts, partner, spent, late, unearned, reload mid-cast and after return, invalid save recovery')
}).catch(e=>{console.error(e);process.exitCode=1})
