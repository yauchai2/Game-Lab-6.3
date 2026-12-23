'use strict'
// Test the actual controls. A clipped select can still be set by a script.
const pw=require('playwright'),assert=require('node:assert/strict'),path=require('node:path')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const b=await(process.env.WK?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  const p=await b.newPage({viewport:{width:1440,height:900},hasTouch:true})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  await p.addInitScript(()=>{
   const raf=requestAnimationFrame
   window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn)
  })
  const ev=t=>p.evaluate(t)
  p.setDefaultTimeout(5500)
  await p.goto(process.env.URL||pathToFileURL(path.join(__dirname,'index.html')).href)
  if(await p.locator('#venture').count())await p.click('#venture')
  await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero&&!document.querySelector("#arrival")')
  const choose=(label,value)=>p.getByLabel(label,{exact:true}).selectOption(String(value))
  const sizes=[[1440,900],[1280,720],[1024,768],[768,1024],[320,568],[390,844],[844,390],[568,320],[1920,1080]]
  const layout=[]
  await ev('prefs.audio=false;prefs.motion=false;openModal("atlas",0)')
  for(const [width,height] of [...sizes,[375,667],[393,695],[1024,1366],[360,780],[1366,768]]){
   await p.setViewportSize({width,height})
   await ev('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))')
   for(const close of [false,true]){
    const issue=await ev(()=>{
     const targets='#townPlan,.walks18 button'
     return [...document.querySelectorAll(targets)].flatMap(el=>{
      const {x,y,width:w,height:h,right,bottom}=el.getBoundingClientRect()
      const other=document.elementFromPoint(x+w*.5,y+h*.5)
      if(x<-.5||y<-.5||right>innerWidth+.5||bottom>innerHeight+.5||h<24||w<24||!el.contains(other)){
       return [[el.ariaLabel||el.textContent,...[x,y,w,h].map(Math.round)]]
      }
      return []
     })
    })
    if(issue.length)layout.push({width,height,close,issue})
    await p.locator('.lookCloser18').click()
   }
  }
  assert.deepEqual(layout,[])
  await p.setViewportSize({width:1440,height:900})
  await p.keyboard.press('Escape')
  await ev('prefs.audio=false;prefs.motion=false;openModal("atlas");foldChart(true)')
  assert.equal(await p.locator('[data-realm]:disabled').count(),4)
  assert.equal(await p.locator('.routeMenu option[value="3"]').count(),0)
  await ev('profile.completed=31;profile.post18=Postroad.masks.slice();profile.medals=[3,3,3,3,3];profile.expedition=1;prefs.crowns=31;renderChart()')
  await p.waitForFunction('scrolls.get(0)?.ready')
  assert.deepEqual(await ev('scrolls.get(0).mini.bridges.map(b=>b.from)'),[0,1])
  assert.equal(await ev('scrolls.get(0).mini.zones[2].name'),'花溪橋頭')
  // A discarded relief must never overwrite a more recent selection.
  await ev('for(const n of [1,2,3,0,4]){chartStart(n);renderChart()}')
  await p.waitForFunction('scrolls.get(4)?.ready')
  assert.equal(await ev('scrolls.get(4).mini.zones.length'),11)
  await ev('chartStart(0);renderChart();foldChart(true)')
  await choose('路線',3)
  const map=p.locator('#journeyMap')
  const issues=[]
  for(const [width,height] of sizes){
   await p.setViewportSize({width,height})
   await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok())))))
   const broken=await ev(()=>{
    const targets='#atlas select,#atlas nav button,#atlas header button,#atlas .destinations>button,#journeyMap'
    return [...document.querySelectorAll(targets)].flatMap(el=>{
     const {x,y,width:w,height:h}=el.getBoundingClientRect(),cy=y+h/2,cx=x+w/2
     const other=document.elementFromPoint(cx,cy)
     if((w<75&&el.tagName==='SELECT')||w<25||h<25||!el.contains(other)||cy>innerHeight||cx>innerWidth){
      return [[el.ariaLabel?.slice(0,8)||el.innerText,w,h,cx,cy,other?.id]]
     }
     return []
    })
   })
   if(broken.length)issues.push({width,height,broken})
  }
  assert.deepEqual(issues,[])
  const variants=new Set()
  for(let c=0;c<5;c++){
   await p.locator('[data-realm="'+c+'"]').click()
   assert.equal(await ev('chart.chapter'),c)
   for(let v=0;v<3;v++){
    await choose('路線變化',v)
    const a=await ev('Longway.previewRoute(chart.chapter,chartRoute(chart.chapter))')
    assert.equal(a.stops[0],c);assert.equal(a.stops[5],c)
    assert.equal(new Set(a.stops).size,5)
    assert.equal(await ev('chart.sail18&&chartRoute(chart.chapter).variant'),v)
    variants.add(a.seed)
   }
  }
  assert.equal(variants.size,3)
  await p.mouse.move(1,1)
  await map.focus()
  await map.press('ArrowLeft')
  assert.match(await p.locator('#chartFocus').innerText(),/11–12/)
  await map.press('ArrowRight')
  assert.match(await p.locator('#chartFocus').innerText(),/1–2/)
  const r=await map.boundingBox()
  await p.touchscreen.tap(r.x+329*r.width/660,r.y+302*r.height/594)
  await p.click('.turnRealm')
  assert.match(await p.locator('#chartFocus').innerText(),/郵鯨/)
  await p.click('.turnRealm')
  await map.click({button:'right'})
  assert.match(await p.locator('#chartFocus').textContent(),/送達/)
  await choose('路線',0)
  await p.waitForFunction('!!document.getElementById("journeyMap").frame')
  assert.equal(await ev('chartRoute(4).size'),10)
  await choose('路線',1)
  assert.equal(await ev('chartRoute(4).size'),4)
  await choose('路線',2)
  assert.equal(await ev('chartRoute(4).size'),12)
  assert.equal(await ev('!!chart.sail18'),false)
  await choose('路線',3)
  const stops=await ev('Longway.previewRoute(4,chartRoute(4)).stops')
  await p.getByText('啟航 · 12 區',{exact:true}).click()
  assert.deepEqual(await ev('run.tour18.stops'),stops)
  await ev('openModal("atlas")')
  await p.click('.turnRealm')
  assert.equal(await ev('chart.ocean18'),true)
  assert.equal(await p.locator('#atlas select').count(),0)
  await p.click('.turnRealm')
  await p.waitForFunction('!!document.getElementById("journeyMap").frame')
  // file:// and strict CSP can disable workers. Decorative detail must
  // still finish without taking away interactive route markers.
  await ev('PaperRoute.cancel();window.Worker=undefined;scrolls.clear();renderChart()')
  assert.ok(await ev('!!document.getElementById("journeyMap").frame'))
  await p.waitForFunction('scrolls.get(chart.chapter)?.ready')
  assert.deepEqual(errors,[])
  console.log('PASS: 14 city layouts, departure, 9 viewports, 15 previews, 4 modes, touch, mouse, keyboard, route fidelity, live toggle')
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
