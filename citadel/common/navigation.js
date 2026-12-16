'use strict'
// Both desktop keys and the standard gamepad drive the same pointer/transaction paths.
const gridCursor={x:3,y:2},padMenu={id:-44,x:0,y:0,scene:'',down:false,hover:null}
let usingPad=false
function pointerAt(x,y,id){
 return new PointerEvent('pointerdown',{button:0,buttons:1,pointerId:id,isPrimary:true,pointerType:'gamepad',clientX:x,clientY:y,bubbles:true,cancelable:true})
}
function cellClient(){
 const p=cell(gridCursor.x+.5,gridCursor.y+.5),rect=$('ui').getBoundingClientRect()
 return [rect.left+p.x*rect.width/1200,rect.top+p.y*rect.height/676]
}
function describeCell(){
 const {x,y}=gridCursor,i=at(x,y)
 const item=i?nameOf(i)+(i.cut?'，鑲有'+db[i.cut].name:''):openCell(x,y)?'空格':'尚未開通'
 $('cellSpeech').textContent=String.fromCharCode(x+65)+(y+1)+'　'+item
}
function drawGridCursor(){
 if(!$('bag').matches(':focus-visible')||usingPad||modal&&modal!=='backpack')return
 const {x,y}=gridCursor
 const p=cell(x,y)
 ui.save();ui.beginPath();ui.roundRect(p.x+1,p.y+1,51,50,10)
 ui.lineWidth=5;ui.strokeStyle='#273757';ui.stroke()
 ui.lineWidth=2.5;ui.strokeStyle='#fffbb0';ui.stroke();ui.restore()
}
function handleGridKey(e){
 if(e.target!==$('bag')||modal&&modal!=='backpack'||!showingPanel())return false
 const k=e.code
 if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter','Space','Tab'].includes(k))return false
 if(k==='Tab'){if(drag?.id===-45)cancelDrag();return false}
 e.preventDefault()
 if(k.startsWith('Arrow')){
  gridCursor.x=bound(gridCursor.x+(k==='ArrowRight')-(k==='ArrowLeft'),0,7)
  gridCursor.y=bound(gridCursor.y+(k==='ArrowDown')-(k==='ArrowUp'),0,6)
  if(drag?.id===-45){
   const [clientX,clientY]=cellClient();movePointer({clientX,clientY,pointerId:-45})
  }
  describeCell();clearPanel();sound('hover');return true
 }
 if(e.repeat)return true
 if(drag?.id===-45){
  const [clientX,clientY]=cellClient()
  endPointer({clientX,clientY,pointerId:-45})
 }else if(!drag){
  $('bag').dispatchEvent(pointerAt(...cellClient(),-45))
  if(drag?.id===-45){drag.active=true;previewDrag()}
 }
 describeCell();clearPanel();return true
}
$('bag').onfocus=()=>{if(initialized){describeCell();clearPanel()}}
$('bag').onblur=()=>{if(drag?.id===-45)cancelDrag();if(initialized)clearPanel()}
function padLabels(){
 main.classList.toggle('pad',usingPad)
 for(const [id,key,fallback] of [['visit','X','N'],['vendor','Y','B'],['depart','RB','↵']])$(id).querySelector('kbd').textContent=usingPad?key:fallback
 if(phase==='fight')updateCombatButtons(true)
 syncLesson()
 if(modal==='guide')layoutControls()
}
function setPadMode(){
 if(usingPad)return
 usingPad=true
 if(drag?.id===-45)cancelDrag()
 document.activeElement?.blur()
 initSound();padLabels()
}
function hidePadPointer(){
 if(padMenu.hover){padMenu.hover.classList.remove('padFocus');padMenu.hover=null}
 if(!padMenu.scene)return
 padMenu.scene='';padMenu.down=false
 $('pointerGuide').hidden=true
}
function dropPadPointer(){
 if(!usingPad)return
 usingPad=false
 if(drag?.id===padMenu.id)cancelDrag()
 if(Outfit.owns(padMenu.id))Outfit.cancel()
 hidePadPointer();padAim=padMove=null;padKeys={};padLabels()
}
for(const event of ['pointermove','pointerdown','keydown'])document.addEventListener(event,e=>{
 if(!e.isTrusted)return
 if(e.type==='pointerdown'&&drag?.id===-45)cancelDrag()
 dropPadPointer()
},true)
function padActivate(target,x,y){
 if(!target||target.disabled)return
 if(modal==='outfit'&&target.matches('.kitCell,.shelfItem')){
  target.dispatchEvent(pointerAt(x,y,padMenu.id))
  if(!Outfit.owns(padMenu.id))target.click()
 }else if(target.matches('#bag,.slot,.deal,.catalogue button')){
  target.dispatchEvent(pointerAt(x,y,padMenu.id))
 }else if(target.matches('select')){
  target.selectedIndex=(target.selectedIndex+1)%target.length
  target.dispatchEvent(new Event('change'))
 }else if(target.matches('input[type=range]')){
  const rect=target.getBoundingClientRect()
  target.value=String(Math.round(Number(target.min)+(Number(target.max)-Number(target.min))*bound((x-rect.left)/rect.width,0,1)))
  target.dispatchEvent(new Event('input'))
 }else target.click()
}
function menuPad(dt,pressed,first,axes){
 if(!usingPad)return
 const m=padMenu,scene=modal||(lab?'lab':phase)
 const cursor=$('pointerGuide')
 const parent=main.getBoundingClientRect()
 if(m.scene!==scene){
  m.scene=scene;m.down=false
  m.x=narrow?320:showingPanel()&&!modal?903:modal==='stats'||modal==='book'?335:601
  m.y=narrow?680:306
 }
 if(first(1)||first(8)){
  if(Outfit.owns(m.id))Outfit.cancel()
  else if(drag)cancelDrag()
  else if(modal==='guide')Settings.back()
  else if(modal)leave()
  else if(prep()&&(selected||storeItem))clearSelection()
  else if(lab&&prep())exitLab()
  else if(prep())showBag(false)
  return
 }
 if(first(2)&&modal==='outfit')Outfit.rotate()
 if(first(2)&&!modal&&prep())rotateItem()
 if(first(3)&&!modal&&prep()&&!drag){openBook();return}
 const a=axes(0)||{x:0,y:0},speed=pressed[6]?176:729
 if(!m.repeat||m.repeat<performance.now()||[12,13,14,15].some(first)){
  const dx=Number(!!pressed[15])-Number(!!pressed[14]),dy=Number(!!pressed[13])-Number(!!pressed[12])
  if(dx||dy){
   const tile=$('ui').getBoundingClientRect().width/(1200*scale)
   const kit=modal==='outfit'&&(Outfit.owns(m.id)||m.hover?.matches('.kitCell'))
   m.x+=dx*(kit?Outfit.stride:53*tile);m.y+=dy*(kit?Outfit.stride:52*tile)
   m.repeat=performance.now()+([12,13,14,15].some(first)?322:139)
  }
 }
 m.x=bound(m.x+Math.sign(a.x)*a.x*a.x*speed*dt,5,(narrow?640:1200)-5)
 m.y=bound(m.y+Math.sign(a.y)*a.y*a.y*speed*dt,5,(narrow?1392:676)-5)
 cursor.hidden=false;cursor.style.left=m.x+'px';cursor.style.top=m.y+'px';cursor.classList.toggle('down',pressed[0])
 const x=parent.left+m.x*scale,y=parent.top+m.y*scale
 const el=document.elementFromPoint(x,y)
 const target=el?.closest('#bag,button,input,select,.starGrid i')
 if(m.hover!==target){
  m.hover?.classList.remove('padFocus');m.hover=target
  if(target&&!target.disabled){target.classList.add('padFocus');sound('hover')}
 }
 const scroll=axes(2)?.y||Number(!!pressed[5])-Number(!!pressed[4])
 if(scroll){
  const pane=el?.closest('#statList,#recipes,#card,.catalogue,.labResults,.settingScroll')||({stats:$('statList'),book:$('recipes'),guide:$('guide').querySelector('.setPage:not([hidden]) .settingScroll')}[modal])||(!$('card').hidden?$('card'):null)
  if(pane)pane.scrollTop+=scroll*dt*440
 }
 if(first(0))padActivate(target,x,y)
 else if(pressed[0]&&target?.matches('input[type=range]'))padActivate(target,x,y)
 const point={clientX:x,clientY:y,pointerId:m.id}
 if(Outfit.owns(m.id)){
  if(pressed[0])Outfit.hover(point)
  else Outfit.release(point)
 }
 if(drag?.id===m.id){
  if(pressed[0])movePointer(point)
  else endPointer(point)
 }
 m.down=pressed[0]
}

// The help page shows one input family at a time.
const helpBindings=document.querySelector('#guide dl')
const defaultBindings=helpBindings.innerHTML
const padBindings=[
 ['左／右搖桿','移動／瞄準'],['X／RT','主攻／施法'],['LB／RB','切換技能'],['LT／方向下','格擋／蓄力'],['A／方向上','翻滾，按住接跑／職業招式一'],['Y／B','職業招式二／三'],['R3／方向左右','奧義／補給'],['城內 RT／RB','奔跑／啟程'],['營地 X／Y','天賦／背包'],['選單鍵','暫停／返回'],['選單 A／B','按住拖動／返回'],['選單 X／Y','旋轉／合成表'],['選單右搖桿','捲動清單，LT 慢移指標']
]
const touchBindings=[
 ['左側拖曳','移動，推遠奔跑'],['右側點按','優先攻擊附近敵人'],['輕點主攻或技能','自動朝附近敵人出招'],['按住主攻','連擊，滑動可轉向'],['點按招式','展開或收起其他動作'],['按住蓄力','鬆開使出蓄力攻擊'],['按住格擋','迎向敵人來襲'],['拖曳技能','瞄準後放手施法'],['按住光織','拖曳掃射，放手停下'],['點按頭像','充滿後發動奧義'],['翻滾鍵','翻滾，按住接跑'],['指南針／背包','暫停及查看配搭'],['拖曳物品','移動、購買或鑲嵌'],['點選物品','旋轉、暫存及合成']
]
function layoutControls(){
 const pad=usingPad,touch=touchMode()
 if(!pad&&!touch){helpBindings.innerHTML=defaultBindings;return}
 helpBindings.replaceChildren()
 for(const [key,title] of pad?padBindings:touchBindings){
  node('dt',helpBindings,key);node('dd',helpBindings,title)
 }
}
