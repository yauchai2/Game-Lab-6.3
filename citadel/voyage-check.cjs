'use strict'
const path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url')
const pw=require(process.env.PW||'playwright')
async function check(){
 const browser=await (process.env.WEBKIT?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
 for(const compact of [false,true]){
  const p=await browser.newPage({hasTouch:compact,viewport:compact?{width:390,height:844}:{width:1440,height:900}})
  const errors=[]
  p.setDefaultTimeout(45000)
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{
   const raf=requestAnimationFrame
   window.requestAnimationFrame=f=>f.name==='loop'?0:raf(f)
  })
  const url=pathToFileURL(path.resolve(process.env.SRC||path.join(__dirname,'index.html'))).href
  await p.goto(url)
  const ready=async()=>{
   await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&Town.map')
   await p.evaluate(()=>{prefs.motion=false;prefs.audio=false;renderUI()})
  }
  const ev=code=>p.evaluate(code),key=k=>p.keyboard.press(k)
  const click=s=>compact?p.locator(s).first().tap():p.locator(s).first().click()
  const check=async expr=>assert.equal(await ev('!!('+expr+')'),true,expr+' '+errors.join(' / '))
  await ready()
  await check('capacity()===12&&atHome()&&inventory.length===3&&!Voyage.ready("craft")')
  for(const k of ['n','l','c']){await key(k);await check('modal===""&&!lab')}
  await key('b')
  await check('modal==="outfit"&&document.querySelectorAll(".kitCell").length===12')
  await click('#kitExpand');await click('[data-stock="W03"]');await key('r');await check('inventory[0].r===1||inventory.find(i=>i.id==="W03").r===1')
  await key('z');await check('inventory[0].r===0')
  if(compact){
   await click('[data-stock="C07"]');await click('#kitQuick')
  }else{
   const pos=async id=>{const {x,y,width,height}=await p.locator(id).first().boundingBox();return [x+width/2,y+height/2]}
   const replace=await ev('inventory.find(i=>i.id==="C01")')
   const source='[data-slot="'+replace.x+'-'+replace.y+'"]'
   await p.mouse.move(...await pos('[data-stock="C07"]'))
   await p.mouse.down()
   await p.mouse.move(...await pos(source),{steps:12});await p.mouse.up()
   await check('active("C07")')
   await p.mouse.move(...await pos(source))
   await p.mouse.down();await p.mouse.move(...await pos('[data-slot="5-4"]'),{steps:9});await p.mouse.up()
   await check('at(5,4)?.id==="C07"')
  }
  await check('!active("C01")&&active("C07")&&inventory.length===3')
  const pack=await ev('JSON.stringify(profile.packs)')
  await click('#kitDone')
  await ev('moveToRole("ranger",2)')
  await check('discipline().id==="crossbow"&&active("C01")&&!active("W03")')
  await ev('moveToRole("knight",0)')
  await p.reload();await ready()
  assert.equal(await ev('JSON.stringify(profile.packs)'),pack)
  await check('active("C07")&&atHome()&&inspectArchive(makeArchive())')
  await ev(`{
   const a=JSON.parse(makeArchive())
   a.adventure.profile.packs['knight.0'][0].cut='T09'
   if(inspectArchive(JSON.stringify(a)))throw Error('invalid socket')
   const old=JSON.parse(makeArchive())
   old.format='StarKnight.Citadel.v4';old.adventure.version=4;delete old.adventure.profile.packs
   if(!inspectArchive(JSON.stringify(old)))throw Error('legacy import')
  }`)
  await key('Enter')
  await check('phase==="fight"&&active("C07")&&wave===1')
  await ev(`{
   const box=terrain.shrines.find(a=>a.kind==='chest'),i=inventory.find(i=>i.id==='C07')
   stash[0]=i;detachFromGrid()
   function detachFromGrid(){inventory=inventory.filter(q=>q!==i)}
   inspectSites(box)
   if(journey.used.includes(box.i)||stash[0]!==i||journey.locked!==box.i)throw Error('reserve spent')
   inventory.push(i);stash[0]=null;inspectSites(box)
   const n=gold
   inspectSites(box)
   if(gold!==n||active("C07")||!journey.used.includes(box.i)||journey.used.length!==1)throw Error('chest')
   finishWave()
  }`)
  await check('phase==="shop"&&wave===2&&capacity()===16&&offers.includes("C07")===Finds.chestAhead()&&Voyage.ready("support")')
  await ev(`chooseShop(0);autoPlace(storeItem)`)
  await check('!!bought&&inspectArchive(makeArchive())')
  await p.reload();await p.waitForFunction('typeof initialized!=="undefined"&&initialized')
  await check('!atHome()&&phase==="shop"&&wave===2&&!!bought&&active(bought)')
  await ev('start();finishWave()')
  await check('capacity()===20&&Voyage.ready("stars")&&Voyage.ready("craft")&&!Voyage.ready("lab")')
  await key('p');await check('modal==="returnTrip"')
  await key('Escape');await check('wave===3&&!atHome()')
  await key('p');await click('#confirmReturn')
  await check('atHome()&&wave===1&&!bought&&gold===profile.wallet&&gold>=20&&pausedJourney.wave===3&&active("C07")&&inventory.length===3&&Voyage.growth().max===4&&profile.stars>=2')
  assert.equal(await ev('JSON.stringify(profile.packs)'),pack)
  await key('Enter');await check('wave===3&&phase==="shop"&&!pausedJourney')
  await ev('start();finishWave();start();finishWave();Town.back(true)')
  await check('atHome()&&profile.completed===1&&profile.vault.length===1')
  await key('b');await click('#kitExpand');await click('[data-stock="C04"]');await click('#kitQuick')
  await click('[data-belt="C04"]');await check('!automatic("C04")')
  await click('#kitDone');await key('Enter')
  await ev('hero.chill=2;update(.02)')
  await check('active("C04")&&hero.chill>1')
  await ev('activate("C04")')
  await check('!active("C04")&&hero.chill===0&&hero.immune>0')
  await ev('finishWave();for(let i=2;i<=4;i++){start();finishWave()};Town.back(true)')
  await key('b');await click('#kitExpand');await click('[data-stock="C04"]');await click('[data-belt="C04"]');await click('#kitDone')
  await ev('beginChapter(1);hero.chill=2;update(.02)')
  await check('!active("C04")&&hero.chill===0&&hero.immune>0&&wave===1&&journey.chapter===1')
  await ev('inventory.push(make("C02"));skills[0].cd=4;update(.02)')
  await check('!active("C02")&&skills[0].cd<2.51')
  await ev('inventory.push(make("C01"));hero.inv=0;hero.hp=50;attackPlayer(mob(1,hero.x+4,hero.y),7)')
  await check('hero.hp>50&&!active("C01")')
  await ev('inventory.push(make("C03"));hero.hp=17;finishWave()')
  await check('hero.hp>80&&!active("C03")&&report.supper&&Voyage.ready("lab")')
  await ev('Town.back(true);profile.lit=wings.slice();profile.clears=5;Outfit.open()')
  await click('#kitExpand')
  const bounds=await ev(`(()=>{
   const root=$('outfit')
   const inside=el=>{const a=el.getBoundingClientRect()
    return a.width>0&&a.left>=-1&&a.top>=-1&&a.bottom<=innerHeight+1&&a.right<=innerWidth+1}
   return [inside(root),inside(root.querySelector('.stitches')),inside(root.querySelector('.kitBench')),
    root.scrollHeight<=root.clientHeight+1,root.scrollWidth<=root.clientWidth+1]
  })()`)
  assert(bounds.every(Boolean),JSON.stringify(bounds))
  assert.deepEqual(errors,[])
  console.log(compact?'touch':'mouse','kit, payout, gate, city return, safe restore, unlocks, reserve, chests and supplies OK')
  await p.close()
 }
 }finally{await browser.close()}
}
check().catch(e=>{console.error(e);process.exitCode=1})

