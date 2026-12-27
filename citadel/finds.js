'use strict'
// One deterministic deal per clearing. A reroll never advances a recipe,
// and a preview never rolls, creates an instance or mutates the bag.
const Finds=(()=>{
 const quick={C02:'下一區首招冷卻縮短 1.5 秒',C04:'下一區入場防緩 3 秒'}
 const loose=id=>({id,x:0,y:0,r:0,l:1,uid:-1})
 const chestAhead=()=>terrain.shrines.some(s=>s.kind==='chest'&&s.from>=wave-1&&
  !journey.used.includes(s.i)&&island.trinkets.some(t=>t.key==='chest'&&t.from===s.from&&!t.broken))
 function socket(i,bag=inventory){
  if(!Techniques.enabled()||!support(i)||i.extra)return null
  const rest=bag.filter(o=>o!==i),hand=handPiece(rest),id=discipline().id
  if(!hand||Techniques.book[id][0]!==i.id||equippedCut('T11',rest)||id==='wand'&&!active('G20',rest))return null
  // Prefer an internal notch to an exposed edge. Skill edges always win.
  const spots=new Map()
  for(const [u,v] of cells(hand))for(const [x,y] of [[u+1,v],[u-1,v],[u,v+1],[u,v-1]]){
   const key=x+8*y
   if(openCell(x,y)&&!at(x,y,i,rest))spots.set(key,(spots.get(key)||0)+1)
  }
  for(const [k] of [...spots].sort((a,b)=>b[1]-a[1])){
   const q={...i,x:k%8,y:k>>3}
   const plan=Techniques.resolve(rest.concat(q))
   if(plan.form==='edge'&&plan.from===i.uid)return {spot:q,hand,plan}
  }
  // An unlocked paired portal also counts as a shared edge.
  if(Voyage.rank()>=3)for(let y=0;y<rows;y++)for(let x=0;x<columns;x++){
   const q={...i,x,y}
   if(!fits(q,i,rest)||!Weave.portals(q,hand))continue
   const plan=Techniques.resolve(rest.concat(q))
   if(plan.form==='edge'&&plan.from===i.uid)return {spot:q,hand,plan}
  }
  return null
 }
 function usable(id){
  const i=loose(id)
  if(isCut(i))return !!Adventure8.host(id)
  if(!vacancy(i))return !!quick[id]
  if(!support(i))return true
  const [,,cut,aux]=Schools.info()
  if(id===aux&&equippedCut(cut)&&!active(id))return true
  for(const g of inventory){
   if(!skill(g)||id!=='S12'&&!compatible(id,null,g,inventory))continue
   for(const [u,v] of cells(g))for(const [x,y] of [[u+1,v],[u-1,v],[u,v+1],[u,v-1]]){
    const q={...i,x,y}
    if(openCell(x,y)&&!at(x,y)&&supports(q,g,inventory.concat(q)))return true
   }
  }
  return !!socket(i)
 }
 function purpose(id){
  if(id==='C04')return 'escape'
  if(id==='C02')return 'speed'
  if(id==='C07')return 'chest'
  if(/^G/.test(id))return 'skill'
  if(/^S/.test(id))return 'support'
  if(/^T/.test(id))return 'cut'
  return id[0]
 }
 function table(){
  const natural=marketRoll===0,old=natural?[]:run.shelf||[],out=Array(4).fill(null)
  const random=Adventure8.dice(81+marketRoll),recent=new Set((run.lastShelves||[]).flat())
  const pinned=natural?null:run.lock
  if(natural){delete run.lock;run.fork=0}
  if(old[pinned])out[pinned]=old[pinned]
  const cache=new Map(),fits=id=>{
   if(!cache.has(id))cache.set(id,usable(id))
   return cache.get(id)
  }
  const key=chestAhead()&&!active('C07',owned())
  const pool=Object.keys(db).filter(id=>/^[WGARTSC]/.test(id)&&canWear(id)&&
   (id[0]!=='T'||Voyage.ready('cuts')&&Adventure8.host(id)&&!equippedCut(id))&&
   (id!=='C05'||!run.revived)&&(id!=='C07'||key))
  const free=id=>pool.includes(id)&&!out.includes(id)&&!old.includes(id)
  const kind=keys=>pool.filter(id=>keys.includes(id[0]))
  const fresh=arr=>arr.filter(id=>!active(id,owned()))
  const choose=ids=>{
   const sum=ids.reduce((n,id)=>n+(recent.has(id)?1:4),0)
   let t=random()*sum
   for(const id of ids)if((t-=recent.has(id)?1:4)<0)return id
  }
  function fill(j,...groups){
   if(out[j])return
   for(const list of groups){
    const ids=[...new Set(list.filter(free))]
    // Lazy rejection avoids an exhaustive packing search on every option.
    while(ids.length){
     const id=ids.length===1?ids[0]:choose(ids)
     if(fits(id)){out[j]=id;return}
     ids.splice(ids.indexOf(id),1)
    }
   }
  }
  const id=discipline().id,gem=Techniques.book[id][0],lead=orderedSpells()[0]
  const protect=[]
  Pursuit.reserve(natural,out,protect)
  const wish=wishedId()
  let reserved=-1
  if(natural&&wish&&Pursuit.returned()?.item.id===wish){
   run.wish15={id:wish,key:run.tracked,wave,miss:false}
   reserved=run.lock
  }else if(natural&&wish&&free(wish)&&fits(wish)){
   const prev=run.wish15
   if(prev?.wave!==wave||prev.id!==wish||prev.key!==run.tracked){
    const forced=prev?.key===run.tracked&&prev.id===wish&&prev.miss
    run.wish15={id:wish,key:run.tracked,wave,miss:!forced&&Adventure8.dice(793)()>=.5}
   }
   if(!run.wish15.miss){
    reserved='WAR'.includes(wish[0])?0:wish[0]==='G'?1:2
    if(out[reserved])reserved=out.indexOf(null)
    out[reserved]=wish
   }else pool.splice(pool.indexOf(wish),1)
  }
  const starter=natural&&wave===2&&profile.clears<=1
  const turn=natural&&wave===3&&profile.clears===2
  const bonds=guildBonds.filter(r=>usableRule(r)&&[r.a,r.b].includes(lead?.id)).flatMap(r=>[r.a,r.b])
  const compatibleIds=kind('S').filter(id=>lead&&id!=='S12'&&compatible(id,null,lead,inventory))
  const teaching=['S01','S08','S07','S05','S09','S10','S04'].filter(id=>compatibleIds.includes(id))
  const signature=fresh(profession().signature)
  const [, ,cut,aux]=Schools.info()
  const direction=run.encounter?.path?kind('W'):kind('GS')
  if(natural&&run.hunt9){
   const j=[0,3,1,2].find(k=>!out[k])
   fill(j,kind(run.hunt9))
   if(out[j]?.[0]===run.hunt9)protect.push(j)
   delete run.hunt9
  }
  if(natural&&pool.includes(profile.pinned8))fill(out[3]?0:3,[profile.pinned8])
  if(out.includes(profile.pinned8))protect.push(out.indexOf(profile.pinned8))
  if(natural&&wave===3&&id==='wand'&&!active('G20'))fill(out[1]?0:1,['G20'])
  if(starter){
   fill(3,['C07'])
   fill(0,['A05'],['A01','A03'],kind('R'))
   fill(1,id==='longbow'?['G23']:id==='wand'?['G20']:[],signature,fresh(kind('G')))
   fill(2,compatibleIds.includes(gem)?[gem]:[],[teaching[0]],teaching,compatibleIds)
  }
  if(turn){
   if(id==='longbow'&&active('S01'))fill(0,['W26'])
   fill(1,id==='longbow'?fresh(['G23']):[],fresh(bonds),signature)
  }
  // Reserve only a genuinely free bonus slot. Draw the baseline hand first
  // so the school hint cannot consume the equipment or recipe dice.
  const hint=natural&&!turn?(window.Tide?.enabled()?[3,2,1,0]:[3,2]).find(k=>!out[k]&&!protect.includes(k)&&reserved!==k):undefined
  if(natural&&wave===3)fill(3,['T01','T02','T09'].filter(id=>lead&&accepts(id,lead)),kind('T'))
  if(natural&&wave===4)fill(3,['T09'])
  // Different solutions to the next encounter. Existing school and route
  // hints change the pool, never combat strength or a fixed menu price.
  if(hero.hp<hero.max*.58)fill(0,fresh(['C01','C03']),['C03'])
  if(run.encounter?.route15){
   if(run.encounter.path)fill(0,discipline().items.filter(k=>!active(k)),fresh(kind('W')),kind('W'))
   else fill(1,fresh(bonds),signature,fresh(kind('G')),kind('G'))
  }
  if(!starter&&natural&&wave===2&&random()<.5)fill(3,['C07'])
  fill(2,fresh([gem]),fresh(compatibleIds),compatibleIds,kind('S'))
  // The lead's bond used to win every time, even after deliberately
  // passing it. Once the first chapter is clear, let a second look or
  // two recent passes surface another usable skill. Reserved picks,
  // route rewards and the starter lesson have already taken their slot.
  if(profile.completed&&!out[1]&&(!natural||wave>3&&recent.size)){
   const alternate=fresh(kind('G')).filter(id=>!recent.has(id))
   const partners=fresh(bonds).filter(id=>!recent.has(id))
   fill(1,...(natural?[partners]:[]),alternate)
  }
  fill(1,fresh(bonds),signature,fresh(kind('G')),kind('G'))
  if(natural&&wave>=3&&random()<.48)fill(3,fresh([cut,aux]))
  fill(0,run.encounter?.path?discipline().items:[],fresh(kind('AR')),kind('AR'),kind('C'))
  fill(3,run.encounter?.path?fresh(direction):[],kind('T'),fresh(['C07','C05','C02','C04']),fresh(direction))
  for(let j=0;j<4;j++)if(!out[j]){
   fill(j,pool)
   if(!out[j])out[j]=choose(pool.filter(free))
  }
  if(hint!==undefined){
   const focus=window.Tide?.enabled()?TideKit.seek(pool):Resonance.seek(pool)
   const existing=out.findIndex(id=>focus.includes(id))
   if(existing>=0)protect.push(existing)
   else{
    const options=focus.filter(id=>free(id)&&(fits(id)||window.Tide?.enabled()&&stash.includes(null)))
    if(options.length){
     out[hint]=Adventure8.choice(options,Adventure8.dice(1814))
     protect.push(hint)
    }
   }
  }
  if(reserved>=0)protect.push(reserved)
  Pursuit.offerPair(out,protect,pool)
  // A completely full bag still has two distinct actions. These one-shot
  // supplies are consumed explicitly on the field. Never discard an owner.
  const useful=v=>fits(v)||Pursuit.invite()?.pair.includes(v)
  const actions=()=>new Set(out.filter(v=>v&&useful(v)).map(purpose))
  for(const item of Object.keys(quick)){
   if(actions().size>=2||out.includes(item))continue
   const slot=out.findIndex((v,j)=>j!==pinned&&j!==reserved&&!protect.includes(j)&&(!useful(v)||out.some((w,k)=>k!==j&&purpose(w)===purpose(v))))
   if(slot>=0)out[slot]=item
  }
  offers=out;run.shelf=[...out]
  Weave.deal()
  run.protected15=[...new Set([reserved,pinned,...protect].filter(j=>Number.isInteger(j)&&j>=0))]
 }
 function takeQuick(i){
  if(!Techniques.enabled()||i!==storeItem||!buyAllowed()||!quick[i.id]||vacancy(i))return false
  checkpoint();pay();run.supply15=i.id;resetChoice();changed();sound('drop');say(quick[i.id])
  return true
 }
 function change(i,weapon=true){
  if(!inside(i)||!support(i)||!prep()||modal||drag||atHome())return false
  const q=weapon?socket(i)?.spot:FirstSteps.suggestion(i,true)?.spot
  if(!q)return false
  return commitPlacement(i,q)
 }
 return {socket,table,usable,purpose,chestAhead,quick,takeQuick,change}
})()
