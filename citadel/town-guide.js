'use strict'
// A folded walking map. It never changes the selected chapter, suspends
// a saved journey or starts a trip. Steering immediately interrupts a walk.
const TownGuide=(()=>{
 let paper
 function show(box){
  ++chartRequest
  PaperRoute.cancel()
  box.classList.remove('unfoldChart')
  box.replaceChildren()
  const grid=node('div',box,null,'mapGrid walks18')
  const figure=node('div',grid,null,'mapSurface')
  const view=node('canvas',figure)
  view.width=1600;view.height=1440;view.id='townPlan'
  view.ariaLabel='風渡城。藍點是你，選擇要散步的街區。'
  const side=node('div',grid,null,'destinations')
  const head=node('header',side)
  node('h2',head,'風渡城')
  const back=()=>{chart.stroll=false;renderChart();sound('leaf')}
  button(head,'冒險',back,'toTown18')
  closeIcon(head,leave)
  const list=node('div',side,null,'walkList18')
  const context=view.getContext('2d')
  const city=Town.map,from=Town.where
  const districts=TownSurvey.districts.slice()
  if(TownLife.away())districts.push({spot:[0,2.57],color:'#24736a',name:'中央廣場',caption:'走回噴泉。城門、公會和旅裝店都在附近。'})
  const paths=city.walk.field(true)
  paths.find(from.x,from.z)
  const places=districts.map(({spot:[x,z]})=>({x:x+100,z:z+90}))
  const lines=places.map(q=>paths.path(q.x,q.z))
  const locate=(e)=>{
   const r=view.getBoundingClientRect(),x=(e.clientX-r.left)*1600/r.width,z=(e.clientY-r.top)*1440/r.height
   let nearest=-1,distance=Infinity
   for(const [i,point] of Windcross.stops.entries()){
    const d=Math.hypot(point.x-x,point.y-z)
    if(d<distance&&d<205){nearest=i;distance=d}
   }
   if(districts.length>4&&Math.hypot(x-800,z-771.4)<125)return 4
   return nearest
  }
  const rows=districts.map(({name,color},i)=>{
   const b=button(list,'',()=>choose(i))
   node('i',b,i===4?'P':i+1).style.background=color
   node('b',b,name)
   b.onpointerenter=e=>{if(e.pointerType!=='touch')preview(i)}
   b.onpointerleave=()=>preview()
   b.onfocus=()=>preview(i)
   b.onblur=()=>preview()
   return b
  })
  const hint=node('p',side,'','mapInfo')
  hint.setAttribute('aria-live','polite')
  const go=button(side,'',()=>{
   const destination=places[chart.street]
   if(!destination||!atHome())return
   leave()
   Town.aim(destination)
   sound('leaf')
  },'green')
  function preview(i=chart.street){
   if(!paper||i==null)return
   Windcross.draw(context,paper,i,lines[i],from)
   rows.forEach((b,j)=>b.classList.toggle('ink18',i===j))
  }
  function choose(i){
   chart.street=i
   rows.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)))
   const s=districts[i]
   hint.textContent=s.caption
   const {x,z}=places[i]
   const d=paths.length(x,z)
   go.disabled=d<0||Math.hypot(x-from.x,z-from.z)<.95
   go.textContent=go.disabled?'就在這裡':'走到'+s.name
   preview()
  }
  view.onpointermove=e=>{
   if(e.pointerType==='touch')return
   const i=locate(e)
   view.style.cursor=i<0?'default':'pointer'
   preview(i<0?chart.street:i)
  }
  view.onpointerleave=()=>preview()
  view.onpointerdown=e=>{
   if(e.button!==0)return
   const i=locate(e)
   if(i>=0){choose(i);sound('tap')}
  }
  view.oncontextmenu=e=>{e.preventDefault();back()}
  choose(chart.street??0)
  // Outside the regular 3D frame. Build the survey once, only if opened.
  const request=chartRequest
  setTimeout(()=>{
   if(request!==chartRequest||modal!=='atlas'||!view.isConnected)return
   paper??=Windcross.art(city);preview()
  },0)
 }
 return {show}
})()
