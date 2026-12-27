'use strict'
// Run on the two self-contained releases, including their local file URLs.
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url')
const pw=require(process.env.PW||'playwright')
const url=f=>pathToFileURL(path.resolve(__dirname,'..','Wanderers'+f+'.html')).href
async function verify(){
 const wk=!!process.env.WK,b=await(wk?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 let at='boot'
 const errs=[]
 try{
  const p=await b.newPage({viewport:{width:1440,height:900},acceptDownloads:true})
  p.on('pageerror',e=>errs.push(e.message))
  p.on('request',r=>{if(/^https?:/.test(r.url()))errs.push('Remote '+r.url().slice(0,80))})
  p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,190))})
  p.setDefaultTimeout(6200)
  const read=t=>p.evaluate(t),key=k=>p.keyboard.press(k)
  const click=q=>p.locator(q).first().click(),get=q=>p.locator(q).first()
  const shot=async name=>{
   if(name.startsWith('views')||name==='cover'||name==='inside'||name.startsWith('front')){
    await p.waitForFunction(f=>{
     if(!f||!f.width||!f.height)return false
     const c=document.createElement('canvas');c.width=36;c.height=36
     const a=c.getContext('2d');a.drawImage(f,0,0,36,36)
     const data=a.getImageData(0,0,36,36).data
     let found=0
     for(let i=0;i<data.length;i+=4)if(data[i+3]>25&&data[i+2]<248)found++
     return found>90
    },await get('#figure').elementHandle())
   }
   if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'-'+name+'.jpg',quality:94})
  }
  const capture=async(trans=false,suffix,three=false)=>{
   await click('#save')
   const start=p.waitForEvent('download')
   await click(trans?'#alpha':'#paper')
   const d=await start
   if(process.env.SHOTS&&suffix)await d.saveAs(process.env.SHOTS+'-'+suffix+'.png')
   const file=await d.path(),image=require('node:fs').readFileSync(file)
   assert.equal(image.readUInt32BE(16),three?1774:1024);assert.equal(image.readUInt32BE(20),three?887:1536)
   assert(image.length>36000)
   const metrics=await p.evaluate(async data=>{
    const image=new Image()
    image.src='data:image/png;base64,'+data
    await image.decode()
    const c=document.createElement('canvas');c.width=image.width;c.height=image.height
    const ctx=c.getContext('2d');ctx.drawImage(image,0,0)
    const a=ctx.getImageData(0,0,c.width,c.height).data
    let border=0,count=0,left=c.width,right=0,top=c.height,bottom=0
    const cols=[0,0,0]
    for(let y=0,j=0;y<c.height;y++)for(let x=0;x<c.width;x++,j+=4){
     if(!a[3]?a[j+3]===0:Math.min(a[j],a[j+1],a[j+2])===255)continue
     left=Math.min(left,x);right=Math.max(right,x)
     top=Math.min(top,y);bottom=Math.max(bottom,y)
     if(x<5||x>=c.width-5||y<5||y>=c.height-5)border++
     cols[Math.floor(3*x/c.width)]++
     count++
    }
    return [Array.from(a.slice(0,4)),border,count,[left,top,right,bottom],cols]
   },image.toString('base64'))
   console.log(d.suggestedFilename(),...metrics)
   assert.deepEqual(metrics[0],trans?[0,0,0,0]:[255,255,255,255])
   assert.equal(metrics[1],0)
   assert(metrics[2]>60000)
   if(three)assert(Math.min(...metrics[4])>100000)
  }
  await p.goto(url('-Heroes'))
  await p.waitForFunction('StarStudio.active && Knight.available')
  await shot('cover')
  at='Neutral mounts'
  await click('#orthos')
  await shot('views')
  for(const role of ['warrior','ranger','assassin','mage','knight']){
   await click('[data-key="'+role+'"]')
   await capture(false,'trio-'+role,true)
  }
  await capture(true,'clear-trio',true)
  await click('#angles button:nth-child(3)')
  await capture(true,'profile')
  await key('ArrowRight')
  assert.equal(await get('#angles button:last-child').getAttribute('aria-pressed'),'true')
  await key('Escape')
  assert.equal(await get('#orthos').getAttribute('aria-pressed'),'false')
  assert.equal(await get('#act').locator('option').count(),64)
  for(const [i,k] of ['knight','warrior','mage','ranger','assassin'].entries()){
   at=k
   const select='#party button[data-key="'+k+'"]'
   await click(select)
   assert.equal(await get(select).getAttribute('aria-pressed'),'true')
   await p.waitForTimeout(60);await shot(k)
   if(!wk||i===2)await capture(false,k)
   for(const j of [1,2,0]){
    const btn='#gear button:nth-child('+(j+1)+')'
    await click(btn)
    assert.equal(await get(btn).getAttribute('aria-pressed'),'true')
   }
  }
  at='manual'
  await get('#act').selectOption('A02')
  await p.waitForTimeout(270)
  await click('#play')
  assert.equal(await get('#play').getAttribute('aria-pressed'),'false')
  await p.mouse.move(708,297);await p.mouse.down();await p.mouse.move(939,322,{steps:6});await p.mouse.up()
  await click('#white');await click('#larger')
  await p.waitForTimeout(90);await shot('back')
  await capture(true,'transparent')
  await click('#reset');await click('#white');await click('[data-key="knight"]')
  await click('#gear button:nth-child(2)');await get('#act').selectOption('E07')
  await p.waitForTimeout(410)
  await capture(false,'motion')
  await click('[data-key="mage"]');await click('#reset')
  for(const [width,height] of [[1060,676],[844,390],[680,360],[768,1024],[390,844],[320,568]]){
   at='viewport '+width
   await p.setViewportSize({width,height});await p.waitForTimeout(105)
   await shot('mage'+width)
   await click('#orthos')
   await p.waitForTimeout(85);await shot('views'+width)
   for(const el of ['#angles button:nth-child(2)','#party button:nth-child(5)','#save','#orthos']){
    await get(el).click({trial:true})
   }
   await click('#angles button:nth-child(2)');await p.waitForTimeout(90)
   await shot('front'+width);await click('#orthos')
   for(const el of ['#save','#reset','#tilt','#play','#party button:nth-child(5)','#gear button:nth-child(3)']){
    const loc=get(el),a=await loc.boundingBox()
    assert(a&&a.x>=0&&a.y>=0&&a.x+a.width<width+1&&a.y+a.height<height+1,JSON.stringify([el,a]))
    await loc.click({trial:true})
   }
  }
  if(process.env.COVER)return
  at='game'
  await p.setViewportSize({width:1300,height:732})
  await p.goto(url(''))
  // The standalone build waits for the same start gesture as the web game.
  await click('#venture')
  await p.waitForFunction('initialized&&world3D.frame>0&&!document.getElementById("arrival")')
  await key('y');await p.waitForFunction('modal==="guild"')
  await shot('guild')
  const save=await read('JSON.stringify(localStorage)')
  await click('#guild .captureHero');await click('#party button:nth-child(4)')
  await click('#gear button:nth-child(3)')
  await click('#tilt')
  await key('m');await key('b')
  await shot('trial')
  await click('#orthos');await shot('inside')
  await key('Escape');assert(await read('StarStudio.active'))
  assert(await read('modal==="guild"&&job==="knight"&&StarStudio.active'))
  await key('Escape')
  await p.waitForFunction('!StarStudio.active')
  assert.equal(await read('JSON.stringify(localStorage)'),save)
  await click('#guild .captureHero');await click('#close')
  assert(await read('modal==="guild"&&!StarStudio.active'))
  await key('Escape');await key('Enter');await p.waitForFunction('phase==="fight"')
  assert.deepEqual(errs,[])
  console.log('OK',wk?'WebKit':'Chrome','5 looks, 15 kits, action, angle, pure white and transparent portraits, 6 viewport changes, guild round trip')
 }catch(e){console.error(at,errs);throw e}
 finally{await b.close()}
}
verify().catch(e=>{console.error(e.stack?.slice(0,850));process.exitCode=1})
