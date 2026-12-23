'use strict'
// Rebuild the five in-game sprites and pixel hit masks using the same WebGL
// geometry as the player's pack. Artist originals are independent of this.
const fs=require('node:fs'),path=require('node:path'),pw=require('playwright'),sharp=require('sharp')
const here=p=>path.join(__dirname,p)
;(async()=>{
 const browser=await pw.chromium.launch({channel:'chrome'})
 try{
  const page=await browser.newPage()
  await page.setContent('<body></body>')
  for(const f of ['vendor/three.js','item-reliefs.js','item-models.js'])await page.addScriptTag({path:here(f)})
  const icons=await page.evaluate(()=>{
   const gl=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
   gl.setSize(512,512)
   const cam=new THREE.OrthographicCamera(-1.04,1.04,1.04,-1.04,.1,10),stage=ItemModels.studio()
   cam.position.z=4
   const out={}
   for(let i=1;i<=5;i++){
    const id='H0'+i,o=ItemModels.create(id)
    stage.add(o);o.rotation.set(.151,-.174,i===4?.117:0);gl.render(stage,cam)
    out[id]=gl.domElement.toDataURL().split(',')[1];stage.remove(o)
   }
   gl.dispose()
   return out
  })
  const target=here('common/item-alpha.js')
  const prev=fs.readFileSync(target,'utf8')
  const rows=JSON.parse(prev.slice(prev.indexOf('{')))
  for(const [id,png] of Object.entries(icons)){
   const file=here('singles/'+id+'.png')
   await sharp(Buffer.from(png,'base64')).trim({background:'#00000000',threshold:1}).resize(320,320,{fit:'inside'}).extend({top:4,bottom:4,left:4,right:4,background:'#00000000'}).png().toFile(file)
   const alpha=await sharp(file).resize(24,24,{fit:'fill'}).extractChannel(3).raw().toBuffer()
   rows[id]=Array.from({length:24},(_,y)=>alpha.subarray(y*24,y*24+24).reduce((v,a,x)=>v|(a>=28?1<<x:0),0))
  }
  fs.writeFileSync(target,prev.slice(0,prev.indexOf('{'))+JSON.stringify(rows).replaceAll('],"','],\n"')+'\n')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
