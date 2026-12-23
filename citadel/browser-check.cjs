// Uses a throwaway browser context and real DOM events. No game state injection.
'use strict'
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url')
const pw=require(process.env.PW||'playwright'),webkit=!!process.env.WEBKIT
const filename=path.resolve(process.argv[2]||path.join(__dirname,'../Wanderers.html'))
;(async()=>{
 const web=await (webkit?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 let step='boot',p
 try{
  p=await web.newPage({viewport:{width:1200,height:676},deviceScaleFactor:1})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,200))})
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('Remote request '+r.url().slice(0,80))})
  p.setDefaultTimeout(7000)
  const read=s=>p.evaluate(s),press=k=>p.keyboard.press(k),click=s=>p.locator(s).first().click()
  const wait=s=>p.waitForFunction(s,undefined,{timeout:11000})
  const ready=async()=>wait('typeof initialized!=="undefined"&&initialized&&world3D.frame>0')
  const realm=async n=>{
   await press('Shift+m');await wait('modal==="atlas"')
   await click('[data-realm="'+n+'"]');await wait('chart.chapter==='+n+'&&scrolls.has('+n+')')
   await click('#atlas .green');await wait('!modal&&journey.chapter==='+n+'&&phase==="fight"')
  }
  await p.goto(pathToFileURL(filename).href);await ready()
  assert(await read('journey.chapter===0&&phase==="ready"&&atCamp()&&atHome()&&world3D.width===24'))
  step='optics'
  await p.mouse.move(374,390);await p.mouse.wheel(0,168)
  await wait('prefs.zoom>1.1')
  await press('=');await wait('prefs.zoom<1.06');await press('`');await wait('prefs.zoom===1')
  await press('h');await wait('modal==="guide"')
  await p.locator('#detail').selectOption('low')
  await p.locator('#framing').press('ArrowRight');await wait('prefs.zoom<1')
  await p.reload();await ready();assert(await read('prefs.zoom<1&&prefs.detail==="low"'))
  await press('h');await click('#restoreZoom');await p.locator('#detail').selectOption('auto');await click('#resume')
  await wait('!modal&&Math.abs(world3D.width-24)<.01')
  await press('v');await wait('modal==="viewer"');await press('ArrowRight');await press('Escape')
  await press('n');assert(await read('!modal&&capacity()===12'))
  await press('b');await wait('modal==="outfit"');await press('b')
  step='import old campaign'
  const old=require('./fixtures/Citadel-v4.json')
  const saves=async()=>{await click('#moreOptions');await click('#journeyOptions')}
  const file=async d=>p.locator('#saveFile').setInputFiles({name:'Archive.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(d))})
  await press('h');await wait('modal==="guide"');await saves()
  await file(old);await wait('pendingArchive?.legacy&&pendingArchive?.realms?.length===1')
  await click('#confirmLoad')
  await wait('!modal&&!home&&phase==="shop"')
  await press('p')
  if(await read('!!modal'))await click('#confirmReturn')
  await press('n');await wait('modal==="stars"');await press('Escape')
  await press('h');await wait('modal==="guide"');await saves()
  await file(old);await wait('pendingArchive?.legacy')
  await click('#confirmLoad');await wait('!modal&&!home')
  console.log('PASS  Wheel, keys, zoom and quality saved on reload, poses, constellations')
  step='move and stash'
  await press('b');await wait('showingPanel()&&!modal')
  await p.waitForTimeout(630)
  const rect=await p.locator('#ui').boundingBox()
  const cell=(x,y)=>[rect.x+(707+53*(x+.5))*rect.width/1200,rect.y+(59+52*(y+.5))*rect.width/1200]
  const mid=async s=>{const q=await p.locator(s).first().boundingBox();return [q.x+q.width/2,q.y+q.height/2]}
  const drag=async(a,b,rotate=false,hold=0)=>{
   await p.mouse.move(...a);await p.mouse.down()
   await p.mouse.move(...b,{steps:5})
   if(rotate)await press('r')
   if(hold)await p.waitForTimeout(hold)
   await p.mouse.up()
  }
  const linked='linksTo(at(2,2),at(3,2),inventory).includes("S01")'
  assert(await read('capacity()===36&&'+linked))
  await drag(cell(2,2),cell(0,5))
  assert(await read(linked),'locked cell rejected')
  await drag(cell(2,2),cell(6,5))
  assert(await read('at(6,5)?.id==="S01"&&!at(2,2)'))
  await press('z');assert(await read(linked))
  await drag(cell(3,4),await mid('#slots .slot:nth-child(4)'))
  assert(await read('stash[3]?.id==="R02"&&!at(3,4)'))
  await drag(await mid('#slots .slot:nth-child(4)'),cell(2,3))
  assert(await read('at(2,3)?.id==="R02"&&!stash[3]'))
  await drag(cell(2,3),cell(2,2),false,430)
  assert(await read('at(2,3)?.id==="S01"&&at(2,2)?.id==="R02"'))
  await press('z');await press('z');await press('z')
  assert(await read('at(3,4)?.id==="R02"&&'+linked))
  step='rotate, socket, craft'
  await drag(cell(3,1),cell(3,3),true)
  assert(await read('at(2,3)?.id==="G01"&&at(3,3)?.r===1'))
  await press('z')
  await drag(await mid('#slots .slot:nth-child(1)'),cell(3,2))
  assert(await read('at(3,2)?.cut==="T02"&&stash[0]?.id==="T01"'))
  await press('z')
  await click('#bookButton')
  await p.locator('#recipes .recipe',{hasText:'熾雷風暴'}).locator('.green').click()
  assert(await read('!modal&&inventory.filter(i=>i.mate).length===2&&run.crafts===1'))
  console.log('PASS  Lock, drag, adjacency, stash, hold to swap, undo, rotate, socket, fusion')
  step='technique studies'
  const studied=await p.evaluate(()=>{
   let steps=0
   for(const id of Object.keys(cuts)){
    openDemo($('card'),id)
    for(let frame=0;frame<8;frame++){paintDemo(demo.start+350*frame);steps++}
    dropDemo()
   }
   return steps
  })
  assert.equal(studied,96)
  step='purchase'
  await drag(await mid('button.deal >> nth=1'),cell(0,5))
  assert(await read('!bought&&gold===22'))
  await drag(await mid('button.deal >> nth=1'),await mid('#slots .slot:nth-child(4)'))
  assert(await read('bought==="G14"&&gold===22-costs[1]&&stash[3]?.id==="G14"'))
  await p.mouse.click(...await mid('button.deal >> nth=0'))
  assert(await read('!storeItem&&bought==="G14"&&gold===22-costs[1]'))
  assert(await read('!!inspectArchive(makeArchive())'))
  const saved=await read('JSON.stringify([snapshot(),profile])')
  await p.reload();await ready()
  assert.equal(await read('JSON.stringify([snapshot(),profile])=== '+JSON.stringify(saved)),true)
  step='chapter reset'
  const back=async()=>{
   await press('p');await wait('modal==="returnTrip"')
   await click('#confirmReturn');await wait('atHome()&&!modal')
  }
  const earned=await read('makeArchive()')
  await press('p');await wait('modal==="returnTrip"')
  await press('Escape');await wait('!modal')
  assert.equal(await read('makeArchive()'),earned)
  await back();await realm(1)
  const basic='wave===1&&!bought&&gold===22&&run.crafts===0&&inventory.length===3&&!stash.some(Boolean)&&capacity()===36'
  assert(await read(basic))
  await back();await realm(0);assert(await read(basic))
  await back()
  console.log('PASS  Four choices, invalid placement, single charge, archive, cancel and fresh expeditions')
  step='pin route'
  await press('Shift+m');await wait('modal==="atlas"&&scrolls.has(0)')
  const point=await read('terrain.shrines[0]')
  const pin=async()=>{
   const map=await p.locator('#journeyMap').boundingBox()
   await p.mouse.click(map.x+map.width*point.x/200,map.y+map.height*point.z/180)
  }
  await pin();await wait('currentDetour()?.i===0')
  assert(await read('$("chartFocus").textContent.includes(" m")'))
  await press('Escape');await p.reload();await ready()
  assert(await read('currentDetour()?.i===0'))
  await press('Shift+m');await wait('modal==="atlas"&&scrolls.has(0)')
  await pin();await wait('!currentDetour()');await press('Escape')
  console.log('PASS  Map marker, travel distance, reload and unpin')
  step='portable archives'
  await press('h');await wait('modal==="guide"')
  await saves()
  const blob=await read('makeArchive()'),arc=JSON.parse(blob)
  assert.equal(arc.realms.length,0)
  const legacy=structuredClone(old)
  legacy.format='StarKnight.Grove.v2';legacy.adventure.version=2
  delete legacy.realms;delete legacy.crowns;delete legacy.adventure.journey
  const inspect=async archive=>read('!!inspectArchive('+JSON.stringify(JSON.stringify(archive))+')')
  assert(await inspect(legacy))
  const malformed=structuredClone(arc)
  malformed.adventure.journey.chapter=5
  assert(!await inspect(malformed))
  await file(malformed)
  await wait('!$("toast").hidden&&$("toast").innerText.includes("原有進度不變")')
  assert(!await read('pendingArchive'));assert.equal(await read('makeArchive()'),blob)
  await file(arc);await wait('pendingArchive!=null')
  await click('#cancelLoad');assert.equal(await read('makeArchive()'),blob)
  await click('#resume')
  await realm(1);await back()
  await press('h');await wait('modal==="guide"');await saves()
  await file(JSON.parse(earned));await wait('pendingArchive!=null')
  await click('#confirmLoad');await wait('!modal&&journey.chapter===0&&!atHome()')
  assert.equal(await read('makeArchive()'),earned)
  await p.reload();await ready();assert.equal(await read('makeArchive()'),earned)
  console.log('PASS  v2 migration, malformed chapter rejection, preview, cancel, cross-chapter import and reload')
  step='camera and actions'
  await wait('Math.abs(world3D.width-19.8)<.004')
  const near=await read('world3D.units')
  await press('Enter')
  await wait('leg.danger&&phase==="fight"&&Math.abs(world3D.width-26.4)<.019')
  const ratio=await read('world3D.units')/near
  assert.ok(Math.abs(ratio-.75)<.001,'combat camera ratio = '+ratio)
  assert(await read('!showingPanel()&&stageStats.damage===0'))
  await press('b');await wait('modal==="backpack"&&showingPanel()')
  const position=await read('[hero.x,hero.y,elapsed,hero.hp]')
  await p.waitForTimeout(150)
  assert.deepEqual(await read('[hero.x,hero.y,elapsed,hero.hp]'),position)
  await press('b');await press('m');await wait('modal==="atlas"')
  await click('[data-realm="1"]');assert(await p.locator('#atlas .green').isDisabled())
  await press('Escape')
  await p.mouse.move(790,223);await p.mouse.down()
  await wait('anim.id!=="A01"&&anim.id!=="A02"')
  await p.mouse.up();await press('Escape')
  await wait('modal==="guide"')
  assert.deepEqual(errors,[])
  console.log('PASS ',webkit?'WebKit':'Chrome','manual combat, relative scale',ratio.toFixed(4),'live bag, map, pause. No errors or external calls')
 }catch(e){
  console.error(step,await p?.evaluate('({phase,modal,bagOpen,slot:stash.map(i=>i?.id),items:inventory.map(i=>[i.id,i.x,i.y,i.r,i.cut]),bought,zoom:prefs.zoom,toast:$("toast").innerText})').catch(()=>null))
  throw e
 }finally{await web.close()}
})().catch(e=>{console.error(e.stack?.slice(0,550));process.exitCode=1})
