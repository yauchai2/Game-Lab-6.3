// Real DOM and canvas. Test saves never leave this disposable browser context.
const assert=require('node:assert/strict'),pw=require('playwright'),fs=require('node:fs')
const {pathToFileURL}=require('node:url'),path=require('node:path')
const local=name=>pathToFileURL(path.resolve(__dirname,name)).href
;(async()=>{
 const b=await(process.env.WK?pw.webkit.launch():pw.chromium.launch({channel:'chrome'}))
 try{
  const errors=[],p=await b.newPage({viewport:{width:1440,height:900}})
  p.on('pageerror',e=>errors.push(e.message))
  p.on('requestfailed',r=>errors.push(r.url().slice(0,100)))
  await p.addInitScript(()=>{const raf=requestAnimationFrame;window.requestAnimationFrame=f=>f.name==='loop'?0:raf(f)})
  await p.goto(process.env.URL||local('index.html'))
  if(await p.locator('#venture').count())await p.click('#venture')
  await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero&&!document.querySelector("#arrival")')
  const result=await p.evaluate(async()=>{
   const ids=Object.keys(db).sort(),sources=new Set()
   for(const id of ids){
    const im=images[id],src=stockArt(id)
    await im.decode()
    if(!im.naturalWidth||!im.naturalHeight||!itemAlpha[id]?.some(Boolean)||
     im.src!==(window.embedded?.[src]||new URL(src,location).href))throw Error('sprite '+id)
    sources.add(im.src)
   }
   prefs.audio=prefs.motion=false;profile.completed=31;start();openModal('backpack')
   let count=0
   const canvas=document.createElement('canvas'),c=canvas.getContext('2d')
   canvas.width=canvas.height=384
   const render=c.drawImage.bind(c)
   const near=(x,y)=>Math.abs(x-y)<.03
   const check=i=>{
    inventory=[i];Pouch.sync()
    const im=document.querySelector('#carry .worn'),grid=document.querySelector('#carry .stitches')
    const css=getComputedStyle(im),matrix=new DOMMatrix(css.transform),pose=itemPose(i)
    const unit=grid.getBoundingClientRect().width/6
    const m=mask(i),a=pose.angle*Math.PI/180
    const cx=m[0].length/2,cy=m.length/2
    const box=im.getBoundingClientRect(),g=grid.getBoundingClientRect()
    const dx=pose.x*Math.cos(a)-pose.y*Math.sin(a),dy=pose.x*Math.sin(a)+pose.y*Math.cos(a)
    if(im.src!==images[i.id].src||css.objectFit!=='contain'||!near(matrix.a,pose.scale*Math.cos(a))||
     !near(matrix.b,pose.scale*Math.sin(a))||!near(matrix.c,-matrix.b)||!near(matrix.d,matrix.a)||
     !near((box.x+box.width/2-g.x)/unit,cx+dx)||!near((box.y+box.height/2-g.y)/unit,cy+dy))
     throw Error('DOM '+i.id+'/'+i.r+' '+css.transform+' '+unit)
    const calls=[]
    c.drawImage=(image,x,y,w,h)=>{
     const tr=c.getTransform()
     if(image!==images[i.id]||!near(w/h,image.naturalWidth/image.naturalHeight))throw Error('aspect '+i.id)
     for(const u of [x,x+w])for(const v of [y,y+h]){
      const X=tr.a*u+tr.c*v+tr.e,Y=tr.b*u+tr.d*v+tr.f
      if(!i.skin&&(X<-.01||Y<-.01||X>cx*128+.01||Y>cy*128+.01))throw Error('bounds '+i.id+' '+X+' '+Y)
     }
     render(image,x,y,w,h)
     calls.push(image)
    }
    drawPiece(c,i,cx*64,cy*64,64)
    if(calls.length!==1)throw Error('canvas '+i.id)
   }
   for(const id of ids)for(let r=0;r<4;r++){check({...make(id,1,0),r});count++}
   for(const skin of Object.keys(variants))for(let r=0;r<4;r++)check({...variant(skin,1,0),r})
   for(const id of ['G09','W20','G12'])for(let r=0;r<4;r++){
    const outer={...make(id,1,0),r},shape=mask(outer)
    const y=shape.findIndex(row=>row.includes('0')),x=shape[y].indexOf('0')
    const inner=make('S01',outer.x+x,outer.y+y)
    inventory=[inner,outer];Pouch.sync()
    const target=id==='G12'?inner:outer
    const im=document.querySelector('#carry [data-uid="'+target.uid+'"]')
    const tr=new DOMMatrix(getComputedStyle(im).transform)
    if(at(inner.x,inner.y)!==inner||Math.hypot(tr.a,tr.b)>.62)throw Error('occupied hole '+id+'/'+r)
   }
   const button=document.createElement('button')
   button.style='position:fixed;top:0;left:0;width:80px;height:80px;padding:0;border:none'
   document.body.append(button)
   for(const id of ids){
    const im=icon(button,id)
    im.style='width:100%;height:100%;display:block'
    await im.decode()
    for(let r=0;r<4;r++){
     const i={id,r}
     im.style.transform='rotate('+90*r+'deg)'
     for(const [x,y] of [[0,0],[40,40],[72,20]]){
      const [u,v]=reserveAnchor({currentTarget:button,clientX:x,clientY:y},i)
      if(mask(i)[v]?.[u]!=='1')throw Error('reserve '+id)
     }
    }
    im.remove()
   }
   button.remove()
   return {ids,count,unique:sources.size,skins:Object.keys(variants).length}
  })
  assert.equal(result.ids.length,110);assert.equal(result.unique,110)
  assert.deepEqual(result.ids,fs.readdirSync(path.join(__dirname,'singles')).filter(s=>s.endsWith('.png')).map(s=>s.slice(0,-4)).sort())
  console.log('PASS sprites',result.unique,'rotations',result.count,'legacy skins',result.skins)
  await p.goto(local(process.env.GUIDE||'guide/index.html')+'#item/W24')
  const ids=await p.evaluate(async()=>{
   await Promise.all(Object.values(guideIcons).map(im=>im.decode()))
   for(const id of allItems){
    if(!renderItem(id).includes(guideIcons[id].src))throw Error(id)
   }
   return allItems.slice().sort()
  })
  assert.deepEqual(ids,result.ids)
  assert.deepEqual(errors,[])
  console.log('PASS codex',ids.length)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
