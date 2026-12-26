'use strict'
// All non-world reading surfaces live under the same input and focus policy.
// The guide handles its own focus, native dialogs handle theirs in the browser.
window.Paper=(()=>{
 const screens=['compass','returnTrip','guide','atlas','guild','relics','stars','book','stats','finish','blessing','viewer']
 const shade=$('shade')
 let active=''
 for(const name of screens){
  const pane=$(name)
  if(!pane.getAttribute('role'))pane.setAttribute('role','dialog')
  pane.setAttribute('aria-modal','true')
  pane.tabIndex=-1
 }
 const warning=node('div',document.body,'未能儲存 · 請在設定匯出存檔','saveWarning')
 warning.role='status';warning.hidden=true
 function saveNotice(){
  warning.hidden=saveOK
  if(!saveOK)warning.textContent=Checkpoints.reason||'未能儲存 · 請在設定匯出存檔'
 }
 function sync(){
  saveNotice()
  const screen=screens.includes(modal)?modal:!$('finish').hidden?'finish':!$('blessing').hidden?'blessing':''
  if(screen){
   main.dataset.reading=screen
   if(screen!=='viewer')shade.hidden=false
  }else delete main.dataset.reading
  for(const id of ['controls','panelControls']){
   const controls=$(id)
   controls.inert=!!screen&&screen!=='viewer'
  }
  if(screen!==active){
   active=screen
   if(screen){
    const pane=$(screen)
    if(!pane.contains(document.activeElement))pane.focus({preventScroll:true})
    if(prefs.motion&&screen!=='viewer'&&!pane.classList.contains('sea18'))pane.animate([{opacity:.35,translate:'0 9px'},{opacity:1,translate:'0 0'}],{duration:165,easing:'ease-out'})
   }
  }
 }
 function back(){
  if(active==='compass')TravelMenu.back()
  else if(active==='guide')Settings.back()
  else if(active==='atlas'&&chart.expanded)foldChart(false)
  else if(active&&active!=='finish'&&active!=='blessing'&&active!=='relics')leave()
 }
 shade.addEventListener('click',back)
 // Chromium may keep a layout box for the children of a closed <details>.
 // Only its own summary remains reachable, including inside nested sheets.
 function reachable(el){
  if(el.disabled||el.closest('[hidden],[inert]')||!el.getClientRects().length)return false
  const parent=el.matches('details > summary')?el.parentElement.parentElement:el
  return !parent?.closest('details:not([open])')&&getComputedStyle(el).visibility==='visible'
 }
 window.addEventListener('keydown',e=>{
  if(!active||e.defaultPrevented||e.key!=='Tab'||active==='guide'||document.querySelector('dialog[open]'))return
  const pane=$(active)
  const options=[...pane.querySelectorAll('button,select,input,summary,[tabindex="0"]')].filter(reachable)
  const i=options.indexOf(document.activeElement)
  if(i<0||(e.shiftKey?i===0:i===options.length-1)){
   e.preventDefault()
   ;(options[e.shiftKey?options.length-1:0]||pane).focus()
  }
 },true)
 function mapOf(parent,bag,marked,label){
  const col=node('div',parent,null,'sample')
  node('b',col,label)
  const draft=node('div',col,null,'sampleGrid')
  const slots=[]
  for(let y=0;y<rows;y++)for(let x=0;x<columns;x++)if(openCell(x,y))slots.push({x,y})
  const xs=slots.map(p=>p.x),ys=slots.map(p=>p.y),x0=Math.min(...xs),y0=Math.min(...ys)
  draft.style.gridTemplateColumns='repeat('+(Math.max(...xs)-x0+1)+',1fr)'
  draft.ariaHidden='true'
  for(const {x,y} of slots){
   const q=bag.find(i=>cells(i).some(([a,b])=>a===x&&b===y))
   const cell=node('i',draft,null,q?marked.includes(q)?'target':'full':'')
   cell.style.gridArea=(y-y0+1)+'/'+(x-x0+1)
  }
 }
 // Mirrors putCrafted's order without calling make(), spending the UID or
 // changing a single cell. performCraft revalidates the recipe on acceptance.
 function craft(e,pair){
  if(!prep()||atHome()||drag||e.reason||document.querySelector('dialog[open]'))return
  const [a,b]=e.items
  const input=pair?inventory.concat(a):inventory
  const brew=e.rule.key==='brew',bond=e.tab===0,newPiece=brew||!!e.rule.out&&[1,4].includes(e.tab)
  let output=input.slice(),targets=e.items
  if(newPiece){
   output=input.filter(i=>!e.items.includes(i))
   const result=vacancy({id:brew?'C01':e.rule.out,r:0,uid:nextId,l:brew?1:Math.max(a.l,b.l)},output,brew?null:a)
   targets=result?[result]:[]
   if(result)output.push(result)
  }else if(e.tab===2){
   const result={...a,r:0,skin:'',extra:b.id}
   output=input.filter(i=>i!==a&&i!==b).concat(result);targets=[result]
  }else if(e.rule.key==='level'){
   const result={...a,l:a.l+1}
   output=input.filter(i=>i!==b).map(i=>i===a?result:i);targets=[result]
  }
  const d=node('dialog',document.body,null,'stitch')
  d.ariaLabel='合成預覽'
  node('h2',d,craftName(e))
  const costs=node('div',d,null,'ingredients')
  const needs=e.items.map(i=>[i.id,nameOf(i)])
  if(e.fee)needs.push([e.fee[0],db[e.fee[0]].name+' × '+e.fee[1]])
  for(const [id,name] of needs){
   const unit=node('div',costs)
   icon(unit,id).alt='';node('span',unit,name)
  }
  const grid=node('div',d,null,'compare')
  mapOf(grid,input,e.items,pair?'拾取後':bond?'連接前':'材料')
  node('b',grid,'→')
  mapOf(grid,output,targets,targets.length?'成品 '+targets.map(coords).join('、'):'暫存')
  const needsSpace=!targets.length&&!stash.includes(null)
  if(Techniques.enabled()&&!bond){
   const n=input.flatMap(cells).length-output.flatMap(cells).length
   const before=Techniques.resolve(input),after=Techniques.resolve(output)
   const form=before.title===after.title?'':before.title+' → '+after.title
   const diff=layoutDelta(topology(input),topology(output))
   const gap=n>0?'省 '+n+' 格':n<0?'多佔 '+(-n)+' 格':''
   const shared=e.rule.stance&&before.title===after.title?'動作不變':''
   const info=[gap,form||shared,diff].filter(Boolean).join('　')
   if(info)textLine(d,info,'stitchChange')
   if(form&&after.form!=='base')textLine(d,after.tip)
   if(e.rule.stance)textLine(d,'按'+discipline().name+'架式鍛造 · 本趟有效')
  }
  if(!targets.length)textLine(d,needsSpace?'要先清出一格暫存。':'成品會放進暫存，放入背包才生效。')
  else if(bond){
   textLine(d,'兩件保留，移開便暫停。')
   if(e.rule.effect)textLine(d,e.rule.effect.replace('共邊合成後，',''))
  }
  else if(e.rule.effect)textLine(d,e.rule.effect.replaceAll('每波','每區'))
  const ft=node('footer',d)
  button(ft,'取消',()=>d.close(),'soft').autofocus=true
  const confirm=button(ft,pair?'拾取並合成':bond?'連接':'合成',()=>{
   if(!d.open||confirm.disabled)return
   confirm.disabled=true;d.close()
   if(pair)pair()
   else performCraft(e)
  },'green')
  confirm.disabled=needsSpace
  d.onclose=()=>d.remove()
  d.onkeydown=ev=>ev.stopPropagation()
  d.showModal()
 }
 // Native top-layer prompts need their own gamepad focus. The simulated
 // gamepad pointer lives in the game element and cannot paint above a dialog.
 function dialogPad(first){
  const pane=document.activeElement?.closest('dialog[open]')||document.querySelector('dialog[open]')
  if(!pane)return false
  const scope=pane.firstElementChild?.shadowRoot||pane
  const active=scope===pane?document.activeElement:scope.activeElement
  hidePadPointer()
  if(first(1)||first(9)){
   if(pane.id==='recover')return true
   if(pane.dispatchEvent(new Event('cancel',{cancelable:true})))pane.close()
   return true
  }
  if(![0,12,13,14,15].some(first))return true
  const list=Array.from(scope.querySelectorAll('button:enabled,input:enabled,select:enabled,summary,textarea:enabled')).filter(reachable)
  if(first(0)){
   if(list.includes(active))active.click()
   else list[0]?.focus()
  }else if(list.length){
   const j=list.indexOf(active),step=first(12)||first(14)?-1:1
   const b=list[j<0?(step>0?0:list.length-1):(j+list.length+step)%list.length]
   b.focus();b.scrollIntoView({block:'nearest'})
  }
  return true
 }
 return {sync,craft,dialogPad,saveNotice,reachable}
})()
