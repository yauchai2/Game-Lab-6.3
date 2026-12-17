'use strict'
// A city draft contains only base item IDs and positions. Unlike field loot,
// moving or rotating it must never transfer an instance from a paused trip.
const Outfit=(()=>{
 let pack=[],stock=[],undoList=[],focus=null,rot=0,g
 const by=id=>pack.find(i=>i.id===id)
 const cellAt=(x,y,bag=pack)=>bag.find(i=>cells(i).some(([u,v])=>x===u&&y===v))
 function open(wish){
  if(!atHome()||drag)return
  profile.knowsBag=true
  pack=Voyage.layout();stock=Voyage.stock();g=Voyage.growth()
  undoList=[];select(stock.includes(wish)?wish:null)
  openModal('outfit');sound('bag')
 }
 function select(id){
  focus=id;rot=by(id)?.r||0
 }
 function storePack(a,msg,recent=focus,record=true){
  if(!a||!Voyage.commit(a)){Pouch.note('保留職業武器及至少一招');return false}
  if(record&&JSON.stringify(pack)!==JSON.stringify(a)){
   undoList.push(pack)
   if(undoList.length>24)undoList.shift()
  }
  pack=Voyage.copy(a);select(recent)
  sound('drop');Pouch.sync()
  if(!saveOK)Pouch.note('無法儲存，可在設定匯出存檔')
  return true
 }
 function undo(){
  if(undoList.length)storePack(undoList.pop(),'',null,false)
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
  return supports(a,b,bag)||supports(b,a,bag)||gearLink(a,b,bag)||gearLink(b,a,bag)||pathHint(a,b)||pathHint(b,a)
 }
 // A move or a rotation must not silently change the primary skill.
 function preserveOrder(proposal){
  const lost=pack.findIndex(i=>!proposal.some(o=>o.id===i.id))
  const rank=i=>{const j=pack.findIndex(o=>o.id===i.id);return j>=0?j:lost<0?pack.length:lost}
  return proposal.sort((a,b)=>rank(a)-rank(b))
 }
 function best(id){
  const matching=q=>Voyage.slot(q.id)===Voyage.slot(id)?0:1
  const old=by(id)
  const removals=old?[old]:[...(pack.length<g.max?[null]:[]),...pack.slice().reverse().sort((a,b)=>matching(a)-matching(b))]
  const valid=i=>Voyage.valid(i,job,run.stance)
  for(const lose of removals){
   if(lose?.id[0]==='W'&&!old)continue
   const a=pack.filter(i=>i!==lose)
   const spots=[]
   for(let i=0;i<(old?1:4);i++){
    const r=(rot+i)%4
    for(let y=0;y<7;y++)for(let x=0;x<8;x++){
     const q={id,x,y,r}
     if(!cells(q).every(([u,v])=>openCell(u,v)))continue
     if(cells(q).some(([u,v])=>cellAt(u,v,a)))continue
     const proposed=preserveOrder([...a,q])
     if(!valid(proposed))continue
     const near=a.filter(t=>edge(q,t)&&linked(q,t,proposed)).length
     const dist=lose?Math.abs(x-lose.x)+Math.abs(y-lose.y):Math.abs(x-3)+Math.abs(y-3)
     spots.push({score:i*40+dist-near*8,list:proposed,lost:lose?.id})
    }
    if(spots.length)return spots.sort((a,b)=>a.score-b.score)[0]
   }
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
 return {open,select,first,undo,remove,quick,by,item,rotate,candidate,storePack,
  best:()=>best(focus),reset:()=>storePack(Voyage.standard(),'',null),
  get stock(){return stock},get history(){return undoList.length}}
})()
