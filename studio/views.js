'use strict'
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
function titlebar(title,...controls){
 return div('bar',typeof title==='string'?el('h1','',title):title,div('spacer'),...controls)
}
function mapPick(){
 const r=current()
 const destinations=[['town','風渡城'],...S.cat.chapters.map(c=>[c.id,c.name])]
 const chooseDest=pick(destinations,r.chapterId||'town',key=>choose(key==='town'?key:key+'-0-0',{open:false}),'選擇地圖')
 const trigger=el('label','map-select',el('h1','',r.name),icon('down',21),chooseDest)
 const mode=typeof r.chapter==='number'
 const sub=mode?
  [pick([...new Map(S.cat.maps.filter(m=>m.chapter===r.chapter).map(m=>[m.mode,m.modeName]))],String(r.mode),v=>choose(r.chapterId+'-'+v+'-'+r.variant,{open:false}),'旅程模式'),
   pick(S.cat.maps.filter(m=>m.chapter===r.chapter&&m.mode===r.mode).map(m=>[m.id,'路線 '+(m.variant+1)]),r.id,v=>choose(v,{open:false}),'路線')]:
  [pick({town:'3D 旅圖',survey:'步行平面圖'},r.id,v=>choose(v,{open:false}),'城鎮視圖')]
 return div('place',trigger,...sub)
}
function drawMapView(){
 const r=current()
 const pointer=button('標記位置',()=>{S.pan=false;$('map-viewport').focus({preventScroll:true});mapPosition();toast('在地圖上點選位置，或用方向鍵移動游標、按 Enter 標記。')},'spot-toggle','pin')
 pointer.id='mark'
 const hand=tool('drag','拖動地圖',()=>{S.pan=!S.pan;mapPosition()},'')
 hand.id='drag'
 const minus=tool('minus','縮小',()=>zoom(.8),'')
 const plus=tool('plus','放大',()=>zoom(1.25),'')
 const pct=button('100%',()=>zoom(0));pct.id='scale'
 pct.title='還原視圖'
 const expand=tool('expand','展開或收起地圖',()=>{
  S.hidden=!$('inspector').hidden;S.drawer=!S.hidden;inspectorMode()
  if(S.compact.matches&&S.drawer)$('inspector').scrollTop=0
 })
 const top=titlebar(mapPick(),div('map-tools',pointer,div('zoom',hand,minus,pct,plus),expand))
 const art=img('/maps/'+stamp()+'/'+r.id+'.webp',r.name+' '+r.kind)
 const layer=div('layer',art);layer.id='map-layer'
 const stage=div('mapstage '+(r.id==='town'?'wide':''),layer,div('maploading',img('mark.svg'),'繪製地圖中…'))
 const hud=span('readout');hud.hidden=true
 const cursor=div('cross',icon('aim',26));cursor.hidden=true
 stage.append(hud,cursor);stage.id='map-viewport';stage.tabIndex=0
 stage.ariaLabel='按一下標記，拖動平移，滾輪縮放。方向鍵移動游標，Enter 放下標記'
 art.onload=()=>stage.querySelector('.maploading')?.remove()
 art.onerror=()=>stage.querySelector('.maploading')?.replaceChildren('地圖讀取失敗。',button('重試',()=>drawMapView(),'outline'))
 const here=document.createDocumentFragment()
 const caption=el('h3','',r.chapter!=null?'戰區':'地標')
 const count=activeNotes(r.id).length
 const show=button(count+' 條意見',()=>{goTab('inbox');S.section='maps';S.status='all';S.priority='';S.query=r.id;drawInbox()},'text','inbox')
 const lower=div('landmark-section',div('row',caption,div('spacer'),count?show:null),here)
 const list=div('landmarks')
 for(const spot of r.spots){
  const [x,z]=r.space==='旅圖'?spot.at:[spot.x,spot.z]
  const [a,b,w,h]=r.bounds
  const mark=F.pointAt(r,(x-a)/w,(z-b)/h)
  const pill=button(spot.name,()=>markPoint(mark),'landmark'+(spot.boss?' boss':''),'pin')
  pill.title=F.where(mark)
  pill.onpointerenter=()=>previewPoint(mark)
  pill.onpointerleave=()=>previewPoint(null)
  list.append(pill)
 }
 lower.append(list)
 $('main').replaceChildren(top,stage,lower)
 decorateMap();mapPosition()
 let drag=null
 const keys={u:.5,v:.5}
 function locate(x,y){
  const rc=layer.getBoundingClientRect()
  return F.pointAt(r,clamp((x-rc.left)/rc.width,0,1),clamp((y-rc.top)/rc.height,0,1))
 }
 stage.onkeydown=e=>{
  if(e.target!==stage)return
  if(e.key==='Enter'){e.preventDefault();return markPoint(F.pointAt(r,keys.u,keys.v))}
  const amount=(e.shiftKey?.05:.01)/S.zoom
  if(e.key==='ArrowUp')keys.v-=amount
  else if(e.key==='ArrowDown')keys.v+=amount
  else if(e.key==='ArrowLeft')keys.u-=amount
  else if(e.key==='ArrowRight')keys.u+=amount
  else return
  e.preventDefault()
  const p=F.pointAt(r,clamp(keys.u,0,1),clamp(keys.v,0,1))
  keys.u=p.u;keys.v=p.v
  const rc=stage.getBoundingClientRect()
  const a=layer.getBoundingClientRect()
  cursor.style.left=(a.left-rc.left+p.u*a.width)+'px';cursor.style.top=(a.top-rc.top+p.v*a.height)+'px'
  cursor.hidden=false;hud.hidden=false;hud.textContent=F.where(p)
 }
 stage.onblur=()=>{cursor.hidden=hud.hidden=true}
 stage.onwheel=e=>{
  if(e.metaKey)return
  if(S.zoom===1&&e.deltaY>0)return
  e.preventDefault()
  const rc=stage.getBoundingClientRect()
  zoom(e.deltaY<0?1.18:1/1.18,(e.clientX-rc.left)/rc.width-.5,(e.clientY-rc.top)/rc.height-.5)
 }
 stage.onpointerdown=e=>{
  if(e.target.closest('button')||!e.isPrimary||e.button===2)return
  if(e.pointerType==='touch'&&S.zoom===1&&!S.pan)return
  drag={x:e.clientX,y:e.clientY,a:S.x,b:S.y,moved:false}
  stage.setPointerCapture(e.pointerId)
 }
 stage.onpointermove=e=>{
  if(drag&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>4)drag.moved=true
  if(drag?.moved){
   S.x=drag.a+(e.clientX-drag.x)/stage.clientWidth
   S.y=drag.b+(e.clientY-drag.y)/stage.clientHeight
   stage.classList.add('grabbing');mapPosition();hud.hidden=true;return
  }
  if(e.pointerType!=='touch'&&!S.pan){
   cursor.hidden=true;hud.hidden=false
   hud.textContent=F.where(locate(e.clientX,e.clientY)).split('，')[0]
  }
 }
 stage.onpointerleave=()=>hud.hidden=true
 stage.onpointercancel=()=>{drag=null;stage.classList.remove('grabbing')}
 stage.onpointerup=e=>{
  if(!drag)return
  stage.classList.remove('grabbing')
  stage.dataset.skip=drag.moved?'1':''
  drag=null
 }
 stage.onclick=e=>{
  if(stage.dataset.skip){stage.dataset.skip='';return}
  if(e.target.closest('button')||S.pan)return
  markPoint(locate(e.clientX,e.clientY))
 }
 stage.oncontextmenu=e=>{
  e.preventDefault()
  if(!e.target.closest('button'))markPoint(locate(e.clientX,e.clientY))
 }
}
function zoom(q,u=0,v=0){
 const last=S.zoom
 S.zoom=q?clamp(last*q,1,4):1
 S.x=u-(u-S.x)*S.zoom/last;S.y=v-(v-S.y)*S.zoom/last
 mapPosition()
}
function mapPosition(){
 const layer=$('map-layer')
 if(!layer)return
 const k=S.zoom,b=(k-1)/2
 S.x=clamp(S.x,-b,b);S.y=clamp(S.y,-b,b)
 layer.style.cssText='transform:translate('+100*S.x+'%,'+100*S.y+'%) scale('+k+');--inverse:'+(1/k)
 $('scale').textContent=Math.round(100*k)+'%'
 $('drag').ariaPressed=String(S.pan);$('mark').ariaPressed=String(!S.pan)
 $('map-viewport').classList.toggle('panning',S.pan||S.zoom>1)
 $('map-viewport').classList.toggle('hand',S.pan)
}
function previewPoint(p){
 const el=$('map-layer')
 el?.querySelector('.ghost')?.remove()
 if(p&&el){
  const ghost=span('map-pin ghost',icon('pin',34))
  ghost.style.left=p.u*100+'%';ghost.style.top=p.v*100+'%'
  el.append(ghost)
 }
}
function decorateMap(){
 const layer=$('map-layer');if(!layer)return
 layer.querySelectorAll('.map-pin').forEach(n=>n.remove())
 function placePin(p,n,selected,stale){
  const label=n?F.noteTitle(n):F.where(p)
  const pin=tool('pin',label,()=>{if(n)choose(n.target.id,{note:n.id});else{S.hidden=false;S.drawer=true;inspectorMode();$('note-text')?.focus()}},'map-pin'+(selected?' chosen':'')+(stale?' stale':''))
  pin.style.left=p.u*100+'%';pin.style.top=p.v*100+'%'
  layer.append(pin)
 }
 for(const n of S.db.notes)if(n.id!==S.edit?.id&&n.id!==S.note&&n.target.id===S.id&&n.point&&F.pending(n.state))
  placePin(n.point,n,false,F.warning(check(n)))
 const n=findNote(S.note),doc=n||S.doc
 if(doc?.point)placePin(doc.point,n,true,F.warning(check(doc)))
}
function markPoint(p){
 if(!S.doc||S.note)choose(S.id,{fresh:true})
 const d=S.doc
 if(!d||d.target.signature!==current().signature)return toast('請先核對地圖版本，再移動標記。')
 d.point=p
 if(d.kind==='comment')d.kind='location'
 S.hidden=false;S.drawer=true
 dirty();decorateMap();drawInspector()
 if(!S.compact.matches)$('note-text')?.focus({preventScroll:true})
}
function stopAudio(keep){
 document.querySelectorAll('audio').forEach(a=>{if(a!==keep&&!a.paused)a.pause()})
 if(S.playing){S.playing.pause();S.playing.removeAttribute('src');S.playing.load();S.playing=null}
 document.querySelectorAll('.is-playing').forEach(n=>{n.classList.remove('is-playing');n.replaceChildren(icon('play',16))})
}
function playTake(k,b){
 const already=b.classList.contains('is-playing')
 stopAudio();if(already)return
 const a=S.playing=new Audio('/fx/'+k+'.mp3?b='+stamp())
 b.classList.add('is-playing');b.replaceChildren(icon('stop',16))
 a.volume=.75
 a.onended=()=>{if(S.playing===a)stopAudio()}
 a.play().catch(e=>{if(S.playing===a){stopAudio();toast('未能播放這段音效。')}})
}
function picture(r,small=false){
 if(r.icon){
  const a=img('/items/'+r.icon+'.png?b='+stamp())
  a.loading='lazy'
  return span('art'+(small?' tiny':''),a)
 }
 return span('art item-icon'+(small?' tiny':''),icon(r.group,small?20:27))
}
function matchRow(r,q){
 return [r.name,r.id,r.kind,...r.tags||[],...r.owners||[],...r.samples||[],r.detail].join(' ').toLowerCase().includes(q.toLowerCase().trim())
}
function listRow(r,fn=()=>choose(r.id)){
 const total=activeNotes(r.id).length
 const body=div('tile-info',el('b','',r.name),span('minor',r.group==='maps'?r.kind:r.id.length<=5?r.id+' · '+r.kind:r.id.startsWith('fx:')?r.id.slice(3):r.kind))
 const item=button('',fn,'tile')
 if(r.samples?.length){
  let take=0
  const sound=tool('play','試聽 '+r.name,e=>{
   e.stopPropagation()
   const stopping=sound.classList.contains('is-playing')
   playTake(r.samples[take],sound)
   if(!stopping)take=(take+1)%r.samples.length
  },'listen')
  if(r.samples.length>1)sound.title='試聽 '+r.name+' · 依次播放 '+r.samples.length+' 個版本'
  const wrap=div('audio-card',sound,item)
  item.append(body)
  if(total)item.append(span('count',total))
  wrap.classList.toggle('picked',r.id===S.id)
  return wrap
 }
 item.append(picture(r),body)
 if(total)item.append(span('count',total))
 item.classList.toggle('picked',r.id===S.id)
 return item
}
function drawCatalogue(){
 const rows=S.cat.rows.filter(r=>r.group===S.tab)
 const kinds=[...new Set(rows.map(r=>r.kind))]
 if(S.filter&&!kinds.includes(S.filter))S.filter=''
 const main=$('main')
 const q=input('搜尋本頁',S.query,'搜尋名稱或編號','search',v=>{S.query=v;update()})
 const bar=titlebar(F.groups[S.tab],div('search',icon('search',17),q))
 const tabs=div('filters'),content=div('tiles')
 function update(){
  for(const b of tabs.children)b.ariaPressed=String(b.dataset.kind===S.filter)
  const filter=rows.filter(r=>(!S.filter||S.filter===r.kind)&&matchRow(r,S.query))
  content.replaceChildren(...filter.map(r=>listRow(r)))
  if(!filter.length)content.replaceChildren(div('empty','找不到相關項目。',button('提出新內容',()=>{const name=S.query;choose('feature:new',{fresh:true});S.doc.kind='add';S.doc.text=name;dirty();drawInspector()},'text')))
 }
 for(const k of ['',...kinds]){
  const b=button(k||'全部',()=>{S.filter=k;update()},'chip')
  b.dataset.kind=k;tabs.append(b)
 }
 main.replaceChildren(div('catalogue-head',bar,tabs),content)
 update()
}
