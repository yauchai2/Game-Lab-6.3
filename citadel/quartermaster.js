'use strict'
// A plan describes a destination. Offers, prices, occupied cells, available
// materials and the player's existing recipe pin still decide each purchase.
const Quartermaster=(()=>{
 const routes={
  sword:['storm','G04','G11','W22'],lance:['tide','G11','G04','W28'],buckler:['aegis','G07','G08','W24'],
  axe:['cinder','G02','G04','W27'],maul:['storm','G04','G02','W06'],fist:['zephyr','G05','G06','W33'],
  wand:['glacier','G03','G12','W08'],orb:['aurora','G06','G05','W23'],codex:['storm','G04','G11','W29'],
  longbow:['glacier','G03','G12','W25'],shortbow:['grove','G09','G10','W30'],crossbow:['zephyr','G03','G12','W31'],
  daggers:['tide','G11','G04','W21'],stars:['aurora','G06','G05','W17'],crescent:['zephyr','G05','G06','W32']
 }
 const route=()=>routes[discipline().id]
 const path=()=>pathPlan(route()[0])
 const armRule=()=>gearPairs.find(r=>r.out===route()[3])
 const skillRule=()=>skillPairs.find(r=>r.key===pairKey(route()[1],route()[2]))
 const joins=(r,a,b)=>r&&r.key===pairKey(a.id,b.id)
 const hostFor=id=>inventory.filter(i=>!i.cut&&accepts(id,i)).sort((a,b)=>Number(b===handPiece())-Number(a===handPiece()))[0]
 function usefulPair(a,b){
  if(a.mate&&a.mate===b.uid)return 900
  if(gear(a)&&gear(b)&&!a.cut&&!b.cut){
   if(joins(armRule(),a,b))return 170
   if(a.id===b.id&&a.l===b.l&&a.l<3)return 120
  }
  if(!a.mate&&!b.mate&&skill(a)&&skill(b)&&skillPairs.some(r=>joins(r,a,b)))return 140
  if(support(a)&&support(b)&&!a.extra&&!b.extra){
   if(supportPairs.some(r=>joins(r,a,b)))return 110
   if(Voyage.ready('cuts')&&cutPairs.some(r=>joins(r,a,b)&&hostFor(r.out)))return 85
  }
  if(skill(b))[a,b]=[b,a]
  if(!skill(a))return 0
  if(support(b))return parts(b).reduce((n,id)=>n+(id==='S12'||compatible(id,b,a,inventory)?18:0),0)
  if(pathHint(a,b)){
   const p=paths[route()[0]]
   return p[2].split(' ').includes(b.id)&&tagged(a,p[1])?180:100
  }
  const rule=weaponRules[b.id]
  return rule&&(rule[1]==='通用'||tagged(a,rule[1]))?10:0
 }
 // Cache the 56 cells in two 32-bit masks. Border masks allow the search
 // to check all candidate rotations without re-reading the DOM or board.
 function placements(i){
  const seen=new Set(),out=[]
  for(let r=0;r<4;r++){
   const q={...i,r},shape=mask(q).join('/')
   if(seen.has(shape))continue
   seen.add(shape)
   const points=offsets(q)
   for(let y=0;y<rows;y++)for(let x=0;x<columns;x++){
    if(!points.every(([a,b])=>openCell(x+a,y+b)))continue
    const bits=[0,0,0,0]
    for(const [a,b] of points){
     const l=x+a,t=y+b,k=l+8*t
     bits[k>>5]|=1<<(k&31)
     for(const p of [l?k-1:-1,l<7?k+1:-1,k+8,k-8])if(p>=0&&p<56)bits[2+(p>>5)]|=1<<(p&31)
    }
    out.push({x,y,r,bits,score:(i.x===x&&i.y===y&&i.r===r?.5:0)-.04*(Math.abs(x-3.5)+Math.abs(y-3))})
   }
  }
  return out
 }
 function arrange(){
  const all=owned(),hand=handPiece(all),lead=orderedSpells()[0],p=path()
  const value=i=>i===hand||i===lead?1000:p.skillIds.includes(i.id)?970:p.ids.includes(i.id)?960:i.mate?900:i.cut||i.extra?170:
   route().includes(i.id)||p.ids.includes(i.id)?150:i.stamp==='heart'?130:
   skill(i)?95:support(i)?82:i.id==='C01'&&hero.hp<hero.max*.65?108:
   i.id===bought?72:gear(i)?55:20
  const priority=new Map(all.map(i=>[i,value(i)]))
  // Grow a bonded pair together. Filling the last free neighbour with
  // another piece would mute the player's combo even with both gems packed.
  const items=[]
  for(const i of all.slice().sort((a,b)=>priority.get(b)-priority.get(a)||db[b.id].area-db[a.id].area||a.uid-b.uid)){
   if(items.includes(i))continue
   items.push(i)
   const mate=i.mate&&byId(i.mate,all)
   if(mate&&!items.includes(mate))items.push(mate)
  }
  let beam=[{lo:0,hi:0,placed:[],score:0,held:0}]
  for(const [j,item] of items.entries()){
   const opts=placements(item),links=[]
   for(let k=0;k<j;k++){
    const score=usefulPair(item,items[k])
    if(score)links.push([k,score])
   }
   const best=[]
   function keep(s,o,score){
    if(best.length>=12&&best[11].score>=score)return
    const entry={score,lo:s.lo|(o?.bits[0]||0),hi:s.hi|(o?.bits[1]||0),held:s.held+(!o?1:0),placed:s.placed.concat(o)}
    let n=best.length
    while(n&&best[n-1].score<score)n--
    best.splice(n,0,entry)
    if(best.length>12)best.pop()
   }
   for(const s of beam){
    for(const o of opts){
     const bits=o.bits
     if((bits[0]&s.lo)||(bits[1]&s.hi))continue
     let gain=o.score
     for(const [k,w] of links){
      const v=s.placed[k]?.bits
      if(v&&((v[0]&bits[2])||(v[1]&bits[3])))gain+=w
     }
     keep(s,o,s.score+gain)
    }
    if(s.held<slots&&item!==hand&&item!==lead&&!item.mate)keep(s,null,s.score-priority.get(item))
   }
   beam=best
   if(!beam.length)return false
  }
  for(const option of beam){
   const bag=[],held=[]
   items.forEach((i,k)=>{
    const o=option.placed[k]
    if(o)bag.push({...i,x:o.x,y:o.y,r:o.r})
    else held.push(i)
   })
   if(!bag.every(i=>fits(i,i,bag)&&(!i.mate||fusion(i,bag))))continue
   if(inventory.length===bag.length&&bag.every(i=>{const a=byId(i.uid);return a&&a.x===i.x&&a.y===i.y&&a.r===i.r}))return false
   checkpoint();resetChoice()
   inventory=bag;stash=held.concat(Array(slots-held.length).fill(null));changed()
   return true
  }
  return false
 }
 function goal(){
  const w=armRule(),g=skillRule(),p=path()
  if(w&&usableRule(w)&&!active(w.out,owned())&&missingFor(w).length===1&&owned().some(i=>!i.cut&&[w.a,w.b].includes(i.id)))return w
  if(p.missing.length)return p
  const bond=guildBonds.find(r=>usableRule(r)&&missingFor(r).length===1&&inventory.some(i=>!i.mate&&[r.a,r.b].includes(i.id)))
  if(bond)return bond
  if(g&&usableRule(g)&&missingFor(g).length===1)return g
  if(w&&usableRule(w)&&!active(w.out,owned())&&missingFor(w).length===2)return w
  return supportPairs.find(r=>missingFor(r).length===1&&[r.a,r.b].every(id=>inventory.some(i=>skill(i)&&compatible(id,null,i,inventory))))
 }
 function shopping(){
  const all=owned(),want=wishedId(),p=path(),g=goal()
  const offerScore=(id,j)=>{
   if(payable(j)>gold||!canWear(id))return -Infinity
   if(wave===2&&j===2&&!marketRoll&&inventory.some(i=>skill(i)&&compatible(id,null,i,inventory)))return 500
   if(id===want)return 300
   if(wave===3&&skill({id})&&inventory.some(i=>!i.mate&&guildBonds.some(r=>r.key===pairKey(i.id,id))))return 265
   if(id===missingFor(g).at(0))return 240
   if(p.missing.includes(id))return 195
   if(route().includes(id)&&!active(id,all))return 145
   const item={id,l:1}
   if(isCut(item)){
    const host=hostFor(id)
    if(!host||all.some(i=>i.cut===id))return -10
    const w=armRule()
    if(!active(w.out,all)&&[w.a,w.b].includes(host.id))return 9
    return id==='T09'?55:98
   }
   if(id==='C01'&&hero.hp<hero.max*.55&&!active(id))return 160
   const pair=Math.max(0,...all.map(i=>usefulPair(i,item)))
   if(pair>=85)return pair+24
   if(active(id,all))return 1
   if(skill(item))return (profession().signature.includes(id)?78:46)+pair*.4
   if(support(item))return pair?71:10
   if(gear(item))return discipline().items.includes(id)?95:branchOf(id)?23:48
   return id==='C05'?55:19
  }
  const list=offers.map((id,j)=>({id,j,score:offerScore(id,j)})).sort((a,b)=>b.score-a.score)
  for(const {id,j,score} of list){
   if(!Number.isFinite(score))continue
   chooseShop(j)
   const i=storeItem,host=isCut(i)&&hostFor(id)
   const q=host?null:vacancy(i),slot=q?-1:stash.indexOf(null)
   if(host?socketGem(i,host):((q||slot>=0)&&commitPlacement(i,q,slot)))return nameOf(i)
   resetChoice()
  }
 }
 function forge(){
  if(!Voyage.ready('craft'))return
  const entries=availableCrafts()
  function grade(e){
   if(e.tab===0)return e.rule.weave?155:140
   if(e.rule.key==='level')return 98
   if(e.tab===1)return e.rule.out===route()[3]&&!active(e.rule.out,owned())?130:0
   if(e.tab===2)return 100
   if(e.tab===4)return Voyage.ready('cuts')&&hostFor(e.rule.out)&&!owned().some(i=>i.cut===e.rule.out)?86:0
   if(e.rule.key==='infuse')return 65
   if(e.rule.key==='sew')return 62
   if(e.rule.key==='brew'&&!active('C01',owned())&&hero.hp<hero.max*.8)return 60
   return 0
  }
  const e=entries.filter(e=>grade(e)>0).sort((a,b)=>grade(b)-grade(a))[0]
  if(!e)return
  const name=craftName(e)
  performCraft(e)
  return name
 }
 function loot(){
  const haul=run.haul||[]
  const q=haul.find(q=>q.stamp&&inventory.some(i=>i.id===q.id&&!i.stamp))||
   haul.find(q=>q.stamp&&(discipline().items.includes(q.id)||path().ids.includes(q.id)||Relics.rare(q))&&vacancy({id:q.id,r:0}))
  if(!q)return
  const where=inventory.some(i=>i.id===q.id&&!i.stamp)?'inscribe':'pack'
  Spring.claim(q,where,true)
  return db[q.id].name
 }
 function socket(){
  if(!Voyage.ready('cuts'))return
  for(const i of owned())if(isCut(i)){
   const host=hostFor(i.id)
   if(host&&socketGem(i,host))return nameOf(i)
  }
 }
 function boon(){
  const choice=hero.hp<hero.max*.65?['oak','harvest','dawn']:['mage','warrior'].includes(job)?['arcane','breeze','sword']:['sword','breeze','arcane']
  return choice.find(k=>run.choices.includes(k))||run.choices[0]
 }
 let pin=null
 function plan(){
  if(!Voyage.ready('craft')||wave>Dungeons.size())return
  if(run.tracked&&run.tracked!==pin)return
  const target=goal()
  if(target&&run.tracked!==target.key){
   applyWish(target,true);pin=run.tracked
   return target.name
  }
 }
 function camp(){
  const steps=[['收取',loot],['選取',()=>!bought&&shopping()],['編排',arrange],
   ['合成',forge],['鑲嵌',socket],['合成',forge],['鑲嵌',socket],['整理',arrange],['追蹤',plan]]
  return ()=>{
   while(steps.length){
    const [verb,work]=steps.shift(),result=work()
    if(!result)continue
    if(result!==true)return verb+' · '+result
    const links=pathLinks(),key=route()[0]
    if(links[key])return '流派 · '+paths[key][0]
    const linked=inventory.find(i=>skill(i)&&inventory.some(b=>supports(b,i)))
    return linked?'輔助 · '+nameOf(linked):'背包已整理'
   }
  }
 }
 function castIndex(d){
  let best=-1,weight=-Infinity
  for(const [j,s] of skills.entries()){
   if(!s.mine&&(s.cd>0||s.i.id==='G08'&&!canHeal(s)))continue
   const mate=related(s)
   const close=['G17','G26','G12','G05'].includes(s.i.id)&&s.form!=='T03'
   if(close&&d>Math.max(140,s.r+25)&&!s.mine)continue
   let score=s.mine?150:mate?.weaveUntil>elapsedFight?130:s.pair?55:32
   if(s.i.id==='G08'&&hero.hp<hero.max*.55)score+=100
   if(profession().signature.includes(s.i.id))score+=14
   if(s.i.id==='G07'&&hero.shield>10)score-=45
   if(score>weight){best=j;weight=score}
  }
  return best
 }
 return {camp,boon,arrange,route,castIndex}
})()
