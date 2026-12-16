'use strict'
const sky={
 west:['暮林','M03',25,25,'解開左側 A1 至 A5，共五格。'],
 east:['晨海','R02',75,25,'解開右側 H1 至 H5，共五格。'],
 dusk:['月灣','R03',25,75,'解開 A6 和底排 A7 至 D7，共五格。'],
 dawn:['曙光','W01',75,75,'解開 H6 和底排 E7 至 H7，共五格。'],
 barter:['花市常客','C06',5,11,'每波首次刷新商店免費。','west'],
 current:['流水步','A05',95,11,'從地面預警中閃出時，立即取回一半閃避冷卻。','east'],
 heart:['不屈星心','S10',5,89,'完美格擋時回復 8 生命，每 2 秒可觸發一次。','dusk'],
 focus:['破陣引路','T02',95,89,'第三擊命中後，全部主動技能的冷卻各縮短 0.65 秒。','dawn']
}
const wings=['west','east','dusk','dawn']
const blankSky=()=>({stars:0,keys:0,lit:[],packs:{},stances:{},clears:0})
let profile=blankSky(),chosenWing='west'
const talent=k=>!lab&&profile.lit.includes(k)
function region(x,y){
 if(y===6)return x<=3?'dusk':'dawn'
 if(x===0)return y===5?'dusk':'west'
 if(x===7)return y===5?'dawn':'east'
 return null
}
const openCell=(x,y)=>lab?inBag(x,y):Voyage.has(x,y)
const expanded=()=>wings.filter(k=>talent(k)).length
const capacity=()=>lab?56:Voyage.growth().count
const talentCost=k=>wings.includes(k)?3+expanded():4
function goodSky(p){
 return p&&Array.isArray(p.lit)&&Voyage.validProfile(p)&&(p.shards==null||Number.isInteger(p.shards)&&p.shards>=0&&p.shards<=31)&&Number.isInteger(p.stars)&&p.stars>=0&&Number.isInteger(p.keys)&&p.keys>=0&&new Set(p.lit).size===p.lit.length&&p.lit.every(k=>typeof k==='string'&&Object.hasOwn(sky,k)&&(!sky[k][5]||p.lit.includes(sky[k][5])))
}
function canLight(k){
 return sky[k]&&Voyage.ready('stars')&&!talent(k)&&(!sky[k][5]||talent(sky[k][5]))&&(profile.stars>=talentCost(k)||profile.keys&&wings.includes(k))
}
function light(k){
 if(!prep()||modal!=='stars'||lab||!canLight(k))return
 if(profile.keys&&wings.includes(k))profile.keys--
 else profile.stars-=talentCost(k)
 profile.lit.push(k);chosenWing=k;trailMessage=null
 saveGame();sound('forge');renderUI()
 say('已點亮「'+sky[k][0]+'」'+(wings.includes(k)?'　背包 +5 格':''))
}
function visitSky(k){
 if(!prep()||lab||drag||!Voyage.allow("stars"))return
 trailMessage=null
 chosenWing=k||wings.find(j=>canLight(j))||wings.find(j=>!talent(j))||Object.keys(sky).find(j=>!talent(j))||'west'
 openModal('stars')
}
function awardStars(r){
 if(lab)return
 Voyage.promote(r)
 r.stars=bossWave?3:1
 if([3,7,11].includes(wave)){
  if(profile.keys+expanded()<4){profile.keys++;r.key=true}
  else r.stars+=2
 }
 profile.stars+=r.stars
}
function campReward(){
 if(!report||bagOpen)return
 say(report.unlock||'第 '+report.wave+' 波通過　　+'+report.gold+' 金幣　　+'+report.stars+' 星光'+(report.key?'　　取得星門鑰匙':''))
}
function renderSky(){
 const page=$('stars')
 page.replaceChildren()
 const hd=node('header',page)
 node('h2',hd,'星環城星圖')
 node('b',hd,'✦ '+profile.stars+' 星光　'+profile.keys+' 把星門鑰匙')
 closeIcon(hd,leave)
 const chart=node('div',page,null,'chart')
 for(const [k,[name,id,x,y,,parent]] of Object.entries(sky)){
  const b=button(chart,null,()=>{chosenWing=k;sound('pick');renderSky()},'starNode'+(parent?' outer':'')+(talent(k)?' lit':'')+(canLight(k)?' awake':'')+(chosenWing===k?' chosen':''))
  b.style.left=x+'%';b.style.top=y+'%';b.dataset.star=k
  b.ariaPressed=String(chosenWing===k);b.ariaLabel=name+(talent(k)?'，已點亮':'')
  icon(b,id);node('span',b,name)
 }
 const board=node('div',chart,null,'starGrid')
 for(let y=0;y<rows;y++)for(let x=0;x<columns;x++){
  const k=region(x,y)
  const el=node('i',board,null,(openCell(x,y)?'open ':'')+(k===chosenWing?'focus':''))
  if(k)el.onclick=()=>{chosenWing=k;renderSky()}
 }
 node('b',chart,capacity()+' / 56 格','spaceCount')
 const ft=node('footer',page),text=node('div',ft),k=chosenWing,[name,,,,desc,parent]=sky[k]
 node('h3',text,name+(parent?'　·　天賦':'　·　背包擴充'))
 textLine(text,desc)
 if(!parent){
  const route=trails[k],record=profile.records?.[k],locked=Math.max(run.cleared,prefs.best)<route.lock
  const line=trailMessage?.k===k?trailMessage.text:locked?'任一職業通過第 '+route.lock+' 波開啟試煉':route.time+' 秒內'+route.rule+'。'+(record?'紀錄 '+record+' 秒':'')
  textLine(text,line,trailMessage?.k===k?'reward':'routeHint')
  const tryButton=button(ft,talent(k)?'再挑戰':'星門試煉',()=>tryTrail(k),'teal')
  tryButton.disabled=locked;tryButton.id='tryTrail'
 }
 const cost=profile.keys&&wings.includes(k)?'用星門鑰匙':'點亮　✦ '+talentCost(k)
 const b=button(ft,talent(k)?'已點亮':parent&&!talent(parent)?'先點亮'+sky[parent][0]:cost,()=>light(k),'green')
 b.disabled=!canLight(k)
 textLine(page,'星圖由全隊共享。試煉成功可免費開通，失敗不扣資源。每波得 1 星光，首領給 3。集齊城內五顆願星或通過第 3、7、11 波可得鑰匙。','starNote')
}
function pocketMessage(points){
 const n=Voyage.growth().n,outer=new Set()
 let wait=0
 for(const [x,y] of points){
  if(!inBag(x,y)||openCell(x,y))continue
  const k=region(x,y)
  if(k){outer.add(sky[k][0]);continue}
  for(let i=n+1;i<=5;i++)if(Voyage.has(x,y,{clears:i,lit:[]})){
   wait=Math.max(wait,i-n);break
  }
 }
 const hints=[]
 if(wait)hints.push('再過 '+wait+' 波展開內袋')
 if(outer.size)hints.push(Voyage.ready('stars')?'在星圖點亮'+[...outer].join('、'):'累計過 2 波開放星圖側袋')
 return hints.join('　·　')
}
function pocketHint(x,y){
 const k=region(x,y)
 if(k&&Voyage.ready('stars'))return visitSky(k)
 const text=pocketMessage([[x,y]])
 if(text)say(text)
}
function drawLocks(){
 if(lab)return
 const g=Voyage.growth(),astrolabe=Voyage.ready('stars')
 // Hide the unused moulded slots under a single piece of stitched lining.
 // Only the next extension gets an outline. The outer wings have one clasp each.
 ui.save()
 ui.beginPath()
 for(let x=0;x<columns;x++)for(let y=0;y<rows;y++){
  if(openCell(x,y))continue
  const p=cell(x,y)
  ui.rect(p.x-.6,p.y-.6,54.2,53.2)
 }
 ui.clip()
 const felt=ui.createLinearGradient(0,57,0,428)
 felt.addColorStop(0,'#f6d6af');felt.addColorStop(.52,'#ffe6c4');felt.addColorStop(1,'#f7d9b6')
 ui.fillStyle=felt;ui.fillRect(705,57,432,370)
 for(let x=0;x<columns;x++)for(let y=0;y<rows;y++){
  if(openCell(x,y))continue
  const p=cell(x,y),k=region(x,y)
  ui.save();ui.translate(p.x+26.5,p.y+26)
  if(k&&astrolabe){
   const available=canLight(k),clasp=(y===2||y===6&&(x===1||x===6))
   rounded(ui,-24,-23.5,48,47,10,available?'#e4a03638':'#aa613715')
   if(clasp){
    ui.lineWidth=3;ui.strokeStyle=available?'#ae660c':'#8f5c34a6'
    ui.beginPath();ui.arc(0,-3,6,PI,TAU);ui.lineTo(6,3);ui.stroke()
    rounded(ui,-10,-2,20,14,4,ui.strokeStyle)
    dot(ui,0,4,2,2,'#ffe5ad')
    if(available)shine(ui,11,-9,8)
   }else{
    ui.rotate(PI/4);rounded(ui,-2.7,-2.7,5.4,5.4,1,'#9860324d')
   }
  }else if(!k&&g.next&&Voyage.has(x,y,{clears:g.n+1,lit:[]})){
   ui.strokeStyle='#af70276b';ui.lineWidth=1.6;ui.lineCap='round'
   ui.setLineDash([5,5]);ui.beginPath();ui.roundRect(-22,-21,44,42,9);ui.stroke()
   star(ui,0,0,6.2,'#b273284f')
  }else if(!astrolabe&&(x<1||x>6)&&y>0&&y<6){
   star(ui,Math.sin(y*1.8)*7,0,y%2?6:3.5,'#b56e191f',4)
  }
  ui.restore()
 }
 ui.restore()
 if(!astrolabe){
  const next=g.next
  label(ui,'再過一波　·　擴至 '+(next[2]*next[3])+' 格',918,390,16,'#915729','#fff3d7',1)
 }
 ui.save();ui.strokeStyle='#c078434d';ui.lineWidth=1.4;ui.lineCap='round'
 ui.setLineDash([5,6]);ui.beginPath();ui.roundRect(702,54,434,374,14);ui.stroke();ui.restore()
}
