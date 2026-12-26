'use strict'
// The illustrated item is the base. A stamp stores only a prefix and possibly
// a single conditional effect. Rolls and permanent collection entries are
// independent of grid UIDs, upgrade level, temporary sockets and battle RNG.
const Relics=(()=>{
 const traits={
  edge:['鋒銳','攻擊 +8'],heart:['豐沛','生命上限 +20'],shell:['堅實','防禦 +2'],
  wind:['輕盈','翻滾冷卻縮短 0.12 秒'],gleam:['靈巧','技能冷卻縮短 8%']
 }
 const gifts={
  leaf:['新芽','擊倒敵人時回復 6 點生命，每 3 秒一次'],
  tide:['回潮','第三段主攻命中，引發 26 傷害的潮汐波'],
  moon:['螢火','傷害技能首次命中，多獲得一格能量，每 4 秒一次'],
  rime:['霜鎧','翻滾避開預警時，獲得 3 秒的 18 點護盾'],
  sun:['破曉','對精英及首領造成的傷害提高 12%']
 }
 const base=Object.keys(traits),season=Object.keys(gifts),price=3,limit=12
 const shelves=()=>Object.keys(db).filter(id=>/^[AR]/.test(id)&&id!=='R07')
 const available=(id,k,n)=>canWear(id,k)&&(id===guild[k].kit[n].items[0]||shelves().includes(id))
 const baseId=key=>key.slice(0,3)
 const fromKey=key=>({id:baseId(key),stamp:key.slice(4)})
 const toKey=i=>i.id+'-'+i.stamp
 const rare=q=>!!q?.stamp?.includes('.')
 const has=(tag,bag=inventory)=>bag.some(i=>i.mods?.includes(tag)||i.socketBonus?.mods?.includes(tag)||i.stamp?.split('.').includes(tag))
 function describe(q){
  const [a,b]=(q.stamp||'').split('.')
  return traits[a]?[traits[a],gifts[b]].filter(Boolean):[]
 }
 const lines=q=>describe(q).map(([name,copy])=>name+'　'+copy).join('　·　')
 const title=q=>((traits[q.stamp?.split('.')[0]]?.[0]||'')+(q.stamp?'的':''))+db[q.id].name
 const slot=(k,n)=>k+'.'+n
 const read=p=>p.relics||{earned:0,found:[],kept:[],worn:{}}
 const book=()=>profile.relics??=read(profile)
 const balance=(p=profile)=>read(p).earned-price*read(p).kept.length
 const availableKeys=(k=job,n=run.stance,p=profile)=>read(p).found.filter(key=>available(baseId(key),k,n))
 const pool=(k=job,n=run.stance,p=profile)=>availableKeys(k,n,p).filter(key=>!read(p).kept.includes(key))
 function equipped(k=job,n=run.stance,p=profile){
  const key=read(p).worn[slot(k,n)]
  return key?fromKey(key):null
 }
 function imprint(id,k=job,n=run.stance,p=profile){
  const choices=(p.vault||[]).filter(x=>x.id===id)
  const permanent=choices.find(x=>x.key===p.equips?.[slot(k,n)]?.[id])||choices[0]
  if(permanent)return {plus:permanent.plus,mods:[...permanent.mods],origin:permanent.key}
  const i=equipped(k,n,p)
  return i?.id===id?{stamp:i.stamp}:{}
 }
 function markOK(i){
  if(i.socketBonus&&(!i.cut||i.socketBonus.socketBonus||!markOK(i.socketBonus)))return false
  if(i.origin!==undefined&&(!Number.isSafeInteger(i.origin)||i.origin<1||!Array.isArray(i.mods)))return false
  if(i.plus!==undefined&&(!Number.isInteger(i.plus)||i.plus<0||i.plus>5))return false
  if(i.mods!==undefined&&(!Array.isArray(i.mods)||i.mods.length>3||new Set(i.mods).size!==i.mods.length||
     !i.mods.every(m=>base.includes(m)||season.includes(m))))return false
  if(i.stamp===undefined)return true
  if(!Object.hasOwn(db,i.id)||typeof i.id!=='string')return false
  if(!gear(i)||typeof i.stamp!=='string'||i.stamp.length>14)return false
  const a=i.stamp.split('.')
  return base.includes(a[0])&&(a.length===1||a.length===2&&season.includes(a[1]))
 }
 function validCode(code){
  if(typeof code!=='string'||code[3]!=='-'||code.length>18)return false
  const q=fromKey(code)
  return markOK(q)&&jobs.some(k=>guild[k].kit.some(b=>available(q.id,k,b.n)))
 }
 function validProfile(p){
  if(typeof TravelKits!=='undefined'&&!TravelKits.valid(p))return false
  if(p.relics===undefined)return true
  const r=p.relics
  const list=xs=>Array.isArray(xs)&&xs.length<=900&&new Set(xs).size===xs.length
  if(!r||!Number.isSafeInteger(r.earned)||r.earned<0||!list(r.found)||!list(r.kept)||
     !r.found.every(validCode)||!r.kept.every(id=>r.found.includes(id))||
     balance(p)<0||!r.worn||typeof r.worn!=='object'||Array.isArray(r.worn))return false
  return Object.entries(r.worn).every(([key,id])=>{
   const [k,n]=key.split('.')
   return jobs.includes(k)&&['0','1','2'].includes(n)&&key===slot(k,n)&&
    r.kept.includes(id)&&available(baseId(id),k,n)
  })
 }
 function validRun(r,k){
  if(r.boot18!==undefined&&r.boot18!==true)return false
  if(r.seed!==undefined&&(!Number.isSafeInteger(r.seed)||r.seed<0||r.seed>4294967295))return false
  if(r.haul===undefined)return true
  return Array.isArray(r.haul)&&r.haul.length<=limit&&r.haul.every(q=>q&&
   Object.keys(q).every(a=>a==='id'||a==='stamp'||a==='wave')&&Number.isInteger(q.wave)&&q.wave>0&&
   Number.isSafeInteger(q.wave)&&typeof q.id==='string'&&canWear(q.id,k)&&(q.stamp?markOK(q)&&validCode(toKey(q)):q.stamp===undefined&&supplies.includes(q.id)))
 }
 function merge(p,prior,localFirst=false){
  if(typeof TravelKits!=='undefined')TravelKits.merge(p,prior,localFirst)
  if(!prior.relics)return
  const now=read(p),old=read(prior)
  const kept=[...new Set([...old.kept,...now.kept])]
  const worn={...old.worn,...now.worn}
  // Reimporting a backup cannot mint amber from an earlier, unspent balance.
  for(const key of Object.keys(p.packs))if(!now.worn[key])delete worn[key]
  p.relics={earned:Math.max(old.earned,now.earned,kept.length*price),kept,
   found:[...new Set([...old.found,...now.found])],worn}
 }
 function draw(){
  if(!atHome()||modal!=='relics'||profile.clears<2||balance()<price)return null
  const remaining=pool()
  if(!remaining.length)return null
  const result=remaining[Math.floor(Math.random()*remaining.length)]
  book().kept.push(result);saveGame()
  return result
 }
 // A known pattern can be chosen freely. Always keep the basic implement,
 // one skill and the user's original positions for all unaffected pieces.
 function preview(key){
  const k=job,n=run.stance,p=profile,old=equipped(),row=slot(k,n)
  if(key&&(!read(p).kept.includes(key)||!available(baseId(key),k,n)))return null
  const next=key?fromKey(key):null
  const worn={...read(p).worn}
  if(key)worn[row]=key
  else delete worn[row]
  const target={...p,relics:{...read(p),worn}},stock=Voyage.stock(k,n,target)
  const original=Voyage.layout(),keep=original.filter(i=>stock.includes(i.id))
  let packed=keep,added=false
  if(next&&!keep.some(i=>i.id===next.id)){
   const q=vacancy({id:next.id,r:0},keep)
   if(q&&Voyage.valid([...keep,q],k,n,target)){packed=[...keep,q];added=true}
  }
  const ready=!next||packed.some(i=>i.id===next.id)
  const lost=original.find(i=>!packed.includes(i))
  return {old,next,row,worn,packed,ready,lost,added}
 }
 function choose(key){
  if(!atHome()||modal!=='relics')return false
  const plan=preview(key)
  if(!plan)return false
  const r=book(),prev=r.worn
  r.worn=plan.worn
  if(!Voyage.commit(plan.packed)){r.worn=prev;return false}
  return true
 }
 // A gear drop is guaranteed each wave. Each chapter has its own rare suffix.
 // The production seed is saved before the gate opens, so reloading a fight
 // leaves its treasure unchanged. Practice waves and trials have no drops.
 let pickups=[],secured=[],schedule=[]
 const supplies=['C01','C02','C03','C04','C07','S01','S03','S04','S05']
 function prepare(){
  if(typeof TravelKits!=='undefined')TravelKits.depart()
  if(run.seed===undefined)run.seed=(Math.random()*4294967296)>>>0
 }
 function begin(){
  pickups=[];secured=[];schedule=[]
  if(!run.legacyLoot)return
  let seed=(run.seed^Math.imul(wave,2654435761)^Math.imul(terrain.chapter+1,113099))>>>0
  const rng=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
  const pick=xs=>xs[Math.floor(rng()*xs.length)]
  const rareTag='.'+season[terrain.chapter],number=profile.clears
  function stamp(force=false){
   const id=rng()<.42?Voyage.arm(job,run.stance):pick(shelves())
   return {id,stamp:pick(base)+(force||rng()<.21?rareTag:'')}
  }
  schedule.push({when:3+Math.floor(rng()*3),q:number===0?{id:'R01',stamp:'edge'}:
   number===1?{id:Voyage.arm(job,run.stance),stamp:'heart'}:stamp()})
  if(number===1||number>1&&rng()<.5)schedule.push({when:7,q:{id:number===1?'C07':pick(supplies)}})
  if(wave>=5)schedule.push({kind:'elite',q:stamp()})
  if(bossWave)schedule.push({kind:'boss',q:stamp(true)})
 }
 function drop(m){
  if(lab||trial||m.crystal||phase!=='fight')return
  const hits=schedule.filter(e=>e.when===stageStats.kills||e.kind==='elite'&&m.elite||e.kind==='boss'&&m.k===3)
  for(const [j,e] of hits.entries()){
   schedule.splice(schedule.indexOf(e),1)
   pickups.push({x:m.x+j*31,y:m.y-j*9,q:{...e.q,wave},born:elapsed,spin:(stageStats.kills*1.83)%6.28})
  }
 }
 function secure(o){
  if(o.taken)return
  o.taken=elapsed
  secured.push(o.q)
  if(prefs.motion){
   effect('fetch',o.x,o.y,.35,{item:o.q})
   sparkle(o.x,o.y-28,rare(o.q)?'#ffc13d':'#7cffe1',6)
  }
  sound(rare(o.q)?'relicGold':'relic',o.x)
 }
 function tick(){
  if(lab||trial)return
  for(const o of pickups)if(elapsed-o.born>.57&&dist(hero,o)<98)secure(o)
  pickups=pickups.filter(o=>!o.taken)
 }
 function sweep(){
  if(lab||trial)return
  for(const o of pickups)secure(o)
  pickups=[]
 }
 function settle(report){
  if(lab||trial)return
  sweep()
  const r=book(),haul=run.haul??=[]
  let added=0,recycled=0,amber=0
  for(const q of secured){
   if(q.stamp){
    const key=toKey(q)
    if(!r.found.includes(key)){r.found.push(key);added++}
    else amber++
    amber+=rare(q)?2:1
   }
   // Unclaimed things survive the next gate. Never overwrite a player's
   // older decision or an item in the temporary rack.
   if(haul.length<limit)haul.push(q)
   else recycled++
  }
  if(profile.clears===1&&secured.some(q=>q.stamp))amber++
  r.earned+=amber
  if(recycled){gold+=recycled*4;report.gold+=recycled*4}
  report.treasure={added,amber,recycled,quantity:secured.length}
  secured=[];schedule=[]
 }
 return {traits,gifts,rare,has,describe,lines,title,toKey,fromKey,baseId,imprint,price,limit,
  read,balance,availableKeys,pool,equipped,draw,preview,choose,merge,markOK,validProfile,validRun,
  prepare,begin,drop,tick,sweep,settle,
  packField:()=>({pickups,secured,schedule}),
  unpackField:data=>{({pickups,secured,schedule}=data)},get ground(){return pickups},get secured(){return secured}}
})()
