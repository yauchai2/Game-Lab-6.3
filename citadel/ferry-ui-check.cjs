'use strict'
// Walk the connection settings without contacting an external service.
// The test double only records the selected type and rejects setup.
// Real media, control, disconnection and rejoin are in ferry-check.cjs.
const pw=require('playwright'),assert=require('node:assert/strict'),path=require('node:path')
const server=require('./kit-fixture.cjs')(process.argv[2],{rooms:false})
async function run(){
 const b=await(process.env.WK?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 const [url]=await server.listen(0)
 const errors=[]
 try{
  const sizes=[[1440,810],[390,844],[320,568],[568,320]]
  if(process.env.FULL==='1')sizes.push([1280,720],[1024,768],[834,1194],[428,926],[360,640],[375,667],[915,412],[844,390],[667,375])
  for(const [w,h] of sizes)for(const guest of [true,false]){
   const page=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:process.env.FULL==='1'?2:1,hasTouch:w<1024,isMobile:w<1024})
   page.setDefaultTimeout(11000)
   page.on('pageerror',e=>errors.push(e.name))
   // Hard boundary before any application code. No peer is constructed.
   await page.addInitScript(()=>{
    window.attempts=[]
    window.RTCPeerConnection=class {
     constructor(options){
      attempts.push([options.iceServers.length,options.iceServers[0]?.urls==='stun:stun.cloudflare.com:3478',options.iceTransportPolicy])
      throw new Error('offline')
     }
    }
   })
   await page.goto(url+(guest?'join.html':'?slot=rookie'))
   const button=n=>page.locator('[data-pair='+n+']')
   const tap=n=>button(n).click()
   const capture=async n=>{
    if(process.env.CAPTURE)await page.screenshot({path:path.join(process.env.CAPTURE,(guest?'guest':'host')+w+'-'+n+(process.env.WK?'-wk':'')+'.png')})
   }
   const fit=async()=>{
    assert(await page.locator('#together').evaluate(el=>{
     const r=el.getBoundingClientRect()
     return r.left>=-.5&&r.right<=innerWidth+.5&&r.top>=-.5&&r.bottom<=innerHeight+.5&&el.scrollWidth<=el.clientWidth+1
    }),'Dialog overflow at '+w)
   }
   if(!guest){
    await page.click('#venture')
    await page.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero&&!document.querySelector("#arrival")')
    await page.keyboard.press('o');await tap('connect')
   }
   await button('join').waitFor()
   await page.evaluate(()=>document.fonts.ready.then(()=>true))
   assert.equal(await button('direct').getAttribute('aria-pressed'),'true')
   const mainAction=async()=>{
    assert(await button('join').evaluate(el=>{
     const d=el.closest('dialog'),r=el.getBoundingClientRect(),p=d.getBoundingClientRect()
     return r.height>=43.9&&r.bottom<=p.bottom+1&&r.top>p.top&&d.scrollTop<1&&d.scrollHeight<=d.clientHeight+1
    }),'Join requires scrolling at '+w+'×'+h+' ('+(guest?'guest':'host')+')')
   }
   await fit();await capture('local');await mainAction()
   await tap('assist')
   assert.equal(await button('assist').getAttribute('aria-pressed'),'true')
   assert((await page.locator('.pair18 .pairNote').last().textContent()).includes('Cloudflare'))
   await fit();await capture('help');await mainAction()
   await tap('direct')
   await page.locator('#together summary').first().click()
   await fit()
   const address=page.getByLabel('伺服器網址')
   await address.fill('https://example.invalid')
   await tap('join')
   assert((await page.locator('.pairStatus').textContent()).includes('網址'))
   await address.fill('turn:example.invalid')
   await tap('join')
   assert((await page.locator('.pairStatus').textContent()).includes('用戶名稱'))
   await tap('direct')
   assert.deepEqual(await page.evaluate(()=>attempts),[])
   if(!guest){
    await tap('host');await button('useAssist').waitFor();await capture('retry')
    assert.deepEqual(await page.evaluate(()=>attempts),[[0,false,'all']])
    await tap('useAssist')
    assert.deepEqual(await page.evaluate(()=>attempts),[[0,false,'all']])
    await tap('host');await button('retry').waitFor()
    assert.deepEqual(await page.evaluate(()=>attempts),[[0,false,'all'],[1,true,'all']])
    await tap('retry')
    assert.equal(await button('direct').getAttribute('aria-pressed'),'true')
   }else{
    await tap('join')
    const paste=page.locator('.codeBox:not([readonly])')
    await paste.fill('invalid')
    await paste.press('Enter')
    await page.waitForFunction(()=>document.querySelector('.pairStatus')?.textContent.includes('不符'))
    assert.deepEqual(await page.evaluate(()=>attempts),[])
    await fit()
    await page.keyboard.press('Escape')
    await button('join').waitFor()
    assert(await page.evaluate(()=>Object.keys(localStorage).length===0))
   }
   await page.close()
  }
  assert.deepEqual(errors,[])
  console.log('PASS host and viewer,',sizes.length,'sizes, opt in before network assistance, invalid paste and recovery')
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close())
