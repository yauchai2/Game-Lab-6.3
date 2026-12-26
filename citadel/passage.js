'use strict'
// Rewards are projections over the same ground and camera as the fight.
// Merely inspecting a drop must never allocate an item, roll loot or save.
window.TrailUI=(()=>{
 const field=node('section',document.body,null,'finds')
 field.id='finds';field.hidden=true;field.ariaLabel='戰利品，四選一'
 const sent=node('div',field,null,'sentReceipt')
 sent.hidden=true;sent.role='status'
 let stamped=null,stampEnd=0
 const row=node('div',field,null,'groundDrops')
 const read=node('div',field,null,'pickInfo')
 read.setAttribute('aria-live','polite')
 const gearBag=button(field,'',()=>pack(index),'fieldBag','bag')
 gearBag.ariaLabel=gearBag.title='整理背包（B）'
 const actions=node('div',field,null,'findActions')
 const back=button(actions,'',()=>{undo();sync()},'unpick','back')
 back.ariaLabel=back.title='復原上一步（Z）'
 const branches=node('div',field,null,'branches')
 const pathNote=node('small',branches.parentNode,null,'pathNote')
 pathNote.hidden=true;pathNote.role='status'
 let pathEnd=0
 // Use the same onward cue after a pickup, an early pairing or a pursuit choice.
 const onwardCue=keyboard=>usingPad?'RB 出發':touchMode()?'輕觸光點前進':keyboard
 const noteRoute=j=>{
  if(!prefs.tips)return
  const ahead=Landplay.forecast()
  pathNote.textContent=(ahead?ahead+' · ':'')+(usingPad||touchMode()?'':(j+1)+' · ')+(j?'精英出沒 · 偏向武器':'平穩路線 · 偏向寶石')
  pathNote.hidden=false;pathEnd=performance.now()+2300
 }
 const trace=button(field,'',()=>Road.discover(),'trackEvent')
 trace.title='看看發生了甚麼（F）';trace.id='meetOnTrail'
 let pinned=-1,compareAt=-1,weaponAt=-1
 let previous,signature='',plans=[],index=-1,packing=false,picking=false,hover=-1
 let landed=0,picked=0,cache='',oldHeading=null,lastEdit
 const inField=()=>!trial&&!lab&&!atHome()&&phase==='shop'&&!!report&&!FieldTools.playing
 const choosing=()=>inField()&&!bought&&offers.length===4&&Voyage.ready('market')
 const active=()=>choosing()&&!packing
 const plan=j=>{
  const r=packing&&offer===j&&storeItem?.id===offers[j]?storeItem.r:0
  const i={id:offers[j],x:0,y:0,skin:'',r,l:1,uid:-1}
  const rune=Weave.roll(j)
  if(rune?.grade)i.rune11={...rune}
  const host=isCut(i)?Adventure8.host(i.id):null
  const alt=host?null:Finds.socket(i)
  const original=host?null:FirstSteps.suggestion(i,true)
  const useArm=alt&&(!original||weaponAt===j)
  const link=useArm?null:original
  const q=host?null:useArm?alt.spot:link?.spot||planMove([i])?.q
  const quick=!host&&!q&&Techniques.enabled()?Finds.quick[i.id]:null
  const edit=!q&&!quick&&!host?Packing.plan(i):null
  const slot=!host&&!q?stash.indexOf(null):-1
  return {i,q,edit,link,host,slot,alt,arm:useArm?alt.plan:null,dual:!!(original&&alt),quick}
 }
 function effectOf(p){
  if(Resonance.completes(p))return Resonance.brief()
  if(p.quick)return p.quick
  if(p.arm)return p.arm.title+' · '+p.arm.tip
  if(p.link)return nameOf(p.link.skillItem)+'  '+p.link.description.split('，')[0]
  if(!p.q&&!p.host&&!p.edit)return p.slot>=0?'暫存中不會生效':'放不下，可改取素材'
  const q=p.q||p.edit&&{...p.i,...p.edit.q}
  if(q?.id==='W26'&&discipline().id==='longbow'){
   const bag=(p.edit?Packing.copyFor(p.edit):inventory).concat(q)
   const plan=Techniques.resolve(bag)
   if(plan.form==='pair')return '走射兩拍 · 移動時第三擊補射'
   if(plan.form==='moon')return '弦月生效中，雙弓暫不補射'
   if(plan.form==='edge')return '分叉生效中 · 移開分裂才可走射'
   if(handPiece(bag)?.id==='W19')return '貼著長弓，可用走射兩拍'
  }
  return Pouch.brief(p.i)
 }
 function compare(j){
  if(!active()||!plans[j])return
  Pouch.hideHint();compareAt=compareAt===j?-1:j
  show(j)
 }
 function swapMode(){
  if(index<0||!plans[index]?.dual)return
  Pouch.hideHint();weaponAt=weaponAt===index?-1:index
  plans=offers.map((_,j)=>plan(j));show(index);sound('socket')
 }
 function show(j,preview=false){
  if(!plans[j]||bought||packing)return
  if(index!==j)Practice.endPreview()
  const {i,q,link,host,slot,arm,dual,quick}=plans[j]
  index=j
  if(!preview)pinned=j
  Array.from(row.children).forEach((b,k)=>{
   b.setAttribute('aria-pressed',String(j===k))
   b.classList.toggle('comparing',compareAt===k)
  })
  read.replaceChildren()
  const title=button(read,'',take,'takeDrop')
  const name=node('b',title,nameOf(i))
  const verb=quick?'當場用':host?'鑲入'+nameOf(host):q?'拾取':plans[j].edit?.kept?'移位拾取':plans[j].edit?'查看排法':slot>=0?'暫存':'整理背包'
  title.ariaLabel=verb+' '+nameOf(i)
  node('span',title,verb)
  const current=plans[j],other=plans[compareAt]
  const line=effectOf(current)
  const alt=Pursuit.other(i.id),ret=Pursuit.returned()
  const art=previewPlan(current)
  textLine(read,line,'dropEffect')
  if(other&&other!==current)
   textLine(read,nameOf(other.i)+' · '+effectOf(other),'otherEffect')
  else if(other)textLine(read,usingPad?'左右比較 · B 收起':touchMode()?'點另一件比較':'指向另一件比較 · Esc 收起','otherEffect')
  else{
   if(current.edit){
    const moved=Packing.describe(current.edit)
    textLine(read,current.edit.kept?moved.split(' · 保留')[0]+(alt?' · 可追'+Pursuit.gearName(alt):''):moved,'rearrange')
   }else if(alt)textLine(read,'可追'+Pursuit.gearName(alt)+' · 下區再選','trailOffer')
   else if(ret?.slot===j)textLine(read,'已追回 · 四選一','trailOffer')
  }
  // The common improvement is earned for any pick. Keep the item-specific
  // effect on its own line and let a comparison or a fork take precedence.
  if(prefs.tips&&!other&&!current.edit&&!alt&&ret?.slot!==j&&!dual&&art&&wave<=4){
   const n=flourishRank()+1
   const base=art.result.form==='base'
   const action=n===1&&!base?art.result.title:n===2&&!base?'出手加快':n===3&&!base?'第三擊或蓄力強化':nextFlourish()
   if(action&&n<=3)textLine(read,(n===1&&base?'任選一件 → '+evolution[art.result.id][0]:'拾取後 · '+action),'lifetime gain18')
  }
  const tools=node('div',read,null,'lootTools')
  if(dual){
   const label=arm?'改貼技能':'改貼'+discipline().name
   const b=button(tools,(usingPad?'Y ':touchMode()?'':'R ')+label,swapMode)
   b.ariaPressed=String(!!arm);b.title=arm?'改為輔助技能':current.alt.plan.tip
  }
  if(art){
   const test=button(tools,(usingPad?'↑ ':touchMode()?'':'K ')+(art.common?'試普攻':'試招'),rehearse,'tryDrop')
   test.title=art.common?'預演任選一件後的普攻，不消耗物品':'預演一次，不會拾取或改動背包'
  }
  const compareButton=button(tools,(usingPad?'LT ':touchMode()?'':'X ')+(other?'收起比較':'比較'),()=>compare(other?compareAt:j))
  compareButton.ariaPressed=String(!!other);compareButton.title='右鍵釘住一件，指向另一件比較'

  name.style.setProperty('--gleam',light(i))
  frame()
 }
 function previewPlan(p){
  if(!Pursuit.enabled()||!p)return
  // Even boots and food advance the attack. Only offer a preview if a
  // legal take is possible and the projection is unambiguous.
  if(p.host){
   if(!skill(p.host))return
   const q={...p.host,cut:p.i.id,socket11:p.i.rune11}
   const bag=inventory.map(i=>i===p.host?q:i)
   return {q,bag,result:Techniques.resolve(bag)}
  }
  if(!p.q&&!p.edit){
   if(p.quick||p.slot>=0)return commonPreview(p.i,inventory)
   return
  }
  const q=p.q||{...p.i,...p.edit.q}
  const bag=(p.edit?Packing.copyFor(p.edit):inventory).concat(q)
  const result=Techniques.resolve(bag)
  if(!skill(q)&&!bag.some(o=>supports(q,o,bag))&&result.from!==q.uid&&result.hand!==q.uid)
   return commonPreview(q,bag,result)
  return {q,bag,result}
 }
 function commonPreview(q,bag,result=Techniques.resolve(bag)){
  if(flourishRank()>=11||run.lastPick===wave||result.form==='moon')return
  // This candidate deliberately has no skill id in the rehearsal. An
  // unplaced copy in the reserve cannot cast an active skill.
  return {q:support(q)||skill(q)?{id:'',uid:q.uid}:q,bag,result,common:true}
 }
 function rehearse(){
  if(!active()||index<0||modal)return
  const art=previewPlan(plans[index])
  if(!art)return
  Pouch.hideHint()
  if(Practice.tryDrop(art))return
  // No safe target placement. Keep the same controls, replace only the
  // one-line description with the trajectory already used in the pack.
  const cell=read.querySelector('.dropEffect')
  if(!cell)return
  cell.replaceChildren()
  const {q,bag,result}=art
  const spell=skill(q)?q:support(q)&&bag.find(g=>supports(q,g,bag))
  const shape=spell?null:{...flourishShape(result.id,Math.min(11,(run.flourish||0)+1),flourishRank()>=2),
   origin15:result.form==='edge'?result.id:null}
  Pouch.sketch(cell,shape,spell?stats(spell,bag):null)
  cell.querySelector('svg')?.classList.remove('playing')
  const intent=Vanguard.caption(Vanguard.kind())
  if(intent)node('span',cell,intent)
 }
 const light=i=>['#fff7be','#a2eeff','#ffe170','#e6adff','#ffad58'][i.rune11?.grade||0]
 function reset(){
  Practice.endPreview()
  index=hover=pinned=compareAt=weaponAt=-1;read.replaceChildren()
  for(const b of row.children){b.setAttribute('aria-pressed','false');b.classList.remove('comparing')}
  if(plans.some(p=>p.dual&&p.arm)&&!bought)plans=offers.map((_,j)=>plan(j))
 }
 function spawn(){
  reset();row.replaceChildren();landed=performance.now();cache=''
  plans=offers.map((id,j)=>{
   const p=plan(j)
   const b=button(row,'',null,'fieldDrop')
   b.ariaLabel=db[id].name+'，第 '+(j+1)+' 件'
   if(Pursuit.other(id)||Pursuit.returned()?.slot===j){
    b.classList.add('trace16')
    b.ariaLabel+=Pursuit.other(id)?'，可追'+Pursuit.gearName(Pursuit.other(id)):'，追擊保留'
   }
   b.dataset.loot=j;b.setAttribute('aria-pressed','false')
   b.style.setProperty('--gleam',light(p.i))
   b.style.setProperty('--step',j+'')
   node('i',b)
   ItemStage.preview(b,id)
   const preview=()=>{show(j,true);if(compareAt<0)Pouch.inspect(b,plans[j].i,'本趟有效',plans[j])}
   b.onfocus=()=>{if(Pouch.inspecting(b)&&active())preview()}
   b.onblur=Pouch.hideHint
   // A landing animation can pass under a stationary cursor. Only a
   // deliberate motion may supersede the player's keyboard or pad focus.
   b.onpointerleave=e=>{
    if(e.pointerType!=='mouse'||hover!==j)return
    Pouch.hideHint()
    hover=-1
    if(pinned>=0&&pinned!==index)show(pinned)
   }
   b.oncontextmenu=e=>{
    e.preventDefault();e.stopPropagation()
    if(e.pointerType==='touch'||contact)return
    const blocked=!p.q&&!p.edit&&!p.host&&!p.quick&&p.slot<0
    if(Techniques.enabled()&&!blocked&&compareAt!==j)compare(j)
    else{show(j);pack(j)}
   }
   // Take a snapshot before focus. A hover or keyboard focus before the
   // first press must not spend the choice on either a touch screen or a mouse.
   let confirmed=false,contact=null,studied=false
   b.onpointerdown=e=>{
    confirmed=e.button===0&&pinned===j;studied=false
    if(e.pointerType!=='touch'||!e.isPrimary||!active())return
    contact=e
    // Inspect in place. Releasing a long press, even on a pinned item,
    // must never spend a reward or send the gesture into the bag.
    Pouch.inspect(b,plans[j].i,'本趟有效',plans[j],()=>{
     if(contact!==e||!active())return false
     confirmed=false;studied=true;show(j,true)
     return true
    })
   }
   b.onpointermove=e=>{
    if(e.pointerType==='mouse'&&active()&&hover!==j){
     hover=j;preview()
    }
    if(contact&&Math.hypot(e.clientX-contact.clientX,e.clientY-contact.clientY)>12){
     contact=null;confirmed=false;studied=true;Pouch.hideHint()
    }
   }
   b.onpointerup=()=>{contact=null}
   b.onpointercancel=()=>{contact=null;confirmed=false;Pouch.hideHint()}
   b.onclick=e=>{
    if((studied&&e.detail)||picking||!active())return
    if(e.detail?confirmed&&index===j:pinned===j)take()
    else show(j)
    confirmed=false
   }
   return p
  })
  gearBag.hidden=false
 }
 function pack(j=-1){
  if(!inField()||modal||picking)return
  Practice.endPreview();packing=true
  if(!bought&&j>=0&&offers[j])chooseShop(j)
  else resetChoice()
  bagOpen=true;sound('bag');renderUI()
 }
 function reopen(){
  if(modal||!inField())return
  packing=false;signature='';resetChoice()
  bagOpen=!bought;renderUI();paintField()
 }
 function take(){
  if(!active()||previous!==report||modal||picking||index<0)return
  Practice.endPreview()
  const p=plan(index)
  if(offers[index]!==plans[index]?.i.id)return
  if(p.edit?!p.edit.kept:!p.q&&!p.host&&!p.quick&&p.slot<0)return pack(index)
  const b=row.children[index],where=b.getBoundingClientRect()
  picking=true
  try{
   chooseShop(index)
   // One press is enough only for an announced, lossless shift. If the
   // fit changed since preview, show the bag instead of changing a link.
   const edit=p.edit&&Packing.plan(storeItem)
   const safe=edit?.kept&&JSON.stringify(edit.move)===JSON.stringify(plans[index].edit?.move)
   const ok=p.edit?safe&&Packing.commit(storeItem,edit)
    :p.quick?Finds.takeQuick(storeItem):p.host?socketGem(storeItem,p.host):commitPlacement(storeItem,p.q,p.slot)
   if(!ok){packing=true;renderUI();return}
   if(prefs.motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    const fly=ItemStage.copy(b,p.i.id)
    const end=position(.82)
    Object.assign(fly.style,{left:where.x+'px',top:where.y+'px',width:where.width+'px',height:where.height+'px'})
    const jump=fly.animate([{transform:'scale(.83)'},{transform:'translateY(-21px) scale(1.09)',offset:.31},
     {transform:'translate('+(end.x-where.left-where.width/2)+'px,'+(end.y-where.top-where.height/2)+'px) scale(.11)',opacity:0}],
     {duration:390,easing:'ease-in-out'})
    jump.onfinish=jump.oncancel=()=>fly.remove()
   }
   sound('gateLift')
   bagOpen=false;resetChoice();clearActions()
   $('toast').hidden=true
   if(Resonance.ready()&&Schools.info().slice(2).includes(p.i.id))say(Resonance.brief())
   else if(p.quick)say(p.quick)
   else if(!p.edit&&p.slot>=0)say('暫存 · '+nameOf(p.i))
   else if(p.arm)say(p.arm.tip)
  }finally{picking=false;renderUI()}
 }
 function position(height=0){
  const p=Wander.avatar(height),w=$('field').getBoundingClientRect()
  return {x:w.left+p.x*w.width/1200,y:w.top+p.y*w.height/676}
 }
 // Sample the projected feet, never the tip of a hovering model. Freeze the
 // chosen bank until the next deal or viewport change, including while reading.
 let bank
 function bankSeat(x,y,step,w,h){
  const rect=$('field').getBoundingClientRect()
  const key=[landed,w,h,rect.width,rect.height,world3D.units].join('/')
  if(bank?.key===key)return bank.x
  const wet=(px,py)=>{
   const p=world3D.unproject((px-rect.left)*1200/rect.width,(py-rect.top)*676/rect.height)
   const n=Atlas.index(p.x,p.z),s=terrain.samples
   return pondAt(toGame(p))>=0||s.water[n]<.18&&s.deck[n]<-80
  }
  let best=x,cost=Infinity,mat=false
  const limit=step*2+5
  for(const shift of [0,1,-1,2,-2,3,-3,4,-4,5,-5]){
   const cx=bound(x+shift*step*.48,limit,w-limit)
   let damp=0
   for(const i of [-1.5,-.5,.5,1.5]){
    const py=y+step*(Math.abs(i)>1?.22:.41)
    for(const dx of [-.26,0,.26])if(wet(cx+step*(i+dx),py))damp++
   }
   const score=damp+Math.abs(cx-x)/w
   if(score<cost){best=cx;cost=score;mat=damp>0}
   if(!damp)break
  }
  row.classList.toggle('onCloth',mat)
  bank={key,x:Math.round(best)}
  return bank.x
 }
 function receipt(now){
  if(report?.stamp18&&report!==stamped&&!bought){
   stamped=report;stampEnd=now+1860
   const {c,stop}=report.stamp18
   sent.replaceChildren()
   if(!Postroad.layouts[c]?.[stop])return
   const seal=Seals.badge(sent,c,true)
   seal.removeAttribute('title');seal.setAttribute('aria-hidden','true')
   node('span',sent,'已寄出')
   sent.ariaLabel=Postroad.layouts[c][stop][3]+' · 已寄出'
   sent.hidden=false
  }
  if(sent.hidden)return
  if(now>=stampEnd||bought||Practice.playing||report!==stamped){sent.hidden=true;return}
  const v=position(2.85)
  sent.style.left=bound(v.x,66,innerWidth-66)+'px'
  sent.style.top=bound(v.y-57,25,innerHeight*.36)+'px'
 }
 function frame(){
  if(field.hidden)return
  const now=performance.now()
  receipt(now)
  if(bought){
   if(!pathNote.hidden&&(now>pathEnd||Practice.playing))pathNote.hidden=true
   actions.hidden=now-picked>3700||!historyStack.length
   gearBag.hidden=now-picked>3700
   return
  }
  if(!world3D?.units)return
  for(const b of row.children)b.querySelector("canvas")?.pose(now,b.getAttribute("aria-pressed")==="true")
  const w=innerWidth,h=innerHeight
  const step=Math.min(w*.226,h*(h<510?.174:.198),128)
  const center=position()
  const startX=bound(Math.round(center.x),step*2+3,w-step*2-3)
  // Keep the flight and the floor label clear of the avatar and safe edge.
  // A hover must not move the item out from under the pointer.
  const gap=h<510?Math.max(145,read.offsetHeight+10):w<630?Math.max(157,read.offsetHeight+41):h<680?166:195
  const y=bound(Math.round(center.y+Math.min(step*.92,h*.152)),h*.34,h-gap-step*.56)
  const x=bankSeat(startX,y,step,w,h)
  const k=[x,y,step].join()
  if(cache!==k){
   cache=k;field.style.setProperty('--foot-x',x+'px');field.style.setProperty('--foot-y',y+'px')
   field.style.setProperty('--span',step+'px')
  }
  if(index===-1&&!read.hasChildNodes()&&now-landed>420){
   const first=prefs.tips&&wave===2&&!profile.completed
   if(!first&&Pursuit.invite()){
    textLine(read,prefs.tips?'取一件 · 足印可追':'選一件','takeOne')
    return
   }
   textLine(read,first?
    usingPad?'方向鍵選擇 · A 拾取':touchMode()?'點選預覽 · 再點拾取':'1–4 預覽 · Enter 拾取':'選一件','takeOne')
   if(first)textLine(read,'本趟使用 · 首領有機會掉落永久收藏','lifetime')
   else if(Pursuit.returned())textLine(read,'保留'+Pursuit.gearName(Pursuit.returned().item.id)+' · 另抽三件','trailOffer')
   else if(!prefs.minimal&&Chronicle.note(report,true))textLine(read,Chronicle.note(report,true),'lifetime')
   else if(nextFlourish()&&(!prefs.minimal||wave<=4))textLine(read,nextFlourish(),'lifetime')
  }
 }
 function onward(){
  if(!inField()||!bought)return null
  const p=toMetres(hero),dest=destination()
  walkmap.way.find(dest.x,dest.z)
  const q=walkmap.way.steer(p.x,p.z,4)
  const mag=Math.max(.001,Math.hypot(q.x-p.x,q.z-p.z))
  const dz=(q.z-p.z)/mag,dx=(q.x-p.x)/mag
  const r=Math.min(mag*.68,2.65)
  return {x:p.x+dx*r,z:p.z+dz*r,h:.25,mode:'road',origin:p,point:q,waiting:true}
 }
 // Resume only a safe, uninterrupted stretch. Never steal an attack or a
 // manual detour. Pressing any direction ends auto-walk in moveHero.
 function safeRoad(){
  return phase==='fight'&&!lab&&!trial&&!clearing&&!modal&&!drag&&!leg.active&&!leg.danger&&
   !currentDetour()&&!mobs.some(m=>m.hp>0&&!m.crystal)&&!landings.length&&!hazards.length&&!droplets.length
 }
 function resume(p){
  if(p&&TrailSigns.tap(p))return true
  if(!safeRoad()||p&&!Waywind.hit(p))return false
  leg.follow=true
  return true
 }
 function depart(){
  start()
  if(phase==='fight'&&!currentDetour())leg.follow=true
 }
 function walkTap(p){
  if(!atCamp()||atHome()||modal||lab||trial)return false
  if(TrailSigns.tap(p))return true
  if(Wander.onHero(p)){showBag(true);return true}
  if(Practice.tap(p))return true
  if(bought&&Waywind.hit(p)){depart();return true}
  return false
 }
 function sync(){
  if(picking)return
  if(previous!==report||!inField()){
   previous=report;packing=false;signature='';picked=0;oldHeading=null;lastEdit=undefined
  }
  field.hidden=!inField()||!!modal||packing||!!bought&&bagOpen||!bought&&!choosing()
  if(field.hidden)return
  field.classList.toggle('taken',!!bought)
  row.hidden=read.hidden=!!bought;actions.hidden=!bought;gearBag.hidden=false
  branches.hidden=!bought
  const meeting=bought?-1:Road.event()
  trace.hidden=meeting<0
  if(meeting>=0){
   const [label,,img]=Road.events[meeting]
   trace.replaceChildren();icon(trace,img).alt='';node('span',trace,label)
  }
  if(!bought){
   oldHeading=null
   pathNote.hidden=true
   const k=offers.join()+marketRoll+JSON.stringify(owned())
   if(signature!==k){signature=k;spawn()}
   else if(index>=0)show(index,index!==pinned)
   for(const [j,b] of Array.from(row.children).entries())b.classList.toggle('pinned',run.lock===j)
  }else{
   signature=''
   // Give touch players a full undo window on handoff, reload or a new
   // edit. Repainting the same state must still let the controls fade.
   const edit=historyStack.at(-1)
   if(oldHeading!==report||lastEdit!==edit){picked=performance.now();lastEdit=edit}
   // A hidden, still-focused accept button consumes the very next Enter
   // in Chromium. Return control to the world as soon as the item lands.
   if(row.childElementCount){row.replaceChildren();reset();plans=[]}
   if(oldHeading!==report){
    oldHeading=report;branches.replaceChildren();pathNote.hidden=true
    if(prefs.tips&&wave<=3&&!profile.completed){
     const paired=inventory.some(s=>support(s)&&inventory.some(g=>supports(s,g)))
     pathNote.textContent=wave===3&&profile.clears===2?
      (usingPad?'Y 背包':touchMode()?'點自己':'B 背包')+' · 相鄰物品可試合成':
      paired&&profile.clears===1?'寶石相鄰生效 · '+onwardCue('Enter 沿路走'):onwardCue('WASD 移動 · Enter 沿路走')
     pathNote.hidden=false;pathEnd=performance.now()+4200
    }
    if(Pursuit.ticket()){
     const id=Pursuit.held().id,name=Pursuit.gearName(id)
     const note=(go,first=false)=>{
      if(!prefs.tips)return
      const leave=onwardCue('Enter 出發')
      pathNote.textContent=first?'追上牠，下區再選'+name+' · 仍取一件':go?
       (Pursuit.ticket().mode==='duel'?Scout.hint(id):'保留'+name+'，另抽三件')+' · '+leave:'正路照常抽四件 · '+leave
      pathNote.hidden=false;pathEnd=performance.now()+(first?5100:3400)
     }
     for(const j of [0,1]){
      const text=j?'追'+name:'正路'
      const b=button(branches,(usingPad||touchMode()?'':(j+1)+' ')+text,()=>{
       if(Pursuit.choose(!!j)){note(j);sync()}
      },'pursuitPath')
      b.ariaLabel=text;b.setAttribute('aria-keyshortcuts',String(j+1))
      b.onpointerenter=e=>{if(e.pointerType==='mouse')note(j)}
      b.onfocus=()=>{if(Pouch.inspecting(b))note(j)}
     }
     note(Pursuit.ticket().go,!Pursuit.ticket().go)
    }else if(Adventure8.routes()){
     for(const [j,name] of Adventure8.names[journey.chapter].entries()){
      const b=button(branches,name,()=>{Adventure8.select(j);noteRoute(j)})
      const route=j?'險路，精英出沒，偏向武器':'平穩路線，偏向寶石'
      b.ariaLabel=name+'，'+route
      b.setAttribute('aria-keyshortcuts',String(j+1))
      b.onpointerenter=e=>{if(e.pointerType==='mouse')noteRoute(j)}
      b.onfocus=()=>{if(Pouch.inspecting(b))noteRoute(j)}
      const shape=j?'M4 20l5-5m-3-4 7 7M9 12l8-9h4v4l-9 8M3 18l3 3':'M6 5h12l4 6-10 10L2 11zM2 11h20M10 5l-2 6 4 10 4-10-2-6'
      b.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+shape+'"/></svg>')
     }
    }
   }
   Array.from(branches.children).forEach((b,k)=>b.setAttribute('aria-pressed',String(k===Number(Pursuit.ticket()?.go??(run.fork===1)))))
  }
  frame()
 }
 function focusDrop(j){
  const b=row.children[j],p=plans[j]
  if(!b||!p)return
  hover=-1
  // Escape closes the preview without moving focus. The same digit
  // should open it again even when the browser fires no new focus event.
  if(document.activeElement===b&&compareAt<0)Pouch.inspect(b,p.i,'本趟有效',p)
  else b.focus({preventScroll:true})
  show(j)
 }
 function shift(step){
  focusDrop(index<0?(step>0?0:3):(index+step+4)%4)
 }
 function key(e){
  if(TrailSigns.key(e))return true
  if(modal||!inField())return false
  const k=e.code
  if(bought&&!bagOpen&&k==='Enter'){
   e.preventDefault()
   if(!e.repeat)depart()
   return true
  }
  // Give movement keys back to the player immediately. Left/right only
  // select a fork if its controls have keyboard focus.
  const forkKey=['Digit1','Digit2'].includes(k)||branches.contains(document.activeElement)&&['ArrowLeft','ArrowRight'].includes(k)
  if(bought&&!bagOpen&&(Pursuit.ticket()||Adventure8.routes())&&forkKey){
   e.preventDefault()
   if(!e.repeat){
    const b=branches.children[Number(k==='Digit2'||k==='ArrowRight')]
    if(k.startsWith('Arrow'))b?.focus({preventScroll:true})
    b?.click()
   }
   return true
  }
  if(bought&&!bagOpen&&k==='KeyZ'&&!e.repeat){e.preventDefault();undo();return true}
  if(!active())return false
  if(['Tab','KeyC','KeyN','KeyI','KeyV'].includes(k))return false
  if((k==='Enter'||k==='Space')&&[gearBag,trace].includes(document.activeElement)){
   e.preventDefault();if(!e.repeat)document.activeElement.click();return true
  }
  e.preventDefault()
  if(e.repeat)return true
  if(/^Digit[1-4]$/.test(k)){
   focusDrop(+k.at(-1)-1)
  }
  else if(k==='ArrowLeft'||k==='KeyA')shift(-1)
  else if(k==='ArrowRight'||k==='KeyD')shift(1)
  else if(k==='Enter'||k==='Space')index>=0?take():shift(1)
  else if(k==='KeyK')rehearse()
  else if(k==='KeyR')swapMode()
  else if(k==='KeyX')compare(compareAt>=0?compareAt:index)
  else if(k==='KeyB')pack(index)
  else if(k==='KeyM')openModal('atlas')
  else if(k==='KeyF'&&Road.event()>=0)Road.discover()
  else if(k==='KeyH')e.shiftKey?Road.menu():openModal('guide')
  else if(k==='KeyT')openModal('stats')
  else if(k==='KeyZ')undo()
  else if(k==='KeyP')openModal('returnTrip')
  else if(k==='Escape'){
   Pouch.hideHint()
   if(compareAt>=0){compareAt=-1;show(index)}
   else index>=0?reset():TravelMenu.open()
  }
  return true
 }
 function pad(first){
  if(TrailSigns.walking()&&!modal&&(first(14)||first(15)))return TrailSigns.pick(!!first(15))
  if(atCamp()&&!modal&&Techniques.enabled()&&(atHome()||bought)){
   if(first(12)&&Practice.demo())return true
   if(first(6)&&Practice.playing){Practice.swap();return true}
  }
  if(inField()&&bought&&!bagOpen&&!modal){
   if(first(1)&&historyStack.length){undo();return true}
   if((Pursuit.ticket()||Adventure8.routes())&&(first(14)||first(15))){
    branches.children[Number(first(15))]?.click();return true
   }
  }
  if(!active()||modal)return false
  if(first(1)){
   if(compareAt>=0){compareAt=-1;show(index)}
   else index>=0?reset():TravelMenu.open()
  }
  else if(first(0))index>=0?take():shift(1)
  else if(first(12))rehearse()
  else if(first(6))compare(compareAt>=0?compareAt:index)
  else if(first(3)&&plans[index]?.dual)swapMode()
  else if(first(2)||first(3))pack(index)
  else if(first(5)&&Road.event()>=0)Road.discover()
  else if(first(14)||first(15))shift(first(14)?-1:1)
  else if(first(9))TravelMenu.open()
  return true
 }
 return {active,frame,sync,walkTap,safeRoad,resume,depart,reopen,onward,pack,key,pad,plan,get packing(){return packing}}
})()
