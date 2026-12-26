'use strict'
// Use the launcher inside a freshly unpacked, locally built pair of kits.
// Browser checks must never inject a fault into a live player site.
const path=require('node:path'),fs=require('node:fs')
const assert=require('node:assert/strict')
const {spawn}=require('node:child_process')
const [dir,before]=process.argv.slice(2)
assert(dir,'Pass the folder containing both extracted kits and optionally the previous local Beta site.')
const root=fs.realpathSync(dir)
const desktop=path.join(root,'FARBOUND-Desktop','FARBOUND.html')
const site=path.join(root,'FARBOUND-LAN','site')
assert(fs.statSync(desktop).isFile())
process.env.KIT='1'
const serve=require('./kit-fixture.cjs')(site,{rooms:false})
const check=(name,args,opts={})=>new Promise((ok,no)=>{
 const env={...process.env,OFFLINE:desktop,WK:'',WEBKIT:'',MOBILE:'',INJECT:'',...opts}
 const child=spawn(process.execPath,[path.join(__dirname,name+'-check.cjs'),...args],{env,stdio:'inherit'})
 child.on('error',no)
 child.on('exit',(code,signal)=>{
  if(code===0)return ok()
  no(Error([name,env.WK?'WebKit':'Chrome',env.INJECT,signal||code].join(' ')))
 })
})
;(async()=>{
 const [url]=await serve.listen(0)
 try{
  assert.equal(new URL(url).hostname,'127.0.0.1')
  for(const WK of ['', '1'])await check('delivery',[url],{WK})
  for(const INJECT of ['', 'busy','once','partial','corrupt','offline','script','script-offline','art']){
   for(const WK of ['', '1']){
    console.log('Boot',WK?'WebKit':'Chrome',INJECT||'normal')
    await check('online',[url+'?slot=rookie'],{WK,MOBILE:WK,INJECT})
   }
  }
 }finally{await serve.close()}
 if(before)await check('portable-trip',[fs.realpathSync(before),root])
 console.log('PASS both unpacked kits, model parity and 18 boot checks'+(before?', both save slots in transit':''))
})().catch(e=>{console.error(e);process.exitCode=1})
