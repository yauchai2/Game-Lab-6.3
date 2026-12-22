'use strict'
// A promise belongs to a field offer, never an inventory instance. The next
// clearing can reserve exactly one slot. Travel, combat and undo serialize
// only small value objects. Nothing rolls until the existing deal boundary.
const Pursuit=(()=>{
 const pairs={
  sword:['W09','G15'],lance:['W09','G13'],buckler:['W03','G13'],
  axe:['W05','G18'],maul:['W11','G16'],fist:['W05','G16'],
  wand:['W01','G20'],orb:['W16','G19'],codex:['W01','G19'],
  longbow:['W26','G23'],shortbow:['W19','G22'],crossbow:['W26','G22'],
  daggers:['W15','G26'],stars:['W15','G25'],crescent:['W13','G25']
 }
 const schedule={4:[3],6:[5],8:[3,7],10:[3,6,9],12:[3,7,11]}
 function windowOpen(){
  const n=Dungeons.size()
  if(!schedule[n]?.includes(wave)||isBoss())return false
  const previous=run.record.filter(r=>r.pursuit?.go)
  return previous.length<(n===12?3:n===10?2:1)
 }
 const enabled=()=>run?.rules16===1&&Techniques.enabled()&&!lab&&!trial
 const variant=()=>bridge16||'duel'
 const invite=()=>enabled()&&run.offer16?.wave===wave?run.offer16:null
 const ticket=()=>enabled()&&run.hunt16?.wave===wave?run.hunt16:null
 const returned=()=>enabled()&&run.return16?.wave===wave?run.return16:null
 const held=()=>ticket()?.item
 const other=id=>invite()?.pair.includes(id)?invite().pair.find(q=>q!==id):null
 const gearName=id=>id==='W26'?'短弓':id==='W19'?'長弓':db[id]?.name||''
 const canFit=id=>Finds.usable(id)||!!Packing.plan({id,l:1,r:0,uid:-1,x:0,y:0})
 function reserve(natural,out,protect){
  if(!enabled())return
  delete run.offer16
  if(!natural){
   if(returned()&&run.lock===returned().slot)protect.push(run.lock)
   else delete run.return16
   return
  }
  const h=run.hunt16
  delete run.hunt16
  if(h?.entered&&h.go&&h.wave+1===wave){
   run.return16={slot:h.item.id[0]==='W'?0:1,wave,item:{...h.item}}
  }
  const ret=returned()
  if(!ret){delete run.return16;return}
  run.lock=ret.slot;out[ret.slot]=ret.item.id;protect.push(ret.slot)
 }
 function offerPair(out,protectedSlots,pool){
  if(!enabled()||variant()==='plain'||marketRoll||returned()||!handPiece()||
     !windowOpen()||Adventure8.routes()&&!(Dungeons.size()===10&&wave===6&&run.namedFork15!==wave)||
     run.lastPick!==wave-1||run.road9?.wave===wave)return
  const style=discipline().id
  const revisit=journey.route.mode!==0
  if(!revisit&&style==='longbow'&&wave===3&&(!active('S01')||handPiece().id!=='W19'||equippedCut('T11')))return
  const pattern=pairs[style]
  // On the second island a completed skill pair often leaves no useful
  // weapon to chase. A matching spare can upgrade an uncut basic weapon.
  const twin=id=>Dungeons.size()===6&&wave===5&&id[0]==='W'&&
   inventory.some(i=>i.id===id&&i.l===1&&!i.cut&&!i.extra)
  const available=id=>pool.includes(id)&&(!active(id,owned())||twin(id))&&id!==wishedId()&&
   !protectedSlots.some(j=>out[j]===id)&&canFit(id)
  let pair=pattern.slice()
  // By the second island the starter bond often already exists. Pick a
  // missing piece from this profession, favouring an immediate recipe.
  // Never reenact a promise from a previous leg, even if the item was used.
  // On a replay the city kit or tracked recipe can already contain the
  // opening pair. Keep the track and look for a playable alternative.
  if(wave>=5||revisit&&!pattern.every(available)){
   const seen=new Set(run.record.flatMap(r=>r.pursuit?[r.pursuit.id,r.pursuit.taken]:[]))
   const parts=new Set([...gearPairs,...guildBonds].filter(r=>usableRule(r)&&missingFor(r).length===1).flatMap(missingFor))
   const options=Object.keys(Scout.patterns).filter(id=>canWear(id)&&!seen.has(id)&&available(id))
   const interest=id=>6*twin(id)+4*parts.has(id)+2*pattern.includes(id)+Number(out.includes(id))
   options.sort((a,b)=>interest(b)-interest(a))
   pair=['W','G'].map(k=>options.find(id=>id[0]===k))
   if(pair.includes(undefined))return
  }else if(!pair.every(available))return
  const choices=out.slice(),busy=new Set(protectedSlots)
  pair.forEach(id=>{if(choices.includes(id))busy.add(choices.indexOf(id))})
  for(const id of pair){
   if(choices.includes(id))continue
   const order=id[0]==='W'?[0,3,1,2]:[1,3,0,2]
   const j=order.find(n=>!busy.has(n))
   if(j==null)return
   choices[j]=id;busy.add(j)
  }
  if(new Set(choices).size!==4)return
  out.splice(0,4,...choices)
  for(const id of pair)protectedSlots.push(out.indexOf(id))
  run.offer16={pair,wave}
 }
 function claim(id){
  const next=other(id)
  if(!next)return
  const q=run.roll11?.[offers.indexOf(next)]
  if(q?.id!==next||!Weave.validDeal(q))return
  run.hunt16={wave,taken:id,item:{...q},go:false,entered:false,mode:variant()}
  if(!challenge8)run.hunt16.sketch=Retrace.sketch(id,next)
 }
 function choose(go,quiet=false){
  const h=ticket()
  if(!h||h.entered||modal||drag||!bought||!['shop','fight'].includes(phase))return false
  if(h.go===!!go)return true
  h.go=!!go
  if(phase==='shop'){
   for(const s of historyStack)if(s.run.hunt16?.wave===wave)s.run.hunt16.go=h.go
   saveGame()
  }
  if(!quiet)sound(go?'pick':'drop')
  return true
 }
 function enter(){
  const h=ticket()
  if(!h||h.entered)return
  h.entered=true
  stageStats.pursuit={id:h.item.id,taken:h.taken,grade:h.item.grade,mode:h.mode,go:h.go,
   spawned:false,shots:0,hits:0,avoided:0,counter:'',turned:0}
 }
 function lock(j){
  const ret=returned()
  if(!ret)return false
  if(j!==ret.slot){say('先解除'+gearName(ret.item.id)+'，才能換一件保留');return true}
  delete run.return16
  for(const s of historyStack)delete s.run.return16
  return false
 }
 function quality(j){
  const ret=returned()
  return ret&&ret.slot===j&&ret.item.id===offers[j]?{...ret.item}:null
 }
 function valid(s){
  const r=s.run,h=r.hunt16,b=r.return16,a=r.offer16
  if(r.rules16==null)return !h&&!b&&!a
  if(r.rules16!==1||r.rules15!==1||!Array.isArray(r.record)||r.record.some(z=>!z||typeof z!=='object'))return false
  const match=q=>{
   if(!Weave.validDeal(q)||!canWear(q.id,s.job)||!Array.isArray(r.roll11))return false
   const deal=r.roll11[s.offers.indexOf(q.id)]
   return deal?.id===q.id&&deal.grade===q.grade&&deal.myth===q.myth
  }
  if(a&&(a.wave!==s.wave||s.marketRoll||b||!Array.isArray(a.pair)||a.pair.length!==2||
   !a.pair.every((id,i)=>canWear(id,s.job)&&id[0]==='WG'[i]&&s.offers.includes(id)&&Object.hasOwn(Scout.patterns,id))))return false
  if(h&&(!a||h.wave!==s.wave||!['duel','courier'].includes(h.mode)||typeof h.go!=='boolean'||typeof h.entered!=='boolean'||
   !match(h.item)||s.bought!==h.taken||h.taken===h.item.id||!a.pair.every(id=>id===h.taken||id===h.item.id)))return false
  if(b&&(b.wave!==s.wave||r.lock!==b.slot||![0,1].includes(b.slot)||!match(b.item)||s.offers[b.slot]!==b.item.id||
    !Object.hasOwn(Scout.patterns,b.item.id)||b.item.id[0]!=='WG'[b.slot]))return false
  return true
 }
 // Validate the live copy against the unopened encounter. A route can
 // change while walking, never the item, quality, offer or previous pick.
 function live(base,v){
  const r=v.run,h=r.hunt16,b=base.run.hunt16,p=v.stageStats.pursuit
  const carriers=v.mobs.concat(v.landings.map(a=>a.enemy)).filter(m=>m.carrier)
  if(r.rules16!==base.run.rules16||!!h!==!!b||carriers.length>1)return false
  if(!h)return !p&&!carriers.length
  if(!valid({...base,run:r})||h.mode!==b.mode||h.taken!==b.taken||h.item.id!==b.item.id||
     h.item.grade!==b.item.grade||h.item.myth!==b.item.myth||h.entered!==!!p)return false
  if(!p)return !carriers.length
  if(p.id!==h.item.id||p.go!==h.go||p.taken!==h.taken||p.mode!==h.mode||p.grade!==h.item.grade||
    (!p.go||!p.spawned)&&carriers.length)return false
  return Scout.valid(v,carriers[0]?.carrier)
 }
 return {enabled,variant,pairs,invite,ticket,held,returned,other,gearName,canFit,reserve,offerPair,claim,choose,enter,lock,quality,valid,live}
})()
