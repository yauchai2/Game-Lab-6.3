// Anonymous smoke test. Only inject interrupted or corrupt downloads on localhost.
'use strict'
const assert=require('node:assert/strict')
const pw=require(process.env.PW||'playwright')
const version=require('./package.json').version
const path=require('node:path')
const url=process.argv[2]||'http://127.0.0.1:8493/'
const mobile=!!process.env.MOBILE,inject=process.env.INJECT
const size=mobile?{width:390,height:844}:{width:1280,height:720}
;(async()=>{
 const browser=await (process.env.WK?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  const p=await browser.newPage({viewport:size,hasTouch:mobile,isMobile:mobile})
  const errors=[],reqs=[]
  p.on('pageerror',e=>errors.push(e.message.slice(0,140)))
  p.on('response',r=>{
   const q=new URL(r.url())
   if(!/^https?:$/.test(q.protocol))return
   if(r.status()>=400||q.origin!==new URL(url).origin)errors.push([q.pathname,r.status()])
   reqs.push(q.pathname)
  })
  let attempts=0
  if(inject){
   assert(['once','offline','corrupt','partial'].includes(inject))
   assert(['localhost','127.0.0.1'].includes(new URL(url).hostname))
   await p.route('**/assets/motion.*.bin',async r=>{
    attempts++
    if(inject==='offline'||(attempts===1&&inject==='once'))return r.abort()
    if(attempts===1&&['partial','corrupt'].includes(inject)){
     const result=await r.fetch()
     const bytes=await result.body()
     if(inject==='corrupt')bytes[bytes.length>>1]^=1
     return r.fulfill({body:inject==='partial'?bytes.subarray(0,bytes.length-192):bytes,contentType:'application/octet-stream'})
    }
    await new Promise(ok=>setTimeout(ok,500))
    await r.continue()
   })
  }
  const pic=async name=>{
   if(process.env.SHOTS)await p.screenshot({path:path.resolve(process.env.SHOTS+'-'+name+'.jpg'),quality:91})
  }
  try{
   const response=await p.goto(url,{waitUntil:'domcontentloaded'})
   assert.equal(response.status(),200)
   assert.equal(await p.locator('meta[name=application-version]').getAttribute('content'),version)
   if(inject)await pic('arrival')
   if(inject==='offline'){
    await p.waitForSelector('#resumeArrival',{state:'visible',timeout:6500})
    await pic('lost')
    await p.unroute('**/assets/motion.*.bin')
    await p.click('#resumeArrival')
   }
   await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&Town.map&&world3D.frame>1||!!document.querySelector("#arrival.lost")',null,{timeout:55000})
   assert.equal(await p.locator('#arrival.lost').count(),0,await p.locator('#arrivalCue').allTextContents())
   if(inject)assert.equal(attempts,2,'retry only the interrupted pack once')
   const time=Math.round(await p.evaluate(()=>performance.now()))
   await p.waitForTimeout(630)
   await pic('home')
   assert.equal(reqs.filter(s=>s.endsWith('.mp3')).length,0)
   assert(await p.evaluate(()=>atHome()&&world3D.frame>2&&Object.keys(images).length>=79))
   if(mobile)await p.tap('#town-gate')
   else await p.keyboard.press('Enter')
   await p.waitForFunction('phase==="fight"&&mobs.length>0')
   await p.waitForFunction('mixer?.active&&mixer.clips.brook')
   await p.waitForFunction('nearest().length&&dist(hero,nearest()[0])<METRE*2.4')
   await pic('start')
   if(mobile)await p.tap('#fightButtons [data-key="KeyJ"]')
   else await p.keyboard.press('j')
   await p.waitForFunction('stageStats.damage>0',null,{timeout:6000})
   await pic('hit')
   const stats=await p.evaluate(()=>({phase,hp:hero.hp,damage:stageStats.damage,audio:mixer.active,lost:mixer.loadErrors,job,wave}))
   assert.deepEqual(stats.lost,[])
   console.log(JSON.stringify({version,engine:browser.browserType().name(),size,time,requests:reqs.length,music:reqs.filter(x=>x.endsWith('.mp3')).map(s=>path.basename(s).split('.')[0]),...stats}))
   assert.deepEqual(errors,[])
  }catch(e){
   console.error(errors.slice(0,6),await p.locator('#arrivalCue,#status').allTextContents())
   await pic('failure')
   throw e
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(String(e.stack||e).slice(0,520));process.exitCode=1})
