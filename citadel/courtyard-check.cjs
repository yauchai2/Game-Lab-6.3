'use strict'
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await(process.env.WK?webkit.launch():chromium.launch({channel:'chrome'}))
 try{
  for(const phone of [false,true]){
   const page=await browser.newPage({viewport:phone?{width:390,height:844}:{width:1440,height:900},isMobile:phone,hasTouch:phone})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   await page.addInitScript(()=>{
    const raf=requestAnimationFrame
    window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn)
   })
   await page.goto(process.env.URL||pathToFileURL(__dirname+'/index.html').href)
   if(await page.locator('#venture').count())await page.click('#venture')
   await page.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero&&!document.querySelector("#arrival")')
   const ev=t=>page.evaluate(t)
   await ev(`prefs.audio=false
    window.tickGift=(n=21)=>{for(let i=0;i<n;i++)update(1/60);frameStep=.08;paintField()}
    window.giftPoint=o=>world3D.project(o.x,o.z,o.h)
    window.eye=o=>{const a=giftPoint(o),r=field.getBoundingClientRect()
      return [r.x+a.x*r.width/1200,r.y+a.y*r.width/1200]}
    window.nearGift=i=>{
     const o=Courtyard.places[i]
     for(const radius of [1.015,1.065,1.101,1.242])for(let k=0;k<41;k++){
      const x=o.x+radius*Math.sin(k*.618),z=o.z+radius*Math.cos(k*.618)
      if(!Town.map.walk.canWalk(x,z,.49))continue
      Object.assign(Town.where,{x,z})
      if(Courtyard.nearby()?.i===i&&!Homecoming.near())return true
     }
    }
    window.unmodified=Town.map.d.obstacles.length
    tickGift(100)`)
   assert(await ev('Courtyard.places.every(o=>!Courtyard.hit(giftPoint(o)))'))
   for(let i=0;i<6;i++){
    const [point,line]=await ev(`(()=>{
     profile.completed=(1<<Math.min(5,${i+1}))-1
     if(${i}===5)profile.rounds18=1
     const o=Courtyard.places[${i}]
     if(narrow){Object.assign(Town.where,{x:o.x+(o.i===1||o.i===5?-1.98:2.09),z:o.z+1.9});world3D.snap=true}
     tickGift(24);tickGift(4)
     if(Homecoming.hit(giftPoint(o))?.title!==o.title)throw Error('Missing gift '+o.title)
     return [eye(o),o.line]
    })()`)
    if(phone)await page.touchscreen.tap(...point)
    else{
     await page.mouse.move(...point)
     assert.equal(await ev('field.style.cursor'),'pointer')
     await page.mouse.click(...point)
    }
    assert.equal(await ev('$("toast").textContent'),line,'tap '+i+' '+phone+' '+point)
    assert(await ev('!modal&&atHome()&&Town.map.d.obstacles.length===unmodified'))
   }
   await ev('prefs.motion=false;tickGift()')
   for(let i=0;i<6;i++){
    assert(await ev('nearGift('+i+')'),'walk '+i)
    await ev('$("toast").textContent="";tickGift()')
    await page.keyboard.press('f')
    assert.equal(await ev('$("toast").textContent'),await ev('Courtyard.places['+i+'].line'),'listen '+i)
   }
   // The returned mail whale shares the harbour lamp with a waymarker.
   // At the mast F plays the song. One step farther out F should still
   // read the sign. Both cases are tested with a fully completed profile.
   assert(await ev('TownLife.action()?.i===5&&!modal'))
   await ev('Town.aim({x:110.45,z:96.76});tickGift(120)')
   assert.equal(await ev('TownLife.action()?.kind'),'sign')
   await page.keyboard.press('f')
   assert.deepEqual(await ev('[modal,chart.street]'),['atlas',2])
   await page.keyboard.press('Escape')
   assert(await ev(`Object.assign(Town.where,CityMap.spawn);tickGift()
    const bell=CityMap.sites.find(o=>o.id==='gate').obj,site=world3D.project(bell.x,bell.z+.8,3.12)
    !Courtyard.hit(site)&&Town.hit(site,false,true)?.title==='城門鐘'&&
    CityMap.sites.every(o=>!Courtyard.hit(world3D.project(o.obj.x,o.obj.z,o.h+.35)))&&
    Town.people.every(o=>!Courtyard.hit(world3D.project(o.x,o.z,.88)))`))
   assert.deepEqual(errors,[])
   await page.close()
   console.log('Courtyard: six replies on foot, pointer/touch, no blocked landmarks',phone?'phone':'desktop')
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
