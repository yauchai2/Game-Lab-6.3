'use strict'
// Serve both real builds at one origin, with one browser storage partition.
const path=require('node:path'),assert=require('node:assert/strict')
const pw=require('node:module').createRequire(path.resolve(__dirname,'../../citadel/package.json'))('playwright')
const base=path.resolve(process.argv[2])
const fs=require('node:fs')
const server=require('node:http').createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost')
 const entry=u.pathname.match(/^\/farbound\/(beta\/)?(assets\/[\w.-]+)?$/)
 if(!entry)return res.writeHead(404).end()
 const file=path.join(base,entry[1]?'beta':'play',entry[2]||'index.html')
 const type={js:'text/javascript',html:'text/html; charset=utf-8',png:'image/png',webp:'image/webp',jpg:'image/jpeg',mp4:'video/mp4',mp3:'audio/mpeg'}
 if(!fs.existsSync(file))return res.writeHead(404).end()
 res.writeHead(200,{'Content-Type':type[file.split('.').pop()]||'application/octet-stream'})
 fs.createReadStream(file).pipe(res)
})
;(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 const origin='http://127.0.0.1:'+server.address().port
 const b=await(process.env.WK?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  const p=await b.newPage()
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  let play,beta
  for(const [folder,slot,money,next] of [['play','',0,83],['beta','',0,52],['beta','.Rookie',0,39],['play','',83,83],['beta','',52,52],['beta','.Rookie',39,39]]){
   await p.goto(origin+'/farbound/'+(folder==='beta'?'beta/':'')+(slot?'?slot=rookie':''))
   await p.click('#venture')
   console.log(folder,slot,next)
   await p.waitForFunction(()=>!document.querySelector('#arrival')&&initialized&&hero)
   assert.deepEqual(await p.evaluate('[storageKey,profile.wallet??0]'),['StarKnight.Voyage.v11'+(folder==='play'?'':'.Beta')+slot,money])
   if(folder==='beta'&&!slot){
    assert.ok(await p.evaluate(raw=>!!inspectArchive(raw),play),'explicit primary archive import into beta')
    beta=await p.evaluate('makeArchive()')
   }
   if(folder==='play'){
    if(beta)assert.ok(await p.evaluate(raw=>!inspectArchive(raw),beta),'reject beta archive in play')
    play=await p.evaluate('makeArchive()')
   }
   assert.ok(await p.evaluate(value=>{profile.wallet=value;saveGame();return saveOK},next))
  }
  assert.deepEqual(errors,[])
  console.log('PASS play, beta, beta rookie on same origin')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close())
