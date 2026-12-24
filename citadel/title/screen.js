'use strict'
window.farbound=(()=>{
 const urls=/*TITLE_ASSETS*/{}
 const root=document.createElement('section')
 root.id='farbound';root.setAttribute('aria-label','FARBOUND')
 document.body.append(root)
 const stage=document.querySelector('main')
 stage.inert=true
 const params=new URLSearchParams(location.search)
 const zh=params.get('lang')!=='en'
 const sprites={valley:[675,1200],trail:[675,387],trees:[675,986],rear:[641,414],front:[668,507],map:[617,374],sky:[1200,675],hill:[1200,392],road:[1200,453],team:[891,359],mage:[359,364],hunt:[536,384],base:[874,653],face:[857,600]}

 const node=(tag,cls,parent=root)=>{
  const el=document.createElement(tag);el.className=cls;parent.append(el);return el
 }
 let broken=false
 function piece(id,crop,parent=root){
  const [w,h]=sprites[id],[x,y,a,b]=crop||[0,0,w,h]
  const box=node('div','piece',parent),img=node('img','',box)
  box.setAttribute('aria-hidden','true')
  img.alt='';img.draggable=false
  let retried=false
  img.onerror=()=>{
   if(started||broken)return
   if(!retried&&/^https?:/.test(img.src)){
    retried=true
    const target=new URL(img.src)
    target.searchParams.set('retry','1')
    img.src=target.href
    return
   }
   broken=true;node('div','failure').textContent=zh?'圖片未能載入，按此開始':'Artwork unavailable. Tap to start'
   root.onclick=e=>{if(!e.target.closest('button'))start.click()}
  }
  box.load=()=>{if(!img.hasAttribute('src'))img.src=urls[id]}
  img.style.cssText='width:'+100*w/a+'%;height:'+100*h/b+'%;left:'+-100*x/a+'%;top:'+-100*y/b+'%'
  box.ratio=b/a

  return box
 }
 const sky=piece('sky'),hill=piece('hill'),road=piece('road')
 const shadows=Array.from({length:6},()=>node('div','dust'))
 const axe=piece('team',[0,0,204,256]),rogue=piece('team',[445,27,208,192])
 const knight=piece('team',[652,25,239,288]),mage=piece('mage'),hunt=piece('hunt')
 const valley=piece('valley'),path=piece('road',[238,135,724,195]),trail=piece('trail'),trees=piece('trees')
 const rear=piece('rear'),front=piece('front'),map=piece('map')
 const tall=[valley,path,trail,trees,rear,front,map],wide=[sky,hill,...shadows,axe,rogue,knight,mage,hunt]
 const logo=piece('base',[0,0,579,175]),letters=piece('face',[0,0,564,124])
 logo.dataset.brand='FARBOUND'
 function control(id,label){
  const b=node('button','');b.id=id;b.type='button';b.setAttribute('aria-label',label);return b
 }
 const start=control('venture','開始遊戲'),volume=control('volume','遊戲聲音')
 const plate=piece('base',[83,542,410,111],start)
 const mobile=node('span','',start)
 node('i','glint',start)
 const disc=piece('base',[806,0,68,69],volume),speaker=piece('face',[810,0,47,41],volume)
 function place(el,x,y,w,h=w*el.ratio){
  Object.assign(el.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'})
 }
 function layout(){
  const w=root.clientWidth,h=root.clientHeight,p=w/h<.93
  const tap=matchMedia('(pointer:coarse)').matches
  mobile.textContent=zh?(tap?'輕觸出發':'點擊出發'):(tap?'Tap to Start':'Click to Start')
  start.setAttribute('aria-label',mobile.textContent)
  if(coverCanvas)return
  // Characters share a ground line. Keep the sky and foreground full bleed.
  const s=Math.min(w/(p?675:1200),h/(p?1200:675))
  const x=w/2

  function show(el,on=true){
   if(!el)return
   el.hidden=!on
   if(on)el.load?.()
  }
  tall.forEach(el=>show(el,p))
  wide.forEach(el=>show(el,!p))
  show(road,!p)
  if(p){
   place(valley,0,0,w,h)
   place(trail,0,h*.269,w,h*.323)
   place(path,0,h*.476,w,h*.28)
   place(trees,0,h*.178,w,h*.822)
   // Leave the rogue's face clear of the knight's plume.
   place(rear,x-305*s,Math.min(h*.39-184*s,h*.84-759*s),563*s)
   const foot=h*.84
   place(front,x-333*s,foot-594*s,668*s)
   place(map,x-337*s,foot-370*s,617*s)
  }else{
   place(sky,0,0,w,h)
   place(hill,0,h*.065,w,h*.58)
   place(road,0,h*.329,w,h*.68)
   const group=.823*h
   const actor=(el,left,bottom,b)=>place(el,x+s*left,group-s*(bottom+b*el.ratio),s*b)
   actor(axe,-362,137,205);actor(rogue,82,182,208)
   actor(knight,286,90,239);actor(mage,-515,26,290)
   actor(hunt,-210,0,536)
   const points=[[-263,174,150],[180,189,130],[434,93,172],[-405,83,116],[-90,19,221],[225,13,222]]
   points.forEach(([u,v,b],i)=>place(shadows[i],x+(u-b/2)*s,group-(v+18)*s,b*s,38*s))
  }
  const l=(p?554:575)*s,y=h*(p?.063:.026)
  show(logo);show(letters)
  place(logo,x-l/2,y,l)
  place(letters,x-l*.49,y+l*.018,l*.976)
  const b=(p?395:409)*s,t=b*.271
  place(start,x-b/2,h*(p?.914:.905)-t/2,b,t)
  show(plate)
  place(plate,0,0,b,t)
  mobile.style.fontSize=b*(zh?.14:.12)+'px'
  const d=Math.max(41,Math.min(92,s*64))
  volume.style.width=volume.style.height=d+'px'
  show(disc);show(speaker)
  place(disc,0,0,d,d)
  place(speaker,d*.162,d*.175,d*.67,d*.59)
 }
 const channel=document.querySelector('meta[name="farbound-channel"]')?.content
 const suffix=channel==='beta'?'.Beta':channel==='dev'?'.Dev':''
 /*SAVE_SLOT*/
 const slot=saveSlot(location.search).suffix
 let audio=true,motion=true,effects=.8,music=.60
 try{
  for(const v of slot==='.Rookie'?[11]:[11,9,8,7,5]){
   const o=JSON.parse(localStorage.getItem('StarKnight.Voyage.v'+v+suffix+slot+'.Options'))
   if(o){
    audio=o.audio!==false;motion=o.motion!==false
    if(Number.isFinite(o.music))music=Math.max(0,Math.min(1,o.music))
    if(Number.isFinite(o.effects))effects=Math.max(0,Math.min(1,o.effects))
    break
   }
  }
 }catch{}
 if(motion) [axe,rogue,knight,mage,hunt,rear,front,map,logo,letters].forEach((el,i)=>{
  el.classList.add('party');el.style.animationDelay=Math.min(5,i)*.043+'s'
 })
 else root.querySelector('.glint').hidden=true
 function sync(){
  volume.setAttribute('aria-pressed',audio)
  volume.title=zh?(audio?'關閉聲音':'開啟聲音'):(audio?'Mute':'Unmute')
  volume.setAttribute('aria-label',zh?'遊戲聲音':'Game sound')
 }
 sync()
 /*COVER_FOLEY*/
 const titleSong=/*TITLE_SONG*/'score/title.mp3'
 // No media downloads on an untouched title. A direct start gets just the
 // button sound instead of playing the first few notes and cutting them off.
 let theme=null,leaving=false
 function playTheme(){
  if(leaving||started||!audio||!music||document.hidden||typeof Audio!=='function')return
  if(!theme){
   theme=Foley.take();theme.loop=true;theme.volume=.52*music
   theme.src=titleSong
  }
  if(theme.paused)theme.play().catch(()=>{})
 }
 function handoff(){
  leaving=true
  document.removeEventListener('visibilitychange',resetPad)
  if(!theme)return
  const a=theme,level=a.volume
  theme=null
  let step=0
  function fade(){
   if(a.paused||document.hidden||++step>=10){Foley.release(a);return}
   a.volume=level*(1-step/10)
   setTimeout(fade,32)
  }
  fade()
 }
 const voice=Foley.pool(1)
 voice.set(effects)
 let resolve,started=false
 const ready=new Promise(r=>resolve=r)
 function tone(key='start'){
  if(audio&&!document.hidden&&typeof Audio==='function')voice.play('cover-'+key)
 }
 volume.onclick=()=>{
  audio=!audio;sync()
  if(audio){playTheme();tone('audio')}
  else{voice.stop();theme?.pause()}
 }
 let cover=null,coverCanvas=null
 function classic(){
  if(started)return
  cover?.dispose()
  cover=null
  coverCanvas?.remove()
  coverCanvas=null
  root.classList.remove('wind')
  logo.dataset.brand='FARBOUND'
  layout()
 }
 function react(who){playTheme();tone(who==='slime'?'slime':'knight')}
 function mount(){
  if(!window.WindChase||params.get('cover')==='classic')return classic()
  try{
   coverCanvas=node('canvas','chase')
   coverCanvas.setAttribute('role','img')
   coverCanvas.setAttribute('aria-label',zh?'騎士追著帶走地圖的史萊姆。按 F 讓牠跳起。':'A knight chasing a slime with a map. Press F to make it jump.')
   coverCanvas.dataset.brand='FARBOUND'
   delete logo.dataset.brand
   root.classList.add('wind')
   cover=window.WindChase.mountCover(coverCanvas,{motion,action:start,volume,reaction:react,
    empty:()=>start.click(),fallback:classic})
   layout()
  }catch{classic()}
 }
 // The volume control keeps its place with either backdrop.
 volume.insertAdjacentHTML('beforeend','<svg aria-hidden="true" viewBox="0 0 32 32"><path fill="currentColor" d="M5 11h4l5-5q3-2 3 2v16q0 4-3 2l-5-5H5q-2 0-2-2v-6q0-2 2-2Z"/><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2.9" d="M21 11q5 5 0 10m4-14q9 9 0 18"/></svg>')
 mount()
 const resize=new ResizeObserver(layout)
 resize.observe(root)
 function key(e){
  if(started)return
  if(e.key==='Tab')return
  if(!e.repeat&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&e.key!=='Enter'&&e.key!==' ')playTheme()
  e.stopImmediatePropagation()
  if(!e.repeat&&e.code==='KeyF'&&!e.metaKey&&!e.ctrlKey&&!e.altKey)cover?.react('slime')
  if(!e.repeat&&(e.key==='Enter'||e.key===' ')){e.preventDefault();(document.activeElement===volume?volume:start).click()}
 }
 // Don't carry a held button through a reload, a tab switch or the
 // curtain. Access can be disabled in embedded or non-secure browsers.
 let held=-1
 const resetPad=()=>{
  held=-1
  if(document.hidden){voice.stop();theme?.pause()}
  else if(theme)playTheme()
 }
 document.addEventListener('visibilitychange',resetPad)
 function titlePad(){
  if(started)return
  if(document.hidden)held=-1
  else try{
   const pad=Array.from(navigator.getGamepads()).find(p=>p?.connected&&p.mapping==='standard')
   const down=i=>Number(!!pad?.buttons[i]?.pressed)
   const mask=down(0)|down(9)<<1|down(12)<<2|down(13)<<3|down(1)<<4|down(2)<<5|down(3)<<6
   const hit=mask&~held
   held=mask
   if(hit&2)start.click()
   else if(hit&1)(document.activeElement===volume?volume:start).click()
   else if(hit&96)cover?.react(hit&32?'slime':'knight')
   else if(hit&4)volume.focus({preventScroll:true})
   else if(hit&24)start.focus({preventScroll:true})
  }catch{return}
  if(!started)requestAnimationFrame(titlePad)
 }
 requestAnimationFrame(titlePad)
 window.addEventListener('keydown',key,true)
 root.oncontextmenu=e=>e.preventDefault()
 start.onclick=()=>{
  if(started)return
  if(audio)Foley.prepare()
  started=true;cover?.stop();tone();root.inert=true;root.classList.add('depart')
  resize.disconnect();window.removeEventListener('keydown',key,true)
  stage.inert=!!document.getElementById('arrival')
  setTimeout(()=>{
   root.replaceChildren();root.remove()
   cover?.dispose();cover=null;coverCanvas=null
  },350)
  resolve()
 }
 return {ready,motion,titleSong,handoff,shelf:Foley.shelf,get musicTime(){return theme&&!theme.paused?theme.currentTime:null},get audio(){return audio},get waiting(){return !started}}
})()
