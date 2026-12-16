// Simulate the old per-role slots inside an empty, temporary browser context.
// Read an actual two-chapter v4 export, exercise cancel/confirm, and then reload.
'use strict'
const pw=require(process.env.PW||'playwright'),path=require('node:path'),{pathToFileURL}=require('node:url')
const assert=require('node:assert/strict'),file=require('./fixtures/Citadel-v4.json')
async function main(){
 const browser=await (process.env.WEBKIT?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  for(const width of [1200,390]){
   const p=await browser.newPage({viewport:{width,height:width===390?844:676}}),errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   p.setDefaultTimeout(6000)
   await p.addInitScript(data=>{
    if(localStorage.getItem(data.format))return
    localStorage.setItem(data.format,JSON.stringify({...data.adventure,home:false}))
    localStorage.setItem(data.format+'.Options',JSON.stringify({best:7,crowns:1}))
    localStorage.setItem(data.format+'.knight.1',JSON.stringify(data.realms[0]))
    localStorage.setItem(data.format+'.knight.4','damaged')
    localStorage.setItem(data.format+'.ranger.1',JSON.stringify(data.realms[0]))
   },file)
   const wait=exp=>p.waitForFunction(exp),read=exp=>p.evaluate(exp)
   const ready=()=>wait('typeof initialized!=="undefined"&&initialized')
   const click=id=>p.locator('#'+id).click()
   const preview=async()=>{
    await click('previousTrip')
    await wait('pendingArchive?.legacy&&pendingArchive?.realms.length===1')
    await p.locator('#legacyTrip').selectOption('1')
    await wait('$("saveState").textContent.includes("珊瑚")')
    assert(await read('$("saveState").querySelector("span").innerText.includes("珊瑚")'))
    assert(await read('$("guide").scrollWidth<=$("guide").clientWidth+1'))
   }
   await p.goto(pathToFileURL(path.resolve(process.env.SRC||path.join(__dirname,'index.html'))).href)
   await ready()
   assert(await read('atHome()&&capacity()===12'))
   const old=await read('[previousCity,previousCity+".knight.1",previousCity+".Options"].map(k=>localStorage.getItem(k))')
   const local=await read('makeArchive()')
   await p.keyboard.press('h')
   await click('moreOptions');await click('journeyOptions')
   await preview()
   await click('cancelLoad')
   assert.equal(await read('makeArchive()'),local)
   await preview()
   await click('confirmLoad')
   await wait('!modal&&phase==="shop"&&!atHome()&&journey.chapter===1&&prefs.best===7&&capacity()===36')
   const campaign=await read('makeArchive()')
   await p.reload();await ready()
   assert.equal(await read('makeArchive()'),campaign)
   assert.deepEqual(await read('[previousCity,previousCity+".knight.1",previousCity+".Options"].map(k=>localStorage.getItem(k))'),old)
   assert.deepEqual(errors,[])
   console.log('OK',width,'preview, corrupted sibling slot, chapter picker, cancellation, import, reload, v4 untouched')
   await p.close()
  }
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e.stack?.slice(0,680));process.exitCode=1})

