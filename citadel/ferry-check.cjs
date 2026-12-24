'use strict'
// Two isolated browser profiles exchange live, short-lived descriptions.
// Never print, save or embed either code in a trace, screenshot or URL.
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path'),fs=require('node:fs')
const pw=require('playwright')
const lan=process.argv[2]==='--lan'
const built=lan||process.argv[2]==='--web'
let url=!built&&process.argv[2]||pathToFileURL(path.resolve(__dirname,'index.html')).href
const qa=process.env.CAPTURE18
const light=process.env.LIGHT==='1'
const [width,height]=(process.env.MOBILE_GUEST||'1152x720').split('x').map(Number)
const engine=process.env.WK?'webkit':'chromium'
// Two processes on this machine may lack multicast discovery. Keep the
// negotiated UDP ports and use the loopback interface only in this harness.
const loopback=process.env.PAIR_TEST_NETWORK==='1'&&['127.0.0.1','localhost',''].includes(new URL(url).hostname)
const open=()=>engine==='webkit'?pw.webkit.launch():pw.chromium.launch({channel:'chrome',args:loopback?['--allow-loopback-in-peer-connection']:[]})
const errors=[]
const show=async(p,name)=>{
 if(!qa)return
 fs.mkdirSync(qa,{recursive:true})
 const shot=await p.screenshot()
 await require('sharp')(shot).resize(900).jpeg().toFile(path.join(qa,name+'.jpg'))
}
// Work entirely from element geometry. No room number or QR can reach the logs.
async function invitation(host){
 const old=host.viewportSize()
 await host.evaluate(()=>document.fonts.ready)
 for(const [width,height] of [[1280,720],[390,844],[568,320],[320,568],[854,392]]){
  await host.setViewportSize({width,height})
  await host.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
  assert(await host.evaluate(()=>{
   const d=document.querySelector('.pair18')
   const [qr,number,...labels]=['.pairInvite img','.pairRoom','header','.pairQuiet','.pairNote','.pairStatus'].map(sel=>d.querySelector(sel).getBoundingClientRect())
   const visible=r=>r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight
   const separate=(a,b)=>a.bottom<=b.top||b.bottom<=a.top||a.right<=b.left||b.right<=a.left
   return qr.width>=124&&Math.abs(qr.width-qr.height)<1&&[qr,number,...labels].every(visible)&&
    separate(qr,number)&&labels.every(box=>separate(qr,box)&&separate(number,box))&&d.scrollWidth===d.clientWidth
  }),[width,height].join('×')+' invitation must fit and not cover any instructions')
 }
 await host.setViewportSize(old)
}
async function touchFit(guest,count){
 const list=guest.locator('.pairStick,.guestKey:not([hidden])')
 if(!await list.first().isVisible())return
 const boxes=await list.evaluateAll(fields=>fields.map(n=>n.getBoundingClientRect().toJSON()))
 assert.equal(boxes.length,count)
 assert(boxes.every((r,i)=>r.bottom<=height+1&&r.left>=0&&r.right<=width+1&&r.width>=42&&(!i||r.left>=boxes[i-1].right)),'Touch buttons must fit and be separated')
}
async function keepInFrame(host,guest){
 const need=await host.evaluate(()=>{
  const w=world3D,{x,partner}=w.state
  if(!partner)return Infinity
  return 2*w.units*(Math.max(Math.abs(x-w.x),Math.abs(partner.x-w.x))+1.16)
 })
 const have=await guest.evaluate(()=>{
  const b=Ferry.display.getBoundingClientRect()
  return Math.min(1200,676*b.width/b.height)
 })
 assert(have>=need,'Shared camera lost a player at '+Math.round(need)+' of '+Math.round(have))
}
async function streetGames(host,guest){
 const home=await host.evaluate(()=>[Town.where,toMetres(Duet.actor())])
 await guest.evaluate(()=>{
  const normal=sound;window.heard18=[]
  window.sound=id=>{heard18.push(id);return normal(id)}
 })
 if(await guest.locator('.pairStick').isVisible())await touchFit(guest,2)
 await host.evaluate(()=>{
  const v=Town.map.walk
  for(let j=0;j<v.packed.length;j++){
   if(!v.packed[j])continue
   const a=Footpaths.node(j),b={x:a.x+9.1,z:a.z}
   if(!v.canWalk(a.x,a.z,.46)||!v.canWalk(b.x,b.z,.46))continue
   Town.arrive(a);Object.assign(Duet.actor(),toGame(b));return
  }
  throw Error('No split view')
 })
 await guest.waitForTimeout(740)
 assert(await host.evaluate(()=>dist(toGame(Town.where),Duet.actor())>9*METRE))
 await keepInFrame(host,guest);await show(guest,'split')
 for(const [kind,button,noise] of [['wind','吹風','pinwheel'],['baker','拍手','oven'],['tree','搖樹','orange'],['bell','搖鈴','wake18'],['pad','奏樂','pond0']]){
  await host.evaluate(kind=>{
   const o=TownLife.toys.find(v=>v.kind===kind),v=Town.map.walk
   for(let j=0;j<v.packed.length;j++){
    if(!v.packed[j])continue
    const a=Footpaths.node(j)
    if(Math.hypot(a.x-o.x,a.z-o.z)>o.reach||!v.canWalk(a.x,a.z,.45)||TownLife.closest(a)!==o)continue
    Town.arrive(a)
    Object.assign(Duet.actor(),toGame(a))
    return
   }
   throw Error(kind+' not reachable')
  },kind)
  await guest.waitForFunction(button=>[...document.querySelectorAll('.guestKey')].some(b=>!b.hidden&&b.textContent===button),button)
  await touchFit(guest,3)
  if(kind==='bell'){
   await guest.waitForTimeout(380)
   await show(guest,'bell')
  }
  const hit=guest.locator('.guestKey').last()
  if(await hit.isVisible())await hit.tap()
  else await guest.keyboard.press('j')
  await guest.waitForFunction(noise=>heard18.includes(noise),noise)
   .catch(()=>assert.fail('Guest missed '+noise+' after '+button))
 }
 // Exercise two interactions on the same tick. LAN carries images and
 // short commands on one socket, so also simulate a JPEG in the queue.
 // Restore the native getter synchronously, then use an ordered end cue.
 await guest.evaluate(()=>{heard18.length=0})
 await host.evaluate(lan=>{
  for(let i=0;i<200;i++)Ferry.cue('impact-string')
  TownLife.touch(TownLife.toys.find(o=>o.kind==='wind'&&o.n===3))
  TownLife.touch(TownLife.toys.find(o=>o.kind==='baker'),1)
  if(lan){
   const proto=WebSocket.prototype,desc=Object.getOwnPropertyDescriptor(proto,'bufferedAmount')
   try{
    Object.defineProperty(proto,'bufferedAmount',{get:()=>96*1024,configurable:true})
    Ferry.cue('pond2')
    Object.defineProperty(proto,'bufferedAmount',{get:()=>512*1024,configurable:true})
    Ferry.cue('pond3')
   }finally{Object.defineProperty(proto,'bufferedAmount',desc)}
  }
  Ferry.cue('pond4!')
 },lan)
 await guest.waitForFunction(()=>heard18.includes('pond4!'))
 assert.equal(await guest.evaluate(()=>heard18.filter(k=>k==='impact-string').length),1)
 const notes=await guest.evaluate(()=>heard18.filter(k=>['pinwheel','oven','pond2','pond3','pond4!'].includes(k)))
 console.log('Overlapping windmill sounds'+(lan?' with LAN frame queued':'')+' • '+notes.join(', '))
 assert.deepEqual(notes,lan?['pinwheel','oven','pond2','pond4!']:['pinwheel','oven','pond4!'])
 await host.evaluate(([a,b])=>{Town.arrive(a);Object.assign(Duet.actor(),toGame(b))},home)
 await guest.waitForFunction(()=>document.querySelector('.guestKey:last-child').hidden)
}
async function pullTogether(host,guest){
 await host.evaluate(()=>{
  const p=Duet.actor()
  hero.inv=12
  Object.assign(p,{x:hero.x+56,y:hero.y,hp:1,inv:0,ward:0,roll:0})
  Duet.hurt(mobs[0]||{x:hero.x,y:hero.y},40)
 })
 await host.waitForFunction(()=>Duet.actor().hp<=0&&Duet.rescue>.17)
 await keepInFrame(host,guest);await show(guest,'down')
 await host.waitForFunction('Duet.actor().hp>0')
 await host.evaluate(()=>{
  Object.assign(Duet.actor(),{x:hero.x+56,y:hero.y,inv:9,roll:0})
  Duet.down(mobs[0],100,false,null,'S')
 })
 await host.waitForFunction(()=>Duet.leadDown()&&Duet.rescue>.17)
 await keepInFrame(host,guest)
 await host.waitForFunction('!Duet.leadDown()&&hero.hp>1')
}
async function boot(p,viewer=false){
 p.setDefaultTimeout(18000)
 if(loopback||process.env.DEBUG_PAIR)await p.addInitScript(local=>{
  window.sessions=[]
  const RTC=window.RTCPeerConnection
  window.RTCPeerConnection=class extends RTC{
   constructor(opts){super(opts);sessions.push(this)}
   setRemoteDescription(description){
    const sdp=description.sdp.replace(/^(a=candidate:\S+ \d+ udp \d+ )\S+( \d+ typ host.*)$/gmi,'$1127.0.0.1$2')
    return super.setRemoteDescription(local?{...description,sdp}:description)
   }
  }
 },loopback)
 p.on('pageerror',e=>errors.push(e.name+' at '+(e.stack?.split('\n')[1]||'').split('/').pop()?.slice(-58)))
 if(viewer&&light){
  await p.goto(new URL('join.html',url).href)
  await p.waitForFunction('typeof Pairing!=="undefined"&&document.getElementById("together").open')
  assert(await p.evaluate(()=>!document.querySelector('#mountains')&&typeof profile==='undefined'&&Object.keys(localStorage).length===0))
  await show(p,'join')
  return
 }
 await p.goto(url)
 if(await p.locator('#venture').count())await p.click('#venture')
 await p.waitForFunction('typeof initialized!=="undefined"&&initialized&&!!hero&&!document.querySelector("#arrival")',null,{timeout:48000})
 await p.evaluate(()=>{prefs.audio=false})
 await p.keyboard.press('o')
 await p.locator('[data-pair=connect]').click()
}
const click=(p,k)=>p.locator('[data-pair='+k+']').click()
const code=p=>p.locator('textarea[readonly]').inputValue()
const fill=(p,s)=>p.locator('textarea:not([readonly])').fill(s)
async function waitCode(p){
 await p.waitForFunction(()=>document.querySelector('textarea[readonly]')?.value?.startsWith('FB18')||document.querySelector('.pairStatus')?.textContent?.includes('未能'))
 const r=await code(p)
 assert(r.length>60&&r.length<65536,'No usable direct network candidate')
 return r
}
;(async()=>{
 const server=built&&require('./kit-fixture.cjs')(process.argv[3],{rooms:lan})
 if(server){
  url=(await server.listen(0))[0]
  for(const name of ['README.md','package.json','assets/private.bin'])assert.equal((await fetch(url+name)).status,404)
  // Verify the same byte probes and seeks made by the browser media engine.
  const asset=fs.readdirSync(path.join(process.argv[3],'assets')).find(k=>k.startsWith('score_rival.')&&k.endsWith('.mp3'))
  assert(asset)
  const file=url+'assets/'+asset
  const head=await fetch(file,{method:'HEAD'})
  assert.equal(head.headers.get('accept-ranges'),'bytes')
  const size=Number(head.headers.get('content-length'))
  assert(size>100)
  const track=Buffer.from(await (await fetch(file)).arrayBuffer())
  assert.equal(track.length,size)
  for(const [range,start,end] of [['0-1',0,1],['-16',size-16,size-1],[(size-9)+'-',size-9,size-1],['9-'+size,9,size-1]]){
   const data=await fetch(file,{headers:{Range:'bytes='+range}})
   assert.equal(data.status,206)
   assert.equal(data.headers.get('content-range'),'bytes '+start+'-'+end+'/'+size)
   assert(track.subarray(start,end+1).equals(Buffer.from(await data.arrayBuffer())))
  }
  assert.equal((await fetch(file,{headers:{Range:'bytes='+size+'-'}})).status,416)
 }
 const a=await open(),b=await open()
 try{
  const host=await a.newPage({viewport:{width:1280,height:720}})
  const guest=await b.newPage({viewport:{width,height},hasTouch:true})
  await Promise.all([boot(host),boot(guest,true)])
  if(lan){
   if(light){
    await guest.getByLabel('輸入 6 位房號').fill('123')
    await click(guest,'roomJoin')
    await guest.waitForFunction(()=>document.querySelector('.pairStatus').textContent.includes('數字'))
   }
   await click(host,'roomNew')
   const number=await host.locator('.pairRoom').innerText()
   await host.waitForFunction(()=>document.querySelector('.pairInvite img')?.naturalWidth>120)
   await invitation(host)
   if(light&&process.env.QR){
    const link=new URL('join.html',url);link.hash='r'+number
    await guest.goto('about:blank')
    await guest.goto(link.href)
    await guest.waitForFunction(()=>!location.hash&&!!document.querySelector('.pair18 input')?.value)
    assert((await guest.getByLabel('輸入 6 位房號').inputValue())===number,'Invitation was not applied')
    assert(!await guest.evaluate('Pairing.guest'),'Opt in before joining')
   }else await guest.getByLabel('輸入 6 位房號').fill(number)
   if(light)await guest.getByLabel('輸入 6 位房號').press('Enter')
   else await click(guest,'roomJoin')
  }else{
  await click(host,'host');await click(guest,'join')
  await fill(guest,'bad');await click(guest,'send')
  await guest.waitForFunction(()=>document.querySelector('.pairStatus').innerText.includes('不符'))
  await fill(guest,await waitCode(host));await click(guest,'send')
  const answer=await waitCode(guest)
  await fill(host,answer);await click(host,'send')
  if(process.env.DEBUG_PAIR){
   await host.waitForTimeout(3500)
   for(const p of [host,guest])console.log(await p.evaluate(()=>[typeof Duet==='undefined'?'light':Duet.mode,Pairing.guest,document.querySelector('.pairStatus')?.textContent,
    ...sessions.map(s=>[s.signalingState,s.connectionState,s.iceConnectionState,s.iceGatheringState,!!s.remoteDescription,s.localDescription?.sdp.includes('.local')])]))
  }
  }
  await Promise.all([host.waitForFunction('Duet.mode==="host"'),guest.waitForFunction('Pairing.guest&&(Ferry.display.videoWidth>0||Ferry.display.naturalWidth>0)')])
  await guest.waitForTimeout(900)
  assert(await guest.evaluate(()=>!!Ferry.online&&Pairing.guest))
  assert(await guest.evaluate(()=>{const c=document.createElement('canvas'),g=c.getContext('2d')
   g.drawImage(Ferry.display,0,0,64,36)
   const rgb=g.getImageData(0,0,64,36).data
   return new Set(Array.from(rgb).filter((_,i)=>i%4===0)).size>60
  }),'Expected a rendered game in the received video')
  await show(guest,'view')
  // The receiver shares only the island camera. A static last frame must
  // also arrive, including if the encoder was still sending the town.
  await host.evaluate(()=>{
   const original=Ferry.paintMap
   Ferry.paintMap=function(t,canvas,lens){
    const sent=original(t,canvas,lens)
    if(!sent)return sent
    const c=document.createElement('canvas'),g=c.getContext('2d')
    const r=Ferry.mapAspect
    c.width=r&&r<935?36:64;c.height=c.width===36?64:36
    g.imageSmoothingQuality='high'
    g.drawImage(canvas,0,0,c.width,c.height)
    window.area18={name:TownGuide.target,ratio:r,rgb:[...g.getImageData(0,0,c.width,c.height).data]}
    return sent
   }
  })
  async function compare(name){
   const size=guest.viewportSize(),ratio=Math.round(1000*size.width/size.height)
   await host.waitForFunction(([n,r])=>window.area18?.name===n&&window.area18?.ratio===r,[name,ratio])
   const rgb=await host.evaluate(()=>area18.rgb)
   await guest.waitForFunction(expected=>{
    const c=document.createElement('canvas'),g=c.getContext('2d')
    if(!Ferry.display.naturalWidth&&!Ferry.display.videoWidth)return false
    g.imageSmoothingQuality='high'
    if(document.querySelector('.tallFeed')){
     c.width=36;c.height=64
     g.translate(36,0);g.rotate(Math.PI/2)
     g.imageSmoothingQuality='high'
    }
    g.drawImage(Ferry.display,0,0,64,36)
    const got=g.getImageData(0,0,c.width===36?36:64,c.width===36?64:36).data
    let difference=0
    for(let i=0;i<got.length;i++)difference+=Math.abs(got[i]-expected[i])
    window.delta18=difference/(64*36*3)
    return delta18<18
   },rgb,{timeout:8100}).catch(async e=>{
    console.log('Map image mismatch',name,await guest.evaluate(()=>window.delta18))
    await show(guest,'failure')
    throw e
   })
   if(qa)console.log(name,Math.round(await guest.evaluate(()=>delta18)*100)/100)
  }
  await host.emulateMedia({reducedMotion:'reduce'})
  await host.keyboard.press('m')
  await host.waitForFunction('TownGuide.active')
  await guest.waitForFunction(()=>document.querySelector('.guestNotice').textContent.includes('風車麥坡'))
  await compare('風車麥坡')
  await host.locator('[data-place=orchard]').click()
  await guest.waitForFunction(()=>document.querySelector('.guestNotice').textContent.includes('橘子灣'))
  await compare('橘子灣')
  await guest.waitForTimeout(315)
  await show(guest,'route')
  assert(await guest.evaluate(()=>{
   const r=Ferry.display.getBoundingClientRect()
   const a=document.querySelector('.guestNotice').getBoundingClientRect()
   return r.width>140&&r.height>96&&a.top>=0&&a.bottom<innerHeight&&a.left>0&&a.right<innerWidth&&r.left>=-1&&r.right<=innerWidth+1&&
    Math.abs(r.width/r.height-innerWidth/innerHeight)<.02&&Math.min(r.width/innerWidth,r.height/innerHeight)>.98&&document.querySelector('.guestHUD').hidden
  }),'Both shores must fit, including a narrow phone')
  await host.keyboard.press('z')
  await guest.waitForFunction(()=>document.querySelector('.guestNotice').textContent.includes('冒險公會'))
  await compare('冒險公會')
  await show(guest,'plaza')
  if(process.env.ROTATE){
   await host.setViewportSize({width:390,height:844})
   await host.waitForFunction(()=>$('mountains').width/$('mountains').height<.47)
   await host.locator('[data-place=smith]').click()
   await guest.waitForFunction(()=>document.querySelector('.guestNotice').textContent.includes('試裝工坊'))
   await compare('試裝工坊')
   await show(guest,'portrait')
   await host.setViewportSize({width:1280,height:720})
   await host.waitForFunction(()=>$('mountains').width/$('mountains').height>1.76)
   for(const [w,h] of [[height,width],[width,height]]){
    await guest.setViewportSize({width:w,height:h})
    await guest.waitForFunction(()=>{
     const {width:w,height:h}=Ferry.display.getBoundingClientRect()
     return Math.min(w/innerWidth,h/innerHeight)>.98
    })
    await compare('試裝工坊')
    assert(await host.evaluate(()=>TownGuide.target==='試裝工坊'&&$('mountains').width/$('mountains').height>1.76),'The viewer cannot steer or resize the host')
   }
  }
  await host.keyboard.press('c')
  await guest.waitForFunction(()=>document.querySelector('.guestNotice').textContent.includes('隊長暫停'))
  assert(!await guest.locator('#together.seeingMap').count())
  await host.keyboard.press('Escape')
  await host.emulateMedia({reducedMotion:'no-preference'})
  await guest.waitForFunction(()=>document.querySelector('.guestNotice').hidden)
  if(light){
   await click(guest,'voice')
   await guest.waitForFunction(()=>{
    const t=mixer?.clips?.town
    return t?.started&&!t.player.paused&&t.player.currentTime>.06&&mixer.clips.meadow?.started
   })
   // A cue outside the original 44 must travel even when the host is muted.
   await guest.evaluate(()=>{
    const play=mixer.effects.play
    mixer.effects.play=(id,...rest)=>{
     const result=play(id,...rest)
     if(result&&id==='step-snow')window.heardStep=result
     return result
    }
   })
   await host.evaluate(()=>sound('step-snow'))
   await guest.waitForFunction(()=>window.heardStep)
   await guest.evaluate(()=>{sound('postmark');sound('alert')})
   await click(guest,'voice')
   assert(await guest.evaluate(()=>!prefs.audio&&typeof profile==='undefined'&&mixer.effects.count===0&&
    Object.values(mixer.clips).every(t=>t.player.paused)&&!mixer.loadErrors.length))
   console.log('Guest music, ambience, extended cues, independent mute')
   if(process.env.ROTATE)await streetGames(host,guest)
   if(await guest.locator('.pairStick').isVisible()){
    await touchFit(guest,2)
    const box=await guest.locator('.pairStick').boundingBox()
    const old=await host.evaluate(()=>Duet.actor().x)
    await guest.mouse.move(box.x+box.width*.89,box.y+box.height/2);await guest.mouse.down()
    await host.waitForFunction(x=>Duet.actor().x>x+14,old)
    await guest.mouse.up()
   }
  }
  const x=await host.evaluate(()=>Duet.actor().x)
  await guest.keyboard.down('a')
  await host.waitForFunction(start=>Duet.actor().x<start-64,x)
  await guest.keyboard.up('a')
  await host.keyboard.press('Enter')
  await host.waitForFunction('phase==="fight"')
  await host.evaluate(()=>{Object.assign(hero,toGame(destination()));hero.inv=8})
  await guest.keyboard.down('j')
  await host.waitForFunction('stageStats.damage>0')
  await guest.keyboard.up('j')
  assert(await host.evaluate(()=>Object.keys(stageStats.sources).some(k=>k.startsWith('同行'))))
  await guest.waitForFunction(()=>document.querySelector('.guestNotice').hidden)
  await guest.waitForTimeout(850)
  await show(guest,'fight')
  await touchFit(guest,4)
  await keepInFrame(host,guest)
  if(process.env.ROTATE)await pullTogether(host,guest)
  await host.evaluate(()=>{mobs=[];landings=[];finishWave()})
  await guest.locator('.suggestions button').nth(2).click()
  await host.waitForFunction('Duet.agreed===2')
  await guest.waitForFunction(()=>document.querySelectorAll('.suggestions button')[2]?.getAttribute('aria-pressed')==='true')
  const hint=await host.evaluate(()=>Borrow.describe(offers[2],-1))
  assert((await guest.locator('.guestNotice').innerText()).includes(hint))
  const third=await host.evaluate(()=>Borrow.letters(offers[2]))
  await host.evaluate(k=>{run.borrow18=[k]},third)
  await guest.waitForFunction(()=>document.querySelectorAll('.suggestions button')[2].textContent.includes('×2'))
  const double=await host.evaluate(()=>Borrow.describe(offers[2],run.borrow18[0]))
  assert(double!==hint&&(await guest.locator('.guestNotice').innerText()).includes(double))
  await show(guest,'double')
  await host.evaluate(()=>{delete run.borrow18})
  await guest.waitForFunction(()=>!document.querySelectorAll('.suggestions button')[2].textContent.includes('×2'))
  await show(guest,'choose')
  assert.equal(await guest.locator('.suggestions button small').count(),4)
  assert.equal(await guest.locator('.suggestions button').nth(2).getAttribute('aria-pressed'),'true')
  if(!light)assert(await guest.evaluate(()=>atHome()&&profile.clears===0))
  else assert(await guest.evaluate(()=>typeof profile==='undefined'&&Object.keys(localStorage).length===0))
  assert(await guest.evaluate(()=>Array.from(document.querySelectorAll('.suggestions button')).every(b=>{
   const r=b.getBoundingClientRect(),label=document.querySelector('.guestNotice').getBoundingClientRect()
   return r.top>=0&&r.bottom<=innerHeight&&r.bottom<=label.top&&r.left>=0&&r.right<=innerWidth
  })),'All four guest choices should be readable')
  for(const page of [host,guest])assert(await page.evaluate(()=>Object.values(window.localStorage).every(s=>!s.includes('FB18H')&&!s.includes('FB18G'))))
  if(process.env.NEXT_ROOM){
   await host.keyboard.press('1')
   await host.waitForFunction(()=>document.querySelector('.finds [data-loot="0"][aria-pressed="true"]'))
   await host.keyboard.press('Enter')
   await host.waitForFunction(()=>!!bought&&run.borrow18?.[0]===Borrow.letters(offers[2]))
   await host.keyboard.press('Enter')
   await host.waitForFunction('phase==="fight"&&wave===2')
   await guest.waitForFunction(()=>document.querySelector('.guestNotice').hidden)
   await guest.keyboard.down('d')
   await host.waitForFunction('Duet.actor()?.dir==="E"')
   await guest.keyboard.up('d')
   // Release the direction before the dodge key. Check both the roll and
   // the subsequent forward run, including the receiver's key-up.
   await host.waitForFunction('Duet.actor()?.id==="A01"||Duet.actor()?.id==="B06"')
   await guest.keyboard.down('Space')
   await host.waitForFunction('Duet.actor()?.hold>.52&&Duet.actor()?.roll<=0&&!!Duet.actor()?.forward')
   await guest.keyboard.up('Space')
   await host.waitForFunction('Duet.actor()?.hold===0&&!Duet.actor()?.forward')
  }
  if(light&&process.env.NEXT_ROOM){
   // Drop a connection during an actual fight. Issue a new invitation
   // without reloading the host and re-enter the same seat while injured.
   const before=await host.evaluate(()=>{
    const p=Duet.actor()
    p.inv=hero.inv=7
    p.hp=Math.round(p.max*.43)
    return [wave,Duet.role,p.hp,run.borrow18[0]]
   })
   await click(guest,'hangup')
   await host.waitForFunction('!Duet.mode&&modal==="pair"')
   await click(host,'retry')
   await click(host,'connect')
   if(lan){
    await click(host,'roomNew')
    const room=await host.locator('.pairRoom').innerText()
    await guest.getByLabel('輸入 6 位房號').fill(room)
    await click(guest,'roomJoin')
   }else{
    await click(host,'host');await click(guest,'join')
    await fill(guest,await waitCode(host));await click(guest,'send')
    await fill(host,await waitCode(guest));await click(host,'send')
   }
   await guest.waitForFunction('Pairing.guest&&Ferry.online')
   await host.waitForFunction('Duet.actor()?.inv>1')
   assert.deepEqual(await host.evaluate(()=>[wave,Duet.role,Duet.actor().hp,run.borrow18[0]]),before)
   assert(await guest.evaluate(()=>Object.keys(localStorage).length===0&&!document.querySelector('#mountains')))
   await guest.keyboard.down('a')
   await host.waitForFunction('Duet.actor()?.dir==="W"')
   await guest.keyboard.up('a')
   console.log('Reconnected on the same leg with the same injuries, role and borrowed move')
  }
  await click(guest,'hangup')
  if(light)await guest.waitForFunction('!Pairing.guest&&document.getElementById("together").open&&!Ferry.online&&mixer?.state==="paused"&&!Object.keys(mixer.clips).length')
  await host.waitForFunction('!Duet.mode')
  await click(host,'continue')
  await host.waitForFunction(process.env.NEXT_ROOM?"!modal&&phase==='fight'&&!Duet.mode":"!modal&&phase==='shop'&&TrailUI.active()")
  assert.deepEqual(errors,[])
  console.log(engine,lan?'private room':'direct peer','PASS • rendered stream, controls, combat, choice, save isolation and disconnect')
 }finally{
  for(const client of [a,b])for(const c of client.contexts())for(const p of c.pages()){
   await p.evaluate(()=>window.Ferry?.close()).catch(()=>{})
  }
  if(server)server.close()
  await Promise.all([a,b].flatMap(client=>client.contexts().map(c=>c.close().catch(()=>{}))))
  await Promise.all([a.close(),b.close()])
 }
})().catch(e=>{
 console.error('Ferry test failed',e.name,e.message.split('\n')[0].slice(0,120),errors)
 console.error((e.stack||'').split('\n').filter(l=>l.includes('ferry-check.cjs')).join('\n'))
 process.exit(1)
})
