// Run from citadel. Also produces the three inspection sheets when SHEETS is set.
const pw=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict')
;(async()=>{
 const b=await(process.env.WK?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  const p=await b.newPage(),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.setContent('<body></body>')
  for(const path of ['vendor/three.js','item-reliefs.js','item-models.js'])await p.addScriptTag({path})
  const ids=fs.readdirSync('singles').filter(n=>n.endsWith('.png')).map(n=>n.slice(0,-4)).sort()
  assert.equal(ids.length,115)
  for(const [name,turn] of [['front',-.184],['side',1.47],['back',2.87]]){
   const result=await p.evaluate(({turn,ids})=>{
    const gl=new THREE.WebGLRenderer({alpha:true,antialias:true})
    gl.setSize(172,172)
    const stage=ItemModels.studio(),cam=new THREE.OrthographicCamera(-1.04,1.04,1.04,-1.04,.1,9)
    cam.position.z=4
    const sheet=document.createElement('canvas')
    sheet.width=1720;sheet.height=200*Math.ceil(ids.length/10)
    const c=sheet.getContext('2d',{willReadFrequently:true})
    c.textAlign='center';c.font='bold 17px system-ui'
    const check=document.createElement('canvas')
    check.width=check.height=172
    const ctx=check.getContext('2d',{willReadFrequently:true})
    ids.forEach((id,i)=>{
     const m=ItemModels.create(id)
     if(!Object.values(m.geometry.attributes).every(a=>a.array.every(Number.isFinite))||
      !Number.isFinite(m.geometry.boundingSphere.radius))throw Error(id+' invalid mesh')
     stage.add(m);m.rotation.set(.115,turn,0)
     gl.render(stage,cam);stage.remove(m)
     const x=i%10*172,y=Math.floor(i/10)*200
     ctx.clearRect(0,0,172,172);ctx.drawImage(gl.domElement,0,0)
     const data=ctx.getImageData(0,0,172,172).data
     let filled=0
     for(let j=0;j<172*172;j++)if(data[j*4+3]){
      if(j<172||j>=171*172||j%172===0||j%172===171)throw Error(id+' clipped')
      filled++
     }
     if(filled<120)throw Error(id+' invisible')
     c.fillStyle='#173b38';c.fillRect(x,y,172,200)
     c.drawImage(check,x,y);c.fillStyle='#fff3d4';c.fillText(id,x+86,y+190)
    })
    gl.dispose();gl.forceContextLoss()
    return sheet.toDataURL().split(',')[1]
   },{turn,ids})
   if(process.env.SHEETS)fs.writeFileSync(process.env.SHEETS+'/'+name+'.png',Buffer.from(result,'base64'))
   console.log('PASS',name,ids.length)
  }
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
