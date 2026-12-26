'use strict'
// The five island landmarks are the same keepsakes as on the sailing map.
const images={},portTiles={}
for(let n=1;n<=5;n++){
 const id='H0'+n,art=images[id]=new Image()
 art.src=portTiles[id]||'../singles/'+id+'.png'
}
;(()=>{
 const find=s=>document.querySelector(s)
 const sheet=find('#sheet'),ctx=sheet.getContext('2d'),buttons=find('#stops')
 const tab=find('nav'),fig=find('figure'),hint=find('#guide')
 const trip=find('#trip'),bend=find('#bend'),{hypot}=Math
 const origin=find('#origin'),passage=find('#passage')
 const titles=['風渡城',...Atlas.chapters.map(b=>b.name),'大航路']
 const sea=titles.length-1
 for(const {name} of Atlas.chapters)origin.add(new Option(name))
 const main=Postroad.layouts.map(r=>r.length),bosses={4:[4],6:[3,6],8:[4,8],10:[4,7,10],12:[4,8,12]}
 const descriptions=[
  '從花田循著蜜蜂走到斷橋，再上果園。清場後，沿溪返回遺跡。',
  '跟著採珠船，穿越礁石與窄橋。退浪時貼近船身，提防回頭浪。',
  '穿過發光的菌傘。路分兩岔，依次點亮菇燈，留意腳下的孢子。',
  '踏上雪嶺，走進背風處。把爐火帶上山，再穿過冰宮。',
  '沿著懸空石橋逐島登高，敲響晨鐘，送完最後一封家書。'
 ]
 const detail=find('#detail'),pages=new Map()
 let close=false
 let region=0,bitmap=null,selected=-1,targets=[],s=null,paper=null
 function button(parent,label,click){
  const b=document.createElement('button')
  b.type='button';b.textContent=label;b.onclick=click;parent.append(b);return b
 }
 function item(n,title,subtitle,color){
  const b=button(buttons,'',()=>focus(n)),icon=document.createElement('i'),label=document.createElement('b')
  icon.textContent=n+1;icon.style.background=color
  label.textContent=title
  if(subtitle){
   const detail=document.createElement('span')
   detail.textContent=subtitle;label.append(detail)
  }
  if(!region&&close)Windcross.symbol(n,icon)
  b.append(icon,label)
 }
 function draw(){
  if(region===sea){
   SailingChart.paint(sheet,s,selected,-1)
   return
  }
  if(region){
   fig.setAttribute('aria-busy',String(!paper.ready))
   Cartographer.map(sheet,s,bitmap,{cropped:true,cleared:-1,selected:selected<0?-1:selected+1})
   const {left,top,scale}=Cartographer.focus(sheet,s)
   targets=s.zones.slice(1).map(v=>({x:(v.x/Atlas.W-left)*sheet.width/scale,y:(v.z/Atlas.D-top)*sheet.height/scale}))
   return
  }
  Windcross.draw(ctx,bitmap,selected,[],null,close)
 }
 function hintFor(c,i,v){
  const mode=trip.selectedIndex,last=i===s.zones.length-2
  const next=last?'清場後回城':'下一站 '+s.zones[i+2].name
  const where='第 '+(i+1)+' 區　'+v.name+(v.boss?' · 首領戰':'')
  const size=s.zones.length-1,route={mode,size,bosses:bosses[size]}
  const [kind,,,name]=Postroad.plan(c,route,i+1)
  const lines=[where]
  if(kind<5){
   const marker=mode===2?'遠征委託':mode===1?'主線第 '+(Postroad.chapterPost(c,route,i+1)+1)+' 區郵戳':'郵戳'
   lines.push(marker+' · '+name+'，'+Postroad.directions[kind]+'。')
   if(last&&c&&mode!==2)lines.push('完成委託後，首領第二階段可翻滾回信。')
  }else lines.push(name+' · 此處沒有郵戳。')
  lines.push(next)
  return lines.join('\n')
 }
 function focus(i){
  selected=i
  ;[...buttons.children].forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)))
  if(region===sea){
   const shared=passage.value.trim().startsWith('F18-')&&voyageCode(passage.value.trim())
   hint.textContent=i===-1?'選一座島，看看這一站要做甚麼。':i===5?'讓逆風郵鯨停下來。翻滾，把牠的信送回去。':
    Atlas.chapters[s[i]].name+'　·　'+(i%2?'首領戰　'+Atlas.chapters[s[i]].boss[(i-1)/2]:SailingChart.land[s[i]])+
    (!shared?'\n送達委託後，下一區翻滾取信可'+PostRelay.letter(s[i])[1]+'。':'')
  }else if(region){
   const v=i<0?null:s.zones[i+1]
   hint.textContent=v?hintFor(region-1,i,v):'旗幟是起點。紅色標記為首領戰，細虛線通往支路。'
  }else if(close){
   const place=Windcross.sights[i]
   hint.textContent=place?place.name+'　·　'+place.caption:'靠近後按 F 互動。桌面也可直接點建築。'
  }else if(i>=0){
   const gift=Picnic.invites[i]
   hint.textContent=TownSurvey.districts[i].name+'　·　'+(i<2?'向北經風車，從果園繞回工坊。':'向東過碼頭，從花園繞回廣場。')+
    '\n第 '+(i+1)+' 章後可取'+gift.title+'。'+gift.clue
  }else hint.textContent='以噴泉為中心。公會在左，旅裝店在右，向北穿過城門便能出發。'
  draw()
 }
 function load(n){
  region=n
  if(n)close=false
  detail.hidden=!!n
  detail.textContent=close?'全城':'廣場'
  detail.ariaLabel=close?'回到全城地圖':'放大中央廣場'
  detail.setAttribute('aria-pressed',String(close))
  if(!n||n===sea){paper=null;PaperRoute.cancel()}
  buttons.replaceChildren()
  buttons.className=''
  document.querySelectorAll('nav button').forEach((b,i)=>b.setAttribute('aria-pressed',String(n===i)))
  find('h1').textContent=titles[n]
  find('.mode').hidden=!n||n===sea
  find('#voyage').hidden=n!==sea
  trip.options[1].disabled=n===1
  if(n===1&&trip.selectedIndex===1)trip.selectedIndex=0
  if(!n){
   find('#number').textContent='主城　／　散步路線'
   find('#summary').textContent='四座短橋連接廣場和四個街區。沿水走一圈，會從另一邊回到熟悉的城門。'
   bitmap=Windcross.art(null,image=>{if(!region){bitmap=image;draw()}})
   if(close){
    find('h1').textContent='中央廣場'
    find('#number').textContent='風渡城　／　街市'
    find('#summary').textContent='廣場的小路都通往噴泉。出發前，先到公會選同行的夥伴。'
    targets=Windcross.sights
    buttons.className='grid'
    targets.forEach(({name,color},i)=>item(i,name,'',color))
   }else{
    targets=Windcross.stops
    TownSurvey.districts.forEach(({name,color,caption},i)=>item(i,name,caption,color))
   }
  }else if(n===sea){
   find('h1').textContent='五境大航路'
   find('#number').textContent='終章後　／　12 個戰區'
   const q=passage.value.trim(),m=q.startsWith('F18-')&&voyageCode(q)
   const problem=q&&!m
   passage.setAttribute('aria-invalid',String(!!problem))
   if(m)origin.selectedIndex=+m[1]
   find('#summary').textContent=problem?'請貼上大航路的 F18 旅程碼。目前顯示示例航線。':
    (m?'同路挑戰。':'示例航線。')+'每兩區換島，背包一路隨行。繞過五境，回程面對逆風郵鯨。'
   s=Longway.order(origin.selectedIndex,m?+m[4]:20261223)
   targets=SailingChart.ports.map(([x,y],i)=>{
    item(i,(2*i+1)+'–'+(2*i+2)+'　'+titles[s[i]+1]+(i===5?' · 回航':''),'',i%2?'#ae402b':'#1e5d51')
    return {x:x*1600/660,y:y*1440/594}
   })
  }else{
   const c=n-1,m=trip.selectedIndex,size=m===2?12:m===1?4:main[c]
   const route={mode:m,size,bosses:bosses[size],variant:bend.selectedIndex,bridge15:!c&&size===4}
   const key=[c,size,route.variant].join('.')
   const page=pages.get(key)||PaperRoute.open(c,route,8)
   pages.delete(key);pages.set(key,page)
   if(pages.size>3)pages.delete(pages.keys().next().value)
   paper=page;s=page.mini;bitmap=page.bg
   PaperRoute.fill(page,{visible:()=>region===n&&s===page.mini,draw,
    motion:!matchMedia('(prefers-reduced-motion: reduce)').matches})
   find('#number').textContent='第 '+n+' 章　／　'+size+' 個戰區'
   find('#summary').textContent=m===0?descriptions[c]:m===1?'四區短途。從營地出發，擊破第四區的守衛。':'十二區遠征。每逢第四區迎戰首領，途中沿用同一個背包。'
   if(size>6)buttons.className='grid'
   s.zones.slice(1).forEach((v,i)=>{
    item(i,v.name,'',v.boss?'#ae402b':'#1e5d51')
   })
  }
  sheet.ariaLabel=titles[n]+'平面圖'
  fig.dataset.view=n
  fig.setAttribute('aria-busy','false')
  focus(-1)
 }
 titles.forEach((name,i)=>button(tab,name,()=>load(i)))
 function closest(e){
  const r=sheet.getBoundingClientRect(),x=(e.clientX-r.left)*1600/r.width,y=(e.clientY-r.top)*1440/r.height
  const t=targets.map((v,i)=>[i,hypot(v.x-x,v.y-y)]).sort((a,b)=>a[1]-b[1])[0]
  return t&&t[1]<Math.max(region===sea?166:68,22*1600/r.width)?t[0]:-1
 }
 sheet.onpointermove=e=>{sheet.style.cursor=closest(e)<0?'':'pointer'}
 sheet.onclick=e=>focus(closest(e))
 detail.onclick=()=>{close=!close;load(0)}
 trip.onchange=bend.onchange=()=>load(region)
 origin.onchange=()=>{passage.value='';load(region)}
 passage.oninput=()=>load(region)
 load(0)
 document.fonts.ready.then(draw)
 for(const tile of Object.values(images))tile.onload=()=>{if(region===sea)draw()}
})()
