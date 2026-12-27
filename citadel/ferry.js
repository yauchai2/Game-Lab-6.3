'use strict'
// Direct co-op for static hosting. The browser negotiates a game-only video
// track and one ordered channel. No page capture, mic, camera or save upload.
const Ferry=window.Ferry=(()=>{
 const video=document.createElement('video')
 video.muted=true;video.playsInline=true;video.autoplay=true
 const lanURL=document.querySelector('meta[name=farbound-lan]')?.content
 const still=document.createElement('canvas')
 still.className='pairFrame';still.role='img';still.ariaLabel='隊伍戰場'
 still.width=still.height=0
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
 const supported=(host=true)=>typeof RTCPeerConnection==='function'&&(!host||typeof view.captureStream==='function')
 const open=s=>s===session&&!!s?.joined&&(s.lan?s.pipe.readyState===1:s.pipe?.readyState==='open')
 const now=()=>performance.now()
 // A peer may still be sending a key release or a sound when we leave.
 // Tell it to stop before dropping the transport. Game state and tracks
 // are released immediately. Only the retiring channel gets this grace.
 const leave='["leave"]'
 function retire({pipe,pc}){
  let done=false
  function finish(){
   if(done)return
   done=true;clearTimeout(limit)
   pipe.onclose=pipe.onerror=null
   pipe.close();pc.close()
  }
  const limit=setTimeout(finish,800)
  pipe.onmessage=pipe.onopen=null
  pipe.onclose=pipe.onerror=finish
  try{pipe.send(leave)}catch{finish()}
 }
 function close(notify=true){
  const s=session
  if(!s)return
  session=null;song=null
  if(!s.host)mixSound()
  clearTimeout(s.timeout);clearTimeout(s.lost);clearTimeout(s.advice);clearInterval(s.timer)
  s.gather?.();s.probe?.();s.bus?.close()
  s.invite=s.ticket=null
  if(notify&&s.joined&&!s.lan&&!s.lost&&s.pipe?.readyState==='open')retire(s)
  else{s.pipe?.close();s.pc?.close()}
  clearChart(s)
  if(s.decoder){
   s.decoder.onload=s.decoder.onerror=null
   s.decoder.removeAttribute('src')
   if(s.picture)URL.revokeObjectURL(s.picture)
   s.nextFrame=s.picture=null
   still.width=still.height=0
  }
  for(const stream of [s.stream,s.replacement])for(const t of stream?.getTracks()||[])t.stop()
  s.replacement=null
  video.pause();video.srcObject=null
  if(brush)brush.clearRect(0,0,view.width,view.height)
 }
 function fail(s,msg){
  if(session!==s)return
  close(false)
  s.hooks.ended(msg,!s.joined)
 }
 function send(s,data){
  // LAN images and control messages share one socket. A single in-flight
  // JPEG (up to 256 KiB above the 64 KiB frame threshold) must not drop
  // a one-shot cue. Bound the backlog like the relay. Direct channels
  // normally carry only commands. Keep their headroom small.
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
  // A crab's warnings can start at either pier, even before the players
  // separate. Frame both edges when entering the harbour, not after a dash.
  if(state.port19&&window.Tide?.arena()){
   const half=Tide.limits()[0]+1.22+Math.abs(w.x-Tide.arena().x/METRE)
   return bound(Math.ceil(half*w.units*2000/676),400,1778)
  }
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
  if(document.hidden&&!s.lan)return ['pause']
  if(modal==='homecoming')return s.aspect?['film']:['town']
  if(s.map&&mapActive())return s.chart||['pause']
  s.chart=s.checked=null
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
 // After a short interruption the control channel may recover several
 // seconds before the encoder gets a usable key frame through. A still
 // map will never paint itself again. Re-submit its public pixels a few
 // times with backoff, without redrawing the 3D scene or running forever.
 const mapRetries=[125,280,445,610,810,1060,1360,1700,2100,2550,3100,3750,4500,5400]
 // After a blackout, some video decoders stay on the last town frame
 // even when the map caption and input are flowing. Compare 24 pixels
 // once per *stationary* view, using the same public canvas as the track.
 // A healthy pair needs no extra image. A mismatched peer can ask for
 // one bounded JPEG on the reliable channel. Never read the leader's UI.
 const mapLimit=60*1024
 function swatch(s,source){
  if(source===video&&(!video.videoWidth||video.readyState<2))return ''
  if(!s.patch){
   const c=document.createElement('canvas')
   c.width=6;c.height=4
   s.patch=c.getContext('2d',{willReadFrequently:true})
   s.patch.imageSmoothingQuality='high'
  }
  s.patch.drawImage(source,0,0,6,4)
  return String.fromCharCode(...s.patch.getImageData(0,0,6,4).data)
 }
 function checkChart(s){
  if(!s.mapCopies||s.lan||s.checked===s.chart||now()-s.frame<1100)return
  if(s.pipe.bufferedAmount>=8192)return
  s.checked=s.chart
  s.copyId=(s.copyId||0)+1
  try{send(s,['proof',s.copyId,btoa(swatch(s,view))])}catch{}
 }
 function inspectChart(s,n,colours){
  if(!s.onChart||s.lan||!Number.isInteger(n)||n<1||n>4294967295||
     typeof colours!=='string'||colours.length!==128||s.proof===n)return
  let expected,seen
  try{expected=atob(colours);seen=swatch(s,video)}catch{return}
  if(expected.length!==96)return
  s.proof=n;s.request=null
  let d=0
  for(let i=0;i<seen.length;i++)d+=Math.abs(expected.charCodeAt(i)-seen.charCodeAt(i))
  if(seen&&d<=12*72)return
  s.request=n
  send(s,['copy',n])
 }
 async function copyChart(s,n){
  if(!s.mapCopies||s.lan||!s.chart||s.chart!==s.checked||n!==s.copyId||s.sent===n||!mapActive())return
  s.sent=n
  const chart=s.chart
  const c=document.createElement('canvas')
  c.width=960;c.height=540
  c.getContext('2d',{alpha:false}).drawImage(view,0,0,960,540)
  const limit=Math.min(mapLimit,s.pc.sctp?.maxMessageSize||mapLimit)
  for(const quality of [.56,.34,.18]){
   const jpeg=await new Promise(resolve=>c.toBlob(resolve,'image/jpeg',quality))
   if(!jpeg||!open(s)||s.chart!==chart)return
   if(jpeg.size+4>limit)continue
   const bytes=new Uint8Array(jpeg.size+4)
   new DataView(bytes.buffer).setUint32(0,n)
   bytes.set(new Uint8Array(await jpeg.arrayBuffer()),4)
   if(open(s)&&s.chart===chart&&mapActive()&&s.pipe.bufferedAmount<8192)s.pipe.send(bytes.buffer)
   return
  }
 }
 function takeChart(s,data){
  if(s.lan||s.host||!s.onChart||!s.request||s.picture||data.byteLength<16||data.byteLength>mapLimit)return
  const v=new DataView(data)
  if(v.getUint32(0)!==s.request||v.getUint16(4)!==0xffd8)return
  s.request=null
  receiveFrame(s,new Blob([data.slice(4)],{type:'image/jpeg'}),s.proof)
 }
 function clearChart(s,active=false){
  s.onChart=active;s.request=null;s.proof=null
  if(s.paper){s.paper=false;still.remove()}
 }
 function pulse(s){
  if(!open(s)){
   if(session===s&&s.joined)fail(s,'連線中斷')
   return
  }
  if(now()-s.heard>16000)return fail(s,'隊友暫時離線')
  if(s.host){
   if(now()-s.heard>650)Duet.resetKeys()
   const scene=snapshot(s)
   send(s,['scene',...scene])
   if(scene[0]==='map')checkChart(s)
   if(scene[0]==='map'&&now()-s.frame>=mapRetries[s.revisit]){
    s.revisit++
    brush.drawImage(view,0,0)
    s.stream?.getVideoTracks()[0]?.requestFrame?.()
   }
   const {ch,role,quiet}=soundScene()
   const music=scene[0]==='pause'?-1:songs.indexOf(role)
   const levels=fieldLevels()
   send(s,['track',ch,music,wave,beds.map(id=>Math.round((levels[id]||0)*100)),quiet?1:0])
  }else send(s,['keys',s.bits,1,Math.round(1000*innerWidth/Math.max(1,innerHeight)),1])
 }
 // A frozen page may wake up with a heartbeat already overdue. Release
 // input immediately and give the other end a chance to send a fresh
 // heartbeat before declaring the existing channel dead.
 document.addEventListener('visibilitychange',()=>{
  const s=session
  if(!s?.joined)return
  if(s.host)Duet.resetKeys()
  else input(0)
  if(!document.hidden&&s.slept)s.heard=now()
  s.slept=document.hidden;s.expect=null
 })
 // Opening the control channel does not guarantee that a video frame
 // arrived. Only count live, visible play. Menus, sleep and missing
 // heartbeats have their own lifetimes. A legacy peer ignores the request.
 function firstFrame(s,scene){
  if(s.lan||s.playing)return
  if(video.srcObject&&video.videoWidth&&video.readyState>=2&&!video.paused){
   s.playing=true;return
  }
  const t=now()
  if(document.hidden||s.lost||scene!=='town'&&scene!=='play'){s.expect=null;return}
  if(s.expect!=null)s.wait=(s.wait||0)+Math.min(330,t-s.expect)
  s.expect=t
  if(s.wait>14000)return fail(s,'未收到隊長畫面，請重新加入')
  if(s.wait>2600&&!s.requested){
   s.requested=true
   if(video.srcObject)video.play().catch(()=>{})
   send(s,['picture'])
  }
 }
 // Retry the game-only video track once. The negotiated connection, input,
 // character and save all stay in place. Never capture the browser window.
 async function refreshVideo(s){
  if(s.renewed||s.lan||!s.sender?.replaceTrack)return
  s.renewed=true
  const old=s.stream
  try{
   const stream=s.replacement=view.captureStream(30)
   const track=stream.getVideoTracks()[0]
   track.contentHint='motion'
   await s.sender.replaceTrack(track)
   if(!open(s))return
   s.stream=stream;s.replacement=null
   for(const t of old.getTracks())t.stop()
   track.requestFrame?.()
  }catch{ /* The original may still start playing on a slow link. */ }
  finally{
   for(const t of s.replacement?.getTracks()||[])t.stop()
   s.replacement=null
  }
 }
 function receive(s,text){
  if(!open(s))return
  if(typeof text!=='string'){
   if(text instanceof ArrayBuffer)takeChart(s,text)
   return
  }
  if(text.length>256)return
  if(!s.lan&&text===leave)return fail(s,'隊友已離開')
  let data
  try{data=JSON.parse(text)}catch{return}
  if(!Array.isArray(data)||data.length>6)return
  const [kind,a,b,c,d,e]=data
  if(s.host){
   if(kind==='copy'&&data.length===2){copyChart(s,a).catch(()=>{});return}
   if(kind==='picture'&&data.length===1)return refreshVideo(s)
   if(kind==='keys'&&Number.isInteger(a)&&a>=0&&a<128){
    s.heard=now()
    if(b===1){
     s.map=true;s.mapCopies=d===1
     // The receiver only supplies a bounded aspect ratio. It never
     // controls the host camera, render target dimensions or destination.
     if(Number.isInteger(c)&&c>0)s.aspect=Math.max(320,Math.min(3400,c))
    }else if(s.map==null)s.map=false
    if(!modal&&Duet.mode==='host'&&Duet.active()&&!document.hidden)Duet.read(a)
    else Duet.resetKeys()
   }
   if(kind==='mark'&&Number.isInteger(a)&&a>=0&&a<4&&!modal&&Duet.mode==='host')Duet.choose(a,true)
  }else if(kind==='proof'){
   inspectChart(s,a,b)
  }else if(kind==='pan'&&s.onChart&&Number.isInteger(a)&&s.proof===a){
   clearChart(s,true)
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
   firstFrame(s,a)
   if(!open(s))return
   if(s.last!==text){
    clearChart(s,a==='map')
    s.last=text;s.hooks.scene(a,b,c,d,e)
   }
  }
 }
 // There are three different clocks here: creating an invitation, waiting
 // for a human to copy it, and checking a path after accepting the reply.
 // Only a live session may arm a clock or promote a channel to gameplay.
 function arm(s,ms,reason){
  clearTimeout(s.timeout)
  if(session===s&&!s.joined)s.timeout=setTimeout(()=>fail(s,reason),ms)
 }
 function start(s){
  if(session!==s||s.joined)return
  clearTimeout(s.timeout);clearTimeout(s.advice);clearTimeout(s.lost);s.lost=null
  s.bus?.close();s.bus=s.invite=s.ticket=null
  s.joined=true;s.heard=now()
  s.hooks.ready(s.host,s.role)
  if(!open(s))return
  s.timer=setInterval(()=>pulse(s),165)
  pulse(s)
 }
 function bind(s,pipe){
  if(session!==s||pipe.label!=='FARBOUND-18'||s.pipe){pipe.close();return}
  s.pipe=pipe
  pipe.binaryType='arraybuffer'
  pipe.onmessage=e=>receive(s,e.data)
  pipe.onclose=()=>fail(s,'隊友已離開')
  pipe.onerror=()=>fail(s,'連線中斷')
  pipe.onopen=()=>{if(pipe.readyState==='open')start(s)}
  // Some browsers have already opened an incoming channel by datachannel.
  if(pipe.readyState==='open')pipe.onopen()
 }
 function receiveFrame(s,data,copy=0){
  if(typeof data==='string')return receive(s,data)
  if(!open(s)||s.host||!(data instanceof Blob)||data.size>262144)return
  // WebKit can leave a changing <img> without a drawable frame while it
  // loads the next URL. Decode off-screen and only present completed JPEGs.
  // Under load keep a single pending frame, always the newest (maps can
  // arrive just once). A late callback from an old room cannot repaint it.
  if(s.picture){s.nextFrame=data;return}
  const decoder=s.decoder??=new Image()
  const image=s.picture=URL.createObjectURL(new Blob([data],{type:'image/jpeg'}))
  decoder.onload=decoder.onerror=e=>{
   if(s.picture!==image)return
   URL.revokeObjectURL(image);s.picture=null
   if(!open(s))return
   if(copy&&(!s.onChart||s.proof!==copy))return
   if(e.type==='load'&&decoder.naturalWidth===960&&decoder.naturalHeight===540){
    if(!still.width){still.width=960;still.height=540}
    const ctx=s.context??=still.getContext('2d',{alpha:false})
    ctx.drawImage(decoder,0,0)
    if(copy){s.paper=true;video.after(still)}
    s.pictures=(s.pictures||0)+1
   }
   const last=s.nextFrame
   if(last){s.nextFrame=null;receiveFrame(s,last)}
  }
  decoder.src=image
 }
 function room(host,role,hooks,id,issued){
  if(!lanURL)return
  close()
  const socket=new WebSocket(new URL('/crew',location.href.replace(/^http/,'ws')))
  const s=session={lan:true,host,role,hooks,pipe:socket,frame:-1000,bits:0,joined:false}
  arm(s,9500,'未能連上區網主機')
  socket.onopen=()=>{
   if(s===session)socket.send(JSON.stringify(host?['new',jobs.indexOf(role)]:['join',id]))
  }
  socket.onclose=()=>fail(s,s.joined?'隊友已離開':'房號無效或已過期')
  socket.onerror=()=>fail(s,'無法到達區網主機')
  socket.onmessage=async({data})=>{
   if(s!==session)return
   if(!s.joined){
    if(typeof data!=='string'||data.length>(host?8192:100))return
    let command,code,image
    try{[command,code,image]=JSON.parse(data)}catch{return}
    if(command==='room'&&host&&/^\d{6}$/.test(code)){
     arm(s,180000,'房號已過期，請重新建立')
     return issued(code,typeof image==='string'&&/^data:image\/gif;base64,[a-zA-Z0-9+/=]+$/.test(image)?image:'')
    }
    if(command!=='ready'||!Number.isInteger(code)||!jobs[code])return
    s.role=jobs[code]
    if(host)brush??=view.getContext('2d',{alpha:false})
    start(s)
   }else receiveFrame(s,data)
  }
 }
 // A portrait receiver sees the centre of the landscape stream. At the
 // default start-up resolution that can mean fewer than 100 pixels across
 // the town. Keep fine detail here, but favour motion during combat.
 // This optional hint must never hold up the invitation or the controls.
 async function videoDetail(s,wanted){
  if(!s.sender||s.lan||s.detail===wanted)return
  s.detail=wanted
  if(s.updating)return
  s.updating=true
  try{
   do{
    wanted=s.detail
    const params=s.sender.getParameters()
    params.degradationPreference=wanted?'maintain-resolution':'maintain-framerate'
    await s.sender.setParameters(params)
   }while(session===s&&!s.lan&&s.detail!==wanted)
  }catch{ /* Older encoders keep adapting on their own. */ }
  finally{s.updating=false}
 }
 // In WebKit-to-Chrome tests HEVC could deliver RTP but no decodable
 // picture, even after a track refresh. Keep the browser's native order,
 // profiles, retransmission and repair codecs for all other formats. The
 // answer path matters when an invitation comes from an older build.
 function compatibleVideo(transceiver,rtp){
  if(!transceiver?.setCodecPreferences)return
  try{
   const codecs=rtp?.getCapabilities?.('video')?.codecs
   if(!codecs?.some(c=>/^video\/(VP8|H264)$/i.test(c.mimeType)))return
   const live=codecs.filter(c=>!/^video\/(H\.?265|HEVC)$/i.test(c.mimeType))
   if(live.length!==codecs.length)transceiver.setCodecPreferences(live)
  }catch{ /* Some engines expose the method but require defaults. */ }
 }
 function make(host,role,hooks,iceServers){
  if(!supported(host))throw Error('unsupported')
  close()
  view.width=1280;view.height=720
  const relay=iceServers.some(i=>/^turns?:/i.test(i.urls))
  let pc
  try{pc=new RTCPeerConnection({iceServers,bundlePolicy:'max-bundle',iceTransportPolicy:relay?'relay':'all'})}
  catch{throw Error(iceServers.length?'server':'unsupported')}
  const s=session={pc,host,role,hooks,relay,assisted:iceServers.length>0,frame:-1000,bits:0}
  arm(s,15000,'未能建立連線，請重試')
  const change=()=>{
   if(session!==s||s.pc!==pc)return
   const state=pc.connectionState,ice=pc.iceConnectionState
   if(state==='failed'||ice==='failed'||state==='closed'||ice==='closed'){
    fail(s,s.joined?'連線中斷':s.relay?'中繼未能連線':'未能直連')
   }else if(state==='disconnected'||ice==='disconnected'){
    if(s.lost)return
    if(s.joined&&s.host)Duet.resetKeys()
    s.lost=setTimeout(()=>fail(s,'連線中斷'),9000)
   }else{
    clearTimeout(s.lost);s.lost=null
   }
  }
  pc.onconnectionstatechange=pc.oniceconnectionstatechange=change
  try{
   if(host){
    brush??=view.getContext('2d',{alpha:false})
    brush.fillStyle='#113b31';brush.fillRect(0,0,view.width,view.height)
    s.stream=view.captureStream(30)
    const track=s.stream.getVideoTracks()[0]
    track.contentHint='motion'
    const transceiver=pc.addTransceiver(track,{direction:'sendonly',streams:[s.stream],sendEncodings:[{maxBitrate:5000000,maxFramerate:30}]})
    compatibleVideo(transceiver,window.RTCRtpSender)
    s.sender=transceiver?.sender
    if(s.sender)videoDetail(s,atHome())
    bind(s,pc.createDataChannel('FARBOUND-18'))
   }else{
    pc.ontrack=e=>{
     if(session!==s||s.pc!==pc||e.track.kind!=='video')return
     video.srcObject=new MediaStream([e.track])
     video.play().catch(()=>{})
    }
    pc.ondatachannel=e=>{if(s.pc===pc)bind(s,e.channel);else e.channel.close()}
   }
  }catch{
   if(s===session)close()
   throw Error('unsupported')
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
  if(session!==s)throw Error('closed')
  await s.pc.setLocalDescription(description)
  if(session!==s)throw Error('closed')
  await gathered(s)
  if(session!==s)throw Error('closed')
  let sdp=s.pc.localDescription.sdp
  if(s.relay&&!/^a=candidate:.* typ relay\b/m.test(sdp))throw Error('relay')
  if(!/^a=candidate:/m.test(sdp))throw Error('network')
  // Correlate a reply with the invitation even when the same character
  // was picked twice. Only the exchanged copy carries this optional SDP
  // extension. Old peers ignore it. Never change a network candidate.
  if(s.host){
   const id=crypto.getRandomValues(new Uint8Array(12))
   s.ticket=Array.from(id,k=>k.toString(16).padStart(2,'0')).join('')
  }
  if(s.ticket)sdp=sdp.replace(/^m=/m,'a=x-farbound-id:'+s.ticket+'\r\nm=')
  const prefix='FB18'+(s.host?'H':'G')+jobs.indexOf(s.role)
  let text
  if(typeof CompressionStream!=='function')text=prefix+'-'+btoa(sdp)
  else{
   const encoded=new Blob([sdp]).stream().pipeThrough(new CompressionStream('gzip'))
   const bytes=new Uint8Array(await new Response(encoded).arrayBuffer())
   text=prefix+'.'+btoa(String.fromCharCode(...bytes))
  }
  if(session!==s)throw Error('closed')
  s.expires=now()+180000
  arm(s,180000,'邀請已過期，請重新建立')
  s.hostOnly=!/^a=candidate:.* typ (?:relay|srflx)\b/m.test(sdp)
  if(s.host)s.invite=text
  return text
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
  const ticket=sdp.match(/^a=x-farbound-id:([a-f0-9]{24})\r?$/m)?.[1]
  if(ticket)sdp=sdp.replace(/^a=x-farbound-id:[a-f0-9]{24}\r?\n/m,'')
  if(/^a=x-farbound-id:/m.test(sdp))throw Error('code')
  return {role,ticket,description:{type:host?'offer':'answer',sdp}}
 }
 // Two *windows of the same browser profile* may be isolated from UDP.
 // The two private codes still need to be exchanged and accepted as usual.
 // A different device/profile cannot see this channel and stays on WebRTC.
 // Never advertise a lobby, post a code, or persist either description.
 async function neighbour(s,invite,answer){
  if(!window.isSecureContext||typeof BroadcastChannel!=='function'||!window.crypto?.subtle||s.assisted)return false
  try{
   const bytes=new TextEncoder().encode((invite+'\n'+answer).replace(/\s/g,''))
   const tag=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))
   if(session!==s||s.joined)return false
   const bus=s.bus=new BroadcastChannel('FB-pair-'+btoa(String.fromCharCode(...tag)))
   if(!s.host){
    bus.onmessage=e=>{
     if(e.data==='here'&&s===session&&s.bus===bus)bus.postMessage('yes')
     if(e.data==='start'&&s===session&&s.bus===bus)nearby(s,bus)
    }
    return false
   }
   // Probe before applying the RTC answer so both transports cannot win.
   return await new Promise(resolve=>{
    const done=ok=>{
     clearTimeout(timer);s.probe=null;bus.onmessage=null
     if(!ok){bus.close();s.bus=null}
     resolve(ok)
    }
    const timer=setTimeout(()=>done(false),160)
    s.probe=()=>done(false)
    bus.onmessage=e=>{
     if(e.data!=='yes'||s!==session)return
     bus.postMessage('start');done(true);nearby(s,bus)
    }
    bus.postMessage('here')
   })
  }catch{return false}
 }
 function nearby(s,bus){
  const pc=s.pc
  s.pc=null;s.lan=true
  if(s.pipe)s.pipe.onopen=s.pipe.onmessage=s.pipe.onclose=s.pipe.onerror=null
  pc.close()
  for(const t of s.stream?.getTracks()||[])t.stop()
  video.pause();video.srcObject=null
  // As in a Wi-Fi room, send only the composed play field. At most one
  // image may be waiting in the other window; input has its own budget.
  s.pipe={readyState:1,bufferedAmount:0,
   send(data){
    bus.postMessage(data)
    if(typeof data!=='string')this.bufferedAmount=65536
   },
   close(){this.readyState=3;bus.postMessage('gone');bus.close()}
  }
  bus.onmessage=e=>{
   if(s!==session||!s.joined)return
   if(e.data==='gone')return fail(s,'隊友已離開')
   if(e.data==='seen'){s.pipe.bufferedAmount=0;return}
   receiveFrame(s,e.data)
   if(s===session&&e.data instanceof Blob)bus.postMessage('seen')
  }
  // The adapter owns the bus after promotion, including normal departure.
  s.bus=null
  start(s)
 }
 async function invite(role,hooks,ice=[]){
  const s=make(true,role,hooks,ice)
  try{return await encode(s,await s.pc.createOffer())}
  catch(err){if(s===session)close();throw err}
 }
 async function answer(code,hooks,ice=[]){
  // Invalid pasted text must not leave a timed connection behind.
  const {role,description,ticket}=await decode(code,true)
  if(hooks.current&&!hooks.current())throw Error('closed')
  const s=make(false,role,hooks,ice)
  s.ticket=ticket
  try{
   await s.pc.setRemoteDescription(description)
   if(session!==s)throw Error('closed')
   const incoming=s.pc.getTransceivers?.().find(t=>t.receiver?.track?.kind==='video')
   compatibleVideo(incoming,window.RTCRtpReceiver)
   const text=await encode(s,await s.pc.createAnswer())
   await neighbour(s,code,text)
   return text
  }catch(err){if(s===session)close();throw err}
 }
 async function accept(code){
  const s=session
  if(!s?.host||s.joined||s.accepting||!s.invite)throw Error('closed')
  s.accepting=true
  try{
   const {role,description,ticket}=await decode(code,false)
   if(s!==session||role!==s.role)throw Error('code')
   if(ticket&&s.ticket!==ticket)throw Error('stale')
   if(now()>=s.expires){fail(s,'邀請已過期，請重新建立');return}
   // Start this deadline before applying the answer. An unresponsive
   // browser promise must not inherit the wait for a person to copy it.
   arm(s,s.relay?23000:15000,s.relay?'中繼連線逾時':'未能直連')
   s.advice=setTimeout(()=>{
    if(session===s&&!s.joined)s.hooks.waiting?.()
   },3200)
   const local=await neighbour(s,s.invite,code)
   if(local)return
   if(s!==session)throw Error('closed')
   await s.pc.setRemoteDescription(description)
   if(s!==session||s.joined)return
   s.invite=null
  }catch(err){
   clearTimeout(s.advice)
   if(s===session&&!s.joined)arm(s,Math.max(0,s.expires-now()),'邀請已過期，請重新建立')
   s.accepting=false
   throw err
  }
 }
 // Capture inside the render callback, before WebGL retires its drawing
 // buffer. Pause and menus keep the last public frame and a neutral caption.
 function prepare(s,t,map=false){
  if(s.encoding||s.lan&&s.pipe.bufferedAmount>=65536||t-s.frame<(map?91:s.lan?48:31))return false
  s.frame=t
  if(s.sender&&!s.lan){
   const detail=map||atHome()
   if(s.detail!==detail)videoDetail(s,detail)
  }
  if(s.lan&&view.width!==960){view.width=960;view.height=540}
  return true
 }
 function paintMap(t,canvas,renderGuest){
  const s=session
  if(!s?.host||!open(s)||!mapActive()||canvas!==$('mountains')||canvas!==world3D.gl.domElement)return true
  if(s.map===false)return true
  if(!s.map||!prepare(s,t,true))return false
  // A pan, zoom or re-enabled animation can keep the same destination.
  // Retire its frozen copy even if the map caption has not changed.
  if(s.checked){
   if(s.sent===s.copyId)send(s,['pan',s.copyId])
   s.checked=null
  }
  s.revisit=s.lan?mapRetries.length:0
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
  s.revisit=mapRetries.length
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
 return {supported,video,room,lanURL,cue,get music(){return song},get display(){return session?.lan||session?.paper?still:video},get pictures(){return session?.lan||session?.paper?session.pictures||0:0},invite,answer,accept,close,input,choose,paint,paintMap,get mapAspect(){return session?.host&&session.aspect||0},get hostOnly(){return session?.hostOnly},get online(){return open(session)},get pending(){return !!session&&!session.joined}}
})()
