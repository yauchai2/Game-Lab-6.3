'use strict'
// A short, bounded rearrangement. Work on silhouettes only. Planning never
// consumes an instance number, mutates a slot or calls the loot generator.
const Packing=(()=>{
 const pos=i=>({x:i.x,y:i.y,r:i.r})
 const same=(a,b)=>a.x===b.x&&a.y===b.y&&a.r===b.r
 function placements(i){
  const seen=new Set(),out=[]
  for(let k=0;k<4;k++){
   const q={...i,r:(i.r+k)%4},shape=mask(q).join('/')
   if(seen.has(shape))continue
   seen.add(shape)
   const cells=offsets(q)
   for(let y=0;y<rows;y++)for(let x=0;x<columns;x++){
    let lo=0,hi=0,ok=true
    for(const [a,b] of cells){
     if(!openCell(x+a,y+b)){ok=false;break}
     const n=x+a+8*(y+b)
     if(n<32)lo|=1<<n
     else hi|=1<<(n-32)
    }
    if(ok)out.push({q:{...q,x,y},lo,hi})
   }
  }
  return out
 }
 function occupied(i){
  let lo=0,hi=0
  for(const [x,y] of cells(i)){
   const n=x+8*y
   if(n<32)lo|=1<<n
   else hi|=1<<(n-32)
  }
  return {q:i,lo,hi}
 }
 const overlaps=(a,b)=>!!((a.lo&b.lo)|(a.hi&b.hi))
 const signature=()=>JSON.stringify([job,run.stance,inventory,stash,offers,marketRoll,profile.clears,profile.completed,profile.lit])
 let cacheKey='',cache=new Map()
 function plan(i){
  if(!i||!run?.rules16||!Techniques.enabled()||lab||isCut(i)||inside(i)||!canWear(i.id))return null
  const stamp=signature()
  if(cacheKey!==stamp){cacheKey=stamp;cache=new Map()}
  const name=JSON.stringify(i)
  if(cache.has(name))return cache.get(name)
  const q=search(i,stamp)
  cache.set(name,q)
  return q
 }
 function search(i,stamp){
  if(Voyage.growth().count<inventory.reduce((n,o)=>n+offsets(o).length,offsets(i).length))return null
  const occupiedCells=inventory.map(occupied),hand=handPiece()
  const options=placements(i).map(w=>({...w,blocked:occupiedCells.filter(o=>overlaps(o,w)).map(o=>o.q)}))
   .filter(w=>w.blocked.length<=2).sort((a,b)=>a.blocked.length-b.blocked.length)
  if(!options.length)return null
  const before=topology(inventory),art=Techniques.resolve(),spots=new Map()
  const shiftable=inventory.slice().sort((a,b)=>offsets(a).length-offsets(b).length)
  let best,quick,steps=0,leaves=0
  // Topology is more expensive than the two collision masks. Cap both.
  const limit=()=>steps>=13500||leaves>=100
  function score(q,moved){
   leaves++
   const board=inventory.map(o=>moved.find(m=>m.uid===o.uid)||o).concat(q)
   const after=topology(board),next=Techniques.resolve(board)
   const lost=[...before.keys()].filter(key=>!after.has(key))
   const handMoved=moved.some(m=>m.uid===hand?.uid)
   const changed=next.form!==art.form||next.hand!==art.hand
   const move=moved.map(m=>({uid:m.uid,...pos(m)}))
   const distance=moved.reduce((n,o)=>{const a=inventory.find(v=>v.uid===o.uid);return n+Math.abs(a.x-o.x)+Math.abs(a.y-o.y)+Number(a.r!==o.r)},0)
   const cost=move.length*50+distance
   const upgrade=art.form==='base'&&next.form==='pair'
   const penalty=Number(handMoved)*900+Number(changed&&!upgrade)*4000+Number(lost.length>0)*2100+
    lost.reduce((n,k)=>n+Math.min(45,before.get(k).weight)*18,0)
   const rank=cost+penalty-Number(upgrade)*35
   if(rank>=(best?.rank??Infinity)&&cost>=(quick?.cost??Infinity))return
   const result={stamp,id:i.id,uid:i.uid,q:pos(q),move,rank,cost,changed,handMoved,old:art.title,title:next.title,
    lost:lost.map(k=>before.get(k).text),kept:!penalty,delta:layoutDelta(before,after)}
   if(!best||best.rank>rank)best=result
   if(!quick||quick.cost>cost)quick=result
  }
  function moveSet(w,list){
   let lo=w.lo,hi=w.hi
   for(const cell of occupiedCells)if(!list.includes(cell.q)){lo|=cell.lo;hi|=cell.hi}
   const moves=[]
   function visit(k,a,b){
    if(limit())return
    if(k===list.length){score(w.q,moves);return}
    const o=list[k]
    if(!spots.has(o))spots.set(o,placements(o).filter(v=>!same(v.q,o)).sort((a,b)=>
      (Math.abs(a.q.x-o.x)+Math.abs(a.q.y-o.y))-(Math.abs(b.q.x-o.x)+Math.abs(b.q.y-o.y))))
    for(const s of spots.get(o)){
     if(limit())break
     steps++
     if((a&s.lo)||(b&s.hi))continue
     moves.push(s.q);visit(k+1,a|s.lo,b|s.hi);moves.pop()
    }
   }
   visit(0,lo,hi)
  }
  // Include the case where a second move frees a landing space for the
  // first obstructing piece. Do not break the only working link just
  // to leave a sword in place. Moving it always needs a separate review.
  for(let size=0;size<=2;size++){
   for(const w of options){
    if(limit())break
    if(w.blocked.length===size)moveSet(w,w.blocked)
    else if(size===2&&w.blocked.length===1){
     for(const o of shiftable)if(o!==w.blocked[0]&&!limit())moveSet(w,[o,w.blocked[0]])
    }
   }
   if(best?.kept||limit())break
  }
  if(!best)return null
  return {...best,other:quick!==best&&quick.cost<best.cost?quick:null}
 }
 function copyFor(edit,bag=inventory){
  return bag.map(o=>{
   const m=edit.move.find(t=>t.uid===o.uid)
   return m?{...o,...pos(m)}:o
  })
 }
 function describe(edit){
  if(!edit)return ''
  const objects=edit.move.map(m=>{
   const old=byId(m.uid,inventory)
   return old?(old.r===m.r?'移':'轉')+db[old.id].name:''
  })
  const change=[edit.lost.length?'拆開 '+edit.lost[0]:'',edit.changed?edit.old+' → '+edit.title:
    edit.lost.length?'':'保留 '+edit.title].filter(Boolean).join(' · ')
  return [...objects,change].join(' · ')
 }
 function commit(i,edit){
  if(!i||!edit||drag||modal||!prep()||atHome()||!run.rules16||i.id!==edit.id||i.uid!==edit.uid||signature()!==edit.stamp)return false
  const buy=i===storeItem
  if(buy?!buyAllowed():!stash.includes(i))return false
  const actual=plan(i)
  if(edit!==actual&&edit!==actual?.other)return false
  const board=copyFor(edit).concat({...i,...edit.q})
  if(!board.every(o=>fits(o,o,board))||!handPiece(board))return false
  checkpoint()
  if(buy)pay()
  else stash[stash.indexOf(i)]=null
  for(const m of edit.move)Object.assign(byId(m.uid,inventory),pos(m))
  Object.assign(i,edit.q);inventory.push(i)
  return finishPlacement(i,buy,-1)
 }
 return {plan,describe,commit,copyFor}
})()
