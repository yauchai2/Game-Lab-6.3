#!/usr/bin/env node
'use strict'
// Optional two-seat LAN host. Only the built game's allowlist is ever served.
// By default both HTTP and WS listen on loopback. --lan is an explicit choice
// to let devices on the same trusted private network open the game.
const http=require('node:http')
const net=require('node:net')
const os=require('node:os')
const fs=require('node:fs')
const path=require('node:path')
const {randomInt}=require('node:crypto')
const {WebSocketServer}=require('ws')
const makeQR=require('qrcode-generator')
const loop='127.0.0.1'
const privateIP=s=>net.isIPv4(s)&&/^(?:127\.|192\.168\.|10\.|172\.(?:1[6-9]|2\d|3[01])\.)/.test(s)
const types={html:'text/html; charset=UTF-8',txt:'text/plain; charset=UTF-8',jpg:'image/jpeg',png:'image/png',mp3:'audio/mpeg',
 mp4:'video/mp4',js:'text/javascript; charset=UTF-8',bin:'application/octet-stream',webp:'image/webp',woff2:'font/woff2'}
function makeServer(dir,{lan=false,rooms=true}={}){
 const root=fs.realpathSync(dir),assets=path.join(root,'assets')
 const index=fs.readFileSync(path.join(root,'index.html'),'utf8')
 const guest=fs.existsSync(path.join(root,'join.html'))?fs.readFileSync(path.join(root,'join.html'),'utf8'):null
 if(!index.includes('name="farbound-channel"'))throw Error('Build FARBOUND first')
 // Prefer physical interfaces to bridges or VPNs on multi-homed hosts.
 const physical=k=>/^(?:en|eth|wl|wi-fi)/i.test(k)
 const addresses=Object.entries(os.networkInterfaces()).sort(([a],[b])=>+physical(b)-physical(a))
  .flatMap(([,items])=>items).filter(a=>a&&!a.internal&&privateIP(a.address)).map(a=>a.address)
 function urlFor(req){
  const addr=req.headers.host.split(':')[0]
  const peer=lan&&(addr===loop||addr==='localhost')?addresses[0]||loop:addr
  return 'http://'+peer+':'+req.socket.localPort+'/'
 }
 const allowed=new Set([loop,'localhost',...(lan?addresses:[])])
 const files=new Set(['/licenses.txt'])
 for(const item of fs.readdirSync(assets,{withFileTypes:true})){
  if(item.isFile()&&/^[\w-]+\.[a-f0-9]{16}\.(?:jpg|png|js|bin|webp|woff2|mp3|mp4)$/.test(item.name))files.add('/assets/'+item.name)
 }
 function isLocal(req){
  const host=req.headers.host||''
  const [name,port]=host.split(':')
  return privateIP(req.socket.remoteAddress)&&allowed.has(name)&&port===String(req.socket.localPort)&&host===name+':'+port
 }
 const server=http.createServer((req,res)=>{
  if(!isLocal(req)||!['GET','HEAD'].includes(req.method))return res.writeHead(403).end()
  const file=req.url.split('?')[0]
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('Cross-Origin-Resource-Policy','same-origin')
  res.setHeader('X-Frame-Options','DENY')
  if(file==='/'||file==='/index.html'||guest&&file==='/join.html'){
   const endpoint=urlFor(req)
   const meta=rooms?'<meta name="farbound-lan" content="'+endpoint+'">':''
   res.writeHead(200,{'Content-Type':types.html,'Cache-Control':'no-store'})
   return res.end((file==='/join.html'?guest:index).replace('<head>','<head>'+meta))
  }
  if(!files.has(file))return res.writeHead(404).end()
  const target=path.join(root,file)
  if(!fs.existsSync(target)||target!==fs.realpathSync(target))return res.writeHead(404).end()
  const length=fs.statSync(target).size
  const ext=file.split('.').pop()
  const headers={'Content-Type':types[ext],'Content-Length':length,'Cache-Control':'public, max-age=3600'}
  // Native players probe a few bytes before requesting an MP3 or movie.
  // Keep seeks on the same origin, with the same allowlist as a full GET.
  if(ext==='mp3'||ext==='mp4'){
   headers['Accept-Ranges']='bytes'
   const range=req.method==='GET'&&req.headers.range?.match(/^bytes=(\d*)-(\d*)$/)
   if(range&&(range[1]||range[2])){
    const start=range[1]?Number(range[1]):Math.max(0,length-Number(range[2]))
    const end=range[1]&&range[2]?Math.min(length-1,Number(range[2])):length-1
    if(start>end)return res.writeHead(416,{'Content-Range':'bytes */'+length}).end()
    headers['Content-Length']=end-start+1
    headers['Content-Range']='bytes '+start+'-'+end+'/'+length
    res.writeHead(206,headers)
    return fs.createReadStream(target,{start,end}).on('error',()=>res.destroy()).pipe(res)
   }
  }
  res.writeHead(200,headers)
  if(req.method==='HEAD')return res.end()
  fs.createReadStream(target).on('error',()=>res.destroy()).pipe(res)
 })
 const wss=new WebSocketServer({noServer:true,maxPayload:256*1024,perMessageDeflate:false})
 const lobby=new Map(),counts=new Map()
 server.on('upgrade',(req,socket,head)=>{
  if(!rooms||req.url!=='/crew'||!isLocal(req)||req.headers.origin!=='http://'+req.headers.host||wss.clients.size>=16)return socket.destroy()
  const ip=socket.remoteAddress,n=counts.get(ip)||0
  if(n>=20)return socket.destroy()
  counts.set(ip,n+1)
  wss.handleUpgrade(req,socket,head,peer=>wss.emit('connection',peer,req))
 })
 const tick=setInterval(()=>{
  counts.clear()
  for(const p of wss.clients){
   if(!p.alive)p.terminate()
   else{p.alive=false;p.ping()}
  }
 },25000)
 tick.unref()
 const send=(s,msg)=>{if(s.readyState===1)s.send(JSON.stringify(msg))}
 wss.on('connection',(s,request)=>{
  s.alive=true
  let slot=null,now=Date.now(),rate=0
  const timeout=setTimeout(()=>s.close(1000),180000)
  const ready=()=>clearTimeout(timeout)
  s.on('pong',()=>s.alive=true)
  s.on('error',()=>s.terminate())
  s.on('close',()=>{
   ready()
   if(!slot)return
   if(slot.room)lobby.delete(slot.room)
   const other=slot.host===s?slot.guest:slot.host
   if(other?.readyState===1)other.close(1000)
  })
  s.on('message',(data,binary)=>{
   if(Date.now()-now>=1000){now=Date.now();rate=0}
   if(++rate>160)return s.close(1008)
   if(!slot){
    if(binary||data.length>96)return s.close(1008)
    let args
    try{args=JSON.parse(String(data))}catch{return s.close(1008)}
    if(!Array.isArray(args)||args.length!==2)return s.close(1008)
    const [cmd,val]=args
    if(cmd==='new'&&Number.isInteger(val)&&val>=0&&val<5){
     let room
     do room=String(randomInt(100000,1000000));while(lobby.has(room))
     slot={room,host:s,role:val,ready}
     // The fragment stays on the joining device. No external QR service
     // sees the address or number. Only the host receives this image.
     const qr=makeQR(0,'M')
     qr.addData(urlFor(request)+(guest?'join.html':'')+'#r'+room);qr.make()
     lobby.set(room,slot);send(s,['room',room,qr.createDataURL(5)]);return
    }
    if(cmd==='join'&&typeof val==='string'&&/^\d{6}$/.test(val)&&lobby.has(val)){
     slot=lobby.get(val)
     if(slot.host.readyState!==1)return s.close(1008)
     lobby.delete(val);slot.room=null
     slot.guest=s;slot.ready();ready()
     send(slot.host,['ready',slot.role]);send(s,['ready',slot.role])
     return
    }
    return s.close(1008)
   }
   const host=slot.host===s,peer=host?slot.guest:slot.host
   if(!peer||peer.readyState!==1)return
   if(binary){
    if(!host||data[0]!==255||data[1]!==216)return s.close(1008)
    if(peer.bufferedAmount<192*1024)peer.send(data,{binary:true})
   }else if(data.length<=384&&peer.bufferedAmount<384*1024)peer.send(data,{binary:false})
  })
 })
 return {server,async listen(port=8456){
  await new Promise((ok,bad)=>{
   server.once('error',bad)
   server.listen(port,lan?'0.0.0.0':loop,()=>{server.off('error',bad);ok()})
  })
  const n=server.address().port
  return [loop,...(lan?addresses:[])].map(host=>'http://'+host+':'+n+'/')
 },close(){
  clearInterval(tick)
  for(const p of wss.clients)p.terminate()
  wss.close();server.close();server.closeAllConnections()
 }}
}
if(require.main===module){
 const args=process.argv.slice(2),lan=args.includes('--lan'),root=args.find(s=>!s.startsWith('--'))||path.join(__dirname,'site')
 const lobby=makeServer(root,{lan})
 lobby.listen(Number(process.env.PORT||8456)).then(urls=>{
  console.log('FARBOUND  ·  '+(lan?'私人區網模式，只限可信任的網絡。':'本機模式'))
  for(const url of urls)console.log(url)
  console.log('按 Ctrl + C 關閉。')
 }).catch(e=>{console.error('無法啟動遊戲',e.code);lobby.close();process.exitCode=1})
}
module.exports={makeServer}
