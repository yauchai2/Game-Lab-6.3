'use strict'
// Map data is produced on request. Only the active campaign owns a 3D world.
let chart={chapter:-1,section:0},chartRequest=0
const scrolls=new Map()
function chartRoute(n){
 if(!atHome()&&n===journey.chapter)return journey.route
 return Dungeons.restore(n,chart.selection||profile.routes?.[n])
}
function tideChart(n){
 return n===1&&(atHome()?chart.tide19:Tide.enabled())
}
function routeSummary(n){
 const r=chartRoute(n)
 const t=r.mode===1?'6–8':r.mode===2?'25–30':Dungeons.times[n]
 const boss=Atlas.chapters[n].boss[r.mode||n!==0?2:0]
 if(tideChart(n))return '珊瑚群島 12 區 · 第 9 區進入燈港'+(profile.tideBell19?' · 最快 '+(profile.tideBell19.best/10).toFixed(1)+' 秒':'')
 if(Longway.preview(n,r))return Longway.preview(n,r)
 return r.size+' 區 · '+t+' 分鐘 · '+boss
}
function routeMenu(side,n){
 const r=chartRoute(n),cleared=profile.completed&1<<n
 const bar=node('div',side,null,'routeMenu')
 const option=(label,items,prop)=>{
  const sel=node('select',bar);sel.ariaLabel=label
  const current=prop==='mode'?(chart.tide19?4:chart.sail18?3:r.mode):r[prop]
  for(const [v,name] of items)sel.add(new Option(name,v,false,current===v))
  sel.onchange=()=>{
   if(prop==='mode'){
    chart.sail18=+sel.value===3
    chart.tide19=+sel.value===4
    if(chart.tide19)chart.chapter=1
   }
   const choice=chart.tide19&&n!==1?Dungeons.select(1):r
   chart.selection={...choice,[prop]:prop==='mode'&&(chart.sail18||chart.tide19)?2:+sel.value}
   chart.side=null;chart.section=0;renderChart()
   Array.from($('atlas').querySelectorAll('.routeMenu select')).find(s=>s.ariaLabel===label)?.focus({preventScroll:true})
  }
 }
 const choices=[[0,'主線']]
 if(cleared&&n)choices.push([1,'短途'])
 if(profile.completed&16){choices.push([2,'遠征']);if(!pausedJourney)choices.push([3,'五境大航路'],[4,'大潮遠征'])}
 if(choices.length>1)option('路線',choices,'mode')
 Lodge.chart(bar,n,r.size)
 if(cleared){
  option('路線變化',[[0,'原路'],[1,'東徑'],[2,'西徑']],'variant')
 }else node('span',bar,'首次通關必得永久收藏')
}
// One local request and a thank-you from each settlement. Victory flags are
// shared by the map, the fountain and save import. No new save slot is needed.
const commissions=[
 ['替養蜂人打通溪畔的花路','花田又有蜜蜂了','金盞花'],
 ['護送採珠船穿過暗礁','採珠船平安靠岸','珍珠貝'],
 ['為迷路的蕈農點亮林道','林間的燈又亮起來了','燈籠菇'],
 ['為驛站重開山口的郵路','雪線上的郵車又通行了','小雪鴞'],
 ['敲響雲橋盡頭的晨鐘','雲海傳來久違的鐘聲','羽翼日輪']
]
function commissionText(n){
 const [quest,,gift]=commissions[n]
 return prefs.crowns>>n&1?gift+'已送到風渡城噴泉':quest
}
const chapterNames=['第一章','第二章','第三章','第四章','第五章']
const waymarks={chest:'藏寶箱',ward:'守護石碑',trial:'歷練燈塔',spring:'清泉'}
const waypointText={chest:'消耗一把寶箱銅匙，獲得金幣與虹晶簇',ward:'獲得 23 秒護盾',trial:'過關天賦點 +2',spring:'回復生命，滿血可領金幣'}
// From a letter, preview the missing stop without boarding or altering the
// current loadout. If a four-stop route visits the same site, prefer it.
function postPreview18(n,section){
 if(!atHome()||pausedJourney||!(profile.completed&1<<n))return
 const j=[0,1,Dungeons.sizes[n]-2,Dungeons.sizes[n]-1].indexOf(section)
 const short=n>0&&j!==-1
 openModal('atlas')
 chartStart(n)
 chart.section=(short?j:section)+1
 chart.selection={...chartRoute(n),mode:short?1:0}
 chart.expanded=false
 renderChart()
 sound('leaf')
}
function chartStart(n=journey.chapter){
 chart={chapter:n,section:n===journey.chapter?stageNumber():0,side:n===journey.chapter?currentDetour()?.i:null}
}
function markSide(p){
 chart.side=p.i
 if(chart.chapter===journey.chapter&&!journey.used.includes(p.i)){
  journey.pin=journey.pin===p.i?null:p.i
  if(phase==='fight')updateBearing()
  else saveGame()
  sound(journey.pin==null?'tap':'path')
 }else sound('tap')
 chartMap()
}
function chartMap(repaint=false){
 const target=$('journeyMap'),n=chart.chapter,active=n===journey.chapter
 const a=scrolls.get(n)
 if(!target||chart.stroll||chart.sail18||chart.ocean18||!a)return
 const face=vector(hero.dir)
 const player=active?{...toMetres(hero),a:Math.atan2(face.y,face.x)}:null
 const size=world3D.width,other=null
 const mini=a.mini
 const v=mini.zones[chart.section]||mini.zones[0]
 const returning=active&&!atHome()&&run.return18!=null
 const options={
  returning,returnBoss:returning&&isBoss(),reverse:returning&&Math.floor((wave-Dungeons.size()-1)/(Dungeons.size()-1))%2===0,
  cropped:true,current:active?stageNumber():other?.wave,selected:chart.section,cleared:active?run.cleared:other?.run.cleared||0,
  used:active?journey.used:other?.journey.used||[],player,
  view:active&&!atHome()?{x:world3D.x,z:world3D.z,w:size,d:size*.5633/world3D.sn}:null
 }
 if(active){
  const pin=currentDetour()
  options.pin=pin?.i
  if(pin||phase==='fight'&&!leg.active)options.way=compassPath().path(player.x,player.z)
 }
 Cartographer.map(target,mini,a.bg,options)
 // Frame the playable route and keep the inverse transform for both input paths.
 Cartographer.focus(target,mini,atHome()?null:player)
 if(repaint===true)return
 const focus=$('chartFocus')
 focus.replaceChildren()
 target.ariaLabel=mini.book.name+'旅圖。點選數字查看目的地，點選支路地標設置指引'
 const hint=$('routeHint')
 if(atHome())hint.textContent=routeSummary(n)
 else if(returning&&!currentDetour())hint.textContent='回程送達 '+run.return18+' 封 · 每 3 封得 1 琥珀'
 else if(active)hint.textContent=currentDetour()?'支路已標記　·　再點地標取消':'點選支路圖示，設置行進指引'
 if(!returning&&!prefs.minimal&&(atHome()||n===journey.chapter)){
  const path=node('span',hint,null,'steps13')
  const size=chartRoute(n).size
  path.ariaLabel=atHome()?size+' 個戰區':'第 '+wave+' 區，共 '+size+' 區'
  for(let j=1;j<=size;j++)node('i',path,j===size?'⚑':!atHome()&&j<wave?'✓':'',!atHome()&&j===wave?'here':'')
 }
 const shrine=mini.shrines[chart.side]
 if(shrine){
  const done=options.used.includes(shrine.i),pin=shrine.i===options.pin
  const suffix=done?'　·　已領取':pin?'　·　'+Math.round(compassPath().length(player.x,player.z))+' m':''
  const title=node('strong',focus,waymarks[shrine.kind]+suffix)
  title.style.color=pin?'#047f79':'#715028'
  node('small',focus,'第 '+shrine.from+' 區後　·　'+waypointText[shrine.kind])
  return
 }
 if(returning&&v.i){
  const here=v.i===stageNumber()
  node('strong',focus,here?'無盡 '+(wave-Dungeons.size())+'　·　'+v.name:v.name)
  if(here){
   const [kind]=Postroad.returnSite(n,journey.route,wave,journey.seed)
   const title=isBoss()?bossName():Postroad.objects[kind]
   node('small',focus,title+' · '+Postroad.gestures[kind])
  }else node('small',focus,'循原路折返　·　金圈是下一站')
  return
 }
 if(tideChart(n)&&v.i>=9&&v.i<=12){
  node('strong',focus,'第 '+v.i+' 區　'+Tide.title(v.i))
  node('small',focus,v.i===12?'擊破腕扣，敲響港鐘':'燈港　·　三波來襲')
  return
 }
 const name=node('strong',focus,(v.i?'第 '+v.i+' 區　':'營地　')+v.name)
 const site=v.boss?mini.book.boss[v.i===chartRoute(n).size?(n===0&&!chartRoute(n).mode?0:2):chartRoute(n).mode!==2&&(n===1||n===3)?1:Math.max(0,chartRoute(n).bosses.indexOf(v.i))]:v.i===0?'起點':v.icon
 const extra=active&&!currentDetour()&&phase==='fight'&&chart.section===stageNumber()&&!leg.active&&leg.guide?'　約 '+leg.guide.meters+' m':''
 const r=chartRoute(n),event=v.i&&Postroad.plan(n,r,v.i)
 if(event){
  const done=Postroad.collected(n,r,v.i)
  const action=event[0]<5?Postroad.gestures[event[0]]:''
  const voyage=atHome()?chart.sail18:Longway.active()
  const target=voyage&&v.i===12?'逆風郵鯨 · 翻滾回信':(v.boss?site:event[3])+(action?' · '+action:'')
  node('small',focus,(done?'✓ ':'')+target+extra)
 }else node('small',focus,(!v.i&&n===chart.chapter?tideChart(n)?'燈港的鐘聲停了':commissionText(n):site+'　·　海拔 '+v.h.toFixed(1)+' m')+extra)
 name.style.color=v.boss?'#ad4224':'#126956'
}
function foldChart(open){
 chart.expanded=open
 const box=$('atlas')
 box.classList.toggle('unfoldChart',!!open)
 const more=box.querySelector('.turnRealm')
 if(more){more.ariaExpanded=String(!!open);more.textContent=open?'收起':'章節'}
 for(const el of box.querySelectorAll('.destinations>nav,.routeMenu'))el.hidden=!open
 if(open)box.querySelector('[data-realm][aria-pressed="true"]')?.focus({preventScroll:true})
}
function renderChart(){
 const box=$('atlas'),n=chart.chapter,active=n===journey.chapter,map=Atlas.chapters[n]
 if(atHome()&&chart.stroll)return TownGuide.show(box)
 window.TownGuide?.detach()
 const route=chartRoute(n),plan=terrainRoute(n,route),routeKey=JSON.stringify(plan)
 if(scrolls.get(n)?.key!==routeKey)scrolls.delete(n)
 box.replaceChildren()
 const grid=node('div',box,null,'mapGrid')
 const figure=node('div',grid,null,'mapSurface')
 const view=node('canvas',figure);view.width=1320;view.height=1188;view.id='journeyMap'
 view.onpointerdown=e=>{
  if(e.button!==0)return
  const r=view.getBoundingClientRect()
  if(!view.frame)return
  const {left,top,scale}=view.frame
  const x=(left+scale*(e.clientX-r.left)/r.width)*Atlas.W,z=(top+scale*(e.clientY-r.top)/r.height)*Atlas.D
  const shrine=scrolls.get(n)?.mini.shrines.find(p=>Math.hypot(p.x-x,p.z-z)<6.53)
  if(shrine){markSide(shrine);return}
  const d=(scrolls.get(n)?.mini.zones||[]).map(p=>Math.hypot(x-p.x,z-p.z))
  const near=Math.min(...d)
  if(near<21){chart.side=null;chart.section=d.indexOf(near);sound('tap');chartMap()}
 }
 view.oncontextmenu=()=>{
  if(active&&journey.pin!=null){
   journey.pin=null
   if(phase==='fight')updateBearing()
   else saveGame()
  }
  chartStart();renderChart();sound('tap')
 }
 view.onpointermove=e=>{
  if(e.pointerType==='touch')return
  const r=view.getBoundingClientRect()
  if(!view.frame)return
  const {left,top,scale}=view.frame
  const x=(left+scale*(e.clientX-r.left)/r.width)*Atlas.W,z=(top+scale*(e.clientY-r.top)/r.height)*Atlas.D
  const site=scrolls.get(n)?.mini.shrines.find(p=>Math.hypot(p.x-x,p.z-z)<6.53)
  const d=(scrolls.get(n)?.mini.zones||[]).map(p=>Math.hypot(x-p.x,z-p.z))
  const near=Math.min(...d)<21?d.indexOf(Math.min(...d)):-1
  view.style.cursor=site||near>=0?'pointer':'default'
  view.dataset.tip=site?waymarks[site.kind]+' · '+waypointText[site.kind]:near>=0?(near?'查看第 '+near+' 區':'查看起點'):'旅程地圖'
 }
 const side=node('div',grid,null,'destinations')
 const h=node('header',side)
 const sea=chart.ocean18||chart.sail18
 node('h2',h,tideChart(n)?'大潮遠征':sea?'五境大航路':map.name)
 const more=button(h,'章節',()=>foldChart(!chart.expanded),'turnRealm')
 more.title='其他章節與路線'
 if(Longway.active()){
  more.title=chart.ocean18?'查看本島地圖':'查看六段航程'
  more.onclick=()=>{chart.ocean18=!chart.ocean18;renderChart();sound('leaf')}
 }
 if(atHome()){
  const local=button(h,'城鎮',()=>{
   chart.stroll=true;chart.expanded=false
   renderChart();sound('leaf')
  },'toTown18')
  local.title='查看風渡城街道'
 }
 closeIcon(h,leave)
 const links=node('nav',side)
 for(const [i,book] of Atlas.chapters.entries()){
  const it=button(links,'',()=>{
   if(chart.chapter===i)return
   const wasSailing=chart.sail18
   chartStart(i)
   if(wasSailing){
    chart.selection={...chartRoute(i),mode:2}
    chart.sail18=true;chart.expanded=true;chart.section=0
   }
   renderChart();sound('leaf')
  })
  it.dataset.realm=i;it.dataset.short=Longway.names[i];it.ariaLabel=chapterNames[i]+' '+book.name
  it.disabled=!!(atHome()&&i&&!profile.legacyAccess&&!(profile.completed&1<<(i-1)))
  it.title=it.disabled?'完成上一章後開放':book.name+' · 主線 '+Dungeons.sizes[i]+' 區'
  it.classList.toggle('picked',i===n)
  it.setAttribute('aria-pressed',String(i===n))
  node('em',it,chapterNames[i])
  node('span',it,book.name)
  if(i===journey.chapter)node('small',it,'所在')
  const earned=!!((prefs.crowns>>i)&1)
  const seal=Seals.badge(it,i,earned||!it.disabled);seal.classList.toggle('smallMapOnly',!earned)
 }
 node('div',side,null,'mapFocus').id='chartFocus'
 if(atHome())routeMenu(side,n)
 const legend=node('div',side,null,'mapKey')
 if(atHome()||sea)legend.style.display='none'
 for(const [kind,name] of Object.entries(waymarks))node('span',legend,name,kind)
 const helper=node('p',side,active?'藍點是角色　·　金冠是首領':map.land,'mapInfo')
 helper.id='routeHint'
 const current=atHome()?'啟程':'返回'
 const go=button(side,active?current:'前往'+map.name,active&&!atHome()?leave:()=>{
  if(atHome()&&!pausedJourney&&chart.tide19)return Tide.embark(route)
  if(atHome()&&!pausedJourney&&chart.sail18)return Longway.embark(n,route,Longway.previewRoute(n,route).seed)
  if(atHome()&&!pausedJourney)(profile.routes??={})[n]=route
  beginChapter(n)
 },active&&!atHome()?'teal':'green')
 if(atHome()&&chart.tide19)go.textContent='出航 · 馱燈巨蟹'
 if(atHome()&&chart.sail18)go.textContent='啟航 · 12 區'
 if(atHome()&&pausedJourney?.run?.return18!=null)go.textContent='繼續無盡回程 · 第 '+(pausedJourney.wave-pausedJourney.journey.route.size)+' 區'
 else if(atHome()&&pausedJourney)go.textContent='繼續 '+Atlas.chapters[pausedJourney.journey.chapter].name+' · 第 '+pausedJourney.wave+' 區'
 if(!active&&!atHome()){go.disabled=true;go.textContent='回到風渡城後可前往'}
 else if(!active){helper.textContent=commissionText(n)}
 foldChart(!!chart.expanded)
 if(Longway.active())more.textContent=chart.ocean18?'本島':'航線'
 const serial=++chartRequest
 if(sea){PaperRoute.cancel();SailingChart.show(view);return}
 if(!scrolls.has(n)){
  const page=PaperRoute.open(n,plan,6)
  page.key=routeKey;scrolls.set(n,page)
 }
 const page=scrolls.get(n)
 chartMap()
 PaperRoute.fill(page,{visible:()=>serial===chartRequest&&modal==='atlas'&&view.isConnected,
  motion:prefs.motion,draw:()=>chartMap(true)})
}

