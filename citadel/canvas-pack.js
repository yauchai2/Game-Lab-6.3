'use strict'
// One felt bag, two owners. Travel gear is a saved plan. Field pieces are
// instances, with sockets, a reserve and a reversible one-of-four choice.
window.Pouch=(()=>{
 const city=$('outfit'),trail=node('section',document.body,null,'pouch')
 document.body.append(city)
 trail.id='carry';trail.hidden=true;trail.role='dialog';trail.ariaModal='true';trail.ariaLabel='背包'
 const homeKit=()=>modal==='outfit'
 const view=()=>modal==='backpack'
 const owns=()=>!lab&&!trial&&(phase==='shop'&&bagOpen||homeKit()||view()||reviewing())
 const visible=()=>owns()&&(homeKit()||view()||!modal&&phase==='shop'&&!TrailUI.active()&&!FieldTools.playing)
 const choice=()=>homeKit()?Outfit.item():storeItem||selected
 const unpicked=()=>!bought&&!modal&&phase==='shop'
 let root,grid,drawer,expanded=false,screen='',bounds,hold,openInfo=false,dossierBox=null,suppressClick=false
 let hovering,hoverTimer,notice,noticeTimer,restoreDrawer=false
 const grabs=new WeakMap()
 const tile=(x,y)=>grid?.querySelector('[data-slot="'+x+'-'+y+'"]')
 const iconButton=(parent,txt,act,symbolId,cls='')=>{
  const b=button(parent,'',act,cls,symbolId)
  b.title=b.ariaLabel=txt
  return b
 }
 const note=t=>{
  if(!notice||!notice.isConnected)return
  clearTimeout(noticeTimer);notice.textContent=t;notice.hidden=false
  noticeTimer=setTimeout(()=>{notice.hidden=true},2210)
 }
 function close(){
  cancel()
  if(modal)leave()
  else if(phase==='shop')TrailUI.reopen()
 }
 function toggle(){
  if(hold)return
  if(expanded){
   if(homeKit())Outfit.select(null)
   else resetChoice()
  }
  expanded=!expanded;openInfo=false;sync()
 }
 function pick(i,kind,j){
  if(hold)return
  if(homeKit())Outfit.select(i?.id)
  else if(kind==='offer')chooseShop(j)
  else{resetChoice();selected=i}
  expanded=true;openInfo=false;sound('pick');sync()
 }
 function rotate(){
  if(view())return
  if(hold){
   const h=mask(hold.q).length
   ;[hold.dx,hold.dy]=[h-1-hold.dy,hold.dx]
   hold.q.r=(hold.q.r+1)%4;hold.moved=true;move(hold.last)
  }else if(homeKit())Outfit.rotate()
  else rotateItem()
 }
 function place(i,q,slot=-1,swap=null){
  if(!i||view())return false
  if(homeKit()){
   const list=Outfit.candidate({x:q.x,y:q.y,id:i.id,r:q.r})
   if(!list)return false
   Outfit.select(i.id);return Outfit.storePack(list)
  }
  if(swap)return exchange(i,q,slot,swap)
  return commitPlacement(i,q,slot)
 }
 function tap(x,y){
  const i=at(x,y),target=choice()
  if(i){
   if(!homeKit()&&!view()&&target&&isCut(target)&&accepts(target.id,i))return socketGem(target,i)
   return pick(i)
  }
  if(!target&&!expanded)return toggle()
  if(!target||view())return
  for(const [dx,dy] of offsets(target)){
   const p={...target,x:x-dx,y:y-dy}
   if(fits(p,target)&&place(target,p))return
  }
  note('這裡放不下')
 }
 function drawItem(i,n){
  const m=mask(i),w=m[0].length,h=m.length
  const pic=icon(grid,i.id,'worn')
  pic.alt='';pic.draggable=false;pic.dataset.uid=i.uid
  const cx=(i.x-bounds.x+w*.5),cy=(i.y-bounds.y+h*.5)
  Object.assign(pic.style,{
   left:cx*100/bounds.w+'%',top:cy*100/bounds.h+'%',
   width:'calc(var(--cell) * '+((i.r%2?h:w)*.92)+')',height:'calc(var(--cell) * '+((i.r%2?w:h)*.92)+')',
   transform:'translate(-50%,-50%) rotate('+i.r*90+'deg)'
  })
  const t=tile(...cells(i)[0])
  if(!t)return
  if(i.l>1||i.mate||i.infused||i.star)node('b',t,i.l>1?'×'+i.l:i.mate?'∞':'+','levelTag')
  if(i.stamp||i.rune11?.grade>1)node('i',t,null,'shineTag')
  if(i.cut||i.extra)icon(t,i.cut||i.extra,'cutTag')
 }
 function joins(){
  for(const [n,a] of inventory.entries())for(const b of inventory.slice(n+1)){
   const p=edge(a,b)
   if(!p||!(supports(a,b)||supports(b,a)||gearLink(a,b)||gearLink(b,a)||a.mate===b.uid||pathHint(a,b)||pathHint(b,a)))continue
   const dot=node('span',grid,null,'pact'),base=cell(bounds.x,bounds.y)
   dot.style.left=(p.x-base.x)/(53*bounds.w)*100+'%'
   dot.style.top=(p.y-base.y)/(52*bounds.h)*100+'%'
   dot.ariaHidden='true'
  }
 }
 function glow(item,cls){
  for(const [x,y] of cells(item))tile(x,y)?.classList.add(cls)
 }
 function highlight(i,link){
  if(!visible()||!grid?.isConnected||!prefs.motion)return
  glow(i,'landed')
  if(link)grid.querySelectorAll('.pact').forEach(d=>d.classList.add('connect'))
 }
 function clearHover(){
  clearTimeout(hoverTimer);hovering=null
  grid?.querySelectorAll('.hovered').forEach(b=>b.classList.remove('hovered'))
  if(notice?.classList.contains('hoverNote')){notice.hidden=true;notice.classList.remove('hoverNote')}
 }
 function pieceButton(b,i,kind='cell',j,dx,dy){
  // Drawer offers and stock are light-weight previews, while the grid
  // stores live inventory objects. Preserve selection across DOM rebuilds.
  const same=kind==='offer'?offer===j:kind==='stock'?choice()?.id===i.id:choice()===i
  const q=same?choice():kind==='offer'?TrailUI.plan(j).i:i
  if(q){
   grabs.set(b,e=>begin(e,q,kind,j,dx,dy))
   b.onpointerdown=grabs.get(b)
   b.onpointerenter=e=>{
    if(e.pointerType!=='mouse'||hold)return
    clearHover();hovering=q
    if(inside(q))glow(q,'hovered')
    hoverTimer=setTimeout(()=>{
     if(hovering===q&&q!==choice()){
      const state=kind==='stock'?(Outfit.by(q.id)?'已攜帶':'可攜帶'):kind==='reserve'?'暫存':kind==='cell'?'背包':'戰利品'
      note(nameOf(q)+' · '+state);notice.classList.add('hoverNote')
     }
    },280)
   }
   b.onpointerleave=clearHover
  }
  b.oncontextmenu=e=>{
   e.preventDefault();e.stopPropagation()
   if(hold){rotate();return}
   if(!q){if(expanded)toggle();return}
   if(view()){pick(q);return}
   if(same&&offsets(q).length>1)rotate()
   else pick(q,kind,j)
  }
 }
 function board(parent){
  const cloth=node('div',parent,null,'felt')
  const trim=node('i',cloth,null,'binding')
  trim.ariaHidden='true'
  const spaces=[]
  for(let y=0;y<rows;y++)for(let x=0;x<columns;x++)if(openCell(x,y))spaces.push([x,y])
  const xs=spaces.map(p=>p[0]),ys=spaces.map(p=>p[1]),x=Math.min(...xs),y=Math.min(...ys)
  bounds={x,y,w:Math.max(...xs)-x+1,h:Math.max(...ys)-y+1}
  grid=node('div',cloth,null,'stitches')
  grid.role='group';grid.ariaLabel='已開放 '+spaces.length+' 格'
  root.style.setProperty('--across',bounds.w);root.style.setProperty('--down',bounds.h)
  const q=choice()
  for(const [x,y] of spaces){
   const i=at(x,y),b=button(grid,'',()=>tap(x,y),'kitCell')
   b.dataset.slot=x+'-'+y;b.style.gridArea=(y-bounds.y+1)+'/'+(x-bounds.x+1)
   b.ariaLabel=String.fromCharCode(x+65)+(y+1)+' '+(i?nameOf(i):'空格')
   if(i&&i===q)b.classList.add('marked')
   if(i)pieceButton(b,i,'cell',0,x-i.x,y-i.y)
   else pieceButton(b,null)
  }
  inventory.forEach(drawItem);joins()
  if(storeItem&&!bought&&!modal){
   const p=TrailUI.plan(offer)
   if(p.host)glow(p.host,'fitsHere')
   else if(p.q)glow(p.q,'fitsHere')
   if(p.link)glow(p.link.skillItem,'partner')
  }
  const op=button(cloth,'',toggle,'unfold')
  op.ariaLabel=op.title=expanded?'收起細節':view()?'查看狀態':homeKit()?'編排旅裝':'整理背包'
  op.ariaExpanded=String(expanded)
  if(!expanded&&homeKit())op.id='kitExpand'
 }
 function row(group,list,kind){
  const host=node('div',group,null,'kitShelf '+kind)
  host.role='group';host.ariaLabel={offer:'選一件',stock:'可帶物品',reserve:'暫存'}[kind]
  for(const [j,v] of list.entries()){
   const i=typeof v==='string'?{id:v,r:0,l:1}:v
   const b=button(host,'',()=>{
    if(i)pick(i,kind,j)
    else if(choice())place(choice(),null,j)
   },'shelfItem')
   b.dataset[kind]=kind==='stock'?v:j
   if(!i){b.ariaLabel='暫存空格 '+(j+1);continue}
   const carried=kind==='stock'&&Outfit.by(i.id)
   b.ariaLabel=nameOf(i)+(carried?' 已攜帶':'')
   b.ariaPressed=String(homeKit()?choice()?.id===v:kind==='offer'?offer===j:selected===i)
   b.classList.toggle('inKit',!!carried)
   if(kind==='offer'&&run.lock===j)b.classList.add('kept')
   const im=icon(b,i.id)
   im.alt=''
   const rotation=b.ariaPressed==='true'?choice()?.r:i.r
   if(rotation)im.style.transform='rotate('+rotation*90+'deg)'
   pieceButton(b,i,kind,j)
  }
  return host
 }
 function homeSheet(host,i,act){
  const current=Outfit.by(i.id)
  if(!current){
   const p=Outfit.best()
   const b=button(act,p?.lost?'換下'+db[p.lost].name:p?'帶上':'放不下',Outfit.quick,'accept')
   b.id='kitQuick';b.disabled=!p
  }else if(Voyage.valid(Voyage.layout().filter(a=>a.id!==i.id),job,run.stance)){
   button(act,'收回',Outfit.remove).id='kitRemove'
  }
  if(current&&skill(i)&&i!==inventory.find(skill))button(act,'設為首招',Outfit.first).id='kitFirst'
  supplySwitch(act,i.id,sync)
  if(db[i.id].area>1)iconButton(act,'旋轉（R）',rotate,'rotate')
  if(i.mods||i.stamp)textLine(host,i.mods?Foundry.lines(i):Relics.lines(i),'engraved')
 }
 function fieldSheet(host,i,act){
  if(!view()){
   const q=i===storeItem?TrailUI.plan(offer):null
   if(q){
    if(q.host)button(act,'鑲入'+nameOf(q.host),()=>socketGem(i,q.host),'accept')
    else if(q.q)button(act,q.link?'拾取並連接':'拾取',()=>place(i,q.q),'accept')
    else if(q.slot<0)textLine(host,'背包已滿，先騰出空格')
    if(!marketRoll){
     const keep=button(act,run.lock===offer?'取消保留':'保留這件',()=>Lodge.lock(offer))
     keep.ariaPressed=String(run.lock===offer);keep.className='pinLoot'
     keep.title='再搜尋時只留下這件'
    }
   }else{
    const hostGem=isCut(i)&&Adventure8.host(i.id)
    if(hostGem)button(act,'鑲入'+nameOf(hostGem),()=>socketGem(i,hostGem),'accept')
    if(!inside(i)&&!hostGem)button(act,'放入背包',()=>autoPlace(i),'accept')
    if(inside(i)&&Voyage.ready('craft')){
     const c=books.flatMap((_,k)=>findCrafts(k,i)).find(c=>!c.reason)
     if(c)button(act,'合成 '+craftName(c),()=>Paper.craft(c),'accept')
    }
    supplySwitch(act,i.id,sync)
   }
   if(offsets(i).length>1)iconButton(act,'旋轉（R）',rotate,'rotate')
   if((q||inside(i))&&stash.includes(null))button(act,'暫存',()=>sendToStash(i))
  }
  const more=button(act,'細節',()=>{openInfo=!openInfo;sync()})
  more.ariaExpanded=String(openInfo)
  if(openInfo){
   dossierBox=node('div',host,null,'dossier')
   details()
   more.textContent='收起'
  }
 }
 function info(host){
  const i=choice()
  if(!i)return
  const area=node('div',host,null,'kitInfo')
  const title=node('h3',area)
  node('b',title,nameOf(i)+(i.l>1?' ×'+i.l:''))
  node('small',title,offsets(i).length+' 格')
  if(!openInfo){
   const link=!homeKit()&&!view()&&i===storeItem?TrailUI.plan(offer).link:null
   textLine(area,link?nameOf(link.skillItem)+'　'+link.description:gear(i)?equipmentText(i):db[i.id].effect)
   if(i.rune11)textLine(area,Weave.desc(i.rune11),'engraved')
  }
  const act=node('div',area,null,'kitAct')
  if(homeKit())homeSheet(area,i,act)
  else fieldSheet(area,i,act)
 }
 function pocket(parent){
  drawer=node('div',parent,null,'kitBench')
  const title=node('header',drawer)
  if(homeKit()){
   const g=Voyage.growth()
   node('h2',title,'旅裝')
   node('small',title,inventory.length+' / '+g.max+' 件')
   iconButton(title,'復原（Z）',Outfit.undo,'back').disabled=!Outfit.history
   row(drawer,Outfit.stock,'stock')
  }else{
   node('h2',title,unpicked()?'選一件':'背包')
   node('small',title,round(hero.hp)+' / '+round(hero.max)+' 生命')
   if(!view())iconButton(title,'復原（Z）',undo,'back').disabled=!historyStack.length
   if(unpicked()){
    row(drawer,offers,'offer')
    const bar=node('div',drawer,null,'huntOptions')
    if(refreshFee()<=gold)button(bar,run.lock!=null?'另找三件':'再搜尋',refresh,'searchAgain').title='重新搜尋，清空復原紀錄'
    if(Road.event()>=0)button(bar,'奇遇',Road.discover,'peekEvent')
    if(!bar.children.length)bar.remove()
   }else if(!view()&&bought)Lodge.revisit(node('div',drawer,null,'huntOptions'))
   if(stash.some(Boolean)||!view()&&choice()&&inside(choice())){
    const t=node('div',drawer,'暫存','stowed')
    node('small',t,'放回背包才生效')
    row(drawer,stash,'reserve')
   }
  }
  info(drawer)
  const foot=node('footer',drawer)
  if(homeKit()){
   button(foot,'預設',Outfit.reset)
   if(Spring.ready())button(foot,'收藏工坊',()=>Spring.open())
  }else if(!view()){
   if(Voyage.ready('craft'))button(foot,'合成',()=>openBook())
   button(foot,'戰況',()=>openModal('stats'))
   button(foot,'旅程',()=>TravelMenu.open())
  }
  if(view())button(foot,'戰況',()=>openModal('stats'))
  button(foot,view()?'繼續':unpicked()?'回到戰場':'完成',close,'accept').id=homeKit()?'kitDone':'packDone'
 }
 function sync(){
  cancel();clearHover();dossierBox=null
  if(!visible()){
   if(root)restoreDrawer=expanded&&root===trail&&(!!lab?.practice||!!modal)&&phase!=='victory'
   if(root){root.replaceChildren();root.hidden=true;root=null}
   screen='';return
  }
  const mode=homeKit()?'city':view()?'paused':'travel'
  const current=homeKit()?city:trail
  const entering=mode!==screen||current!==root
  const focused=root?.contains(document.activeElement)?document.activeElement:null
  const id=focused?.dataset?.slot
  const scroll=drawer?.scrollTop||0
  if(root&&root!==current){root.hidden=true;root.replaceChildren()}
  screen=mode;root=current
  if(entering){expanded=!!choice()||unpicked()||restoreDrawer&&mode==='travel';openInfo=false;restoreDrawer=false}
  root.hidden=false;root.replaceChildren()
  root.classList.toggle('spread',expanded)
  const wrap=node('div',root,null,'fold')
  board(wrap)
  if(expanded)pocket(wrap)
  const x=iconButton(root,'關閉',close,'x','packX')
  if(homeKit()&&!expanded)x.id='kitDone'
  notice=node('div',root,null,'packNotice');notice.hidden=true;notice.role='status'

  if(!entering&&expanded&&drawer)drawer.scrollTop=scroll
  if(focused&&id)root.querySelector('[data-slot="'+id+'"]')?.focus({preventScroll:true})
  if(usingPad&&root&&!root.contains(document.activeElement))root.querySelector('.kitCell')?.focus({preventScroll:true})
  if(entering&&prefs.motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
   wrap.animate([{transform:'translateY(24px) scale(.96)',opacity:.15},{transform:'none',opacity:1}],{duration:195,easing:'ease-out'})
 }

 function begin(e,i,kind,j,dx=0,dy=0){
  if(view()||e.button||e.ctrlKey||hold||e.isPrimary===false)return
  if(kind==='stock'&&Outfit.by(i.id))i=inventory.find(o=>o.id===i.id)
  if(kind!=='cell')[dx,dy]=offsets(i)[0]
  hold={id:e.pointerId,sx:e.clientX,sy:e.clientY,i,q:{...i},kind,j,dx,dy,last:e}
  if(e.isTrusted)e.currentTarget.setPointerCapture(e.pointerId)
 }
 function move(e){
  const d=hold
  if(!d||d.id!==e.pointerId)return
  d.last=e
  if(!d.moved&&Math.hypot(e.clientX-d.sx,e.clientY-d.sy)<7)return
  if(!d.moved&&d.kind==='stock'&&e.pointerType==='touch'&&Math.abs(e.clientY-d.sy)>Math.abs(e.clientX-d.sx)*2&&drawer.scrollHeight>drawer.clientHeight){
   const left=grid.getBoundingClientRect()
   if(left.right<drawer.getBoundingClientRect().left){cancel();return}
  }
  clearHover();d.moved=true
  const r=grid.getBoundingClientRect(),u=r.width/bounds.w
  const x=bounds.x+Math.floor((e.clientX-r.left)/u)
  const y=bounds.y+Math.floor((e.clientY-r.top)/u)
  const b=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-reserve]')
  const slot=b?Number(b.dataset.reserve):-1
  d.slot=slot;d.swap=null
  const q=d.q;Object.assign(q,{x:x-d.dx,y:y-d.dy})
  const m=mask(q)
  d.ghost??=icon(root,q.id,'packGhost')
  Object.assign(d.ghost.style,{
   left:e.clientX+(m[0].length/2-d.dx-.5)*u+'px',top:e.clientY+(m.length/2-d.dy-.5)*u+'px',
   width:(q.r%2?m.length:m[0].length)*u*.92+'px',height:(q.r%2?m[0].length:m.length)*u*.92+'px',
   transform:'translate(-50%,-50%) rotate('+q.r*90+'deg)'
  })
  root.querySelectorAll('.can,.bad,.exchange').forEach(b=>b.classList.remove('can','bad','exchange'))
  if(homeKit()){
   d.ok=!!Outfit.candidate({id:q.id,x:q.x,y:q.y,r:q.r})
  }else{
   const host=slot<0&&isCut(q)&&at(q.x,q.y,d.i)
   d.ok=slot>=0?!stash[slot]||stash.includes(d.i):host?accepts(q.id,host):fits(q,d.i)
   if(!d.ok&&d.kind!=='offer')d.swap=swapPlan(d.i,q,slot)?.other
  }
  const cls=d.ok?'can':d.swap?'exchange':'bad'
  if(b)b.classList.add(cls)
  else glow(q,cls)
 }
 function cancel(){
  if(!hold)return
  hold.ghost?.remove();hold=null
  root?.querySelectorAll('.can,.bad,.exchange').forEach(b=>b.classList.remove('can','bad','exchange'))
 }
 function end(e){
  const d=hold
  if(!d||e.pointerId!==d.id)return
  if(d.moved)move(e)
  cancel()
  if(!d.moved)return
  suppressClick=true
  if(!d.ok&&!d.swap)return note('位置不合')
  if(d.kind==='offer'){
   if(bought||offers[d.j]!==d.q.id)return
   chooseShop(d.j);d.i=storeItem
  }
  if(!place(d.i,d.q,d.slot,d.swap))note('放不下，請再試')
 }
 function step(dx,dy){
  const buttons=Array.from(root.querySelectorAll(hold?'.kitCell,[data-reserve]':'button:enabled')).filter(b=>b.getClientRects().length)
  const b=document.activeElement
  let target=buttons[0]
  if(buttons.includes(b)){
   const pos=el=>{const r=el.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}
   const [x,y]=pos(b)
   const score=el=>{
    const [a,c]=pos(el),along=(a-x)*dx+(c-y)*dy,side=Math.abs((a-x)*dy-(c-y)*dx)
    return along<3?Infinity:along+side*3
   }
   target=buttons.reduce((best,it)=>score(it)<score(best)?it:best,b)
  }
  target?.focus({preventScroll:true})
  target?.scrollIntoView({block:'nearest',inline:'nearest'})
 }
 function key(e){
  if(!visible())return false
  const k=e.code
  if(k==='Tab'){
   const options=Array.from(root.querySelectorAll('button:enabled,summary')).filter(b=>b.getClientRects().length)
   const n=options.indexOf(document.activeElement)
   e.preventDefault();options[(n+(e.shiftKey?-1:1)+options.length)%options.length]?.focus()
   return true
  }
  if(k.startsWith('Arrow')){
   e.preventDefault();step(Number(k==='ArrowRight')-Number(k==='ArrowLeft'),Number(k==='ArrowDown')-Number(k==='ArrowUp'));return true
  }
  if(k==='Enter'||k==='Space'){
   if(!e.repeat&&root.contains(document.activeElement))return true
   if(!e.repeat&&k==='Enter'&&bought&&!modal){close();start()}
   else if(!e.repeat)toggle()
   e.preventDefault();return true
  }
  if(!e.repeat){
   if(k==='Escape'||k==='KeyB'){if(hold)cancel();else close()}
   else if(k==='KeyR')rotate()
   else if(k==='KeyZ'&&!view())homeKit()?Outfit.undo():undo()
   else if(k==='KeyC'&&!modal)openBook()
   else if(k==='KeyT'&&!homeKit())openModal('stats')
   else if(k==='KeyP'&&!modal)openModal('returnTrip')
   else if((k==='Backspace'||k==='Delete')&&homeKit())Outfit.remove()
   else if(unpicked()&&/^Digit[1-4]$/.test(k))pick(null,'offer',+k.at(-1)-1)
  }
  e.preventDefault();return true
 }
 // Use the same grab, legal-placement check and commit as mouse/touch.
 // A tap inspects, holding A while moving carries the piece until release.
 let nextStep=0,stickKey=0
 function padPoint(b){
  const r=b.getBoundingClientRect()
  return {pointerId:padMenu.id,pointerType:'pad',clientX:r.left+r.width/2,clientY:r.top+r.height/2}
 }
 function pad(first,pressed,axes){
  if(!visible())return false
  hidePadPointer()
  if(!usingPad)return true
  if(hold&&hold.id!==padMenu.id)return true
  const focus=()=>root.contains(document.activeElement)?document.activeElement:null
  if(!focus())step(0,0)
  if(first(1)||first(8)||first(9)){
   if(hold)cancel()
   else close()
   return true
  }
  if(first(2))rotate()
  else if(first(3))toggle()
  else if(first(0)){
   const target=focus(),grab=grabs.get(target)
   if(grab&&!view())grab(padPoint(target))
   else target?.click()
   return true
  }else if(hold&&!pressed[0]){
   const b=focus(),tapped=!hold.moved
   if(b){
    end(padPoint(b))
    if(tapped)b.click()
   }else cancel()
   return true
  }
  const stick=axes(0)
  const direction=stick&&Math.hypot(stick.x,stick.y)>.58?
   Math.abs(stick.x)>Math.abs(stick.y)?stick.x>0?15:14:stick.y>0?13:12:0
  const k=[12,13,14,15].find(n=>pressed[n])||direction
  const now=performance.now()
  if(k&&(k!==stickKey||first(k)||now>nextStep)){
   nextStep=now+(k===stickKey?140:340)
   step(Number(k===15)-Number(k===14),Number(k===13)-Number(k===12))
   if(hold&&focus())move(padPoint(focus()))
  }
  stickKey=k
  return true
 }
 for(const el of [city,trail]){
  el.addEventListener('pointerdown',()=>{suppressClick=false},true)
  el.addEventListener('click',e=>{
   if(suppressClick&&e.detail){e.stopImmediatePropagation();suppressClick=false;return}
   if(e.target===el)close()
  },true)
  el.addEventListener('contextmenu',e=>{
   e.preventDefault();e.stopPropagation()
   if(hold)rotate()
   else if(e.target===el)close()
  })
 }
 window.addEventListener('pointermove',move)
 window.addEventListener('pointerup',end)
 window.addEventListener('pointercancel',cancel)
 window.addEventListener('blur',cancel)
 window.addEventListener('resize',cancel)
 return {visible,owns,key,pad,sync,cancel,get holdingPad(){return hold?.id===padMenu.id},note,highlight,dossier:()=>dossierBox?.isConnected&&visible()?dossierBox:null}
})()
