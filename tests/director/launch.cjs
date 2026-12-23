// Use an ephemeral server and fresh browser contexts. Never visit a player's origin.
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const http = require('node:http')
const {createRequire} = require('node:module')
const pw = createRequire(path.resolve(__dirname,'../../citadel/package.json'))('playwright')
const base = fs.realpathSync(process.argv[2])
const mime = {html:'text/html; charset=utf-8', js:'text/javascript; charset=utf-8',
 png:'image/png',webp:'image/webp', jpg:'image/jpeg', mp3:'audio/mpeg', mp4:'video/mp4'}
const server = http.createServer((req,res)=>{
 const url = new URL(req.url,'http://localhost')
 const name = url.pathname==='/' ? 'index.html' : url.pathname.slice(1)
 if(!/^(index\.html|assets\/[\w.-]+)$/.test(name)){
  res.writeHead(404).end()
  return
 }
 const f = path.join(base,name)
 if(!fs.existsSync(f))return res.writeHead(404).end()
 res.writeHead(200,{'Content-Type':mime[name.split('.').at(-1)] || 'application/octet-stream'})
 fs.createReadStream(f).pipe(res)
})
async function launch(){
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 const url='http://127.0.0.1:'+server.address().port
 const browser = process.env.WK ? await pw.webkit.launch() : await pw.chromium.launch({channel:'chrome'})
 try{
  for (const [width,height,touch] of [[1280,720,false],[390,844,true]]){
   const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch})
   p.setDefaultTimeout(30000)
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
   await p.goto(url+'/?slot=rookie')
   await p.waitForSelector('#venture')
   if(touch)await p.tap('#venture')
   else await p.click('#venture')
   await p.waitForFunction(()=>!document.querySelector('#arrival') && typeof initialized!=='undefined' && initialized && !!hero)
   assert.ok(await p.evaluate(()=>atHome() && rookieSlot))
   assert.ok(await p.locator('#field').isVisible())
   await p.keyboard.press('Enter')
   await p.waitForFunction(()=>phase==='fight')
   assert.deepEqual(errors,[])
   console.log('FARBOUND title → city → field', width,height,'OK')
   await p.close()
  }
 }finally{await browser.close()}
}
launch().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close())
