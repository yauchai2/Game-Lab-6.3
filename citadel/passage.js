'use strict'
// The quick camp presents a read-only plan. Only commitPlacement owns the
// transaction, checkpoint and save, just as on the full board.
window.TrailUI=(()=>{
 const sheet=node('dialog',document.body,null,'trailSheet')
 sheet.id='reward13'
 sheet.setAttribute('aria-labelledby','rewardHeading')
 const header=node('header',sheet)
 const title=node('h2',header)
 title.id='rewardHeading'
 const earnings=node('span',header)
 const rack=node('div',sheet,null,'rack13')
 const detail=node('div',sheet,null,'look13')
 detail.setAttribute('aria-live','polite')
 const footer=node('footer',sheet)
 const more=button(footer,'整理背包',()=>advanced(false))
 const take=button(footer,'',confirm,'take13')
 let previous=null,manual=false,plans=[],index=-1,receipt=null
 function plan(j){
  const i={id:offers[j],x:0,y:0,skin:'',r:0,l:1,uid:-1}
  const rune=Weave.roll(j)
  if(rune?.grade)i.rune11={...rune}
  const improvement=FirstSteps.suggestion(i,true)
  const q=improvement?.spot||planMove([i])?.q
  const slot=q?-1:stash.indexOf(null)
  const usable=canWear(i.id)&&!isCut(i)&&(!!q||slot>=0)
  return {i,q,slot,usable,improvement}
 }
 function drawGrid(q,link){
  const grid=node('div',detail,null,'patch13')
  grid.ariaHidden='true'
  const squares=[]
  for(let y=0;y<rows;y++)for(let x=0;x<columns;x++)if(openCell(x,y))squares.push([x,y])
  const xs=squares.map(p=>p[0]),ys=squares.map(p=>p[1])
  const left=Math.min(...xs),top=Math.min(...ys)
  grid.style.gridTemplateColumns='repeat('+(Math.max(...xs)-left+1)+',1fr)'
  for(const [x,y] of squares){
   const cell=node('i',grid)
   cell.style.gridArea=(y-top+1)+'/'+(x-left+1)
   const hit=i=>i&&cells(i).some(([a,b])=>a===x&&b===y)
   cell.className=hit(q)?'placed':hit(link)?'joined':inventory.some(hit)?'filled':''
  }
 }
 function show(j){
  if(receipt||index===j||!plans[j])return
  index=j
  const {i,q,slot,usable,improvement}=plans[j]
  Array.from(rack.children).forEach((b,k)=>b.setAttribute('aria-pressed',String(k===j)))
  detail.replaceChildren()
  drawGrid(q,improvement?.skillItem)
  const words=node('div',detail)
  const tag=improvement?db[improvement.skillItem.id].name+' ＋ ':''
  node('strong',words,tag+db[i.id].name)
  const effect=improvement?.description||(gear(i)?equipmentText(i):db[i.id].effect)
  textLine(words,effect)
  if(improvement){
   const next=stats(improvement.skillItem,[...inventory,q])
   if(next.p>1&&improvement.description.includes('枚')){
    const fan=node('div',words,null,'fan13')
    for(let n=0;n<next.p;n++)node('i',fan).style.setProperty('--offset',((n-(next.p-1)/2)*8)+'px')
    node('small',fan,'全中約 '+Math.round(next.v*next.p)+' 傷害')
   }
  }
  if(i.rune11)textLine(words,Weave.desc(i.rune11),'affix13')
  node('small',words,!usable?'打開背包選擇位置':!q?'背包已滿，暫存不生效':offsets(q).length+' 格　·　金色預覽　·　本趟有效')
  take.textContent=!usable?'查看搭配':!q?'放入暫存':'放入背包'
 }
 function focusChoice(j){
  show(j)
  rack.children[j].focus()
 }
 function advanced(preview){
  manual=true
  sheet.close()
  if(preview&&!bought&&index>=0)chooseShop(index)
  renderUI()
 }
 function confirm(){
  if(!sheet.open||previous!==report||modal||phase!=='shop')return
  if(receipt&&bought){
   sheet.close()
   start()
   return
  }
  const p=plans[index]
  if(bought||!p||offers[index]!==p.i.id)return
  if(!p.usable)return advanced(true)
  if(!p.q&&stash[p.slot])return advanced(true)
  chooseShop(index)
  receipt=p
  if(!commitPlacement(storeItem,p.q,p.slot)){receipt=null;advanced(true);return}
  title.textContent=p.q?'已裝入背包':'已放入暫存'
  rack.replaceChildren()
  icon(rack,p.i.id)
  const info=node('div',rack)
  node('strong',info,db[p.i.id].name)
  textLine(info,p.improvement?.description||(p.q?'這趟冒險生效':'放回背包後才生效'))
  button(rack,'復原',()=>{receipt=null;sheet.close();undo()}).disabled=!historyStack.length
  detail.replaceChildren()
  $('toast').hidden=true
  const note=node('div',detail)
  node('strong',note,'下一站　·　第 '+wave+' 區')
  if(active('C07')&&terrain.shrines.some(s=>s.kind==='chest'&&s.from===report.wave&&!journey.used.includes(s.i))){
   const site=terrain.shrines.find(s=>s.kind==='chest'&&s.from===report.wave&&!journey.used.includes(s.i))
   const pin=button(note,'指引到寶箱　›',()=>{
    journey.pin=journey.pin===site.i?null:site.i
    saveGame();sound('path');pin.textContent=journey.pin===site.i?'取消寶箱指引':'指引到寶箱　›'
   })
   if(journey.pin===site.i)pin.textContent='取消寶箱指引'
  }else if(isBoss())textLine(note,bossName()+'　·　'+bossHint())
  else if(wave===3)textLine(note,'敵人瞄準時會出現虛線。飛彈快碰到時，格擋可反彈。')
  else textLine(note,wave===2?'這件物品只在本趟冒險生效。':'想調整位置或合成？打開背包就可以。')
  take.textContent='繼續冒險'
  take.focus()
 }
 function sync(){
  if(previous!==report){previous=report;manual=false;receipt=null;sheet.close()}
  const available=phase==='shop'&&report&&bagOpen&&!modal&&!trial&&!lab&&!atHome()&&prefs.minimal&&
    !FieldTools.playing&&Voyage.ready('market')&&offers.length===4
  if(!available||manual||bought&&!receipt){sheet.close();return}
  if(sheet.open||bought||drag||storeItem||selected)return
  receipt=null;index=-1
  title.textContent='第 '+report.wave+' 區　選一件'
  earnings.textContent='+'+report.gold+' 金幣 · 回城用'
  sheet.classList.toggle('motion13',prefs.motion)
  rack.replaceChildren()
  plans=offers.map((id,j)=>{
   const b=button(rack,'',()=>show(j))
   icon(b,id).alt=''
   node('span',b,db[id].name)
   b.onpointerenter=e=>{if(e.pointerType==='mouse')show(j)}
   b.onfocus=()=>show(j)
   b.title='預覽'+db[id].name+'　·　拖放到背包'
   b.ondragstart=e=>e.preventDefault()
   b.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return
    const x=e.clientX,y=e.clientY
    b.setPointerCapture(e.pointerId)
    b.onlostpointercapture=()=>{b.onpointermove=null}
    b.onpointermove=m=>{
     if(!m.buttons||m.pointerId!==e.pointerId||Math.hypot(m.clientX-x,m.clientY-y)<14)return
     b.onpointermove=null
     show(j)
     advanced(true)
     const [dx,dy]=offsets(storeItem)[0]
     beginDrag({isPrimary:true,button:0,pointerId:m.pointerId,clientX:x,clientY:y,preventDefault:()=>m.preventDefault()},storeItem,dx,dy)
     movePointer(m)
    }
   }
   b.oncontextmenu=e=>{e.preventDefault();show(j);advanced(true)}
   return plan(j)
  })
  show(Math.max(0,plans.findIndex(p=>p.improvement&&p.usable)))
  rack.children[index].autofocus=true
  sheet.showModal()
  sheet.scrollTop=0
 }
 sheet.oncancel=e=>{e.preventDefault();advanced(false)}
 sheet.onkeydown=e=>{
  e.stopPropagation()
  if(e.repeat&&e.key==='Enter'){e.preventDefault();return}
  if(receipt)return
  if(e.key==='Enter'&&rack.contains(e.target)){e.preventDefault();confirm();return}
  const dir=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0
  if(dir||/^[1-4]$/.test(e.key)){e.preventDefault();focusChoice(dir?(index+dir+4)%4:Number(e.key)-1)}
 }
 function pad(first){
  if(!sheet.open)return false
  if(first(1))advanced(false)
  else if(first(0))confirm()
  else if(receipt&&first(2))rack.querySelector('button').click()
  else if(!receipt&&(first(14)||first(15)))focusChoice((index+(first(14)?3:1))%4)
  return true
 }
 function reopen(){
  if(drag||bought||modal||phase!=='shop')return
  manual=false
  resetChoice()
  renderUI()
 }
 return {sync,pad,reopen}
})()
