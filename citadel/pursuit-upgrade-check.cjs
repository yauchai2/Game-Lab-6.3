// Point at local directories containing the published 15.0.0-beta.3 and
// candidate Beta builds. Only the active build changes, not the URL or origin.
'use strict'
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const path=require('node:path'),pw=require('playwright')
const dirs=process.argv.slice(2).map(d=>path.resolve(d))
assert.equal(dirs.length,2,'provide two built directories')
const html=dirs.map(d=>readFileSync(path.join(d,'index.html'),'utf8'))
for(const h of html)assert.match(h,/name="farbound-channel" content="beta"/)
assert.match(html[0],/name="application-version" content="15\.0\.0-beta\.3"/)
const types={js:'text/javascript',png:'image/png',webp:'image/webp',jpg:'image/jpeg',woff2:'font/woff2',mp4:'video/mp4'}
let build=0
const server=require('node:http').createServer((req,res)=>{
 const name=new URL(req.url,'http://localhost').pathname.replace('/farbound/beta/','')
 if(!name)return res.writeHead(200,{'Cache-Control':'no-store','Content-Type':'text/html; charset=utf-8'}).end(html[build])
 if(!/^assets\/[\w.-]+$/.test(name))return res.writeHead(404).end()
 const file=path.join(dirs[build],name)
 if(!require('node:fs').existsSync(file))return res.writeHead(404).end()
 res.writeHead(200,{'Content-Type':types[name.split('.').pop()]||'application/octet-stream'})
 require('node:fs').createReadStream(file).pipe(res)
})
;(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 const url='http://127.0.0.1:'+server.address().port+'/farbound/beta/'
 const b=await(process.env.WK?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  const p=await b.newPage({viewport:{width:1280,height:720}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{
   const raf=requestAnimationFrame
   window.requestAnimationFrame=f=>f.name==='loop'?0:raf(f)
  })
  async function open(version,query=''){
   build=version
   await p.goto(url+query)
   await p.click('#venture')
   await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero&&!document.querySelector("#arrival")')
   await p.evaluate(()=>{prefs.audio=false})
  }
  const state=()=>p.evaluate(()=>JSON.stringify({home,job,phase,wave,hp:hero.hp,x:hero.x,y:hero.y,
   wallet:profile.wallet,music:prefs.music,inventory,stash,offers,bought,materials,roll:run.roll11,
   seed:journey.seed,ids:mobs.map(m=>m.uid),clock:phase==='fight'?elapsedFight:0}))
  await open(0)
  await p.evaluate(()=>{
   if(storageKey!=='StarKnight.Voyage.v11.Beta')throw Error('wrong storage channel')
   window.localStorage.setItem('FARBOUND.play.StarKnight.Voyage.v11','production')
   profile.wallet=288;prefs.music=.29;saveSettings();moveToRole('ranger',0)
   start();Object.assign(hero,toGame(destination()));finishWave();saveGame()
  })
  const camp=await state()
  const baseline=await p.evaluate(()=>JSON.parse(localStorage.getItem(storageKey)))
  assert.equal(baseline?.phase,'shop','old save must be ready')
  assert.ok(await p.evaluate(s=>validate(s)&&goodSky(s.profile),baseline),'old save must be valid')
  await open(1)
  if(await state()!==camp)console.log(await p.evaluate(s=>[storageKey,validate(s),goodSky(s.profile),Pursuit.valid(s),Checkpoints.reason,JSON.parse(localStorage.getItem(storageKey)).phase],baseline))
  assert.equal(await state(),camp)
  assert.ok(await p.evaluate('Techniques.enabled()&&!Pursuit.enabled()&&!run.rules16&&!!inspectArchive(makeArchive())'))
  await open(0)
  assert.equal(await state(),camp)
  await p.evaluate(()=>{
   const j=offers.indexOf('S01')
   chooseShop(j)
   if(!commitPlacement(storeItem,TrailUI.plan(j).q))throw Error('old pick')
   start();leg.follow=true
   for(let t=0;t<1200&&!leg.active;t++)update(1/60)
   for(let t=0;t<111;t++)update(1/60)
   FieldTools.save()
   if(!leg.active||!JSON.parse(localStorage.getItem(storageKey)).live)throw Error('no old live state '+[leg.active,leg.follow,phase,modal,saveOK,hero.hp])
  })
  const fight=await state()
  await open(1)
  assert.equal(await state(),fight)
  assert.ok(await p.evaluate('modal==="recover"&&!Pursuit.enabled()&&!!run.rules15'))
  await p.click('#recoverGo')
  await p.evaluate(()=>{
   for(let n=2;n<=4;n++){
    if(phase!=='fight'||Pursuit.enabled()||!Techniques.enabled())throw Error('changed rules')
    Object.assign(hero,toGame(destination()));finishWave()
    if(n===4)break
    const j=offers.findIndex((_,i)=>TrailUI.plan(i).q&&!TrailUI.plan(i).host)
    chooseShop(j)
    if(j<0||!commitPlacement(storeItem,TrailUI.plan(j).q))throw Error('pick '+n)
    start()
   }
   if(phase!=='victory'||!saveOK)throw Error('not settled')
  })
  const after=await p.evaluate('localStorage.getItem(storageKey)')
  await open(1,'?slot=rookie')
  assert.ok(await p.evaluate('storageKey.endsWith(".Beta.Rookie")&&Pursuit.enabled()'))
  await p.evaluate(()=>{profile.wallet=31;saveGame()})
  await open(1)
  assert.equal(await p.evaluate('localStorage.getItem(storageKey)'),after)
  assert.equal(await p.evaluate('window.localStorage.getItem("FARBOUND.play.StarKnight.Voyage.v11")'),'production')
  assert.deepEqual(errors,[])
  console.log('OK · Beta 15 camp → 16 → 15 mid-fight → 16 recover and finish with old rules · separate new rookie · production intact')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close())
