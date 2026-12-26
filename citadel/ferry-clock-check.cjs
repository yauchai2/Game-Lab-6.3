'use strict'
// Deterministically drive races which a real browser cannot be asked to
// reproduce on demand. No socket, address, clipboard or real session here.
// The packaged two-browser runs in ferry-check.cjs test actual WebRTC.
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const vm=require('node:vm')
const src=readFileSync(__dirname+'/ferry.js','utf8')
const doc='v=0\r\nt=0 0\r\nm=video 9\r\na=candidate:fixture typ host\r\nm=application 9\r\na=sctp-port:5000\r\n'
function harness(sender,video){
 const tasks=new Set(),seen=[],peers=[]
 let time=0,paints=0,decoded=0,visibility,release=0,closed=0
 function schedule(fn,delay,repeat=false){
  const job={fn,at:time+delay,repeat,delay}
  tasks.add(job);return job
 }
 const cancel=k=>tasks.delete(k)
 const tick=dt=>{
  const end=time+dt
  for(;;){
   const next=[...tasks].sort((a,b)=>a.at-b.at)[0]
   if(!next||next.at>end)break
   time=Math.max(next.at,time)
   if(next.repeat)next.at=time+next.delay
   else cancel(next)
   next.fn()
  }
  time=end
 }
 const document={
  hidden:false,querySelector:()=>null,
  addEventListener:(name,fn)=>{if(name==='visibilitychange')visibility=fn},
  createElement:()=>({
   getContext:()=>({fillRect(){},clearRect(){},drawImage(){paints++},save(){},scale(){},restore(){},
    getImageData:()=>({data:new Uint8ClampedArray(96)})}),
   toBlob:fn=>fn(new Blob([new Uint8Array([255,216,...new Uint8Array(200)])])),
   captureStream:()=>({getTracks:()=>[{stop(){closed++}}],getVideoTracks:()=>[{}]}),
   pause(){}
  })
 }
 const pipe=()=>({label:'FARBOUND-18',readyState:'connecting',bufferedAmount:0,send(){},close(){this.readyState='closed'}})
 class Peer{
  constructor(opts){
   this.options=opts;this.iceGatheringState='complete'
   this.connectionState=this.iceConnectionState='new'
   this.channel=pipe();peers.push(this)
  }
  addTransceiver(){
   if(!video)return {sender}
   return {sender,receiver:{track:{kind:'video'}},setCodecPreferences:list=>{
    this.list=list.map(c=>c.mimeType.slice(6))
    if(video.reject)throw Error('unsupported')
   }}
  }
  getTransceivers(){return video?[this.addTransceiver()]:[]}
  createDataChannel(){return this.channel}
  async createOffer(){return {type:'offer',sdp:doc}}
  async createAnswer(){return {type:'answer',sdp:doc}}
  async setRemoteDescription(d){
   assert(!d.sdp.includes('x-farbound-id'))
   this.remote=d.type
  }
  async setLocalDescription(d){this.localDescription=d}
  close(){this.closed=true}
  ice(k){this.iceConnectionState=k;this.oniceconnectionstatechange()}
 }
 const w={
  document,ArrayBuffer,Uint8Array,DataView,Blob,URL,Image:class{constructor(){decoded++}},RTCPeerConnection:Peer,jobs:['knight','ranger'],crypto:require('node:crypto').webcrypto,atob,btoa,
  setTimeout:schedule,clearTimeout:cancel,setInterval:(fn,d)=>schedule(fn,d,true),clearInterval:cancel,
  performance:{now:()=>time},innerWidth:1440,innerHeight:810,modal:'pair',wave:1,
  trial:false,lab:false,narrow:true,StarStudio:{active:false},showingPanel:()=>false,ended:()=>false,$:()=>null,
  atHome:()=>w.town??true,
  Duet:{hud(){},resetKeys:()=>release++},soundScene:()=>({}),fieldLevels:()=>({}),mixSound(){}
 }
 if(video)w.RTCRtpSender=w.RTCRtpReceiver={getCapabilities:()=>({codecs:video.codecs.map(k=>({mimeType:'video/'+k}))})}
 w.window=w;vm.runInNewContext(src,w)
 const hooks={
  ready:()=>seen.push('ready'),waiting:()=>seen.push('advice'),
  ended:(m,early)=>seen.push(early?'setup: '+m:'left: '+m)
 }
 return {f:w.Ferry,hooks,tick,seen,peers,pipe,get pc(){return peers.at(-1)},get release(){return release},
  get size(){return tasks.size},get stopped(){return closed},
  get paints(){return paints},get decoded(){return decoded},
  chart(){
   const canvas={width:1280,height:720}
   w.TownGuide={active:true,target:'麥坡'}
   w.modal='atlas';w.world3D={gl:{domElement:canvas}};w.$=()=>canvas
   assert(w.Ferry.paintMap(time,canvas))
  },
  pause(){w.modal='pair'},
  draw(t,home){w.modal='';w.town=home;w.Ferry.paint(t);w.modal='pair'},
  sleep(dt){document.hidden=true;visibility();time+=dt;document.hidden=false;visibility()}}
}
async function run(){
 const a=harness(),b=harness(),job='ranger'
 // Both halves must be able to negotiate with an old build. The browser
 // controls the profile and repair order. Never leave only repair codecs.
 for(const reject of [false,true]){
  const sender=['H264','rtx','H265','VP8','RED'],receiver=['VP8','rtx','HEVC','ulpfec','H264']
  const tx=harness(null,{codecs:sender,reject}),rx=harness(null,{codecs:receiver,reject})
  const reply=await rx.f.answer(await tx.f.invite(job,tx.hooks),rx.hooks)
  await tx.f.accept(reply)
  assert.deepEqual(tx.pc.list,['H264','rtx','VP8','RED'])
  assert.deepEqual(rx.pc.list,['VP8','rtx','ulpfec','H264'])
  tx.f.close();rx.f.close()
 }
 for(const codecs of [['H265','rtx'],['VP8','H264','rtx']]){
  const same=harness(null,{codecs})
  await same.f.invite(job,same.hooks)
  assert.equal(same.pc.list,undefined)
  same.f.close()
 }
 const first=await a.f.invite(job,a.hooks)
 const wrong=await b.f.answer(first,b.hooks)
 assert.equal(a.pc.options.iceServers.length,0)
 const old=a.pc
 const invite=await a.f.invite(job,a.hooks)
 assert(old.closed&&a.stopped===1)
 old.ice('failed');old.channel.onclose();old.channel.onopen()
 assert.equal(a.seen.length,0)
 await assert.rejects(a.f.accept(wrong),/stale/)
 await assert.rejects(a.f.accept('oops'),/code/)
 assert(!a.pc.remote)
 const answer=await b.f.answer(invite,b.hooks)
 // Waiting for a person is not the same as waiting for the peer network.
 a.tick(164000);b.tick(164000)
 assert.deepEqual(a.seen,[])
 const accepting=a.f.accept(answer)
 await assert.rejects(a.f.accept(answer),/closed/)
 await accepting
 a.tick(3300)
 assert.deepEqual(a.seen,['advice'])
 a.tick(11700)
 assert.deepEqual(a.seen,['advice','setup: 未能直連'])
 assert(a.pc.closed&&!a.size)
 b.tick(16001)
 assert.deepEqual(b.seen,['setup: 邀請已過期，請重新建立'])
 assert.equal(b.size,0)
 // A gathering task or a delayed media event from a cancelled attempt
 // must never close or start the next one.
 const c=harness()
 const gathering=c.f.invite(job,c.hooks)
 c.pc.iceGatheringState='gathering'
 await new Promise(resolve=>setImmediate(resolve))
 assert(c.size>1)
 c.f.close()
 await assert.rejects(gathering,/closed/)
 assert(!c.size&&c.pc.closed)
 const late=c.pc.channel
 const live=await c.f.invite(job,c.hooks)
 late.readyState='open';late.onopen()
 assert(!c.f.online)
 const d=harness()
 const reply=await d.f.answer(live,d.hooks)
 // Open may precede the datachannel notification in WebKit.
 const incoming=d.pipe();incoming.readyState='open'
 d.pc.ondatachannel({channel:incoming})
 incoming.onopen()
 assert.deepEqual(d.seen,['ready'])
 const extra=d.pipe()
 d.pc.ondatachannel({channel:extra})
 assert.equal(extra.readyState,'closed')
 await c.f.accept(reply)
 const wire=c.pc.channel
 wire.readyState='open';wire.onopen();wire.onopen()
 assert(c.f.online&&d.f.online)
 c.tick(300);c.pc.ice('disconnected')
 assert.equal(c.release,1)
 c.tick(8800)
 c.pc.ice('connected')
 wire.onmessage({data:JSON.stringify(['keys',0])})
 c.tick(900)
 c.sleep(25000)
 c.tick(200)
 assert(c.f.online)
 assert.deepEqual(c.seen,['ready'])
 c.pc.ice('disconnected')
 c.tick(9100)
 assert.deepEqual(c.seen,['ready','left: 連線中斷'])
 assert.equal(c.size,0)
 d.tick(16170)
 assert.deepEqual(d.seen,['ready','left: 隊友暫時離線'])
 assert.equal(d.size,0)
 // A quality hint may take a while or be unsupported. It cannot delay a
 // live session. Coalesce scene changes while one update is in flight.
 for(const supported of [true,false]){
  const hints=[],calls=[]
  const sender={
   getParameters:()=>({}),
   setParameters(params){
    hints.push(params.degradationPreference)
    if(!supported)throw Error('unsupported')
    return new Promise(done=>calls.push(done))
   }
  }
  const host=harness(sender),other=harness()
  await host.f.accept(await other.f.answer(await host.f.invite(job,host.hooks),other.hooks))
  host.pc.channel.readyState='open';host.pc.channel.onopen()
  assert(host.f.online)
  host.draw(100,true);host.draw(170,false);host.draw(220,false)
  if(supported){
   assert.deepEqual(hints,['maintain-resolution'])
   calls.shift()()
   await new Promise(resolve=>setImmediate(resolve))
  }
  assert.deepEqual(hints,['maintain-resolution','maintain-framerate'])
  host.draw(300,true)
  if(supported){
   calls.shift()()
   await new Promise(resolve=>setImmediate(resolve))
  }
  assert.deepEqual(hints,['maintain-resolution','maintain-framerate','maintain-resolution'])
  host.draw(400,false);host.f.close();other.f.close()
  if(supported){
   calls.shift()()
   await new Promise(resolve=>setImmediate(resolve))
   assert.equal(hints.length,3)
  }
 }
 // The static chart must be offered to the media encoder even if no new
 // 3D frames are drawn. Late refreshes are finite and stop on pause.
 {
  const x=harness(),y=harness()
  await x.f.accept(await y.f.answer(await x.f.invite(job,x.hooks),y.hooks))
  const ch=x.pc.channel
  ch.readyState='open';ch.onopen()
  ch.onmessage({data:'["keys",0,1,1778]'})
  x.chart();assert.equal(x.paints,1)
  x.tick(1200);const early=x.paints
  assert(early>1&&early<12)
  x.tick(5200);const settled=x.paints
  assert(settled>early&&settled<20)
  x.tick(1800);assert.equal(x.paints,settled)
  x.chart();x.pause()
  x.tick(1700);assert.equal(x.paints,settled+1)
  x.f.close();y.f.close()
 }
 // Only the new guest can request a copy of a stationary public map.
 // A matching video, an old request and a closed map require no copy.
 {
  const x=harness(),y=harness(),proofs=[],wants=[],copies=[],pans=[]
  await x.f.accept(await y.f.answer(await x.f.invite(job,x.hooks),{...y.hooks,scene(){}}))
  const ch=x.pc.channel,rx=y.pipe()
  rx.readyState='open'
  rx.send=t=>{if(JSON.parse(t)[0]==='copy')wants.push(t)}
  y.pc.ondatachannel({channel:rx})
  const deliver=data=>rx.onmessage({data})
  const ask=data=>ch.onmessage({data})
  ch.send=t=>{
   if(typeof t!=='string'){copies.push(t);return}
   const [kind]=JSON.parse(t)
   if(kind==='proof')proofs.push(t)
   if(kind==='pan')pans.push(t)
   if(['proof','pan','scene'].includes(kind))deliver(t)
  }
  ch.readyState='open';ch.onopen()
  ask('["keys",0,1,1778]')
  x.chart();x.tick(1500);assert.equal(proofs.length,0)
  ask('["keys",0,1,1778,1]')
  y.f.video.videoWidth=1280;y.f.video.readyState=2
  x.chart();x.tick(600);assert.equal(proofs.length,0)
  x.tick(700);assert.equal(proofs.length,1);assert.equal(wants.length,0)
  y.f.video.readyState=0
  x.chart();x.tick(1500);assert.equal(wants.length,1)
  deliver(proofs[1]);assert.equal(wants.length,1)
  ask('["copy",-1]');ask(wants[0]);ask(wants[0])
  await new Promise(r=>setImmediate(r))
  assert.equal(copies.length,1);assert(copies[0].byteLength<=60*1024)
  const late=copies[0]
  deliver(new ArrayBuffer(62000));deliver(new ArrayBuffer(128))
  assert.equal(y.decoded,0)
  x.chart();x.tick(1200);assert.equal(pans.length,1)
  deliver(late);ask(wants[0])
  assert.equal(y.decoded,0)
  assert.equal(wants.length,2)
  ask(wants[1]);x.pause();x.tick(200)
  await new Promise(r=>setImmediate(r))
  deliver(late);deliver(proofs.at(-1))
  assert.equal(y.decoded,0);assert.equal(wants.length,2);assert.equal(copies.length,1)
  x.f.close();y.f.close()
 }
 // A room with live controls but no first image must recover or return
 // to the invitation screen. Pauses and time in another app do not count.
 for(const displays of [false,true]){
  const x=harness(),y=harness()
  await y.f.answer(await x.f.invite(job,x.hooks),{...y.hooks,scene(){}})
  const ch=y.pipe(),sent=[]
  ch.readyState='open';ch.send=t=>sent.push(JSON.parse(t)[0])
  y.pc.ondatachannel({channel:ch})
  function clock(kind,n){
   for(let i=0;i<n&&y.f.online;i++){
    ch.onmessage({data:JSON.stringify(['scene',kind])})
    y.tick(165)
   }
  }
  clock('town',6);y.sleep(28000);clock('pause',120);clock('play',6)
  assert(y.f.online&&!sent.includes('picture'))
  clock('town',13)
  assert.equal(sent.filter(t=>t==='picture').length,1)
  if(displays)Object.assign(y.f.video,{srcObject:{},videoWidth:1280,readyState:4,paused:false})
  clock('town',110)
  assert.equal(sent.filter(t=>t==='picture').length,1)
  assert.equal(y.f.online,displays)
  if(!displays)assert.deepEqual(y.seen,['ready','left: 未收到隊長畫面，請重新加入'])
  x.f.close();y.f.close()
 }
 // At most one replacement, even if a guest repeats the request.
 // Late completion cannot stop the new room's stream.
 for(const change of ['active','cancelled','unsupported']){
  let done,calls=0
  const sender={replaceTrack:()=>{
   calls++
   if(change==='unsupported')return Promise.reject(Error('unsupported'))
   return new Promise(resolve=>{done=resolve})
  }}
  const x=harness(sender),y=harness()
  await x.f.accept(await y.f.answer(await x.f.invite(job,x.hooks),y.hooks))
  const ch=x.pc.channel
  ch.readyState='open';ch.onopen()
  for(let i=0;i<4;i++)ch.onmessage({data:'["picture"]'})
  assert.equal(calls,1)
  if(change==='cancelled')await x.f.invite(job,x.hooks)
  done?.()
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(x.stopped,change==='cancelled'?2:1)
  if(change==='cancelled')assert(x.f.pending&&!x.pc.closed)
  else assert(x.f.online)
  x.f.close();y.f.close()
  assert.equal(x.stopped,change==='cancelled'?3:2)
 }
 // Leave via the live channel before closing it underneath a peer.
 // A delayed close or fallback deadline can only retire the old room.
 for(const heard of [true,false]){
  const host=harness(),guest=harness()
  const reply=await guest.f.answer(await host.f.invite(job,host.hooks),guest.hooks)
  await host.f.accept(reply)
  const out=host.pc.channel,other=guest.pipe(),old=host.pc
  other.readyState='open';guest.pc.ondatachannel({channel:other})
  out.readyState='open';out.onopen()
  let notices=0
  out.send=data=>{
   assert.equal(data,'["leave"]');notices++
   if(heard)other.onmessage({data})
  }
  host.f.close()
  assert.equal(notices,1)
  assert(!host.f.online&&!host.f.pending&&!old.closed&&host.stopped===1)
  if(heard)assert.deepEqual(guest.seen,['ready','left: 隊友已離開'])
  await host.f.invite(job,host.hooks)
  if(heard)out.onclose()
  else host.tick(801)
  assert(old.closed&&!host.pc.closed&&host.f.pending&&host.size===1)
  host.f.close();guest.f.close();guest.tick(801)
  assert(!host.size&&!guest.size)
 }
 // Refuse to send a local address if the player required a relay.
 const r=harness()
 await assert.rejects(r.f.invite(job,r.hooks,[{urls:'turn:example.invalid'}]),/relay/)
 assert.equal(r.pc.options.iceTransportPolicy,'relay')
 assert.equal(r.size,0)
 const x=harness(),y=harness()
 const text=await y.f.answer(await x.f.invite(job,x.hooks),y.hooks)
 // Native operation resolves late. Keep the post-answer deadline and
 // leave an unrelated replacement attempt alone.
 let finish
 x.pc.setRemoteDescription=()=>new Promise(resolve=>{finish=resolve})
 const slow=x.f.accept(text)
 await new Promise(resolve=>setImmediate(resolve))
 x.tick(15001)
 assert.deepEqual(x.seen,['advice','setup: 未能直連'])
 await x.f.invite(job,x.hooks);finish();await slow
 assert(!x.pc.closed&&x.size===1)
 x.f.close();y.f.close()
 assert(!x.size&&!y.size)
 console.log('PASS invitation, stale reply, cancellation, relay policy, codec choice, ready once, first frame, still map, reconnect, leave, sleep, heartbeat and late callbacks')
}
run().catch(e=>{console.error(e);process.exitCode=1})
