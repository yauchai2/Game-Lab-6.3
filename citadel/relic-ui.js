'use strict'
// The spring and the field pouch share a compact catalogue. The spring owns
// reusable patterns. The pouch contains individual items from this expedition.
const Spring=(()=>{
 const root=$('relics'),R=Relics
 const ready=()=>!!profile.completed||!!profile.legacyRank||profile.clears>=2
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
  if(!r?.quantity&&!q)return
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
  if(profile.clears===2)node('span',row,'可在合成表查看配方')
 }
 function open(){
  if(lab||trial||!prep()||drag)return
  if(town()&&!ready()){say('再過 '+(2-profile.clears)+' 區，收藏工坊就會開放。');return}
  if(!town()&&!haul().length){say('戰利品已收好。下一區還有新發現！');return}
  if(town())Foundry.reset()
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
  if(town())return Foundry.show(root)
  root.className='cream center'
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
   tile.title=tile.ariaLabel=caption(v)+(town()?'':'　第 '+v.wave+' 區')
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
   node('span',stage,(showPrize?'許願成功　':town()?'':'第 '+q.wave+' 區　')+label,'wishRibbon')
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
   if(missing>0)b.title='擊倒敵人並完成這一區來收集琥珀'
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
  if(town()||unveiling)return
  const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-4,ArrowDown:4}[k]
  if(step){
   e.preventDefault()
   inspect(bound(index+step,0,view().length-1))
  }
 }
 return {open,show,keys,recap,ready,claim}
})()


// Permanent entries never share a mutable stat array with a battle item.
const Foundry=(()=>{
 const grades=['','魔法','稀有','史詩','傳奇']
 const names={...Relics.traits,...Relics.gifts}
 const title=i=>grades[i.rank]+' · '+db[i.id].name+(i.plus?' +'+i.plus:'')
 const lines=i=>i.mods.map(m=>names[m].join('　')).join(' · ')
 let filter,key,confirmKey,smith
 function reset(){
  filter='全部';key=confirmKey=null;smith=false
 }
 // Preview in the lab's isolated checkpoint. A preview never changes equips.
 function tryOn(q){
  if(!atHome()||!profile.vault?.includes(q)||!Voyage.ready('lab'))return
  leave();enterLab()
  if(!lab)return
  let piece=inventory.find(i=>i.id===q.id)
  if(!piece){
   const preview=make(q.id)
   piece=vacancy(preview)
   if(!piece){
    const old=inventory
    inventory=[];piece=vacancy(preview)
    if(!piece){inventory=old;exitLab();return}
    inventory.push(piece)
    for(const other of old){
     const spot=vacancy(other,inventory,other)
     if(spot)inventory.push(spot)
     else if(stash.includes(null))stash[stash.indexOf(null)]=other
    }
   }else inventory.push(piece)
  }
  Object.assign(piece,{origin:q.key,plus:q.plus,mods:[...q.mods]})
  hero.max=hero.hp=maxLife();selected=piece
  lab.tab=q.id[0];renderUI();sound('bag')
 }
 function show(root){
  const p=profile,v=p.vault??=[],tag=job+'.'+Voyage.stance()
  if(!filter||v.length<2)filter='全部'
  const shown=v.filter(q=>filter==='全部'||(filter==='可攜帶'?Voyage.stock().includes(q.id):filter==='裝備'?gear(q):!gear(q)))
  const q=shown.find(i=>i.key===key)||shown.at(-1)
  const scroll=root.querySelector('.forgeList')?.scrollTop||0
  root.replaceChildren();root.className='cream center foundry'
  root.classList.toggle('firstPiece',v.length<=1)
  root.classList.toggle('emptyForge',!v.length)
  const bar=node('header',root)
  node('h2',bar,'收藏')
  if(v.length)node('small',bar,'金幣 '+(p.wallet||0)+'　琥珀 '+(p.amber||0))
  closeIcon(bar,leave)
  if(!v.length){
   textLine(root,'擊敗首章首領，帶回第一件永久收藏。')
   const ft=node('footer',root,null,'forgeActions')
   button(ft,'查看旅圖',()=>openModal('atlas'),'green')
   return
  }
  const layout=node('div',root,null,'wishDuo')
  if(v.length>1){
   const left=node('div',layout,null,'shelfPage')
   const nav=node('div',left,null,'forgeActions')
   for(const a of ['全部','裝備','寶石','可攜帶']){
    const b=button(nav,a,()=>{filter=a;confirmKey=null;smith=false;show(root)},a===filter?'teal':'soft')
    b.ariaPressed=String(a===filter)
   }
   const list=node('div',left,null,'forgeList')
   for(const i of shown.slice().reverse()){
    const b=button(list,'',()=>{key=i.key;confirmKey=null;smith=false;show(root)},'wishTile')
    b.dataset.itemId=i.id;b.dataset.collectionKey=i.key;b.dataset.grade=i.rank
    b.title=b.ariaLabel=title(i)
    b.ariaPressed=String(i===q);icon(b,i.id)
    if(i.plus)node('small',b,'+'+i.plus)
   }
   list.scrollTop=scroll
  }
  const panel=node('div',layout,null,'forgeDetail')
  if(!q){textLine(panel,'這一類尚未收藏。');return}
  key=q.key
  const part=Voyage.slot(q.id),usable=Voyage.stock().includes(q.id)
  const engraving=!!q.offer||smith
  const plan=usable&&Techniques.enabled()?Outfit.estimate(q.id,q):null
  const top=node('div',panel,null,'itemFocus')
  const pic=icon(top,q.id)
  pic.dataset.grade=q.rank
  const caption=node('div',top)
  const heading=node('h3',caption,title(q));heading.dataset.grade=q.rank
  textLine(caption,(usable?part:'換職業或武器後可帶')+'　·　'+db[q.id].area+' 格')
  if(!engraving)textLine(panel,gear(q)?equipmentText({...q,l:1}):db[q.id].effect)
  if(!engraving&&plan){
   const preview=Outfit.projection(panel,plan)
   if(v.length===1)preview.open=true
  }else if(!engraving&&usable&&Techniques.enabled())textLine(panel,'目前旅裝放不下 · 可先整理背包')
  const gain=support(q)?'連接技能冷卻 −4%':isCut(q)?'鑲嵌目標效能 +4%':skill(q)?'技能主數值 +4%':'裝備效能 +4%'
  function commit(){
   gold=p.wallet||0
   Voyage.plant(Voyage.stance());hero.max=hero.hp=maxLife()
   saveGame();sound('forge');confirmKey=null;show(root)
  }
  function purchase(actions,label,cost,amber,go,style='soft'){
   const needGold=Math.max(0,cost-(p.wallet||0)),needAmber=Math.max(0,amber-(p.amber||0))
   const b=button(actions,'',()=>{
    if(!atHome()||modal!=='relics'||key!==q.key||!v.includes(q)||!b.isConnected||(p.wallet||0)<cost||(p.amber||0)<amber)return
    p.wallet-=cost;p.amber=(p.amber||0)-amber;go();commit()
   },style)
   node('span',b,label)
   const costText=cost+' 金幣'+(amber?' · '+amber+' 琥珀':'')
   const short=[needGold?needGold+' 金幣':'',needAmber?needAmber+' 琥珀':''].filter(Boolean).join('、')
   node('small',b,costText)
   b.title=label+' · '+costText+(short?' · 欠 '+short:' · 餘 '+((p.wallet||0)-cost)+' 金幣'+(amber?'、'+((p.amber||0)-amber)+' 琥珀':''))
   if(short)node('small',b,'欠 '+short,'missingCost')
   b.disabled=!!short
  }
  if(q.offer){
   const {at,mod}=q.offer
   node('small',panel,'重鑄完成。保留一項，下趟生效。')
   const swap=node('div',panel,null,'swapTerms')
   for(const [m,label] of [[q.mods[at],'保留原詞條'],[mod,'換成新詞條']]){
    const b=button(swap,'',()=>{
     if(!b.isConnected||!q.offer)return
     q.mods[at]=m;delete q.offer;commit()
    },m===mod?'green':'soft')
    node('span',b,label);node('b',b,names[m].join(' · '))
   }
  }else{
   if(engraving){
    node('small',panel,'下趟生效　·　每級'+gain)
    if(q.plus<5&&plan){
     const after=Outfit.estimate(q.id,{...q,plus:q.plus+1},{list:plan.list})
     const a=build(plan.trialBag),b=build(after.trialBag)
     const shifts=[['power','普攻'],['defense','減傷'],['max','生命'],['speed','移速']].filter(([k])=>a[k]!==b[k])
     const compare=shifts.map(([k,label])=>label+' '+round(a[k])+' → '+round(b[k])).join('　')
     if(compare)textLine(panel,compare)
     else if(after.line!==plan.line)textLine(panel,after.lead+' · '+plan.line+' → '+after.line)
    }
    const actions=node('div',panel,null,'forgeActions prices')
    if(q.plus<5)purchase(actions,'強化 +'+q.plus+' → +'+(q.plus+1),50*2**q.plus,0,()=>q.plus++,'green')
    if(q.rank<3)purchase(actions,'升至'+grades[q.rank+1],q.rank===1?300:900,q.rank===1?3:8,()=>{
     q.mods.push(pick(Object.keys(Relics.traits).filter(m=>!q.mods.includes(m))));q.rank++
    })
   }
   for(const [j,m] of q.mods.entries()){
    const line=node('div',panel,null,'modRow')
    node('span',line,names[m].join(' · '))
    if(engraving&&Relics.traits[m])purchase(line,'重鑄',100,1,()=>{
     q.offer={at:j,mod:pick(Object.keys(Relics.traits).filter(x=>!q.mods.includes(x)))}
    })
   }
  }
  if(confirmKey===q.key){
   const question=node('div',panel,null,'recycleItem')
   textLine(question,'永久分解這件'+db[q.id].name+'？已裝備的版本會換回另一件。')
   const actions=node('div',question,null,'forgeActions')
   button(actions,'取消',()=>{confirmKey=null;show(root)},'soft')
   const destroy=button(actions,'確認分解　+'+q.rank+' 琥珀',()=>{
    if(!destroy.isConnected||!atHome()||confirmKey!==q.key||!v.includes(q)||!v.some(i=>i!==q&&i.id===q.id))return
    v.splice(v.indexOf(q),1);p.amber=(p.amber||0)+q.rank
    for(const map of Object.values(p.equips||{}))if(map[q.id]===q.key)delete map[q.id]
    reset();commit()
   },'danger')
   question.scrollIntoView({block:'nearest'})
   return
  }
  const footer=node('footer',root,null,'forgeActions')
  if(!q.offer){
   if(engraving&&v.some(i=>i!==q&&i.id===q.id)){
    button(footer,'分解重複款',()=>{confirmKey=q.key;show(root)},'soft')
   }
   button(footer,engraving?'物品':'強化',()=>{smith=!engraving;show(root)},'soft').ariaExpanded=String(engraving)
  }
  if(usable&&Voyage.ready('lab'))button(footer,plan?'試招':'試裝',()=>{
   if(!atHome()||!v.includes(q)||modal!=='relics'||key!==q.key)return
   if(!plan)return tryOn(q)
   leave();Lodge.rehearse(plan)
  },'teal').id='tryKeepsake'
  if(usable)button(footer,plan?'帶上':'編入旅裝',()=>{
   if(!atHome()||!v.includes(q)||modal!=='relics'||key!==q.key)return
   if(plan&&!Voyage.valid(plan.list,job,run.stance))return
   const equips=(p.equips??={})[tag]??={}
   equips[q.id]=q.key
   if(plan){Voyage.commit(plan.list);sound('drop')}
   else commit()
   Outfit.open(q.id)
  },'green')
  else button(footer,'到公會',()=>{leave();GuildHall.open()},'green')
 }
 return {show,title,lines,reset}
})()
