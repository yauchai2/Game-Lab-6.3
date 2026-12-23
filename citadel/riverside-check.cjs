'use strict'
// Traverse the two walks from the starting point in both directions. The
// browser uses production input handlers. Only the animation clock is manual.
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url')
const {chromium,webkit}=require('playwright')
async function check(browser,phone){
 const p=await browser.newPage({viewport:phone?{width:390,height:844}:{width:1440,height:900},isMobile:phone,hasTouch:phone})
 const errors=[],ev=source=>p.evaluate(source)
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,142))})
 await p.addInitScript(()=>{
  const raf=requestAnimationFrame
  window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn)
 })
 await p.goto(process.env.URL||pathToFileURL(__dirname+'/index.html').href)
 if(await p.locator('#venture').count())await p.click('#venture')
 await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&Town.map&&!document.querySelector("#arrival")')
 const stats=await ev(`(()=>{
  const {s,walk}=Town.map,way=walk.way
  way.find(Town.where.x,Town.where.z)
  let area=0
  for(let i=0;i<walk.packed.length;i++)if(walk.packed[i]){
   const {x,z}=Footpaths.node(i)
   if(way.length(x,z)>=0)area+=.25
  }
  function connected(x,z){
   if(!walk.canWalk(x,z,.43)||way.length(x,z)<0)throw Error('Unreachable '+[x,z])
  }
  for(const q of [...CityMap.sites,...CityMap.gems])connected(q.x,q.z)
  for(const [a,b] of [...TownSurvey.districts.map(d=>d.spot),...TownSurvey.pads])connected(a+100,b+90)
  let samples=0
  for(const l of TownSurvey.links)for(const q of l.line){
   const x=100+q.x,z=90+q.z
   connected(x,z)
   if(Math.abs(s.height(x,z)-l.y)>.12)throw Error('Deck gap '+l.key)
   samples++
  }
  const before=snapshot()
  prefs.audio=false;prefs.tips=true
  const played=[]
  const original=sound
  sound=function(k,x){played.push(k);original(k,x)}
  let steps=0,longest=0,bridges=new Set()
  function draw(n=0){
   for(let i=0;i<n;i++)update(1/60)
   frameStep=1/60;world3D.snap=true;paintField()
  }
  function move(x,z){
   x+=100;z+=90
   const a=Town.where
   const trail=[]
   Town.tap({...toGame({x,z}),screen:{x:-3000,y:-3100}})
   for(let n=0;n<2100;n++){
    const prev=Town.where
    update(1/60)
    const pos=Town.where
    const d=Math.hypot(prev.x-pos.x,prev.z-pos.z)
    longest=Math.max(d,longest);steps++
    if(!walk.canWalk(pos.x,pos.z,.374)||d>.128)throw Error('Unsafe move '+JSON.stringify({prev,pos,d}))
    if(n%4===0)for(const l of TownSurvey.links){
     const mid=l.line[l.line.length>>1]
     if(Math.hypot(pos.x-100-mid.x,pos.z-90-mid.z)<1.77)bridges.add(l.key)
    }
    if(n%120===0)trail.push([+(pos.x-100).toFixed(3),+(pos.z-90).toFixed(3)])
    if(Math.hypot(pos.x-x,pos.z-z)<.19){
     draw(18)
     return
    }
   }
   throw Error('Walking stalled '+JSON.stringify({a,x,z,trail:trail.slice(0,8),last:trail.at(-1)}))
  }
  function target(id){
   const toy=TownLife.toys.filter(t=>t.kind===id[0])[id[1]||0]
   const screen=world3D.project(toy.x,toy.z,toy.h)
   const r=field.getBoundingClientRect()
   if(Homecoming.hit(screen)?.title!==toy.title)throw Error('Hit failed '+toy.title+' '+JSON.stringify(Town.where))
   return [r.x+screen.x*r.width/1200,r.y+screen.y*r.width/1200]
  }
  const end=()=>({steps,longest,links:[...bridges],intact:JSON.stringify(before)===JSON.stringify(snapshot()),home:atHome()&&!modal&&!trial})
  window.bayQA={move,draw,target,end,played}
  draw(48)
  return {area,samples}
 })()`)
 assert(stats.area>1200&&stats.samples>=210)
 const go=(x,z)=>ev('bayQA.move('+x+','+z+')')
 const test=async(kind,n,note)=>{
  const [x,y]=await ev('bayQA.played.length=0;bayQA.target('+JSON.stringify([kind,n])+')')
  const size=p.viewportSize()
  assert(x>0&&y>0&&x<size.width&&y<size.height,kind+' off camera '+[x,y])
  if(phone)await p.touchscreen.tap(x,y)
  else{
   await p.mouse.move(x,y)
   assert.equal(await ev('field.style.cursor'),'pointer',kind)
   await p.mouse.click(x,y)
  }
  assert((await ev('bayQA.played')).some(s=>s.startsWith(note)),kind+' '+await ev('bayQA.played.join()'))
  await ev('bayQA.draw(22)')
 }
 await go(-5.7,-24.19)
 await test('wind',2,'pinwheel')
 await go(.726,-25.732)
 await test('baker',0,'oven')
 await go(-15.03,-24.42)
 await go(-25.46,-15.672)
 await go(-26.65,-4.95)
 await test('tree',0,'orange')
 await go(0,2.57)
 await go(31.67,5.838)
 await test('bell',0,'wake18')
 assert(await ev(`bayQA.draw(105)
  window.testFraming=()=>{
   const a=field.getBoundingClientRect(),X=v=>a.x+world3D.project(v,Town.where.z,0).x*a.width/1200
   return X(138)<innerWidth+1&&X(Town.where.x)>.085*innerWidth
  };testFraming()`),'bell and whale should be on screen')
 await ev('prefs.motion=false;bayQA.played.length=0')
 await p.keyboard.press('f')
 assert(await ev('bayQA.played.includes("wake18")&&!modal'))
 await ev('bayQA.draw(10);prefs.motion=true')
 await go(27.63,11.026)
 await go(11.759,24.194)
 await go(2.487,27.141)
 await test('pad',0,'pond0')
 await go(4.79,24.44)
 await ev('bayQA.played.length=0')
 await p.keyboard.down('a')
 await ev('bayQA.draw(56)')
 await p.keyboard.up('a')
 const notes=await ev('bayQA.played.filter(t=>/^pond/.test(t))')
 assert.deepEqual(notes.map(a=>a.slice(0,5)),['pond4','pond3','pond2','pond1','pond0'])
 assert(notes.some(a=>a.endsWith('!')))
 await go(.7,25.42)
 for(const [x,z] of [[-5.342,29.474],[-9.53,24.426],[-5.904,21.388],[.667,21.93],[0,2.57]])await go(x,z)
 const result=await ev('bayQA.end()')
 assert(result.intact&&result.home&&result.links.length===6,JSON.stringify(result))
 // A return via the other direction must not depend on a quest or shop.
 for(const [x,z] of [[.7,25.42],[11.759,24.194],[27.63,11.026],[28.28,3.52],[0,2.57],
  [-26.65,-4.95],[-25.46,-15.672],[-15.03,-24.42],[-5.7,-24.19]])await go(x,z)
 await p.keyboard.press('p')
 assert(await ev('bayQA.draw(21);Math.hypot(Town.where.x-CityMap.spawn.x,Town.where.z-CityMap.spawn.z)<.2&&bayQA.end().intact'))
 // Four leads into town. Mouse, touch and the interaction key should all
 // land on the right district, including at the two shopfronts.
 const signs=[[8,-11],[-9.5,6.5],[10,7],[2.5,11.5]]
 for(const [i,spot] of signs.entries()){
  await go(...spot)
  assert.deepEqual(await ev('[TownLife.closest()?.kind,TownLife.closest()?.n]'),['sign',i])
  assert.equal(await p.locator('#townSigns button:visible').count(),0)
  const post=await ev('bayQA.target(["sign",'+i+'])')
  if(phone)await p.touchscreen.tap(...post)
  else{
   await p.mouse.move(...post);await ev('bayQA.draw(2)')
   const caption=p.locator('.pointerCard strong')
   await caption.waitFor({state:'visible'})
   assert.equal(await caption.textContent(),await ev('TownSurvey.districts['+i+'].name'))
   await p.mouse.click(...post)
  }
  const picked=()=>ev('[modal,chart.stroll,chart.street]')
  assert.deepEqual(await picked(),['atlas',true,i])
  await p.keyboard.press('Escape')
  await ev('bayQA.draw(32)')
  await p.keyboard.press('f')
  assert.deepEqual(await picked(),['atlas',true,i])
  await p.keyboard.press('Escape')
  await p.keyboard.press('p')
  await ev('bayQA.draw(31)')
 }
 const map=async()=>{
  await p.keyboard.press('m')
  const trigger=p.locator('.toTown18')
  if(phone)await trigger.tap()
  else await trigger.click()
  await p.waitForSelector('#townPlan')
  await p.waitForFunction('townPlan.getContext("2d").getImageData(799,721,1,1).data[3]>200')
 }
 const walkTo=async i=>{
  await map()
  const buttons=p.locator('.walkList18 button')
  if(i===4)assert.equal(await buttons.count(),5)
  const stop=i===4?{x:800,y:771}:await ev('Windcross.stops['+i+']')
  const view=await p.locator('#townPlan').boundingBox()
  const x=view.x+view.width*stop.x/1600,y=view.y+view.height*stop.y/1440
  if(phone)await p.touchscreen.tap(x,y)
  else await p.mouse.click(x,y)
  assert.equal(await buttons.nth(i).getAttribute('aria-pressed'),'true','map dot '+i)
  const go=p.locator('.walks18 .green')
  if(phone)await go.tap()
  else await go.click()
  assert(await ev('!modal&&atHome()'))
 }
 const arrive=async i=>{
  const q=await ev('bayQA.draw(1130);Town.where')
  const [x,z]=i===4?[0,2.57]:await ev('TownSurvey.districts['+i+'].spot')
  assert(Math.hypot(q.x-100-x,q.z-90-z)<.19,'district '+i+' stopped at '+JSON.stringify(q))
 }
 // The same ink outlines as the printed plan. Only an explicit walk
 // moves the party, and arriving must not make a purchase or depart.
 const lens=async()=>phone?p.locator('.lookCloser18').tap():p.locator('.lookCloser18').click()
 await map();await lens()
 assert.equal(await p.locator('.walkList18 button').count(),7)
 await lens()
 assert.equal(await p.locator('.walkList18 button').count(),4)
 await p.keyboard.press('Escape')
 const all=await ev('Windcross.sights')
 for(const [i,v] of all.entries()){
  await map();await lens()
  const view=await p.locator('#townPlan').boundingBox()
  const x=view.x+v.x*view.width/1600,y=view.y+v.y*view.height/1440
  if(phone)await p.touchscreen.tap(x,y)
  else await p.mouse.click(x,y)
  assert.equal(await p.locator('.walkList18 button').nth(i).getAttribute('aria-pressed'),'true','building '+v.name)
  const start=p.locator('.walks18 .green')
  if(phone)await start.tap()
  else await start.click()
  const q=await ev('bayQA.draw(590);Town.where')
  assert(await ev('bayQA.end().intact&&atHome()&&!modal'))
  assert(Math.hypot(q.x-v.spot[0]-100,q.z-v.spot[1]-90)<.2,'reached '+v.name)
 }
 await p.keyboard.press('p')
 // Departures and walks have different destinations. A held direction
 // cancels only the walk, leaving the campaign on its existing route.
 await walkTo(2)
 await p.keyboard.down('a');await ev('bayQA.draw(13)');await p.keyboard.up('a')
 assert(await ev('bayQA.draw(40);Town.where.x<100&&!modal&&atHome()'))
 await p.keyboard.press('p')
 for(const i of [0,1,4,2,3,4]){
  await walkTo(i);await arrive(i)
 }
 await map()
 await p.getByRole('button',{name:'冒險',exact:true}).click()
 assert(await ev('modal==="atlas"&&!chart.stroll&&chart.chapter===journey.chapter'))
 await p.keyboard.press('Escape')
 assert(await ev('bayQA.end().intact&&atHome()&&!modal'))
 await go(31.67,5.838)
 await p.keyboard.press('o')
 await p.locator('[data-role=ranger]').click()
 await p.locator('[data-pair=couch]').click()
 await ev('bayQA.draw(21);bayQA.played.length=0')
 await p.keyboard.press(',')
 assert(await ev('bayQA.draw(6);Duet.active()&&bayQA.played.includes("wake18")'),'guest rings quay bell')
 assert.deepEqual(errors,[])
 console.log(JSON.stringify({phone,...stats,...await ev('bayQA.end()'),notes}))
 await p.close()
}
;(async()=>{
 const b=await(process.env.WK?webkit.launch():chromium.launch({channel:'chrome'}))
 try{for(const phone of [false,true])await check(b,phone)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
