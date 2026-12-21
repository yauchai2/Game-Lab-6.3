'use strict'
// Each cut has its own silhouette, gemstone palette and inset enamel mark.
// Draw small transparent sprites locally. The source catalogue remains unchanged.
const cuts={
 T01:['回梭','G01 G03','飛彈穿透敵人，到準星後折返追上你。去回程各可命中一次，回程威力 85%。','#39dace','#085aa5','M29 48H60C80 48 80 24 61 24H29M41 12L28 24L41 36','S01','S07'],
 T02:['環繞','G01 G03 G04','改成環繞自身的法球，持續 2.4 秒。每次命中造成 78% 威力。靠走位控制半徑。','#f993eb','#5a2ba2','M28 52C11 40 47 9 65 24C80 39 43 66 28 52ZM46 38L49 40','S05','S12'],
 T03:['伏印','G02 G05 G06 G11 G12','在瞄準處埋下印記。再按同一技能或主攻引爆，最多保留 6 秒。可遠距放置原本跟身的範圍技。','#97ebff','#1654b6','M47 14V61M33 28H61M23 43Q46 75 70 43M47 18V18','S06','S07'],
 T04:['流痕','G02 G05 G11 G12','朝準星滑行最多 3.7 米，沿路留下四道縮小的法陣。每道造成 55% 威力，持續型仍會脈衝。','#ffd75e','#bd3023','M20 45H49L36 60L75 31H45L59 16Z','S04','S05'],
 T05:['鏡心','G07 G08','把治療或盾量封在鏡中 6 秒。再次施放或成功格擋時釋放原技能，並向周圍反震。完美格擋的反震加倍。','#7df4af','#0c777c','M46 13L67 25V39Q64 52 46 62Q28 52 25 39V25ZM46 27V46M36 36H56','S09','S12'],
 T06:['合靈','G09 G10','把同伴合成一隻巨靈。牠會模仿你的每次主攻，造成相當於全隊 1.25 倍的範圍傷害。','#bffa60','#217840','M46 59V32Q44 13 21 18Q19 41 46 40Q65 45 72 24Q52 17 46 40','S08','S03'],
 T07:['幻鋒','W','鑲在武器上，主攻第三擊和蓄力重擊會留下一道殘影，0.36 秒後在原地再攻擊一次，威力 70%。同類不疊加。','#ffaf83','#bc286a','M22 56L53 20L63 18L60 29L28 58M44 59L70 33','S04','S07'],
 T08:['裂地','A W09','鑲在防具或橡木飛盾上。閃避落地時向四周擊退敵人，地面預警中起步可多震一次。同類不疊加。','#ffe277','#b46518','M19 49L34 34L46 47L57 23L74 49M25 57H69','S09','S05'],
 T09:['光織','G01 G03 G04','按住技能引導光束，移動準星可掃射。每 0.28 秒穿透一次，共六次，每次威力 65%。鬆開提早收招。','#f9ff7c','#168ebe','M17 40H56M28 24L52 32M28 56L52 48M67 26L71 36L80 40L71 44L67 54L63 44L54 40L63 36Z','S03','S06'],
 T10:['天河','R','鑲在飾物上。奧義改成朝瞄準方向接連落下四顆隕石，每顆威力 74%。同類不疊加。','#fff5d3','#6f36a9','M22 55L48 29M41 58L65 34M24 33L42 15M62 11V27M54 19H70','S02','S12'],
 T11:['弦月','W','鑲在武器上。主攻及蓄力重擊轉為向前飛行 7.5 米的月牙波。穿透敵群，每名敵人受原本 76% 傷害。保留蓄力與流派效果。','#aeb4ff','#393098','M69 55Q13 59 37 15Q35 44 69 55ZM63 18V33M56 25H70','S01','S05'],
 T12:['折躍','A','鑲在防具上。閃避落地後，冷卻期間最多 1.2 秒內再按閃避，可瞬間返回起點一次。回程不觸發落地效果。','#7afff1','#34409e','M30 12Q11 36 30 60M63 60Q83 36 63 12M32 36H60M48 25L60 36L48 47','S04','S09']
}
const isCut=i=>i?.id?.[0]==='T'
const accepts=(id,i)=>!!cuts[id]&&cuts[id][1].split(' ').some(k=>k===i.id||k===i.id[0])
const cutHosts=i=>inventory.filter(o=>accepts(i.id,o))
const equippedCut=(id,bag=inventory)=>bag.some(o=>o.cut===id)
function cutArt(id,info){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=180
 const c=canvas.getContext('2d')
 c.scale(1.8,1.8);c.translate(3,11)
 const verts=[[46,-4],[76,15],[86,39],[64,70],[46,81],[27,70],[6,39],[16,15]],pt=(p,s)=>[46+(p[0]-46)*s,38+(p[1]-38)*s]
 function poly(points,color){
  c.fillStyle=color;c.beginPath();for(const p of points)c.lineTo(...p);c.closePath();c.fill()
 }
 const g=c.createLinearGradient(0,0,20,75)
 g.addColorStop(0,'#fffeda');g.addColorStop(.32,'#ffdb63');g.addColorStop(.66,'#ea831f');g.addColorStop(1,'#fff0a4')
 poly(verts.map(p=>pt(p,1.1)),g)
 const f=c.createLinearGradient(0,2,37,66)
 f.addColorStop(0,info[3]);f.addColorStop(.84,info[4])
 poly(verts,f)
 verts.forEach((p,j)=>{
  const q=verts[(j+1)%8]
  poly([p,q,pt(q,.75),pt(p,.75)],['#fff9','#fff5','#fff3','#27034355','#fff4','#0002','#fff7','#fffA'][j])
 })
 c.lineWidth=6;c.lineCap='round';c.lineJoin='round';c.shadowColor='#331327aa';c.shadowBlur=5;c.shadowOffsetY=3
 c.strokeStyle='#fffbd7';c.stroke(new Path2D(info[5]))
 return canvas.toDataURL()
}
for(const [id,t] of Object.entries(cuts)){
 db[id]={id,name:t[0],category:'質變寶石',effect:t[2],tags:['鑲嵌'],width:1,height:1,area:1,rotations:[['1'],['1'],['1'],['1']]}
 if(typeof document!=='undefined'&&typeof Path2D!=='undefined')load(id,cutArt(id,t))
}
function cutDescription(id){
 return cuts[id][1].split(' ').map(k=>k==='W'?'所有武器':k==='A'?'所有防具':k==='R'?'所有飾物':db[k].name).join('、')
}
function socketGem(gem,host){
 if(!prep()||modal||!isCut(gem)||!inside(host))return false
 if(!accepts(gem.id,host)){say('可鑲嵌於'+cutDescription(gem.id));return false}
 if(host.cut===gem.id){say('已鑲上同款寶石');return false}
 const shop=gem===storeItem
 if(shop&&!buyAllowed()){say('每區只能選一件');return false}
 if(!shop&&!owned().includes(gem)&&lab?.held!==gem)return false
 const old=host.cut,previous=host.socketBonus,fromBoard=inside(gem),fromSlot=stash.indexOf(gem)
 const back=old&&!fromBoard&&fromSlot<0?vacancy({id:old,r:0}):null
 if(old&&!fromBoard&&fromSlot<0&&!back&&!stash.includes(null)){say('請先騰出一個空位放回舊寶石');return false}
 checkpoint()
 if(shop)pay()
 const socket=host.socket11;detach(gem);host.cut=gem.id;host.socket11=gem.rune11
 if(gem.origin)host.socketBonus={origin:gem.origin,mods:[...gem.mods],plus:gem.plus}
 else delete host.socketBonus
 if(old){
  const other={...make(old),...previous,rune11:socket}
  if(fromSlot!==-1)stash[fromSlot]=other
  else if(fromBoard||back)inventory.push({...other,x:fromBoard?gem.x:back.x,y:fromBoard?gem.y:back.y})
  else stash[stash.indexOf(null)]=other
 }
 resetChoice();selected=host
 shopAction('G03');sound('socket');changed()
 if(typeof ringPlacement==='function')ringPlacement(host,true)
 say(nameOf(host)+'　◆　'+nameOf(gem));return true
}
function removeGem(i){
 if(!i?.cut||!prep()||modal||!owned().includes(i))return
 const n=stash.indexOf(null),q=n<0&&vacancy({id:i.cut,r:0})
 if(n<0&&!q){say('請先在棋盤或暫存騰出一格');return}
 checkpoint()
 const gem={...make(i.cut),...i.socketBonus,rune11:i.socket11};delete i.socket11;delete i.cut;delete i.socketBonus
 if(n>=0)stash[n]=gem
 else inventory.push({...gem,x:q.x,y:q.y})
 resetChoice();selected=gem;sound('pick');changed()
 say('已取下'+nameOf(gem)+(n>=0?'，放入暫存':'，放回棋盤'))
}
// Constellations are triggered by what the player actually does in the field.
const paths={
 cinder:['餘燼之舞','火焰','W14 W03 R01','火焰技能命中會點燃目標 4 秒。用主攻命中引爆，波及周圍敵人。','#ff8741'],
 glacier:['白霜封庭','寒冰','W18 R02 A05','打中緩速敵人的第三擊或蓄力攻擊會碎冰，凍結附近敵人 1 秒。','#83edff'],
 storm:['踏雷行者','雷電','W22 W06 R05','施放雷弧儲起電荷。下次閃避時沿路留下電流，擊中沿途敵人。','#dc94ff'],
 grove:['森之盟約','召喚','W12 W02 A02','每次完成三連擊，召回同伴到身旁，為自己及同伴回復 6 生命。','#b1ef65'],
 aegis:['堅壁誓約','守護','W09 A03 W24','完美格擋補回 15 點盾量，並重置護壁冷卻。','#83bdff'],
 zephyr:['風眼聚流','風','W13 W07 A07','旋風每次脈衝前，將外圈 1.5 米內的小怪捲向中心。可配伏印遠距聚怪。','#64ffdc'],
 spring:['花露之約','回復','W16 R03 A08','施放回春後留下一朵花。4 秒內，站在花旁的你和同伴每秒回復 6 生命。','#b5ff66'],
 aurora:['隕石使者','奧術','W01 W17 R06','發動奧義後 5 秒內，每次手動施放奧術技能，會在準星處追加一顆 66 傷害的小隕石。','#ffd550'],
 tide:['潮風逐浪','水','W08 W21 R05','潮汐推開敵人後，3 秒內突進可拉回附近沾水的敵人，首領除外。','#4afcec']
}
function pathLinks(bag=inventory){
 const out={}
 for(const [id,p] of Object.entries(paths)){
  const gearIds=p[2].split(' ')
  for(const i of bag.filter(skill)){
   if(!tagged(i,p[1]))continue
   const w=bag.find(o=>gearIds.includes(o.id)&&edge(i,o))
   if(w){out[id]={i,w};break}
  }
 }
 return out
}
function pathHint(i,other){return gear(other)&&skill(i)&&Object.values(paths).some(p=>tagged(i,p[1])&&p[2].split(' ').includes(other.id))}
function orderedSpells(){
 const order=run.order||[]
 const priority=i=>order.includes(i.uid)?order.indexOf(i.uid):1000+i.uid
 return inventory.filter(skill).sort((a,b)=>priority(a)-priority(b))
}
function makeFirst(i){
 if(!prep()||modal||!inside(i)||!skill(i))return
 checkpoint()
 run.order=[i,...orderedSpells().filter(o=>o!==i)].map(o=>o.uid)
 sound('pick');changed();say(nameOf(i)+' 已排在第一格')
}

// One wish covers a whole archetype. A stored or bonded item can satisfy it.
// Prefer compact alternatives until the player deliberately changes the wish.
function pathPlan(key,role=job){
 const [name,tag,match]=paths[key]
 const ids=match.split(' ').filter(id=>canWear(id,role)),skillIds=profession(role).skills.filter(id=>db[id].tags.includes(tag))
 const all=owned(),missing=[]
 for(const pool of [skillIds,ids])if(!all.some(i=>pool.includes(i.id))){
  missing.push([...pool].sort((a,b)=>db[a].area-db[b].area)[0])
 }
 return {path:key,key:'path/'+key,name,ids,skillIds,missing}
}
// Use per-instance links here. Two copies of the same spell may have different neighbours.
function topology(bag){
 const map=new Map()
 if(typeof Techniques!=='undefined'&&Techniques.enabled()){
  const t=Techniques.resolve(bag)
  if(['edge','pair','wing'].includes(t.form))map.set('grip/'+t.id+'/'+t.form,{text:t.title,weight:2})
 }
 for(const k of Object.keys(pathLinks(bag)))map.set('path/'+k,{text:paths[k][0],weight:32})
 for(const g of bag.filter(skill)){
  const bond=fusion(g,bag)
  if(bond)map.set('bond/'+Math.min(g.uid,g.mate),{text:bond.name,weight:50})
  for(const item of bag){
   if(support(item)){
    for(const type of linksTo(item,g,bag))map.set('support/'+g.uid+'/'+item.uid+'/'+type,{text:db[type].name+'・'+nameOf(g),weight:6})
   }else if(gearLink(item,g,bag))map.set('gear/'+g.uid+'/'+item.uid,{text:nameOf(item)+'・'+nameOf(g),weight:3})
  }
 }
 return map
}
function layoutDelta(before,after){
 const titles=(a,b)=>[...a].filter(([k])=>!b.has(k)).map(([,v])=>v.text)
 const first=a=>a[0]+(a.length>1?' 等 '+a.length+' 項':'')
 const gained=titles(after,before),lost=titles(before,after)
 return [gained.length?'啟動 '+first(gained):'',lost.length?'暫停 '+first(lost):''].filter(Boolean).join('　')
}
// Searches one piece only. Do not reorder, consume or auto-socket other pieces.
function planMove(choices,want='',onSkill=false){
 const before=topology(inventory)
 let best
 for(const i of choices){
  const other=inventory.filter(o=>o!==i),blocked=new Set(other.flatMap(cells).map(([x,y])=>x+8*y))
  const seen=new Set()
  for(let k=0;k<4;k++){
   const q={...i,r:(i.r+k)%4},shape=mask(q).join('/')
   if(seen.has(shape))continue
   seen.add(shape)
   const shapeCells=offsets(q)
   for(let y=0;y<rows;y++)for(let x=0;x<columns;x++){
    if(!shapeCells.every(([a,b])=>openCell(x+a,y+b)&&!blocked.has(x+a+8*(y+b))))continue
    q.x=x;q.y=y
    const test=other.concat(q)
    if(want&&!pathLinks(test)[want])continue
    if(onSkill&&!other.some(g=>skill(g)&&supports(q,g,test)))continue
    const after=topology(test)
    const bond=skill(i)&&!i.mate&&Voyage.ready('craft')&&other.some(o=>skill(o)&&!o.mate&&edge(o,q)&&skillPairs.some(r=>r.key===pairKey(o.id,q.id)))
    let score=inside(i)?-Math.hypot(i.x-x,i.y-y)*.012:.25
    if(bond)score+=40
    for(const [k,v] of before)if(!after.has(k))score-=2*v.weight
    for(const [k,v] of after)if(!before.has(k))score+=v.weight+(run.tracked===k?60:0)
    if(!best||score>best.score)best={score,i,q:{...q},delta:layoutDelta(before,after)}
   }
  }
 }
 return best
}
function planPath(key){
 const {ids,skillIds,missing}=pathPlan(key)
 if(missing.length||pathLinks()[key])return
 const candidates=owned().filter(i=>ids.includes(i.id)||skillIds.includes(i.id))
 return planMove(candidates,key)
}

