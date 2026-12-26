'use strict'
// Exchange actual downloads between a local copy of the old Beta, the
// single-file desktop build and the unpacked LAN kit. One browser at a time
// keeps the route usable on a small test machine. Never read a real profile.
const assert=require('node:assert/strict'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const pw=require('playwright')
const [older,directory]=process.argv.slice(2)
assert(older&&directory,'provide the previous Beta web root and a directory with both extracted kits')
const desktop=pathToFileURL(path.resolve(directory,'FARBOUND-Desktop/FARBOUND.html')).href
const before=require('./lan.cjs').makeServer(older,{lan:false,rooms:false})
const after=require('./kit-fixture.cjs')(path.resolve(directory,'FARBOUND-LAN/site'),{rooms:false})
const signature=()=>({
 job,wave,active:leg.active,phase,seed:run.seed,route:journey.seed,time:elapsedFight,
 x:hero.x,y:hero.y,hp:hero.hp,wallet:profile.wallet,
 items:inventory.map(i=>[i.uid,i.id,i.cut||null,i.socketBonus?.plus||0]),
 kits:profile.kits18,post:profile.post18,picnic:profile.picnic18,
 targets:mobs.map(m=>m.uid),seat:leg.seat18?.health
})
async function ready(p){
 await p.click('#venture')
 await p.waitForFunction(()=>typeof initialized!=='undefined'&&initialized&&!document.querySelector('#arrival')&&!!hero&&!modal&&atHome())
 await p.evaluate(()=>{prefs.audio=false})
}
async function visit(url,wk,task){
 const b=await(wk?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  const p=await b.newPage({acceptDownloads:true,reducedMotion:'reduce',hasTouch:wk,
   viewport:wk?{width:390,height:844}:{width:1366,height:768}})
  const errors=[]
  p.setDefaultTimeout(45000)
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{
   const raf=requestAnimationFrame
   window.requestAnimationFrame=f=>f.name==='loop'?0:raf(f)
  })
  await p.goto(url)
  await ready(p)
  assert.equal(await p.evaluate(()=>saveChannel),'beta')
  const result=await task(p)
  assert.deepEqual(errors,[])
  return result
 }finally{await b.close()}
}
async function settings(p){
 await p.keyboard.press('h')
 await p.click('#moreOptions')
 await p.click('#journeyOptions')
}
async function take(p,id){
 const [file]=await Promise.all([p.waitForEvent('download'),p.click(id)])
 const parts=[]
 for await(const bytes of await file.createReadStream())parts.push(bytes)
 return Buffer.concat(parts)
}
async function bring(p,bytes){
 await settings(p)
 await p.setInputFiles('#saveFile',{name:'journey.json',mimeType:'application/json',buffer:bytes})
 await p.waitForSelector('#confirmLoad')
 await p.click('#confirmLoad')
 await p.waitForFunction(()=>!pendingArchive&&!modal&&saveOK&&atHome())
 await p.reload()
 await ready(p)
 assert.equal(await p.evaluate(()=>profile.wallet),173)
}
async function collect(p){
 await p.evaluate(()=>{
  Object.assign(profile,{completed:31,clears:36,wallet:173,amber:13,serial:1,post18:[2,0,0,0,0],
   vault:[{key:1,id:'T11',rank:1,mods:['edge'],plus:2}]})
  home=true;job='knight';prefs.crowns=31;reset(false,0);renderUI();saveGame()
  if(!saveOK||!inspectArchive(makeArchive()))throw Error('invalid prior town')
 })
 await settings(p)
 return take(p,'#exportSave')
}
async function travel(url,wk,old){
 return visit(url,wk,async p=>{
  await bring(p,old)
  assert.deepEqual(await p.evaluate(()=>[job,profile.vault[0].id,profile.amber,profile.post18[0]]),['knight','T11',13,2])
  await p.evaluate(()=>{
   profile.picnic18=5
   Outfit.open('T11')
   const layout=Voyage.arrange(['W03',inventory.find(skill).id,'T11'])
   if(!layout||!Outfit.storePack(layout,'','T11')||!Outfit.pin('T11','W03')||!Outfit.savePage(0))throw Error('setup')
   leave();saveGame()
   start()
   Object.assign(hero,toGame(destination()))
   if(!leg.active)enterClearing()
   if(!Duet.start('couch','assassin'))throw Error('P2')
   hero.inv=20
   for(let i=0;i<78;i++)update(1/60)
   Object.assign(Duet.actor(),{hp:37,ability:3.5,dash:1.1,inv:0})
   hero.hp-=17;hero.x+=9;hero.y-=11
   paintField()
  })
  await settings(p)
  const state=await p.evaluate(signature)
  assert(state.items.some(i=>i[2]==='T11'&&i[3]===2)&&!state.items.some(i=>i[1]==='T11'))
  assert(state.seat>0&&state.seat<.5&&state.time>0&&state.targets.length)
  const bytes=await take(p,'#exportBattle')
  assert(JSON.parse(bytes).paused?.live)
  return {state,bytes}
 })
}
async function receive(url,wk,{state,bytes}){
 await visit(url,wk,async p=>{
  await bring(p,bytes)
  await p.keyboard.press('Enter')
  await p.waitForSelector('#recoverGo')
  assert.deepEqual(await p.evaluate(signature),state)
  await p.click('#recoverGo')
  const pair=await p.evaluate(()=>{
   if(Duet.mode||!Duet.start('couch','assassin'))throw Error('unexpected pair')
   update(1/60)
   const a=Duet.actor()
   return [a.hp,a.ability,a.dash,saveOK]
  })
  assert(Math.abs(pair[0]-37)<.01&&pair[1]>3&&pair[2]>1&&pair[3],String(pair))
 })
}
async function main(){
 const old=(await before.listen(0))[0],site=(await after.listen(0))[0]
 for(const alt of [false,true]){
  const slot=alt?'?slot=rookie':''
  const start=await visit(old+slot,alt,collect)
  const next=await travel((alt?site:desktop)+slot,!alt,start)
  await receive((alt?desktop:site)+slot,alt,next)
  await visit((alt?site:desktop)+(alt?'':'?slot=rookie'),!alt,async p=>{
   const other=await p.evaluate(file=>!!inspectArchive(file),next.bytes.toString())
   assert.equal(other,false,'wrong slot must stay isolated')
  })
  console.log('PASS',alt?'Rookie · WebKit → Chrome LAN → WebKit desktop':'main · Chrome → WebKit desktop → Chrome LAN',
   'town, layout, mounted cut, active fight, P2, wrong slot')
 }
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{before.close();after.close()})
