'use strict'
// Route selection is immediate. Only the fine paper relief needs a full survey.
// Never retain a second set of terrain grids, 3D objects or gameplay state.
const PaperRoute=(()=>{
 let active=null,workerURL=null
 function raster({data:{chapter,route,res}}){
  const atlas=surveyTable(),painter=mapPainter(atlas,(w,h)=>new OffscreenCanvas(w,h))
  const s=atlas.survey(chapter,route)
  const image=painter.base(s,islandDressing(atlas).build(s),'travel',res).transferToImageBitmap()
  self.postMessage(image,[image])
 }
 function worker(){
  // Only our three pure modules are included. Both an HTTP game and the
  // single-file atlas can run locally with no fetch or importScripts.
  if(!workerURL){
   const source=['"use strict"',surveyTable,islandDressing,mapPainter,'self.onmessage='+raster].join('\n;\n')
   workerURL=URL.createObjectURL(new Blob([source],{type:'text/javascript'}))
  }
  return new Worker(workerURL)
 }
 function cancel(){
  active?.terminate()
  active=null
 }
 function open(chapter,route,res){
  const mini=Atlas.plan(chapter,route)
  mini.zones=mini.zones.slice(0,route.size+1)
  const bg=Cartographer.base(mini,null,'draft',res)
  return {mini,bg,res,route,ready:false}
 }
 function fill(page,{visible,draw,motion=true}){
  if(active?.page===page){active.visible=visible;active.draw=draw;return}
  cancel()
  if(page.ready)return
  const {bg,res,route,mini:{chapter}}=page
  let thread=null,timer,frame,image=null
  const job=active={page,visible,draw,terminate(){
   thread?.terminate();clearTimeout(timer)
   if(frame)cancelAnimationFrame(frame)
   image?.close?.()
  }}
  function finish(picture){
   if(active!==job){picture.close?.();return}
   thread?.terminate()
   thread=null;clearTimeout(timer)
   const c=bg.getContext('2d'),start=performance.now()
   image=picture
   function ink(now){
    if(active!==job)return
    if(!job.visible()){cancel();return}
    const opacity=motion?Math.min(1,Math.max(0,now-start)/124):1
    c.save();c.resetTransform();c.globalAlpha=opacity
    c.drawImage(picture,0,0);c.restore()
    page.ready=opacity===1
    job.draw()
    if(page.ready)cancel()
    else frame=requestAnimationFrame(ink)
   }
   ink(start)
  }
  function fallback(){
   if(active!==job)return
   thread?.terminate();thread=null;clearTimeout(timer)
   timer=setTimeout(()=>{
    if(active!==job||!job.visible()){if(active===job)cancel();return}
    const s=Atlas.survey(chapter,route)
    finish(Cartographer.base(s,Islands.build(s),'travel',res))
   },30)
  }
  if(typeof Worker!=='function'||typeof OffscreenCanvas!=='function')return fallback()
  try{
   thread=worker()
   thread.onmessage=e=>finish(e.data)
   thread.onerror=e=>{e.preventDefault();fallback()}
   thread.onmessageerror=fallback
   thread.postMessage({chapter,route,res})
   timer=setTimeout(fallback,8000)
  }catch(_){fallback()}
 }
 return {open,fill,cancel}
})()
