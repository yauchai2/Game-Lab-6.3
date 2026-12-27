'use strict'
const $=id=>document.getElementById(id),main=document.querySelector('main'),deals=[...document.querySelectorAll('.deal')]
const C=id=>{const c=$(id).getContext('2d');c.scale(2,2);c.imageSmoothingQuality='high';return c}
const ctx=C('field'),ui=C('ui'),PI=Math.PI,TAU=2*PI
const bound=(v,l,r)=>Math.min(r,Math.max(l,v)),pick=a=>a[Math.floor(Math.random()*a.length)]
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
let sceneFit=1,scale,narrow=false,initialized=false,portraitSlice=1
const meter=C('meters')
onresize=()=>{
 const w=document.documentElement.clientWidth,h=document.documentElement.clientHeight
 const portrait=h>w*1.15
 scale=portrait?Math.min(w/640,h/1392):Math.min(w/1200,h/676)
 main.style.setProperty('--scale',scale)
 const compact=h<535&&w>h*1.39
 main.classList.toggle('lowWide',compact)
 const unit=portrait?Math.min(w/449,h/795):compact?Math.min(w/758,h/396):Math.min(w/484,h/684)
 // Let the paused scene run all the way under the menu even on wider screens.
 const cover=Math.max(w/1200,h/676)/scale
 main.style.setProperty('--unit-px',1/scale+'px')
 sceneFit=portrait?1:cover
 main.style.setProperty('--portrait-fill',Math.max(1,h/(1392*scale)))
 main.classList.toggle('scenicFit',sceneFit>1)
 main.style.setProperty('--scene-cover',cover)
 main.style.setProperty('--settings-scale',unit/scale)
 main.style.setProperty('--whole-width',w/scale+'px')
 main.style.setProperty('--whole-height',h/scale+'px')
 // Leave the HUD at 2×. Match the more expensive action surface to the
 // actual pixel density so an ordinary 1200 px screen avoids 4× overdraw.
 const factor=portrait?2:bound(Math.ceil(scale*(window.devicePixelRatio||1)*4)/4,1,2)
 const changed=portrait!==narrow
 const resizeField=$('field').width!==factor*1200
 if(resizeField){
  $('field').width=1200*factor;$('field').height=676*factor
  ctx.scale(factor,factor);ctx.imageSmoothingQuality='high'
 }
 narrow=portrait
 // wander.css keeps the middle 676 px high. Leave room outside the
 // visible image for screen shake, shadow filtering and safe-area rounding.
 portraitSlice=portrait?Math.min(1,w/h*676/1200+.09):1
 main.classList.toggle('narrow',narrow)
 if(changed){
  $('meters').width=narrow?1280:2400
  $('meters').height=narrow?2784:1352
  meter.scale(2,2)
  if(initialized){cancelTouchLayout();drag=null;renderUI()}
 }
 if(initialized&&world3D){world3D.resize(renderDensity());window.TownGuide?.resize();paintField()}
}
onresize()
function fieldSlice(panel){
 // A co-op host must draw the whole landscape feed for the other device.
 if(!narrow||lab||trial||window.Ferry?.online)return 1
 // A town pack is a transparent drawer over the same portrait camera.
 // Match wander.css, without cropping the atlas, a relay feed or a scene cut.
 const pack=main.classList.contains('scenePack')&&(!modal||modal==='outfit')
 if((panel||modal)&&!pack)return 1
 return main.matches('.narrow:is(.camping,.fighting,.scenePack):not(.cinema,.settingScene,.inLab)')?portraitSlice:1
}
function scenePosition(p){
 return sceneFit===1?p:{x:600+(p.x-600)*sceneFit,y:338+(p.y-338)*sceneFit}
}
function point(e,layer='ui'){
 const r=$(layer).getBoundingClientRect(),k=1200/r.width
 return {x:(e.clientX-r.left)*k,y:(e.clientY-r.top)*k}
}
function camera(){
 const moving=SpellStage.moving()&&cameraKick>0
 const shift=moving&&Contact.offset()
 if(shift){
  const [x,y]=shift
  main.style.setProperty('--jolt',x+'px '+y+'px')
 }else if(moving)main.style.setProperty('--jolt',Math.sin(elapsed*144)*cameraKick*2.8+'px '+Math.sin(elapsed*113)*cameraKick*2+'px')
 else main.style.removeProperty('--jolt')
}
const layers=['background_back','background_part_2','background_part_3','layer_1_back','layer_1_front','layer_2_back_back','layer_2_back_front','layer_2_front','layer_3_back_back','layer_3_back_front_back','layer_3_back_front_front','layer_3_front']
// Ground line in the small creature studies on the recipe cards.
const rivalPivot=[.85,.88,.855,.852,.97,.97,.852,.852,.947]
const images={},pending=[]
function load(key,url){
 const im=images[key]=new Image()
 im.src=window.embedded?.[url]||url
 pending.push(im.decode().catch(()=>{throw Error('無法載入 '+url)}))
}
layers.forEach((k,j)=>j>=5&&load(j,'../scene/layers/_7__'+k+'.png'))

const db=Object.fromEntries(catalog.items.map(i=>[i.id,i]))

function crop(c,id,rect,x,y,w=rect[2],h=rect[3]){
 c.drawImage(images[id],...rect,x,y,w,h)
}
function dot(c,x,y,rx,ry,fill,width=0){
 c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU)
 if(width){c.lineWidth=width;c.strokeStyle=fill;c.stroke()}else{c.fillStyle=fill;c.fill()}
}
function label(c,str,x,y,size,fill='#fffcdf',stroke='#612c10',width=3,maxWidth=Infinity){
 c.save();c.font='1000 '+size+'px Travel,sans-serif';c.textAlign='center';c.textBaseline='middle';c.lineJoin='round'
 if(Number.isFinite(maxWidth)){
  const measured=c.measureText(str).width
  if(measured>maxWidth)c.font='1000 '+(size*maxWidth/measured)+'px Travel,sans-serif'
 }
 if(width){c.strokeStyle=stroke;c.lineWidth=width;c.strokeText(str,x,y)}
 c.fillStyle=fill;c.fillText(str,x,y);c.restore()
}
const gleams=new Map()
function shine(c,x,y,r,color='#ff9c00'){
 if(r<=0||!isFinite(r))return
 let tex=gleams.get(color)
 if(!tex){
  tex=document.createElement('canvas');tex.width=tex.height=96
  const g=tex.getContext('2d')
  // A small pool of light rather than a repeated four-point emblem.
  const halo=g.createRadialGradient(48,48,0,48,48,47)
  halo.addColorStop(0,'#fffef4')
  halo.addColorStop(.12,'#fffbe3')
  halo.addColorStop(.4,color)
  halo.addColorStop(1,'transparent')
  g.globalAlpha=.66;g.fillStyle=halo;g.fillRect(0,0,96,96)
  g.globalAlpha=.91;dot(g,48,48,7,7,'#fffee8')
  gleams.set(color,tex)
 }
 const w=r*1.92;c.drawImage(tex,x-w,y-w,w*2,w*2)
}
function line(c,a,b,color,width=2){
 c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.stroke()
}
let elapsed=0,modal='',phase='ready',wave=1,gold=22,keys={},goal=null,toastTimer
const prep=()=>phase==='ready'||phase==='shop'
function say(msg){
 if(window.Pouch?.visible()){Pouch.note(msg);return}
 $('toast').textContent=msg;$('toast').hidden=false
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,1850)
}
function link(c,a,b){
 c.save();c.shadowColor='#ff8100';c.shadowBlur=14
 line(c,a,b,'#ffac12',5);line(c,a,b,'#ffffdd',2)
 for(let p of [a,b]){dot(c,p.x,p.y,7,7,'#ffae0e');dot(c,p.x,p.y,5,5,'#fff')}
 c.restore()
}
const compass=['E','SE','S','SW','W','NW','N','NE']
const facing=(x,y)=>compass[(Math.round(Math.atan2(y,x)*4/PI)+8)%8]
const vector=dir=>{let a=compass.indexOf(dir)*PI/4;return {x:Math.cos(a),y:Math.sin(a)}}
function resolveDir(id,dir){
 const dirs=Object.keys(model.moves[id].dirs)
 if(dirs.includes(dir))return dir
 return dirs.sort((a,b)=>Math.cos((compass.indexOf(b)-compass.indexOf(dir))*PI/4)-Math.cos((compass.indexOf(a)-compass.indexOf(dir))*PI/4))[0]
}
function knightAt(x,y,id,dir,index,width,markers=false,blend=0,signals){
 const f=Knight.frame(id,dir,index,blend,trial?4:area(),true,signals?.lights),k=width/512
 const px=x+f.ox*k,py=y+(f.oy-f.rise)*k
 dot(ctx,x-9*k,y,62*k,20*k,Knight.available?'#41240c32':'#41240c66')
 dot(ctx,x,y,38*k,12*k,'#33170150')
 ctx.drawImage(f.image,px-256*k,py-352*k,width,width)

 if(signals?.covers.length)signals.body={image:f.image,x:px-256*k,y:py-352*k,width}
 const points=[]
 for(let j=0;j<12;j+=2){
  let p={x:px+(f.points[j]-256)*k,y:py+(f.points[j+1]-352)*k}
  points.push(p)
  if(markers){dot(ctx,p.x,p.y,6,6,'#361432');dot(ctx,p.x,p.y,4,4,['#ffe116','#e2fa07','#44f3fc','#ff6195','#53fe9d','#53fe9d'][j/2])}
 }
 return points
}
let bagOpen=false
const atCamp=()=>prep()&&!bagOpen&&!lab
const ended=()=>phase==='lose'||phase==='victory'
const reviewing=()=>ended()&&modal==='stats'
const showingPanel=()=>prep()&&(bagOpen||!!lab)||modal==='backpack'||reviewing()
function background(){
 if(!initialized||!world3D)return
 syncWorld()
}
function rounded(c,x,y,w,h,r,color){
 c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill()
}
function hud(){
 const fight=phase==='fight'&&modal!=='backpack',camp=atCamp()
 const cx=showingPanel()?342:narrow?343:600
 meter.save()
 if(fight&&screenPulse>0&&SpellStage.moving()){
  const fog=meter.createRadialGradient(narrow?320:600,340,220,narrow?320:600,340,660)
  fog.addColorStop(0,'#ce230400');fog.addColorStop(1,'#d72915')
  meter.globalAlpha=screenPulse;meter.fillStyle=fog;meter.fillRect(0,0,1200,676);meter.globalAlpha=1
 }
 meter.save()
 const showVitals=TravelMenu.hud()
 if(fight&&prefs.minimal&&!trial&&!lab)Wander.vitals(meter)
 if(showVitals>0){
 meter.globalAlpha=showVitals
 meter.translate(6,3);meter.scale(narrow?1:.82,narrow?1:.82)
 dot(meter,57,59,36,36,'#51321c8c')
 GuildHall.badge(meter,job,57,57,39)
 for(const [y,h,w,f] of [[27,23,153,hero.hp/hero.max],[50,23,105,1-hero.dash/hero.dashTime]]){
  rounded(meter,99,y+6,w-2,h-3,10,'#452816b0')
  meter.save();meter.beginPath();meter.rect(96,y+5,w*bound(f,0,1),h);meter.clip()
  crop(meter,7,[72,y,w,h],96,y+5);meter.restore()
 }
 if(!prefs.minimal)label(meter,Math.ceil(hero.hp)+' / '+hero.max,172,43,14,'#fffaf0','#81270c',2)
 if(hero.shield>0)label(meter,'+'+Math.ceil(hero.shield),231,69,16,'#a8fffd')
 if(hero.chill>0)label(meter,'緩速',132,92,15,'#9affff')
 }
 meter.restore()
 if(fight&&showVitals>0){meter.save();meter.globalAlpha=showVitals;energyBar();traitMeter();meter.restore()}
 if(fight&&window.Tide?.arena()){meter.restore();return}
 if(fight)bearingMarkers()
 if(trial&&fight){routeMeter(cx);meter.restore();return}
 const boss=fight&&mobs.find(m=>m.k===3&&m.hp>0)
 const long=camp&&!narrow
 if(boss&&prefs.minimal){
  const x=narrow?320:600,y=narrow?54:30,w=narrow?251:226
  const pct=bound(boss.hp/Math.max(1,boss.max),0,1)
  rounded(meter,x-w/2-2,y-2,w+4,11,6,'#27201cce')
  if(pct>0)rounded(meter,x-w/2,y,Math.max(2,w*pct),7,4,'#ffae66')
  line(meter,{x:x-w*.02,y},{x:x-w*.02,y:y+7},'#71332a',2)
 }else if(!prefs.minimal){
  const w=long?206:narrow?122:147
  const g=meter.createLinearGradient(cx-w,0,cx+w,0)
  g.addColorStop(0,'#2f262000');g.addColorStop(.25,'#27190e74');g.addColorStop(.75,'#27190e74');g.addColorStop(1,'#2f262000')
  meter.fillStyle=g;meter.beginPath();meter.ellipse(cx,38,w,25,0,0,TAU);meter.fill()
  label(meter,atHome()?'風渡城':boss?bossName():camp||showingPanel()?zoneTitle():roadCaption(),cx,34,camp?24:21,'#fffee9','#492d18',3.2)
  if(fight){
   const f=boss?boss.hp/boss.max:stageStats.kills/waveSize
   const w=boss?205:122
   line(meter,{x:cx-w/2,y:56},{x:cx+w/2,y:56},'#3d261dda',8)
   if(f>0)line(meter,{x:cx-w/2,y:56},{x:cx-w/2+w*f,y:56},boss?Seasons.palette[Seasons.profile().elements[Seasons.tier()]][2]:'#ffdc70',4)
   if(boss){
    const split=cx+w*(.48-.5)
    line(meter,{x:split,y:51},{x:split,y:61},'#302116',4)
    line(meter,{x:split,y:51},{x:split,y:61},'#fff3cd',2)
   }
   if(!prefs.minimal)label(meter,(boss?'第 '+wave+' 波　':'')+stageStats.kills+' / '+waveSize,cx,73,14,'#fff7d7','#55351d',3)
  }else{
   label(meter,(atHome()?terrain.book.name+'　':'')+'第 '+wave+(wave<=Dungeons.size()?' / '+Dungeons.size():'')+' 區'+(isBoss()?'　'+bossName():''),cx,61,16,'#fff6d2','#523612',3)
  }
  if(camp||fight&&!prefs.minimal){
   const x=narrow?528:941,y=narrow?108:40
   rounded(meter,x-41,y-15,82,30,15,'#3c210a8a')
   mintToken(meter,x-38,y-13,26,26);label(meter,gold,x+12,y,18,'#fff1b2','#633201',2)
  }
 }
 meter.restore()
}
function clearPanel(){
 TableArrival.sync()
 meter.clearRect(0,0,1200,1392)
 ui.clearRect(0,0,1200,676)
 if(['viewer','guild','outfit','compass','returnTrip'].includes(modal)||ended()&&!reviewing())return
 if(!['book','stats','stars'].includes(modal)&&(!lab||phase==='fight'||selected))hud()
 if(showingPanel()&&window.Pouch?.owns())return
 if(lab&&showingPanel()&&modal!=='backpack'){
  drawTestCase();drawSamples();drawItems()
  return
 }
 if(showingPanel()){
  crop(ui,5,[640,0,513,643],655,17)
  crop(ui,6,[657,0,471,reviewing()?557:617],672,17)
  drawShop();drawItems()
 }
}

// A short-lived clock for the panel canvases. The game clock can be paused
// for a pack inspection. Do not keep repainting a static board after landing.
const TableArrival=(()=>{
 // Use stable piece identity. A move or a recipe animates the changed
 // piece only, even when removing a neighbour shifts every array index.
 let pieces=new Map()
 let last='',goods=null,stamp=0,dealStamp=0,now=0,finish=0,active=false
 function sync(){
  now=performance.now()
  const page=!showingPanel()?'':reviewing()?'record':modal==='backpack'?'read':lab?'lab':phase
  const opening=page!==last
  if(opening){
   stamp=dealStamp=now;finish=page?now+545:0;last=page
  }else if((page==='shop'||page==='lab')&&goods!==offers){
   dealStamp=now;finish=now+535
  }
  goods=offers
  const moving=!prefs.motion||drag?.active||!page
  const next=new Map()
  if(page)for(const i of inventory){
   const prior=pieces.get(i.uid)
   const sign=[i.id,i.x,i.y,i.r,i.l,i.cut,i.extra,i.mate,i.star,i.infused].join('|')
   const changed=!prior||prior.sign!==sign
   const start=opening||moving?null:changed?now:prior.start
   if(start!=null&&start+245>now)finish=Math.max(finish,start+245)
   next.set(i.uid,{sign,start})
  }
  pieces=next
  if(moving)finish=0
  active=!!finish&&now<finish
 }
 function portion(index,deal){
  if(!active)return 1
  if(!deal){
   const start=pieces.get(inventory[index]?.uid)?.start
   if(start!=null)return bound((now-start)/245,0,1)
  }
  const offset=deal?65+index*58:Math.min(index,7)*28
  return bound((now-(deal?dealStamp:stamp)-offset)/285,0,1)
 }
 function place(index,deal,x,y){
  const t=portion(index,deal)
  if(t>=1)return
  const settled=!deal&&pieces.get(inventory[index]?.uid)?.start!=null
  const z=1-t,s=1-(settled?.153:.38)*z*z*z+.099*Math.sin(t*Math.PI)*t
  if(!settled)ui.globalAlpha*=Math.min(1,t*3.4)
  ui.translate(x,y+z*z*(deal?27:settled?-5:15))
  ui.rotate(z*z*(index%2?.058:-.05))
  ui.scale(s,s);ui.translate(-x,-y)
 }
 return {sync,place,portion,pending:()=>active}
})()

