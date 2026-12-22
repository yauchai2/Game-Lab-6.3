'use strict'
const Weave=(()=>{
 const grades=['普通','魔法','稀有','史詩','傳奇']
 const colors=['#796852','#2372b8','#9f6100','#874ac4','#d04709']
 const legends=[
  ['回音之劍','命中兩秒後，在原處重演斬擊。'],
  ['萬雷長弓','連接兩次命中位置，造成電網傷害。'],
  ['冰封法典','擊殺時留下會引爆的冰柱。'],
  ['不歸之盾','擲盾彈射，接回時獲得護盾。'],
  ['狂戰之斧','重擊劈出三道向外延伸的裂隙。'],
  ['影舞雙刃','翻滾留下爆破殘影。'],
  ['逆流沙漏','重擊時回到三秒前的安全位置，回復當時生命，冷卻 15 秒。'],
  ['貪婪寶箱','背包保留六格空間時，下一批至少一件史詩。']
 ]
 const sigils=[
  [3,2,'焰','熔爐 · 命中留下火場'],[4,3,'雪','寒冰 · 翻滾冰環'],
  [2,2,'雷','導電 · 與隔一格的物品連線放電'],[5,3,'響','共鳴 · 輔助寶石令施法追加靈體'],
  [1,1,'門','傳送 · 與另一端視為相鄰'],[6,4,'門','傳送 · 與另一端視為相鄰']
 ]
 function unlocked(n){return !!(profile.completed&(1<<[0,0,1,2,3,3][n]))}
 function portals(i,j){
  if(!unlocked(4)||!i||!j)return false
  const on=(o,n)=>cells(o).some(([x,y])=>x===sigils[n][0]&&y===sigils[n][1])
  return on(i,4)&&on(j,5)||on(i,5)&&on(j,4)
 }
 function pattern(){
  const v=sigils.map(([x,y],n)=>unlocked(n)&&at(x,y))
  const w=handPiece(),all=inventory.filter(o=>o!==w)
  const fire=inventory.filter(o=>tagged(o,'火焰')||o.cut==='T02')
  const hasLine=fire.some(i=>cells(i).some(([x,y])=>[[1,0],[0,1]].some(([dx,dy])=>{
   const b=at(x+dx,y+dy),c=at(x+2*dx,y+2*dy)
   return b&&c&&new Set([i,b,c]).size===3&&fire.includes(b)&&fire.includes(c)
  })))
  return {fire:!!v[0],ice:!!v[1],arc:!!v[2]&&!!at(4,2)&&v[2]!==at(4,2),echo:!!v[3]&&support(v[3]),portal:!!v[4]&&!!v[5]&&v[4]!==v[5],
   line:hasLine,fort:!!w&&all.filter(o=>o.id[0]==='A'&&edge(w,o)).length>=4,
   frost:inventory.some(i=>tagged(i,'寒冰')&&all.some(j=>tagged(j,'雷電')&&edge(i,j))),
   twins:job==='assassin'&&inventory.some(i=>i.id[0]==='W'&&cells(i).some(([x,y])=>{const b=at(7-x,y);return b&&b!==i&&b.id[0]==='W'})),
   solo:!!w&&all.length>0&&!all.some(o=>edge(w,o))}
 }
 function paint(){
  sigils.forEach(([x,y,t],n)=>{
   if(!unlocked(n)||!openCell(x,y))return
   const p=cell(x+.5,y+.5)
   rounded(ui,p.x-23,p.y-23,46,46,10,['#ffcd90','#b5e9ff','#ffef99','#e9c6ff','#9de3ce','#9de3ce'][n])
   label(ui,t,p.x,p.y,16,'#754223','#fff7e4',2)
  })
 }
 function deal(){
  const rng=Adventure8.dice(601+marketRoll)
  const old=run.roll11||[]
  run.roll11=offers.map((id,j)=>{
   const p=rng(),myth=Math.floor(rng()*legends.length)
   const promised=Pursuit.quality(j)
   if(promised)return promised
   if(marketRoll&&j===run.lock&&old[j]?.id===id)return old[j]
   const grade=p<.45?0:p<.75?1:p<.92?2:p<.99?3:4
   return {id,grade,myth}
  })
  if((run.dry11>=4||run.lucky11)&&!run.roll11.some(q=>q.grade>=3))run.roll11[run.lock===3?2:3].grade=3
 }
 function roll(j){
  const q=run?.roll11?.[j]
  return phase==='shop'&&!lab&&q&&q.id===offers[j]?q:null
 }
 const desc=q=>q?.grade===4?legends[q.myth].join(' · '):['','命中威力 +3%','威力 +3% · 起始護盾 +6','起始護盾 +6 · 施法喚出光靈'][q?.grade]||''
 function adorn(i,j){const q=roll(j);if(q?.grade)i.rune11={...q};if(q?.grade===4)sound('myth11')}
 function draft(j,x){
  const q=roll(j)
  if(!q?.grade)return
  rounded(ui,x+10,456,38,19,9,colors[q.grade]);label(ui,grades[q.grade],x+29,466,13,'#fff','#643720',1)
 }
 function equip(){
  const list=inventory.flatMap(i=>[i.rune11,i.socket11]).filter(Boolean)
  const has=n=>list.some(q=>q.grade===4&&q.myth===n)
  const shape=pattern()
  const free=Voyage.growth().count-inventory.reduce((a,i)=>a+cells(i).length,0)
  if(!lab&&!trial)run.lucky11=has(7)&&free>=6
  return {shape,has,epic:list.some(q=>q.grade===3),ward:6*list.filter(q=>q.grade===2||q.grade===3).length+(shape.fort?28:0),
   boost:1+.03*list.filter(q=>q.grade===1||q.grade===2).length+(shape.solo?.04:0)}
 }
 function guide(box){
  const g=node('details',box)
  node('summary',g,'背包陣式與品質')
  const s=pattern()
  const names=['熔爐','寒冰','導電','共鳴','傳送','火線','堡壘','碎冰','雙刃','孤狼']
  textLine(g,'生效中 · '+(Object.values(s).flatMap((v,i)=>v?[names[i]]:[]).join('、')||'未連線'))
  for(const [n,[x,y,t,copy]] of sigils.entries())textLine(g,String.fromCharCode(65+x)+(y+1)+'　'+copy+(unlocked(n)?'':' · 第 '+[1,1,2,3,4,4][n]+' 章後解鎖'))
  textLine(g,'三件火焰連線可穿透。四件防具貼着武器獲盾。冰雷相鄰觸發冰爆。刺客雙武器左右對稱可追斬。武器留空邊加 4% 威力。')
  textLine(g,'每格基礎機率 · 普通 45%　魔法 30%　稀有 17%　史詩 7%　傳奇 1%。連續四區未見史詩或傳奇，下一區至少一件史詩。品質只限旅途，消耗品使用後效果結束。')
  for(const [name,d] of legends)textLine(g,name+' · '+d)
 }
 function validDeal(q){
  return q&&Object.hasOwn(db,q.id)&&[0,1,2,3,4].includes(q.grade)&&Number.isInteger(q.myth)&&q.myth>=0&&q.myth<legends.length
 }
 return {paint,pattern,guide,portals,deal,roll,desc,adorn,draft,equip,grades,validDeal}
})()
