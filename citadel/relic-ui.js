'use strict'
// The spring and the field pouch share a compact catalogue. The spring owns
// reusable patterns. The pouch contains individual items from this expedition.
const Spring=(()=>{
 const root=$('relics'),R=Relics
 const ready=()=>profile.clears>=2
 const town=()=>atHome()
 const haul=()=>run.haul||[]
 const view=()=>town()?(shelf==='kept'?R.availableKeys().filter(key=>R.read(profile).kept.includes(key)):R.pool()):haul()
 let shelf='found',index=0,unveiling=false,prize='',arrival=false,visit=0
 const usingKey=()=>R.equipped()?R.toKey(R.equipped()):''
 function pill(p,n){
  const b=node('span',p,null,'amber')
  node('i',b).ariaHidden='true'
  node('b',b,''+n)
  b.title=b.ariaLabel=n+' 顆琥珀'
  return b
 }
 function focusLoot(){
  const items=haul().filter(item=>item.wave===report?.wave)
  return items.find(R.rare)||items.find(match)||items[0]||haul()[0]
 }
 function recap(p,more){
  const q=focusLoot(),r=report.treasure
  if(!r&&!q)return
  const row=node('div',more,null,'haulSummary')
  if(q){
   const b=button(p,'',()=>open(),'lootButton')
   b.id='openHaul';b.title='檢視今趟拾獲的裝備和補給（I）'
   icon(b,q.id).alt=''
   node('b',b,'戰利品 '+haul().length)
   b.insertAdjacentHTML('beforeend',symbol('next'))
  }
  if(r?.amber)pill(row,'+'+r.amber)
  if(r?.recycled)node('span',row,'已滿　換取 '+r.recycled*4+' 金幣')
  else if(r?.added)node('span',row,'新圖樣 +'+r.added)
  if(r&&profile.clears===2&&ready())node('span',row,'回城可許願')
 }
 function open(){
  if(lab||trial||!prep()||drag)return
  if(town()&&!ready()){say('再過 '+(2-profile.clears)+' 波，許願池就會開放。');return}
  if(!town()&&!haul().length){say('戰利品已收好。下一波還有新發現！');return}
  shelf=town()&&!R.pool().length?'kept':'found'
  index=town()?Math.max(0,view().indexOf(usingKey())):Math.max(0,haul().indexOf(focusLoot()))
  visit++;unveiling=false;prize='';arrival=true
  openModal('relics')
  sound('bag')
 }
 function caption(q){return R.title(q)+(R.rare(q)?' · '+R.describe(q)[1][0]:'')}
 function focusButton(selector){
  const el=root.querySelector(selector)
  el?.focus({preventScroll:true})
  if(el?.classList.contains('wishTile'))el.scrollIntoView({block:'nearest',inline:'nearest'})
 }
 function tab(which){
  if(unveiling||shelf===which)return
  shelf=which;prize='';index=Math.max(0,view().indexOf(usingKey()))
  sound('tap');show();focusButton('[data-shelf="'+shelf+'"]')
 }
 function inspect(n){
  if(unveiling||n===index||!view()[n])return
  index=n;prize='';sound('plip');show();focusButton('[aria-pressed="true"].wishTile')
 }
 function sample(p,q,cls){
  const el=icon(p,q.id,cls)
  // Catalogue art uses the unrotated bounding rectangle, including holes.
  const m=db[q.id].rotations[0],w=m[0].length,h=m.length
  el.style.setProperty('--w',w/Math.max(w,h));el.style.setProperty('--h',h/Math.max(w,h))
  return el
 }
 function show(){
  if(modal!=='relics')return
  const list=view()
  index=bound(index,0,Math.max(0,list.length-1))
  const item=list[index],q=town()?(item?R.fromKey(item):null):item
  const lastScroll=root.querySelector('.wishGrid')?.scrollTop||0
  root.replaceChildren()
  root.classList.toggle('wishing',town())
  root.classList.toggle('revealing',unveiling)
  const hd=node('header',root)
  const head=node('div',hd)
  node('h2',head,town()?'許願池':'戰利品')
  node('small',head,town()?profession().name+'　·　'+discipline().name+'　只列出可用圖樣':'只限這趟冒險　·　裝備圖樣已寄回主城')
  pill(hd,R.balance());closeIcon(hd,leave)
  const duo=node('div',root,null,'wishDuo')
  const panel=node('div',duo,null,'wishItems')
  const tabs=node('div',panel,null,'wishTabs')
  if(town()){
   const n=R.pool().length
   for(const [id,txt,total] of [['found','可抽取',n],['kept','已珍藏',R.availableKeys().length-n]]){
    const a=button(tabs,txt+'　'+total,()=>tab(id))
    a.dataset.shelf=id;a.ariaPressed=String(id===shelf);a.disabled=unveiling
   }
  }else{
   node('b',tabs,'拾獲物品')
   node('small',tabs,haul().length+' / '+R.limit)
  }
  const grid=node('div',panel,null,'wishGrid')
  grid.ariaLabel=town()?'已發現的圖樣':'拾獲的物品'
  grid.role='group'
  for(const [n,entry] of list.entries()){
   const v=town()?R.fromKey(entry):entry
   const tile=button(grid,'',()=>inspect(n),'wishTile')
   tile.disabled=unveiling;tile.ariaPressed=String(n===index)
   tile.title=tile.ariaLabel=caption(v)+(town()?'':'　第 '+v.wave+' 波')
   tile.dataset.rarity=R.rare(v)?'rare':v.stamp?'fine':'basic'
   tile.dataset.loot=town()?entry:v.id
   tile.dataset.itemId=v.id
   sample(tile,v,'wishArt').alt=''
   node('span',tile,v.stamp?R.describe(v)[0][0]:db[v.id].name.slice(0,4))
   if(R.rare(v))node('i',tile,'◆')
   if(town()&&usingKey()===entry)node('b',tile,'✓')
   if(arrival&&prefs.motion&&n<15){
    tile.classList.add('wishEnter');tile.style.setProperty('--delay',Math.min(n,7)*28+'ms')
   }
  }
  // Empty recesses hint at room for the next finds, without adding buttons.
  if(list.length)for(let n=list.length;n<(narrow?8:12);n++){
   const d=node('div',grid,'◆','wishSocket')
   d.setAttribute('aria-hidden','true')
  }
  if(!list.length)textLine(grid,shelf==='kept'?'許願後，取得的圖樣會留在這裏。':'擊倒敵人，過關後就能收集新圖樣。','wishEmpty')
  grid.scrollTop=lastScroll
  const note=node('div',panel,null,'wishNote')
  if(town()){
   if(shelf==='found'&&list.length)textLine(note,'每件機率 1 / '+list.length+'　·　許願後移出抽取名單')
   else if(shelf==='kept')textLine(note,'每套旅裝可選一件珍藏，照常佔用件數和格子。')
   textLine(note,'通關保留圖樣。每件裝備得 1 顆琥珀，稀有及重複各多 1 顆。')
  }else{
   textLine(note,'清場時自動收集。滿 12 件後，新拾獲的每件換成 4 金幣。')
   textLine(note,'換成金幣或用於合成，都會保留圖樣。')
  }
  const detail=node('div',duo,null,'wishDetail')
  if(q){
   const rare=R.rare(q),showPrize=prize&&prize===item
   detail.classList.toggle('golden',rare)
   const stage=node('div',detail,null,'wishStage')
   if(showPrize)stage.classList.add('won')
   const shine=node('i',stage,null,'wishLight')
   shine.ariaHidden='true'
   for(const [x,y] of [[22,29],[67,56],[74,18],[33,66],[75,68]]){
    const sp=node('i',stage,null,'wishTwinkle')
    sp.style.cssText='left:'+x+'%;top:'+y+'%;--delay:-'+(x%9)/5+'s'
   }
   sample(stage,q,'wishProduct').alt=''
   const label=rare?'稀有':q.stamp?'精良':db[q.id].category
   node('span',stage,(showPrize?'許願成功　':town()?'':'第 '+q.wave+' 波　')+label,'wishRibbon')
   const text=node('div',detail,null,'wishWords')
   text.setAttribute('aria-live','polite')
   node('h3',text,R.title(q))
   const i={...q,r:0,l:1}
   textLine(text,offsets(i).length+' 格　·　'+(gear(i)?equipmentText(i):db[q.id].effect),'wishEffect')
   for(const [k,v] of R.describe(q)){
    const l=node('div',text,null,'affixLine')
    node('b',l,k);node('span',l,v)
   }
   if(q.stamp){
    const repeats=!town()&&q.stamp.split('.').some(tag=>R.has(tag))
    const easy=!town()&&FirstSteps.enabled()&&profile.clears===2&&match(q)
    textLine(text,repeats?'已有相同詞綴，效果不會疊加':easy?'套用到同款，不佔新格。保留位置與等級。':'上陣時生效，同名詞綴不疊加。','wishStack')
   }
   const act=node('div',detail,null,'wishActions')
   if(town())homeActions(item,q,act)
   else fieldActions(q,act)
  }else{
   const blank=node('div',detail,null,'wishRest')
   icon(blank,'M04')
   node('h3',blank,shelf==='found'?'已沒有待抽圖樣':'珍藏架還是空的')
   textLine(blank,'擊敗首領必得一件稀有裝備。每片大地都有不同的稀有詞綴。')
   if(R.pool().length)button(blank,'看看可抽取的圖樣',()=>tab('found'),'teal')
  }
  arrival=false
  if(item&&(!lastScroll||unveiling))grid.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'})
 }
 function homeActions(key,q,act){
  if(shelf==='found'){
   const missing=R.price-R.balance()
   const b=button(act,missing>0?'還差 '+missing+' 顆琥珀':'許願一次　'+R.price+' 顆琥珀',wish,'green')
   b.id='wishOnce';b.disabled=missing>0||unveiling
   if(missing>0)b.title='擊倒敵人並完成這一波來收集琥珀'
   return
  }
  const active=key===usingKey(),plan=R.preview(key)
  if(active){
   const un=button(act,'取消選用',()=>wear(''),'soft')
   un.disabled=unveiling
   const b=button(act,plan?.ready?'查看旅裝':'排入旅裝',()=>Outfit.open(q.id),'teal')
   b.id='visitPack';b.disabled=unveiling
   return
  }
  const caption=plan?.lost?'換下'+db[plan.lost.id].name:plan?.ready?'選入旅裝':'選用並編排'
  const b=button(act,caption,()=>wear(key),plan?.ready?'green':'teal')
  b.id='wearWish';b.disabled=unveiling||!plan
 }
 function wish(){
  if(unveiling||shelf!=='found')return
  const result=R.draw()
  if(!result)return
  // Commit before the flourish. Leaving during the reveal never spends twice.
  prize=result;shelf='kept';unveiling=prefs.motion
  index=view().indexOf(result)
  sound('castRelic');show()
  if(!unveiling)return
  const token=visit
  setTimeout(()=>{
   if(token!==visit||!unveiling||modal!=='relics')return
   unveiling=false;root.classList.remove('revealing')
   root.querySelectorAll('button:not(.icon)').forEach(el=>{el.disabled=false})
   sound(R.rare(R.fromKey(result))?'relicGold':'socket')
  },770)
 }
 function wear(key){
  if(unveiling||!town()||modal!=='relics')return
  const plan=R.preview(key)
  if(!plan||!R.choose(key)){say('先整理旅裝，保留一件職業武器和一招技能。');return}
  prize='';sound('socket')
  if(key&&!plan.ready){Outfit.open(plan.next.id);return}
  show()
  say(key?'已排入旅裝　·　下次啟程自動攜帶':'已收回珍藏')
 }
 function match(q){return q.stamp&&inventory.find(i=>i.id===q.id&&!i.stamp)}
 function fieldActions(q,act){
  const same=match(q),room=vacancy({id:q.id,r:0})
  if(same){
   const b=button(act,'套用到同款',()=>claim(q,'inscribe'),'green')
   b.id='inscribe';b.title='使用這件戰利品，保留原本裝備的等級、位置與鑲嵌'
  }
  const pack=button(act,room?'放入背包':'背包已滿',()=>claim(q,'pack'),same?'soft':'green')
  pack.id='packLoot';pack.disabled=!room
  const hold=button(act,'暫存',()=>claim(q,'hold'),'soft');hold.id='holdLoot';hold.disabled=!stash.includes(null)
  const sell=button(act,'售出 +4',()=>claim(q,'gold'),'soft');sell.id='sellLoot'
 }
 function claim(q,where,fromCamp=false){
  if((fromCamp?modal!==''||phase!=='shop':modal!=='relics')||!prep()||town()||lab||trial||!['pack','gold','hold','inscribe'].includes(where))return
  const list=haul(),n=list.indexOf(q),pos=vacancy({id:q.id,r:0}),same=match(q),slot=stash.indexOf(null)
  if(n<0||where==='pack'&&!pos||where==='hold'&&slot<0||where==='inscribe'&&!same)return
  const before=hero.max
  checkpoint()
  list.splice(n,1)
  FirstSteps.mark('loot')
  resetChoice()
  let item=null
  if(where==='gold')gold+=4
  else if(where==='inscribe'){same.stamp=q.stamp;item=same}
  else{
   item=make(q.id)
   if(q.stamp)item.stamp=q.stamp
   if(where==='hold')stash[slot]=item
   else inventory.push(Object.assign(item,pos))
  }
  const keepOpen=list.length&&['gold','hold'].includes(where)
  if(!keepOpen){
   modal='';bagOpen=true
   selected=item
   clearActions()
  }else index=bound(index,0,list.length-1)
  changed();sound(where==='gold'?'coin':'socket')
  if(where==='inscribe'&&hero.max>before&&FirstSteps.enabled()){
   say(nameOf(same)+'　生命上限 '+before+' → '+hero.max)
   return
  }
  say(where==='gold'?'已換取 4 金幣':where==='hold'?'已放入暫存':where==='inscribe'?'已套用詞綴，原有等級與鑲嵌保留':'已放入背包')
 }
 function keys(e){
  const k=e.code
  if(k==='KeyI'){if(!e.repeat)leave();return}
  if(unveiling)return
  const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-4,ArrowDown:4}[k]
  if(step){
   e.preventDefault()
   inspect(bound(index+step,0,view().length-1))
  }
 }
 return {open,show,keys,recap,ready,claim}
})()

