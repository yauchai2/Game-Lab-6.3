'use strict'
// A miniature of Windcross on the same WebGL canvas. Moving the canvas out
// of the scaled 1200x676 HUD lets the art reach the edges of a wide display.
const TownGuide=window.TownGuide=(()=>{
 let live=null,cached=null,frame=0,age=0,hold=0,wheelTime=0
 const {districtPins,buildings}=TownProjection
 const {min,max,round,hypot}=Math
 function open(){
  const goal=atHome()&&Town.destination
  const district=TownCourse.points.indexOf(goal)
  openModal('atlas',atHome()?max(0,district):undefined)
 }
 function detach(){
  if(!live)return
  cancelAnimationFrame(frame)
  const {canvas,old,box,host,gl}=live
  live=null
  old.replaceWith(canvas)
  host.replaceWith(box)
  box.classList.remove('sea18')
  box.removeAttribute('data-close')
  box.ariaLabel='旅圖';box.replaceChildren()
  gl.setSize(round(1200*world3D.dpr),round(676*world3D.dpr),false)
  world3D.dirty=true
 }
 function release(){
  detach()
  if(cached){cached.dispose();cached=null}
 }
 function show(box){
  if(live){live.layout();return}
  ++chartRequest;PaperRoute.cancel()
  box.classList.remove('unfoldChart')
  box.replaceChildren()
  const model=cached??=TownModel.compile(world3D)
  const plan=TownCourse.plan(Town.map,{...Town.where})
  let mate=Duet.actor(),resend=false,guestAspect=0
  model.position(plan.origin,mate)
  const gl=world3D.gl,canvas=gl.domElement,old=document.createComment('street'),host=document.createComment('map')
  const motion=prefs.motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches
  canvas.before(old);box.before(host)
  box.classList.add('sea18');box.ariaLabel='風渡城地圖'
  document.body.append(box)
  const map=node('div',box,null,'townSky18');map.id='townPlan'
  map.append(canvas)
  const name=node('h2',box,'風渡城')
  name.insertAdjacentHTML('beforeend','<svg viewBox="0 0 68 52" aria-hidden="true"><path d="M6 24C22 8 39 35 55 20C65 9 51 2 46 11M3 33C23 15 38 46 57 28M2 42C20 27 32 50 45 41"/></svg>')
  const label=node('div',box,null,'spot18')
  label.setAttribute('role','status')
  const places=node('div',map,null,'stops18')
  const menu=node('div',box,null,'flightKeys18')
  const hints=[]
  let ids=[],display=[],chosen=-1,index=-1,goal,points,anchors,tall,layoutW,layoutH,dirty=true
  const counter=TownCourse.doors.indexOf(Town.destination)
  if(counter>=0&&chart.square==null&&chart.street===0){chart.square=true;chart.shopPin=counter}
  let close=!!chart.square,near=+close,start=near,switched=0,arrived=0,lastTime=0
  let input=usingPad?'pad':touchMode()?'touch':'keyboard'
  let pinOnGlass,plotted,focus='street'
  const trips=new Map()
  function option(key,pad,caption,fn,cls){
   const b=button(menu,'',fn,cls);b.ariaLabel=caption
   const k=node('kbd',b,key),text=node('span',b,caption)
   hints.push({k,key,pad})
   return {b,text}
  }
  function scheme(mode){
   if(mode===input&&menu.dataset.mode===mode)return
   input=menu.dataset.mode=mode
   for(const {k,key,pad} of hints)k.textContent=mode==='pad'?pad:key
   dirty=true
  }
  option('C','Y','冒險',chapter,'atlasBook18')
  const lens=option('Z','X','廣場',zoom,'atlasZoom18')
  option('Esc','B','返回',back,'atlasBack18')
  const go=option('Enter','A','出發',goThere,'atlasGo18')
  scheme(input)
  function chapter(){
   chart.stroll=false;chart.square=false
   detach();renderChart();paintField();sound('leaf')
   box.focus({preventScroll:true})
  }
  function back(){if(close)zoom();else leave()}
  function goThere(){
   if(!live||!goal||!atHome())return
   if(!close&&index===4&&goal.length<.95){zoom();return}
   if(goal.length<.95)return
   const {target,goal:place}=goal
   leave();Town.aim(target,place);sound('leaf')
  }
  function zoom(){
   start=near;switched=performance.now()
   close=chart.square=!close
   if(!motion)near=+close
   reset()
   model.compose(layoutW/layoutH,near,tall,1);mark()
   box.focus({preventScroll:true});sound('leaf')
  }
  function showPlace(i,pin=false){
   if(!points[i])return
   if(pin){
    chosen=chart[focus]=i
    ids.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)))
   }
   if(i===index)return
   index=i
   if(!trips.has(points[i]))trips.set(points[i],plan.trip(points[i]))
   goal=trips.get(points[i])
   const expand=!close&&i===4&&goal.length>=0&&goal.length<.95
   go.b.disabled=goal.length<0||!expand&&goal.length<.95
   go.text.textContent=expand?'放大':goal.length<0?'未能到達':goal.length<.95?'已抵達':'出發'
   label.textContent=points[i].name
   label.dataset.target=points[i].key
   go.b.ariaLabel=go.b.disabled?go.text.textContent:expand?'放大中央廣場':'出發前往'+points[i].name
   plotted=null;dirty=true
  }
  function pin(i){
   if(!close&&i===4&&chosen===i&&goal?.length>=0&&goal.length<.95){zoom();return}
   showPlace(i,true);sound('tap')
  }
  function reset(){
   points=close?TownCourse.doors:TownCourse.points
   anchors=close?buildings:districtPins
   focus=close?'shopPin':'street'
   box.dataset.close=String(close)
   lens.text.textContent=close?'全城':'廣場'
   lens.b.ariaLabel=close?'查看全城':'放大中央廣場'
   places.replaceChildren();index=-1
   ids=points.map(({name},i)=>{
    const el=button(places,'',()=>pin(i),'point18')
    el.ariaLabel=name;el.dataset.place=points[i].key
    el.onfocus=()=>showPlace(i)
    el.onblur=()=>{if(el.isConnected)showPlace(chosen)}
    el.ondblclick=()=>{if(i===index&&(close||i!==4))goThere()}
    return el
   })
   showPlace(points[chart[focus]]?chart[focus]:0,true)
  }
  function layout(){
   const w=layoutW=box.clientWidth||innerWidth,h=layoutH=box.clientHeight||innerHeight
   tall=w/h<.935
   const fit=min(max(1.16,window.devicePixelRatio||1),2280/max(w,h),Math.sqrt(3330000/(w*h)))
   const x=round(w*fit),y=round(h*fit)
   if(canvas.width!==x||canvas.height!==y)gl.setSize(x,y,false)
   plotted=null;dirty=true
  }
  function anchor(){
   const [x,z,r]=anchors[index]
   return model.project([x,z,r])
  }
  const fixedPin=xy=>xy.map(n=>max(0,min(1000,round(n*1000))))
  function mark(){
   const w=layoutW,h=layoutH
   const px=w/model.span[0],unit=min(w,h)
   display=anchors.map(([x,z,r],i)=>{
    const [u,v]=model.project([x,z,r*.38]),el=ids[i]
    const [cx,cy]=[w*u,h*v]
    const hit=Math.max(38,px*(close?4.28:i===4?8.44:10.24))
    el.style.cssText='left:'+cx+'px;top:'+cy+'px;width:'+hit+'px;height:'+hit+'px'
    return [cx,cy]
   })
   const [a,b]=anchor()
   pinOnGlass=fixedPin([a,b])
   const rw=label.offsetWidth/2,rh=label.offsetHeight
   const X=max(rw+9,min(w-rw-9,a*w))
   let Y=max(rh+max(9,.024*h),b*h-max(.93*px,unit*.027))
   const title=name.getBoundingClientRect()
   if(Y-rh<title.bottom+11&&X-rw<title.right+12){
    Y=title.bottom+rh+10
   }
   label.style.setProperty('--tail',max(18-rw,min(rw-18,a*w-X))+'px')
   label.style.left=X+'px';label.style.top=Y+'px'
  }
  function draw(t){
   if(!live||modal!=='atlas'){detach();return}
   frame=requestAnimationFrame(draw)
   if(document.hidden||gl.getContext().isContextLost())return
   if(mate!==Duet.actor()){
    mate=Duet.actor();model.position(plan.origin,mate);dirty=true
   }
   if(layoutW!==box.clientWidth||layoutH!==box.clientHeight)layout()
   const aspect=mate&&window.Ferry?.mapAspect||0
   if(guestAspect!==aspect){guestAspect=aspect;dirty=true}
   const before=near
   if(near!==+close){
    const k=min(1,max(0,(t-switched)/414))
    near=k===1?+close:start+(+close-start)*k*k*(3-2*k)
   }
   const flying=motion&&(t-arrived<419||near!==before)
   if(!flying&&!dirty&&(!motion&&!resend||t-lastTime<1000/36))return
   const zoom=motion?1-.238*max(0,min(1,1-(t-arrived)/419))**3:1
   if(flying||dirty){
    model.compose(layoutW/layoutH,near,tall,zoom)
    if(plotted!==goal||near!==before&&near===+close){
     model.plot(goal);plotted=goal
    }
    mark()
   }
   if(motion&&lastTime)age+=min(.069,(t-lastTime)/1000)
   const ratio=layoutW/layoutH,guest=guestAspect/1000
   const different=guest>0&&((guest<.935)!==tall||Math.abs(guest/ratio-1)>.015)
   // Reuse the scene, route, lamp and one WebGL canvas. Render a different
   // viewing angle only when the guest encoder is ready. Present the local
   // view last, so hit testing and the displayed camera always agree.
   if(different){
    let changed=false
    try{
     resend=Ferry.paintMap(t,canvas,()=>{
      changed=true
      model.compose(guest,near,guest<.935,zoom)
      model.draw(gl,motion?age:0)
      return fixedPin(anchor())
     })===false
    }finally{
     if(changed)model.compose(ratio,near,tall,zoom)
    }
   }
   model.draw(gl,motion?age:0)
   if(!different)resend=!!mate&&window.Ferry?.paintMap(t,canvas)===false
   lastTime=t;dirty=false
  }
  function steer(dx,dy){
   if(!display[index])return
   const [x,y]=display[index]
   let best=-1,score=Infinity
   for(let i=0;i<display.length;i++)if(i!==index){
    const a=display[i][0]-x,b=display[i][1]-y,dist=hypot(a,b)
    const towards=(a*dx+b*dy)/dist
    if(towards<.2)continue
    const cost=dist/(towards*towards)
    if(cost<score){best=i;score=cost}
   }
   if(best>=0&&best!==index){
    box.focus({preventScroll:true})
    showPlace(best,true);sound('tap')
   }
  }
  function key(e){
   const k=e.code
   if(k==='Tab')return false
   if((k==='Enter'||k==='Space')&&menu.contains(document.activeElement))return false
   const step={KeyW:[0,-1],ArrowUp:[0,-1],KeyS:[0,1],ArrowDown:[0,1],KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0]}[k]
   if(!step&&!['Escape','KeyM','KeyC','KeyZ','Space','KeyF','Enter','NumpadEnter','Equal','Minus','KeyP'].includes(k))return false
   e.preventDefault();scheme('keyboard')
   if(e.repeat)return true
   if(step)steer(...step)
   else if(k==='Escape')back()
   else if(k==='KeyM')leave()
   else if(k==='KeyC')chapter()
   else if(k==='KeyZ')zoom()
   else if(k==='Equal'||k==='Minus'){if(close===(k==='Minus'))zoom()}
   else if(k==='KeyP'){if(close)zoom();showPlace(4,true)}
   else goThere()
   return true
  }
  function pad(first,axes){
   const a=axes(0),mag=a&&hypot(a.x,a.y)
   if(!a||mag<.32)hold=0
   if(first(0)||first(1)||first(2)||first(3)||first(9)||first(10)||[12,13,14,15].some(first)||a&&mag>.54)scheme('pad')
   if(first(1))back()
   else if(first(9)||first(10))leave()
   else if(first(2))zoom()
   else if(first(3))chapter()
   else if(first(0))goThere()
   else if(first(12))steer(0,-1)
   else if(first(13))steer(0,1)
   else if(first(14))steer(-1,0)
   else if(first(15))steer(1,0)
   else if(a&&mag>.54&&performance.now()>hold){
    hold=performance.now()+258
    steer(a.x/mag,a.y/mag)
   }
   return true
  }
  map.onwheel=e=>{
   e.preventDefault()
   if(Math.abs(e.deltaY)<1||performance.now()<wheelTime)return
   if(e.deltaY<0&&!close||e.deltaY>0&&close){wheelTime=performance.now()+430;zoom()}
  }
  map.oncontextmenu=e=>{e.preventDefault();back()}
  function pick(e){
   const hit=ids.indexOf(e.target)
   if(hit>=0)return hit
   const p=model.ground(e.clientX/layoutW,e.clientY/layoutH)
   if(!close)return points.findIndex(place=>TownCourse.inside(p,place.region))
   // Under the magnifying glass leave lanes between the actual counters.
   if(!TownCourse.inside(p,4))return -1
   let best=-1,dist=3.25
   for(const [i,[x,z]] of buildings.entries()){
    const d=hypot(p[0]-x,p[1]-z)
    if(d<dist){dist=d;best=i}
   }
   return best
  }
  map.onpointermove=e=>{
   // A stationary cursor must not move the selection as a roof slides
   // underneath it on entry, zoom or device rotation.
   if(e.pointerType==='touch'||e.buttons)return
   scheme('keyboard')
   const i=pick(e)
   map.style.cursor=i<0?'':'pointer'
   showPlace(i<0?chosen:i)
  }
  map.onpointerleave=()=>showPlace(chosen)
  map.onpointerdown=e=>scheme(e.pointerType==='touch'?'touch':'keyboard')
  map.onclick=e=>{
   if(ids.includes(e.target)||!live||!map.contains(e.target))return
   const i=pick(e)
   if(i<0)return
   if(e.detail===2&&chosen===i&&(close||i!==4))goThere()
   else pin(i)
  }
  live={gl,box,canvas,old,host,key,pad,layout,get target(){return points[index].name},get pin(){return pinOnGlass}}
  hold=0;reset();layout();arrived=performance.now();draw(arrived)
 }
 return {show,open,detach,release,lost:()=>cached?.dispose(),get active(){return !!live},get target(){return live?.target},get pin(){return live?.pin},resize:()=>live?.layout(),key:e=>live?.key(e),pad:(first,axes)=>live?.pad(first,axes)}
})()
