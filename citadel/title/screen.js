'use strict'
window.farbound=(()=>{
 const urls=/*TITLE_ASSETS*/{}
 const root=document.createElement('section')
 root.id='farbound';root.setAttribute('aria-label','FARBOUND 遠境旅團')
 document.body.append(root)
 const stage=document.querySelector('main')
 stage.inert=true
 const sprites={sky:[1200,675],hill:[1200,392],road:[1200,453],team:[891,359],mage:[359,364],hunt:[536,384],base:[874,653],face:[857,600]}

 const node=(tag,cls,parent=root)=>{
  const el=document.createElement(tag);el.className=cls;parent.append(el);return el
 }
 let broken=false
 function piece(id,crop,parent=root){
  const [w,h]=sprites[id],[x,y,a,b]=crop||[0,0,w,h]
  const box=node('div','piece',parent),img=node('img','',box)
  box.setAttribute('aria-hidden','true')
  img.alt='';img.draggable=false
  img.onerror=()=>{
   if(broken)return
   broken=true;node('div','failure').textContent='圖片未能載入，按此開始'
   root.onclick=e=>{if(!e.target.closest('button'))start.click()}
  }
  img.src=urls[id]
  img.style.cssText='width:'+100*w/a+'%;height:'+100*h/b+'%;left:'+-100*x/a+'%;top:'+-100*y/b+'%'
  box.ratio=b/a

  return box
 }
 const sky=piece('sky'),hill=piece('hill'),road=piece('road')
 const shadows=Array.from({length:6},()=>node('div','dust'))
 const axe=piece('team',[0,0,204,256]),rogue=piece('team',[445,27,208,192])
 const knight=piece('team',[652,25,239,288]),mage=piece('mage'),hunt=piece('hunt')
 const logo=piece('base',[0,0,579,175]),letters=piece('face',[0,0,564,124])
 function control(id,label){
  const b=node('button','');b.id=id;b.type='button';b.setAttribute('aria-label',label);return b
 }
 const start=control('venture','開始遊戲'),volume=control('volume','遊戲聲音')
 const plate=piece('base',[83,542,410,111],start),caption=piece('face',[126,554,309,46],start)
 const mobile=node('span','',start);mobile.textContent='Tap to Start'
 node('i','glint',start)
 const disc=piece('base',[806,0,68,69],volume),speaker=piece('face',[810,0,47,41],volume)
 function place(el,x,y,w,h=w*el.ratio){
  Object.assign(el.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'})
 }
 function layout(){
  const w=root.clientWidth,h=root.clientHeight,p=w/h<.93
  // Characters share a ground line. Keep the sky and foreground full bleed.
  const s=Math.min(w/(p?675:1200),h/(p?1200:675))
  const x=w/2

  const bg=p?Math.max(w,h*1.72):w
  place(sky,p?Math.min(0,x-bg*.19):0,p?h*.105:0,bg,h*(p?.96:1))
  sky.style.maskImage=p?'linear-gradient(transparent,#000 9%)':'none'
  place(hill,(w-bg)/2,h*(p?.34:.065),bg,h*(p?.41:.58))
  place(road,0,h*(p?.47:.329),w,h*(p?.54:.68))
  const group=(p?.841:.823)*h
  const actor=(el,left,bottom,b)=>place(el,x+s*left,group-s*(bottom+b*el.ratio),s*b)
  if(p){
   actor(axe,-245,425,230);actor(rogue,-26,464,217)
   actor(knight,55,238,270);actor(mage,-334,210,274)
   actor(hunt,-221,0,488)
  }else{
   actor(axe,-362,137,205);actor(rogue,82,182,208)
   actor(knight,286,90,239);actor(mage,-515,26,290)
   actor(hunt,-210,0,536)
  }
  const points=p?[[-131,441,118],[99,480,117],[207,241,155],[-226,258,141],[-71,67,193],[148,11,183]]:[[-263,174,150],[180,189,130],[434,93,172],[-405,83,116],[-90,19,221],[225,13,222]]
  points.forEach(([u,v,b],i)=>place(shadows[i],x+(u-b/2)*s,group-(v+18)*s,b*s,38*s))
  const l=(p?562:575)*s,y=h*(p?.079:.026)
  place(logo,x-l/2,y,l);place(letters,x-l*.49,y+l*.018,l*.976)
  const b=(p?385:409)*s,t=b*.271
  place(start,x-b/2,h*(p?.904:.905)-t/2,b,t)
  place(plate,0,0,b,t);place(caption,b*.123,t*.16,b*.754)
  const tap=p||matchMedia('(pointer:coarse)').matches
  caption.hidden=tap;mobile.style.display=tap?'grid':'none';mobile.style.fontSize=b*.132+'px'
  const d=Math.max(41,Math.min(92,s*64))
  volume.style.width=volume.style.height=d+'px'
  place(disc,0,0,d,d);place(speaker,d*.162,d*.175,d*.67,d*.59)
 }
 layout()
 const resize=new ResizeObserver(layout);resize.observe(root)
 const params=new URLSearchParams(location.search)
 const slot=/^W9-/.test(params.get('challenge'))?'.Challenge.'+params.get('challenge'):params.get('slot')==='rookie'?'.Rookie':''
 let audio=true,motion=true
 try{
  for(const v of slot==='.Rookie'?[11]:[11,9,8,7,5]){
   const o=JSON.parse(localStorage.getItem('StarKnight.Voyage.v'+v+slot+'.Options'))
   if(o){audio=o.audio!==false;motion=o.motion!==false;break}
  }
 }catch{}
 if(motion) [axe,rogue,knight,mage,hunt,logo,letters].forEach((el,i)=>{
  el.classList.add('party');el.style.animationDelay=Math.min(5,i)*.043+'s'
 })
 else root.querySelector('.glint').hidden=true
 function sync(){
  volume.setAttribute('aria-pressed',audio)
  volume.title=audio?'關閉聲音':'開啟聲音'
 }
 sync()
 let context,resolve,started=false
 const ready=new Promise(r=>resolve=r)
 function tone(){
  if(!audio)return
  try{
   context??=new (window.AudioContext||window.webkitAudioContext)()
   context.resume().catch(()=>{})
   const now=context.currentTime
   for(const [n,hz] of [523.25,784,1046.5].entries()){
    const o=context.createOscillator(),g=context.createGain(),at=now+n*.07
    o.frequency.value=hz;g.gain.setValueAtTime(.045,at);g.gain.exponentialRampToValueAtTime(.0001,at+.28)
    o.connect(g).connect(context.destination);o.start(at);o.stop(at+.3)
   }
  }catch{}
 }
 volume.onclick=()=>{
  audio=!audio;sync()
  if(audio)tone();else context?.suspend().catch(()=>{})
 }
 function key(e){
  if(started)return
  if(e.key==='Tab')return
  e.stopImmediatePropagation()
  if(!e.repeat&&(e.key==='Enter'||e.key===' ')){e.preventDefault();(document.activeElement===volume?volume:start).click()}
 }
 window.addEventListener('keydown',key,true)
 root.oncontextmenu=e=>e.preventDefault()
 start.onclick=()=>{
  if(started)return
  started=true;tone();root.inert=true;root.classList.add('depart')
  resize.disconnect();window.removeEventListener('keydown',key,true)
  stage.inert=!!document.getElementById('arrival')
  setTimeout(()=>{root.replaceChildren();root.remove()},350)
  resolve()
 }
 return {ready,motion,get audio(){return audio},get context(){return context},get waiting(){return !started}}
})()
