'use strict'
// No player origin or real save. All tabs belong to this disposable context.
const assert=require('node:assert/strict'),pw=require('playwright')
const url=require('node:url').pathToFileURL(__dirname+'/index.html').href
;(async()=>{
 const browser=await (process.env.WK?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  const ctx=await browser.newContext()
  await ctx.addInitScript(()=>{const raf=requestAnimationFrame;window.requestAnimationFrame=f=>f.name==='loop'?0:raf(f)})
  const errors=[]
  async function open(p,query=''){
   await p.goto(url+query)
   await p.waitForFunction(()=>typeof initialized!=='undefined'&&initialized&&!!hero)
  }
  ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)))
  const p=await ctx.newPage()
  await open(p)
  const evalGame=code=>p.evaluate(code)
  await evalGame("localStorage.clear();localStorage.setItem(storageKey,'{broken')")
  await open(p)
  assert.ok(await evalGame("!saveOK&&localStorage.getItem(storageKey)==='{broken'"),'a corrupt primary must survive startup')
  assert.ok(await evalGame(`profile.wallet=73;openModal('guide');Settings.go('files');pendingArchive=inspectArchive(makeArchive());acceptArchive();
   saveOK&&localStorage.getItem(storageKey+'.damaged')==='{broken'&&JSON.parse(localStorage.getItem(storageKey)).profile.wallet===73`),'confirmed import preserves unreadable source')
  await evalGame("localStorage.clear()")
  await open(p)
  assert.ok(await evalGame("for(let n=41;n<46;n++){profile.wallet=n;saveGame()} saveOK"))
  await evalGame("localStorage.setItem(storageKey,'{lost')")
  await open(p)
  assert.ok(await evalGame("profile.wallet===44&&saveOK&&localStorage.getItem(storageKey+'.damaged')==='{lost'"),'restore checkpoint')
  const other=await ctx.newPage()
  await open(other)
  assert.ok(await other.evaluate('profile.wallet=95;saveGame();saveOK&&JSON.parse(localStorage.getItem(storageKey)).profile.wallet===95'),'active tab save')
  // Storage events cross renderer processes asynchronously. Verify that
  // the other write is visible before making an explicitly stale save.
  await p.waitForFunction(()=>JSON.parse(localStorage.getItem(storageKey)).profile.wallet===95,null,{polling:25,timeout:10000})
  assert.ok(await evalGame('profile.wallet=12;saveGame();!saveOK&&Checkpoints.reason.includes("另一分頁")&&JSON.parse(localStorage.getItem(storageKey)).profile.wallet===95'),'stale tab')
  assert.equal(await other.evaluate('JSON.parse(localStorage.getItem(storageKey)).profile.wallet'),95)
  await other.close()
  await open(p)
  assert.ok(await evalGame(`(()=>{
   const before=localStorage.getItem(storageKey),put=Storage.prototype.setItem
   Storage.prototype.setItem=()=>{throw new DOMException('full','QuotaExceededError')}
   try{profile.wallet=200;saveGame();return !saveOK&&localStorage.getItem(storageKey)===before}
   finally{Storage.prototype.setItem=put}
  })()`),'quota')
  assert.ok(await evalGame('saveGame();saveOK&&JSON.parse(localStorage.getItem(storageKey)).profile.wallet===200'),'retry after storage becomes available')
  await open(p,'?slot=rookie')
  assert.ok(await evalGame('!profile.wallet&&rookieSlot'))
  await open(p)
  assert.equal(await evalGame('profile.wallet'),200)
  await evalGame(`const old=JSON.parse(localStorage.getItem(storageKey));localStorage.clear()
    for(const [name,n] of [[v9Key,91],[v8Key,81]]){old.profile.wallet=n;localStorage.setItem(name,JSON.stringify(old))}`)
  await p.goto(url)
  await p.locator('#chooseLegacy button').filter({hasText:'v8'}).click()
  await p.waitForFunction(()=>initialized&&hero)
  assert.ok(await evalGame('profile.wallet===81&&JSON.parse(localStorage.getItem(v9Key)).profile.wallet===91&&!localStorage.getItem(storageKey+".pending")'))
  assert.deepEqual(errors,[])
  console.log('PASS malformed primary, backups, stale tab, quota and rookie isolation')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
