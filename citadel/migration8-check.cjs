const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'),path=require('node:path')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const page=await browser.newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const go=async url=>{
   await page.goto(url,{timeout:90000})
   await page.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero',null,{timeout:90000})
  }
  await page.addInitScript(()=>{const raf=requestAnimationFrame;window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn)})
  const current=process.env.URL||pathToFileURL(path.resolve(__dirname,'index.html')).href
  await go(process.env.OLD||current)
  const old=await page.evaluate(`profile.wallet=321;start();finishWave();saveGame();localStorage.getItem(storageKey)`)
  assert.equal(JSON.parse(old).wave,2)
  await page.addInitScript(s=>{
   const key='StarKnight.Voyage.v8'
   if(!localStorage.getItem('seeded8')){
    localStorage.setItem(key,s)
    localStorage.removeItem('StarKnight.Voyage.v11')
    localStorage.setItem('seeded8','1')
   }
  },old)
  await go(current)
  assert.ok(await page.evaluate('profile.wallet>=321&&wave===2&&phase==="shop"'))
  await page.evaluate('profile.wallet=456;saveGame()')
  await go(current+'?slot=rookie')
  assert.ok(await page.evaluate('rookieSlot&&(profile.wallet||0)<321&&wave===1&&home'))
  await go(current)
  assert.equal(await page.evaluate('profile.wallet'),456)
  assert.equal(await page.evaluate('localStorage.getItem(v8Key)'),old)
  assert.deepEqual(errors,[])
  console.log('Previous save, rookie isolation and resume OK')
 }finally{await browser.close()}
})().then(()=>process.exit(0)).catch(e=>{console.error(e);process.exit(1)})
