'use strict'
// A local, non-destructive fitting room. Only model geometry and the clip
// library are shared with gameplay. No save slot or player input is written.
const StarStudio=(()=>{
 const ink={
  close:'M6 6 18 18M18 6 6 18', next:'M6 9l6 6 6-6',save:'M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
  reset:'M10 2v2a8 8 0 1 1-5.4 3M4 2.5 10 4 7 9.7M10 12h4m-2-2v4',
  plates:'M2 5v14h5V5H2Zm8 0v14h4V5h-4Zm7 0v14h5V5h-5Z',
  plus:'M5 12h14m-7-7v14',minus:'M5 12h14',
  turn:'M5.7 10C-1 12 1 18 11 18.2L8 15m3 3.2L8 21.4M18.3 10c5.1 1.56 5.1 6.2-2.3 7.9M15.3 7.5a3.3 3.3 0 1 1-6.6 0 3.3 3.3 0 0 1 6.6 0Z',
  field:'m3 8 9-5 9 5-9 5-9-5Zm0 4 9 5 9-5M3 16l9 5 9-5',
  white:'M6 19a9 9 0 1 1 12 0 9 9 0 0 1-12 0Zm2-2L17 8M11 19l8-8m-5 9 6-6',
  drag:'M4 9 1 12l3 3m16-6 3 3-3 3M2 12h4m12 0h4M9 12V6a1.5 1.5 0 1 1 3 0v6l.01-2.3 4.5 1.26v4.6l-2 4h-5l-3.6-6 1.25-1.36 2.1 1.4',
  play:'M7 4 20 12 7 20Z',pause:'M8 5v14m8-14v14'
 }
 const svg=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path '+(k==='play'?'fill="currentColor" ':k==='pause'?'style="stroke-width:4" ':'')+'d="'+ink[k]+'"/></svg>'
 const tones={
  knight:['#ffb576','#ffe2b1','#953916'],warrior:['#91d6df','#cdf9ee','#225563'],mage:['#d0b5ef','#fae3ff','#603883'],
  ranger:['#ffcf76','#ffeda8','#714029'],assassin:['#87d7c6','#bcfff0','#174f51']
 }
 const ring=['E','SE','S','SW','W','NW','N','NE']
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),degrees=a=>Math.round((a*180/Math.PI%360+360)%360)%360
 let node,root,portal,handle,open=false,clearTimer
 const $=id=>root.getElementById(id)
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const compact=matchMedia('(max-width:820px), (max-aspect-ratio:1/1)')
 const landscape=matchMedia('(max-height:520px) and (min-aspect-ratio:5/4)')
 const create=(tag,target,str='')=>{const c=document.createElement(tag);target.append(c);if(str)c.textContent=str;return c}
 function icon(k,id,text,style='soft',label=''){
  return '<button id="'+id+'" class="'+style+'" title="'+text+'" aria-label="'+text+'">'+svg(k)+(label?'<span>'+label+'</span>':'')+'</button>'
 }
 function markup(standalone){
  const emblem='<svg viewBox="0 0 44 44" aria-hidden="true"><path fill="#fff7e8" stroke="#fff7e8" stroke-width="5" d="M22 3 28 15 41 17 31 26 34 39 22 33 10 39 13 26 3 17 16 15Z"/><path fill="#ffb427" stroke="#e58918" stroke-width="2" d="M22 3 28 15 41 17 31 26 34 39 22 33 10 39 13 26 3 17 16 15Z"/><path fill="#ffe984" stroke="none" d="M22 4V23L6 18 17 16ZM22 23 32 37 29 26 40 18Z"/></svg>'
  return '<style>'+portraitStyle+'</style><main id="screen">'
   +'<div class="ring"></div><div class="stars" aria-hidden="true" id="stars"></div>'
   +'<div id="stage" class="stage" role="img"><div id="floor" class="floor"></div><canvas id="figure"></canvas></div>'
   +'<header>'+emblem+'星環照相館</header>'
   +'<section class="info" aria-label="造型"><p class="detail"><span id="folio"></span><span id="subtitle"></span></p><h1 id="title"></h1><div class="gear" id="gear" aria-label="選擇裝備"></div></section>'
   +'<aside class="nudge" aria-label="相機">'+icon('turn','spin','環繞拍攝')+icon('field','tilt','戰場俯視角')
   +'<div class="pair soft">'+icon('plus','larger','拉近','mild')+icon('minus','smaller','拉遠','mild')+'</div>'+icon('reset','reset','回到全身定裝姿勢')+'</aside>'
   +'<section id="views" aria-label="正交視圖"><div id="poseTitle" aria-live="polite"></div><div id="angles"><button>三面</button><button>正面</button><button>側面</button><button>背面</button></div></section>'
   +'<nav aria-label="冒險隊" id="party"></nav>'
   +'<div class="actions">'+icon('play','play','播放動作')+'<div class="track"><div class="menus"><div class="select"><select id="act" aria-label="選擇動作"></select>'+svg('next')+'</div><button id="speed" aria-label="切換播放速度">1×</button></div><input id="strip" type="range" min="0" step="1" value="0" aria-label="動作逐格預覽"></div></div>'
   +'<div class="hint">'+svg('drag')+' 拖動轉身 · 滾輪縮放</div><div id="notice" role="status" class="notice" hidden></div>'
   +'<div class="tools">'+icon('plates','orthos','三視圖  T','soft','三視圖')+icon('white','white','純白背景')+icon('save','save','儲存角色圖','solid','儲存全身圖')
   +(standalone?'':icon('close','close','回到公會'))
   +'<div id="saveMenu" class="saveMenu" hidden><p id="saveCaption">全身構圖　1024 × 1536</p><button id="paper"><i class="swatch"></i>純白背景 PNG</button><button id="alpha"><i class="swatch grid"></i>透明背景 PNG</button></div></div>'
   +'</main>'
 }
 let s={},drag=null,loaded=false,dirty=true,rotating=false,playing=false,prev=0,layout,deadline=0
 function tell(text,delay=1450){
  const el=$('notice');el.hidden=false;el.textContent=text
  clearTimeout(clearTimer)
  clearTimer=setTimeout(()=>el.hidden=true,delay)
 }
 function pressed(button,on){button.setAttribute('aria-pressed',String(on))}
 function spin(on){
  rotating=on;pressed($('spin'),on)
  $('spin').ariaLabel=$('spin').title=on?'停止環繞':'環繞拍攝'
 }
 function play(on){
  playing=on;deadline=0
  $('play').title=$('play').ariaLabel=on?'暫停動作':'播放動作'
  $('play').innerHTML=svg(on?'pause':'play');pressed($('play'),on)
  if(on)s.since=performance.now()
  dirty=true
 }
 function frame(t){
  const a=model.moves[s.action]
  s.t=clamp(t,0,Math.max(0,a.n-(a.loop?.00001:1)))
  const i=Math.floor(s.t+.000001)
  $('strip').value=i
  $('strip').style.setProperty('--tick',100*i/Math.max(1,a.n-1)+'%')
  $('strip').ariaValueText=$('strip').title='第 '+(i+1)+' 格，共 '+a.n+' 格'
  dirty=true
 }
 function action(key,run){
  const a=model.moves[key]
  s.action=key;s.dir=a.dirs.S===undefined?Object.keys(a.dirs).sort((l,r)=>Math.sin(Math.PI*ring.indexOf(r)/4)-Math.sin(Math.PI*ring.indexOf(l)/4))[0]:'S'
  $('act').value=key
  $('strip').max=a.n-1
  frame(0);play(run);resize()
 }
 function choose(role,b=0,reset=false){
  if(!Object.hasOwn(tones,role))role='knight'
  const data=guild[role],g=Gallery[role]
  s.role=role;s.gear=data.kit[b]||data.kit[0];s.g=g
  const style=$('screen').style
  ;['--base','--sun','--accent'].forEach((key,i)=>style.setProperty(key,tones[role][i]))
  $('folio').textContent='0'+(jobs.indexOf(role)+1)
  $('title').textContent=data.name
  $('stage').ariaLabel=data.name+'，'+s.gear.name+'。拖曳改變角度。'
  $('subtitle').textContent=data.title
  for(const btn of $('party').children)pressed(btn,btn.dataset.key===role)
  $('gear').replaceChildren()
  for(const kit of data.kit){
   const btn=create('button',$('gear'),kit.name)
   btn.title=kit.desc;btn.className='mildGear'
   btn.onclick=()=>choose(role,kit.n);pressed(btn,kit.id===s.gear.id)
  }
  const act=$('act')
  act.replaceChildren()
  for(const [i,caption] of actionGroupNames.entries()){
   const opt=create('optgroup',act);opt.label=caption
   for(let k=1;k<=8;k++){
    const key=String.fromCharCode(i+65)+'0'+k
    const o=create('option',opt,actionName(key,role,s.gear.id))
    o.dataset.key=key;o.value=key
   }
  }
  if(reset)home()
  else action(s.action,playing)
  if(s.trio)sheetView(s.angle)
 }
 function home(){
  s.yaw=s.pitch=0;s.zoom=1;s.speed=1
  $('speed').textContent='1×'
  spin(false);pressed($('tilt'),false)
  action('A01',false)
 }
 function party(){
  for(const [i,k] of jobs.entries()){
   const b=create('button',$('party'))
   b.style.setProperty('--tone',tones[k][0]);b.dataset.key=k
   b.title=guild[k].name+'  ·  '+(i+1);b.ariaLabel=guild[k].name
   const canvas=create('canvas',b);canvas.width=canvas.height=178
   const pic=Knight.frame('A01','S',0,0,5,false,undefined,k,Gallery[k].kit,0,true).image
   const f=pic.width/512,w=[162,175,194,169,176][i],x=256+[7,16,1,-12,-6][i],y=[165,164,165,156,167][i]
   canvas.getContext('2d').drawImage(pic,(x-w*.5)*f,(y-w*.5)*f,w*f,w*f,0,0,178,178)
   b.onclick=()=>choose(k)
  }
 }
 function resize(){
  if(!open||!s.g)return
  const r=$('screen').getBoundingClientRect(),w=r.width,h=r.height
  if(s.trio){fitSheet(w,h);return}
  const phone=compact.matches&&!landscape.matches,wide=landscape.matches
  const centerX=phone?w*.461:wide?w*.538:w*.505
  let y=h*(wide?.453:.439),ideal=Math.min(h*(wide?.739:.731),w*.524)
  if(phone){
   const top=root.querySelector('.info').getBoundingClientRect().bottom
   const end=$('party').getBoundingClientRect().top
   ideal=Math.max(115,Math.min((end-top)-28,w*1.036))
   y=(end+top)*.5-6
  }
  // Keep the camera fixed during a clip, including its anticipation.
  const base=s.g.px
  let zoom=1
  if(s.action!=='A01'||s.gear.id!==s.g.kit){
   const long=['lance','maul'].includes(s.gear.id),jump=['H01','H06','H08','E07','D08'].includes(s.action)
   zoom=(long?.848:jump?.825:.934)*(phone?.862:.96)
  }
  const unit=ideal*zoom/(1410/base)*s.zoom
  const extent=unit*6.65
  layout={unit,y,x:centerX,extent,ideal,phone}
  const f=$('figure'),width=Math.max(864,Math.min(1812,Math.round(extent*Math.max(1.65,devicePixelRatio||1)/12)*12))
  if(f.width!==width||f.height!==width)f.width=f.height=width
  Object.assign(f.style,{position:'absolute',width:extent+'px',height:extent+'px',top:y-extent/2+'px',left:centerX-extent/2+'px'})
  $('floor').style.setProperty('--r',ideal*zoom*s.zoom+'px')
  $('larger').disabled=s.zoom>1.875;$('smaller').disabled=s.zoom<.62
  dirty=true
 }
 function look(x,y){
  return x+(y-2)*Math.PI*.25
 }
 function getPhoto(x,y,span,w,h){
  const n=Math.floor(s.t)
  const yaw=look(s.yaw,ring.indexOf(s.dir))
  return Knight.frame(s.action,s.dir,n,s.t-n,5,false,undefined,s.role,s.gear.id,s.pitch,false,{yaw,x,y,span,w,h})
 }
 function draw(){
  if(s.trio){
   const f=$('figure')
   if(!s.stacked)drawSheet(f,s.angle,1)
   else{
    // Keep all three at a uniform scale in a 1 + 2 proof on narrow screens.
    const proof=document.createElement('canvas');proof.width=1774;proof.height=887
    drawSheet(proof,0,1)
    const c=f.getContext('2d')
    c.clearRect(0,0,f.width,f.height)
    c.drawImage(proof,0,0,591,887,296,0,591,887)
    c.drawImage(proof,591,0,1183,887,0,889,1183,887)
   }
   dirty=false;return
  }
  const {unit,x,y}=layout,canvas=$('figure'),c=canvas.getContext('2d'),size=canvas.width
  const mid=(s.g.base-768)/s.g.px
  const horizontal=(512-s.g.center)*Math.cos(s.yaw)/s.g.px
  const offset=mid*Math.cos(s.pitch)+.04*Math.sin(s.pitch)
  const f=getPhoto(horizontal,offset,6.65,size,size)
  c.clearRect(0,0,size,size)
  const dy=-(f.rise-f.oy)/74.635,dx=f.ox/74.635
  c.drawImage(f.image,Math.round(dx*size/6.65),Math.round(dy*size/6.65))
  const floor=$('floor')
  floor.style.left=x-horizontal*unit+'px'
  floor.style.top=y+offset*unit+'px'
  floor.style.transform='translate(-50%,-50%) scaleY('+(1+Math.abs(Math.sin(s.pitch))*2.7)+')'
  floor.style.opacity=Math.max(.16,.85-f.rise/169)
  dirty=false
 }
 function loop(now){
  if(!open)return
  if(!document.hidden){
   const dt=Math.max(0,Math.min(.07,(now-prev)*.001));prev=now
   if(playing&&now>s.since){
    const m=model.moves[s.action]
    const t=deadline?0:s.t+dt*20*s.speed
    deadline=0
    if(m.loop)frame(t%m.n)
    else if(t>=m.n-1){frame(m.n-1);s.since=now+330;deadline=s.since}
    else frame(t)
   }
   if(rotating){s.yaw=(s.yaw+dt*.74)%(2*Math.PI);dirty=true}
   if(dirty&&loaded)draw()
  }
  handle=requestAnimationFrame(loop)
 }
 // Measure the silhouette once at export time. The second, supersampled
 // render is framed in model space, independent of screen size or UI zoom.
 function toggleSheet(on){
  menu(false)
  play(false);spin(false)
  if(on)s.wasWhite=$('screen').classList.contains('white')
  pressed($('white'),$('screen').classList.toggle('white',on||s.wasWhite))
  s.trio=on;s.tap=null;drag=null
  $('screen').classList.toggle('sheet',on)
  const btn=$('orthos')
  pressed(btn,on)
  btn.title=btn.ariaLabel=on?'返回動作預覽  T':'三視圖  T'
  btn.querySelector('span').textContent=on?'動作':'三視圖'
  $('save').querySelector('span').textContent=on?'儲存視圖':'儲存全身圖'
  $('save').title=$('save').ariaLabel=on?'儲存視圖':'儲存角色圖'
  if(on)sheetView(0)
  else{
   $('saveCaption').textContent='全身構圖　1024 × 1536'
   $('stage').ariaLabel=guild[s.role].name+'，'+s.gear.name+'。拖曳改變角度。'
   resize()
  }
 }
 function sheetView(angle){
  s.angle=angle
  const views=$('angles').children
  const name=guild[s.role].name
  for(const [i,b] of [...views].entries())pressed(b,i===angle)
  $('stage').ariaLabel=name+'，'+(angle?views[angle].textContent:'正、側、背三視圖')
  $('poseTitle').textContent=name
  $('saveCaption').textContent=angle?views[angle].textContent+'　1024 × 1536':'三視圖　1774 × 887'
  resize()
 }
 function stepView(delta){sheetView(s.angle?(s.angle-1+3+delta)%3+1:delta>0?1:3)}
 function fitSheet(w,h){
  const bar=$('views').getBoundingClientRect()
  const top=$('orthos').getBoundingClientRect().bottom+Math.max(9,h*.018)
  const space=bar.top-top-Math.max(7,h*.013)
  s.stacked=!s.angle&&space>w*.87
  const ratio=s.angle?2/3:s.stacked?2/3:2
  const height=Math.max(60,Math.min(space,w*.958/ratio))
  const f=$('figure')
  f.width=s.angle?1024:s.stacked?1184:1774
  f.height=s.angle?1536:s.stacked?1776:887
  Object.assign(f.style,{width:height*ratio+'px',height:height+'px',
    left:(w-height*ratio)*.5+'px',top:top+(space-height)*.5+'px'})
  dirty=true
 }
 // On a plate one pixel corresponds to one drafting unit. All three angles
 // use the same rest rig and the same orthographic magnification.
 function drawSheet(canvas,angle,scale,alpha=true){
  const c=canvas.getContext('2d')
  const [cx,side,back,sole,px]=s.g.plan
  const views=[cx,side,back]
  const [w,h]=angle?[1024,1536]:[1774,887]
  c.clearRect(0,0,w,h)
  if(!alpha){c.fillStyle='#fff';c.fillRect(0,0,w,h)}
  c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high'
  for(let i=0;i<3;i++){
   if(angle&&i+1!==angle)continue
   const x0=angle?0:Math.round(w*i/3),x1=angle?w:Math.round(w*(i+1)/3)
   const sample=angle?940:887
   const center={knight:[0,-65,0],warrior:[0,-6,0],mage:[2,-5,0],ranger:[0,-33,0],assassin:[23,-23,-23]}[s.role]
   const x=angle?center[i]/px:((x0+x1)*.5-views[i])/px
   const lens={stand:true,w:(x1-x0)*scale,h:h*scale,yaw:i*Math.PI*.5,
    x,y:(sole-443.5)/px,span:sample/px}
   const frame=Knight.frame('A01','S',0,0,5,false,undefined,s.role,s.gear.id,0,false,lens)
   c.drawImage(frame.image,x0,0,x1-x0,h)
  }
 }
 function saveSheet(alpha){
  const a=document.createElement('a')
  const board=document.createElement('canvas')
  board.width=s.angle?1024:1774;board.height=s.angle?1536:887
  drawSheet(board,s.angle,2,alpha)
  a.href=board.toDataURL('image/png')
  a.download=[s.role,['views','front','side','back'][s.angle],alpha?'clear':'white'].join('-')+'.png'
  document.body.append(a);a.click();a.remove()
  tell('已準備好'+(s.angle?$('angles').children[s.angle].textContent+'圖':'三視圖'))
 }
 function composition(){
  const g=s.g
  const n=600,pad=10
  const p=getPhoto(0,1.3,pad,n,n)
  const temp=document.createElement('canvas');temp.width=temp.height=n
  const c=temp.getContext('2d',{willReadFrequently:true})
  c.drawImage(p.image,0,0)
  const pixels=c.getImageData(0,0,n,n).data
  let l=n,r=0,t=n,b=0
  for(let j=0;j<n;j++)for(let i=0;i<n;i++)if(pixels[4*(j*n+i)+3]>7){
   l=Math.min(l,i);r=Math.max(r,i+1);t=Math.min(t,j);b=Math.max(b,j+1)
  }
  if(l>=r||t>=b)throw Error('empty')
  const m=pad/n
  return [((r+l)*.5-n*.5)*m,1.3+(n*.5-(t+b)*.5)*m,Math.max(1.5*(r-l),b-t)*m*1.086]
 }
 function snap(alpha){
  menu(false)
  try{
   if(s.trio){saveSheet(alpha);return}
   const [x,y,span]=composition()
   const p=getPhoto(x,y,span,2048,3072)
   const canvas=document.createElement('canvas')
   canvas.width=1024;canvas.height=1536
   const ctx=canvas.getContext('2d',{alpha})
   if(!alpha){ctx.fillStyle='#ffffff';ctx.fillRect(0,0,1024,1536)}
   ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high'
   ctx.drawImage(p.image,0,0,1024,1536)
   const name=[s.role,s.gear.id,s.action,String(Math.floor(s.t)+1),degrees(s.yaw),degrees(s.pitch),alpha?'clear':'white'].join('-')+'.png'
   const a=document.createElement('a')
   a.download=name;a.href=canvas.toDataURL('image/png')
   document.body.append(a);a.click();a.remove()
   tell('已準備好'+(alpha?'透明':'白底')+'全身圖')
  }catch{tell('無法儲存圖片，請檢查 WebGL 設定。',4200)}
  dirty=true
 }
 function menu(on){
  $('saveMenu').hidden=!on
  $('save').setAttribute('aria-expanded',String(on))
  if(on){play(false);spin(false);$('paper').focus()}
  else if($('saveMenu').contains(root.activeElement))$('save').focus({preventScroll:true})
 }
 function zoom(amount){
  s.zoom=clamp(amount,.6,1.898);resize()
 }
 function bind(){
  const stage=$('stage')
  const controls={
   orthos:()=>toggleSheet(!s.trio),reset:home,spin:()=>spin(!rotating),larger:()=>zoom(s.zoom*1.18),smaller:()=>zoom(s.zoom/1.18),
   save:()=>menu($('saveMenu').hidden),white:()=>pressed($('white'),$('screen').classList.toggle('white')),
   paper:()=>snap(false),alpha:()=>snap(true),play:()=>play(!playing),
   tilt:()=>{s.pitch=Math.abs(s.pitch-.655)<.02?0:.655;dirty=true;pressed($('tilt'),s.pitch!==0)},
   speed:()=>{s.speed=s.speed===1?.5:s.speed===.5?.25:1;$('speed').textContent=s.speed+'×'}
  }
  for(const [k,fn] of Object.entries(controls))$(k).onclick=fn
  $('act').onchange=e=>action(e.target.value,!reduced.matches)
  $('strip').oninput=e=>{play(false);frame(+e.target.value)}
  $('screen').addEventListener('pointerdown',e=>{if(!e.target.closest('.tools'))menu(false)})
  $('screen').addEventListener('click',e=>{if(!e.target.closest('.tools'))menu(false)})
  ;[...$('angles').children].forEach((b,i)=>b.onclick=()=>sheetView(i))
  stage.ondblclick=()=>s.trio?sheetView(0):home()
  stage.onwheel=e=>{e.preventDefault();if(s.trio)return;zoom(s.zoom*Math.exp(-e.deltaY*(e.deltaMode?.045:.00145)))}
  const gesture=new Map(),pinch=()=>{const [a,b]=gesture.values();return Math.max(12,Math.hypot(a.x-b.x,a.y-b.y))}
  const bindDrag=()=>{
   let p=gesture.values().next().value
   drag=gesture.size>=2?{k:pinch(),zoom:s.zoom}:p?{...p,a:s.yaw,b:s.pitch}:null
  }
  stage.onpointerdown=e=>{
   if(e.button!==0)return
   if(s.trio){s.tap=e.clientX;stage.setPointerCapture(e.pointerId);return}
   gesture.set(e.pointerId,{x:e.clientX,y:e.clientY})
   stage.setPointerCapture(e.pointerId);stage.classList.add('drag')
   spin(false);bindDrag()
  }
  stage.onpointermove=e=>{
   if(!drag||!gesture.has(e.pointerId))return
   gesture.set(e.pointerId,{x:e.clientX,y:e.clientY})
   if(gesture.size>1){zoom(drag.zoom*pinch()/drag.k);return}
   s.yaw=(drag.a+(e.clientX-drag.x)*5.94/layout.ideal)%(2*Math.PI)
   s.pitch=clamp(drag.b+(e.clientY-drag.y)*2.44/layout.ideal,-.35,1.05)
   pressed($('tilt'),s.pitch>.55);dirty=true
  }
  stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=e=>{
   if(s.trio&&e.type==='pointerup'&&s.tap!=null){
    const diff=e.clientX-s.tap
    if(Math.abs(diff)>32)stepView(diff>0?-1:1)
    else if(s.angle)sheetView(0)
    else{
     const r=$('figure').getBoundingClientRect()
     if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)
       sheetView(s.stacked?(e.clientY<r.top+r.height*.5?1:e.clientX<r.left+r.width*.5?2:3):clamp(1+Math.floor((e.clientX-r.left)*3/r.width),1,3))
    }
    s.tap=null
   }
   gesture.delete(e.pointerId);bindDrag()
   if(!gesture.size)stage.classList.remove('drag')
  }
  window.addEventListener('keydown',onKey,true)
 }
 function onKey(e){
   if(!open||e.metaKey||e.altKey||e.ctrlKey)return
   e.stopPropagation()
   if(e.code==='Escape'){
    e.preventDefault()
    if(!$('saveMenu').hidden){menu(false);$('save').focus()}
    else if(s.trio)toggleSheet(false)
    else if($('close'))close()
    else home()
    return
   }
   const tag=e.composedPath()[0].tagName
   if(tag==='SELECT'||tag==='INPUT'||tag==='BUTTON'&&['Space','Enter'].includes(e.code))return
   if(/^Digit[1-5]$/.test(e.code))choose(jobs[Number(e.code.at(-1))-1])
   else if(e.code==='KeyT')toggleSheet(!s.trio)
   else if(s.trio){
    if(e.code==='ArrowLeft'||e.code==='ArrowRight')stepView(e.code==='ArrowRight'?1:-1)
    else if(e.code==='KeyR')sheetView(0)
    else return
   }
   else if(e.code==='Space')play(!playing)
   else if(e.code==='KeyR')home()
   else if(e.code==='ArrowLeft'||e.code==='ArrowRight'){spin(false);s.yaw+=Math.PI/4*(e.code==='ArrowLeft'?-1:1);dirty=true}
   else if(e.code==='Comma'||e.code==='Period'){play(false);frame(Math.floor(s.t)+(e.code==='Comma'?-1:1))}
   else if(e.key==='+'||e.key==='-')zoom(s.zoom*(e.key==='+'?1.16:.862))
   else return
   e.preventDefault()
 }
 function close(){
  if(!open)return
  open=loaded=false;drag=null
  cancelAnimationFrame(handle);clearTimeout(clearTimer)
  window.removeEventListener('resize',resize)
  window.removeEventListener('keydown',onKey,true)
  if(portal.open)portal.close()
  portal.remove();portal=root=node=null
 }
 function show(key,branch=0,standalone=false){
  if(open)return
  portal=document.createElement(standalone?'div':'dialog')
  portal.ariaLabel='星環照相館'
  portal.style.cssText='position:fixed;inset:0;max-height:none;max-width:none;width:100%;height:100%;margin:0;padding:0;border:none;background:#ffe1b9;overflow:hidden'
  document.body.append(portal)
  node=create('div',portal);root=node.attachShadow({mode:'open'})
  node.tabIndex=-1
  if(!standalone){
   portal.oncancel=e=>{e.preventDefault();close()}
   portal.showModal()
  }
  root.innerHTML=markup(standalone)
  portal.onkeydown=portal.onkeyup=portal.onwheel=e=>e.stopPropagation()
  if(!standalone)$('close').onclick=close
  open=true
  if(!Knight.available){
   $('screen').innerHTML='<p class="fallback">照相館需要 WebGL 2。請使用已開啟硬件加速的瀏覽器。'+(standalone?'':'<br><br><button class="soft" id="back">　返回公會　</button>')+'</p>'
   if($('back'))$('back').onclick=close
   return
  }
  for(const [x,y,z] of [[17,19,14],[20,20,6],[31,23,35],[66,16,13],[71,21,32],[70,18,8],[81,31,10],[75,68,19],[79,63,7],[15,73,27],[17,74,7],[24,67,11],[34,59,17],[62,59,10]]){
   const i=create('i',$('stars'))
   i.style.cssText='top:'+y+'%;left:'+x+'%;--s:'+z+'px;animation-delay:-'+x%6+'s'
  }
  s={};deadline=0
  bind();party();choose(key,branch,true);resize()
  loaded=true
  pressed($('white'),false);pressed($('orthos'),false);menu(false)
  if(standalone&&location.hash==='#views')toggleSheet(true)
  window.addEventListener('resize',resize)
  prev=performance.now();draw();handle=requestAnimationFrame(loop)
  node.focus({preventScroll:true})
 }
 return {open:show,get active(){return open}}
})()
