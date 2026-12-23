'use strict'
// Use two built betas and one ephemeral browser profile. A deployment can be
// rolled back on the same URL while people still have the newer tab open.
const assert=require('node:assert/strict')
const pw=require('playwright'),fs=require('node:fs'),path=require('node:path')
const http=require('node:http')
const builds=process.argv.slice(2).map(d=>path.resolve(d))
assert.equal(builds.length,2,'provide two site directories, Beta 17 and the candidate')
for(const [i,d] of builds.entries()){
 const page=fs.readFileSync(path.join(d,'index.html'),'utf8')
 assert(page.includes('name="farbound-channel" content="beta"')&&page.includes('application-version" content="'+[17,18][i]+'.'))
}
let release=0
const root='/farbound/beta/'
const server=http.createServer((req,res)=>{
 const name=req.url.split('?')[0].slice(root.length)||'index.html'
 if(!/^(?:index\.html|assets\/[\w.-]+)$/.test(name))return res.writeHead(404).end()
 const file=path.join(builds[release],name)
 const type={html:'text/html; charset=utf-8',js:'text/javascript',webp:'image/webp',png:'image/png',jpg:'image/jpeg',mp3:'audio/mpeg',mp4:'video/mp4'}
 if(!fs.existsSync(file))return res.writeHead(404).end()
 res.writeHead(200,{'Content-Type':type[name.split('.').pop()]||'application/octet-stream','Cache-Control':'no-store'})
 fs.createReadStream(file).on('error',()=>res.destroy()).pipe(res)
})
;(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 const url='http://127.0.0.1:'+server.address().port+root
 const b=await(process.env.WK?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  const p=await b.newPage({viewport:{width:1366,height:768}})
  const errors=[];p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{
   const raf=requestAnimationFrame
   window.requestAnimationFrame=f=>f.name==='loop'?0:raf(f)
  })
  const ev=arg=>p.evaluate(arg)
  async function open(i,q=''){
   release=i
   await p.goto(url+q);await p.click('#venture')
   await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero&&!document.querySelector("#arrival")')
   await ev('prefs.audio=false')
  }
  const record=()=>ev('({home,job,phase,wave,hp:hero.hp,x:hero.x,y:hero.y,wallet:profile.wallet,music:prefs.music,stash,inventory,offers,bought,materials,seed:journey.seed,ids:mobs.map(m=>m.uid),clock:phase==="fight"?elapsedFight:0})')
  const legacy=()=>ev('Object.keys(window.localStorage).filter(k=>k.startsWith("FARBOUND.beta.")&&!k.startsWith("FARBOUND.beta.postroad.")).sort().map(k=>[k,window.localStorage.getItem(k)])')
  await open(0)
  await ev(()=>{
   window.localStorage.setItem('StarKnight.Voyage.v11','play-sentinel')
   window.localStorage.setItem('FARBOUND.play.StarKnight.Voyage.v11','second-sentinel')
   profile.wallet=183;prefs.music=.31;saveSettings();moveToRole('ranger',0)
   start();Object.assign(hero,toGame(destination()));finishWave();saveGame()
  })
  const camp=await record()
  assert.equal(camp.phase,'shop')
  const archive=await ev('makeArchive()')
  const old=await legacy()
  await open(1)
  assert.deepEqual(await record(),camp)
  assert(await p.evaluate(s=>!!inspectArchive(s),archive))
  assert(await ev('saveOK&&Techniques.enabled()&&Pursuit.enabled()&&!!run.rules16'))
  await ev('profile.wallet+=1;saveGame()')
  assert.deepEqual(await legacy(),old)
  await open(0)
  assert.deepEqual(await record(),camp)
  await open(0,'?slot=rookie')
  await ev(()=>{
   profile.wallet=77;prefs.music=.42;saveSettings();start()
   Object.assign(hero,toGame(destination()));enterClearing()
   for(let n=0;n<141;n++)update(1/60)
   FieldTools.save()
   if(!JSON.parse(localStorage.getItem(storageKey)).live)throw Error('no old live snapshot')
  })
  const fight=await record()
  await open(1,'?slot=rookie')
  assert.deepEqual(await record(),fight)
  assert(await ev('modal==="recover"&&Pursuit.enabled()&&saveOK'))
  await p.click('#recoverGo')
  await ev('finishWave();saveGame()')
  assert(await ev('saveOK&&phase==="shop"&&!!inspectArchive(makeArchive())'))
  await open(0,'?slot=rookie')
  assert.deepEqual(await record(),fight,'a rollback must resume the original checkpoint')
  await open(1,'?slot=rookie')
  assert(await ev('saveOK&&wave===2&&phase==="shop"&&!modal'))
  await open(1)
  assert.equal(await ev('profile.wallet'),camp.wallet+1)
  await ev('phase="victory";Town.back(true);profile.completed=31;Outfit.open("H01");Outfit.quick();leave();saveGame()')
  assert(await ev('saveOK&&inventory.some(i=>i.id==="H01")&&!!inspectArchive(makeArchive())'))
  await open(0)
  assert.deepEqual(await record(),camp)
  await open(1)
  assert(await ev('saveOK&&atHome()&&profile.completed===31&&inventory.some(i=>i.id==="H01")'))
  assert(await ev('window.localStorage.getItem("StarKnight.Voyage.v11")==="play-sentinel"&&window.localStorage.getItem("FARBOUND.play.StarKnight.Voyage.v11")==="second-sentinel"'))
  assert.deepEqual(errors,[])
  console.log('PASS: 17→18→17→18 on one URL · prepared loadout, mid-fight, rookie, options, archive, keepsake, Play untouched')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close())
