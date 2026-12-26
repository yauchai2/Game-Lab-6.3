'use strict'
// Run against the source atlas or the single-file export. No production saves,
// network access, game runtime or GPU required to use the map.
const {resolve}=require('node:path'),{pathToFileURL}=require('node:url')
const pw=require('playwright'),assert=require('node:assert/strict')
const url=pathToFileURL(resolve(process.argv[2]||__dirname+'/routes.html')).href
;(async()=>{
 const browser=await(process.env.WK?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 const errors=[]
 try{
  for(const [width,height] of [[1440,900],[320,568]]){
   const mobile=width<600
   const p=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile})
   p.on('pageerror',e=>errors.push(e.message))
   p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('not offline')})
   p.setDefaultTimeout(9000)
   await p.goto(url)
   await p.waitForSelector('figure[data-view="0"]')
   const ev=s=>p.evaluate(s),tap=async el=>mobile?el.tap():el.click()
   const check=async(n,stops)=>{
    assert.equal(await p.locator('figure').getAttribute('data-view'),String(n))
    assert.equal(await p.locator('#stops button').count(),stops)
    assert.equal(await ev('document.documentElement.scrollWidth<=innerWidth+1&&![...document.querySelectorAll("button")].some(b=>b.scrollWidth>b.clientWidth+1)'),true,'map overflow '+width+' '+n+' '+stops)
    // A standalone source page can draw local PNGs in all engines but
    // cannot read their pixels back under an opaque file:// origin.
    if(n===6){
     const img=await p.locator('canvas').screenshot()
     const summary=await require('sharp')(img).stats()
     assert.ok(summary.entropy>3,'painted sea')
     return
    }
    const pixels=await ev(`(()=>{
     const s=document.querySelector('canvas'),c=s.getContext('2d')
     const colors=new Set()
     for(let i=0;i<18;i++)for(let j=0;j<14;j++)colors.add([...c.getImageData(45+80*i,42+91*j,1,1).data].join())
     return colors.size
    })()`)
    assert.ok(pixels>30,'sheet '+n)
   }
   let clicks=0
   const point=async(x,y,j)=>{
    const sheet=p.locator('canvas')
    await sheet.scrollIntoViewIfNeeded()
    const b=await sheet.boundingBox()
    const position={x:x*b.width/1600,y:y*b.height/1440}
    if(mobile)await sheet.tap({position})
    else await sheet.click({position})
    const first=p.locator('#stops button').nth(j)
    assert.equal(await first.getAttribute('aria-pressed'),'true','marker '+j+' '+width)
    assert.ok(await ev('document.querySelector("#guide").textContent.length>4'))
    clicks++
   }
   await check(0,4)
   for(const [j,{x,y}] of (await ev('Windcross.stops')).entries())await point(x,y,j)
   assert.match(await p.textContent('#guide'),/鈴花束/)
   await tap(p.locator('#detail'))
   await check(0,7)
   for(const [j,{x,y}] of (await ev('Windcross.sights')).entries())await point(x,y,j)
   await tap(p.locator('#detail'))
   await check(0,4)
   const nav=p.locator('nav button')
   for(let i=1;i<=5;i++){
    await tap(nav.nth(i))
    const count=[0,4,6,8,8,10][i]
    await check(i,count)
    // The first pass is already interactive. Check the completed relief too.
    await p.waitForSelector('figure[aria-busy="false"]')
    await check(i,count)
    const coords=await p.evaluate(({i,count})=>{
     const {left,top,scale}=document.querySelector('#sheet').frame
     return Atlas.plan(i-1,{mode:0,size:count,bosses:[count],variant:0,bridge15:i===1}).zones.slice(1,count+1)
      .map(q=>[(q.x/200-left)*1600/scale,(q.z/180-top)*1440/scale])
    },{i,count})
    for(const [j,[x,y]] of coords.entries()){
     await point(x,y,j)
     const title=await p.evaluate(([c,j])=>Postroad.layouts[c][j][3],[i-1,j])
     assert((await p.textContent('#guide')).includes(title),title)
    }
    assert.match(await p.textContent('#guide'),/回城/)
    await p.selectOption('#trip',{index:2})
    await check(i,12)
    await tap(p.locator('#stops button').first())
    assert.match(await p.textContent('#guide'),/遠征委託/)
    for(const n of [1,2,0]){
     await p.selectOption('#bend',{index:n})
     await check(i,12)
    }
    if(i>1){
     await p.selectOption('#trip',{index:1})
     await check(i,4)
     await tap(p.locator('#stops button').last())
     const here=await p.textContent('#guide')
     assert(here.includes('主線第 '+count+' 區郵戳')&&here.includes('翻滾回信'),here)
    }
    await p.selectOption('#trip',{index:0})
   }
   await tap(nav.nth(6))
   await p.waitForTimeout(200)
   assert.equal(await p.getAttribute('figure','aria-busy'),'false')
   await check(6,6)
   await p.fill('#passage','W9-0-ranger-0-2145-2-0-1-1')
   assert.equal(await p.getAttribute('#passage','aria-invalid'),'true')
   await p.fill('#passage','F18-3-mage-0-4271896758-2-2-1-2')
   assert.equal(await p.getAttribute('#passage','aria-invalid'),'false')
   assert.equal(await ev('document.querySelector("#origin").selectedIndex'),3)
   const course=await ev('Longway.order(3,4271896758).map(k=>Atlas.chapters[k].name)')
   for(const [j,[x,y]] of (await ev('SailingChart.ports')).entries()){
    assert((await p.locator('#stops button').nth(j).textContent()).includes(course[j]))
    await point(x*1600/660,y*1440/594,j)
   }
   assert.match(await p.textContent('#guide'),/逆風郵鯨/)
   await p.selectOption('#origin',{index:1})
   assert.equal(await p.inputValue('#passage'),'')
   await p.locator('#stops button').first().focus()
   await p.keyboard.press('Enter')
   assert.equal(await p.locator('#stops button').first().getAttribute('aria-pressed'),'true')
   console.log('PASS',width,'px',clicks,'map targets, story, short, expedition, variants, shared ports and keyboard')
   await p.close()
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
