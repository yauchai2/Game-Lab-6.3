'use strict'
// A single entry point for keyboard, touch, the travel compass and gamepads.
// Child pages never resume a fight or discard the current loadout.
const Settings=(()=>{
 const panel=$('guide')
 const pages=[...panel.querySelectorAll('[data-settings]')]
 const topics=[...panel.querySelectorAll('[data-manual]')]
 const sections={settings:'設定',manual:'遊戲指南',more:'更多設定',files:'存檔與旅程'}
 let topic='control',view='settings'
 // Illustrate the selected discipline with the same geometry as its real attacks.
 // Build only inside the optional guide and never advance the player's run.
 function weaponLesson(){
  const weapon=discipline(),steps=$('weaponSteps')
  $('weaponLesson').textContent=weapon.name+' · 本趟普攻'
  steps.replaceChildren()
  for(const n of [1,3]){
   const shape=flourishShape(weapon.id,n,true)
   const figure=node('figure',steps)
   Pouch.sketch(figure,shape)
   node('figcaption',figure,(n===1?'首次':'第三次')+' · '+shape.key)
  }
 }
 function syncTopic(name){
  topic=name
  if(name==='gear')weaponLesson()
  for(const el of topics)el.hidden=el.dataset.manual!==name
  for(const b of panel.querySelectorAll('[data-topic]'))b.setAttribute('aria-pressed',String(b.dataset.topic===name))
  $('manualBody').scrollTop=0
 }
 function renderPage(){
  panel.dataset.view=view
  $('settingTitle').textContent=sections[view]
  $('settingBadge').hidden=view!=='settings'
  $('settingBack').hidden=view==='settings'
  for(const el of pages)el.hidden=el.dataset.settings!==view
 }
 function reset(){
  view='settings'
  syncTopic('control')
  panel.querySelectorAll('.settingScroll').forEach(el=>el.scrollTop=0)
 }
 function go(name,anchor){
  if(!Object.hasOwn(sections,name)||modal!=='guide')return
  dismissArchive();restarting=false
  view=name
  if(name==='files'&&battleArchiveAllowed())FieldTools.save()
  const page=pages.find(x=>x.dataset.settings===name)
  renderGuide()
  if(name==='manual')syncTopic('control')
  const scroller=page.querySelector('.settingScroll')
  if(scroller)scroller.scrollTop=0
  if(prefs.motion)page.animate([{opacity:.4,translate:'0 7px'},{opacity:1,translate:'0 0'}],{duration:178,easing:'ease-out'})
  if(document.activeElement?.matches(':focus-visible'))$(anchor||'settingTitle').focus({preventScroll:true})
  else document.activeElement?.blur()
 }
 function back(){
  if(restarting||pendingArchive){dismissArchive();restarting=false;renderGuide();return}
  if(view==='settings'){leave();return}
  const anchor={manual:'manual',more:'moreOptions',files:'journeyOptions'}[view]
  go(view==='files'?'more':'settings',anchor)
 }
 function switchValue(id,on){
  $(id).setAttribute('aria-checked',String(on))
 }
 function meter(id){
  const el=$(id),n=Number(el.value),lo=Number(el.min),hi=Number(el.max)
  el.style.setProperty('--level',(n-lo)*100/(hi-lo)+'%')
  el.setAttribute('aria-valuetext',n+'%')
  panel.querySelector('output[for="'+id+'"]').textContent=n+'%'
 }
 function show(){
  if(pendingArchive)view='files'
  renderPage()
  layoutControls()
  const touch=touchMode()&&!usingPad
  $('fieldHelp').previousElementSibling.textContent='循著光點走'
  $('fieldHelp').textContent=touch?'點同伴換人，輕觸光點帶路，敲響城門鐘出發。長按自己開選單。兩指縮放。':usingPad?'A 互動，RB 出發，沿光點前往戰場。選單內可調整鏡頭。':'點同伴換人，F 互動，Enter 啟程，M 看地圖，地圖內 Z 放大廣場、C 選冒險。P 回城。'
  $('packHelp').textContent=touch?'點自己打開背包。戰利品長按看詳情，點兩次拾取。拖出背包可暫存。輕觸光點前進。':usingPad?'Y 整理。左右預覽，A 拾取。拾取後 B 復原，左右選路，RB 前進。':'游標停留看招式和配方，右鍵編排。按 B 整理，拖出背包可暫存。拾取後 Z 復原。分岔時按 1 或 2 選路，Enter 前進。'
  $('detail').value=prefs.detail
  syncLens()
  for(const id of ['music','effects','ambience']){
   $(id).value=Math.round(prefs[id]*100)
   meter(id)
  }
  for(const id of ['minimal','numbers','tips','audio'])switchValue(id,prefs[id])
  switchValue('motion',!prefs.motion)
  if(typeof FieldTools!=='undefined')FieldTools.sync()
  $('labButton').hidden=!(lab||prep()&&Voyage.ready('lab'))
  $('labButton').textContent=lab?'返回冒險':'試裝工坊'
  $('journeyOptions').firstChild.data=trial?'試煉選項':lab?'試排選項':'存檔與旅程'
  $('slotName').textContent=trial?'背包試煉':lab?'試裝工坊':(atHome()?'風渡城':terrain.book.name+'　'+Dungeons.label())+'　·　'+profession().name
  const restore=saveOK?'已自動存檔，最佳紀錄 '+prefs.best+' 波。':'目前無法自動存檔，請匯出備份。'
  let copy=prep()?restore+' 換裝置前，請先匯出存檔。':saveOK?'自動保存位置與戰況。用同一瀏覽器和連結重開後，點繼續再出發。':'未能自動存檔，請保留備份。'
  if(lab)copy='試排只在工房內生效。離開時會恢復原有配置。'
  if(trial)copy=trial.route.rule+'。紅圈命中扣 1.5 秒，退出會恢復冒險。'
  if(restarting)copy='確定放棄這趟冒險？當局副本與未結算金幣會清空。主城旅裝、收藏、天賦和最佳紀錄會保留。'
  $('saveState').textContent=copy
  $('restart').hidden=!!pendingArchive
  $('restart').textContent=trial?'退出試煉':lab?phase==='fight'?'結束試戰':'重置試排':restarting?'確認重開':'新冒險'
  $('restart').classList.toggle('danger',restarting)
  $('keepGoing').hidden=!restarting
  archiveButtons()
 }
 function tab(e){
  if(e.code!=='Tab')return
  const items=[...panel.querySelectorAll('button,select,input,[tabindex="0"]')].filter(a=>!a.disabled&&a.getClientRects().length)
  if(!items.length)return
  const from=items.indexOf(document.activeElement)
  if(from<0||from===0&&e.shiftKey||from===items.length-1&&!e.shiftKey){
   e.preventDefault()
   items[e.shiftKey?items.length-1:0].focus()
  }
 }
 for(const b of panel.querySelectorAll('[data-route]'))b.onclick=()=>go(b.dataset.route)
 for(const b of panel.querySelectorAll('[data-topic]'))b.onclick=()=>syncTopic(b.dataset.topic)
 $('settingBack').onclick=back
 $('keepGoing').onclick=back
 return {reset,go,show,back,meter,switchValue,tab,get view(){return view},get topic(){return topic}}
})()
