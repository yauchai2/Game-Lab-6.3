'use strict'
// Exercise physical key events against deterministic 60 Hz movement. With
// BASELINE, run the same first two scenarios on the previous public build.
const {pathToFileURL}=require('node:url'),path=require('node:path')
const pw=require('playwright'),assert=require('node:assert/strict')
const before=!!process.env.BASELINE
;(async()=>{
 const browser=await(process.env.WK?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  await page.addInitScript(()=>{
   const raf=requestAnimationFrame
   window.requestAnimationFrame=f=>f.name==='loop'?0:raf(f)
  })
  const url=process.env.URL||pathToFileURL(path.join(process.env.BASELINE||__dirname,'index.html')).href
  await page.goto(url)
  if(await page.locator('#venture').count())await page.click('#venture')
  await page.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero&&!document.querySelector("#arrival")')
  const ev=v=>page.evaluate(v),key=page.keyboard
  await page.evaluate(()=>{
   prefs.audio=false
   window.step18=t=>{for(let i=0;i<t&&!modal;i++)update(1/60)}
   window.u18=()=>atHome()?toGame(Town.where):loc(hero)
   window.take18=()=>{window.orig=u18();window.paceBefore=hero.dash}
   window.read18=()=>{const p=u18();return {dx:+(p.x-orig.x).toFixed(3),dy:+(p.y-orig.y).toFixed(3),id:anim.id,effort:Stride.effort,dash:hero.dash}}
   step18(2);playMove('A01','E');take18()
  })
  await key.press('Space')
  assert.equal(await ev('step18(14);read18().dx'),0,'a town tap should not move')
  await key.down('Space')
  const town=await ev('step18(24);read18()')
  console.log('town 400 ms',town)
  await key.up('Space')
  if(!before){
   assert(town.dx>60&&Math.abs(town.dy)<.1&&town.effort===1,'run forward without a direction')
   assert(await ev('take18();step18(10);read18().dx===0&&!Stride.held()'),'keyup stops')
   await key.down('Space');await ev('step18(13)')
   await key.down('s');await ev('step18(5)');await key.up('s')
   assert(await ev('take18();step18(5);read18().dy>22&&Math.abs(read18().dx)<.1'),'remember turn after releasing direction')
   await key.up('Space')
   await key.down('Shift');assert(await ev('take18();step18(10);read18().dx===0&&read18().dy===0'),'shift remains a modifier')
   await key.up('Shift')
  }
  await key.press('Enter')
  await page.evaluate(()=>{
   step18(32)
   Object.assign(hero,toGame(destination()));step18(48)
   mobs=[];landings=[];spawn=1000;remaining=1;hazards=[]
   const p=toMetres(hero)
   const dir=compass.find(d=>{const v=vector(d);return walkmap.direct(p.x,p.z,p.x+8.2*v.x,p.z+8.2*v.y,.45)})
   if(!dir)throw Error('Missing test lane')
   hero.dash=0;playMove('A01',dir)
   window.expected18=vector(dir);take18()
  })
  await key.down('Space')
  assert(await ev('anim.id==="C08"&&hero.inv>0&&hero.dash>0'),'immediate roll')
  const roll=await ev('step18(20);read18()')
  await key.down('Space')
  const sprint=await ev('step18(23);read18()')
  console.log('roll 333 ms',roll,'held 717 ms',sprint)
  await key.up('Space')
  if(before)return
  const dot=p=>p.dx*aim.x+p.dy*aim.y,aim=await ev('expected18')
  assert(dot(roll)>165&&dot(sprint)>dot(roll)+65&&sprint.effort===1)
  assert(sprint.dash<roll.dash&&['A02','C02'].includes(sprint.id),'no repeated roll')
  assert(await ev('take18();step18(8);dist(orig,u18())<.01&&Stride.effort===0'),'release after a roll')
  await ev('Object.assign(hero,toGame(destination()));playMove("A01","E");hero.dash=1;take18()')
  await key.down('Space')
  assert(await ev('step18(30);read18().dx>67&&Stride.effort===1&&hero.dash<.54'),'start while recovering')
  await key.press('Escape');await key.up('Space')
  await key.press('Escape')
  assert(await ev('take18();step18(18);dist(orig,u18())<.1&&!Stride.held()'),'menu clears the heading')
  await ev('hero.dash=0;playMove("A01","E");take18()')
  await key.press('Space')
  assert(await ev('step18(46);read18().dx>130&&!Stride.held()&&!Stride.effort'),'short tap only rolls')
  assert(await ev('take18();step18(10);dist(orig,u18())<.1'),'a tap never runs on')
  await key.press('o')
  await page.click('[data-pair=couch]')
  await ev('Object.assign(hero,toGame(destination()));step18(3);Object.assign(Duet.actor(),loc(hero),{dir:"E",dash:0});window.peer0=loc(Duet.actor())')
  await key.down('.')
  const second=await ev('step18(22);window.peer1=loc(Duet.actor());step18(16);[dist(peer1,peer0),dist(Duet.actor(),peer1),Duet.actor().id]')
  await key.up('.')
  assert(second[0]>154&&second[1]>38&&second[2]==='A02','partner needs no arrows '+second)
  assert(await ev('step18(1);window.peer2=loc(Duet.actor());step18(16);dist(peer2,Duet.actor())<1'),'partner release stops')
  await ev('mobs=[];landings=[];finishWave();step18(9);paintField()')
  await key.press('1')
  await key.down('Space')
  assert(await ev('take18();step18(28);!!bought&&dist(orig,u18())<.01&&!Stride.held()'),'Space for loot must never roll or walk')
  await key.up('Space')
  assert.deepEqual(errors,[])
  console.log('PASS idle press, turn, cooldown, release, second player and reward confirmation')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
