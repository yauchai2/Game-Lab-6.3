'use strict'
const node=(tag,parent,text,cls)=>{
 const el=document.createElement(tag)
 if(cls)el.className=cls
 if(text!=null)el.textContent=text
 if(parent)parent.append(el)
 return el
}
const symbol=id=>'<svg aria-hidden="true"><use href="#i-'+id+'"/></svg>'
function button(parent,text,fn,cls,icon){
 const b=node('button',parent,text,cls);b.onclick=fn
 if(icon)b.insertAdjacentHTML('afterbegin',symbol(icon))
 return b
}
function glyph(parent,name){
 const im=node('i',parent,null,'ink '+name)
 im.setAttribute('aria-hidden','true')
 return im
}
function heading(parent,name,text){
 const title=node('h2',parent)
 glyph(title,name)
 title.append(text)
 return title
}
function icon(parent,id,cls){
 const im=node('img',parent,null,cls);im.alt=db[id].name;im.src=images[id].src;return im
}
function closeIcon(parent,fn){
 const b=button(parent,'',fn,'icon','x');b.ariaLabel='關閉';return b
}
const textLine=(parent,t,cls)=>t?node('p',parent,t,cls):null
function clearSelection(){resetChoice();renderUI()}
function details(){
 const box=window.Pouch?.dossier()||$('card'),i=selected||storeItem
 box.hidden=true;box.replaceChildren()
 if(!i||!prep()&&modal!=='backpack'||modal&&modal!=='backpack')return
 const head=node('header',box)
 icon(head,i.id,'bigIcon')
 const info=node('div',head)
 node('h2',info,nameOf(i)+(i.l>1?' · '+i.l+' 階':''))
 const on=inside(i),shop=i===storeItem
 const where=shop?'戰利品':on?'上陣':'暫存'
 node('small',info,where+(on?' '+coords(i):'')+' · '+db[i.id].category+' · '+offsets(i).length+' 格')
 const diagram=node('span',head,null,'footprint'),shape=mask(i)
 diagram.style.gridTemplateColumns='repeat('+shape[0].length+', 1fr)'
 diagram.ariaLabel='佔格圖案 '+shape.join(' / ')
 for(const row of shape)for(const filled of row)node('i',diagram,null,filled==='1'?'filled':'')
 closeIcon(head,clearSelection)
 for(const q of [i.rune11,i.socket11])if(q?.grade)textLine(box,Weave.grades[q.grade]+' · '+Weave.desc(q),'craftText')
 let lines=[]
 if(!modal&&!shop&&bought&&phase==='shop'&&!lab&&!drag){
  const bar=node('div',box,null,'pick8')
  button(bar,'自由試招',Lodge.rehearse,'teal')
 }
 Lodge.inspect(box,i)
 const preview=FirstSteps.suggestion(i)
 const users=ownerOf(i.id),branch=branchOf(i.id)
 if(users.length<5)textLine(box,users.map(k=>guild[k].name).join('、')+(users.length===1?'專用':'可用')+(branch?'　·　'+branch.name+(handPiece()===i?'　·　主手':on?'　·　副裝 35% 主攻加成':''):''),'subtle')
 if(i.stamp){
  for(const [k,v] of Relics.describe(i)){
   const l=node('div',box,null,'affixLine')
   node('b',l,k);node('span',l,v)
  }
 }
 if(branch)textLine(box,branch.desc)
 if(skill(i)){
  const current=stats(i,on?inventory:[])
  textLine(box,db[i.id].tags.join('　')+(i.infused?'　已淬鍊':''),'subtle')
  textLine(box,'基礎　'+db[i.id].effect)
  textLine(box,(on?'上陣　':'')+statLine(current)+(extraLine(current)?' ／ '+extraLine(current):''),'result')
  const connections=current.links.map(id=>db[id].name).concat(current.equipment.map(nameOf))
  if(connections.length)lines.push('連接　'+connections.join('、'))
  if(i.mate){
   const partner=byId(i.mate,owned())
   const pair=skillPairs.find(p=>p.key===pairKey(i.id,partner.id))
   lines.push((fusion(i)?'融合中':'已綁定，需放回棋盤共邊')+' · '+pair.name+'　'+pair.effect)
  }
 }else if(preview){
  const combo=node('div',box,null,'skillPreview')
  icon(combo,preview.skillItem.id)
  const what=node('div',combo)
  node('b',what,nameOf(preview.skillItem)+(preview.linked?'　已連接':'　＋　'+nameOf(i)))
  node('span',what,preview.description)
  if(!preview.linked&&!shop)textLine(box,'把寶石移到技能的上下左右便會生效。','subtle')
 }else if(support(i)){
  for(const id of parts(i)){
   const d=db[id],liked=on?inventory.filter(g=>linksTo(i,g).includes(id)).map(nameOf):[]
   textLine(box,d.name+' · '+d.tags.join('／')+'　'+d.effect)
   if(on)textLine(box,liked.length?'已連接　'+liked.join('、'):'未連接 · 貼近相容技能的上下左右',liked.length?'result':'subtle')
  }
 }else if(gear(i)){
  textLine(box,equipmentText(i)+(i.star?'　護符 +10 生命':''))
  const hits=on?inventory.filter(g=>gearLink(i,g)).map(nameOf):[]
  if(hits.length)textLine(box,'已加成　'+hits.join('、'),'result')
  else if(on&&(weaponRules[i.id]||['R01','R02'].includes(i.id)))lines.push('移到相容技能旁，可啟動額外效果。')
 }else textLine(box,db[i.id].effect)
 if(isCut(i)){
  textLine(box,'可鑲嵌　'+cutDescription(i.id,job),'subtle')
  if(!modal){
   openDemo(box,i.id)
   const targets=cutHosts(i)
   if(targets.length){
    const ft=node('footer',box,null,'sockets')
    for(const o of targets){
     const b=button(ft,(o.cut?'換入':'鑲入')+nameOf(o)+' '+coords(o),()=>socketGem(i,o),'teal')
     b.disabled=o.cut===i.id||shop&&!buyAllowed()
    }
   }else textLine(box,'先將相容物品放入棋盤，再把這顆寶石拖到上面。','subtle')
  }
 }
 if(i.cut){
  const line=node('div',box,null,'cutline')
  icon(line,i.cut);node('b',line,nameOf({id:i.cut}))
  demoButton(line,box,i.cut)
  if(!modal)button(line,'取下',()=>removeGem(i),'soft')
  textLine(box,db[i.cut].effect,'subtle')
 }else if((on&&skill(i)||on&&gear(i))&&!modal){
  const options=owned().filter(g=>isCut(g)&&accepts(g.id,i))
  if(options.length){
   const ft=node('footer',box,null,'sockets')
   for(const g of options)button(ft,'鑲入'+nameOf(g),()=>socketGem(g,i),'teal')
  }
 }
 if(on&&(gear(i)||skill(i))){
  for(const [k,o] of Object.entries(pathLinks()))if(o.w===i||o.i===i)textLine(box,paths[k][0]+'　'+paths[k][3],'result')
 }
 if(!preview&&support(i)&&modal!=='backpack')textLine(box,'棋盤上的藍色標記標出能連接技能的空格。','subtle')
 for(const t of lines)textLine(box,t,'subtle')
 for(const bonus of [i,i.socketBonus])if(bonus?.origin)textLine(box,'收藏副本 +'+bonus.plus+'　'+Foundry.lines(bonus),'result')
 if(modal==='backpack'){
  const used=skills.find(s=>s.i===i)
  if(used)textLine(box,'本區施放 '+used.casts+' 次　·　冷卻剩餘 '+round(used.cd)+' 秒','craftText')
  box.hidden=false;return
 }
 if(shop){
  if(i.id===wishedId())textLine(box,'追蹤中　·　'+trackedRule().name,'result')
  if(skill(i)&&FirstSteps.enabled()&&Voyage.ready('craft')){
   const partner=inventory.find(o=>skill(o)&&!o.mate&&guildBonds.some(r=>r.key===pairKey(i.id,o.id)))
   if(partner){
    const bond=guildBonds.find(r=>r.key===pairKey(i.id,partner.id))
    textLine(box,'和'+nameOf(partner)+'共邊可合成「'+bond.name+'」。4 秒內接連使出兩招即可觸發。','craftText')
   }
  }
  const fee=payable(offer)
  textLine(box,fee>gold?'還差 '+(fee-gold)+' 金幣':preview?'拖到亮格，或選取並連接。每區限一件。':'四選一　·　拖至背包或點選空格。',fee>gold?'conflict':'subtle')
  const ft=node('footer',box)
  const place=button(ft,preview?'選取並連接':'自動放置',()=>autoPlace(i),'green')
  if(preview)place.id='buyLink'
  place.disabled=fee>gold
  const add=button(ft,'選入暫存',()=>sendToStash(i))
  add.disabled=fee>gold||!stash.includes(null)
  if(offsets(i).length>1)button(ft,'旋轉',rotateItem,'','rotate')
 }else{
  const crafts=on&&Voyage.ready('craft')?books.flatMap((_,k)=>findCrafts(k,i)).sort((a,b)=>Number(!!a.reason)-Number(!!b.reason)):[]
  if(crafts.length){
   const c=crafts[0],other=c.items.find(o=>o!==i)
   textLine(box,(other?'與'+nameOf(other)+'合成':'改造')+'「'+craftName(c)+'」　'+(c.fee?db[c.fee[0]].name+' × '+c.fee[1]+'　':'')+c.rule.effect,'craftText')
   const cf=node('footer',box)
   if(!c.reason)button(cf,'合成 '+craftName(c),()=>Paper.craft(c),'green')
   else textLine(cf,c.reason,'conflict')
   button(cf,'查看配方',()=>openBook(c.tab))
  }else if(isCut(i))textLine(box,'需鑲入相容物品才會生效。','subtle')
  else if(!on)textLine(box,'暫存中的物品不會在戰鬥中生效。','subtle')
  else if(Voyage.ready('craft')&&on&&(gear(i)||skill(i)||support(i))&&!i.mate)textLine(box,'查看合成表，尋找可配搭的物品。','subtle')
  const ft=node('footer',box)
  if(preview&&!preview.linked)button(ft,'連接技能',()=>autoPlace(i),'green').id='moveLink'
  if(branch&&on&&branch!==discipline())button(ft,'改用'+branch.name,()=>applyStance(branch.n),'teal')
  if(skill(i)&&on&&orderedSpells()[0]!==i)button(ft,'設為首招',()=>makeFirst(i),'soft')
  supplySwitch(ft,i.id,details)
  if(i.id==='C03'&&on)button(ft,'食用',()=>eat(i),'green').disabled=hero.hp>=hero.max
  if(offsets(i).length>1)button(ft,'旋轉 R',rotateItem,'','rotate')
  if(on)button(ft,'暫存',()=>sendToStash(i)).disabled=!stash.includes(null)
  else if(!preview)button(ft,isCut(i)?'放入空格':'自動上陣',()=>autoPlace(i),'green')
  if(i.mate&&on)button(ft,'拆開',()=>releaseLink(i))
  if(!i.cut&&!i.mate&&lab)button(ft,'取下',()=>{salePending=i;sell(i)})
  else if(!i.cut&&!i.mate)button(ft,(salePending===i?'確認拆解':'拆解')+' · '+db.M01.name+' +1',()=>sell(i),salePending===i?'danger':'')
 }
 box.hidden=false
}
let bookTab=0,readyOnly=false
function openBook(tab=0,ready=false){
 if(!prep()||drag)return
 if(!Voyage.allow(tab===4?'cuts':'craft'))return
 if(atCamp()&&!atHome())showBag(true)
 if(!arguments.length&&prefs.minimal&&!atHome()){
  const recommended=availableCrafts().find(e=>!e.reason&&(e.tab!==4||Voyage.ready('cuts')))
  if(recommended){tab=recommended.tab;ready=true}
 }
 bookTab=tab;readyOnly=ready;openModal('book')
}
const coords=i=>{const [x,y]=cells(i)[0];return String.fromCharCode(x+65)+(y+1)}
// Tapping a recipe name reveals its effect. Buy, pin, preview and forge
// buttons keep their own hit targets and continue to support gamepads.
function foldEntry(row,title,detail,initial){
 const name=title.firstChild
 const read=document.createElement('button')
 read.className='foldEntry'
 read.append(name.textContent)
 glyph(read,'down')
 name.replaceWith(read)
 const apply=visible=>{
  read.setAttribute('aria-expanded',String(visible))
  detail.hidden=!visible
  row.classList.toggle('expanded',visible)
 }
 apply(initial)
 read.onclick=()=>{
  const list=row.parentNode
  const before=row.getBoundingClientRect().top
  const next=detail.hidden
  for(const other of list.querySelectorAll('.recipe.expanded')){
   if(other===row)continue
   const trigger=other.querySelector('.foldEntry')
   trigger.setAttribute('aria-expanded','false')
   other.classList.remove('expanded')
   other.querySelector('.foldInfo').hidden=true
  }
  apply(next)
  list.scrollTop+=(row.getBoundingClientRect().top-before)/scale
  if(next){
   const bottom=row.getBoundingClientRect().bottom-list.getBoundingClientRect().bottom
   if(bottom>0)list.scrollTop+=bottom/scale+3
  }
 }
 detail.classList.add('foldInfo')
 row.addEventListener('click',e=>{if(!e.target.closest('button,select'))read.click()})
}
function renderBook(keep=false){
 const pouch=$('pouch'),tabs=$('tabs'),recipes=$('recipes')
 const top=keep?recipes.scrollTop:0
 const expand=keep?recipes.querySelector('.expanded')?.dataset.recipe:null
 pouch.replaceChildren();tabs.replaceChildren();recipes.replaceChildren()
 for(const [id,n] of Object.entries(materials)){
  const el=node('span',pouch);icon(el,id);el.append(db[id].name);node('b',el,n);el.title=db[id].effect
 }
 $('tryLab').hidden=!!lab||!Voyage.ready('lab')
 $('canCraft').textContent=readyOnly?'顯示全部':'可合成'
 $('canCraft').classList.toggle('active',readyOnly)
 $('canCraft').ariaPressed=String(readyOnly)
 books.forEach((b,n)=>{
  if(n===4&&!Voyage.ready('cuts'))return
  const count=findCrafts(n).filter(e=>!e.reason).length
  const t=button(tabs,b.title+(count?'　'+count:''),()=>{bookTab=n;markItems=[];renderBook();clearPanel()},n===bookTab?'teal':'')
  t.ariaPressed=String(n===bookTab)
 })
 $('recipeNote').textContent=[
  '技能共邊後，用 1 份虹晶簇連接。移開會暫停聯動。',
  '相鄰裝備可鍛造，保留較稀有的詞綴。放不下會暫存。',
  '相鄰的輔助寶石可合成一格，需 2 份魔晶砂。',
  '素材放在素材袋，不佔格。升階保留較稀有的詞綴，同級取前者。',
  '消耗 2 份魔晶砂合成。拖到亮框內鑲嵌，改變招式。'
 ][bookTab]
 const entries=findCrafts(bookTab).filter(e=>!readyOnly||!e.reason)
 if(bookTab===3&&readyOnly&&FirstSteps.needRemedy()){
  const n=entries.findIndex(e=>e.rule.key==='brew')
  if(n>0)entries.unshift(...entries.splice(n,1))
 }
 if(!entries.length){
  const empty=node('div',recipes,null,'empty')
  icon(empty,'M02');node('h3',empty,'這一頁暫時沒有可合成的配方')
  button(empty,'顯示所有配方',()=>{readyOnly=false;renderBook()})
 }
 for(const e of entries){
  const row=node('div',recipes,null,'recipe'),icons=node('div',row,null,'icons'),r=e.rule
  const ids=e.items.map(i=>i.id)
  const display=r.key==='level'&&ids.length?ids:[r.a,['infuse','sew'].includes(r.key)&&ids.length?ids[0]:r.b]
  if(!ids.length&&r.key==='level')display[0]=display[1]=discipline().items[0]
  if(!ids.length&&r.key==='infuse')display[1]=profession().signature[0]
  icon(icons,display[0]);icons.append('＋');icon(icons,display[1])
  const copy=node('div',row,null,'copy'),title=node('h3',copy,craftName(e))
  if(cuts[r.out])demoButton(title,copy,r.out,true)
  if(e.items.length)node('small',title,e.items.map(coords).join(' + '),'coord')
  const ingredients=r.key==='level'&&!ids.length?'任意同款同級裝備 × 2':r.key==='infuse'?'魔晶砂 × 3 ＋ 任一技能':r.key==='sew'?'金線軸 × 1 ＋ 任一防具':r.key==='brew'?'露草 × 2':display.map(id=>db[id].name).join(' ＋ ')
  node('small',copy,ingredients,'ingredients')
  let effect=r.effect
  if(r.key==='brew')effect='放在背包。生命低於 35% 時自動回復 35 點，每區一次。'
  if(r.key==='infuse'&&e.items.length){
   const item=e.items[0],now=stats(item)
   const boosted={...item,infused:true}
   const after=stats(boosted,inventory.map(i=>i===item?boosted:i))
   const unit=item.id==='G07'?'護盾':item.id==='G08'?'治療':'傷害'
   effect=unit+' '+round(now.v)+' → '+round(after.v)+'（+10%）。每招限一次。'
  }
  const detail=textLine(copy,effect)
  row.dataset.recipe=r.key
  if(detail)foldEntry(row,title,detail,expand?r.key===expand:(!prefs.minimal||!e.reason)&&entries[0]===e)
  const action=node('div',row,null,'craftAction')
  const pin=!lab&&run.tracked===r.key
  const canPin=!atHome()&&!lab&&e.reason&&missingFor(r).length>0
  const b=button(action,e.reason||'合成',()=>Paper.craft(e),e.reason?'':'green')
  b.disabled=!!e.reason||atHome()
  if(atHome()&&!e.reason)b.textContent='在營地合成'
  if(pin||canPin){
   const track=button(action,pin?'取消追蹤':'追蹤',()=>setWish(r),pin?'teal':'soft')
   track.ariaPressed=String(pin);track.title='只追一組。合適時下次有一半機會，再下次必出。'
  }
  b.title=(r.key==='level'&&!ids.length?'任意兩件同款同級裝備':display.map(id=>db[id].name).join(' ＋ '))+' → '+craftName(e)
  b.ariaLabel=b.title
  row.onpointerenter=()=>{
   markItems=e.items.length?e.items:inventory.filter(i=>[r.a,r.b].includes(i.id))
   clearPanel()
  }
  row.onpointerleave=()=>{markItems=[];clearPanel()}
 }
 recipes.scrollTop=top
}
$('canCraft').onclick=()=>{readyOnly=!readyOnly;renderBook()}
$('bookButton').onclick=()=>openBook()
function spellReport(s){
 const title=s.name+(s.form?'・'+db[s.form].name:'')
 return [title,s.casts?'施放 '+s.casts+' 次':'',s.damage?'傷害 '+Math.round(s.damage):'',s.name==='護壁'||s.absorbed?'吸收 '+Math.round(s.absorbed||0):'',s.name==='回春'||s.healed?'回復 '+Math.round(s.healed||0):''].filter(Boolean).join('　')
}
function reportLines(r){
 const others=Object.entries(r.sources||{}).map(([name,damage])=>({name,damage}))
 const lines=[...others,...r.lines.filter(s=>s.casts>0)]
 const rest=r.damage-lines.reduce((sum,s)=>sum+s.damage,0)
 if(rest>.01)lines.push({name:'其他',damage:rest})
 return lines.sort((a,b)=>b.damage-a.damage)
}
let detailTab=0,historyIndex=-1
function renderStats(keep=false){
 const scroll=keep?$('statList').scrollTop:0
 const page=$('stats'),b=build()
 markItems=[];plannerGhost=null
 page.replaceChildren()
 const head=node('header',page)
 heading(head,'chart',reviewing()?'最後配置':'戰力與戰報');closeIcon(head,leave)
 const top=node('div',page);top.id='statTop'
 for(const [name,value] of [['生命',Math.ceil(hero.hp)+' / '+b.max],['主攻',round(b.power)],['受傷減免',round(b.defense)],['移速',(b.speed>=1?'+':'')+round((b.speed-1)*100)+'%']]){
  if(prefs.minimal&&name==='移速'&&value==='+0%')continue
  const n=node('div',top);node('small',n,name);node('strong',n,value)
 }
 textLine(page,Dungeons.label()+'　'+zoneTitle()+'　·　'+mobCount()+' 名敵人'+(isBoss()?'　·　'+bossName():''),'total')
 if(isBoss()&&!reviewing())textLine(page,bossHint(),'total')
 const nav=node('div',page,null,'statTabs')
 const activePaths=pathLinks()
 const tabs=prefs.minimal?['流派','技能','戰報']:['流派　'+Object.keys(activePaths).length+' / '+eligiblePaths().length,'技能與祝福','戰報']
 for(const [j,title] of tabs.entries()){
  const t=button(nav,title,()=>{detailTab=j;historyIndex=-1;renderStats();clearPanel()},detailTab===j?'teal':'soft')
  t.ariaPressed=String(detailTab===j)
 }
 const n=node('div',page);n.id='statList'
 if(detailTab===1)showSpellList(page,n)
 else if(detailTab===0)showPathList(page,n,activePaths)
 else showWaveLog(page,n)
 n.scrollTop=scroll
}
function showSpellList(page,n){
 for(const [index,i] of orderedSpells().entries()){
  const s=stats(i),row=node('div',n,null,'recipe')
  icon(row,i.id);const copy=node('div',row,null,'copy')
  node('h3',copy,(index+1)+'　'+nameOf(i)+(i.cut?' · '+db[i.cut].name:'')+(s.pair?'　·　'+fusion(i).name:''))
  textLine(copy,statLine(s)+'　'+extraLine(s),'value')
  const names=[...s.links.map(id=>db[id].name),...s.equipment.map(nameOf)]
  textLine(copy,names.length?'連接　'+names.join('、'):'沒有相鄰加成')
  row.onpointerenter=()=>{markItems=inventory.filter(o=>o===i||supports(o,i)||gearLink(o,i)||o.uid===i.mate);clearPanel()}
  row.onpointerleave=()=>{markItems=[];clearPanel()}
 }
 if(!inventory.some(skill))textLine(n,'目前沒有技能，可以依靠近戰迎敵。')
 node('h3',n,'奧義 · '+(equippedCut('T10')?'天河':profession().finisher))
 textLine(n,'每次傷害技能首次命中、蓄力主攻命中或閃出預警圈獲得一格能量，完美格擋獲得兩格能量。蓄滿五格後按 R 或點頭像。'+(equippedCut('T10')?'天河會向前連落四顆隕石。':profession().technique))
 for(const k of perks){
  const el=node('div',n,null,'total');icon(el,boons[k][1]);el.append(boons[k][0]+'　'+boons[k][2])
 }
 textLine(page,'只計上陣物品。近戰指首段斬擊，受傷減免最低仍會受 1 點傷害。','total')
}
let openReport=null
function renderRecap(){
 const box=$('recap')
 if(Pouch.owns()){box.hidden=true;box.replaceChildren();return}
 box.hidden=!bagOpen||phase!=='shop'||!!modal||!!selected||!!storeItem||!report
 if(box.hidden)return
 box.replaceChildren()
 const summary=node('div',box,null,'waveSummary')
 const expanded=!prefs.minimal||openReport===report
 const toggle=button(summary,'',()=>{
  openReport=expanded?null:report
  renderRecap()
  $('showEarnings')?.focus({preventScroll:true})
 },'waveToggle')
 toggle.id='showEarnings'
 toggle.ariaLabel=expanded?'收起戰果':'展開戰果'
 toggle.setAttribute('aria-expanded',String(expanded))
 node('b',toggle,Dungeons.label(report.wave)+'通過')
 node('span',toggle,'+'+report.gold+' 金幣')
 if(prefs.minimal)glyph(toggle,expanded?'caret':'down')
 else toggle.disabled=true
 const extra=node('div',box,null,'waveDetails')
 extra.hidden=!expanded
 const gains=['擊退 '+report.kills+' 名敵人','天賦點 +'+(report.stars||1)]
 if(report.returnGift18)gains.push('回程 · 琥珀 +1')
 if(report.heal)gains.push('回復 '+round(report.heal)+' 生命')
 textLine(extra,gains.join('　·　'))
 const line=node('div',extra,null,'drops')
 for(const [id,n] of Object.entries(report.drops)){icon(line,id);line.append(db[id].name+' +'+n)}
 if(report.key){glyph(line,'ticket');line.append('擴充券 +1')}
 if(report.supper)textLine(extra,'已使用'+db.C03.name,'meal')
 Spring.recap(summary,extra)
 if(prefs.minimal&&!bought&&window.TrailUI)button(extra,'返回四選一',TrailUI.reopen,'lootButton')
 const tips=node('div',box,null,'waveTips')
 FirstSteps.recap(tips)
 if(report.unlock)textLine(tips,report.unlock,'unlocked')
 if(isBoss())textLine(tips,'首領　'+bossName()+'　·　'+bossHint(),'bossHint')
 else if(wave===5&&terrain.chapter===0)textLine(tips,'每擊倒 5 隻敵人，生命低於 55% 時自動補血。','bossHint')
 else if(wave===3)textLine(tips,Seasons.profile().archer+'來襲，留意虛線，格擋可反彈。','bossHint')
 if(!tips.children.length)textLine(tips,'下一區　'+zoneTitle()+'　·　'+mobCount()+' 名敵人','subtle')
 if(prefs.minimal&&!expanded){
  const keep=tips.querySelector('.bossHint,.trailTip')||tips.firstElementChild
  for(const el of [...tips.children])if(el!==keep)extra.append(el)
 }
 Lodge.recap(box)
}
let finaleStart=0
// The secured reward and the four trail options never share a cue.
// This small leather envelope closes only after the vault owns the item.
function bindPrize(c,image,x,y,t,moving){
 const u=moving?bound((t-.89)/.56,0,1):1
 const settle=u*u*(3-2*u)
 const fold=moving?bound((t-1.36)*4.3,0,1):1
 const r=37*(moving?bound((t-.3)*3,0,1):1)
 c.save()
 c.translate(x,y+6*settle)
 if(settle){
  c.save();c.translate(0,39)
  c.scale(settle,settle)
  dot(c,1,27,39,6,'#34261558')
  rounded(c,-35,-21,70,44,9,'#6f3829')
  rounded(c,-33,-20,66,40,7,'#c07443')
  rounded(c,-31,-19,62,11,5,'#532f23')
  rounded(c,-29,-17,58,6,3,'#2b1e22')
  c.restore()
 }
 if(u<1){
  const size=r*(1-settle*.83),h=(34*settle-19*Math.sin(PI*u))
  drawSprite(c,image,-size,h-size,size*2,size*2)
  if(moving)shine(c,size*.76,h-size*.72,6+2*Math.cos(t*4))
 }
 if(settle){
  c.translate(0,39);c.scale(settle,settle)
  rounded(c,-33,-9,66,30,8,'#b5613a')
  rounded(c,-31,-8,62,3,1,'#ffcb81')
  if(fold){
   c.save();c.translate(0,-21);c.scale(1,fold)
   rounded(c,-35,1,70,27,7,'#753e2b')
   rounded(c,-35,0,70,25,7,'#e3a05b')
   rounded(c,-7,3,14,30,4,'#873e30')
   dot(c,0,24,10,10,'#693328')
   dot(c,0,22,10,10,'#ffdc8a')
   dot(c,0,22,7,7,'#b8392c')
   if(moving&&fold>.6&&t<2)shine(c,6,16,7*Math.sin(PI*bound((t-1.52)/.48,0,1)))
   c.restore()
  }
 }
 c.restore()
}
function paintFinale(){
 const c=$('finale')?.getContext('2d')
 if(!c)return
 const win=phase==='victory',id=win?'A08':'H07',m=model.moves[id]
 const moving=prefs.motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches
 const t=moving?elapsed-finaleStart:1.1
 const f=Math.min(t*20,win?10:9),frame=Knight.frame(id,resolveDir(id,'SE'),Math.floor(f),f%1,area())
 c.save();c.scale(2,2);c.clearRect(0,0,540,291)
 const k=396/512,x=270,y=244
 const [,,,keyColor,,sparkColor]=Seals.heraldry[journey.chapter]
 const halo=c.createRadialGradient(x,149,32,x,149,158)
 halo.addColorStop(0,win?keyColor+'a3':'#67c5ea66');halo.addColorStop(.64,win?sparkColor+'31':'#9be7ff30');halo.addColorStop(1,win?sparkColor+'00':'#8eebf800')
 c.fillStyle=halo;c.fillRect(0,0,540,291)
 dot(c,x,251,121,18,win?'#ffdc7129':'#79cced32')
 dot(c,x,253,119,17,win?'#fff1a9d6':'#b1ebfa95',1.25)
 dot(c,x,253,98,13,win?'#fff1a964':'#b1ebfa65',1)
 dot(c,x,250,66,9,'#26323772')
 const tint=win?sparkColor:'#93dcef'
 for(let j=0;j<32;j++){
  const u=(t*.18+j*.763932)%1,side=(j%2?1:-1)
  const px=x+side*(75+j*31%150)+Math.sin(j+t*1.6)*8
  const py=276-(win?u:1-u)*257
  c.globalAlpha=Math.sin(u*PI)*.94
  if(j%6===0)shine(c,px,py,7,tint)
  else if(j%3===0)star(c,px,py,4,tint,4)
  else dot(c,px,py,1.8,1.8,tint)
 }
 c.globalAlpha=1
 c.drawImage(frame.image,x+(frame.ox-256)*k,y+(frame.oy-frame.rise-352)*k,396,396)
 if(win&&t>.3){
  const p=frame.points,px=x+(frame.ox+p[0]-256)*k,py=y+(frame.oy-frame.rise+p[1]-352)*k
  const q=report?.prize
  if(q&&images[q.id]?.complete&&(!report?.repeat||report.claimed||report.options.length===1&&!report.repeat[0])){
   // Follow the hand, including frames where the raised weapon crosses the face.
   const a=px<x?-1:1
   const xx=x+a*Math.max(105,Math.abs(x-px)+26),yy=bound(py-23+Math.sin(t*3)*3,44,205)
   bindPrize(c,images[q.id],xx,Math.min(yy,183),t,moving)
  }else shine(c,px,py,10+5*Math.cos(t*4))
 }
 c.restore()
}
function lastBlow(){
 const hit=run.fellTo
 if(!hit)return '沒能守住'+zoneTitle()
 if(hit.tide&&Object.hasOwn(TideCrab.names,hit.tide))return '倒在巨蟹的'+TideCrab.names[hit.tide]+'下'
 const cause=hit.ram?'衝撞':hit.area?'範圍攻擊':hit.kind===4?Seasons.profile().shot:'近身攻擊'
 const foe=hit.kind===3?bossName():hit.kind===4?Seasons.profile().archer:''
 return '倒在'+(foe?foe+'的':'')+cause+'下'
}
function renderFinish(){
 const box=$('finish'),win=phase==='victory',back=!win&&WayCamp.available()
 box.classList.toggle('fallen',!win)
 box.ariaLabel=win?'通關':'戰敗'
 box.replaceChildren()
 const scene=node('canvas',box);scene.id='finale';scene.width=1080;scene.height=582
 finaleStart=elapsed;paintFinale()
 const content=node('div',box,null,'endText')
 const harbour=run.tide19&&wave<=12
 const region=harbour?'大潮遠征 · 珊瑚群島':Longway.shared()?'五境大航路':terrain.book.name
 if(run.return18!=null&&!win)node('small',content,'無盡 · 走過 '+(wave-Dungeons.size()-1)+' 區　送達 '+run.return18+' 封')
 else node('small',content,win?region:region+'　·　第 '+wave+' 區')
 const chapter=win&&Number.isInteger(report?.home18)?Postroad.stops[report.home18]:null
 const tale=win&&(harbour?['港鐘再次響起','馱燈巨蟹 · '+(run.tide19.clock/10).toFixed(1)+' 秒'+(run.tide19.retries?'　重試 '+run.tide19.retries+' 次':'')+'　接力 '+run.tide19.total+' 次　連破 '+run.tide19.best+' 隻']:Longway.victory()||chapter)
 node('h2',content,win?tale?.[0]||(Longway.shared()?'五境歸航':(prefs.crowns&31)===31?'踏遍五境':'旅程完成'):lastBlow())
 if(Lodge.isolated()){
  const score=Lodge.best()
  if(Longway.shared()){
   const count=run.postCount18||0,seconds=Math.round(run.seconds+(win?0:elapsedFight))
   const best=score&&score.zone===(win?wave:wave-1)&&score.seconds===seconds&&score.marks===count
   node('small',content,(best?'同路最佳　':'這趟')+'送達 '+count+' / 12 封　·　'+(Longway.stamp(seconds)||'0 秒'))
   if(score&&!best)node('small',content,'最佳　'+score.zone+' 區 · '+score.marks+' 封 · '+(Longway.stamp(score.seconds)||'0 秒'),'playResult')
  }else node('small',content,score?'同路最佳　'+score.zone+' / '+Dungeons.size()+' 區 · '+score.seconds+' 秒':'同路挑戰 · 基礎旅裝')
  if(!win&&Retry.valid(run.fellTo?.drill))node('small',content,run.fellTo.drill.hint)
 }else if(win){
  const q=report?.prize,row=node('div',content,null,'lastingPrize')
  if(!report?.claimed&&report?.options&&(report.options.length>1||report.repeat[0]))Lodge.cards(row)
  else if(q){
   node('b',row,Foundry.title(q))
   node('small',row,'已帶回城 · 永久收藏　'+Foundry.lines(q))
  }else node('b',row,report?.converted?'已換成 '+report.converted+' 琥珀':'下次取得收藏的機率提升')
 }else if(Retry.valid(run.fellTo?.drill))node('small',content,run.fellTo.drill.hint)
 else if(back)node('small',content,harbour&&wave===12?'可從原裝備重試巨蟹，消耗與時間一併還原。':'可回到本區開戰前，每趟一次。')
 const highlight=win&&(tale?.[1]||Retrace.invitation()||Chronicle.note(report,true))
 if(highlight)node('small',content,highlight,'playResult')
 if(chapter&&report.first18)node('small',content,'新信物 · 回城可裝備'+db['H0'+(report.home18+1)].name,'kept18')
 const ft=node('footer',content)
 button(ft,'戰報',()=>openModal('stats'),'teal')
 if(Lodge.isolated()){
  if(!win&&Retry.valid(run.fellTo?.drill))button(ft,'練這招',Retry.open,'soft').id='drill15'
  button(ft,'返回原旅程',Lodge.exitChallenge,'soft')
  button(ft,'再試同題',()=>Lodge.challenge(challenge8),'green')
  return
 }
 button(ft,'回城',Homecoming.back,win?'green':'soft')
 if(!win){
  if(Retry.valid(run.fellTo?.drill))button(ft,'練這招',Retry.open,'soft').id='drill15'
  if(back)button(ft,'重試本區',WayCamp.restore,'green').id='returnToCamp'
  else button(ft,'再試一次',()=>{if(Longway.retry())return;home=true;reset(false);start()},'green')
 }else{
  if(profile.completed&16)button(ft,'無盡模式',endless,'soft')
  const next=[1,2,3,4].map(k=>(journey.chapter+k)%5).find(k=>!(prefs.crowns>>k&1))??(journey.chapter+1)%5
  if(!(profile.completed&1<<next)&&(!next||profile.completed&1<<(next-1)))button(ft,'前往'+Atlas.chapters[next].name,()=>beginChapter(next),'soft')
 }
}
function renderBlessing(){
 const box=$('blessing')
 box.ariaLabel='首領祝福'
 box.replaceChildren()
 node('h2',box,'選一份祝福')
 textLine(box,'此行有效')
 const ft=node('footer',box)
 for(const k of run.choices){
  const b=button(ft,null,()=>chooseBoon(k)),[name,img,desc]=boons[k]
  icon(b,img);node('b',b,name);node('small',b,desc)
 }
}
function renderGuide(){Settings.show()}
function renderUI(){
 if(!lab&&!trial&&phase==='shop'&&!atHome()&&!bought&&report&&offers.length===4&&!bagOpen)bagOpen=true
 background()
 const fight=phase==='fight',check=modal==='backpack',canEdit=prep()&&showingPanel()&&!modal
 const suspended=['relics','outfit','returnTrip','compass'].includes(modal)||modal==='guild'||modal==='atlas'||modal==='stars'||modal==='guide'||phase==='blessing'||phase==='lose'||phase==='victory'
 main.classList.toggle('fighting',fight&&!check&&modal!=='viewer')
 main.classList.toggle('inspecting',check)
 main.classList.toggle('camping',atCamp()&&modal!=='viewer')
 main.classList.toggle('packed',showingPanel())
 main.classList.toggle('minimal',prefs.minimal)
 main.classList.toggle('touch',touchMode())
 $('worldMap').hidden=!!modal||!!trial||!!lab||showingPanel()
 $('sites').hidden=!lab||!atCamp()||!!modal||atHome()
 Town.sync()
 $('mix').hidden=!atCamp()
 $('returnCamp').hidden=!canEdit||!!lab
 $('bookButton').hidden=!Voyage.ready('craft')
 $('map').hidden=!canEdit||!!lab||Pouch.owns()||!Voyage.ready('stars')
 $('map').textContent='天賦　'+capacity()+'/56'
 $('stars').hidden=modal!=='stars'
 $('spells').hidden=!fight||check||!!modal
 $('thumbZone').hidden=!touchMode()||!!modal||!fight
 restStick()
 if(modal==='stars')renderSky()
 main.classList.toggle('cinema',modal==='viewer')
 main.classList.toggle('settingScene',modal==='guide')
 main.classList.toggle('still',!prefs.motion)
 $('controls').hidden=(!check&&!!modal)||suspended
 main.classList.toggle('inLab',!!lab)
 $('shade').hidden=!suspended||reviewing()||modal==='outfit'
 main.classList.toggle('endScene',ended()&&!reviewing())
 main.classList.toggle('settling',phase==='blessing')
 main.style.setProperty('--realm-haze',Seals.heraldry[journey.chapter][4])
 $('guide').hidden=modal!=='guide';$('viewer').hidden=modal!=='viewer'
 $('book').hidden=modal!=='book';$('stats').hidden=modal!=='stats'
 $('finish').hidden=!ended()||reviewing()
 $('blessing').hidden=phase!=='blessing'
 $('panelControls').hidden=!showingPanel()
 $('workbench').hidden=!canEdit
 $('fightButtons').hidden=!fight||check
 $('toggle').hidden=$('pause').hidden=!fight||check
 $('help').hidden=fight
 if(!fight||trial)$('head').title=$('head').ariaLabel=atHome()?'冒險公會（Y）':profession().name+'動作預覽（V）'
 $('head').hidden=$('wave').hidden=check||!!lab&&prep()
 $('wave').style.left=showingPanel()?'330px':narrow?'250px':'512px'
 $('refresh').hidden=false
 $('refresh').disabled=!lab&&!check&&(!canEdit||phase!=='shop'||!!bought||gold<refreshFee())
 $('refresh').ariaLabel=$('refresh').title=check?'查看操作說明':lab?'清空試排':refreshFee()?'本區已換過':'免費換一組（重設復原紀錄）'
 $('boardStats').hidden=check
 $('go').hidden=reviewing()
 $('go').textContent=check?'繼續':lab?'試戰':'出戰'
 $('go').title=check?'收起背包，繼續戰鬥（B）':lab?'試戰（Enter）':'開始'+Dungeons.label()+'（Enter）'
 $('go').ariaLabel=$('go').title
 $('undo').disabled=!historyStack.length
 $('hint').hidden=true
 $('tactics').hidden=!check||!!selected
 if(check)$('tactics').textContent='戰鬥暫停中　·　點選物品查看效果，按「繼續」返回戰鬥'
 if(fight&&!check)updateCombatButtons(true)
 if(canEdit){
  $('used').textContent=stash.filter(Boolean).length+' / '+slots
  slotButtons.forEach((b,j)=>{
   const i=stash[j],signature=i?[i.uid,i.id,i.r,i.l,i.cut,i.extra,i.star,i.infused,i.stamp].join('/'):''
   const arrived=b.dataset.piece!==signature
   b.dataset.piece=signature
   b.className='slot'+(i&&selected===i?' chosen':'')
   if(arrived)b.replaceChildren()
   if(i&&arrived){
    const image=icon(b,i.id)
    image.classList.add('arriving')
    image.style.transform='rotate('+(i.r*90)+'deg)'
    if(i.cut||i.extra||i.l>1||i.star||i.infused||i.stamp)node('b',b,i.l>1?'×'+i.l:i.stamp?'◆':'＋')
   }
   b.title=b.ariaLabel=i?'暫存 · '+nameOf(i):'暫存空格 '+(j+1)
  })
  const n=availableCrafts().length
  $('readyCount').textContent=n;$('readyCount').hidden=!n
  $('boardStats').textContent='流派與戰力'
  deals.forEach((b,j)=>{
   if(lab){b.disabled=false;b.title=b.ariaLabel='試排 · '+patternSet().shortcuts[j].title;return}
   b.classList.toggle('held8',phase==='shop'&&!bought&&run.lock===j)
   b.disabled=!!bought||phase!=='shop'
   b.title=b.ariaLabel=db[offers[j]].name+(bought?'（已選取）':' · 四選一')
  })
 }
 if(check)deals.forEach(b=>b.disabled=true)
 $('worldMap').hidden=!!modal||!!lab||!!trial||showingPanel()
 $('relics').hidden=modal!=='relics'
 if(modal==='relics')Spring.show()
 $('outfit').hidden=modal!=='outfit'
 $('returnTrip').hidden=modal!=='returnTrip'
 if(modal==='returnTrip'){
  const box=$('returnTrip');box.replaceChildren()
  node('h2',box,'先回城？')
  textLine(box,terrain.book.name+(run.return18==null?'　·　已通過 '+run.cleared+' 區':'　·　'+Dungeons.label()))
  textLine(box,'下次可從這裡繼續。城內換裝和強化於下一趟生效。','returnLoss')
  const ft=node('footer',box)
  button(ft,'留下',leave,'teal')
  button(ft,'確認回城',Homecoming.back,'green').id='confirmReturn'
 }
 $('guild').hidden=modal!=='guild'
 if(modal==='guild')GuildHall.show()
 if(modal!=='atlas')window.TownGuide?.detach()
 $('atlas').hidden=modal!=='atlas'
 if(modal==='atlas')renderChart()
 if(modal==='guide')renderGuide()
 if(phase==='blessing')renderBlessing()
 if(!$('finish').hidden)renderFinish()
 if(modal==='stats')renderStats()
 if(modal==='book')renderBook()
 syncLesson();details();if(demo&&demo.el.isConnected)paintDemo(performance.now());renderRecap();renderLab();clearPanel()
 Lodge.practiceUI()
 window.TideKit?.sync()
 TravelMenu.sync()
 window.TrailUI?.sync()
 window.Pouch?.sync()
 window.Paper?.sync()
 window.Wander?.sync()
 mixSound();if(world3D)syncSites()
}

function showPathList(page,n,activePaths){
 for(const [k,[name,tag,match,desc]] of Object.entries(paths).filter(([k])=>eligiblePaths().includes(k)).sort(([a],[b])=>Number(!!activePaths[b])-Number(!!activePaths[a]))){
  const row=node('div',n,null,'recipe'),pair=activePaths[k],rule=pathPlan(k)
  const {ids,skillIds,missing}=rule
  const w=pair?.w||owned().find(i=>ids.includes(i.id))
  const g=pair?.i||owned().find(i=>skillIds.includes(i.id))
  const icons=node('div',row,null,'buildPair')
  icon(icons,g?.id||skillIds[0],g?'':'need')
  icon(icons,w?.id||ids.find(id=>missing.includes(id))||ids[0],w?'':'need')
  const copy=node('div',row,null,'copy')
  const head=node('h3',copy,(pair?'✓ ':'')+name+(pair?'　'+coords(pair.w)+' ＋ '+coords(pair.i):''))
  textLine(copy,tag+'技能與'+ids.map(id=>db[id].name).join('、')+'其中一件共邊。',pair?'value':'')
  const detail=textLine(copy,desc)
  if(detail)foldEntry(row,head,detail,!row.previousElementSibling)
  const action=node('div',row,null,'craftAction')
  const pin=run.tracked===rule.key&&!lab
  if(!pair&&!reviewing()){
   const move=planPath(k)
   if(move){
    const {i,q,delta}=move
    const label=(inside(i)?coords(i):'暫存')+' → '+coords(q)
    textLine(copy,nameOf(i)+'　'+label+(q.r!==i.r?'（旋轉）':'')+(delta.includes('暫停')?'　暫停'+delta.split('暫停')[1]:''),'value')
    const b=button(action,'移動一件',()=>{
     if(modal!=='stats'||!prep()||!owned().includes(i)||!fits(q,i))return
     leave();commitPlacement(i,q)
    },'green')
    b.title='移動'+nameOf(i)+' '+label+'，可復原'
    b.onpointerenter=b.onfocus=()=>{plannerGhost=q;clearPanel()}
    b.onpointerleave=b.onblur=()=>{plannerGhost=null;clearPanel()}
   }else if(missing.length)textLine(copy,(pin?'下次四選一　':'尚欠　')+missing.slice(0,pin?1:2).map(id=>db[id].name).join('、'),'subtle')
   else textLine(copy,'已集齊，請先騰出相鄰空格或將暫存物品放回。','subtle')
  }
  if(!lab&&!reviewing()&&(pin||missing.length)){
   const b=button(action,pin?'取消追蹤':'追蹤',()=>{applyWish(rule);renderStats(true);clearPanel()},pin?'teal':'soft')
   b.ariaPressed=String(pin);b.title='合適時下次有一半機會，再下次必出'
  }
  if(!reviewing()){
   const sample=button(action,'試配',()=>borrowPath(k),'teal')
   sample.title='在工房試用'+name+'，返回後恢復原有配置'
   sample.dataset.study=k
  }
  row.onpointerenter=()=>{markItems=pair?[pair.w,pair.i]:inventory.filter(o=>ids.includes(o.id)||skillIds.includes(o.id));clearPanel()}
  row.onpointerleave=()=>{markItems=[];plannerGhost=null;clearPanel()}
 }
 textLine(page,reviewing()?'亮起的流派已在最後一戰生效。移到流派上可查看背包位置。':lab?'試配會換上整套配置，可復原。選擇相同戰區可比較上次戰果。':run.tracked?'追蹤中　'+(trackedRule()?.name||'')+'　·　'+(wishedId()?'尋找 '+db[wishedId()].name:'已集齊物品'):'試配會在工房借用整套裝備。追蹤可在下次四選一時找到所缺物品。','total')
}

function showWaveLog(page,n){
 if(phase==='victory'){
  const [,thanks,gift]=commissions[journey.chapter]
  Seals.collection(n)
  textLine(n,thanks+'。回城到噴泉找'+gift+'。','total')
 }
 if(!run.record.length){
  const info=node('div',n,null,'empty');node('h3',info,'完成首區後，這裡會記錄你的戰績。')
  return
 }
 const list=run.record,idx=historyIndex<0?list.length-1:historyIndex,r=list[idx]
 const head=node('header',n,null,'historyNav')
 button(head,'‹ 上一區',()=>{historyIndex=idx-1;renderStats()},'soft').disabled=idx<=0
 node('h3',head,Dungeons.label(r.wave)+(r.lost?'　失守':''))
 button(head,'下一區 ›',()=>{historyIndex=idx+1;renderStats()},'soft').disabled=idx>=list.length-1
 textLine(n,'擊退 '+r.kills+' 名敵人　·　耗時 '+round(r.seconds)+' 秒　·　受傷 '+Math.round(r.taken)+'　·　金幣 +'+r.gold,'total')
 textLine(n,'精準格擋 '+(r.parries||0)+' 次　·　流派 '+(r.paths||0)+' 次　·　融合 '+r.combos+' 次　·　奧義 '+(r.bursts||0)+' 次','total')
 textLine(n,'回復 '+Math.round(r.healed||0)+' 生命　·　護盾吸收 '+Math.round(r.absorbed||0)+'　·　成功格擋 '+(r.guards||0)+' 次'+(r.reflects?'　·　反彈 '+r.reflects+' 次':''),'total')
 Chronicle.detail(n,r)
 if(ended()&&idx===list.length-1)Chronicle.prompt(n)
 for(const s of reportLines(r)){
  const row=node('div',n,null,'damageBar'+(!s.casts?' technique':''))
  textLine(row,spellReport(s))
  if(!s.damage)continue
  const bar=node('div',row)
  node('i',bar).style.width=bound(s.damage/Math.max(1,r.damage)*100,0,100)+'%'
 }
 textLine(page,'本區總傷害 '+Math.round(r.damage)+'　·　保留本次冒險最近 20 區的戰報。','total')
}
