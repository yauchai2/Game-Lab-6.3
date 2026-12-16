'use strict'
// Map data is produced on request. Only the active campaign owns a 3D world.
let chart={chapter:-1,section:0},chartRequest=0
const scrolls=new Map()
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
function chartMap(){
 const target=$('journeyMap'),n=chart.chapter,active=n===journey.chapter
 const a=scrolls.get(n)
 if(!a||!target)return
 const face=vector(hero.dir)
 const player=active?{...toMetres(hero),a:Math.atan2(face.y,face.x)}:null
 const size=world3D.width,other=null
 const mini=a.mini
 const v=mini.zones[chart.section]
 const options={
  current:active?stageNumber():other?.wave,selected:chart.section,cleared:active?run.cleared:other?.run.cleared||0,
  used:active?journey.used:other?.journey.used||[],player,
  view:active&&!atHome()?{x:world3D.x,z:world3D.z,w:size,d:size*.5633/world3D.sn}:null
 }
 if(active){
  const pin=currentDetour()
  options.pin=pin?.i
  if(pin||phase==='fight'&&!leg.active)options.way=compassPath().path(player.x,player.z)
 }
 Cartographer.map(target,mini,a.bg,options)
 const focus=$('chartFocus')
 focus.replaceChildren()
 target.ariaLabel=mini.book.name+'旅圖。點選數字查看目的地，點選支路地標設置指引'
 const hint=$('routeHint')
 if(atHome()&&chart.side==null)hint.textContent=commissionText(n)
 else if(active)hint.textContent=currentDetour()?'青色箭頭引路　·　再點地標取消':'點選支路圖示，設置行進指引'
 const shrine=mini.shrines[chart.side]
 if(shrine){
  const done=options.used.includes(shrine.i),pin=shrine.i===options.pin
  const suffix=done?'　·　已領取':pin?'　·　'+Math.round(compassPath().length(player.x,player.z))+' m':''
  const title=node('strong',focus,waymarks[shrine.kind]+suffix)
  title.style.color=pin?'#047f79':'#715028'
  node('small',focus,'第 '+shrine.from+' 波後　·　'+waypointText[shrine.kind])
  return
 }
 const name=node('strong',focus,(v.i?'第 '+v.i+' 波　':'營地　')+v.name)
 const site=v.boss?mini.book.boss[v.i/4-1]:v.i===0?'起點':v.icon
 const extra=active&&!currentDetour()&&phase==='fight'&&chart.section===stageNumber()&&!leg.active&&leg.guide?'　約 '+leg.guide.meters+' m':''
 node('small',focus,site+'　·　海拔 '+v.h.toFixed(1)+' m'+extra)
 name.style.color=v.boss?'#ad4224':'#126956'
}
function renderChart(){
 const box=$('atlas'),n=chart.chapter,active=n===journey.chapter,map=Atlas.chapters[n]
 const other=null
 box.replaceChildren()
 const grid=node('div',box,null,'mapGrid')
 const figure=node('div',grid,null,'mapSurface')
 const view=node('canvas',figure);view.width=1320;view.height=1188;view.id='journeyMap'
 view.onpointerdown=e=>{
  if(e.button!==0)return
  const r=view.getBoundingClientRect()
  const x=(e.clientX-r.left)/r.width*Atlas.W,z=(e.clientY-r.top)/r.height*Atlas.D
  const shrine=scrolls.get(n)?.mini.shrines.find(p=>Math.hypot(p.x-x,p.z-z)<6.53)
  if(shrine){markSide(shrine);return}
  const d=map.zones.map(([a,b])=>Math.hypot(x-a,z-b))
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
  const x=(e.clientX-r.left)/r.width*Atlas.W,z=(e.clientY-r.top)/r.height*Atlas.D
  const site=scrolls.get(n)?.mini.shrines.find(p=>Math.hypot(p.x-x,p.z-z)<6.53)
  const near=map.zones.findIndex(([a,b])=>Math.hypot(x-a,z-b)<21)
  view.style.cursor=site||near>=0?'pointer':'default'
  view.dataset.tip=site?waymarks[site.kind]+' · '+waypointText[site.kind]:near>=0?'查看區域 '+(near+1):'旅程地圖'
 }
 const side=node('div',grid,null,'destinations')
 const h=node('header',side)
 node('h2',h,'世界地圖')
 closeIcon(h,leave)
 const links=node('nav',side)
 for(const [i,book] of Atlas.chapters.entries()){
  const it=button(links,'',()=>{if(chart.chapter!==i){chartStart(i);renderChart();sound('leaf')}})
  it.dataset.realm=i
  it.classList.toggle('picked',i===n)
  it.setAttribute('aria-pressed',String(i===n))
  node('em',it,chapterNames[i])
  node('span',it,book.name)
  if(i===journey.chapter)node('small',it,'所在')
  if((prefs.crowns>>i)&1)Seals.badge(it,i,true)
 }
 node('div',side,null,'mapFocus').id='chartFocus'
 const legend=node('div',side,null,'mapKey')
 for(const [kind,name] of Object.entries(waymarks))node('span',legend,name,kind)
 const helper=node('p',side,active?'藍點是角色　·　金冠是首領':map.land,'mapInfo')
 helper.id='routeHint'
 const current=atHome()?'前往'+map.name:'返回'+(phase==='fight'?'戰場':'營地')
 const go=button(side,active?current:'前往'+map.name,active&&!atHome()?leave:()=>beginChapter(n),active&&!atHome()?'teal':'green')
 if(!active&&!atHome()){go.disabled=true;go.textContent='回到風渡城後可前往'}
 else if(!active){helper.textContent=commissionText(n)}
 const serial=++chartRequest
 if(scrolls.has(n))chartMap()
 else{
  const l=node('span',figure,'展開旅圖…')
  setTimeout(()=>{
   if(serial!==chartRequest||modal!=='atlas')return
   const region=active?terrain:Atlas.survey(n)
   const {zones,routes,shrines,book,chapter}=region
   const bg=Cartographer.base(region,active?island:Islands.build(region),'travel',6)
   scrolls.set(n,{bg,mini:{zones,routes,shrines,book,chapter}})
   l.hidden=true;chartMap()
  },20)
 }
}

