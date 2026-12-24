// Anonymous smoke test. Only inject interrupted or corrupt downloads on localhost.
'use strict'
const assert=require('node:assert/strict')
const pw=require(process.env.PW||'playwright')
const version=require('./package.json').version
const path=require('node:path')
const url=process.argv[2]||process.env.URL||'http://127.0.0.1:8493/'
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
  let attempts=0,active=0,peak=0
  const art=inject==='art',city=inject==='script'||inject==='script-offline'
  const offline=['offline','script-offline'].includes(inject)
  const layer=mobile?'title_front.':'title_hunt.'
  const asset=art?'**/assets/'+layer+'*':city?/\/assets\/city\.[\da-f]+\.js/:'**/assets/motion.*.bin'
  if(inject)assert(['localhost','127.0.0.1'].includes(new URL(url).hostname))
  if(inject==='busy'){
   await p.route('**/assets/*.bin',async r=>{
    if(active>=3)return r.fulfill({status:503,body:'busy'})
    attempts++
    peak=Math.max(peak,++active)
    try{
     const response=await r.fetch()
     await new Promise(ok=>setTimeout(ok,160))
     await r.fulfill({response})
    }finally{active--}
   })
  }else if(inject){
   assert(art||city||['once','offline','corrupt','partial'].includes(inject))
   await p.route(asset,async r=>{
    attempts++
    if(offline||attempts===1&&(inject==='once'||art||city))return r.abort()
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
   const target=new URL(url)
   if(art)target.searchParams.set('cover','classic')
   const response=await p.goto(target.href,{waitUntil:'domcontentloaded'})
   assert.equal(response.status(),200)
   assert.equal(await p.locator('meta[name=application-version]').getAttribute('content'),version)
   const enter=()=>mobile?p.tap('#venture'):p.click('#venture')
   await p.waitForSelector('#venture')
   assert(!reqs.some(s=>/\/city\.|\.(mp3|bin)$/.test(s)))
   if(art){
    await p.waitForFunction(name=>document.querySelector('#farbound .failure')||
     [...document.querySelectorAll('#farbound img[src]')].some(i=>i.src.includes(name)&&i.complete&&i.naturalWidth),layer)
    assert.equal(await p.locator('#farbound .failure').count(),0)
   }
   await enter()
   if(inject)await pic('arrival')
   if(offline){
    await p.waitForSelector('#resumeArrival',{state:'visible',timeout:6500})
    await pic('lost')
    await p.unroute(asset)
    await Promise.all([p.waitForEvent('domcontentloaded'),p.click('#resumeArrival')])
    await enter()
   }
   await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&hero&&world3D.frame>1&&!document.getElementById("arrival")||!!document.querySelector("#arrival.lost")',null,{timeout:55000})
   assert.equal(await p.locator('#arrival.lost').count(),0,await p.locator('#arrivalCue').allTextContents())
   if(inject==='busy'){
    assert(peak>=2&&peak<=3&&attempts>=4,'load data in small parallel groups')
   }else if(inject)assert.equal(attempts,2,'retry only the interrupted pack once')
   const time=Math.round(await p.evaluate(()=>performance.now()))
   await p.waitForTimeout(630)
   await pic('home')
   assert.equal(await p.locator('script[src*="/city."]').count(),1)
   assert(await p.evaluate(()=>atHome()&&world3D.frame>2&&Object.keys(images).length>=79))
   if(mobile){
    // The gate is intentionally outside the initial portrait camera.
    // Tap the gold light, then the gate when the knight arrives.
    const point=gate=>p.evaluate(atGate=>{
     const w=Town.guide(),g=CityMap.gate,r=$('field').getBoundingClientRect()
     const a=atGate?world3D.project(g.x,g.z+.8,3.12):world3D.project(w.x,w.z,w.h)
     const x=r.left+a.x*r.width/1200,y=r.top+a.y*r.height/676
     if(document.elementFromPoint(x,y)!==$('field'))throw Error('Town target outside view')
     return [x,y]
    },gate)
    await p.touchscreen.tap(...await point(false))
    await p.waitForFunction(()=>Town.guide().mode==='gate')
    await p.touchscreen.tap(...await point(true))
   }
   else await p.keyboard.press('Enter')
   await p.waitForFunction('phase==="fight"&&mobs.length>0')
   await p.waitForFunction('mixer?.active&&mixer.clips[mixer.active]?.started&&Object.values(mixer.clips).some(t=>t.environment&&t.started)')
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
