#!/usr/bin/env node
'use strict'
const http=require('node:http'),fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const {execFile}=require('node:child_process')
const {openStore,fail,fileRE}=require('./store.cjs')
const {root,library,game,hex}=require('./library.cjs')
const F=require('./shared.js')
const host='127.0.0.1',homeBase=path.join(os.homedir(),'Library/Application Support/FARBOUND')
const home=process.env.FARBOUND_STUDIO_HOME||path.join(homeBase,'Studio')
const masters=process.env.FARBOUND_STUDIO_WAV||path.join(homeBase,'Foley-Beta18/wav')
const scoreWav=process.env.FARBOUND_STUDIO_SCORE_WAV||path.join(homeBase,'Score-Beta18/wav')
const types={html:'text/html; charset=utf-8',css:'text/css; charset=utf-8',js:'text/javascript; charset=utf-8',png:'image/png',jpg:'image/jpeg',webp:'image/webp',svg:'image/svg+xml',woff2:'font/woff2',mp3:'audio/mpeg',wav:'audio/wav',mp4:'video/mp4'}
const staticNames=['index.html','studio.css','shared.js','ui.js','app.js','views.js','editor.js','actions.js','mark.svg','bridge.js']
const loopURL=port=>'http://'+host+':'+port
function startServer(dir=home){
 const lib=library(dir)
 // The WAV set is private and optional. Never offer a stale take after the
 // game ships a different recording under the same ID.
 const takeCache=new Map()
 function trackFiles(id){
  const music=id.startsWith('music-'),stem=music?id.slice(6):id,dir=music?scoreWav:masters
  return {wav:path.join(dir,stem+'.wav'),reference:path.resolve(dir,'../mp3',stem+'.mp3')}
 }
 function masterFor(id,build){
  if(!/^[a-z0-9-]+$/.test(id))return false
  const {wav,reference}=trackFiles(id)
  try{
   const pair=[id.startsWith('music-')?lib.recording(id,build):path.join(game,'foley',id+'.mp3'),reference]
   const stats=[wav,...pair].map(p=>fs.lstatSync(p))
   if(!stats.every(s=>s.isFile())||stats[1].size!==stats[2].size)return false
   const key=stats.map(s=>s.ino+'-'+s.size+'-'+s.ctimeMs).join('/')
   if(takeCache.get(id)?.key!==key){
    const same=fs.readFileSync(pair[0]).equals(fs.readFileSync(pair[1]))
    takeCache.set(id,{key,same})
   }
   return takeCache.get(id).same
  }catch{return false}
 }
 function availableMasters(){
  const ids=(dir,prefix)=>fs.existsSync(dir)?fs.readdirSync(dir).filter(f=>f.endsWith('.wav')).map(f=>prefix+f.slice(0,-4)):[]
  return [...ids(masters,''),...ids(scoreWav,'music-')].filter(id=>masterFor(id))
 }
 const store=openStore(dir,{reference:lib.reference})
 function serveFile(req,res,file,immutable=false){
  if(!fs.existsSync(file)||!fs.lstatSync(file).isFile())fail('找不到檔案',404)
  const bytes=fs.statSync(file).size
  res.setHeader('Content-Type',types[path.extname(file).slice(1)]||'application/octet-stream')
  if(immutable)res.setHeader('Cache-Control','private, max-age=31536000, immutable')
  res.setHeader('Accept-Ranges','bytes')
  const range=req.headers.range?.match(/^bytes=(\d*)-(\d*)$/)
  let start=0,end=bytes-1
  if(range){
   if(range[1]){start=Number(range[1]);if(range[2])end=Math.min(end,Number(range[2]))}
   else if(range[2])start=Math.max(0,bytes-Number(range[2]))
   if(start>end){res.writeHead(416,{'Content-Range':'bytes */'+bytes});res.end();return}
   res.statusCode=206
   res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+bytes)
  }
  res.setHeader('Content-Length',end-start+1)
  if(req.method==='HEAD')return res.end()
  const stream=fs.createReadStream(file,{start,end})
  stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy())
  stream.pipe(res)
 }
 const server=http.createServer(async(req,res)=>{
  const origin=loopURL(server.address().port)
  const json=(v,status=200)=>{
   res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(v))
  }
  try{
   res.setHeader('Cache-Control','no-store')
   res.setHeader('X-Content-Type-Options','nosniff')
   res.setHeader('X-Frame-Options','DENY')
   res.setHeader('Referrer-Policy','same-origin')
   res.setHeader('Cross-Origin-Resource-Policy','same-origin')
   if(req.headers.host!==new URL(origin).host||req.headers.origin&&req.headers.origin!==origin||
       req.headers['sec-fetch-site']==='cross-site'&&req.headers['sec-fetch-mode']!=='navigate')fail('只限本機 Studio',403)
   const u=new URL(req.url,origin),route=u.pathname
   if(!route.startsWith('/play/'))res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self'; font-src 'self' data:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
   if(req.method==='POST'){
    if(req.headers.origin!==origin||req.headers['x-studio']!=='1')fail('請在 Studio 內操作',403)
    const max=route==='/api/media'?6*1024*1024:route==='/api/merge'?180*1024*1024:512*1024
    if(+req.headers['content-length']>max)fail('檔案過大',413)
    let size=0
    const chunks=[]
    for await(const chunk of req){size+=chunk.length;if(size>max)fail('檔案過大',413);chunks.push(chunk)}
    const buf=Buffer.concat(chunks)
    if(route==='/api/media'){
     const sharp=require('../citadel/node_modules/sharp')
     const img=await Promise.resolve().then(()=>sharp(buf,{limitInputPixels:48000000}).metadata()).catch(()=>null)
     if(!img||!['png','webp','jpeg'].includes(img.format)||!(img.width*img.height<=48000000)||img.pages>1)fail('請選擇有效的靜態 PNG、JPEG 或 WebP 圖片。')
     return json({file:store.upload(buf)})
    }
    if(!req.headers['content-type']?.startsWith('application/json'))fail('請傳送 JSON',415)
    let data
    try{data=JSON.parse(buf)}catch{fail('資料格式不符')}
    if(!data||typeof data!=='object')fail('資料格式不符')
    if(route==='/api/note')return json(store.post(data))
    if(route==='/api/merge')return json(store.merge(data))
    if(route==='/api/refresh'){await lib.refresh(true);return json(lib.state)}
    fail('找不到此功能',404)
   }
   if(!['HEAD','GET'].includes(req.method))fail('無法執行此操作',405)
   if(route==='/api/state'){
    lib.refresh()
    return json({app:'FARBOUND Studio',...lib.state,project:root,inbox:path.resolve(dir),rev:store.read().rev,masters:availableMasters()})
   }
   if(route==='/api/notes')return json(store.read())
   if(route==='/api/backup'){
    res.setHeader('Content-Disposition','attachment; filename="FARBOUND-Studio-'+new Date().toISOString().slice(0,10)+'.json"')
    return json(store.backup())
   }
   if(route==='/api/markdown'){
    res.setHeader('Content-Type','text/markdown; charset=utf-8')
    res.setHeader('Content-Disposition','attachment; filename="FARBOUND-Notes.md"')
    return res.end(F.markdown(store.read().notes,lib.data))
   }
   const parts=route.slice(1).split('/'),[key,stamp,name]=parts
   if(key==='data'&&hex(stamp)&&parts.length===2)return json(lib.list(stamp))
   if(key==='maps'&&hex(stamp)&&parts.length===3&&/^[a-z0-9-]+\.webp$/.test(name))
    return serveFile(req,res,await lib.image(stamp,name.slice(0,-5)),true)
   if(key==='media'&&parts.length===2&&fileRE.test(stamp))return serveFile(req,res,path.join(dir,'media',stamp),true)
   if(key==='items'&&parts.length===2&&/^[A-Z]\d{2,4}\.png$/.test(stamp))return serveFile(req,res,path.join(game,'singles',stamp))
   if(key==='fx'&&parts.length===2&&/^[a-z0-9-]+\.(mp3|wav)$/.test(stamp)){
    const id=stamp.slice(0,-4),wav=stamp.endsWith('.wav'),build=u.searchParams.get('b')
    if(build&&!hex(build))fail('版本不正確',400)
    const mp3=id.startsWith('music-')?lib.recording(id,build):path.join(game,'foley',id+'.mp3')
    if(!fs.existsSync(mp3)||wav&&!masterFor(id,build))fail('未收錄此聲音',404)
    return serveFile(req,res,wav?trackFiles(id).wav:mp3)
   }
   if(route==='/travel.css')return serveFile(req,res,path.join(game,'vendor','interface.css'))
   if(key==='play'&&hex(stamp)){
    if(parts.length===3&&(!name||name==='index.html')){
     const folder=await lib.play(stamp)
     let html=fs.readFileSync(path.join(folder,'index.html'),'utf8')
     if(u.searchParams.has('sample')){
      // Load the private storage adapter before the title or any game code.
      // The sample source is local and fixed, parameters remain plain data.
      if(!html.includes('<head>')||!html.includes('name="farbound-channel" content="dev"'))fail('本機試玩版本已更新，請重新整理。',409)
      const sample=fs.readFileSync(path.join(__dirname,'sample.js'),'utf8')
      html=html.replace('<head>',()=>'<head><script>'+sample+'</script>')
     }
     res.setHeader('Content-Type',types.html)
     // Register F8 before the title's keyboard capture listener.
     return res.end(html.replace(/<body\b[^>]*>/i,open=>open+'<script src="/bridge.js"></script>'))
    }
    const root=path.join(lib.location(stamp),'preview')
    if(parts.length===3&&name==='join.html')return serveFile(req,res,path.join(root,name))
    if(parts.length===4&&name==='assets'&&/^[\w-]+\.[0-9a-f]{16}\.(?:js|bin|mp4|mp3|jpg|png|webp|woff2)$/.test(parts[3]))
     return serveFile(req,res,path.join(root,name,parts[3]),true)
   }
   if(route==='/'||parts.length===1&&staticNames.includes(key))return serveFile(req,res,path.join(__dirname,key||'index.html'))
   fail('找不到此頁',404)
  }catch(e){
   if(res.headersSent)return res.destroy()
   if(e.status===409&&req.url.startsWith('/play/')&&req.headers.accept?.includes('text/html')){
    res.writeHead(409,{'Content-Type':types.html})
    return res.end('<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>FARBOUND Studio</title><style>body{background:#fbf7eb;color:#183637;font:18px/1.6 system-ui;margin:18vh auto;padding:1rem;max-width:23em}a{color:#006963}</style><h2>試玩版本已更新</h2>請回到 Studio 等待同步完成，再開啟試玩。<p><a href="/">返回 Studio</a></p></html>')
   }
   if(!e.status)console.error('Studio ·',String(e.message).slice(0,180))
   json({error:e.status?e.message:'本機資料暫時無法使用，請檢查 Studio 終端。'},e.status||500)
  }
 })
 return {lib,store,server,listen:port=>new Promise((ok,no)=>{
  server.once('error',no)
  server.listen(port,host,()=>{server.removeListener('error',no);lib.refresh();ok(loopURL(server.address().port))})
 }),close:()=>{server.close();server.closeAllConnections()}}
}
if(require.main===module){
 const port=Number(process.env.FARBOUND_STUDIO_PORT||8118),app=startServer()
 const launch=async()=>{
  let url=loopURL(port)
  try{url=await app.listen(port)}catch(err){
   if(err.code!=='EADDRINUSE')throw err
   const state=await fetch(url+'/api/state',{signal:AbortSignal.timeout(2000)}).then(r=>r.json()).catch(()=>null)
   if(state?.app!=='FARBOUND Studio')throw Error('此連接埠正在使用，請指定另一個 FARBOUND_STUDIO_PORT。')
   if(state.project!==root||state.inbox!==path.resolve(home))throw Error('另一個 FARBOUND 工作區正在使用這個連接埠。請先確認該工作區。')
   console.log('Studio 已經開啟。')
  }
  console.log('FARBOUND Studio · '+url+'/')
  if(process.argv.includes('--open'))execFile('open',[url+'/'])
 }
 launch().catch(e=>{console.error(e.message);process.exitCode=1})
}
module.exports={startServer,home}
