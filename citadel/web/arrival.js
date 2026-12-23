'use strict'
;(()=>{
 const release=/*MANIFEST*/null
 const curtain=document.getElementById('arrival'),progress=document.getElementById('journeyProgress')
 const cue=document.getElementById('arrivalCue'),again=document.getElementById('resumeArrival')
 const stage=document.querySelector('main'),clip=curtain.querySelector('video')
 const status=document.getElementById('status')
 const text=new TextDecoder(),loaded={},controller=new AbortController()
 const total=Object.values(release?.blocks||{}).reduce((n,item)=>n+item[1],0)
 let done=false,alarm,high=0
 stage.inert=true
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 function stop(){
  clip.classList.remove('running')
  clip.pause()
 }
 function play(){
  if(done||reduce.matches||!window.farbound.motion)return stop()
  if(!clip.src)clip.src=clip.dataset.src
  clip.play().catch(stop)
 }
 clip.onplaying=()=>clip.classList.add('running')
 clip.onerror=stop
 function meter(n){
  progress.style.setProperty('--progress',n+'%')
  progress.setAttribute('aria-valuenow',n)
 }
 function received(id,n){
  if(done)return
  loaded[id]=n
  const percent=Math.floor(Object.values(loaded).reduce((a,b)=>a+b,0)/total*94)
  // A retry of a single file should not rewind the whole progress bar.
  high=Math.max(high,Math.min(94,percent))
  meter(high)
  timeout()
 }
 function timeout(){
  clearTimeout(alarm)
  alarm=setTimeout(()=>fail('連線暫時中斷，請檢查網絡後再試。'),60000)
 }
 function fail(message){
  if(done)return
  done=true;clearTimeout(alarm);reduce.removeEventListener("change",play);controller.abort();stop()
  curtain.classList.add('lost')
  cue.textContent=message;progress.hidden=true
  again.hidden=false;again.onclick=()=>location.reload();again.focus()
 }
 function finish(){
  if(done)return
  done=true;clearTimeout(alarm);reduce.removeEventListener("change",play);stage.inert=false
  meter(100)
  curtain.classList.add('found')
  setTimeout(()=>{stop();curtain.remove()},300)
 }
 window.addEventListener('error',()=>{if(!done)fail('遊戲未能啟動，請更新瀏覽器並確認可使用 WebGL 2。')},{once:true})
 async function read(id,[url,length]){
  // A stopped request can leave a partial cache entry on a poor connection.
  for(let attempt=0;attempt<2;attempt++){
   try{
    const r=await fetch(url,{mode:'same-origin',credentials:'omit',cache:attempt?'reload':'default',signal:controller.signal})
    if(!r.ok)throw Error('asset')
    const body=r.body.getReader(),data=new Uint8Array(length)
    let pos=0
    while(true){
     const part=await body.read()
     if(part.done)break
     data.set(part.value,pos)
     pos+=part.value.length;received(id,pos)
    }
    if(pos!==length)throw Error('partial')
    // The URL already contains the first eight bytes of the build hash.
    // Even a full-sized, damaged cache entry can be repaired on this try.
    if(window.crypto?.subtle){
     const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',data),0,8)
     const tag=Array.from(hash,x=>x.toString(16).padStart(2,'0')).join('')
     if(!url.endsWith('.'+tag+'.bin'))throw Error('bad cache entry')
    }
    return data
   }catch(e){
    if(attempt||controller.signal.aborted)throw e
    received(id,0)
    await new Promise(resolve=>setTimeout(resolve,180))
   }
  }
 }
 // Reverse the column deltas in web.py. Each view owns a fresh buffer,
 // so downstream readers can safely use offset 0 for the original mesh.
 function models(bytes){
  const cut=bytes.indexOf(10)
  if(cut<0)throw Error('missing model index')
  const [bank,fields]=JSON.parse(text.decode(bytes.subarray(0,cut)))
  let at=cut+1
  for(const [path,stride,size] of fields){
   if(!Number.isInteger(stride)||stride<1||!Number.isInteger(size)||size<1||size%stride||at+size>bytes.length)throw Error('model layout')
   let part=bank
   for(const key of path.slice(0,-1)){
    if(!Object.hasOwn(part,key))throw Error('missing model')
    part=part[key]
   }
   const field=path[path.length-1]
   if(!Object.hasOwn(part,field)||part[field]!==null)throw Error('model field')
   const out=new Uint8Array(size)
   for(let i=0;i<stride;i++){
    let value=0
    for(let j=i;j<size;j+=stride){
     value=(value+bytes[at++])&255
     out[j]=value
    }
   }
   part[field]=out
  }
  if(at!==bytes.length)throw Error('model length')
  return bank
 }
 async function open([id,file]){
  const bytes=await read(id,file)
  if(id==='items'){
   const cut=bytes.indexOf(10),index=JSON.parse(text.decode(bytes.subarray(0,cut)))
   window.embedded={}
   for(const [key,[a,b]] of Object.entries(index)){
    const img=new Blob([bytes.subarray(cut+1+a,cut+1+b)],{type:'image/webp'})
    window.embedded[key]=URL.createObjectURL(img)
   }
   return
  }
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  const buffer=await new Response(stream).arrayBuffer()
  Object.assign(window.travelModels,models(new Uint8Array(buffer)))
 }
 async function arrive(){
  curtain.hidden=false
  reduce.addEventListener('change',play)
  play()
  const watcher=new MutationObserver(check)
  function check(){
   if(status.hidden){watcher.disconnect();finish()}
   else if(status.textContent.includes('失敗')){
    watcher.disconnect()
    fail('未能建立場景，請確認瀏覽器支援 WebGL 2。')
   }
  }
  watcher.observe(status,{attributes:true,attributeFilter:['hidden'],childList:true})
  check()
  if(done)return
  if(!release){progress.hidden=true;timeout();return}

  if(!('DecompressionStream' in window))return fail('請使用新版 Safari、Chrome、Edge 或 Firefox 開啟遊戲。')
  if(!document.createElement('canvas').getContext('webgl2'))return fail('請開啟瀏覽器的圖形加速，或改用支援 WebGL 2 的瀏覽器。')
  timeout()
  // Visiting the cover alone should not fetch the game. Queue the
  // script alongside the models after the player commits to departure.
  const code=document.createElement('link')
  code.rel='preload';code.as='script';code.href=release.url
  document.head.append(code)
  window.travelModels={}
  // Leave room for the city script and movie on connections with only
  // a few slots. Start larger packs first and let each slot pull again
  // after its buffer has been decoded.
  const packs=Object.entries(release.blocks).sort((a,b)=>b[1][1]-a[1][1])
  async function loadPacks(){
   while(!done&&packs.length)await open(packs.shift())
  }
  await Promise.all([loadPacks(),loadPacks(),loadPacks()])
  if(done)return
  meter(96)
  // A failed preload can be cached. Retry only a transport error, never
  // a script which has started running or a game that already timed out.
  function startCity(retry=false){
   if(done)return
   const script=document.createElement('script')
   const target=new URL(release.url,document.baseURI)
   if(retry)target.searchParams.set('retry','1')
   script.src=target.href
   script.onerror=()=>{
    script.remove()
    if(retry)return fail('未能讀取遊戲，請稍後再試。')
    code.remove()
    setTimeout(()=>startCity(true),180)
   }
   document.body.appendChild(script)
  }
  startCity()
 }
 window.farbound.ready.then(arrive).catch(()=>fail('載入中斷，請檢查網絡再試。'))
})()
