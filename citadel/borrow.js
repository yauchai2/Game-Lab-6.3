'use strict'
// A companion borrows the shape of a find, never the piece. Only the
// last two imprints travel with this party. They share the owner's undo
// and retry boundary and have no effect outside a two-player fight.
const Borrow=(()=>{
 const names=['分叉','迴響','護身','回春']
 const hints=['普攻彈向另一個敵人','出招後在落點再震一次','翻滾時給自己一層守護','合擊回復較虛弱的一人']
 const doubles=['普攻再彈向兩名敵人','餘震更廣，傷害更強','翻滾也守護身旁隊友','合擊為兩人回復生命']
 const describe=(id,last)=>{
  const k=letters(id)
  return (last===k?doubles:hints)[k]
 }
 const letters=id=>id[0]==='W'?0:id[0]==='G'?1:'AR'.includes(id[0])?2:3
 const tally=n=>run.borrow18?.filter(k=>k===n).length||0
 const labelFor=(id,repeat)=>names[letters(id)]+(repeat?' ×2':'')
 const summary=()=>{
  const list=run?.borrow18||[]
  return list.length===2&&list[0]===list[1]?names[list[0]]+' ×2':list.map(k=>names[k]).join(' · ')
 }
 function valid(r){
  const a=r.borrow18
  return a===undefined||Array.isArray(a)&&a.length>0&&a.length<=2&&a.every(v=>Number.isInteger(v)&&v>=0&&v<4)
 }
 function award(id){
  if(!Duet.active()||!id||!Object.hasOwn(db,id))return
  run.borrow18=[...(run.borrow18||[]).slice(-1),letters(id)]
 }
 function note(p,k){
  const list=stageStats.borrow18??=[0,0,0,0]
  list[k]++
  if(list[k]===1&&prefs.tips)effect('combo',p.x,p.y-113,.7,{str:names[k],color:'#a2f6ee'})
 }
 function roll(p){
  const n=tally(2)
  if(!n||p.guard18>elapsedFight)return
  p.guard18=elapsedFight+6
  p.ward=Math.max(p.ward,3.5)
  note(p,2)
  effect('nova',p.x,p.y,.3,{color:'#aefff4',r:65,inner:53})
  if(n===2&&!Duet.leadDown()&&dist(p,hero)<270&&hero.shield<12)extendShield(12-hero.shield,Math.max(3.5,hero.guard))
 }
 function care(p){
  const n=tally(3)
  if(!n||p.hp<=0||Duet.leadDown())return
  if(hero.hp===hero.max&&p.hp===p.max)return
  const both=n===2
  const host=hero.hp/hero.max<p.hp/p.max
  if(both||host)healPlayer(7)
  if((both||!host)&&p.hp<p.max){
   const recovered=Math.min(7,p.max-p.hp)
   p.hp+=recovered
   effect('text',p.x,p.y-86,.7,{str:'+'+Math.round(recovered),color:'#a4ffa7'})
   sparkle(p.x,p.y-39,'#9cffe0',5)
  }
  note(p,3)
 }
 function trace(p,cast,v,power){
  if(cast.special){
   const n=tally(1)
   if(!n)return
   const target=cast.center||p
   p.echo18={...loc(target),power:power*(n===2?.99:.72),r:n===2?161:117,at:elapsedFight+.46}
   effect('nova',target.x,target.y,.48,{color:'#adf5ff',r:p.echo18.r,inner:p.echo18.r*.83})
   return
  }
  const n=tally(0)
  if(!n||!v.length)return
  const from=v[0]
  // Single-target damage stays the same whether one or two blades are held.
  const others=nearest(from).filter(m=>!v.includes(m)&&!m.crystal&&dist(m,from)<212&&clearShot(from,m,.11)).slice(0,n)
  if(!others.length)return
  note(p,0)
  for(const m of others){
   effect('bolt',from.x,from.y-41,.25,{tx:m.x,ty:m.y-35,color:'#ffdb73'})
   hit(m,power*.43,'#ffe28e',.09,null,'借招・分叉',{duet:true,from:loc(from)})
  }
 }
 function tick(p){
  const a=p.echo18
  if(!a||elapsedFight<a.at)return
  p.echo18=null
  note(p,1)
  effect('nova',a.x,a.y,.33,{color:'#d4f7ff',r:a.r,inner:a.r*.38})
  for(const m of nearest(a)){
   if(m.crystal||dist(a,m)>a.r||!clearShot(a,m,.12))continue
   hit(m,a.power,'#b8f9ff',.23,null,'借招・迴響',{duet:true,heavy:true,from:loc(a)})
  }
 }
 return {names,hints,describe,letters,labelFor,summary,valid,award,roll,care,trace,tick}
})()
