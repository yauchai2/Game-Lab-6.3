'use strict'
// Teach by doing, not by elapsed account time. Resolve one cue at a time.
// Input flags only advance on a completed action and persist with the party.
const FirstSteps=(()=>{
 const flags={walk:1,sprint:2,attack:4,spell:8,roll:16,burst:32,join:64,loot:128,guard:256,forge:512}
 const mark=k=>{
  if(!lab&&!trial&&profile.clears<8)profile.lessonBits=(profile.lessonBits||0)|flags[k]
 }
 const done=k=>!!(profile.lessonBits&flags[k])
 const enabled=()=>prefs.tips&&!lab&&!trial&&profile.clears<8
 const opening=()=>!lab&&!trial&&profile.clears===0&&wave===1
 const controls=(desktop,touch,pad)=>usingPad?pad:touchMode()?touch:desktop
 const el=$('lesson')
 let last='',since=0,seen=0,cityAt=0,chapter=null,quiet=0,roadAt=null
 let resumedUntil=0,chainSlot=-1,discovery=0,gateCue=0
 let progress=0,bestDistance=Infinity,lastSite=-1,targetButton=null,lessonEnd=0
 function guideButton(cue){
  const k={attack:'KeyJ',guard:'KeyL',roll:'Space',charge:'KeyK'}[cue]
  const next=k&&touchMode()&&!usingPad?$('fightButtons').querySelector('[data-key="'+k+'"]'):
   cue==='chain'?$('spells').querySelector('[data-number="'+chainSlot+'"]'):cue==='spell'?$('spells').querySelector('[data-number="'+skillSlot+'"]'):cue==='burst'&&touchMode()?$('head'):null
  if(targetButton===next)return
  targetButton?.classList.remove('teaching')
  targetButton=next
  if(next&&!next.hidden)next.classList.add('teaching')
 }
 function arrowHint(here,there){
  const x=there.x-here.x,z=there.z-here.z,d=Math.hypot(x,z)
  if(d<.1)return 'WASD'
  return [Math.abs(z)/d>.38?(z<0?'W':'S'):'',Math.abs(x)/d>.38?(x<0?'A':'D'):''].filter(Boolean).join(' + ')
 }
 function show(cue,key,copy){
  ;[cue,key,copy]=Wander.guide(cue,key,copy)
  const all=cue+'|'+key+'|'+copy
  if(all===last&&!el.hidden){
   if(targetButton&&!targetButton.isConnected)guideButton(cue)
   return
  }
  if(!cue){
   if(!last)return
   guideButton()
   if(!el.hidden){
    if(prefs.motion)el.animate([{opacity:1},{opacity:0}],{duration:180,fill:'forwards'}).onfinish=()=>{if(!last)el.hidden=true}
    else el.hidden=true
   }
   last=''
   return
  }
  if(!el.hidden&&last&&elapsed-since<1.42&&el.dataset.cue!=='approach'&&cue!=='roll'&&cue!=='rush15'&&cue!=='break15'&&cue!=='burst'&&cue!=='spring'&&cue!=='chain'&&cue!=='escape')return
  guideButton(cue)
  last=all;since=elapsed;el.hidden=false;el.dataset.cue=cue
  for(const animation of el.getAnimations())animation.cancel()
  el.replaceChildren()
  if(key)node('kbd',el,key)
  node('span',el,copy)
  if(prefs.motion)el.animate([{opacity:0,translate:'0 6px'},{opacity:1,translate:'0 0'}],{duration:244})
 }
 function hide(){
  guideButton()
  last='';el.hidden=true
  for(const a of el.getAnimations())a.cancel()
 }
 function resume(){
  resumedUntil=!home&&prep()&&enabled()?elapsed+12:0
 }
 function start(){
  resumedUntil=0
  chapter=journey
  seen=0;quiet=0;cityAt=0;discovery=gateCue=0;roadAt=null;progress=elapsed;bestDistance=Infinity;lastSite=-1;lessonEnd=0
  hide()
 }
 // The opening scout stops within reach. The player can take a first swing
 // without reading under attack, or simply run past to meet the full patrol.
 function inviting(m){
  return m.greeter&&Dungeons.opening()&&!leg.active&&!stageStats.damage&&
   Math.hypot(hero.x/METRE-leg.start.x,hero.y/METRE-leg.start.z)<6.3
 }
 function route(){
  if(!leg.guide||leg.active&&!leg.guide.site||leg.danger||clearing||landings.length||
     mobs.some(m=>m.hp>0&&!m.crystal&&dist(m,hero)<593))return null
  const p=toMetres(hero),q=leg.guide
  const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz)
  if(d<.82)return null
  return {mode:'road',origin:p,point:q,route:q.route,site:q.site,waiting:elapsed-quiet>2.3||elapsed-progress>5}
 }
 function city(p){
  if(TownLife.exploring()||prefs.minimal&&Town.atCounter){show();return null}
  if(!cityAt)cityAt=elapsed||.001
  const t=elapsed-cityAt
  if(prefs.minimal){
   const gate=Town.guide()
   const wait=gate.waiting&&t>2.12
   if(pausedJourney&&t<3.4)show('return',controls('Enter','敲鐘','RB'),'繼續旅程')
   else if(!pausedJourney&&t<6.5&&profile.completed&&Spring.ready()&&profile.vault?.length===1&&!profile.vault[0].plus&&
    Math.hypot(p.x-CityMap.spawn.x,p.z-CityMap.spawn.z)<1.45){
    if(t>.67)show('spring',controls('I','點噴泉','A'),'強化裝備')
    else show()
    return {point:CityMap.source,origin:p,mode:'spring',waiting:true}
   }else if(!pausedJourney&&profile.completed&&!(profile.completed&1<<journey.chapter)&&
     t>=6.5&&t<9.7&&Math.hypot(p.x-CityMap.spawn.x,p.z-CityMap.spawn.z)<1.45){
    show('bell',controls('Enter','敲鐘','RB'),'前往'+terrain.book.name)
   }else if(!pausedJourney&&gate.mode==='gate'&&profile.pity?.[journey.chapter+'.'+Dungeons.size()]===2){
    show('guarantee',controls('Enter','敲鐘','RB'),'下次通關有收藏')
   }else if(!profile.clears&&gate.mode==='gate'&&!profile.rangBell){
    gateCue||=elapsed
    if(elapsed-gateCue<2.2)show('bell',controls('Enter','','RB'),touchMode()?'輕觸鐘鈴':'啟程')
    else show()
   }else if(!profile.clears&&gate.mode==='town'&&wait&&!Town.tracking&&!Practice.playing){
    discovery||=elapsed
    const since=elapsed-discovery
    const depart='前往'+terrain.book.name
    // Show one action at a time. Give the player a destination before
    // describing menus, and leave the plaza quiet while they explore.
    if(since<3.68||since>18&&since<21)
     show('discover',controls('Enter','','RB'),controls(depart,'輕觸光點帶路',depart))
    else if(!profile.knowsBag&&since>5.1&&since<7.55)show('discover',controls('B','','Y'),controls('背包','點自己開背包','背包'))
    else if(since>9&&since<11.55)show('discover',controls('Esc','','☰'),controls('選單','長按自己開選單','選單'))
    else show()
   }else show()
   gate.waiting=wait
   return gate
  }
  if(pausedJourney){
   show('return',controls('Enter','續程','RB'),'繼續'+Atlas.chapters[pausedJourney.journey.chapter].name+'　'+Dungeons.label(pausedJourney.wave,pausedJourney))
   return null
  }
  if(t<11&&Spring.ready()&&profile.vault?.length&&!profile.vault.some(i=>i.plus)){
   show('spring',controls('I','廣場噴泉','選單'),'強化帶回來的裝備')
   const f=CityMap.source
   return {point:f,origin:p,mode:'spring',waiting:true}
  }
  if(t<17&&profile.completed&&!(profile.completed&1<<journey.chapter)){
   show('depart',controls('Enter','敲鐘','RB'),'前往'+terrain.book.name)
   return null
  }
  if(profile.clears!==0){show();return null}
  const atGate=t>6.2||done('walk')
  if(Math.hypot(p.x-CityMap.spawn.x,p.z-CityMap.spawn.z)>.55)mark('walk')
  if(!atGate)show('walk',controls('WASD','點地面','左搖桿'),'循著光點走')
  else if(t<12||!done('walk')&&(t-12)%15>10)show('depart',controls('Enter','啟程','RB'),'前往'+terrain.book.name)
  else show()
  if(!atGate)return Town.guide()
  return null
 }
 function roadLesson(step){
  const q=leg.guide
  if(!q||landings.length||leg.danger){show();return}
  const p=toMetres(hero),site=q.site?.i??-1
  if(lastSite!==site||bestDistance>q.meters){
   lastSite=site;bestDistance=q.meters;progress=elapsed
  }
  const stuck=Math.max(elapsed-quiet,elapsed-progress)
  const name=q.site?waymarks[q.site.kind]:destination().name
  const go=controls(arrowHint(p,q),'左側滑動','左搖桿')
  if(!profile.completed&&wave===Dungeons.size()&&elapsedFight<2.3&&flourishRank()>=3)
   show('mastery',controls('按住左鍵','按住攻擊','按住 X'),'第三擊 · '+flourishShape(discipline().id,flourishRank(),true).key)
  else if(prefs.tips&&!profile.completed&&wave===3&&flourishRank()===2&&elapsedFight<2.4&&hero.steps15?.plan.form==='base')
   show('mastery',controls('按住左鍵','按住攻擊','按住 X'),flourishShape(discipline().id,2,false).key)
  else if(!profile.completed&&wave===Dungeons.size()&&elapsedFight<4.7)
   show('prize','','首領掉落的收藏可帶回城')
  else if(opening()&&elapsedFight<2.1&&!leg.scouted&&prefs.minimal)show('arrival',terrain.book.name,commissions[journey.chapter][0])
  else if(stuck>2.5&&!leg.follow&&(leg.scouted||wave>1)){
   // Wait for an actual pause before offering help. Retain the destination
   // until the player moves or an enemy appears. No timeout or forced travel.
   const lost=stuck>8&&elapsed-quiet>5
   const command=lost?controls('按住 '+go,'沿光點滑動','沿光點前進'):go
   if(prefs.minimal){
    if(lost&&(stuck-8)%17<2.6){
     if(TrailUI.safeRoad()&&!usingPad)show('discover',controls('Enter','',''),touchMode()?'輕觸光點帶路':'沿路走')
     else show('discover',go,'沿光點走')
    }
    else show()
    return
   }
   show('road',command,lost?'往'+name+'　'+q.meters+' m':'沿光點前往'+name)
  }else if(!done('sprint')&&step>1.1&&profile.clears<2)show('run',controls('按住空白鍵','搖桿推到底','按住 A'),controls('翻滾後向前跑','加速','翻滾後向前跑'))
  else show()
 }
 function combat(){
  const foes=mobs.filter(m=>m.hp>0&&!m.crystal)
  const closest=foes.reduce((n,m)=>Math.min(n,dist(m,hero)),Infinity)
  const h=hero
  const step=Math.hypot(hero.x/METRE-leg.start.x,hero.y/METRE-leg.start.z)
  if(step>.87)mark('walk')
  if(closest<345&&!seen)seen=elapsed
  // Outrunning a distant scout should never strand the player without a route.
  const busy=closest<593||leg.danger
  if(!roadAt||dist(hero,roadAt)>.26*METRE||busy){roadAt=loc(hero);quiet=elapsed}
  if(busy)progress=elapsed
  if(!leg.active&&!busy&&(profile.clears<=3||currentDetour())){roadLesson(step);return}
  const tutor=foes.find(m=>(m.chargeLesson||m.guardian15)&&m.charge&&!m.flow)
  if(tutor&&stageStats.gate?.rush<=2&&dist(h,tutor)<413){
   show('rush15','',tutor.charge.locked?'現在側移！':'實線一亮，往旁邊走')
   return
  }
  if(foes.some(m=>m.guardian15&&m.open15>elapsedFight+.3)&&!stageStats.gate?.breaks){
   show('break15',controls('按住 K','蓄力','蓄力'),'重擊破甲')
   return
  }
  // Travelling with a roll does not imply that the player knows boss timing.
  if(hazards.some(a=>exposed(h,a))||foes.some(m=>m.charge&&dist(m,h)<262)){
   if(h.dash<=0)show('roll',controls('空白鍵','翻滾','A'),'離開發亮範圍，再反擊')
   else show('escape',controls('WASD','移動','左搖桿'),'走出發亮範圍')
   return
  }
  if(profile.clears>=5){show();return}
  if(!done('attack')&&closest<332){
   const far=closest>133&&!['mage','ranger'].includes(job)&&!['buckler','stars'].includes(discipline().id)
   if(far&&prefs.minimal){
    // Give the scout time to come to us before asking for movement.
    if(!leg.active&&elapsed-seen<2.6&&foes.some(inviting))show()
    else show('approach',controls('WASD','左側滑動','左搖桿'),'靠近敵人')
    return
   }
   const k=elapsed-seen>5.8?(prefs.minimal?'J':'按住 J'):'左鍵'
   show('attack',controls(k,discipline().name,prefs.minimal?'X':'按住 X'),far?controls('走近一點，再按住連擊','靠近敵人再出招','右搖桿瞄準，靠近再攻擊'):controls(k==='左鍵'?'瞄準敵人，按住連擊':'面向敵人連擊','輕點瞄準近敵，按住連擊','右搖桿瞄準連擊'))
   return
  }
  const inRed=foes.some(m=>m.wind&&dist(m,h)<120||m.charge&&dist(m,h)<262)||hazards.some(a=>exposed(h,a))
  // A bee keeps its aim after the warning line fades. Only teach a block
  // for shots still travelling towards us. Rushes have a different cue.
  const shot=foes.some(m=>m.draw)||droplets.some(p=>{
   if(p.back||p.owner.hp<=0)return false
   const x=h.x-p.x,y=h.y-p.y,t=x*p.a.x+y*p.a.y
   return t>0&&t<=p.left&&Math.abs(x*p.a.y-y*p.a.x)<33
  })
  if(!done('roll')&&h.dash<=0&&(inRed||!shot&&leg.active&&closest<172&&stageStats.kills>=2)){
   lessonEnd=elapsed+1.28
   show('roll',controls('空白鍵','翻滾','A'),inRed?'閃開攻擊，按住接著跑':'翻滾避開敵人，按住接著跑');return
  }
  if(!done('guard')&&profile.clears>=2&&shot&&stageStats.parries===0&&!inRed){
   show('guard',controls('L','格擋','LT'),'面向飛彈，快碰到時按下反彈');return
  }
  if(elapsed<lessonEnd&&!done('roll')&&closest<225&&h.dash<=0)return
  const s=skills[skillSlot]||skills[0]
  // Show the second button while the four-second combo window is live.
  if(!stageStats.combos&&profile.clears>=2&&closest<320){
   chainSlot=skills.findIndex(t=>t.cd<=0&&related(t)?.weaveUntil>elapsedFight+.2)
   if(chainSlot>=0&&chainSlot<10){
    const next=skills[chainSlot]
    show('chain',controls(String((chainSlot+1)%10),'點亮起的技能',skillSlot===chainSlot?'RT':'切換技能後按 RT'),'接「'+nameOf(next.i)+'」觸發連招')
    return
   }
  }
  const practice=profile.clears===1&&s?.links.length&&s.casts===0&&done('join')
  if(s&&s.cd<=0&&closest<310&&done('attack')&&elapsed-seen>1.4&&(!done('spell')||practice)){
   const copy=practice?nameOf(s.i)+'　＋　'+db[s.links[0]].name:'施放「'+nameOf(s.i)+'」'
   show('spell',controls('右鍵','點技能鎖敵','RT'),copy);return
  }
  if(!done('burst')&&run.radiance===maxEnergy&&closest<(job==='ranger'?270:176)){
   show('burst',controls('R','點火焰','按下右搖桿'),'釋放「'+profession().finisher+'」');return
  }
  show()
 }
 function frame(w,place=null){
  const guiding=enabled()||place&&prefs.tips&&!lab&&!trial
  const valid=guiding&&!showingPanel()&&!modal&&(atCamp()||phase==='fight')&&!clearing
  if(Stride.effort>=.91)mark('sprint')
  let target=null
  if(valid){
   if(place&&!Town.destination)target=city(place)
   else if(place)hide()
   else if(atCamp()&&!home&&elapsed<resumedUntil){
    if(phase==='shop'&&!bought)show('resume',controls('B','戰利品','Y'),'先整備，再挑戰第 '+wave+' 區')
    else show('resume',controls('Enter','啟程','RB'),'從營地繼續第 '+wave+' 區')
   }else if(phase==='fight'&&chapter===journey){
    combat()
    if(prefs.minimal||profile.clears<=3||currentDetour())target=route()
   }else show()
  }else if(!el.hidden)hide()
  if(place&&(Town.tracking||Town.destination)&&!modal&&!showingPanel()){
   if(!el.hidden)hide()
   target=Town.postRoute()
  }
  if(prefs.tips&&prefs.minimal&&!modal&&!lab&&!trial&&!clearing&&!showingPanel()){
   if(place&&!target&&!Town.tracking&&!TownLife.exploring()&&!Town.atCounter)target=Town.guide()
   else if(!place&&phase==='fight'&&!target)target=route()
  }
  if(!place&&atCamp()&&!modal&&!lab&&!trial&&bought){target=TrailUI.onward();if(target)target.route=walkmap.way.path}
  Waywind.paint(w,target,frameStep)
 }
 // A preview never allocates an item or spends coins. The same placement
 // solver is used for an explicit one-tap purchase and the board's preview.
 const preparing=()=>enabled()&&profile.clears<=2&&phase==='shop'&&bagOpen&&!modal&&!!report
 let preview=null
 function suggestion(i,previewOnly=false){
  if((!previewOnly&&!preparing())||!i||!support(i))return null
  const placed=inside(i)
  let spot=placed?i:null
  let linked=placed&&inventory.find(g=>supports(i,g))
  if(!linked){
   const plan=planMove([i],'',true)
   if(!plan?.q)return null
   spot=plan.q
  }
  const base=inventory.filter(k=>k!==i),after=[...base,spot]
  const skillItem=linked||base.find(g=>skill(g)&&supports(spot,g,after))
  if(!skillItem)return null
  const now=stats(skillItem,base),next=stats(skillItem,after)
  let description=''
  if(next.p>now.p)description=now.p+' 枚 → '+next.p+' 枚，每枚約 '+Math.round(next.v)+' 傷害'
  else if(next.n>now.n)description='召喚 '+now.n+' → '+next.n+' 隻'
  else if(next.b>now.b)description='連鎖 '+now.b+' → '+next.b+' 次'
  else if(next.echo&&!now.echo)description='0.4 秒後再施放一次'
  else if(next.r>now.r)description='半徑 '+round(now.r/47)+' → '+round(next.r/47)+' 米'
  else if(next.t>now.t)description='持續 '+round(now.t)+' → '+round(next.t)+' 秒'
  else if(next.slow>now.slow)description='命中後減速 '+Math.round(next.slow*100)+'%'
  else if(next.v>now.v)description='威力 '+round(now.v)+' → '+round(next.v)+(next.c>now.c?'，冷卻 '+round(next.c)+' 秒':'')
  else if(next.c<now.c)description='冷卻 '+round(now.c)+' → '+round(next.c)+' 秒'
  if(!description)return null
  return {spot,skillItem,linked:!!linked,description}
 }
 function socket(){
  if(!preview||!preparing()||selected||storeItem||drag||bought||!offers.includes(preview.spot.id)||TableArrival.pending())return
  const {spot,skillItem}=preview
  const joint=edge(spot,skillItem)
  if(!joint||!fits(spot))return
  const p=cell(spot.x+.5,spot.y+.5)
  ui.save()
  rounded(ui,p.x-22,p.y-22,44,44,10,'#96efcf88')
  ui.strokeStyle='#008a7e';ui.lineWidth=2.2;ui.setLineDash([5,4])
  ui.beginPath();ui.roundRect(p.x-21,p.y-21,42,42,10);ui.stroke()
  ui.setLineDash([])
  ui.globalAlpha=.67
  drawSprite(ui,images[spot.id],p.x-18,p.y-18,36,36)
  ui.globalAlpha=1
  dot(ui,joint.x,joint.y,7,7,'#109e90')
  shine(ui,joint.x,joint.y,7,'#fffbe2')
  ui.restore()
 }
 const hasLink=()=>inventory.find(g=>skill(g)&&inventory.some(i=>supports(i,g)))
 function partnerOffer(){
  if(!preparing()||profile.clears!==2||bought||!materials.M02)return
  return offers.find((id,j)=>id[0]==='G'&&payable(j)<=gold&&vacancy({id,r:0})&&
   guildBonds.some(r=>inventory.some(i=>!i.mate&&r.key===pairKey(i.id,id))))
 }
 function hintShelf(){
  preview=null
  const open=preparing()&&!bought&&!selected&&!storeItem
  let id=open?partnerOffer():null
  if(open&&profile.clears===1&&!hasLink()){
   for(const [j,gem] of offers.entries()){
    if(gem[0]!=='S'||payable(j)>gold)continue
    preview=suggestion({id:gem,uid:-1,r:0,l:1})
    if(preview){id=gem;break}
   }
  }
  deals.forEach((b,j)=>b.classList.toggle('firstGem',!!id&&offers[j]===id))
 }
 // Let the player try a single, real recipe or choose a short detour.
 // Each recommendation is opt-in. No auto-spending or pin changes.
 function needRemedy(){
  return enabled()&&phase==='shop'&&!home&&Voyage.ready('craft')&&hero.hp<hero.max*.56&&
   !active('C01')&&materials.M03>=2&&!!vacancy({id:'C01',r:0})&&
   findCrafts(3).some(e=>e.rule.key==='brew'&&!e.reason)
 }
 function nextLesson(box){
  if(!enabled()||!bagOpen||phase!=='shop'||modal||!report||report.wave>7)return
  const k=report.wave
  const offer=(name,task)=>{
   const b=button(box,name,task,'trailTip lessonAction')
   b.id='tryLesson'
   return b
  }
  if(k>=3&&k!==4&&!currentDetour()&&needRemedy()){
   offer('露草 × 2　合成自動補血的紅莓藥水　›',()=>openBook(3,true))
   return
  }
  if(k===4){
   const item=run.haul?.find(q=>q.wave===k&&Relics.rare(q))
   if(item){
    const [name,benefit]=Relics.describe(item)[1]
    textLine(box,'稀有　'+name+'　'+benefit,'trailTip')
    $('openHaul')?.classList.add('firstAward')
   }
  }
  const site=terrain.shrines.find(a=>a.from===k&&!journey.used.includes(a.i))
  if(site&&(k===5||[1,7].includes(k)&&active('C07'))){
   const pinned=currentDetour()
   if(pinned&&pinned!==site)return
   const gain=site.kind==='trial'?'通關時多 2 點天賦':'用 1 把銅匙開寶箱'
   const label=pinned?'已指引至'+waymarks[site.kind]+'　取消':site.kind==='trial'?'支路　'+gain+'　›':'支路　'+gain+'　›'
   const b=offer(label,()=>{
    if(!bagOpen||modal||phase!=='shop'||drag||journey.used.includes(site.i))return
    journey.pin=journey.pin===site.i?null:site.i
    saveGame();sound(journey.pin==null?'tap':'path')
    renderRecap()
    $('tryLesson')?.focus({preventScroll:true})
   })
   b.setAttribute('aria-pressed',String(!!pinned))
   return
  }
  if(k===6&&!done('forge')&&Voyage.ready('craft')){
   const recipe=findCrafts(3).find(e=>e.rule.key==='infuse'&&!e.reason)
   if(!recipe)return
   offer('魔晶砂 × 3　強化技能 10%　›',()=>openBook(3,true))
  }
 }
 function recap(box){
  nextLesson(box)
  if(!preparing()||box.querySelector('.lessonAction'))return
  if(profile.clears===2){
   const bonus=run.haul?.find(q=>q.wave===report.wave&&q.stamp==='heart'&&inventory.some(i=>i.id===q.id&&!i.stamp))
   if(bonus&&!Relics.has('heart')){
    textLine(box,'戰利品有同款武器，套用可加 20 點生命','trailTip')
    $('openHaul')?.classList.add('firstAward')
   }else if(partnerOffer()){
    textLine(box,'選「'+db[partnerOffer()].name+'」自動放置，試合成職業連招','trailTip')
   }else if(inventory.some(i=>i.mate&&fusion(i))){
    textLine(box,'4 秒內各用一次配對技能，觸發連招','trailTip')
   }
   return
  }
  const linked=hasLink()
  if(linked)mark('join')
  if(linked&&profile.clears===1){
   const item=inventory.find(i=>supports(i,linked))
   const note=suggestion(item)
   textLine(box,nameOf(linked)+'　'+(note?.description||'已連接'+nameOf(item)),'trailTip')
  }else if(preview&&profile.clears===1){
   textLine(box,'把「'+db[preview.spot.id].name+'」拖到虛線格，或點一下預覽','trailTip')
  }else if(!done('loot')&&run.haul?.length&&profile.clears===1){
   textLine(box,'點「戰利品」，將拾到的物品放入背包','trailTip')
  }
 }
 function echo(s){
  if(enabled()&&done('join')&&profile.clears===1&&s.casts===1&&s.links.length){
   effect('combo',hero.x,hero.y-105,.93,{str:nameOf(s.i)+' ＋ '+db[s.links[0]].name})
  }
 }
 function sync(){
  if(showingPanel()||atHome())resumedUntil=0
  if(modal||!prefs.tips||showingPanel())hide()
  hintShelf()
 }
 return {mark,resume,start,needRemedy,opening,inviting,frame,sync,recap,enabled,socket,suggestion,echo,hintShelf}
})()


// Until the party has cleared eight waves in total, a new traveller
// can rewind a failed leg once. Its anchor lives in memory during combat
// and is attached to the ordinary defeat save only if they actually fall.
// Restoring the snapshot also restores the seeded drops, purchases, damage,
// consumables and map chests as they stood before the wave started.
const WayCamp=(()=>{
 let anchor=null
 const harbour=()=>!!run.tide19&&wave===12&&!run.tide19.finished
 const eligible=()=>!lab&&!trial&&!home&&(harbour()||
  wave>=2&&wave<=8&&profile.clears>=1&&profile.clears<8&&!run.campUsed)
 function pack(){
  anchor=null
  if(eligible()&&phase==='shop')anchor=snapshot()
 }
 function fallen(){
  if(anchor&&eligible()&&anchor.wave===wave&&anchor.run.seed===run.seed)run.campReturn=anchor
  anchor=null
 }
 function available(){
  const s=run.campReturn
  if(!eligible()||phase!=='lose'||!s||s.job!==job||s.wave!==wave||s.phase!=='shop'||
    (harbour()?!s.run?.tide19||s.run.tide19.finished:s.run?.campUsed)||s.run?.campReturn||s.run?.seed!==run.seed||s.run?.stance!==run.stance||
    s.journey?.chapter!==journey.chapter||s.journey?.seed!==journey.seed)return false
  try{return !!checkPreparation(s,profile)}catch{return false}
 }
 function restore(){
  if(modal||!available())return
  const s=run.campReturn
  reset(false,s.run.stance)
  applySnapshot(s)
  if(harbour())run.tide19.retries=(run.tide19.retries||0)+1
  else run.campUsed=true
  bagOpen=true
  historyStack=[];hitPause=cameraKick=screenPulse=0;Contact.reset()
  playMove('A01','SE')
  saveGame();renderUI();sound('path')
  say('回到第 '+wave+' 區出發前，重新整備吧')
 }
 return {pack,fallen,available,restore}
})()

