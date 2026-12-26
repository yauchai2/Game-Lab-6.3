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
 let pagesOpen=false
 let hovering,hoverTimer,notice,noticeTimer,restoreDrawer=false
 // The drawer rebuilds for focus, sorting and inspection. Animate only a
 // first appearance or actual move, including a return from the reserve.
 let placements=new Set()
 function settle(pic,i,slot){
  const key=[homeKit()?i.id:i.uid,i.id,slot,i.r].join(':')
  pic.dataset.place=key
  if(!placements.has(key)&&prefs.motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   pic.classList.add('unpacked')
   pic.style.animationDelay=(placements.size?0:Math.min(5,stepsIn)*18)+'ms'
   stepsIn++
  }
 }
 let stepsIn=0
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
  if(pagesOpen&&homeKit()){showPages(false);return}
  if(modal)leave()
  else if(phase==='shop')TrailUI.reopen()
 }
 function toggle(){
  if(hold)return
  pagesOpen=false
  if(expanded){
   if(homeKit())Outfit.select(null)
   else resetChoice()
  }
  expanded=!expanded;openInfo=false;sync()
 }
 function pick(i,kind,j){
  if(hold)return
  pagesOpen=false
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
   if(homeKit()&&isCut(target)&&inside(target)&&accepts(target.id,i)&&TravelKits.allowed()){
    pagesOpen=false
    return Outfit.pin(target.id,i.id)
   }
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
 function drawItem(i,bag,pins,passive){
  const m=mask(i),w=m[0].length,h=m.length
  const pic=icon(grid,i.id,'worn')
  pic.alt='';pic.draggable=false;pic.dataset.uid=i.uid
  if(!passive)settle(pic,i,i.x+'-'+i.y)
  const cx=(i.x-bounds.x+w*.5),cy=(i.y-bounds.y+h*.5)
  Object.assign(pic.style,{
   left:cx*100/bounds.w+'%',top:cy*100/bounds.h+'%',
   width:'calc(var(--cell) * '+(i.r%2?h:w)+')',height:'calc(var(--cell) * '+(i.r%2?w:h)+')',
   transform:'translate(-50%,-50%) '+itemTransform(i,bag)
  })
  const t=tile(...cells(i)[0])
  if(!t)return
  if(i.l>1||i.mate||i.infused||i.star)node('b',t,i.l>1?'×'+i.l:i.mate?'∞':'+','levelTag')
  if(i.stamp||i.rune11?.grade>1)node('i',t,null,'shineTag')
  if(i.cut||i.extra)icon(t,i.cut||i.extra,'cutTag')
  else if(pins){
   const pin=Object.entries(pins).find(([,id])=>id===i.id)
   if(pin){icon(t,pin[0],'cutTag').alt='';t.ariaLabel+=' · 出發鑲入'+db[pin[0]].name}
  }
 }
 function joins(bag,changed){
  for(const [n,a] of bag.entries())for(const b of bag.slice(n+1)){
   const p=edge(a,b)
   if(!p||!(supports(a,b,bag)||supports(b,a,bag)||gearLink(a,b,bag)||gearLink(b,a,bag)||a.mate===b.uid||pathHint(a,b)||pathHint(b,a)))continue
   const dot=node('span',grid,null,'pact'),base=cell(bounds.x,bounds.y)
   if(changed)dot.classList.add(changed.has(a.id)||changed.has(b.id)?'rethread':'quietLink')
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
 // A short, silent rehearsal on paper. It shares the combat geometry and
 // skill stats but never constructs a live actor, schedules a hit or rolls.
 function sketch(host,shape,spell=null){
  if(!shape&&!spell)return
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
  svg.setAttribute('viewBox','-55 -39 110 78')
  svg.setAttribute('aria-hidden','true')
  svg.classList.add('rehearsal')
  if(prefs.motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches)svg.classList.add('playing')
  host.append(svg)
  const add=(tag,attrs)=>{
   const el=document.createElementNS(svg.namespaceURI,tag)
   for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v)
   svg.append(el);return el
  }
  const dot=(x,y,r,c)=>add('circle',{cx:x,cy:y,r,class:c})
  const draw=(path,c='ink')=>add('path',{d:path,pathLength:1,class:c})
  const point=(p,a,r)=>[p[0]+Math.cos(a)*r,p[1]+Math.sin(a)*r]
  const line=(p,a,r,back=false)=>{
   const end=point(p,a,r),l=point(end,a+2.54,5),h=point(end,a-2.54,5)
   draw('M'+p+' L'+end+' M'+l+' L'+end+' '+h)
   if(back)draw('M'+end+' Q'+point(p,a+.55,r*.54)+' '+p,'return')
  }
  const ring=shape?.ring,self=spell&&['G05','G07','G08','G12','G17','G26'].includes(spell.i.id)
  const center=ring||self?[0,0]:[-27,0]
  const fan=(n,angle)=>{for(let j=0;j<n;j++)line(center,(j-(n-1)/2)*angle,60)}
  if(shape?.origin15==='longbow'){
   dot(-36,0,5,'actor');draw('M-32,0 H4','lead');dot(4,0,5,'burst')
   for(const a of [-.52,.52])line([4,0],a,44)
   return
  }
  if(shape){
   const q=shape
   if(!ring)draw('M'+center+' h65','lead')
   for(let j=0;j<q.count;j++){
    const a=q.angle(j),len=ring?30:50
    if(q.kind==='dart')line(center,a,len,q.returns)
    else if(q.kind==='mark'){
     const p=point(center,a,len*.78)
     dot(...p,Math.min(14,q.r*len/q.reach),'burst')
    }else if(q.count===1)dot(0,0,30,'burst')
    else if(q.type==='daggers'){
     const shadow=point(center,a,len)
     dot(...shadow,3,'actor');line(shadow,a+PI,len-5)
    }else if(q.type==='fist')line(center,a,len)
    else{
     const l=point(center,a-q.sweep,len*.76),r=point(center,a+q.sweep,len*.76)
     draw('M'+l+' A'+len*.76+' '+len*.76+' 0 0 1 '+r)
    }
   }
  }else if(spell.n){
   for(let j=0;j<Math.min(spell.n,6);j++)dot(10+j%3*13,spell.n>3?Math.floor(j/3)*16-8:0,4,'burst')
  }else if(spell.b){
   draw('M'+center+' L0 9 15 -10'+(spell.b>1?' 29 8':'')+(spell.b>2?' 39 -8':''))
   dot(0,9,4,'target');dot(15,-10,4,'target')
   if(spell.b>1)dot(29,8,4,'target')
   if(spell.b>2)dot(39,-8,4,'target')
  }else if(spell.i.id==='G07'){
   draw('M-21 -19 Q-9 -19 0 -27 Q9 -19 21 -19 C22 8 17 17 0 26 C-17 17 -22 8 -21 -19 Z')
  }else if(spell.i.id==='G08'){
   draw('M-16 0 H16 M0 -16 V16')
   dot(0,0,26,'burst')
  }else if(spell.r){
   const cx=self?0:13
   if(!self)draw('M'+center+' H13','lead')
   dot(cx,0,Math.min(31,spell.r/6+5),'burst')
   if(spell.t)dot(cx,0,Math.min(22,spell.r/8+3),'return')
  }else fan(spell.p,Math.min(.32,.96/Math.max(1,spell.p-1)))
  dot(...center,4.1,'actor')
 }
 function recipe(i){
  if(i.cut&&gear(i))return '合成前先取下鑲石'
  const choices=[]
  for(const book of books)for(const r of book.rules){
   if(![r.a,r.b].includes(i.id)||!usableRule(r)||['level','sew','infuse','brew'].includes(r.key))continue
   if(book.type==='skill'&&i.mate||['support','cut'].includes(book.type)&&i.extra)continue
   const other=i.id===r.a?r.b:r.a
   if(!db[other])continue
   const owned=inventory.filter(v=>v!==i&&v.id===other&&!v.mate&&!v.extra&&!v.cut)
   const near=inside(i)&&owned.some(v=>edge(i,v))
   const score=Number(owned.length>0)*2+Number(near)*2+Number(!book.cost||materials[book.cost]>=book.amount)
   choices.push({r,book,other,score,near})
  }
  const entry=choices.sort((a,b)=>b.score-a.score)[0]
  const twin=gear(i)&&i.l<3&&inventory.some(v=>v!==i&&v.id===i.id&&v.l===i.l&&!v.cut)
  if(!entry||twin&&entry.score<2)return gear(i)&&i.l<3?'同款同階相鄰 → '+(i.l+1)+' 階':''
  const {other,r,book,near}=entry
  const fee=book.cost?' ＋ '+db[book.cost].name+' × '+book.amount:''
  return (near?'已相鄰 · ':'相鄰 ')+db[other].name+fee+' → '+(r.name||db[r.out]?.name||'合成')
 }
 function ownership(i,kind){
  if(kind==='reserve'||stash.includes(i))return '暫存 · 未生效'
  if(i.id[0]==='H')return homeKit()?'永久信物':'隨身信物'
  if(i.origin||homeKit()&&profile.vault?.some(v=>v.id===i.id))return homeKit()?'永久收藏':'本趟使用 · 原件留城'
  if(kind==='stock'||homeKit())return '出發旅裝'
  return '本趟有效'
 }
 function detailsText(i){
  const s=gear(i)?equipmentText(i):db[i.id].effect
  if(['C02','C03','C04'].includes(i.id)&&!automatic(i.id))
   return {C02:'按 Z · 所有技能冷卻縮短 1.5 秒',C03:'整備時食用 · 回復 30% 生命',C04:'按 X · 解除減速並免疫 3 秒'}[i.id].replace(/^按 [ZX]/,touchMode()||usingPad?'手動使用':'$&')
  return s
 }
 // Field copy describes one visible action. Magnitudes, affixes, recipes and
 // exact activation conditions stay on deliberate hover / hold and in the pack.
 const actions={
  G01:'向前擲出火球',G02:'在落點點起一圈火',G03:'冰箭命中，敵人減速',G04:'雷電躍向附近敵人',
  G05:'旋風跟著你移動',G06:'瞄準落點，隕石稍後砸下',G07:'短暫護盾擋傷',G08:'回復附近友軍和自己的生命',
  G09:'召喚芽靈助戰',G10:'召喚石衛助戰',G11:'水浪推開身旁敵人',G12:'冰霧跟身，緩住近敵',
  G13:'飛盾彈向下一人，命中護身',G14:'站在聖印裡，擊中敵人獲得護盾',G15:'槍芒貫穿，推開小怪',
  G16:'地裂交會處可連中',G17:'震暈身邊小怪，積聚怒火',G18:'飛輪折返，再穿一次敵陣',
  G19:'寒晶緩敵，貼近可連中',G20:'把小怪拉向渦心',G21:'瞬移，兩端放電',G22:'穿過的敵人越多，箭越強',
  G23:'網住踏入的小怪，打斷出招',G24:'在落點連下三陣箭雨',G25:'毒鏢命中後持續失血',
  G26:'煙中減傷，拖慢追兵',G27:'瞬步穿敵，兩端斬擊',
  C01:'危急時自動回復生命',C05:'擋一次致命傷',C06:'每區可多換一次戰利品',C07:'帶在身上，靠近寶箱開鎖',
  T11:'換上月牙波，取代武器追擊'
 }
 function brief(i){
  if(actions[i.id])return actions[i.id]
  const first=detailsText(i).split('。')[0]
  if(['C02','C03','C04'].includes(i.id))
   return (automatic(i.id)?'自動':'手動')+({C02:'縮短技能冷卻',C03:'食用，回復生命',C04:'解除減速'})[i.id]
  return first.length<=21?first:first.split('，')[0]
 }
 function study(host,i,plan=null,showMix=true){
  const held=inside(i)
  const q=plan?.q||plan?.edit?.q
  const socket=plan?.host&&skill(plan.host)
  const piece=socket?{...plan.host,cut:i.id,socket11:i.rune11}:q?{...i,...q}:i
  const prepared=homeKit()&&held&&profile.kits18
  const bag=socket?inventory.map(it=>it===plan.host?piece:it):prepared?TravelKits.mount(inventory):held?inventory:q?[...(plan.edit?Packing.copyFor(plan.edit):inventory),piece]:[piece]
  const linked=plan?.link?.skillItem||support(i)&&held&&inventory.find(g=>skill(g)&&supports(i,g))
  const spell=skill(piece)?piece:linked
  const s=spell?stats(prepared?bag.find(o=>o.uid===spell.uid)||spell:spell,bag):null
  const reward=!!plan
  const n=Math.min(11,flourishRank()+(reward?1:0))
  const weapon=branchOf(i.id)
  const shape=n&&n<=11&&!homeKit()&&weapon?.id===discipline().id?flourishShape(weapon.id,n,true):null
  if(weapon&&!shape)node('small',host,weapon.name+' · '+(weapon.id===discipline().id?weapon.desc.split('。')[0]:'在城鎮切換武器招式'))
  const form=plan?.arm||(held&&Techniques.resolve().from===i.uid?Techniques.resolve():null)
  if(form){
   const sheet=node('div',host,null,'study')
   sketch(sheet,{...flourishShape(form.id,Math.max(1,n),false),origin15:form.id})
   const copy=node('div',sheet)
   node('b',copy,form.title)
   node('span',copy,form.tip)
   node('small',copy,'取代'+evolution[form.id][0]+' · 移開即還原')
  }
  const harmony=Resonance.describe(i,plan)
  if(harmony)node('small',host,harmony)
  if(!harmony&&support(i)&&!s&&!form){
   const partner=inventory.find(g=>skill(g)&&compatible(i.id,null,g,inventory))
   node('small',host,i.id==='S12'?'同時緊貼兩枚技能':partner?'緊貼「'+nameOf(partner)+'」生效':'靠著相容技能才生效')
  }
  if(s||shape){
   const sheet=node('div',host,null,'study')
   sketch(sheet,shape,s)
   const copy=node('div',sheet)
   if(s){
    if(linked)node('b',copy,nameOf(linked))
    node('span',copy,statLine(s))
    if(extraLine(s))node('small',copy,extraLine(s))
   }else{
    node('b',copy,(reward?'任選皆得':discipline().name)+' · '+shape.key)
    node('span',copy,(n>=10?'第二、三擊或蓄力':n>=3?'第三擊或蓄力':'每次普攻')+' · 攻速 '+Math.round(flourishTempo(n)*100)+'%')
   }
  }
  if(i.cut)node('small',host,db[i.cut].name+' · '+db[i.cut].effect)
  if(isCut(i))node('small',host,'可鑲入 '+cutDescription(i.id,job))
  if(showMix){
   const mix=recipe(i)
   if(mix)node('small',host,mix)
  }
 }
 const tip=node('aside',document.body,null,'gearHint')
 tip.hidden=true;tip.role='tooltip';tip.id='gearHint'
 // WebKit may focus a slot from a Digit key without :focus-visible.
 // Keep keyboard previews independent from a tap or a pointer-originated focus.
 let keyFocus=false
 window.addEventListener('keydown',()=>{keyFocus=true},true)
 window.addEventListener('pointerdown',()=>{keyFocus=false},true)
 const inspecting=b=>document.activeElement===b&&(keyFocus||usingPad||b.matches(':focus-visible'))
 let delay,source
 function hideHint(){
  clearTimeout(delay)
  if(source?.getAttribute('aria-describedby')===tip.id)source.removeAttribute('aria-describedby')
  source=null;tip.hidden=true;tip.replaceChildren()
 }
 function inspect(b,i,where,plan=null,press=null){
  hideHint()
  delay=setTimeout(()=>{
   if(!b.isConnected||!b.getClientRects().length||hold)return
   if(press){if(!press())return}
   else if(!b.matches(':hover')&&!inspecting(b))return
   source=b;b.setAttribute('aria-describedby',tip.id)
   const grade=Weave.grades[i.rune11?.grade]
   node('b',tip,[nameOf(i),grade,where].filter(Boolean).join(' · '))
   const desc=detailsText(i)
   if(desc)node('span',tip,desc)
   if(i.id[0]==='H')node('small',tip,Keepsakes.caption(i))
   if(i.id==='C07')node('small',tip,'留在背包 · 走近上鎖寶箱時使用')
   else if(['C02','C03','C04'].includes(i.id))node('small',tip,automatic(i.id)?'已開啟自動使用':'手動使用')
   if(i.rune11&&Weave.desc(i.rune11))node('small',tip,(i.rune11.grade===4?'刻印 · ':'')+Weave.desc(i.rune11))
   if(plan?.edit)node('small',tip,Packing.describe(plan.edit))
   if(plan&&Pursuit.other(i.id))node('small',tip,'追上斥候，下區四選一會有'+Pursuit.gearName(Pursuit.other(i.id)))
   if(i.mods||i.stamp)node('small',tip,i.mods?Foundry.lines(i):Relics.lines(i))
   study(tip,i,plan)
   tip.hidden=false
   const r=b.getBoundingClientRect()
   // In a shallow landscape viewport the vertical clamp can put a long
   // recipe over the very piece being studied. Fit it beside that piece.
   const room=Math.max(r.left,innerWidth-r.right)-20
   tip.style.maxWidth=innerHeight<510&&room>=210?Math.min(318,room)+'px':''
   const w=tip.offsetWidth,h=tip.offsetHeight
   // Prefer the outside of the four items so the hero stays in sight.
   const side=r.x+r.width*.5>innerWidth*.5?1:-1
   const above=r.top>h+18
   let left=side>0?r.right+10:r.left-w-10
   if(!above&&(left<=8||left+w>=innerWidth-8))left=side>0?r.left-w-10:r.right+10
   const lateral=left>8&&left+w<innerWidth-8&&(!above||!!plan)
   tip.style.left=bound(lateral?left:r.left+(r.width-w)/2,8,innerWidth-w-8)+'px'
   tip.style.top=bound(lateral?r.top-h-6:above?r.top-h-10:r.bottom+10,8,innerHeight-h-8)+'px'
   if(prefs.motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
    tip.animate([{opacity:0,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:130})
  },press?490:610)
 }
 for(const event of ['blur','resize','scroll','pointerdown','keydown'])window.addEventListener(event,hideHint,true)
 function clearHover(){
  hideHint()
  clearTimeout(hoverTimer);hovering=null
  grid?.querySelectorAll('.hovered,.craftMate').forEach(b=>b.classList.remove('hovered','craftMate'))
  if(notice?.classList.contains('hoverNote')){notice.hidden=true;notice.classList.remove('hoverNote')}
 }
 function showPartner(i){
  if(!inside(i)||view()||homeKit()||!Voyage.ready('craft'))return
  for(let k=0;k<books.length;k++){
   const c=findCrafts(k,i).find(e=>!e.reason&&e.items.includes(i))
   if(!c)continue
   for(const other of c.items)if(other!==i&&inside(other))glow(other,'craftMate')
   return
  }
 }
 function pieceButton(b,i,kind='cell',j,dx,dy){
  // Drawer offers and stock are light-weight previews, while the grid
  // stores live inventory objects. Preserve selection across DOM rebuilds.
  const same=kind==='offer'?offer===j:kind==='stock'?choice()?.id===i.id:choice()===i
  const q=same?choice():kind==='offer'?TrailUI.plan(j).i:i
  if(q){
   grabs.set(b,e=>begin(e,q,kind,j,dx,dy))
   b.onpointerdown=grabs.get(b)
   const where=ownership(q,kind)
   const detail=()=>inspect(b,q,where,kind==='offer'?TrailUI.plan(j):null)
   b.onfocus=()=>{if(inspecting(b)){detail();showPartner(q)}}
   b.onblur=clearHover
   b.onpointerenter=e=>{
    if(e.pointerType!=='mouse'||hold)return
    clearHover();hovering=q;detail()
    if(inside(q))glow(q,'hovered')
    showPartner(q)
    if(grid?.querySelector(".craftMate"))return
    hoverTimer=setTimeout(()=>{
     if(hovering===q&&q!==choice()){
      const state=kind==='stock'?(Outfit.by(q.id)?'已攜帶':'可攜帶'):kind==='reserve'?'暫存':kind==='cell'?'背包':'戰利品'
      note(nameOf(q)+' · '+state);notice.classList.add('hoverNote')
      clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>notice.hidden=true,475)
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
 function board(parent,peek=null){
  const passive=homeKit()&&pagesOpen
  const bag=peek?.bag||inventory,pins=peek?.pins||(homeKit()&&profile.kits18?TravelKits.pinsFor():null)
  const cloth=node('div',parent,null,'felt')
  if(passive)cloth.inert=true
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
  const changed=peek?new Set():null
  if(changed){
   const oldPins=TravelKits.pinsFor()
   for(const i of bag){
    const prev=inventory.find(o=>o.id===i.id)
    if(!prev||prev.x!==i.x||prev.y!==i.y||prev.r!==i.r)changed.add(i.id)
   }
   for(const k of new Set([...Object.keys(oldPins),...Object.keys(pins)])){
    if(oldPins[k]===pins[k])continue
    changed.add(k);changed.add(pins[k]);changed.add(oldPins[k])
   }
  }
  for(const [x,y] of spaces){
   const i=at(x,y,null,bag),b=button(grid,'',()=>tap(x,y),'kitCell')
   b.dataset.slot=x+'-'+y;b.style.gridArea=(y-bounds.y+1)+'/'+(x-bounds.x+1)
   b.ariaLabel=String.fromCharCode(x+65)+(y+1)+' '+(i?nameOf(i):'空格')
   if(changed&&i&&changed.has(i.id))b.classList.add('newPlace')
   if(changed&&!i&&at(x,y))b.classList.add('vacated')
   if(passive)continue
   if(i&&i===q)b.classList.add('marked')
   if(i)pieceButton(b,i,'cell',0,x-i.x,y-i.y)
   else pieceButton(b,null)
  }
  for(const i of bag){
   drawItem(i,bag,pins,passive)
   if(changed&&!changed.has(i.id))grid.querySelector('[data-uid="'+i.uid+'"]')?.classList.add('samePlace')
  }
  joins(bag,changed)
  if(passive){
   node('span',cloth,peek?'預覽　·　配搭 '+(peek.index+1):'已穿戴','previewCaption')
   return cloth
  }
  if(storeItem&&!bought&&!modal){
   const p=TrailUI.plan(offer)
   if(p.host)glow(p.host,'fitsHere')
   else if(p.q)glow(p.q,'fitsHere')
   else if(p.edit){
    glow({...p.i,...p.edit.q},'fitsHere')
    for(const m of p.edit.move){
     const o=byId(m.uid,inventory)
     glow(o,'shiftFrom');glow({...o,...m},'shiftTo')
    }
   }
   if(p.link)glow(p.link.skillItem,'partner')
  }
  const label=expanded?'收起細節':view()?'查看狀態':homeKit()?'編排旅裝':'整理背包'
  const op=button(cloth,expanded?'':label,toggle,'unfold')
  op.ariaLabel=label
  if(expanded)op.title=label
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
   if(kind==='reserve')settle(im,i,'hold'+j)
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
   if(p&&Techniques.enabled())Outfit.projection(host,Outfit.estimate(i.id,null,p))
  }else if(Voyage.valid(Voyage.layout().filter(a=>a.id!==i.id),job,run.stance)){
   button(act,'收回',Outfit.remove).id='kitRemove'
  }
  if(current&&isCut(i)&&TravelKits.allowed()){
   const pins=TravelKits.pinsFor(),target=pins[i.id]
   const hosts=inventory.filter(o=>accepts(i.id,o))
   if(!hosts.length)textLine(host,'可鑲入'+cutDescription(i.id,job),'engraved')
   else{
    for(const h of hosts){
     const set=target===h.id,busy=!set&&Object.values(pins).includes(h.id)
     const b=button(act,set?'取消預鑲':(busy?'已預鑲 · ':'出發鑲入')+db[h.id].name,
      ()=>Outfit.pin(i.id,set?null:h.id),set?'':'accept')
     b.dataset.mount=h.id;b.ariaPressed=String(set);b.disabled=busy
    }
    textLine(host,target?'出發時鑲入'+db[target].name+' · 原件留城':'預鑲仍佔旅裝一格，出發後可取下','engraved')
   }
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
    if(q.quick)button(act,'當場用',()=>Finds.takeQuick(i),'accept')
    else if(q.host)button(act,'鑲入'+nameOf(q.host),()=>socketGem(i,q.host),'accept')
    else if(q.q)button(act,q.link?'拾取並連接':'拾取',()=>place(i,q.q),'accept')
    else if(q.edit){
     textLine(host,Packing.describe(q.edit),'packProposal')
     button(act,'整理並拾取',()=>Packing.commit(i,q.edit),'accept fitAndTake')
     if(q.edit.other)button(act,(q.edit.other.move.length<q.edit.move.length?'少移一件':'另一排法')+' · '+Packing.describe(q.edit.other),()=>Packing.commit(i,q.edit.other))
    }else if(q.slot<0){
     button(act,'改取'+db.M01.name+' ×1',()=>salvageReward(i),'accept salvageReward')
     textLine(host,'放不下 · 可整理背包，或把這件戰利品換成素材')
    }
    if(q.dual)button(act,'貼'+discipline().name,()=>place(i,q.alt.spot))
    if(!marketRoll&&(!Pursuit.returned()||Pursuit.returned().slot===offer)){
     const keep=button(act,run.lock===offer?'取消保留':'保留這件',()=>Lodge.lock(offer))
     keep.ariaPressed=String(run.lock===offer);keep.className='pinLoot'
     keep.title='再搜尋時只留下這件'
    }
   }else{
    if(inside(i)&&support(i)){
     const arm=Finds.socket(i)
     const on=Techniques.resolve().from===i.uid
     if(on&&FirstSteps.suggestion(i,true))button(act,'貼技能',()=>Finds.change(i,false),'accept')
     else if(!on&&arm)button(act,'貼'+discipline().name,()=>Finds.change(i,true),'accept')
    }
    const hostGem=isCut(i)&&Adventure8.host(i.id)
    if(hostGem)button(act,'鑲入'+nameOf(hostGem),()=>socketGem(i,hostGem),'accept')
    if(!inside(i)&&!hostGem){
     const edit=!vacancy(i)&&Packing.plan(i)
     if(edit){
      textLine(host,Packing.describe(edit),'packProposal')
      button(act,'整理並放入',()=>Packing.commit(i,edit),'accept fitAndTake')
     }else button(act,'放入背包',()=>autoPlace(i),'accept')
    }
    if(inside(i)&&Voyage.ready('craft')){
     const c=books.flatMap((_,k)=>findCrafts(k,i)).find(c=>!c.reason)
     if(c)button(act,'合成 '+craftName(c),()=>Paper.craft(c),'accept')
    }
    supplySwitch(act,i.id,sync)
   }
   if(offsets(i).length>1)iconButton(act,'旋轉（R）',rotate,'rotate')
   if((q||inside(i))&&stash.includes(null)&&!keepActive(i))button(act,'暫存',()=>sendToStash(i))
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
  node('small',title,ownership(i)+' · '+offsets(i).length+' 格')
  if(!openInfo){
   const link=!homeKit()&&!view()&&i===storeItem?TrailUI.plan(offer).link:null
   textLine(area,link?nameOf(link.skillItem)+'　'+link.description:detailsText(i))
   if(i.rune11)textLine(area,Weave.desc(i.rune11),'engraved')
   if(i.id[0]==='H')textLine(area,Keepsakes.caption(i),'engraved')
  }
  const mix=recipe(i)
  if(!openInfo&&mix)textLine(area,mix,'recipeLine')
  if(!openInfo&&(skill(i)||support(i)||branchOf(i.id))&&(touchMode()||usingPad||i===storeItem))study(area,i,i===storeItem?TrailUI.plan(offer):null,false)
  const act=node('div',area,null,'kitAct')
  if(homeKit())homeSheet(area,i,act)
  else fieldSheet(area,i,act)
 }
 function showPages(open){
  pagesOpen=open
  cancel();sync()
  if(!drawer)return
  drawer.scrollTop=open?0:drawer.scrollHeight
  const target=drawer.querySelector(open?'#kitRemember,.kitBack':'#kitPages')
  target?.focus({preventScroll:true})
 }
 function shelf(title){
  node('h2',title,'配搭')
  node('small',title,discipline().name+' · '+Schools.info()[0])
  const pages=TravelKits.read().pages
  const outfit=TravelKits.record(Voyage.layout())
  const finish=(ok,msg)=>{
   if(ok)showPages(true)
   note(ok?msg:'未能儲存，請先匯出存檔')
  }
  if(Outfit.pageHistory)iconButton(title,'復原配搭變更（Z）',()=>finish(Outfit.undoPage(),'已復原配搭'),'back').id='kitUndoPage'
  const save=(i,replace=false)=>finish(Outfit.savePage(i),(replace?'已更新':'已記住')+'配搭 '+(i+1))
  const which=pages.findIndex(p=>TravelKits.same(p,outfit))
  // Only the preview board changes. Keep the drawer, its focus, and all live
  // item instances untouched, even while paging through three different builds.
  const wrap=drawer.parentElement
  let shown=-1,opened=-1
  function peek(i){
   if(shown===i||!wrap.isConnected||!homeKit()||!pagesOpen)return
   const plan=i>=0&&i!==which?Outfit.previewPage(i):null
   shown=i
   const old=wrap.querySelector('.felt')
   old.replaceWith(board(wrap,plan))
   for(const b of drawer.querySelectorAll('[data-peek]'))b.classList.toggle('showing',Number(b.dataset.peek)===i)
  }
  function confirm(b,verb,aria,act){
   const reset=()=>{
    delete b.dataset.confirm
    b.textContent=verb;b.ariaLabel=aria
   }
   b.onclick=()=>{
    if(+b.dataset.confirm>performance.now())return act()
    b.dataset.confirm=performance.now()+4500
    b.textContent='確認'+verb;b.ariaLabel='確認'+aria
    setTimeout(()=>{if(b.isConnected&&+b.dataset.confirm<=performance.now())reset()},4520)
   }
   b.onblur=reset;reset()
  }
  for(const [i,p] of pages.entries()){
   const available=Voyage.valid(p.layout,job,run.stance)
   const current=i===which
   const line=node('div',drawer,null,'packPage18')
   const name=Schools.list[job][p.school][0]
   const body=node('div',line)
   const label=(i+1)+'　'+name+(current?' · 已穿戴':available?'':' · 暫不可用')
   const icons=p.layout.map(q=>db[q.id].name+(p.pins[q.id]?' → '+db[p.pins[q.id]].name:''))
   const toggle=()=>{
    opened=opened===i?-1:i
    for(const b of drawer.querySelectorAll('[data-peek]')){
     const active=Number(b.dataset.peek)===opened
     b.ariaExpanded=String(active)
     b.nextElementSibling.hidden=!active
    }
    peek(opened)
    if(opened===i)detail.scrollIntoView({block:'nearest'})
   }
   const plan=button(body,null,toggle,'planPeek')
   plan.dataset.peek=i;plan.ariaExpanded='false'
   plan.ariaLabel='查看配搭 '+label+'，'+icons.join('、')
   node('b',plan,label)
   const preview=node('span',plan,null,'savedPieces')
   for(const [j,q] of p.layout.entries()){
    const img=icon(preview,q.id);img.alt='';img.title=icons[j]
   }
   const detail=node('div',body,null,'planNote')
   detail.hidden=true
   const pins=Object.entries(p.pins)
   const missing=p.layout.filter(q=>!Voyage.stock().includes(q.id)).map(q=>db[q.id].name)
   node('small',detail,!available?(missing.length?'缺少'+missing.join('、'):'超出目前旅裝限制'):
    '首招 · '+db[p.layout.find(skill).id].name)
   for(const [a,b] of pins)node('small',detail,db[a].name+' → '+db[b].name)
   const drop=button(detail,'',()=>{})
   drop.dataset.forget=i
   confirm(drop,'忘記','忘記配搭 '+(i+1),()=>finish(Outfit.forgetPage(i),'已忘記配搭，裝備仍在'))
   line.onpointerenter=e=>{if(e.pointerType==='mouse')peek(i)}
   line.onpointerleave=e=>{if(e.pointerType==='mouse')peek(opened)}
   line.onfocusin=()=>peek(i)
   line.onfocusout=e=>{if(!line.contains(e.relatedTarget))peek(opened)}
   line.oncontextmenu=e=>{e.preventDefault();e.stopPropagation();toggle()}
   const use=button(line,'換上',()=>{
    pagesOpen=false
    if(!Outfit.recall(i)){showPages(true);note('目前無法帶上這套旅裝')}
   },'accept')
   use.disabled=current||!available;use.dataset.apply=i
   use.ariaLabel='換上配搭 '+(i+1)+' '+name
   if(which<0){
    const change=button(line,'',()=>{})
    change.dataset.replace=i
    confirm(change,'更新','以身上旅裝取代配搭 '+(i+1),()=>save(i,true))
   }
  }
  if(!pages.length)textLine(drawer,'記住現在的流派、旅裝位置和預鑲寶石。每種武器可記三套。')
  if(pages.length<TravelKits.capacity&&which<0)
   button(drawer,'記住目前配搭',()=>save(pages.length),'accept').id='kitRemember'
  if(pages.length)node('small',drawer,'選圖案看擺位。換上時沿用目前的強化。')
  const foot=node('footer',drawer)
  button(foot,'預設',()=>{pagesOpen=false;Outfit.reset()})
  button(foot,'返回旅裝',()=>showPages(false),'kitBack accept')
 }
 function pocket(parent){
  drawer=node('div',parent,null,'kitBench')
  const title=node('header',drawer)
  if(homeKit()){
   if(pagesOpen)return shelf(title)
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
   if(TravelKits.allowed())button(foot,'配搭',()=>showPages(true)).id='kitPages'
   else button(foot,'預設',Outfit.reset)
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
  stepsIn=0
  placements=entering?new Set():new Set(Array.from(current.querySelectorAll('[data-place]'),p=>p.dataset.place))
  const focused=root?.contains(document.activeElement)?document.activeElement:null
  const id=focused?.dataset?.slot
  const scroll=drawer?.scrollTop||0
  if(root&&root!==current){root.hidden=true;root.replaceChildren()}
  screen=mode;root=current
  if(entering){pagesOpen=false;expanded=!!choice()||unpicked()||restoreDrawer&&mode==='travel';openInfo=false;restoreDrawer=false}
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
  if(entering&&prefs.motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   grid.querySelectorAll('.pact').forEach(p=>p.classList.add('connect'))
   wrap.animate([{transform:'translateY(24px) scale(.96)',opacity:.15},{transform:'none',opacity:1}],{duration:195,easing:'ease-out'})
  }
 }

 function begin(e,i,kind,j,dx=0,dy=0){
  if(view()||e.button||e.ctrlKey||hold||e.isPrimary===false)return
  if(kind==='stock'&&Outfit.by(i.id))i=inventory.find(o=>o.id===i.id)
  if(kind!=='cell')[dx,dy]=kind==='reserve'?reserveAnchor(e,i):offsets(i)[0]
  hold={id:e.pointerId,sx:e.clientX,sy:e.clientY,i,q:{...i},kind,j,dx,dy,last:e,source:e.currentTarget?.querySelector?.('img')}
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
  if(!d.moved){
   d.source=grid.querySelector('[data-uid="'+d.i.uid+'"]')||d.source
   d.source?.classList.add('lifted')
  }
  clearHover();d.moved=true
  const r=grid.getBoundingClientRect(),u=r.width/bounds.w
  const x=bounds.x+Math.floor((e.clientX-r.left)/u)
  const y=bounds.y+Math.floor((e.clientY-r.top)/u)
  const b=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-reserve]')
  // Inside the board, an invalid placement remains a failed move. A short
  // gutter prevents a near miss at an edge from becoming an unequip.
  const margin=Math.min(9,u*.14)
  d.returning=d.kind==='cell'&&!b&&(e.clientX<r.left-margin||e.clientX>r.right+margin||e.clientY<r.top-margin||e.clientY>r.bottom+margin)
  const slot=b?Number(b.dataset.reserve):d.returning&&!homeKit()?stash.indexOf(null):-1
  d.slot=slot;d.swap=null
  const q=d.q;Object.assign(q,{x:x-d.dx,y:y-d.dy})
  const m=mask(q)
  d.ghost??=icon(root,q.id,'packGhost')
  Object.assign(d.ghost.style,{
   left:e.clientX+(m[0].length/2-d.dx-.5)*u+'px',top:e.clientY+(m.length/2-d.dy-.5)*u+'px',
   width:(q.r%2?m.length:m[0].length)*u+'px',height:(q.r%2?m[0].length:m.length)*u+'px',
   transform:'translate(-50%,-50%) '+itemTransform(q)
  })
  root.querySelectorAll('.can,.bad,.exchange').forEach(b=>b.classList.remove('can','bad','exchange'))
  if(d.returning){
   d.ok=homeKit()?Voyage.valid(Voyage.layout().filter(a=>a.id!==d.i.id),job,run.stance):slot>=0&&!keepActive(d.i)
   d.ghost.classList.toggle('stowing',d.ok)
   root.classList.toggle('storeReady',d.ok)
   d.message=homeKit()?(d.ok?'放開收回旅裝':'保留武器和至少一招'):(d.ok?'放開移入暫存 · 暫停生效':keepActive(d.i)||'暫存已滿')
   notice.textContent=d.message;notice.hidden=false;clearTimeout(noticeTimer)
   if(!homeKit()&&d.ok)root.querySelector('[data-reserve="'+slot+'"]')?.classList.add('can')
   return
  }
  if(d.message){notice.hidden=true;d.message='';root.classList.remove('storeReady');d.ghost.classList.remove('stowing')}
  if(homeKit()){
   const host=isCut(q)&&at(q.x,q.y,d.i)
   d.mount=host&&accepts(q.id,host)&&TravelKits.allowed()?host:null
   d.ok=d.mount?inside(d.i):!!Outfit.candidate({id:q.id,x:q.x,y:q.y,r:q.r})
  }else{
   const host=slot<0&&isCut(q)&&at(q.x,q.y,d.i)
   d.ok=slot>=0?!keepActive(d.i)&&(!stash[slot]||stash.includes(d.i)):host?accepts(q.id,host):fits(q,d.i)
   if(!d.ok&&d.kind!=='offer')d.swap=swapPlan(d.i,q,slot)?.other
  }
  const cls=d.ok?'can':d.swap?'exchange':'bad'
  if(b)b.classList.add(cls)
  else glow(q,cls)
 }
 function cancel(){
  if(!hold)return
  if(hold.message&&notice)notice.hidden=true
  hold.source?.classList.remove('lifted')
  root?.classList.remove('storeReady')
  hold.ghost?.remove();hold=null
  root?.querySelectorAll('.can,.bad,.exchange').forEach(b=>b.classList.remove('can','bad','exchange'))
 }
 function end(e){
  const d=hold
  if(!d||e.pointerId!==d.id)return
  if(d.moved)move(e)
  if(d.moved&&!d.ok&&!d.swap&&d.source?.isConnected&&d.ghost&&prefs.motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   const g=d.ghost.getBoundingClientRect(),a=d.source.getBoundingClientRect()
   const x=(g.x+g.width/2)-(a.x+a.width/2),y=(g.y+g.height/2)-(a.y+a.height/2)
   // The ghost is gone before another pointer can be captured. Only the
   // original picture springs home, without affecting layout or hit areas.
   d.source.animate?.([{translate:x+'px '+y+'px',opacity:.73},{translate:'0 0',opacity:1}],
    {duration:195,easing:'cubic-bezier(.2,.73,.28,1.18)'})
  }
  cancel()
  if(!d.moved)return
  suppressClick=true
  if(d.returning){
   if(!d.ok)return note(d.message)
   if(homeKit()){Outfit.select(d.i.id);Outfit.remove();if(saveOK)note('已收回 · '+nameOf(d.i))}
   else if(commitPlacement(d.i,null,d.slot)&&saveOK)note('已暫存 · '+nameOf(d.i))
   return
  }
  if(d.mount){
   if(!d.ok)return note('先把寶石放進背包')
   pagesOpen=false;Outfit.pin(d.i.id,d.mount.id);return
  }
  if(!d.ok&&!d.swap)return note('位置不合')
  if(d.kind==='offer'){
   if(bought||offers[d.j]!==d.q.id)return
   chooseShop(d.j);d.i=storeItem
  }
  if(!place(d.i,d.q,d.slot,d.swap))note('放不下，請再試')
 }
 function step(dx,dy){
  const buttons=Array.from((pagesOpen&&homeKit()?drawer:root).querySelectorAll(hold?'.kitCell,[data-reserve]':'button:enabled,summary')).filter(Paper.reachable)
  const b=document.activeElement
  let target=buttons[0]
  if(buttons.includes(b)){
   const pos=el=>{const r=el.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}
   const [x,y]=pos(b)
   target=b
   let best=Infinity
   for(const el of buttons){
    if(el===b)continue
    const [a,c]=pos(el),along=(a-x)*dx+(c-y)*dy
    if(along<3)continue
    const score=along+Math.abs((a-x)*dy-(c-y)*dx)*3
    if(score<best){best=score;target=el}
   }
  }
  target?.focus({preventScroll:true})
  target?.scrollIntoView({block:'nearest',inline:'nearest'})
 }
 function key(e){
  if(!visible())return false
  const k=e.code
  if(k==='Tab'){
   const options=Array.from((pagesOpen&&homeKit()?drawer:root).querySelectorAll('button:enabled,summary')).filter(Paper.reachable)
   const n=options.indexOf(document.activeElement)
   e.preventDefault();options[(n+(e.shiftKey?-1:1)+options.length)%options.length]?.focus()
   return true
  }
  if(k.startsWith('Arrow')){
   e.preventDefault();step(Number(k==='ArrowRight')-Number(k==='ArrowLeft'),Number(k==='ArrowDown')-Number(k==='ArrowUp'));return true
  }
  if(k==='Enter'||k==='Space'){
   if(!e.repeat&&root.contains(document.activeElement))return true
   if(!e.repeat&&k==='Enter'&&bought&&!modal){close();TrailUI.depart()}
   else if(!e.repeat)toggle()
   e.preventDefault();return true
  }
  if(!e.repeat){
   if(pagesOpen&&homeKit()){
    if(k==='Escape'||k==='KeyB')showPages(false)
    else if(k==='KeyZ')drawer.querySelector('#kitUndoPage')?.click()
    e.preventDefault();return true
   }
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
  if(first(2)&&!pagesOpen)rotate()
  else if(first(3)&&!pagesOpen)toggle()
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
 return {visible,owns,key,pad,sync,cancel,inspect,inspecting,detailsText,brief,hideHint,sketch,get holdingPad(){return hold?.id===padMenu.id},note,highlight,dossier:()=>dossierBox?.isConnected&&visible()?dossierBox:null}
})()
