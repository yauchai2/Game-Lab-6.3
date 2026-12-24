'use strict'
// Share the trial camp, never the save. Ordinary outings retain one observed
// arrangement per discipline. Rehearsal reconstructs level-one shapes in
// its own slot. No inventory instances, currency or collection IDs cross.
const Retrace=(()=>{
 const key=()=>job+'.'+run.stance
 const sample=code=>'Farbound'+(saveChannel||'local')+'.Sketch16.'+code
 function sketch(taken,other){
  if(run.tour18)return
  const previous=historyStack.at(-1)
  if(!previous||previous.bought||previous.wave!==wave)return
  const {mode,level,variant}=journey.route
  return {code:['W9',journey.chapter,job,run.stance,journey.seed,mode,level,variant,Schools.at()].join('-'),
   wave,taken,other,roll:run.roll11.map(({id,grade,myth})=>({id,grade,myth})),
   kit:previous.inventory.map(({id,x,y,r,skin})=>({id,x,y,r,...(skin?{skin}:{})})),rank:Voyage.rank(),wings:profile.lit.filter(k=>wings.includes(k))}
 }
 function valid(s){
  if(!s||typeof s.code!=='string'||!/^W9-[0-4]-(knight|mage|warrior|ranger|assassin)-[0-2]-\d{1,10}-[012]-[0-3]-[012]-[0-4]$/.test(s.code))return false
  const [,c,k,n,seed,mode]=s.code.split('-')
  if(job!==k||run.stance!==+n||+seed>=2147483647)return false
  const route=Dungeons.restore(+c,{mode:+mode})
  if(![3,5,6,7,9,11].includes(s.wave)||s.wave>=route.size||route.bosses.includes(s.wave))return false
  if(!Number.isInteger(s.rank)||s.rank<2||s.rank>7||!Array.isArray(s.wings)||s.wings.length>4||!s.wings.every(v=>wings.includes(v)))return false
  if(!Array.isArray(s.roll)||s.roll.length!==4||!s.roll.every(q=>q&&typeof q.id==='string'&&Weave.validDeal(q)&&canWear(q.id,k)&&/^[GWARTSC]/.test(q.id)))return false
  const ids=s.roll.map(q=>q.id)
  if(new Set(ids).size!==4||![s.taken,s.other].every(id=>ids.includes(id)&&Object.hasOwn(Scout.patterns,id))||s.taken[0]===s.other[0])return false
  if(!Array.isArray(s.kit)||!s.kit.length||s.kit.length>56||!s.kit.every(i=>i&&typeof i.id==='string'&&canWear(i.id,k)&&/^[GWARTSC]/.test(i.id)&&
    (i.skin==null||typeof i.skin==='string'&&Object.hasOwn(variants,i.skin)&&variants[i.skin][0]===i.id)&&
    [0,1,2,3].includes(i.r)&&Number.isInteger(i.x)&&Number.isInteger(i.y)))return false
  const model={completed:0,clears:s.rank,legacyRank:s.rank,lit:s.wings},occupied=new Set()
  for(const part of s.kit)for(const [x,y] of cells(part)){
   if(!Voyage.has(x,y,model)||occupied.has(x+8*y))return false
   occupied.add(x+8*y)
  }
  return s.kit.some(i=>discipline().items.includes(i.id))&&s.kit.some(skill)
 }
 function remember(){
  const h=Pursuit.ticket(),s=h?.sketch
  if(!h?.entered||challenge8||!valid(s))return
  if(!profile.trails16||typeof profile.trails16!=='object'||Array.isArray(profile.trails16))profile.trails16={}
  const book=profile.trails16
  book[key()]=s
 }
 function outcome(r){
  if(!r?.go)return ''
  if(r.counter==='棘網截停'&&r.id==='W26'&&r.shots===1)return '棘網截斷了第二箭'
  if(r.turned)return (r.id==='G23'?'借網攔住 ':'借渦牽住 ')+r.turned+' 名敵人'
  if(r.counter==='出手前擊退')return '搶在出手前擊退斥候'
  if(r.counter)return r.counter
  return r.shots?'斥候用過'+Pursuit.gearName(r.id):'追上了斥候'
 }
 // Reuse the single result line. Offer a different opening only when
 // the remembered choice belongs to this run and can actually be replayed.
 function invitation(){
  if(challenge8||!Pursuit.enabled())return ''
  const s=profile.trails16?.[key()]
  if(!valid(s))return ''
  // Compare the route without rewriting the old echo slot or its replay key.
  const parts=s.code.split('-')
  parts[6]=Dungeons.level()
  if(parts.join('-')!==['W9',journey.chapter,job,run.stance,journey.seed,journey.route.mode,Dungeons.level(),journey.route.variant,Schools.at()].join('-'))return ''
  if(!run.record.some(r=>r.pursuit?.taken===s.taken&&r.pursuit.id===s.other))return ''
  return '旅人小屋 · 配方可試先拿'+Pursuit.gearName(s.other)
 }
 function show(page){
  const s=profile.trails16?.[key()]
  if(challenge8||!valid(s))return
  const cell=node('details',page,null,'folio15')
  const label=node('summary',cell),icons=node('span',label)
  for(const id of [s.taken,s.other])icon(icons,id).alt=db[id].name
  node('b',label,'上趟先拿'+Pursuit.gearName(s.taken))
  node('small',label,'換手試試')
  textLine(cell,'原來的四件和擺法，裝備以基礎等級重演。練習不帶回物品。')
  button(cell,'試試先拿'+Pursuit.gearName(s.other),()=>{
   try{
    sessionStorage.setItem(sample(s.code),JSON.stringify(s))
    sessionStorage.setItem(sample(s.code)+'.start','1')
   }catch{say('瀏覽器未能保存這次試配');return}
   const link=new URL(location.href)
   link.search='';link.hash=''
   if(rookieSlot)link.searchParams.set('slot','rookie')
   link.searchParams.set('challenge',s.code);link.searchParams.set('echo','1')
   location.assign(link.href)
  },'soft')
 }
 // Only a fresh click at the inn starts again. Reloading the exercise
 // (including after an interruption) must recover its own checkpoint.
 function restart(){
  if(!echo16)return false
  const flag=sample(challenge8[0])+'.start'
  try{
   if(sessionStorage.getItem(flag)!=='1')return false
   sessionStorage.removeItem(flag)
   return true
  }catch{return false}
 }
 function resume(){
  // A fixed bridge exercise starts at the second rest. The starter support
  // touches Piercing Arrow. No simulated kills, time or boss history.
  let s
  if(echo16){
   try{s=JSON.parse(sessionStorage.getItem(sample(challenge8[0])))}catch{return false}
   if(!valid(s)||s.code!==challenge8[0])return false
  }
  wave=s?.wave||3
  if(s){
   profile.lit=s.wings.slice();profile.legacyRank=s.rank
   nextId=1
   inventory=s.kit.map(({id,x,y,r,skin})=>({...make(id,x,y,skin||''),r}))
  }else{
   nextId=1
   inventory=[['W19',2,3,1],['G22',3,2,0],['C01',5,4,0],['S01',3,1,0]].map(([id,x,y,r])=>({...make(id,x,y),r}))
  }
  run.flourish=wave-2;run.lastPick=wave-1;run.cleared=wave-1;run.exercise16=true
  run.order=[];phase='shop';bossWave=false
  hero.max=hero.hp=maxLife();hero.dashTime=build().dash
  report={wave:wave-1,kills:0,seconds:0,damage:0,taken:0,combos:0,gold:0,heal:0,lines:[],drops:{},exercise:true}
  Object.assign(hero,toGame(terrain.zones[wave-1]))
  journey.seen=Array.from({length:wave},(_,n)=>n)
  if(s){
   offers=s.roll.map(q=>q.id);run.shelf=offers.slice();costs=offers.map(costOf)
   run.roll11=s.roll.map(({id,grade,myth})=>({id,grade,myth}))
   run.offer16={wave,pair:[s.taken,s.other].sort().reverse()}
  }else roll()
  campAfterWave(false)
  bagOpen=false
  saveGame();renderUI()
  return true
 }
 return {sketch,remember,outcome,invitation,show,restart,resume,valid}
})()
