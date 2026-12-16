// Run on a standalone file or plan.html. Set PLANS to export lossless plans.
'use strict'
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url')
const pw=require(process.env.PW||'playwright'),webkit=!!process.env.WEBKIT
const filename=path.resolve(process.argv[2]||path.join(__dirname,'../Star-Knight-City-Atlas.html'))
const root=process.env.PLANS
if(root)fs.mkdirSync(root,{recursive:true})
;(async()=>{
 const web=await (webkit?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 let landmark='start'
 try{
  const p=await web.newPage({viewport:{width:1365,height:768},deviceScaleFactor:1})
  const issues=[]
  p.on('pageerror',e=>issues.push(e.message))
  p.on('console',e=>{if(e.type()==='error')issues.push(e.text().slice(0,200))})
  p.on('request',r=>{if(/^https?:/.test(r.url()))issues.push('Remote request '+r.url().slice(0,80))})
  p.setDefaultTimeout(9000)
  const read=s=>p.evaluate(s),click=s=>p.locator(s).first().click()
  const wait=s=>p.waitForFunction(s,undefined,{timeout:15000})
  const fresh=async n=>wait('typeof Guidebook!=="undefined"&&Guidebook.ready&&Guidebook.data.chapter==='+n+'&&Guidebook.world?.frame>0')
  await p.goto(pathToFileURL(filename).href);await fresh(0)
  for(let n=0;n<5;n++){
   landmark='realm '+(n+1)
   if(n){await click('[data-realm="'+n+'"]');await fresh(n)}
   const data=await read('({name:Guidebook.data.book.name,id:Guidebook.data.book.id,zones:Guidebook.data.zones,shrines:Guidebook.data.shrines,size:document.getElementById("size").textContent})')
   assert.equal(data.zones.length,13)
   assert.equal(data.shrines.length,6)
   assert.equal(await p.innerText('#realm'),data.name)
   assert(!await p.locator('#fallback').isVisible())
   const plans=[]
   for(const mode of ['walk','relief','travel']){
    await click('[data-map="'+mode+'"]')
    assert.equal(await p.getAttribute('[data-map="'+mode+'"]','aria-pressed'),'true')
    if(root){
     const encoded=await p.evaluate(mode=>Guidebook.poster(mode,true,mode==='walk').toDataURL('image/png').split(',')[1],mode)
     const png=Buffer.from(encoded,'base64')
     assert.equal(png.readUInt32BE(16),2160);assert.equal(png.readUInt32BE(20),2130)
     const name='0'+(n+1)+'-'+data.id+'-'+mode+'.png'
     fs.writeFileSync(path.join(root,name),png,{flag:'wx'})
     plans.push(name)
    }
   }
   const dot=async pt=>{
    const box=await p.locator('#cart').boundingBox()
    await p.mouse.click(box.x+box.width*pt.x/200,box.y+box.height*pt.z/180)
   }
   for(const node of data.zones.filter(z=>z.boss)){
    await dot(node)
    assert.equal(await p.innerText('#spot'),node.name)
    assert((await p.innerText('#tag')).includes('首領'))
   }
   await dot(data.shrines[0]);assert((await p.innerText('#tag')).includes('支路'))
   await click('#locate');await click('#next')
   assert.equal(await p.innerText('#spot'),data.zones[1].name)
   await click('#prev');assert.equal(await p.innerText('#spot'),data.zones[0].name)
   for(const [width,ratio] of [[26.4,75],[29.7,67],[19.8,100]]){
    await click('[data-span="'+width+'"]')
    await wait('Math.abs(Guidebook.world.width-'+width+')<.07')
    assert((await p.innerText('#lens')).includes(ratio+'%'))
   }
   await click('#travel');await wait('Guidebook.running')
   await wait('Math.hypot(Guidebook.position.x-Guidebook.data.zones[0].x,Guidebook.position.z-Guidebook.data.zones[0].z)>1.25')
   await click('#travel');await wait('!Guidebook.running')
   await click('#profile');assert.notEqual(await p.innerText('#spot'),data.zones[0].name)
   await click('#expand');await wait('!!document.querySelector("dialog[open] #view")')
   await click('#closePreview');await wait('!!document.querySelector(".detail #view")')
   console.log('PASS',data.name,data.size,plans.join(' '))
  }
  landmark='screen size'
  for(const [width,height] of [[320,740],[390,844],[844,390],[1024,768],[1680,1030]]){
   await p.setViewportSize({width,height})
   await p.waitForTimeout(90)
   const overflow=await read('document.documentElement.scrollWidth-innerWidth')
   assert(overflow<=1,'Horizontal overflow '+overflow+' on '+width)
   await click('#names');await click('#battle');await click('#framing')
   await click('#locate');await click('#expand');await wait('!!document.querySelector("dialog[open] #view")')
   await p.keyboard.press('Escape');await wait('!!document.querySelector(".detail #view")')
  }
  assert.deepEqual(issues,[])
  console.log('PASS',webkit?'WebKit':'Chrome','5 realms, 15 layers, markers, camera ratios, tour, elevation and preview. No external requests or page errors.')
 }catch(e){console.error('Failed at',landmark);throw e}finally{await web.close()}
})().catch(e=>{console.error(e.stack?.slice(0,600));process.exitCode=1})

