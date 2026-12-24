'use strict'
const path=require('node:path'),fs=require('node:fs'),crypto=require('node:crypto')
const {pathToFileURL}=require('node:url')
const {chromium}=require('../citadel/node_modules/playwright')
const extract=require('./extract.cjs')
const base=path.resolve(__dirname,'../citadel')
const stamp=value=>crypto.createHash('sha256').update(typeof value==='string'||Buffer.isBuffer(value)?value:JSON.stringify(value)).digest('hex').slice(0,16)

async function drawMap(info){
 const sheet=document.createElement('canvas')
 sheet.width=1600;sheet.height=1440
 if(info.id==='town'){
  const r=world3D.gl,model=TownModel.compile(world3D)
  const old=r.getSize(new THREE.Vector2()),pixelRatio=r.getPixelRatio()
  try{
   r.setPixelRatio(1);r.setSize(2304,1296,false)
   model.compose(16/9,0,false,1)
   model.draw(r,1.7)
   const [x,y]=model.ground(0,0),[u,v]=model.ground(1,1)
   return {image:r.domElement.toDataURL('image/webp',.957),bounds:[x,y,u-x,v-y]}
  }finally{model.dispose();r.setPixelRatio(pixelRatio);r.setSize(old.x,old.y,false)}
 }else if(info.id==='survey'){
  const art=await new Promise(resolve=>Windcross.art(Town.map,resolve))
  Windcross.draw(sheet.getContext('2d'),art,-1,[],null,false)
 }else{
  const route=terrainRoute(info.chapter,Dungeons.restore(info.chapter,{mode:info.mode,variant:info.variant}))
  const s=Atlas.survey(info.chapter,route)
  const art=Cartographer.base(s,islandDressing(Atlas).build(s),'travel',8)
  const mini=Atlas.plan(info.chapter,route)
  mini.zones=mini.zones.slice(0,route.size+1)
  Cartographer.map(sheet,mini,art,{labels:true,battles:true,cleared:-1})
 }
 return {image:sheet.toDataURL('image/webp',.935)}
}

async function create(output,only){
 fs.mkdirSync(output,{recursive:true,mode:0o700})
 const browser=await chromium.launch({channel:'chrome',args:['--disable-background-timer-throttling']})
 try{
  const p=await browser.newPage({viewport:{width:1536,height:864},deviceScaleFactor:1})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message.slice(0,160)))
  await p.route(/^https?:\/\//,route=>route.abort())
  await p.addInitScript(()=>{
   const raf=requestAnimationFrame
   window.requestAnimationFrame=f=>f.name==='loop'?0:raf(f)
  })
  await p.goto(pathToFileURL(path.join(base,'index.html')).href)
  await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&Town.map')
  if(!only||only==='*'||only==='survey')await p.addScriptTag({path:path.join(base,'windcross.js')})
  await p.evaluate(()=>document.fonts.ready)
  const result=await p.evaluate(extract)
  require("./labels.cjs")(result)
  const seen=new Set(),validFiles=new Map()
  const digestFile=key=>{
   if(!validFiles.has(key))validFiles.set(key,stamp(fs.readFileSync(path.join(base,key))))
   return validFiles.get(key)
  }
  for(const r of result.rows){
   if(seen.has(r.id))throw Error('Duplicate target '+r.id)
   seen.add(r.id)
   if(r.source&&!fs.existsSync(path.resolve(base,'..',r.source)))r.source=''
   if(r.icon&&!fs.existsSync(path.join(base,'singles',r.icon+'.png')))delete r.icon
   // Resolve the game's own bank so Studio auditions the exact same mix.
   // A map-only render does not need to export the music a second time.
   const music=r.id.startsWith('music:')
   if(music&&only)continue
   if(music){
    const url=await p.evaluate(id=>Score.source(id),r.id.slice(6))
    const bytes=/^score\/[a-z0-9-]+\.mp3$/.test(url)?fs.readFileSync(path.join(base,url)):
     url?.startsWith('data:audio/mpeg;base64,')?Buffer.from(url.split(',')[1],'base64'):null
    if(!bytes?.length)throw Error('Missing score '+r.id)
    r.recording=stamp(bytes)
    fs.writeFileSync(path.join(output,r.recording+'.mp3'),bytes,{mode:0o600})
   }
   const assets=music?[r.recording]:r.samples?.map(s=>digestFile('foley/'+s+'.mp3'))||[]
   if(r.icon)assets.push(digestFile('singles/'+r.icon+'.png'))
   r.signature=stamp({r,assets})
  }
  for(const m of result.maps){
   if(!/^[a-z0-9-]+$/.test(m.id)||seen.has(m.id))throw Error('Invalid map id')
   seen.add(m.id)
   if(only?only==='*'||only===m.id:m.chapter==null||(!m.mode&&!m.variant)){
    const {bounds,image}=await p.evaluate(drawMap,m)
    if(bounds)m.bounds=bounds.map(x=>+x.toFixed(5))
    const bytes=Buffer.from(image.split(',')[1],'base64')
    if(bytes.length<5000||bytes.subarray(8,12).toString()!=='WEBP')throw Error('Empty map '+m.id)
    fs.writeFileSync(path.join(output,m.id+'.webp'),bytes,{mode:0o600})
   }
   // Keep a meaningful coordinate signature. Weather and animation frames
   // are cosmetic. The ground, travel paths and drawing geometry are not.
   const files=m.id==='town'?['town-model','town-course','town-survey','city-map','town-projection']:
    m.id==='survey'?['town-survey','windcross','city-map']:['atlas','paths']
   m.signature=stamp({m,source:files.filter(f=>fs.existsSync(path.join(base,f+'.js'))).map(f=>digestFile(f+'.js'))})
  }
  if(errors.length)throw Error(errors[0])
  if(!only){
   fs.writeFileSync(path.join(output,'catalogue.json'),JSON.stringify(result),{mode:0o600})
   console.log(result.rows.length+' targets, '+result.maps.length+' maps')
  }
  return result
 }finally{await browser.close()}
}
module.exports={create,stamp}
if(require.main===module)create(process.argv[2],process.argv[3]).catch(e=>{console.error(e.stack?.slice(0,680));process.exitCode=1})
