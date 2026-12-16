'use strict'
;(()=>{
 const release=/*MANIFEST*/null
 const curtain=document.getElementById('arrival'),progress=document.getElementById('journeyProgress')
 const cue=document.getElementById('arrivalCue'),again=document.getElementById('resumeArrival')
 const stage=document.querySelector('main'),sky=curtain.querySelector('.breeze')
 const status=document.getElementById('status')
 const text=new TextDecoder(),loaded={},controller=new AbortController()
 const total=Object.values(release.blocks).reduce((n,item)=>n+item[1],0)
 let done=false,alarm
 stage.inert=true
 for(let j=1;j<26;j++){
  const dot=document.createElement('i')
  dot.style.cssText='left:'+((j*47.49)%100)+'%;top:'+((j*j*32.7)%100)+'%;--pin:'+(4+j%10)+'px;--pause:-'+j*.347+'s'
  sky.appendChild(dot)
 }
 function meter(n){
  progress.style.setProperty('--progress',n+'%')
  progress.setAttribute('aria-valuenow',n)
 }
 function received(id,n){
  if(done)return
  loaded[id]=n
  meter(Math.min(94,Math.floor(Object.values(loaded).reduce((a,b)=>a+b,0)/total*94)))
  timeout()
 }
 function timeout(){
  clearTimeout(alarm)
  alarm=setTimeout(()=>fail('連線暫時中斷，請檢查網絡後再試。'),60000)
 }
 function fail(message){
  if(done)return
  done=true;clearTimeout(alarm);controller.abort()
  curtain.classList.add('lost')
  cue.textContent=message;progress.hidden=true
  again.hidden=false;again.onclick=()=>location.reload();again.focus()
 }
 function finish(){
  if(done)return
  done=true;clearTimeout(alarm);stage.inert=false
  meter(100)
  cue.textContent=status.dataset.arrived||'準備就緒'
  curtain.classList.add('found')
  setTimeout(()=>curtain.remove(),470)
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
    return data
   }catch(e){
    if(attempt||controller.signal.aborted)throw e
    received(id,0)
   }
  }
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
  Object.assign(window.travelModels,await new Response(stream).json())
 }
 async function arrive(){
  if(!('DecompressionStream' in window))return fail('請使用新版 Safari、Chrome、Edge 或 Firefox 開啟遊戲。')
  if(!document.createElement('canvas').getContext('webgl2'))return fail('請開啟瀏覽器的圖形加速，或改用支援 WebGL 2 的瀏覽器。')
  timeout()
  window.travelModels={}
  await Promise.all(Object.entries(release.blocks).map(open))
  if(done)return
  cue.textContent='展開旅途地圖'
  meter(96)
  const script=document.createElement('script')
  script.src=release.url
  script.onerror=()=>fail('未能讀取遊戲，請稍後再試。')
  const watcher=new MutationObserver(()=>{
   if(status.hidden){watcher.disconnect();finish()}
   else if(status.textContent.includes('失敗')){
    watcher.disconnect()
    fail('未能建立場景，請確認瀏覽器支援 WebGL 2。')
   }
  })
  watcher.observe(status,{attributes:true,attributeFilter:['hidden'],childList:true})
  document.body.appendChild(script)
 }
 arrive().catch(()=>fail('載入中斷，請檢查網絡再試。'))
})()
