'use strict'
// Exercise the actual save picker and download in an isolated browser.
// The fixtures share some achievements and carry different town inventories.
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'),path=require('node:path')
const pw=require('playwright')
async function main(){
 const wk=!!process.env.WK
 const browser=await(wk?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  const context=await browser.newContext({acceptDownloads:true,reducedMotion:'reduce',viewport:wk?{width:320,height:568}:{width:1280,height:720}})
  context.setDefaultTimeout(25000)
  context.setDefaultNavigationTimeout(90000)
  // Keep the initial town render and the real picker. As in save-safety-check,
  // avoid repainting the idle world behind the dialog on software GPUs.
  await context.addInitScript(()=>{
   const raf=requestAnimationFrame
   window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn)
  })
  const errors=[]
  context.on('page',tab=>tab.on('pageerror',e=>errors.push(e.message)))
  let p=await context.newPage()
  const ready=async()=>{
   if(await p.locator('#venture').count())await p.click('#venture')
   await p.waitForFunction(()=>typeof initialized!=='undefined'&&initialized&&!!hero&&!document.querySelector('#arrival')&&!modal&&atHome(),
    null,{polling:100,timeout:90000})
  }
  const options=async()=>{
   await p.keyboard.press('h')
   await p.click('#moreOptions');await p.click('#journeyOptions')
  }
  const pick=async data=>{
   await p.setInputFiles('#saveFile',{name:'voyage.json',mimeType:'application/json',buffer:Buffer.from(data)})
   await p.waitForSelector('#confirmLoad')
  }
  const accept=async()=>{
   await p.click('#confirmLoad')
   await p.waitForFunction(()=>!pendingArchive&&!modal&&saveOK&&atHome())
   assert.deepEqual(errors,[])
  }
  const check=()=>p.evaluate(()=>{
   const {wallet,amber,vault,medals,mastery9,discover15,discovered8,completed,clears,post18,expedition,rounds18,marks18,durations18,visits18,returnBest18,best11}=profile
   return {wallet,amber,warehouse:vault?.map(q=>q.id),medals,mastery:mastery9?.['knight-0'],recipe:discover15?.[gearPairs[0].key],
    discoveries:discovered8?.length,completed,clears,post18,expedition,rounds18,marks18,durations18,visits18,returnBest18,best11,ok:!!inspectArchive(makeArchive())}
  })
  await p.goto(process.env.URL||pathToFileURL(path.resolve(__dirname,'index.html')).href)
  await ready()
  const [basic,other]=await p.evaluate(()=>{
   const clean=makeArchive(),book=JSON.parse(clean),pair=gearPairs[0].key,gem=Object.keys(cuts)
   const piece=id=>({id,rank:1,plus:1,mods:['edge'],key:1})
   Object.assign(profile,{completed:31,clears:36,wallet:120,amber:15,serial:1,vault:[piece('W01')],
    mastery9:{'knight-0':{zones:40,clears:2,bosses:6}},discover15:{[pair]:{parts:1,used:0,made:1}},
    discovered8:[gem[0]],post18:[2,8,0,0,1023],visits18:17,rounds18:3,marks18:8,returnBest18:12,
    durations18:[302,0,428,500],best11:{0:560,1:720},expedition:true,medals:{0:3,2:2}})
   Object.assign(book.adventure.profile,{completed:31,clears:38,wallet:28,amber:5,serial:1,vault:[piece('W02')],
    mastery9:{'knight-0':{zones:35,clears:3,bosses:5}},discover15:{[pair]:{parts:2,used:4,made:0,first:{c:1,w:3}}},
    discovered8:[gem[1]],post18:[4,1,0,0,3],visits18:3,rounds18:1,marks18:10,returnBest18:9,
    durations18:[0,274,320,600],best11:{0:599,1:610},medals:{0:1,4:4}})
   saveGame()
   if(!saveOK||![clean,makeArchive(),JSON.stringify(book)].every(s=>!!inspectArchive(s)))throw Error('Invalid archive fixture')
   return [clean,JSON.stringify(book)]
  })
  const start=await check()
  await options()
  await pick(other)
  assert.match(await p.locator('#saveState').innerText(),/永久收藏.*郵戳/)
  const [file]=await Promise.all([p.waitForEvent('download'),p.click('#exportCurrent')])
  const parts=[]
  for await(const buf of await file.createReadStream())parts.push(buf)
  const backup=Buffer.concat(parts).toString('utf8')
  assert.equal(JSON.parse(backup).adventure.profile.wallet,start.wallet)
  await p.click('#cancelLoad')
  assert.deepEqual(await check(),start)
  await pick(other);await accept()
  const merged=await check()
  assert.deepEqual(merged,{wallet:28,amber:5,warehouse:['W02'],medals:{0:3,2:2,4:4},mastery:{zones:40,bosses:6,clears:3},
   recipe:{parts:3,used:4,made:1,first:{c:1,w:3}},discoveries:2,completed:31,clears:38,post18:[6,9,0,0,1023],
   expedition:true,rounds18:3,marks18:10,returnBest18:12,durations18:[302,274,320,500],visits18:19,best11:{0:560,1:610},ok:true})
  await options();await pick(other);await accept()
  assert.deepEqual(await check(),merged,'double import')
  await p.reload();await ready();assert.deepEqual(await check(),merged,'reopen')
  await options();await pick(basic);await accept()
  const older=await check()
  for(const k of ['post18','visits18','durations18','best11','marks18','rounds18','returnBest18','recipe','mastery','expedition','medals']){
   assert.deepEqual(older[k],merged[k],'missing field '+k)
  }
  await options();await pick(backup);await accept()
  const back=await check()
  assert.deepEqual(back,{...merged,wallet:start.wallet,amber:start.amber,warehouse:start.warehouse})
  // A completed chapter and a delivered letter are independent. First
  // check the disjoint partial records above, then all optional marks.
  const countPost=()=>p.evaluate(()=>Postroad.masks.map((_,c)=>Postroad.record(c).count))
  assert.deepEqual(await countPost(),[2,2,0,0,10])
  const full=await p.evaluate(()=>{
   const book=JSON.parse(makeArchive())
   book.adventure.profile.post18=Postroad.masks.slice()
   return JSON.stringify(book)
  })
  await options();await pick(full);await accept()
  const complete=[2,5,7,7,10]
  assert.deepEqual(await countPost(),complete,'all optional deliveries')
  await options();await pick(basic);await accept()
  const reopen=p.url()
  await p.close()
  p=await context.newPage()
  await p.goto(reopen);await ready()
  assert.deepEqual(await countPost(),complete,'complete record after loading pre-postal progress')
  assert.deepEqual((await check()).durations18,merged.durations18)
  assert(await p.evaluate(()=>Postroad.uniform()&&saveOK))
  const incoming=await p.evaluate(()=>{
   const key=job+'.'+run.stance
   window.testKitKey=key
   const page=school=>({school,pins:{},layout:Voyage.copy(Voyage.layout())})
   profile.kits18={[key]:{pins:{},pages:[0,1,2].map(page)}}
   saveGame()
   const file=JSON.parse(makeArchive())
   file.adventure.profile.kits18[key].pages=[2,3,4].map(page)
   const data=JSON.stringify(file)
   if(!saveOK||!inspectArchive(data))throw Error('Missing archive fixture')
   return data
  })
  const pages=()=>p.evaluate(()=>profile.kits18[testKitKey].pages.map(t=>t.school))
  await options();await pick(incoming)
  assert.match(await p.locator('#extraKits').innerText(),/多出 2 套/)
  await p.selectOption('#kitPriority','local')
  assert.deepEqual(await pages(),[0,1,2])
  await p.click('#cancelLoad')
  assert.deepEqual(await pages(),[0,1,2])
  await pick(incoming)
  assert.equal(await p.locator('#kitPriority').inputValue(),'file')
  await p.selectOption('#kitPriority','local')
  await accept()
  assert.deepEqual(await pages(),[0,1,2])
  await options();await pick(incoming);await accept()
  assert.deepEqual(await pages(),[2,3,4])
  await options();await pick(incoming)
  assert.equal(await p.locator('#kitPriority').count(),0)
  await accept()
  assert.deepEqual(await pages(),[2,3,4])
  assert.deepEqual(errors,[])
  console.log('PASS conflict preview, cancellation, both kit priorities and a repeated import')
  console.log('PASS',wk?'WebKit':'Chrome','archive download, cancel, merge, repeat, reload, old save, 14 merged and 31 restored postmarks after tab close')
 }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
