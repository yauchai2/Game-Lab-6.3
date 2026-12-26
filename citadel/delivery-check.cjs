'use strict'
// Compare the five model banks after the actual runtime has assembled them.
// A change in a single byte, joint, clip, index or direction must fail.
const assert=require('node:assert/strict')
const pw=require(process.env.PW||'playwright')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const version=require('./package.json').version

async function fingerprint(page){
 return page.evaluate(async()=>{
  function canonical(_,value){
   if(!(value instanceof Uint8Array))return value
   if(value.toBase64)return value.toBase64()
   const parts=[]
   for(let i=0;i<value.length;i+=8192)
    parts.push(String.fromCharCode(...value.subarray(i,i+8192)))
   return btoa(parts.join(''))
  }
  const {parts,stride,moves,poses}=model
  const banks={motion:{parts,stride,moves,poses},Wardrobe,Gallery,figures3D,realmFigures}
  const sums={}
  for(const [key,bank] of Object.entries(banks)){
   const raw=new TextEncoder().encode(JSON.stringify(bank,canonical))
   const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',raw))
   sums[key]=Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('')
  }
  return {
   packed:poses instanceof Uint8Array,
   sums,roles:Object.keys(Gallery).length,pieces:Object.keys(Wardrobe).length,
   monsters:Object.keys(realmFigures).length+Object.keys(figures3D).length,
   clips:Object.keys(moves).length
  }
 })
}
;(async()=>{
 const server=process.argv[2]||'http://127.0.0.1:8493/'
 const local=pathToFileURL(path.resolve(process.env.OFFLINE||path.join(__dirname,'..','Wanderers.html'))).href
 const browser=await(process.env.WEBKIT||process.env.WK?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  let expected
  for(const url of [local,server]){
   const page=await browser.newPage()
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   await page.goto(url,{waitUntil:'domcontentloaded'})
   if(await page.locator('#venture').count())await page.click('#venture')
   await page.waitForFunction('typeof initialized!=="undefined"&&initialized&&Town.map',null,{timeout:60000})
   const {packed,...actual}=await fingerprint(page)
   assert.equal(packed,url===server)
   if(url===local)expected=actual
   else{
    assert.equal(await page.locator('meta[name=application-version]').getAttribute('content'),version)
    assert.deepEqual(actual,expected)
    console.log(browser.browserType().name(),version,actual.roles,'roles,',actual.pieces,'kits,',actual.monsters,'figures,',actual.clips,'actions · all five model banks match the offline file')
   }
   assert.deepEqual(errors,[])
   await page.close()
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(String(e.stack||e).slice(0,720));process.exitCode=1})
