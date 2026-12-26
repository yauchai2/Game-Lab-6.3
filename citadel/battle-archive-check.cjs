'use strict'
// Two isolated browser profiles exchange a real download, never localStorage.
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'),path=require('node:path')
const pw=require('playwright')
const url=process.env.URL||pathToFileURL(path.join(__dirname,'index.html')).href
const wk=!!process.env.WK
async function main(){
 const browser=await(wk?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 const errors=[]
 async function ready(page){
  if(await page.locator('#venture').count())await page.click('#venture')
  await page.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero&&!document.querySelector("#arrival")&&!modal&&atHome()',null,{timeout:90000})
 }
 async function fresh(){
  const p=await browser.newPage({acceptDownloads:true,reducedMotion:'reduce',hasTouch:wk,viewport:wk?{width:320,height:568}:{width:1280,height:720}})
  p.setDefaultTimeout(20000)
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{
   const raf=requestAnimationFrame
   window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn)
  })
  await p.goto(url)
  await ready(p)
  return p
 }
 async function files(p){
  await p.keyboard.press('h')
  await p.click('#moreOptions')
  await p.click('#journeyOptions')
 }
 const signature='[job,hero.x,hero.y,hero.hp,mobs.length,elapsedFight,leg.active,run.seed,wave,profile.wallet,inventory.map(i=>[i.uid,i.id,i.cut||null])]'
 try{
  for(const mode of ['normal','quota','conflict','unavailable']){
   const game=await fresh()
   const ev=s=>game.evaluate(s)
   const exact=['normal','quota'].includes(mode)
   await ev(`prefs.audio=false
    window.full=()=>{Storage.prototype.setItem=()=>{throw new DOMException("full","QuotaExceededError")}}
    profile.wallet=93;profile.clears=5;profile.completed=31;prefs.crowns=31
    reset(false);saveGame()`)
   if(mode==='unavailable')await ev('full()')
   await ev(`start()
    Object.assign(hero,toGame(destination()))
    if(!leg.active)enterClearing()
    hero.inv=20
    for(let i=0;i<90;i++)update(1/60)
    hero.hp-=17;hero.x+=9;hero.y-=11
    paintField()`)
   const before=await ev(signature)
   assert.ok(before[6]&&before[5]>0&&before[3]>0)
   if(mode==='quota')await ev('full()')
   if(mode==='conflict')await ev('const other=JSON.parse(localStorage.getItem(storageKey));other.profile.wallet=721;localStorage.setItem(storageKey,JSON.stringify(other))')
   const primary=await ev('localStorage.getItem(storageKey)')
   await files(game)
   assert.equal(await ev('!!battleArchive()?.live'),exact,mode+' '+await ev('$("saveState").textContent'))
   assert.equal(await game.locator('#saveFile,#importSave,#exportSave').count(),0)
   assert.equal(await game.locator('#exportBattle').textContent(),exact?'匯出戰況':'備份出發點')
   assert.equal(await ev('saveOK'),mode==='normal',mode)
   const [download]=await Promise.all([game.waitForEvent('download'),game.click('#exportBattle')])
   const parts=[]
   for await(const chunk of await download.createReadStream())parts.push(chunk)
   const bytes=Buffer.concat(parts),file=JSON.parse(bytes.toString())
   assert.ok(file.home&&file.paused&&!file.adventure.live&&!file.paused.profile)
   assert.equal(!!file.paused.live,exact)
   assert.equal(file.adventure.profile.wallet,93)
   assert.deepEqual(await ev(signature),before)
   if(mode!=='normal')assert.equal(await ev('localStorage.getItem(storageKey)'),primary)
   await game.close()
   const dest=await fresh()
   const read=s=>dest.evaluate(s)
   assert.notEqual(await read('profile.wallet'),93)
   await files(dest)
   await dest.setInputFiles('#saveFile',{name:'journey.json',mimeType:'application/json',buffer:bytes})
   await dest.waitForSelector('#confirmLoad')
   assert.match(await dest.locator('#saveState').innerText(),exact?/城中可接續.+戰況/:/城中可接續.+旅程/)
   await dest.click('#confirmLoad')
   await dest.waitForFunction('!pendingArchive&&!modal&&saveOK&&atHome()&&!!pausedJourney')
   await dest.reload();await ready(dest)
   await dest.keyboard.press('Enter')
   if(exact){
    await dest.waitForSelector('#recoverGo')
    assert.deepEqual(await read(signature),before)
    await dest.click('#recoverGo')
    assert.ok(await read('!modal&&phase==="fight"&&leg.active&&saveOK'))
   }else{
    assert.deepEqual(await read('[home,!!modal,phase,wave,profile.wallet,run.seed]'),[false,false,'ready',before[8],93,before[7]])
    await dest.keyboard.press('Enter')
    assert.ok(await read('phase==="fight"&&!modal&&saveOK'))
   }
   assert.deepEqual(errors,[])
   console.log('PASS',mode,bytes.length,exact?'preserved field':'preserved departure')
   await dest.close()
  }
 }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
