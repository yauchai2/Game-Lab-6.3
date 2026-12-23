'use strict'
// Render in viewport coordinates so small game scales never shrink text or clip actions.
;(()=>{
 const pop=node('aside',document.body,null,'pointerCard')
 pop.hidden=true
 let pinned=false,anchor=null,token='',timer,priorTitle,phaseKey
 const state=()=>modal+'|'+phase+'|'+wave
 function close(){
  clearTimeout(timer)
  if(demo?.el?.parentElement===pop)dropDemo()
  if(anchor&&priorTitle&&!anchor.hasAttribute('title'))anchor.title=priorTitle
  priorTitle=null
  anchor=null;token='';pinned=false;pop.hidden=true
  pop.replaceChildren()
 }
 function place(x,y){
  const w=pop.offsetWidth,h=pop.offsetHeight
  pop.style.left=Math.max(6,x+w+22<innerWidth?x+14:x-w-12)+'px'
  pop.style.top=Math.max(6,Math.min(y+12,innerHeight-h-7))+'px'
 }
 function item(i,status,action){
  const k=db[i.id]
  const tip=gear(i)?equipmentText(i):k.effect
  return {title:k.name+(i.l>1?' · '+i.l+' 階':''),body:[tip,i.mods?Foundry.lines(i):i.stamp?Relics.lines(i):''].filter(Boolean).join('　'),
   foot:[status,k.area+' 格',action].filter(Boolean).join('  ·  ')}
 }
 function info(b,e){
  if(b===field){
   if(!modal&&atCamp()&&atHome()&&!showingPanel()){
    const hit=townHover.has(e)?townHover.get(e):Homecoming.hit(point(e,'field'))||Town.hit(point(e,'field'),false,true)
    if(hit){
     const invite=!!hit.role&&!Duet.mode&&Duet.canInvite()
     return {...hit,invite,foot:prefs.minimal?'':'左鍵'+hit.label+(invite?' · 右鍵邀請同行':' · 右鍵查看')}
    }
   }
   return null
  }
  if(b.id==='bag'){
   const [x,y]=gridPoint(point(e)),i=at(x,y)
   if(i)return {...item(i,'背包',modal?'右鍵查看':'右鍵操作'),piece:i}
   if(inBag(x,y)&&!openCell(x,y))return {title:'尚未解鎖',foot:'右鍵查看解鎖方式',locked:[x,y]}
   return selected||storeItem?{title:'空格',foot:'左鍵放置 · 右鍵取消'}:null
  }
  if(b.matches('.deal')&&!lab&&!b.disabled){
   const j=deals.indexOf(b)
   if(db[offers[j]])return {...item({id:offers[j],l:1},'四選一','右鍵查看'),shop:j}
  }
  if(b.matches('.slot')){
   const i=stash[+b.dataset.n]
   if(i)return {...item(i,'暫存中','右鍵操作'),piece:i}
  }
  if(b.matches('#spells [data-number]')){
   const s=skills[+b.dataset.number]
   if(s)return {title:nameOf(s.i),body:statLine(s),foot:skillSlot===+b.dataset.number?'目前右鍵技能':'右鍵設為施法技能',spell:+b.dataset.number}
  }
  if(b.matches('.wishTile,[data-id]')){
   const id=b.dataset.itemId||b.dataset.id
   const ownedItem=b.dataset.collectionKey&&profile.vault?.find(v=>v.key===+b.dataset.collectionKey)
   if(ownedItem)return {title:Foundry.title(ownedItem),body:Foundry.lines(ownedItem),foot:Voyage.slot(id)+' · '+db[id].area+' 格 · 右鍵查看'}
   if(db[id])return item({id,l:1},b.matches('.wishTile')?'收藏':'試排','右鍵查看')
  }
  if(b.matches('[data-role]')&&guild[b.dataset.role]){
   const k=guild[b.dataset.role]
   return {title:k.name,body:k.title,foot:'右鍵預覽'}
  }
  if(b.matches('.heroCanvas'))return {title:'角色預覽',foot:'左鍵試招 · 拖動轉身 · 右鍵轉一格'}
  if(b.id==='journeyMap')return {title:b.dataset.tip||'旅程地圖',foot:'右鍵清除標記並返回當前區域'}
  if(b.matches('.citySign,.site'))return {title:b.ariaLabel||b.textContent,foot:'右鍵查看地點'}
  const title=b.title||priorTitle&&anchor===b&&priorTitle||b.ariaLabel
  return title&&title.trim()!==b.textContent.trim()?{title}:null
 }
 function show(b,e,q,actions){
  close()
  anchor=b;phaseKey=state();pinned=!!actions
  pop.classList.toggle('interactive',pinned)
  pop.setAttribute('role',pinned?'dialog':'tooltip')
  pop.ariaLabel=q.title
  node('strong',pop,q.title)
  if(q.body)node('div',pop,q.body)
  if(q.spell!=null&&skills[q.spell]){
   const s=skills[q.spell]
   if(extraLine(s))node('small',pop,extraLine(s))
   if(pinned)Pouch.sketch(pop,null,s)
  }
  if(q.shop!=null){
   const id=offers[q.shop],p=Adventure8.pair(id)
   if(p&&Voyage.ready('cuts'))node('small',pop,'可合成「'+p.name+'」 · '+cuts[p.out][2])
   if(cuts[id])node('small',pop,'可鑲嵌 · '+cutDescription(id,job))
  }
  if(q.shop!=null&&pinned===false&&!storeItem&&!selected){
   const id=offers[q.shop],form=cuts[id]?id:Voyage.ready('cuts')&&Adventure8.pair(id)?.out
   if(form)openDemo(pop,form)
  }
  if(!pinned&&q.foot)node('small',pop,q.foot)
  if(pinned){
   const row=node('footer',pop)
   for(const [label,run,disabled] of actions){
    const opt=button(row,label,()=>{
     const valid=phaseKey===state()&&anchor?.isConnected
     close()
     if(valid)run()
    })
    opt.disabled=!!disabled
   }
   if(!actions.length&&q.foot)node('small',row,q.foot)
   const x=button(pop,'×',close,'pointerClose');x.ariaLabel='關閉'
   pop.hidden=false;place(e.clientX,e.clientY)
   ;(row.querySelector('button:enabled')||x).focus({preventScroll:true})
  }else{
   token=[q.title,q.foot,q.body].join('|')
   priorTitle=b.title
   if(priorTitle)b.removeAttribute('title')
   const {clientX:x,clientY:y}=e
   timer=setTimeout(()=>{
    if(phaseKey!==state()||!b.isConnected||!b.getClientRects().length)return close()
    pop.hidden=false
    if(demo?.el?.parentElement===pop)paintDemo(performance.now())
    place(x,y)
    if(q.invite&&!q.foot)timer=setTimeout(()=>{
     if(phaseKey!==state()||Duet.mode||!atHome()||showingPanel())return close()
     node('small',pop,'左鍵'+q.label+' · 右鍵邀請同行');place(x,y)
    },825)
    if(q.spell!=null&&skills[q.spell])timer=setTimeout(()=>{
     if(phaseKey!==state()||anchor!==b||!b.isConnected||!b.getClientRects().length)return close()
     Pouch.sketch(pop,null,skills[q.spell]);place(x,y)
    },635)
   },145)
  }
 }
 pop.addEventListener('keydown',e=>e.stopPropagation())
 pop.addEventListener('focusout',e=>{
  if(pinned&&e.relatedTarget&&!pop.contains(e.relatedTarget))close()
 })
 const target=e=>e.target.closest('button,#field,#bag,.heroCanvas,#journeyMap')
 document.addEventListener('pointermove',e=>{
  if(pinned||e.pointerType==='touch'||e.buttons||!initialized||drag)return
  const b=target(e)
  if(!b||!main.contains(b)){if(anchor)close();return}
  if(anchor===b&&!b.matches('#field,#bag,#journeyMap'))return
  const q=info(b,e)
  if(!q){if(anchor)close();return}
  if(anchor===b&&token===[q.title,q.foot,q.body].join('|'))return
  show(b,e,q)
 })
 document.addEventListener('pointerout',e=>{
  if(!pinned&&anchor&&!anchor.contains(e.relatedTarget))close()
 })
 document.addEventListener('pointerdown',e=>{
  if(pop.contains(e.target))return
  if(anchor)close()
  // A secondary press must never start a purchase, drag, or primary attack.
  if(secondary(e)&&e.target!==field&&main.contains(e.target))e.stopPropagation()
 },true)
 document.addEventListener('keydown',e=>{
  if(!anchor)return
  if(pinned&&e.key==='Escape'){
   const b=anchor;close();b.focus({preventScroll:true});e.preventDefault();e.stopImmediatePropagation()
  }else if(!pinned||!['Tab','Enter',' '].includes(e.key))close()
 },true)
 for(const event of ['resize','blur'])window.addEventListener(event,close)
 document.addEventListener('scroll',e=>{if(anchor&&!pop.contains(e.target))close()},true)
 function buttons(selector){
  return [...document.querySelectorAll(selector)].filter(b=>b.textContent.trim()&&!b.hidden)
   .map(b=>[b.textContent.trim(),()=>{if(b.isConnected)b.click()},b.disabled])
 }
 document.addEventListener('contextmenu',e=>{
  e.preventDefault()
  if(e.defaultPrevented&&e.target.closest('.pouch,.finds'))return
  if(!initialized||e.pointerType==='touch'||modal==='recover')return
  close()
  if(drag){rotateItem();return}
  if(e.target===field){
   if(!modal&&atCamp()&&!showingPanel()){
    const pos=picker(point(e,'field'))
    if(atHome()){
     const hit=info(field,e)
     if(hit){
      const actions=[[hit.label,hit.run]]
      if(hit.invite)actions.push(['邀請同行',()=>Pairing.open(hit.role)])
      show(field,e,hit,actions)
     }else Town.tap(pos)
    }
    else if(!TrailUI.walkTap(pos.screen)&&!brushScene(pos,true)){constrain(pos);goal=pos}
   }
   return // Combat casting is handled on pointerdown.
  }
  const b=target(e)
  if(!b||!main.contains(b)||b.disabled||b.matches('.heroCanvas,#journeyMap'))return
  const q=info(b,e)
  if(q?.locked)pocketHint(...q.locked)
  else if(q?.piece||q?.shop!=null){
   if(modal&&modal!=='backpack'||!modal&&!prep())return

   if(q.shop!=null)chooseShop(q.shop)
   else {resetChoice();selected=q.piece}
   renderUI()
   if(!modal)show(b,e,q,buttons('#card footer button,#card .cutline button,#card .pick8 button'))
  }else if(b.id==='bag'&&!modal)clearSelection()
  else if(q?.spell!=null&&phase==='fight'&&!modal)cycleSkill(q.spell-skillSlot)
  else if(b.matches('.wishTile,[data-role]'))b.click()
  else if(b.matches('.citySign,.site'))show(b,e,q,[[b.id==='town-gate'?'出發':'前往',()=>b.click()]])
  else if(q?.body||q?.foot)show(b,e,q,[])
 },true)
})()
