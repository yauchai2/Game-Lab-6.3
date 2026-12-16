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
function icon(parent,id,cls){
 const im=node('img',parent,null,cls);im.alt=db[id].name;im.src=images[id].src;return im
}
function closeIcon(parent,fn){
 const b=button(parent,'',fn,'icon','x');b.ariaLabel='關閉';return b
}
const textLine=(parent,t,cls)=>t?node('p',parent,t,cls):null
function clearSelection(){resetChoice();renderUI()}
function details(){
 const box=$('card'),i=selected||storeItem
 box.hidden=true;box.replaceChildren()
 if(!i||!prep()&&modal!=='backpack'||modal&&modal!=='backpack')return
 const head=node('header',box)
 icon(head,i.id,'bigIcon')
 const info=node('div',head)
 node('h2',info,nameOf(i)+(i.l>1?' · '+i.l+' 階':''))
 const on=inside(i),shop=i===storeItem
 const where=shop?'商店':on?'上陣':'暫存'
 node('small',info,where+(on?' '+coords(i):'')+' · '+db[i.id].category+' · '+offsets(i).length+' 格')
 const diagram=node('span',head,null,'footprint'),shape=mask(i)
 diagram.style.gridTemplateColumns='repeat('+shape[0].length+', 1fr)'
 diagram.ariaLabel='佔格圖案 '+shape.join(' / ')
 for(const row of shape)for(const filled of row)node('i',diagram,null,filled==='1'?'filled':'')
 closeIcon(head,clearSelection)
 let lines=[]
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
  textLine(box,db[i.id].tags.join('　')+(i.infused?'　✦ 已淬鍊':''),'subtle')
  textLine(box,'基礎　'+db[i.id].effect)
  textLine(box,(on?'上陣　':'')+statLine(current)+(extraLine(current)?' ／ '+extraLine(current):''),'result')
  const connections=current.links.map(id=>db[id].name).concat(current.equipment.map(nameOf))
  if(connections.length)lines.push('連接　'+connections.join('、'))
  if(i.mate){
   const partner=byId(i.mate,owned())
   const pair=skillPairs.find(p=>p.key===pairKey(i.id,partner.id))
   lines.push((fusion(i)?'融合中':'已綁定，需放回棋盤共邊')+' · '+pair.name+'　'+pair.effect)
  }
 }else if(support(i)){
  for(const id of parts(i)){
   const d=db[id],liked=on?inventory.filter(g=>linksTo(i,g).includes(id)).map(nameOf):[]
   textLine(box,d.name+' · '+d.tags.join('／')+'　'+d.effect)
   if(on)textLine(box,liked.length?'已連接　'+liked.join('、'):'未連接 · 貼近相容技能的上下左右',liked.length?'result':'subtle')
  }
 }else if(gear(i)){
  textLine(box,equipmentText(i)+(i.star?'　星章 +10 生命':''))
  const hits=on?inventory.filter(g=>gearLink(i,g)).map(nameOf):[]
  if(hits.length)textLine(box,'已加成　'+hits.join('、'),'result')
  else if(on&&(weaponRules[i.id]||['R01','R02'].includes(i.id)))lines.push('移到相容技能旁，可啟動額外效果。')
 }else textLine(box,db[i.id].effect)
 if(isCut(i)){
  textLine(box,'可鑲嵌　'+cutDescription(i.id),'subtle')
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
 if(support(i)&&modal!=='backpack')textLine(box,'棋盤上的藍色星點標出能連接技能的空格。','subtle')
 for(const t of lines)textLine(box,t,'subtle')
 if(modal==='backpack'){
  const used=skills.find(s=>s.i===i)
  if(used)textLine(box,'本波施放 '+used.casts+' 次　·　冷卻剩餘 '+round(used.cd)+' 秒','craftText')
  box.hidden=false;return
 }
 if(shop){
  if(i.id===wishedId())textLine(box,'追蹤中　·　'+trackedRule().name,'result')
  const fee=payable(offer)
  textLine(box,fee>gold?'還差 '+(fee-gold)+' 金幣':'拖到棋盤或點一下空格購買。每波限買一件。',fee>gold?'conflict':'subtle')
  const ft=node('footer',box)
  const add=button(ft,'買入暫存 · '+fee,()=>sendToStash(i),'green')
  add.disabled=fee>gold||!stash.includes(null)
  const place=button(ft,'自動放置 · '+fee,()=>autoPlace(i))
  place.disabled=fee>gold
  if(offsets(i).length>1)button(ft,'旋轉',rotateItem,'','rotate')
 }else{
  const crafts=on&&Voyage.ready('craft')?books.flatMap((_,k)=>findCrafts(k,i)).sort((a,b)=>Number(!!a.reason)-Number(!!b.reason)):[]
  if(crafts.length){
   const c=crafts[0],other=c.items.find(o=>o!==i)
   textLine(box,(other?'與'+nameOf(other)+'合成':'改造')+'「'+craftName(c)+'」　'+(c.fee?db[c.fee[0]].name+' × '+c.fee[1]+'　':'')+c.rule.effect,'craftText')
   const cf=node('footer',box)
   if(!c.reason)button(cf,'合成 '+craftName(c),()=>performCraft(c),'green')
   else textLine(cf,c.reason,'conflict')
   button(cf,'查看配方',()=>openBook(c.tab))
  }else if(isCut(i))textLine(box,'需鑲入相容物品才會生效。','subtle')
  else if(!on)textLine(box,'暫存中的物品不會在戰鬥中生效。','subtle')
  else if(Voyage.ready('craft')&&on&&(gear(i)||skill(i)||support(i))&&!i.mate)textLine(box,'查看合成表，尋找可配搭的物品。','subtle')
  const ft=node('footer',box)
  if(branch&&on&&branch!==discipline())button(ft,'改用'+branch.name,()=>applyStance(branch.n),'teal')
  if(skill(i)&&on&&orderedSpells()[0]!==i)button(ft,'設為首招',()=>makeFirst(i),'soft')
  supplySwitch(ft,i.id,details)
  if(i.id==='C03'&&on)button(ft,'食用',()=>eat(i),'green').disabled=hero.hp>=hero.max
  if(offsets(i).length>1)button(ft,'旋轉 R',rotateItem,'','rotate')
  if(on)button(ft,'暫存',()=>sendToStash(i)).disabled=!stash.includes(null)
  else button(ft,isCut(i)?'放入空格':'自動上陣',()=>autoPlace(i),'green')
  if(i.mate&&on)button(ft,'拆開',()=>releaseLink(i))
  if(!i.cut&&!i.mate&&lab)button(ft,'取下',()=>{salePending=i;sell(i)})
  else if(!i.cut&&!i.mate)button(ft,(salePending===i?'確認出售 +':'出售 +')+saleValue(i),()=>sell(i),salePending===i?'danger':'')
 }
 box.hidden=false
}
let bookTab=0,readyOnly=false
function openBook(tab=0){
 if(!prep()||drag)return
 if(!Voyage.allow(tab===4?'cuts':'craft'))return
 if(atCamp()&&!atHome())showBag(true)
 bookTab=tab;readyOnly=false;openModal('book')
}
const coords=i=>{const [x,y]=cells(i)[0];return String.fromCharCode(x+65)+(y+1)}
function renderBook(keep=false){
 const pouch=$('pouch'),tabs=$('tabs'),recipes=$('recipes')
 const top=keep?recipes.scrollTop:0
 pouch.replaceChildren();tabs.replaceChildren();recipes.replaceChildren()
 for(const [id,n] of Object.entries(materials)){
  const el=node('span',pouch);icon(el,id);el.append(db[id].name);node('b',el,n);el.title=db[id].effect
 }
 $('tryLab').hidden=!!lab||!Voyage.ready('lab')
 $('canCraft').classList.toggle('active',readyOnly)
 $('canCraft').ariaPressed=String(readyOnly)
 books.forEach((b,n)=>{
  if(n===4&&!Voyage.ready('cuts'))return
  const count=findCrafts(n).filter(e=>!e.reason).length
  const t=button(tabs,b.title+(count?'　'+count:''),()=>{bookTab=n;markItems=[];renderBook();clearPanel()},n===bookTab?'teal':'')
  t.ariaPressed=String(n===bookTab)
 })
 $('recipeNote').textContent=[
  '兩件技能共邊，消耗 1 份虹晶簇。保留拼圖，移開暫停聯動。拆開可回收。',
  '裝備共邊鍛造。保留較稀有的詞綴，同級取前者。放不下會轉入暫存。',
  '兩顆單效輔助共邊，消耗 2 份星砂。合成後只佔一格，兩種效果各自判定。',
  '素材放在素材袋，不佔格。升階保留較稀有的詞綴，同級取前者。',
  '兩顆輔助共邊，消耗 2 份星砂。把成品拖到相容的技能或裝備上，即可改變招式。'
 ][bookTab]
 const entries=findCrafts(bookTab).filter(e=>!readyOnly||!e.reason)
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
  const ingredients=r.key==='level'&&!ids.length?'任意同款同級裝備 × 2':r.key==='infuse'?'星砂 × 3 ＋ 任一技能':r.key==='sew'?'金線軸 × 1 ＋ 任一防具':r.key==='brew'?'露草 × 2':display.map(id=>db[id].name).join(' ＋ ')
  node('small',copy,ingredients,'ingredients')
  textLine(copy,r.effect)
  const action=node('div',row,null,'craftAction')
  const pin=!lab&&run.tracked===r.key
  const canPin=!atHome()&&!lab&&e.reason&&missingFor(r).length>0
  const b=button(action,e.reason||'合成',()=>performCraft(e),e.reason?'':'green')
  b.disabled=!!e.reason||atHome()
  if(atHome()&&!e.reason)b.textContent='在營地合成'
  if(pin||canPin){
   const track=button(action,pin?'取消追蹤':'追蹤',()=>setWish(r),pin?'teal':'soft')
   track.ariaPressed=String(pin);track.title='下一次補貨會提供所缺的物品，每次追蹤一組。'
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
 return [title,s.casts?'施放 '+s.casts+' 次':'',s.damage?'傷害 '+Math.round(s.damage):'',s.name==='星盾'||s.absorbed?'吸收 '+Math.round(s.absorbed||0):'',s.name==='回春'||s.healed?'回復 '+Math.round(s.healed||0):''].filter(Boolean).join('　')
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
 node('h2',head,reviewing()?'最後配置':'上陣配置');closeIcon(head,leave)
 const top=node('div',page);top.id='statTop'
 for(const [name,value] of [['生命',Math.ceil(hero.hp)+' / '+b.max],['主攻',b.power],['受傷減免',b.defense],['移速',(b.speed>=1?'+':'')+round((b.speed-1)*100)+'%']]){
  const n=node('div',top);node('small',n,name);node('strong',n,value)
 }
 textLine(page,'第 '+wave+' 波　'+zoneTitle()+'　·　'+mobCount()+' 名敵人'+(isBoss()?'　·　'+bossName():''),'total')
 if(isBoss()&&!reviewing())textLine(page,bossHint(),'total')
 const nav=node('div',page,null,'statTabs')
 const activePaths=pathLinks()
 const tabs=['流派　'+Object.keys(activePaths).length+' / '+eligiblePaths().length,'技能與祝福','戰報']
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
 node('h3',n,'星徽爆發')
 textLine(n,'每次傷害技能首次命中、重斬命中或閃出預警圈得一星，完美格擋得兩星。蓄滿五星後按 R 或點頭像，'+(equippedCut('T10')?'天河會向前連落四顆星。':'以自身為中心震開星光。'))
 for(const k of perks){
  const el=node('div',n,null,'total');icon(el,boons[k][1]);el.append(boons[k][0]+'　'+boons[k][2])
 }
 textLine(page,'只計上陣物品。近戰指首段斬擊，受傷減免最低仍會受 1 點傷害。','total')
}
function renderRecap(){
 const box=$('recap')
 box.hidden=!bagOpen||phase!=='shop'||!!modal||!!selected||!!storeItem||!report
 if(box.hidden)return
 box.replaceChildren()
 node('h2',box,'第 '+report.wave+' 波　清場成功')
 if(report.unlock)textLine(box,report.unlock,'unlocked')
 textLine(box,'擊退 '+report.kills+' 名敵人　·　+'+report.gold+' 金幣'+(report.heal?'　·　回復 '+round(report.heal)+' 生命':''))
 Spring.recap(box)
 FirstSteps.recap(box)
 if(report.supper)textLine(box,'已自動食用一份'+db.C03.name,'meal')
 const line=node('div',box,null,'drops')
 for(const [id,n] of Object.entries(report.drops)){icon(line,id);line.append(db[id].name+' +'+n)}
 if(report.key){icon(line,'M02');line.append('星門鑰匙 +1')}
 textLine(box,(isBoss()?'首領來襲　'+bossName():'下一波　'+zoneTitle())+'　·　'+mobCount()+' 名敵人','subtle')
 if(isBoss())textLine(box,bossHint(),'bossHint')
 else if(wave===3)textLine(box,Seasons.profile().archer+'來襲　·　避開虛線，或迎向'+Seasons.profile().shot+'精準格擋來反彈。','bossHint')
}
let finaleStart=0
function paintFinale(){
 const c=$('finale')?.getContext('2d')
 if(!c)return
 const win=phase==='victory',id=win?'A08':'H07',m=model.moves[id]
 const t=prefs.motion?elapsed-finaleStart:1.1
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
  const p=frame.points
  shine(c,x+(frame.ox+p[0]-256)*k,y+(frame.oy-frame.rise+p[1]-352)*k,10+5*Math.cos(t*4))
 }
 c.restore()
}
function renderFinish(){
 const box=$('finish'),win=phase==='victory'
 box.replaceChildren()
 const scene=node('canvas',box);scene.id='finale';scene.width=1080;scene.height=582
 finaleStart=elapsed;paintFinale()
 const complete=(prefs.crowns&31)===31
 node('h2',box,win?(complete?'五境重現星光！':'守住了'+terrain.book.name+'！'):'第 '+wave+' 波　'+profession().name+'倒下了')
 if(win)Seals.collection(box)
 const secs=Math.floor(run.seconds)
 textLine(box,'通過 '+run.cleared+' 波　·　擊退 '+run.kills+' 名敵人　·　合成 '+run.crafts+' 次')
 textLine(box,Math.floor(secs/60)+' 分 '+String(secs%60).padStart(2,'0')+' 秒　·　最佳 '+prefs.best+' 波　·　星圖 '+capacity()+' 格','legacy')
 if(win&&report?.treasure?.quantity)textLine(box,'最後一波　·　新圖樣 '+report.treasure.added+'　·　琥珀 +'+report.treasure.amber,'legacy')
 const ft=node('footer',box)
 button(ft,'回看戰報',()=>openModal('stats'),'teal')
 button(ft,win?'回城整備':'回城重整',()=>Town.back(true))
 if(!win)button(ft,'重新挑戰',()=>{home=true;reset(false);start()},'green')
 if(win){
  button(ft,'無盡模式',endless)
  const next=[1,2,3,4].map(k=>(journey.chapter+k)%5).find(k=>!(prefs.crowns>>k&1))??(journey.chapter+1)%5
  button(ft,'前往'+Atlas.chapters[next].name,()=>beginChapter(next),'green')
 }
}
function renderBlessing(){
 const box=$('blessing')
 box.replaceChildren();node('h2',box,'首領已倒下')
 textLine(box,'選一項祝福，效果持續至本次冒險結束。')
 const ft=node('footer',box)
 for(const k of run.choices){
  const b=button(ft,null,()=>chooseBoon(k)),[name,img,desc]=boons[k]
  icon(b,img);node('b',b,name);node('small',b,desc)
 }
}
function renderGuide(){
 layoutControls()
 const touch=touchMode()&&!usingPad
 $('fieldHelp').textContent=touch?'點公會或同伴換職，點地面行走。點「啟程」出城，沿金星前進。兩指開合縮放。':usingPad?'按 RB 啟程，沿金星前往戰場。在設定內調整鏡頭距離。':'城內按 Y 換職，F 互動。Enter 啟程，M 旅圖，P 回城或廣場。滾輪或 − / ＋ 縮放，` 重設。'
 $('packHelp').textContent=(touch?'點選旅裝舖':usingPad?'按 Y':'按 B')+'預排旅裝。每波四選一，放好才扣款。補給與開箱銅匙要放在背包才生效。第二波過後回城可用琥珀許願。'
 $('detail').value=prefs.detail
 syncLens()
 $('saveState').textContent=(saveOK?'自動存檔　·　戰鬥中離開，會從本波整備重新開始。':'無法使用本機存檔，請保持視窗開啟。')+'　最佳 '+prefs.best+' 波'
 $('labButton').hidden=!(lab||prep()&&Voyage.ready('lab'))
 $('labButton').textContent=lab?'返回冒險':'試排工房'
 $('restart').textContent=lab&&phase==='fight'?'結束試戰':lab?'重置試排':restarting?'確認重開':'新冒險'
 $('restart').classList.toggle('danger',restarting)
 for(const id of ['music','effects','ambience'])$(id).value=Math.round(prefs[id]*100)
 $('minimal').textContent=prefs.minimal?'完整顯示':'沉浸顯示'
 $('tips').textContent='引導 '+(prefs.tips?'開':'關')
 $('tips').ariaPressed=String(prefs.tips)
 $('numbers').textContent='數字 '+(prefs.numbers?'開':'關')
 $('audio').textContent='聲音 '+(prefs.audio?'開':'關')
 $('motion').textContent=prefs.motion?'減少動態':'恢復動態'
 if(lab)$('saveState').textContent='試排工房　·　所有改動只在這次試排生效，返回冒險後恢復原有配置。'
 if(phase==='fight'&&!trial)$('saveState').textContent='技能命中、重斬或閃出紅圈得一星，精準格擋得兩星。五星按 R 或點頭像爆發。'
 if(trial){
  $('restart').textContent='退出試煉'
  $('saveState').textContent=trial.route.rule+'。紅圈命中扣 1.5 秒，退出會恢復冒險。'
 }
 if(restarting)$('saveState').textContent='確認重開會取代本次冒險。星圖、星光、鑰匙和最佳紀錄會保留。'
 archiveButtons()
}
function renderUI(){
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
 $('sites').hidden=!atCamp()||!!modal||atHome()
 Town.sync()
 $('mix').hidden=!atCamp()
 $('returnCamp').hidden=!canEdit||!!lab
 $('bookButton').hidden=!Voyage.ready('craft')
 $('map').hidden=!canEdit||!!lab||!Voyage.ready('stars')
 $('map').textContent='✦ 星圖　'+capacity()+'/56'
 $('stars').hidden=modal!=='stars'
 $('spells').hidden=!fight||check||!!modal
 $('thumbZone').hidden=!touchMode()||!!modal||!fight
 restStick()
 if(modal==='stars')renderSky()
 main.classList.toggle('cinema',modal==='viewer')
 main.classList.toggle('still',!prefs.motion)
 $('controls').hidden=(!check&&!!modal)||suspended
 main.classList.toggle('inLab',!!lab)
 $('shade').hidden=!suspended||reviewing()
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
 if(!fight||trial)$('head').title=$('head').ariaLabel=atHome()?'星環公會（Y）':profession().name+'動作預覽（V）'
 $('head').hidden=$('wave').hidden=check||!!lab&&prep()
 $('wave').style.left=showingPanel()?'330px':narrow?'250px':'512px'
 $('refresh').hidden=false
 $('refresh').disabled=!lab&&!check&&(!canEdit||phase!=='shop'||!!bought||gold<refreshFee())
 $('refresh').title=check?'查看操作說明':lab?'清空試排':'刷新 · '+refreshFee()+' 金幣（重設復原紀錄）'
 $('boardStats').hidden=check
 $('go').title=check?'收起背包，繼續戰鬥（B）':'開始第 '+wave+' 波（Enter）'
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
    if(i.cut||i.extra||i.l>1||i.star||i.infused||i.stamp)node('b',b,i.l>1?'×'+i.l:i.stamp?'✦':'★')
   }
   b.title=b.ariaLabel=i?'暫存 · '+nameOf(i):'暫存空格 '+(j+1)
  })
  const n=availableCrafts().length
  $('readyCount').textContent=n;$('readyCount').hidden=!n
  $('boardStats').textContent='流派與戰力'
  deals.forEach((b,j)=>{
   if(lab){b.disabled=false;b.title=b.ariaLabel='試排 · '+patternSet().shortcuts[j].title;return}
   b.disabled=!!bought||phase!=='shop'
   b.title=b.ariaLabel=db[offers[j]].name+' · '+payable(j)+' 金幣'+(bought?'（已選購）':'')
  })
 }
 if(check)deals.forEach(b=>b.disabled=true)
 $('worldMap').hidden=!!modal||!!lab||!!trial||showingPanel()
 $('relics').hidden=modal!=='relics'
 if(modal==='relics')Spring.show()
 $('outfit').hidden=modal!=='outfit'
 if(modal==='outfit')Outfit.show()
 $('returnTrip').hidden=modal!=='returnTrip'
 if(modal==='returnTrip'){
  const box=$('returnTrip');box.replaceChildren()
  node('h2',box,'結束這趟冒險？')
  textLine(box,terrain.book.name+'　·　已通過 '+run.cleared+' 波')
  textLine(box,'今趟的裝備、金幣和未整理的戰利品會清空。已過關的圖樣、琥珀、星光和背包進度保留，下次帶上旅裝從第一波出發。')
  const ft=node('footer',box)
  button(ft,'繼續冒險',leave,'teal')
  button(ft,'回星環城',()=>Town.back(true),'green').id='confirmReturn'
 }
 $('guild').hidden=modal!=='guild'
 if(modal==='guild')GuildHall.show()
 $('atlas').hidden=modal!=='atlas'
 if(modal==='atlas')renderChart()
 if(modal==='guide')renderGuide()
 if(phase==='blessing')renderBlessing()
 if(!$('finish').hidden)renderFinish()
 if(modal==='stats')renderStats()
 if(modal==='book')renderBook()
 details();renderRecap();renderLab();clearPanel()
 TravelMenu.sync()
 syncLesson();mixSound();if(world3D)syncSites()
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
  node('h3',copy,(pair?'✦ ':'')+name+(pair?'　'+coords(pair.w)+' ＋ '+coords(pair.i):''))
  textLine(copy,tag+'技能與'+ids.map(id=>db[id].name).join('、')+'其中一件共邊。',pair?'value':'')
  textLine(copy,desc)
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
   }else if(missing.length)textLine(copy,(pin?'下次補貨　':'尚欠　')+missing.slice(0,pin?1:2).map(id=>db[id].name).join('、'),'subtle')
   else textLine(copy,'已集齊，請先騰出相鄰空格或將暫存物品放回。','subtle')
  }
  if(!lab&&!reviewing()&&(pin||missing.length)){
   const b=button(action,pin?'取消追蹤':'追蹤',()=>{applyWish(rule);renderStats(true);clearPanel()},pin?'teal':'soft')
   b.ariaPressed=String(pin);b.title='下次補貨會提供一件所需物品'
  }
  if(!reviewing()){
   const sample=button(action,'試配',()=>borrowPath(k),'teal')
   sample.title='在工房試用'+name+'，返回後恢復原有配置'
   sample.dataset.study=k
  }
  row.onpointerenter=()=>{markItems=pair?[pair.w,pair.i]:inventory.filter(o=>ids.includes(o.id)||skillIds.includes(o.id));clearPanel()}
  row.onpointerleave=()=>{markItems=[];plannerGhost=null;clearPanel()}
 }
 textLine(page,reviewing()?'亮起的流派已在最後一戰生效。移到流派上可查看背包位置。':lab?'試配會換上整套配置，可復原。選擇相同波次可比較上次戰果。':run.tracked?'追蹤中　'+(trackedRule()?.name||'')+'　·　'+(wishedId()?'下次補貨提供 '+db[wishedId()].name:'已集齊物品'):'試配會在工房借用整套裝備。追蹤可在下次補貨時找到所缺物品。','total')
}

function showWaveLog(page,n){
 if(!run.record.length){
  const info=node('div',n,null,'empty');node('h3',info,'完成首波後，這裡會記錄你的戰績。')
  return
 }
 const list=run.record,idx=historyIndex<0?list.length-1:historyIndex,r=list[idx]
 const head=node('header',n,null,'historyNav')
 button(head,'‹ 上一波',()=>{historyIndex=idx-1;renderStats()},'soft').disabled=idx<=0
 node('h3',head,'第 '+r.wave+' 波'+(r.lost?'　失守':''))
 button(head,'下一波 ›',()=>{historyIndex=idx+1;renderStats()},'soft').disabled=idx>=list.length-1
 textLine(n,'擊退 '+r.kills+' 名敵人　·　耗時 '+round(r.seconds)+' 秒　·　受傷 '+Math.round(r.taken)+'　·　金幣 +'+r.gold,'total')
 textLine(n,'精準格擋 '+(r.parries||0)+' 次　·　流派 '+(r.paths||0)+' 次　·　融合 '+r.combos+' 次　·　星徽爆發 '+(r.bursts||0)+' 次','total')
 textLine(n,'回復 '+Math.round(r.healed||0)+' 生命　·　護盾吸收 '+Math.round(r.absorbed||0)+'　·　成功格擋 '+(r.guards||0)+' 次'+(r.reflects?'　·　反彈 '+r.reflects+' 次':''),'total')
 for(const s of reportLines(r)){
  const row=node('div',n,null,'damageBar'+(!s.casts?' technique':''))
  textLine(row,spellReport(s))
  if(!s.damage)continue
  const bar=node('div',row)
  node('i',bar).style.width=bound(s.damage/Math.max(1,r.damage)*100,0,100)+'%'
 }
 textLine(page,'本波總傷害 '+Math.round(r.damage)+'　·　保留本次冒險最近 20 波的戰報。','total')
}
