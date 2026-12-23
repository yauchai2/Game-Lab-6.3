'use strict'
// Run a shipped kit on loopback with its own modules. Falling back to
// development dependencies can hide a package missing one of the modules.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const {createRequire}=require('node:module')
module.exports=(directory,options)=>{
 const site=fs.realpathSync(directory),source=path.join(__dirname,'lan.cjs')
 const launcher=process.env.KIT==='1'?path.resolve(site,'../lan.cjs'):source
 if(process.env.KIT==='1'){
  assert(fs.readFileSync(launcher).equals(fs.readFileSync(source)))
  const local=createRequire(launcher)
  for(const dep of ['qrcode-generator','ws']){
   const expected=path.join(path.dirname(launcher),'node_modules',dep)+path.sep
   assert(local.resolve(dep).startsWith(expected),'Unpacked dependency missing '+dep)
  }
 }
 return require(launcher).makeServer(site,{...options,lan:false})
}
