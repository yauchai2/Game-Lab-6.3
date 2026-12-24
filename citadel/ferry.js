'use strict'
// Direct co-op for static hosting. The browser negotiates a game-only video
// track and one ordered channel. No page capture, mic, camera or save upload.
const Ferry=window.Ferry=(()=>{
 const video=document.createElement('video')
 video.muted=true;video.playsInline=true;video.autoplay=true
 const lanURL=document.querySelector('meta[name=farbound-lan]')?.content
 const still=document.createElement('img')
 still.alt='隊伍戰場'
 const view=document.createElement('canvas')
 view.width=1280;view.height=720
 let brush=null,session=null,song=null
 const effects=['coin','win','forge','alert','snap','impact-crystal','impact-edge','impact-string','impact-guard','impact-weight','hurt','dash','guard','stagger','crash','topple','lose','socket','gateBell','plip','keepsake','postmark','rescue18','letter180','letter181','letter182','letter183','letter184','lettersHome','pulseAlert',
  'pinwheel','oven','orange','wake18',...[0,1,2,3,4].flatMap(i=>['pond'+i,'pond'+i+'!'])]
 // Keep the original indices stable for older guests. Extended cues are
 // validated by name against each device's own list, never as media URLs.
 const songs=['camp','battle','boss','clear','town','setback','homecoming','postwhale']
 const beds=['harbor','stream','falls']
 const knownCue=name=>typeof name==='string'&&Object.hasOwn(Foley.cues,name)&&!name.startsWith('cover-')
 const games=['wind','baker','tree','bell','pad']
 function cue(name){
  if(!session?.host||!open(session)||modal&&modal!=='homecoming')return
  const i=effects.indexOf(name)
  if(i===-1){
   if(!knownCue(name)||name==='hover'||name==='tap')return
   const next=session.effectNext??=Object.create(null),time=now()
   if(time<next[name])return
   next[name]=time+Foley.cues[name].gap
  }
  // A volley can produce dozens of hits. Limit that burst without muting
  // another player's town interaction, a rescue, or a victory on this tick.
  if(name.startsWith('impact-')||name==='coin'||name==='plip'||name==='snap'){
   const t=now()
   if(t-(session.effectAt??-Infinity)<65)return
   session.effectAt=t
  }
  send(session,['effect',i<0?name:i])
 }
 const supported=()=>typeof RTCPeerConnection==='function'&&typeof view.captureStream==='function'
 const open=s=>s===session&&!!s&&(s.lan?s.joined&&s.pipe.readyState===1:s.pipe?.readyState==='open')
 const now=()=>performance.now()
 function close(){
  const s=session
  if(!s)return
  session=null;song=null
  if(!s.host)mixSound()
  clearTimeout(s.timeout);clearTimeout(s.lost);clearInterval(s.timer)
  s.gather?.()
  s.pipe?.close()
  s.pc?.close()
  if(s.lan){
   still.removeAttribute('src')
   if(s.picture)URL.revokeObjectURL(s.picture)
  }
  for(const t of s.stream?.getTracks()||[])t.stop()
  video.pause();video.srcObject=null
  if(brush)brush.clearRect(0,0,view.width,view.height)
 }
 function fail(s,msg){
  if(session!==s)return
  close()
  s.hooks.ended(msg)
 }
 function send(s,data){
  // LAN images and control messages share one socket. A single in-flight
  // JPEG (up to 256 KiB above the 64 KiB frame threshold) must not drop
  // a one-shot cue. Bound the backlog like the relay. Other pipes carry
  // commands only and keep the smaller limit.
  if(!open(s)||s.pipe.bufferedAmount>=(s.lan&&s.host?384*1024:8192))return
  try{s.pipe.send(JSON.stringify(data))}catch{fail(s,'連線中斷')}
 }
 function mapActive(){
  return modal==='atlas'&&window.TownGuide?.active&&atHome()&&!document.hidden&&
   !trial&&!lab&&!StarStudio.active&&!document.querySelector('dialog[open]')
 }
 // Keep both actors inside a portrait viewport. Only a framing value
 // crosses the wire, never world coordinates. Pull back quickly when the
 // pair splits up and wait before tightening the view after they regroup.
 function fieldWidth(s){
  const w=world3D,state=w?.state,p=state?.partner
  if(!p||s.aspect>=1780||!(w.units>0))return 1778
  const edge=Math.max(Math.abs(state.x-w.x),Math.abs(p.x-w.x))
  const required=(edge+1.62)*w.units*2000/676
  const steps=atHome()?[448,641,826,1056,1380]:[585,778,1024,1310,1560]
  const size=steps.find(n=>n>=required)||1778
  if(!s.fit||size>s.fit){s.fit=size;s.until=now()+980}
  else if(size===s.fit)s.until=now()+980
  else if(now()>=s.until&&required<size*.93){s.fit=size;s.until=now()+980}
  return s.fit
 }
 function snapshot(s){
  if(modal==='homecoming')return s.aspect?['film']:['town']
  if(s.map&&mapActive())return s.chart||['pause']
  s.chart=null
  if(modal||lab||trial||StarStudio.active||document.querySelector('dialog[open]'))return ['pause']
  if(phase==='lose'||phase==='victory')return [phase]
  if(Duet.offering()){
   const choice=['pick',offers,Duet.pick,Duet.agreed]
   if(s.map)choice.push(run.borrow18?.at(-1)??-1)
   return choice
  }
  if(showingPanel()||phase==='blessing')return ['pack']
  const frame=[atHome()?'town':'play']
  if(s.aspect){
   frame.push(fieldWidth(s))
   if(atHome()){
    const actor=Duet.actor()
    frame.push(actor?games.indexOf(TownLife.closest(toMetres(actor))?.kind):-1)
   }
  }
  return frame
 }
 function pulse(s){
  if(!open(s))return
  if(now()-s.heard>16000)return fail(s,'隊友暫時離線')
  if(s.host){
   if(now()-s.heard>650)Duet.resetKeys()
   const scene=snapshot(s)
   send(s,['scene',...scene])
   // A single repaint can be dropped by a busy real-time encoder. Repeat
   // a newly composed still briefly without keeping the renderer awake.
   if(s.revisit&&scene[0]==='map'&&now()-s.frame>125){
    s.revisit--
    brush.drawImage(view,0,0)
    s.stream?.getVideoTracks()[0]?.requestFrame?.()
   }
   const {ch,role,quiet}=soundScene()
   const music=scene[0]==='pause'?-1:songs.indexOf(role)
   const levels=fieldLevels()
   send(s,['track',ch,music,wave,beds.map(id=>Math.round((levels[id]||0)*100)),quiet?1:0])
  }else send(s,['keys',s.bits,1,Math.round(1000*innerWidth/Math.max(1,innerHeight))])
 }
 function receive(s,text){
  if(!open(s)||typeof text!=='string'||text.length>256)return
  let data
  try{data=JSON.parse(text)}catch{return}
  if(!Array.isArray(data)||data.length>6)return
  const [kind,a,b,c,d,e]=data
  if(s.host){
   if(kind==='keys'&&Number.isInteger(a)&&a>=0&&a<128){
    s.heard=now()
    if(b===1){
     s.map=true
     // The receiver only supplies a bounded aspect ratio. It never
     // controls the host camera, render target dimensions or destination.
     if(Number.isInteger(c)&&c>0)s.aspect=Math.max(320,Math.min(3400,c))
    }else if(s.map==null)s.map=false
    if(!modal&&Duet.mode==='host'&&Duet.active()&&!document.hidden)Duet.read(a)
    else Duet.resetKeys()
   }
   if(kind==='mark'&&Number.isInteger(a)&&a>=0&&a<4&&!modal&&Duet.mode==='host')Duet.choose(a,true)
  }else if(kind==='effect'){
   if(Number.isInteger(a)&&effects[a])sound(effects[a])
   else if(knownCue(a))sound(a)
  }else if(kind==='track'&&Number.isInteger(a)&&a>=0&&a<5&&Number.isInteger(b)&&b>=-1&&b<songs.length){
   if(c!==undefined&&(!Number.isSafeInteger(c)||c<0))return
   if(d!==undefined&&(!Array.isArray(d)||d.length!==3||!d.every(n=>Number.isInteger(n)&&n>=0&&n<=100)))return
   if(e!==undefined&&e!==0&&e!==1)return
   if(song?.tag!==text){
    const role=songs[b]||(song?.ch===a?song.role:'camp')
    const levels=Object.fromEntries(beds.map((id,i)=>[id,(d?.[i]||0)/100]))
    song={tag:text,ch:a,role,token:c??0,quiet:b===-1||e===1,levels}
    mixSound()
   }
  }else if(kind==='scene'){
   if(!['town','play','victory','lose','pack','pause','pick','map','film'].includes(a))return
   if((a==='town'||a==='play')&&b!==undefined&&(!Number.isInteger(b)||b<400||b>1778))return
   if(a==='town'&&c!==undefined&&(!Number.isInteger(c)||c< -1||c>=games.length))return
   if(a==='map'&&(typeof b!=='string'||!/^[\u3400-\u9fff]{1,12}$/.test(b)||!Number.isInteger(c)||Math.abs(c)<100||Math.abs(c)>12000||
    ![d,e].every(n=>Number.isInteger(n)&&n>=0&&n<=1000)))return
   if(a==='pick'&&(!Array.isArray(b)||b.length!==4||b.some(id=>typeof id!=='string'||!Object.hasOwn(db,id))||
    ![c,d,e===undefined?-1:e].every(k=>Number.isInteger(k)&&k>=-1&&k<4)))return
   s.heard=now()
   if(s.last!==text){s.last=text;s.hooks.scene(a,b,c,d,e)}
  }
 }
 function bind(s,pipe){
  if(session!==s||pipe.label!=='FARBOUND-18'||s.pipe){pipe.close();return}
  s.pipe=pipe
  pipe.onmessage=e=>receive(s,e.data)
  pipe.onclose=()=>fail(s,'隊友已離開')
  pipe.onerror=()=>fail(s,'連線中斷')
  pipe.onopen=()=>{
   if(!open(s))return
   clearTimeout(s.timeout)
   s.heard=now()
   s.hooks.ready(s.host,s.role)
   if(!open(s))return
   s.timer=setInterval(()=>pulse(s),165)
   pulse(s)
  }
 }
 function room(host,role,hooks,id,issued){
  if(!lanURL)return
  close()
  const socket=new WebSocket(new URL('/crew',location.href.replace(/^http/,'ws')))
  const s=session={lan:true,host,role,hooks,pipe:socket,frame:-1000,bits:0,joined:false}
  socket.onopen=()=>socket.send(JSON.stringify(host?['new',jobs.indexOf(role)]:['join',id]))
  socket.onclose=()=>fail(s,s.joined?'隊友已離開':'房號無效或已過期')
  socket.onerror=()=>fail(s,'無法到達區網主機')
  socket.onmessage=async({data})=>{
   if(s!==session)return
   if(!s.joined){
    if(typeof data!=='string'||data.length>(host?8192:100))return
    let command,code,image
    try{[command,code,image]=JSON.parse(data)}catch{return}
    if(command==='room'&&host&&/^\d{6}$/.test(code)){
     return issued(code,typeof image==='string'&&/^data:image\/gif;base64,[a-zA-Z0-9+/=]+$/.test(image)?image:'')
    }
    if(command!=='ready'||!Number.isInteger(code)||!jobs[code])return
    s.role=jobs[code];s.joined=true;s.heard=now()
    if(host)brush??=view.getContext('2d',{alpha:false})
    hooks.ready(host,s.role)
    if(!open(s))return
    s.timer=setInterval(()=>pulse(s),165);pulse(s)
   }else if(typeof data==='string')receive(s,data)
   else if(!host&&data instanceof Blob&&data.size<=262144){
    const image=URL.createObjectURL(new Blob([data],{type:'image/jpeg'}))
    const old=s.picture
    s.picture=image
    still.src=image
    if(old)URL.revokeObjectURL(old)
   }
  }
 }
 function make(host,role,hooks,iceServers){
  if(!supported())throw Error('unsupported')
  close()
  view.width=1280;view.height=720
  const pc=new RTCPeerConnection({iceServers,bundlePolicy:'max-bundle'})
  const s=session={pc,host,role,hooks,frame:-1000,bits:0}
  s.timeout=setTimeout(()=>fail(s,'邀請已過期，請重新建立'),180000)
  pc.onconnectionstatechange=()=>{
   if(session!==s)return
   clearTimeout(s.lost)
   if(pc.connectionState==='failed')fail(s,'無法直連，請檢查兩部裝置的網絡')
   if(pc.connectionState==='disconnected')s.lost=setTimeout(()=>fail(s,'連線中斷'),6500)
  }
  if(host){
   brush??=view.getContext('2d',{alpha:false})
   brush.fillStyle='#113b31';brush.fillRect(0,0,view.width,view.height)
   s.stream=view.captureStream(30)
   const track=s.stream.getVideoTracks()[0]
   track.contentHint='motion'
   pc.addTransceiver(track,{direction:'sendonly',streams:[s.stream],sendEncodings:[{maxBitrate:5000000,maxFramerate:30}]})
   bind(s,pc.createDataChannel('FARBOUND-18'))
  }else{
   pc.ontrack=e=>{
    if(session!==s||e.track.kind!=='video')return
    video.srcObject=new MediaStream([e.track])
    video.play().catch(()=>{})
   }
   pc.ondatachannel=e=>bind(s,e.channel)
  }
  return s
 }
 function gathered(s){
  return new Promise(resolve=>{
   let id
   const done=()=>{
    clearTimeout(id);s.gather=null;s.pc.onicegatheringstatechange=null;resolve()
   }
   s.gather=done
   if(s.pc.iceGatheringState==='complete')return done()
   s.pc.onicegatheringstatechange=()=>{if(s.pc.iceGatheringState==='complete')done()}
   id=setTimeout(done,6500)
  })
 }
 async function encode(s,description){
  await s.pc.setLocalDescription(description)
  await gathered(s)
  if(session!==s)throw Error('closed')
  const sdp=s.pc.localDescription.sdp
  if(!/^a=candidate:/m.test(sdp))throw Error('network')
  const prefix='FB18'+(s.host?'H':'G')+jobs.indexOf(s.role)
  if(typeof CompressionStream!=='function')return prefix+'-'+btoa(sdp)
  const encoded=new Blob([sdp]).stream().pipeThrough(new CompressionStream('gzip'))
  const bytes=new Uint8Array(await new Response(encoded).arrayBuffer())
  return prefix+'.'+btoa(String.fromCharCode(...bytes))
 }
 async function decode(code,host){
  if(typeof code!=='string'||code.length>65536)throw Error('code')
  code=code.replace(/\s/g,'')
  if(!code.startsWith('FB18'+(host?'H':'G'))||!/^[0-4][.-]$/.test(code.slice(5,7)))throw Error('code')
  const role=jobs[Number(code[5])],raw=atob(code.slice(7))
  let sdp=raw
  if(code[6]==='.'){
   const bytes=Uint8Array.from(raw,c=>c.charCodeAt(0))
   const r=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader()
   const dec=new TextDecoder()
   sdp=''
   while(true){
    const {value,done}=await r.read()
    if(done)break
    if(sdp.length+value.length>49152){await r.cancel();throw Error('code')}
    sdp+=dec.decode(value,{stream:true})
   }
  }
  if(!sdp.startsWith('v=0')||!/^a=candidate:/m.test(sdp)||!/^m=video /m.test(sdp)||
   !/^m=application /m.test(sdp)||(sdp.match(/^m=/gm)||[]).length!==2||
   !/^a=sctp-port:/m.test(sdp)||(sdp.match(/^a=candidate:/gm)||[]).length>80)throw Error('code')
  return {role,description:{type:host?'offer':'answer',sdp}}
 }
 async function invite(role,hooks,ice=[]){
  const s=make(true,role,hooks,ice)
  return encode(s,await s.pc.createOffer())
 }
 async function answer(code,hooks,ice=[]){
  const s=make(false,null,hooks,ice)
  const {role,description}=await decode(code,true)
  if(session!==s)throw Error('closed')
  s.role=role
  await s.pc.setRemoteDescription(description)
  return encode(s,await s.pc.createAnswer())
 }
 async function accept(code){
  const s=session
  if(!s?.host)throw Error('closed')
  const {role,description}=await decode(code,false)
  if(s!==session||role!==s.role)throw Error('code')
  await s.pc.setRemoteDescription(description)
  clearTimeout(s.timeout)
  s.timeout=setTimeout(()=>fail(s,'直連逾時，請確認在同一網絡或設定中繼'),25000)
 }
 // Capture inside the render callback, before WebGL retires its drawing
 // buffer. Pause and menus keep the last public frame and a neutral caption.
 function prepare(s,t,map=false){
  if(s.encoding||s.lan&&s.pipe.bufferedAmount>=65536||t-s.frame<(map?91:s.lan?48:31))return false
  s.frame=t
  if(s.lan&&view.width!==960){view.width=960;view.height=540}
  return true
 }
 function paintMap(t,canvas,renderGuest){
  const s=session
  if(!s?.host||!open(s)||!mapActive()||canvas!==$('mountains')||canvas!==world3D.gl.domElement)return true
  if(s.map===false)return true
  if(!s.map||!prepare(s,t,true))return false
  s.revisit=s.lan?0:4
  const pin=renderGuest?.()||TownGuide.pin
  const ratio=renderGuest?s.aspect:Math.round(1000*canvas.width/canvas.height)
  // Transport a tall view on its side. Its longer axis keeps the
  // available encoder resolution. Old guest builds get an unturned copy.
  const turn=s.aspect&&ratio<935
  s.chart=['map',TownGuide.target,turn?-ratio:ratio,...(pin||[500,500])]
  brush.imageSmoothingQuality='high'
  if(turn){
   brush.save()
   brush.translate(0,view.height)
   brush.rotate(-Math.PI/2)
   brush.drawImage(canvas,0,0,view.height,view.width)
   brush.restore()
  }else brush.drawImage(canvas,0,0,view.width,view.height)
  brush.imageSmoothingQuality='low'
  transmit(s)
  return true
 }
 function paint(t){
  const s=session
  if(!s?.host||!open(s)||modal&&modal!=='homecoming'||trial||lab||showingPanel()||StarStudio.active||ended()||document.querySelector('dialog[open]')||!prepare(s,t))return
  s.revisit=0
  // The meters canvas follows the leader's portrait layout. Their private
  // touch controls would be distorted on a landscape viewer; both 3D rigs
  // and the partner's status are already on the undistorted field layer.
  brush.drawImage($('mountains'),0,0,view.width,view.height)
  if(atHome()&&modal!=='homecoming'){
   // Local signs, keyboard hints and character menus belong to 1P. The
   // guest gets the two rings and the action beside their own traveller.
   brush.save()
   brush.scale(view.width/1200,view.height/676)
   Duet.hud(brush)
   brush.restore()
  }else{
   brush.drawImage($('field'),0,0,view.width,view.height)
   if(modal!=='homecoming'&&!narrow)brush.drawImage($('meters'),0,0,view.width,view.height)
  }
  transmit(s)
 }
 function transmit(s){
  if(s.lan&&s.pipe.bufferedAmount<65536){
   s.encoding=true
   view.toBlob(blob=>{
    s.encoding=false
    if(blob&&blob.size<=262144&&open(s)&&s.pipe.bufferedAmount<65536)s.pipe.send(blob)
   },'image/jpeg',.72)
  }
 }
 function input(bits){
  const s=session
  if(!s||s.host||bits===s.bits)return
  s.bits=bits;send(s,['keys',bits])
 }
 function choose(j){if(session&&!session.host)send(session,['mark',j])}
 return {supported,video,room,lanURL,cue,get music(){return song},get display(){return session?.lan?still:video},invite,answer,accept,close,input,choose,paint,paintMap,get mapAspect(){return session?.host&&session.aspect||0},get online(){return open(session)}}
})()
