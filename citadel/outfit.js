'use strict'
// The smaller city board is a projection of the actual eight-by-seven field grid.
// A draft is never written out until the complete replacement fits.
const Outfit=(()=>{
 const root=$('outfit')
 let entering=false,pack=[],list=[],undoList=[],focus=null,rot=0,field,info,caption,full,pointer=null,ghost=null,g,size,bounds
 const by=id=>pack.find(i=>i.id===id)
 const cellAt=(x,y,bag=pack)=>bag.find(i=>cells(i).some(([u,v])=>x===u&&y===v))
 function open(wish){
  if(!atHome()||drag)return
  pack=Voyage.layout();list=Voyage.stock()
  undoList=[];pointer=null;g=Voyage.growth()
  focus=list.includes(wish)?wish:g.n===0?'C07':pack.find(skill).id;rot=by(focus)?.r||0
  entering=true;openModal('outfit')
  sound('bag')
 }
 function show(){
  root.replaceChildren()
  const title=node('header',root)
  const hero=GuildHall.bust(job)
  title.append(hero)
  const words=node('div',title)
  node('h2',words,'出發旅裝')
  node('span',words,profession().name+'　·　'+discipline().name)
  full=node('div',title,null,'kitCount')
  closeIcon(title,leave)
  const wrap=node('div',root,null,'kitPair')
  const left=node('div',wrap,null,'satchel')
  const all=[]
  for(let y=0;y<7;y++)for(let x=0;x<8;x++)if(openCell(x,y))all.push([x,y])
  const xx=all.map(a=>a[0]),yy=all.map(a=>a[1])
  const l=Math.min(...xx),t=Math.min(...yy)
  const w=Math.max(...xx)-l+1,h=Math.max(...yy)-t+1
  bounds={l,t,w,h}
  size=Math.floor(Math.min(narrow?118:94,(narrow?493:380)/w,(narrow?430:318)/h))
  field=node('div',left,null,'kitGrid')
  field.role='group';field.ariaLabel='隨身背包，共 '+g.count+' 格'
  field.style.width=w*size+'px';field.style.height=h*size+'px'
  for(const [x,y] of all){
   const tile=button(field,null,()=>tap(x,y),'kitCell')
   tile.dataset.slot=x+'-'+y
   Object.assign(tile.style,{left:(x-l)*size+2+'px',top:(y-t)*size+2+'px',width:size-4+'px',height:size-4+'px'})
   tile.onpointerdown=e=>{const i=cellAt(x,y);if(i)grab(e,i.id,[x-i.x,y-i.y])}
   tile.onkeydown=e=>{
    const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.code]
    if(!d)return
    e.preventDefault();tileFor(x+d[0],y+d[1])?.focus()
   }
  }
  caption=node('span',left,null,'kitStatus')
  caption.role='status'
  const right=node('div',wrap,null,'kitBench')
  const group=node('div',right,null,'kitShelf')
  group.role='group';group.ariaLabel='可攜帶物品'
  for(const [j,id] of list.entries()){
   const b=button(group,'',()=>pickItem(id),'shelfItem')
   b.dataset.stock=id
   const mark=Relics.imprint(id)
   b.title=b.ariaLabel=Relics.title({id,...mark})
   if(mark.stamp)b.classList.add('wished')
   b.style.setProperty('--delay',j*23+'ms')
   b.onpointerdown=e=>grab(e,id)
   icon(b,id)
  }
  info=node('div',right,null,'kitInfo')
  const tools=node('footer',root)
  const again=button(tools,'復原',undo,'soft','back')
  again.id='kitUndo';again.title='復原上一步（Z）'
  button(tools,'預設',()=>storePack(Voyage.standard(),'已換回基本配置'),'soft')
  if(Spring.ready())button(tools,'收藏工坊',()=>Spring.open(),'teal').id='visitSpring'
  const note=node('small',tools,null,'growthHint')
  const nw=[...Array(8)].map((_,n)=>Voyage.growth({...profile,legacyRank:n})).find(a=>a.n>g.n&&(a.count>g.count||a.max>g.max))
  note.textContent=nw?Voyage.unlock(nw.n)+'　'+(nw.count>g.count?'背包 '+nw.count+' 格':'可帶 '+nw.max+' 件'):g.count===56?'背包已全開':'在天賦頁擴充側袋'
  const go=button(tools,'整備完成',leave,'green','next')
  go.id='kitDone'
  paint(null,entering);entering=false
  if(!saveOK)message('暫時無法儲存，請在選單匯出存檔。')
 }
 const tileFor=(x,y)=>field.querySelector('[data-slot="'+x+'-'+y+'"]')
 function paint(recent,arrival=false){
  const current=by(focus)
  full.textContent=pack.length+' / '+g.max+' 件　·　'+pack.flatMap(cells).length+' / '+(g.n<3?g.count:Math.floor(g.count*.75))+' 格'
  for(const b of root.querySelectorAll('[data-stock]')){
   b.classList.toggle('inKit',!!by(b.dataset.stock))
   b.ariaPressed=String(b.dataset.stock===focus)
   b.ariaLabel=db[b.dataset.stock].name+(by(b.dataset.stock)?'，已攜帶':'')
  }
  field.querySelectorAll('.worn,.kitJoin').forEach(el=>el.remove())
  for(const el of field.querySelectorAll('.kitCell')){
   const [x,y]=el.dataset.slot.split('-').map(Number)
   const piece=cellAt(x,y)
   el.classList.toggle('marked',piece?.id===focus)
   el.ariaLabel=String.fromCharCode(65+x)+(y+1)+'，'+(piece?db[piece.id].name:'空格')
  }
  for(const [j,i] of pack.entries()){
   const a=icon(field,i.id,'worn')
   locate(a,i,size,(i.x-bounds.l)*size,(i.y-bounds.t)*size)
   if(arrival&&prefs.motion){
    a.classList.add('arriving')
    a.style.setProperty('--delay',(70+j*46)+'ms')
   }else if(i.id===recent&&prefs.motion)a.animate([{scale:'.76',filter:'brightness(1.5)'},{scale:'1.12',offset:.55},{scale:'1'}],{duration:290})
  }
  const permanent=pack.map((i,j)=>({...i,l:1,uid:j+1}))
  const joins=[]
  for(const [j,a] of permanent.entries())for(const b of permanent.slice(j+1)){
   const p=edge(a,b)
   if(!p||!linked(a,b,permanent))continue
   const light=node('span',field,null,'kitJoin')
   light.setAttribute('aria-hidden','true')
   if(prefs.motion&&(arrival||recent===a.id||recent===b.id)){
    light.classList.add('joining')
    light.style.animationDelay=arrival?180+46*permanent.indexOf(b)+'ms':'72ms'
   }
   const top=cell(bounds.l,bounds.t)
   Object.assign(light.style,{left:(p.x-top.x)/53*size+'px',top:(p.y-top.y)/52*size+'px'})
   if(a.id===focus||b.id===focus)joins.push(db[(a.id===focus?b:a).id].name)
  }
  $('kitUndo').disabled=!undoList.length;info.replaceChildren()
  const h=node('h3',info)
  const preview=icon(h,focus)
  preview.style.rotate=rot*90+'deg'
  const i={id:focus,l:1,...Relics.imprint(focus)}
  node('b',h,Relics.title(i)+(i.plus?' +'+i.plus:''))
  node('small',h,Voyage.slot(focus)+(current?' · 已攜帶':''))
  textLine(info,(gear(i)?equipmentText(i):db[focus].effect)+(i.mods?'　◆ '+Foundry.lines(i):i.stamp?'　◆ '+Relics.lines(i):''))
  const actions=node('div',info,null,'kitAct')
  supplySwitch(actions,focus,()=>paint())
  if(db[focus].area>1)button(actions,'旋轉',rotate,'soft','rotate').title='旋轉（R）'
  if(current&&skill(current)&&current!==pack.find(skill)){
   button(actions,'設為首招',()=>{
    const parts=pack.filter(i=>i!==current)
    parts.splice(parts.findIndex(skill),0,current)
    storePack(parts,'已設為首招')
   },'teal').id='kitFirst'
  }
  if(!current){
   const q=best(focus)
   if(q?.lost)textLine(info,db[q.lost].name+' → '+db[focus].name+'　·　下次出發生效','swap13')
   const b=button(actions,q?.lost?'換下'+db[q.lost].name:q?'放入背包':'沒有空位',quick,'teal')
   b.disabled=!q;b.id='kitQuick'
  }else if(Voyage.valid(pack.filter(a=>a!==current),job,run.stance)){
   button(actions,'收回',removeItem,'soft').id='kitRemove'
  }else node('span',actions,current.id[0]==='W'?'職業武器':'保留至少一招')
  message(joins.length?'已連結　'+joins.join('、'):support(i)?'貼近相容技能的邊緣才會生效':'每次出發攜帶　·　拖放編排')
 }
 function locate(img,i,u,x,y){
  const m=mask(i)
  Object.assign(img.style,{left:(x+m[0].length*u*.5)+'px',top:(y+m.length*u*.5)+'px',width:db[i.id].width*u*.91+'px',height:db[i.id].height*u*.91+'px',transform:'translate(-50%,-50%) rotate('+i.r*90+'deg)'})
 }
 function message(msg,error=false){
  caption.textContent=msg;caption.classList.toggle('oops',error)
 }
 function storePack(a,msg,recent=focus,record=true){
  if(!a||!Voyage.commit(a))return message('保留職業武器及至少一個技能',true)
  if(record&&JSON.stringify(pack)!==JSON.stringify(a)){
   undoList.push(pack)
   if(undoList.length>24)undoList.shift()
  }
  pack=Voyage.copy(a);rot=by(focus)?.r||0
  paint(recent);message(msg+'　·　'+(saveOK?'已儲存':'暫未存檔'))
  sound('drop')
 }
 function undo(){
  if(undoList.length)storePack(undoList.pop(),'已復原',null,false)
 }
 function removeItem(){
  if(by(focus))storePack(pack.filter(it=>it.id!==focus),'已收回')
 }
 function pickItem(id){
  focus=id;rot=by(id)?.r||0;paint();sound('pick')
 }
 // Always try free cells first. At the item limit change only ONE explicitly
 // named piece. Moving two owned items is a genuine swap and never discards one.
 function linked(a,b,bag){
  return supports(a,b,bag)||supports(b,a,bag)||gearLink(a,b,bag)||gearLink(b,a,bag)||pathHint(a,b)||pathHint(b,a)
 }
 // A move or a rotation must not silently change the primary skill.
 function preserveOrder(proposal){
  const lost=pack.findIndex(i=>!proposal.some(o=>o.id===i.id))
  const rank=i=>{const j=pack.findIndex(o=>o.id===i.id);return j>=0?j:lost<0?pack.length:lost}
  return proposal.sort((a,b)=>rank(a)-rank(b))
 }
 function best(id){
  const matching=q=>Voyage.slot(q.id)===Voyage.slot(id)?0:1
  const old=by(id)
  const removals=old?[old]:[...(pack.length<g.max?[null]:[]),...pack.slice().reverse().sort((a,b)=>matching(a)-matching(b))]
  const valid=i=>Voyage.valid(i,job,run.stance)
  for(const lose of removals){
   if(lose?.id[0]==='W'&&!old)continue
   const a=pack.filter(i=>i!==lose)
   const spots=[]
   for(let i=0;i<(old?1:4);i++){
    const r=(rot+i)%4
    for(let y=0;y<7;y++)for(let x=0;x<8;x++){
     const q={id,x,y,r}
     if(!cells(q).every(([u,v])=>openCell(u,v)))continue
     if(cells(q).some(([u,v])=>cellAt(u,v,a)))continue
     const proposed=preserveOrder([...a,q])
     if(!valid(proposed))continue
     const near=a.filter(t=>edge(q,t)&&linked(q,t,proposed)).length
     const dist=lose?Math.abs(x-lose.x)+Math.abs(y-lose.y):Math.abs(x-3)+Math.abs(y-3)
     spots.push({score:i*40+dist-near*8,list:proposed,lost:lose?.id})
    }
    if(spots.length)return spots.sort((a,b)=>a.score-b.score)[0]
   }
  }
 }
 function quick(){
  const q=best(focus)
  if(q)storePack(q.list,'已帶上'+db[focus].name)
 }
 function candidate(piece){
  const cur=by(piece.id)
  const others=pack.filter(i=>i!==cur)
  const hits=[...new Set(cells(piece).map(([u,v])=>cellAt(u,v,others)).filter(Boolean))]
  if(hits.length>1)return
  const a=others.filter(i=>i!==hits[0])
  if(cur&&hits.length){
   a.push({...hits[0],x:cur.x,y:cur.y})
  }
  const proposed=preserveOrder([...a,piece])
  if(Voyage.valid(proposed,job,run.stance))return proposed
 }
 function rotate(){
  if(db[focus].area===1)return
  const was=rot;rot=(rot+1)%4
  if(pointer){
   const [x,y]=pointer.anchor
   pointer.anchor=[mask({id:focus,r:was}).length-1-y,x]
   pointer.dragging=true;hover(pointer)
  }else if(by(focus)){
   const a=best(focus)
   if(a)storePack(a.list,'已旋轉')
   else{rot=was;message('沒有足夠空間旋轉',true)}
  }else{paint();sound('pick')}
 }
 function tap(x,y){
  const i=cellAt(x,y)
  if(i){pickItem(i.id);return}
  for(const [dx,dy] of offsets({id:focus,r:rot})){
   const q=candidate({id:focus,r:rot,x:x-dx,y:y-dy})
   if(q){storePack(q,'已放好');return}
  }
  message('請預留空位，或把物品拖到要換下的物品上',true)
 }
 function grab(e,id,anchor){
  if(pointer||e.button!==0||modal!=='outfit')return
  if(id!==focus)pickItem(id)
  pointer={id:e.pointerId,target:e.currentTarget,anchor:anchor||offsets({id,r:rot})[0],clientX:e.clientX,clientY:e.clientY,sx:e.clientX,sy:e.clientY}
 }
 function hover(e){
  const p=pointer
  if(!p||modal!=='outfit'||e!==p&&e.pointerId!==p.id)return
  p.clientX=e.clientX;p.clientY=e.clientY
  if(!p.dragging&&Math.hypot(p.clientX-p.sx,p.clientY-p.sy)<5)return
  p.dragging=true
  const rect=field.getBoundingClientRect(),base=root.getBoundingClientRect()
  const u=rect.width/bounds.w
  const [dx,dy]=p.anchor
  const x=Math.floor((p.clientX-rect.left)/u)+bounds.l-dx,y=Math.floor((p.clientY-rect.top)/u)+bounds.t-dy
  const piece={id:focus,x,y,r:rot}
  ghost??=icon(root,focus,'kitLift')
  locate(ghost,piece,size,(p.clientX-base.left)/scale-(dx+.5)*size,(p.clientY-base.top)/scale-(dy+.5)*size)
  p.proposal=candidate(piece)
  for(const t of field.querySelectorAll('.kitCell'))t.classList.remove('can','bad')
  for(const [u,v] of cells(piece))tileFor(u,v)?.classList.add(p.proposal?'can':'bad')
  const out=p.proposal&&pack.find(i=>!p.proposal.some(j=>i.id===j.id))
  message(out?'換下'+db[out.id].name:p.proposal?'鬆手放好':'不能放在這裡',!p.proposal)
 }
 function cancel(){
  pointer=null;ghost?.remove();ghost=null
  if(!field)return
  field.querySelectorAll('.kitCell').forEach(t=>t.classList.remove('can','bad'))
 }
 let preventClick=false
 root.addEventListener('click',e=>{
  if(preventClick&&e.detail){e.stopImmediatePropagation();e.preventDefault();preventClick=false}
 },true)
 root.addEventListener('pointerdown',()=>preventClick=false,true)
 window.addEventListener('pointermove',hover)
 function release(e){
  if(!pointer||e.pointerId!==pointer.id)return
  const p=pointer
  if(p.dragging)hover(e)
  cancel()
  if(p.dragging&&modal==='outfit'){
   preventClick=e.pointerId>=0
   if(p.proposal)storePack(p.proposal,'已放好')
   else{rot=by(focus)?.r||0;paint();message('位置不合，已放回原位',true)}
  }else if(e.pointerId<0&&modal==='outfit')p.target?.click()
 }
 window.addEventListener('pointerup',release)
 window.addEventListener('pointercancel',cancel)
 window.addEventListener('blur',cancel)
 function keydown(e){
  if(e.repeat)return
  const act={KeyR:rotate,KeyZ:undo,KeyB:leave,Backspace:removeItem,Delete:removeItem}[e.code]
  if(act){e.preventDefault();act()}
 }
 function inspectTile(b){
  const piece=b.dataset.slot?cellAt(...b.dataset.slot.split('-').map(Number)):by(b.dataset.stock)
  const id=b.dataset.stock||piece?.id
  if(!id)return null
  return {i:{id,l:1,...Relics.imprint(id)},worn:!!piece,select:()=>pickItem(id)}
 }
 return {inspectTile,get dragging(){return !!pointer},show,open,cancel,keydown,rotate,hover,release,
  owns:id=>pointer?.id===id,get stride(){return size}
 }
})()
