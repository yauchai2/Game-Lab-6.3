'use strict'
// A city draft contains only base item IDs and positions. Unlike field loot,
// moving or rotating it must never transfer an instance from a paused trip.
// Templates hold coordinates and intent only. Resolve actual ownership, rolls,
// upgrades, bag limits and socket compatibility again when using a template.
const TravelKits=(()=>{
 const key=()=>job+'.'+run.stance
 const read=()=>profile.kits18?.[key()]||{pins:{},pages:[]}
 const allowed=()=>!!profile.completed&&Techniques.enabled()&&!Lodge.isolated()&&!lab&&!trial
 const dictionary=o=>!!o&&typeof o==='object'&&!Array.isArray(o)
 const only=(o,props)=>dictionary(o)&&Object.keys(o).every(k=>props.includes(k))
 const capacity=3
 const fullSize=9+Math.floor(wings.length/2)
 function pinsOK(pins){
  if(!dictionary(pins)||Object.keys(pins).length>2||new Set(Object.values(pins)).size!==Object.keys(pins).length)return false
  return Object.entries(pins).every(([id,k])=>Object.hasOwn(cuts,id)&&typeof k==='string'&&
    Object.hasOwn(db,k)&&accepts(id,{id:k}))
 }
 function valid(p){
  const kits=p.kits18
  if(kits===undefined)return true
  if(!dictionary(kits)||Object.keys(kits).length>15)return false
  return Object.entries(kits).every(([k,s])=>{
   const [who,n]=k.split('.')
   if(!jobs.includes(who)||!['0','1','2'].includes(n)||k!==who+'.'+n||!only(s,['pins','pages'])||
      !pinsOK(s.pins)||!Array.isArray(s.pages)||s.pages.length>capacity)return false
   return s.pages.every(o=>{
    if(!only(o,['school','pins','layout'])||!Number.isInteger(o.school)||o.school<0||o.school>=5||!pinsOK(o.pins)||
       !Array.isArray(o.layout)||o.layout.length<2||o.layout.length>fullSize)return false
    const ids=new Set(),taken=new Set()
    for(const v of o.layout){
     if(!only(v,['id','x','y','r'])||
        typeof v.id!=='string'||!Object.hasOwn(db,v.id)||ids.has(v.id)||!canWear(v.id,who)||
        ![0,1,2,3].includes(v.r)||!Number.isInteger(v.x)||!Number.isInteger(v.y))return false
     ids.add(v.id)
     for(const [x,y] of cells(v)){
      if(!inBag(x,y)||taken.has(x+y*columns))return false
      taken.add(x+y*columns)
     }
    }
    return ids.has(Voyage.arm(who,+n))&&o.layout.some(skill)&&
      Object.entries(o.pins).every(([a,b])=>ids.has(a)&&ids.has(b))
   })
  })
 }
 function pinsFor(list=inventory,pins=read().pins){
  const ids=new Set(list.map(i=>i.id))
  return Object.fromEntries(Object.entries(pins).filter(([a,b])=>ids.has(a)&&ids.has(b)&&accepts(a,{id:b})))
 }
 // Restore older backups without losing local templates. Never transfer
 // socket instructions onto an unrelated pack from the imported trip.
 function combined(first,second){
  const pages=[]
  for(const o of [...first,...second])if(!pages.some(q=>same(q,o)))pages.push(o)
  return pages
 }
 // Count only unique designs that would be displaced, not shared copies.
 function conflicts(p,prior){
  let n=0
  for(const [k,local] of Object.entries(prior.kits18||{}))
   n+=Math.max(0,combined(p.kits18?.[k]?.pages||[],local.pages).length-capacity)
  return n
 }
 function merge(p,prior,localFirst=false){
  if(!prior.kits18)return
  p.kits18??={}
  for(const [k,local] of Object.entries(prior.kits18)){
   const incoming=p.kits18[k]
   const pins=incoming?.pins||(p.packs[k]?{}:local.pins)
   let pages=combined(incoming?.pages||[],local.pages)
   if(pages.length>capacity&&localFirst)pages=combined(local.pages,incoming.pages)
   p.kits18[k]={pins,pages:pages.slice(0,capacity)}
  }
 }
 const signature=record=>JSON.stringify([record.school,Voyage.copy(record.layout),Object.entries(record.pins).sort()])
 const same=(a,b)=>signature(a)===signature(b)
 function record(layout){
  return {layout:Voyage.copy(layout),pins:pinsFor(layout),school:Schools.at()}
 }
 function write(update){
  profile.kits18??={}
  profile.kits18[key()]={...read(),...update}
 }
 // No instance can be created from a template, not even from an old archive.
 // A mounted cut keeps its collection lineage so it can still be removed.
 function mount(bag,pins=pinsFor(bag)){
  let next=bag
  for(const [a,b] of Object.entries(pins)){
   const cut=next.find(i=>i.id===a),host=next.find(i=>i.id===b)
   if(!cut||!host||host.cut||!accepts(a,host))continue
   const socket={...host,cut:a}
   if(cut.origin)socket.socketBonus={origin:cut.origin,mods:cut.mods.slice(),plus:cut.plus}
   if(cut.rune11)socket.socket11=cut.rune11
   next=next.filter(i=>i!==cut).map(i=>i===host?socket:i)
  }
  return next
 }
 function depart(){
  if(wave!==1||!profile.kits18||!allowed()||phase!=='ready'||home||run.boot18)return
  const pins=pinsFor()
  if(!Object.keys(pins).length)return
  inventory=mount(inventory,pins)
  run.boot18=true
 }
 return {capacity,valid,merge,conflicts,same,record,read,write,mount,pinsFor,allowed,depart}
})()

const Outfit=(()=>{
 let pack=[],stock=[],undoList=[],pageUndo=null,focus=null,rot=0,g
 const by=id=>pack.find(i=>i.id===id)
 const cellAt=(x,y,bag=pack)=>bag.find(i=>cells(i).some(([u,v])=>x===u&&y===v))
 function open(wish){
  if(!atHome()||drag)return
  profile.knowsBag=true
  pack=Voyage.layout();stock=Voyage.stock();g=Voyage.growth()
  undoList=[];pageUndo=null;select(stock.includes(wish)?wish:null)
  openModal('outfit');sound('bag')
 }
 function select(id){
  focus=id;rot=by(id)?.r||0
 }
 function storePack(a,msg,recent=focus,record=true,choice=null){
  if(!atHome()||!a||!Voyage.valid(a,job,run.stance)){Pouch.note('保留職業武器及至少一招');return false}
  const old=TravelKits.record(pack)
  if(profile.schools9?.[job]==null)old.natural=true
  const pins=TravelKits.pinsFor(a,choice?.pins)
  if(choice||Object.keys(old.pins).length){
   if(choice?.natural&&profile.schools9)delete profile.schools9[job]
   else if(Number.isInteger(choice?.school)){
    profile.schools9??={};profile.schools9[job]=choice.school
   }
   if(choice?.natural||Number.isInteger(choice?.school))delete run.school9
   if(profile.kits18||Object.keys(pins).length)TravelKits.write({pins})
  }
  if(!Voyage.commit(a))return false
  if(record&&!TravelKits.same(old,{layout:a,pins,school:Schools.at()})){
   undoList.push(old)
   if(undoList.length>24)undoList.shift()
  }
  pack=Voyage.copy(a);select(recent)
  sound('drop');Pouch.sync()
  if(!saveOK)Pouch.note('無法儲存，可在設定匯出存檔')
  else if(msg)Pouch.note(msg)
  return true
 }
 function undo(){
  const old=undoList.at(-1)
  if(!old)return
  undoList.pop()
  if(!storePack(old.layout,'',null,false,old))undoList.push(old)
 }
 function pin(id,target){
  if(!TravelKits.allowed()||!by(id)||!Object.hasOwn(cuts,id)||
     target&&(!by(target)||!accepts(id,by(target))))return false
  const pins=TravelKits.pinsFor(pack)
  if(target&&Object.entries(pins).some(([a,b])=>b===target&&a!==id)){
   Pouch.note('先取消原來的預鑲');return false
  }
  if(target)pins[id]=target
  else delete pins[id]
  return storePack(pack,target?'出發時鑲入'+db[target].name:'已取消預鑲',id,true,{pins})
 }
 function previewPage(index){
  const page=TravelKits.read().pages[index]
  if(!page||!Voyage.valid(page.layout,job,run.stance))return null
  // A virtual bag never calls make(), reserves IDs or replaces the current build.
  const bag=page.layout.map((o,j)=>({...o,l:1,uid:-j-1,...Relics.imprint(o.id)}))
  return {bag,pins:page.pins,index}
 }
 function commitPages(pages,revert=false){
  if(!atHome()||modal!=='outfit'||!TravelKits.allowed())return false
  const previous=profile.kits18,old=TravelKits.read().pages
  profile.kits18={...previous}
  TravelKits.write({pages});saveGame()
  if(saveOK){
   pageUndo=revert?null:old;sound('leaf')
  }else if(previous)profile.kits18=previous
  else delete profile.kits18
  return saveOK
 }
 function savePage(index){
  if(!Number.isInteger(index)||index<0||index>=TravelKits.capacity)return false
  const pages=TravelKits.read().pages.slice()
  const next=TravelKits.record(pack)
  if(index>pages.length||!Voyage.valid(pack,job,run.stance)||pages.some(p=>TravelKits.same(p,next)))return false
  pages[index]=next
  return commitPages(pages)
 }
 function forgetPage(index){
  const pages=TravelKits.read().pages
  if(!Number.isInteger(index)||!pages[index])return false
  return commitPages(pages.filter((p,i)=>index!==i))
 }
 function undoPage(){
  return !!pageUndo&&commitPages(pageUndo,true)
 }
 function recall(index){
  if(!atHome()||modal!=='outfit'||!TravelKits.allowed())return false
  const page=TravelKits.read().pages[index]
  if(!page||!Voyage.valid(page.layout,job,run.stance))return false
  return storePack(page.layout,'已換上'+Schools.list[job][page.school][0]+'配搭',null,true,page)
 }
 function first(){
  const current=by(focus)
  if(!current||!skill(current))return
  const rest=pack.filter(a=>a!==current)
  rest.splice(rest.findIndex(skill),0,current)
  storePack(rest)
 }
 function remove(){
  if(by(focus))storePack(pack.filter(i=>i.id!==focus),'',null)
 }
 function linked(a,b,bag){
  return Keepsakes.link(a,b)||supports(a,b,bag)||supports(b,a,bag)||gearLink(a,b,bag)||gearLink(b,a,bag)||pathHint(a,b)||pathHint(b,a)
 }
 // A move or a rotation must not silently change the primary skill.
 function preserveOrder(proposal,base=pack){
  const lost=base.findIndex(i=>!proposal.some(o=>o.id===i.id))
  const rank=i=>{const j=base.findIndex(o=>o.id===i.id);return j>=0?j:lost<0?base.length:lost}
  return proposal.sort((a,b)=>rank(a)-rank(b))
 }
 function best(id,base=pack,angle=rot,max=g.max){
  const matching=q=>Voyage.slot(q.id)===Voyage.slot(id)?0:1
  const old=base.find(q=>q.id===id)
  const removals=old?[old]:[...(base.length<max?[null]:[]),...base.slice().reverse().sort((a,b)=>matching(a)-matching(b))]
  const valid=i=>Voyage.valid(i,job,run.stance)
  for(const lose of removals){
   if(lose?.id[0]==='W'&&!old)continue
   const a=base.filter(i=>i!==lose)
   const spots=[]
   for(let i=0;i<(old?1:4);i++){
    const r=(angle+i)%4
    for(let y=0;y<7;y++)for(let x=0;x<8;x++){
     const q={id,x,y,r}
     if(!cells(q).every(([u,v])=>openCell(u,v)))continue
     if(cells(q).some(([u,v])=>cellAt(u,v,a)))continue
     const proposed=preserveOrder([...a,q],base)
     if(!valid(proposed))continue
     const near=a.filter(t=>edge(q,t)&&linked(q,t,proposed)).length
     const dist=lose?Math.abs(x-lose.x)+Math.abs(y-lose.y):Math.abs(x-3)+Math.abs(y-3)
     spots.push({score:i*40+dist-near*8,list:proposed,lost:lose?.id})
    }
   }
   if(spots.length)return spots.sort((a,b)=>a.score-b.score)[0]
  }
 }
 function quick(){
  const q=best(focus)
  if(q)storePack(q.list,'已帶上'+db[focus].name)
 }
 function candidate(piece){
  const cur=by(piece.id)
  const others=pack.filter(i=>i!==cur)
  const hits=[...new Set(cells(piece).map(([u,v])=>cellAt(u,v,others)).filter(Boolean))]
  if(hits.length>1)return
  const a=others.filter(i=>i!==hits[0])
  if(cur&&hits.length){
   a.push({...hits[0],x:cur.x,y:cur.y})
  }
  const proposed=preserveOrder([...a,piece])
  if(Voyage.valid(proposed,job,run.stance))return proposed
 }
 function rotate(){
  if(!focus||db[focus].area===1)return
  const was=rot;rot=(rot+1)%4
  if(by(focus)){
   const a=best(focus)
   if(a)storePack(a.list)
   else{rot=was;Pouch.note('空間不足')}
  }else Pouch.sync()
 }
 function item(){
  if(!focus)return null
  return inventory.find(o=>o.id===focus)||{id:focus,r:rot,l:1,...Relics.imprint(focus)}
 }
 // This proposal is read-only. Keep existing UIDs so an unrelated position
 // change never masquerades as a broken link. The selected copy may have
 // different traits even when it has the same item ID as an equipped one.
 function estimate(id,copy=null,proposal=null){
  if(!atHome()||!Voyage.stock().includes(id))return
  const base=Voyage.layout(),present=base.some(o=>o.id===id)
  const plan=proposal||(present?{list:base}:best(id,base,0,Voyage.growth().max))
  if(!plan)return
  const kit=plan.list.map(point=>{
   const old=inventory.find(o=>o.id===point.id)
   const traits=copy&&point.id===id?{plus:copy.plus,mods:copy.mods.slice(),origin:copy.key}:Relics.imprint(point.id)
   return {...point,...traits,uid:old?.uid??nextId,l:1}
  })
  const gem=isCut({id})&&kit.find(q=>q.id===id)
  const pins=TravelKits.pinsFor(kit)
  const host=gem&&(kit.find(q=>pins[id]===q.id)||kit.find(q=>q!==gem&&accepts(id,q)&&!Object.values(pins).includes(q.id)))
  // Loose cuts still cost a travel slot. The demonstration explicitly
  // previews the compatible socket; equipping never consumes a cut.
  const trialBag=TravelKits.mount(kit,host?{...pins,[id]:host.id}:pins)
  const from=topology(inventory),to=topology(trialBag)
  const slots=a=>a.reduce((n,i)=>n+db[i.id].area,0)
  const next=Techniques.resolve(trialBag),lead=trialBag.find(skill)
  const line=lead?statLine(stats(lead,trialBag)):''
  const title=(plan.lost?'換下'+db[plan.lost].name:present?'原位':'帶上')+' · '+slots(inventory)+' → '+slots(kit)+' 格'
  const socket=gem?(host?(pins[id]?'出發時鑲入':'試招時鑲入')+db[host.id].name:'未帶合適的鑲嵌目標'):''
  const links=layoutDelta(from,to)||'有效連結 '+from.size+' → '+to.size
  return {kit,trialBag,title,socket,links,lead:lead&&nameOf(lead),line,next,list:plan.list}
 }
 function projection(panel,plan){
  const body=node('details',panel,null,'kitPlan15')
  node('summary',body,plan.title)
  textLine(body,plan.links)
  if(plan.socket)textLine(body,plan.socket)
  if(plan.lead)textLine(body,plan.lead+' · '+plan.line)
  if(plan.next.form!=='base')textLine(body,'首區後 · '+plan.next.title+'　'+plan.next.tip)
  return body
 }
 return {open,select,first,undo,remove,quick,by,item,rotate,candidate,storePack,estimate,projection,pin,savePage,recall,previewPage,forgetPage,undoPage,
  get pageHistory(){return !!pageUndo},
  best:()=>best(focus),reset:()=>storePack(Voyage.standard(),'',null),
  get stock(){return stock},get history(){return undoList.length}}
})()
