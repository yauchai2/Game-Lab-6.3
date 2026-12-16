'use strict'
// Only a whitelisted position map ever travels from the city to a new outing.
// In particular, instance IDs, tiers, sockets, temporary gold and purchases do not.
const Voyage=(()=>{
 const steps=[
  [2,2,4,3,3,'帶上隨身補給'],
  [2,1,4,4,3,'行商開張，輔助寶石與暫存開放'],
  [1,1,6,4,4,'可多帶一件，星圖、合成與星願池開放'],
  [1,1,6,5,4,'試排工房與質變寶石開放'],
  [1,1,6,5,5,'可多帶一件，旅裝舖添置防具'],
  [1,0,6,6,5,'內袋全開，向星圖的四翼進發']
 ]
 const grants={market:1,support:1,stars:2,craft:2,lab:3,cuts:3}
 const rank=(p=profile)=>Math.min(steps.length-1,p.clears||0)
 const ready=k=>!!lab||rank()>=grants[k]
 const allow=k=>{
  if(ready(k))return true
  say('全隊累計通過 '+grants[k]+' 波開放　·　'+(profile.clears||0)+' / '+grants[k])
  return false
 }
 function growth(p=profile){
  const n=rank(p),[x,y,w,h,max,note]=steps[n]
  return {x,y,w,h,max,note,n,next:steps[n+1],count:w*h+5*wings.filter(k=>p.lit.includes(k)).length}
 }
 function has(x,y,p=profile){
  if(!inBag(x,y))return false
  const wing=region(x,y)
  if(wing)return p.lit.includes(wing)
  const [l,t,w,h]=steps[rank(p)]
  return x>=l&&y>=t&&x<l+w&&y<t+h
 }
 function promote(record){
  const before=growth()
  profile.clears=(profile.clears||0)+1
  const now=growth()
  if(now.n!==before.n)record.unlock=(now.count!==before.count?'背包 '+now.count+' 格　·　':'')+now.note
 }
 const tag=(k,n)=>k+'.'+n
 const stance=(k=job,p=profile)=>p.stances?.[k]??0
 const arm=(k,n)=>guild[k].kit[n].items[0]
 // The city provides one standard weapon per discipline. A different branch
 // saves its own layout, so changing class never promotes shop equipment.
 function stock(k=job,n=run.stance,p=profile){
  const level=rank(p),a=[arm(k,n),...guild[k].signature,'C01','C07']
  if(level>=1)a.push('C02','C04','S03','S04')
  if(level>=2)a.push('S01','S05','C03')
  if(level>=3)a.push('S02','S06')
  if(level>=4)a.push('A01','A05','C06')
  const piece=Relics.equipped(k,n,p)
  if(piece&&!a.includes(piece.id))a.push(piece.id)
  return a
 }
 function valid(list,k,n,p=profile){
  if(!Array.isArray(list)||!guild[k]?.kit[n]||list.length<2||list.length>growth(p).max)return false
  const allowed=stock(k,n,p),ids=new Set(),used=new Set()
  for(const q of list){
   if(!q||typeof q!=='object'||Object.keys(q).some(key=>!['id','x','y','r'].includes(key))||
      !allowed.includes(q.id)||ids.has(q.id)||!canWear(q.id,k)||![0,1,2,3].includes(q.r)||
      !Number.isInteger(q.x)||!Number.isInteger(q.y))return false
   ids.add(q.id)
   for(const [x,y] of cells(q)){
    if(!has(x,y,p)||used.has(x+y*8))return false
    used.add(x+y*8)
   }
  }
  return ids.has(arm(k,n))&&list.some(skill)
 }
 function validProfile(p){
  const pairs=(o,fn)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.entries(o).every(fn)
  if(p.lessonBits!==undefined&&(!Number.isSafeInteger(p.lessonBits)||p.lessonBits<0||p.lessonBits>1023))return false
  if(!Relics.validProfile(p)||!Number.isSafeInteger(p.clears)||p.clears<0)return false
  if(p.manual!=null&&(!Array.isArray(p.manual)||p.manual.length>3||new Set(p.manual).size!==p.manual.length||!p.manual.every(id=>['C02','C03','C04'].includes(id))))return false
  if(!pairs(p.stances,([k,n])=>jobs.includes(k)&&[0,1,2].includes(n)))return false
  return pairs(p.packs,([key,list])=>{
   const [k,v]=key.split('.'),n=Number(v)
   return jobs.includes(k)&&[0,1,2].includes(n)&&key===tag(k,n)&&valid(list,k,n,p)
  })
 }
 const copy=list=>list.map(({id,x,y,r})=>({id,x,y,r}))
 // Enumerate candidate masks, then backtrack. Even the long lance or a hooked
 // sickle can fit in a first-time player's twelve cells without shrinking art.
 function arrange(ids,p=profile){
  const [l,t,w,h]=steps[rank(p)],placed=[],used=new Set()
  const options=ids.map((id,index)=>{
   const a=[],tried=new Set()
   for(let r=0;r<4;r++){
    const m=mask({id,r}),key=m.join('/')
    if(tried.has(key))continue
    tried.add(key)
    for(let y=t;y<=t+h-m.length;y++)for(let x=l;x<=l+w-m[0].length;x++){
     const q={id,x,y,r},offset=cells(q).map(([x,y])=>x+y*8)
     const cx=x+m[0].length*.5,cy=y+m.length*.5
     a.push({q,offset,value:(r>0?1:0)+Math.abs(cx-l-w*(index===0?.25:index===2?.87:.69))+Math.abs(cy-t-h*(index===1?.29:.61))})
    }
   }
   return a.sort((a,b)=>a.value-b.value)
  })
  function fit(i){
   if(i===ids.length)return true
   // Keep the starting skill against the weapon whenever their shapes fit.
   // This gives a first-time player an example of a shared edge.
   const candidate=i===1?[...options[i]].sort((a,b)=>Number(!!edge(placed[0],b.q))-Number(!!edge(placed[0],a.q))):options[i]
   for(const {q,offset} of candidate){
    if(offset.some(key=>used.has(key)))continue
    placed.push(q);offset.forEach(key=>used.add(key))
    if(fit(i+1))return true
    placed.pop();offset.forEach(key=>used.delete(key))
   }
   return false
  }
  return fit(0)?placed:null
 }
 function standard(k=job,n=run.stance,p=profile){
  const group=guild[k].signature
  const primary=k==='knight'?[0,2,1][n]:n
  for(const id of new Set([group[primary],...group])){
   const pack=arrange([arm(k,n),id,'C01'],p)
   if(pack)return pack
  }
  throw Error('無法排放旅裝 '+tag(k,n))
 }
 function layout(k=job,n=stance(k),p=profile){
  const list=p.packs?.[tag(k,n)]
  return valid(list,k,n,p)?copy(list):standard(k,n,p)
 }
 function plant(n=stance()){
  run.stance=n
  inventory=layout(job,n).map(({id,x,y,r})=>({...make(id,x,y),r,...Relics.imprint(id,job,n)}))
  stash=Array(slots).fill(null)
  // This is an inert, serialisable preview. Actual deals roll after a wave.
  offers=[profession().kit[(n+1)%3].items[0],profession().signature[(n+1)%3],'S03','C07']
  costs=offers.map(costOf)
 }
 function set(k,n){profile.stances[k]=n}
 function commit(list){
  if(!atHome()||!valid(list,job,run.stance))return false
  profile.packs[tag(job,run.stance)]=copy(list)
  nextId=1;run.order=[];plant(run.stance);historyStack=[];resetChoice()
  hero.max=hero.hp=maxLife()
  saveGame()
  return true
 }
 return {growth,has,promote,rank,allow,ready,stance,set,stock,valid,validProfile,layout,standard,arm,plant,commit,arrange,copy}
})()


// A per-supply belt preference, shared by the company. The reserve rack is
// deliberately ignored by active() and consumeItem(), including for keys.
for(const [id,effect] of Object.entries({
 C02:'技能合計冷卻達 3 秒時，自動縮短所有技能冷卻 1.5 秒。也可手動使用。',
 C03:'過關回復後，生命不足六成時自動吃一份，回復 30% 生命。整備時亦可手動食用。',
 C04:'受到減速時自動解除，並免疫減速 3 秒。也可手動使用。'
}))db[id]={...db[id],effect:'預設'+effect}
const automatic=id=>!profile.manual?.includes(id)
function supplySwitch(el,id,refresh){
 if(!['C02','C03','C04'].includes(id)||lab)return
 const toggle=button(el,automatic(id)?'自動使用':'手動使用',()=>{
  if(!prep()||lab)return
  if(automatic(id))(profile.manual??=[]).push(id)
  else profile.manual=profile.manual.filter(k=>k!==id)
  saveGame();sound('tap');refresh()
 },automatic(id)?'teal':'soft')
 toggle.ariaPressed=String(automatic(id))
 toggle.title='切換全隊的'+db[id].name+'使用方式'
 toggle.dataset.belt=id
}

