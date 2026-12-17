'use strict'
const Guidebook=(()=>{
 const $=id=>document.getElementById(id)
 const el={preview:$('preview'),dialog:$('large'),cart:$('cart'),profile:$('profile'),view:$('view')}
 const roman=['I','II','III','IV','V'],names=['第一章','第二章','第三章','第四章','第五章']
 const shrineLabels={chest:'上鎖寶箱',trial:'歷練燈塔',ward:'石碑祝福',spring:'清泉'}
 const prizes={
  chest:'靠近後取得虹晶簇和金幣。金幣數目隨波次提升。',
  trial:'點亮燈塔，清場時額外獲得 2 點天賦點。',
  ward:'靠近後獲得持續 23 秒的護盾，可帶到前方戰區。',
  spring:'回復最多 54 點生命。生命已滿時可取得 6 枚金幣。'
 }
 const measure=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
 const texts=[
  '從藤蔓石門走向木橋。沿花叢跨溪後，石徑會通往開闊的果園與遺跡。',
  '由貝殼碼頭出發。循沙岸和棧橋前進，珊瑚礁旁的支路可繞回主線。',
  '從發光的菌傘下出發。沿深紫小徑穿過孢子窩，藍綠色的水潭可觸發元素效果。',
  '沿雪松林與冰川向上攀升。跨過冰湖，途中會看見結霜的門廊與木屋。',
  '從低處的曦光台逐島登高。白石橋跨越雲層，金色的天球儀指向神域深處。'
 ]
 const lens={span:19.8,zoom:1,get width(){return this.span*this.zoom}}
 const {W,D,clamp}=Atlas
 let s,d,paths,world,focus,section=0,side=null,style='travel',maps={},route=[],levels=[],walk=0
 let loadToken=0,loading=false,running=false,lastFrame=0,clock=0,face='SE',prevPoint=0,selected=null
 const wantsMotion=!matchMedia('(prefers-reduced-motion: reduce)').matches
 function chooseRow(row,attr,n){
  for(const b of row.children)b.setAttribute('aria-pressed',String(b.dataset[attr]===String(n)))
 }
 for(const [j,c] of Atlas.chapters.entries()){
  const btn=document.createElement('button')
  btn.dataset.realm=j
  const label=btn.appendChild(document.createElement('span'))
  label.textContent=roman[j]
  btn.append(c.name)
  btn.onclick=()=>load(j)
  $('chapters').append(btn)
 }
 function base(styleName=style){
  return maps[styleName]??=Cartographer.base(s,d,styleName,8)
 }
 function panel(){
  const p=selected||s.zones[section],camp=!section,prev=s.zones[Math.max(0,section-1)]
  $('spot').textContent=side?shrineLabels[side.kind]:p.name
  $('locator').textContent=side?'◆':section||'＋'
  $('tag').textContent=(side?'支路 '+(side.i+1):camp?'起點':p.boss?'首領戰':'第 '+section+' 波')+'　·　海拔 '+(side? s.height(side.x,side.z):p.h).toFixed(1)+' m'
  $('largeTitle').textContent=s.book.name+'　·　'+$('spot').textContent
  const via=section>0?s.routes[section-1]:null
  let track=via?.bridge?{timber:'木橋',sky:'天橋',stone:'石橋'}[via.bridge.style]:s.steps.some(v=>v.from===section-1)?'石階':'林徑'
  const rise=p.h-prev.h,grade=Math.abs(rise)<.4?'路面平緩':(rise>0?'上升 ':'下降 ')+Math.abs(rise).toFixed(1)+' m'
  const mob=9+2*section+Number(p.boss),boss=p.boss?s.book.boss[section/4-1]:''
  const note=side?'從第 '+side.from+' 波往第 '+(side.from+1)+' 波的岔路。'+prizes[side.kind]:
   camp?texts[s.chapter]:(p.boss?'迎戰'+boss+'。':'沿'+track+'前進約 '+Math.round(via.length)+' m，'+grade+'。')+
    '戰區直徑約 '+p.r*2+' m，共 '+mob+' 名敵人分批出現。'
  $('note').textContent=note
 }
 function changeZoom(f){
  lens.zoom=clamp(f,.7,1.59);$('reset').textContent=Math.round(lens.zoom*100)+'%'
  $('zoom').value=Math.round(lens.zoom*100);lastFrame=0
  readout();drawCart()
 }
 function readout(){
  if(!s||!focus)return
  const pct=(19.8/lens.width*100).toFixed(0)
  $('lens').textContent='視寬 '+lens.width.toFixed(1)+' m　·　角色 '+pct+'%'
  $('coordinates').textContent='X '+focus.x.toFixed(1)+'　Z '+focus.z.toFixed(1)
 }
 function drawCart(){
  if(!s||!focus)return
  const mode=$('battle').checked
  const viewpoint=$('framing').checked&&{x:focus.x,z:focus.z,w:lens.width,d:lens.width*676/1200/Math.sin(38*Math.PI/180)}
  let active=section>0?section:-1
  const opts={selected:side?-1:section,current:active,cleared:-1,view:viewpoint||null,battles:mode,labels:$('names').checked}
  Cartographer.map(el.cart,s,base(),opts)
  const c=el.cart.getContext('2d')
  c.save();c.scale(el.cart.width/W,el.cart.height/D)
  if(side)Cartographer.circle(c,side.x,side.z,4.07,'#ffffff00','#fff1a5',.63)
  if(!selected||measure(focus,selected)>3.2){
   Cartographer.circle(c,focus.x,focus.z,1.96,'#183c4d','#fffee0',.34)
   Cartographer.circle(c,focus.x,focus.z,1.08,'#ffce4e')
  }
  c.restore()
  const left=style==='walk'?'青色可走　棕色有阻擋':style==='relief'?'藍綠低地　淺黃高地':'200 × 180 m'
  $('explain').textContent=mode?'外圈為戰區　內圈觸發戰鬥':left
 }
 // Smooth out the half-metre flow field without skipping through a prop.
 // Visual inspector only. A tour never sends control commands to a game.
 function trace(){
  levels=[];route=[]
  const append=(p,section)=>{
   const z=route.at(-1)
   if(z&&measure(z,p)<.01)return
   route.push({x:p.x,z:p.z,h:s.height(p.x,p.z),dist:z?z.dist+measure(z,p):0,section})
  }
  append(s.zones[0],0);levels.push(0)
  for(const v of s.zones.slice(1)){
   paths.way.find(v.x,v.z)
   const pts=paths.way.path(s.zones[v.i-1].x,s.zones[v.i-1].z)
   for(let j=0;j+1<pts.length;){
    let k=Math.min(j+18,pts.length-1)
    while(k>j+1&&!paths.direct(pts[j].x,pts[j].z,pts[k].x,pts[k].z,.46))k--
    const from=pts[j],to=pts[k],steps=Math.ceil(measure(from,to)/.4)
    for(let t=1;t<=steps;t++)append({x:from.x+(to.x-from.x)*t/steps,z:from.z+(to.z-from.z)*t/steps},v.i)
    j=k
   }
   levels.push(route.at(-1).dist)
  }
  $('size').textContent='主路 '+Math.round(levels.at(-1))+' m'
  $('bridges').textContent=s.bridges.length+' 座橋　·　'+s.shrines.length+' 條支路'
  const h=s.zones.map(v=>v.h)
  $('delta').textContent=Math.min(...h).toFixed(1)+' – '+Math.max(...h).toFixed(1)+' m'
 }
 function profile(){
  const c=el.profile.getContext('2d'),w=555,h=90
  const xx=d=>12+531*(d/levels.at(-1)),max=Math.max(...s.zones.map(p=>p.h))
  const yy=e=>64-52*e/max
  c.save();c.scale(2,2);c.clearRect(0,0,w,h)
  const g=c.createLinearGradient(0,0,0,68)
  g.addColorStop(0,'#e0ab48b3');g.addColorStop(1,'#52aaa327')
  c.beginPath();c.moveTo(12,68)
  for(const p of route)c.lineTo(xx(p.dist),yy(p.h))
  c.lineTo(543,68);c.closePath();c.fillStyle=g;c.fill()
  c.setLineDash([2,4]);c.strokeStyle='#3464505e';c.lineWidth=1
  for(const y of [24,46,68]){c.beginPath();c.moveTo(12,y);c.lineTo(543,y);c.stroke()}
  c.setLineDash([]);c.beginPath()
  for(const p of route)c.lineTo(xx(p.dist),yy(p.h))
  c.strokeStyle='#326357';c.lineWidth=2.35;c.lineJoin='round';c.stroke()
  for(const [j,k] of levels.entries()){
   const x=xx(k),y=yy(s.zones[j].h)
   const color=j===section?'#e26827':s.zones[j].boss?'#a34e24':'#1d685e'
   Cartographer.circle(c,x,y,j===section?6.36:3.95,color,'#fffae7',1.7)
   Cartographer.word(c,j||'＋',x,81,14,color)
  }
  if(running||!selected){
   c.fillStyle='#eb8826';c.fillRect(xx(walk)-1.21,5,2.42,64)
  }
  c.restore()
 }


 function play(flag){
  running=Boolean(flag)
  for(const key of ['travel','walkToggle']){
   const b=$(key)
   b.innerHTML=running?'<svg><use href="#pauseIcon"/></svg><span>暫停預覽</span>':'<svg><use href="#playIcon"/></svg><span>沿路預覽</span>'
   b.setAttribute('aria-pressed',String(running))
  }
  if(running&&(walk>levels.at(-1)-.18||side))walk=side?levels[side.from]:0
  if(running)tour(walk,true)
 }
 function go(n){
  if(!s||loading)return
  play(false);side=null
  section=(n+13)%13;selected=s.zones[section]
  focus=paths.push(selected.x,selected.z);face='SE'
  walk=levels[section]
  if(world)world.snap=true
  readout();drawCart();panel();profile();lastFrame=0
 }
 function tour(t,now=false){
  walk=clamp(t,0,levels.at(-1))
  let a=0,b=route.length-1
  while(a+1<b){
   const j=(a+b)>>1
   if(route[j].dist<=walk)a=j;else b=j
  }
  const p=route[a],q=route[b],f=(walk-p.dist)/(q.dist-p.dist||1)
  selected=side=null
  focus={x:p.x+(q.x-p.x)*f,z:p.z+(q.z-p.z)*f}
  face=['E','SE','S','SW','W','NW','N','NE'][(Math.round(Math.atan2(q.z-p.z,q.x-p.x)/(Math.PI*.25))+8)%8]
  const area=walk<=.01?0:q.section
  if(section!==area||now){section=area;panel()}
  if(now&&world)world.snap=true
  if(!running||Math.abs(prevPoint-walk)>.51||now){
   readout();drawCart();profile();prevPoint=walk
  }
  if(walk===levels.at(-1)&&running)go(12)
 }
 function locate(x,z,snap=true){
  if(!s||loading)return
  const p={x,z},q=[...s.zones,...s.shrines].sort((a,b)=>measure(p,a)-measure(p,b))[0]
  if(snap&&measure(p,q)<(q.kind?4.8:5.7)&&!q.kind){go(q.i);return}
  play(false)
  let near=paths.nearest(x,z)
  side=q.kind&&measure(q,p)<5.1?q:null
  focus=side?paths.push(side.x,side.z):paths.canWalk(x,z)?p:Footpaths.node(near)
  if(world)world.snap=true
  selected=side
  let k=0,best=Infinity
  for(let j=0;j<route.length;j++){
   const r=measure(p,route[j])
   if(r<best){k=j;best=r}
  }
  walk=route[k].dist
  section=side?side.from+1:s.closest(focus.x,focus.z).i
  panel();profile();readout();drawCart();lastFrame=0
 }
 function render(now){
  requestAnimationFrame(render)
  if(!s||loading||document.hidden)return
  if(now-lastFrame<1000/(running||el.dialog.open?45:25))return
  const dt=lastFrame?Math.min(.08,(now-lastFrame)/1000):.021
  lastFrame=now;clock+=dt
  if(running)tour(walk+dt*5.53)
  if(!world)return
  if(!running&&!wantsMotion&&!world.snap&&Math.abs(world.width-lens.width)<.006)return
  const id=running?'A02':'A01',m=model.moves[id],t=(clock*20%m.n)/20
  const dir=face in m.dirs?face:'SE'
  const actors=[]
  const p=s.zones[section]
  if(!side&&p.i>0&&measure(focus,p)<p.r*.8){
   const spots=[[1,-3.46,2.05],[0,-3.75,-2.63],[2,3.2,1.46],[p.boss?[3,6,7][section/4-1]:8,5.07,-2.44]]
   for(const [k,x,z] of spots){
    const dx=p.x+x,dz=p.z+z
    if(Math.hypot(focus.x-dx,focus.z-dz)<1.26||!paths.canWalk(dx,dz,.65))continue
    actors.push({k,x:dx,z:dz,scale:Players3D.size(s.chapter,k),yaw:Math.atan2(focus.x-dx,focus.z-dz),walk:clock*7%12})
   }
  }
  const state={...focus,hero:{role:'knight',branch:'sword',id,dir,t,index:Math.floor(t*20)},time:clock,motion:wantsMotion,mode:'camp',span:lens.width,sites:!section?d.sites:null,actors,preview:true}
  world.frameAt(state,dt);world.render()
 }
 async function load(n){
  if(s&&s.chapter===n&&!loading)return
  const token=++loadToken
  loading=true;play(false)
  $('loading').hidden=false;$('download').disabled=true
  chooseRow($('chapters'),'realm',n)
  const book=Atlas.chapters[n]
  $('volume').textContent=names[n]+'　·　'+book.land
  $('realm').textContent=book.name
  await new Promise(done=>requestAnimationFrame(()=>setTimeout(done,0)))
  if(token!==loadToken)return
  try{
   s=Atlas.survey(n);d=Islands.build(s);paths=Footpaths.network(s,d)
   maps={};trace();base()
   try{
    world??=new HillWorld(el.view)
    world.resize(.82);world.load(s,d)
   }catch(e){
    console.warn(e);world=null;$('fallback').hidden=false
   }
   loading=false
   go(0)
   $('loading').hidden=true;$('download').disabled=false
  }catch(e){
   console.error(e);$('loading').textContent='未能載入地形　'+e.message
  }
 }
 function pressMap(e,snap){
  const r=el.cart.getBoundingClientRect()
  locate(clamp((e.clientX-r.left)/r.width)*W,clamp((e.clientY-r.top)/r.height)*D,snap)
 }
 function pressElevation(e){
  if(!s||loading)return
  const r=el.profile.getBoundingClientRect()
  play(false);tour(((e.clientX-r.left)/r.width*555-12)/531*levels.at(-1),true)
 }
 for(const b of $('layers').children)b.onclick=()=>{
  style=b.dataset.map;chooseRow($('layers'),'map',style);drawCart()
 }
 for(const b of $('cam').children)b.onclick=()=>{
  lens.span=Number(b.dataset.span);chooseRow($('cam'),'span',lens.span);changeZoom(lens.zoom)
 }
 el.cart.onpointerdown=e=>{el.cart.setPointerCapture(e.pointerId);pressMap(e,true)}
 el.cart.onpointermove=e=>{if(el.cart.hasPointerCapture(e.pointerId))pressMap(e,false)}
 el.profile.onpointerdown=e=>{el.profile.setPointerCapture(e.pointerId);pressElevation(e)}
 el.profile.onpointermove=e=>{if(el.profile.hasPointerCapture(e.pointerId))pressElevation(e)}
 for(const id of ['names','framing','battle'])$(id).onchange=drawCart
 $('zoom').oninput=e=>changeZoom(e.target.value/100)
 $('reset').onclick=()=>changeZoom(1)
 $('prev').onclick=()=>go(section-1)
 $('next').onclick=()=>go(section+1)
 $('locate').onclick=()=>go(0)
 $('travel').onclick=$('walkToggle').onclick=()=>{if(!loading&&s)play(!running)}
 $('expand').onclick=()=>{
  if(!s||loading)return
  $('stage').append(el.preview);el.dialog.showModal()
  world?.resize(Math.min(1.64,Math.max(.82,el.preview.clientWidth*(devicePixelRatio||1)/1200)))
  if(world)world.snap=true
 }
 $('closePreview').onclick=()=>el.dialog.close()
 el.dialog.onclose=()=>{
  document.querySelector('.detail').insertBefore(el.preview,document.querySelector('.camera'))
  world?.resize(.82)
  if(world)world.snap=true
 }
 el.preview.onwheel=e=>{e.preventDefault();changeZoom(lens.zoom*Math.exp(clamp(e.deltaY,-112,112)*.0013))}
 addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.target.matches('input'))return
  if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();go(section+(e.key==='ArrowRight'?1:-1))}
  if(e.code==='Space'&&!e.target.matches('button')){e.preventDefault();if(s&&!loading)play(!running)}
 })
 play(false)


 function poster(mode=style,labels=$('names').checked,battles=$('battle').checked){
  const out=document.createElement('canvas')
  out.width=2160;out.height=2130
  const c=out.getContext('2d'),pal=Cartographer.tones[s.chapter]
  const m={travel:'旅圖',walk:'通行圖',relief:'地勢圖'}[mode]
  c.fillStyle='#fcf3da';c.fillRect(0,0,2160,2130)
  c.fillStyle='#173f40';c.fillRect(0,0,2160,171)
  const title=(x,y,text,size,col,align='left',weight=700)=>{
   c.font=weight+' '+size+'px "Avenir Next","PingFang TC",system-ui,sans-serif'
   c.fillStyle=col;c.textAlign=align;c.textBaseline='middle';c.fillText(text,x,y)
  }
  c.save();c.translate(120,86)
  Cartographer.circle(c,0,0,49,'#214e46','#ffd360',5)
  for(let i=0;i<12;i++){
   Cartographer.circle(c,0,-38,i%3?1.5:2.5,'#fff0b0')
   c.rotate(Math.PI/6)
  }
  c.rotate(.55);c.fillStyle='#ff9263';c.fill(new Path2D('M0 -38L-11 0H11Z'))
  c.fillStyle='#ffefbd';c.fill(new Path2D('M0 38L-11 0H11Z'))
  Cartographer.circle(c,0,0,5,'#785732')
  c.restore()
  title(204,63,'FARBOUND　 /　 五境地圖冊　　'+names[s.chapter],28,'#ffdc92')
  title(204,117,s.book.name+'　'+m,55,'#fff8dc')
  title(2080,66,'主路 '+Math.round(levels.at(-1))+' m　·　'+s.shrines.length+' 條支路　·　'+s.bridges.length+' 座橋',34,'#ffedbc','right')
  title(2080,116,'戰區 12　 /　 首領 3　 /　 200 × 180 m',32,'#ccdcd0','right',550)
  const map=document.createElement('canvas');map.width=2000;map.height=1800
  Cartographer.map(map,s,Cartographer.base(s,d,mode,10),{cleared:-1,selected:-1,current:-1,labels,battles})
  c.fillStyle=pal[9];c.fillRect(76,206,2008,1808);c.drawImage(map,80,210)
  title(80,2070,mode==='walk'?'淺青為可通行地面，棕色為障礙物':mode==='relief'?'藍綠為低地，淺黃為高地。格距 10 m':'旗幟為營地　·　皇冠為首領　·　沿細路可到達支路據點',31,'#30514a')
  c.strokeStyle='#173f40';c.lineWidth=5;c.beginPath();c.moveTo(1880,2063);c.lineTo(1880,2085);c.lineTo(2080,2085);c.lineTo(2080,2063);c.stroke()
  title(1980,2060,'20 m',28,'#173f40','center')
  return out
 }
 $('download').onclick=()=>{
  if(!s||loading)return
  const file='Wanderers-Map-'+(s.chapter+1)+'-'+s.book.id+'-'+style+'.png'
  poster().toBlob(blob=>{
   if(!blob)return
   const a=document.createElement('a')
   a.download=file;a.href=URL.createObjectURL(blob);a.click()
   setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  })
 }
 load(clamp((Number(new URLSearchParams(location.search).get('chapter'))|0)-1,0,4))
 requestAnimationFrame(render)
 return {go,load,locate,play,poster,get data(){return s},get world(){return world},get position(){return focus},get running(){return running},get ready(){return !!s&&!loading}}
})()
