'use strict'
// Only a whitelisted position map ever travels from the city to a new outing.
// In particular, instance IDs, tiers, sockets, temporary gold and purchases do not.
const Voyage=(()=>{
 const steps=[
  [2,2,4,3,3,'帶上隨身補給'],
  [2,1,4,4,3,'四選一、輔助寶石與暫存開放'],
  [1,1,5,4,4,'天賦與合成開放'],
  [1,1,6,4,5,'收藏與強化開放'],
  [1,1,6,5,6,'重鑄與防具開放'],
  [1,0,6,6,7,'內袋全開，可擴充側袋'],
  [1,0,6,6,8,'高階重鑄'],
  [1,0,6,6,9,'遠征與無盡模式']
 ]
 const grants={market:1,support:1,stars:2,craft:2,lab:3,cuts:2}
 const rank=(p=profile)=>Math.max(p.legacyRank||0,Math.min(p.clears||0,2),p.completed?2+Math.floor(Math.log2(p.completed))+1:0)
 const ready=k=>!!lab||rank()>=grants[k]
 const allow=k=>{
  if(ready(k))return true
  say(unlock(grants[k])+'後開放')
  return false
 }
 function growth(p=profile){
  const n=rank(p),[x,y,w,h,max,note]=steps[n]
  return {x,y,w,h,max:max+(n===7?Math.floor(wings.filter(k=>p.lit.includes(k)).length/2):0),note,n,next:steps[n+1],count:w*h+5*wings.filter(k=>p.lit.includes(k)).length}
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
  for(let j=0;j<5;j++)if((p.completed||0)&1<<j)a.push('H0'+(j+1))
  const piece=Relics.equipped(k,n,p)
  if(piece&&!a.includes(piece.id))a.push(piece.id)
  for(const i of p.vault||[])if(canWear(i.id,k)&&(!branchOf(i.id,k)||branchOf(i.id,k).n===n)&&!a.includes(i.id))a.push(i.id)
  return a
 }
 function slot(id,k=job,n=run.stance){
  if(id===arm(k,n))return '主手'
  return ({G:'技能',S:'輔助',T:'輔助',C:'補給',W:'副手',R:'飾品',H:'飾品'})[id[0]]||({A01:'頭部',A02:'頭部',A05:'鞋子',A06:'手套',A08:'副手'})[id]||'身體'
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
  if(!ids.has(arm(k,n))||!list.some(skill))return false
  if(p.legacyPacks?.[tag(k,n)]===JSON.stringify(copy(list)))return true
  const counts={}
  for(const i of list){
   const part=slot(i.id,k,n)
   counts[part]=(counts[part]||0)+1
   if(counts[part]>(['技能','輔助'].includes(part)?2:1))return false
  }
  return rank(p)<3||used.size<=Math.floor(growth(p).count*.75)
 }
 function validProfile(p){
  const pairs=(o,fn)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.entries(o).every(fn)
  const nat=v=>Number.isSafeInteger(v)&&v>=0
  if(!['wallet','amber','serial','completed','legacyRank'].every(k=>p[k]===undefined||nat(p[k]))||
     p.completed>31||p.legacyRank>7)return false
  if(typeof Longway!=="undefined"&&!Longway.inspect(p))return false
  if(p.tideBell19!==undefined){
   const b=p.tideBell19
   if(!b||![b.best,b.visits].every(n=>Number.isSafeInteger(n)&&n>0)||
    !Array.isArray(b.methods)||b.methods.length!==5||
    b.methods.some(k=>!['return','bell','wrist','post','brood','winch'].includes(k)))return false
  }
  const ids=new Map()
  if(p.vault!==undefined){
   if(!Array.isArray(p.vault))return false
   for(const q of p.vault){
    if(!q||!Object.hasOwn(db,q.id)||!nat(q.key)||!q.key||!(q.key<=p.serial)||ids.has(q.key)||
       !nat(q.plus)||q.plus>5||![1,2,3,4].includes(q.rank)||!Array.isArray(q.mods)||
       q.mods.length!==Math.min(q.rank,3)||!Relics.markOK(q))return false
    if(q.offer&&(!nat(q.offer.at)||!Object.hasOwn(Relics.traits,q.mods[q.offer.at])||
       !Object.hasOwn(Relics.traits,q.offer.mod)||q.mods.includes(q.offer.mod)))return false
    ids.set(q.key,q.id)
   }
  }
  if(p.equips!==undefined&&!pairs(p.equips,([k,map])=>pairs(map,([id,key])=>ids.get(key)===id)))return false
  if(p.routes!==undefined&&!pairs(p.routes,([k,r])=>/^[0-4]$/.test(k)&&r&&[0,1,2].includes(r.mode)))return false
  if(p.medals!==undefined&&!pairs(p.medals,([k,v])=>nat(v)&&v<=4))return false
  if(p.mastery9!=null&&!pairs(p.mastery9,([key,m])=>/^(knight|mage|assassin|warrior|ranger)-[0-4]$/.test(key)&&m&&[m.zones,m.bosses,m.clears].every(n=>nat(n))))return false
  if(p.schools9!=null&&!pairs(p.schools9,([k,n])=>Object.hasOwn(guild,k)&&nat(n)&&n<5))return false
  if(p.thread8!=null&&!pairs(p.thread8,([k,n])=>Object.hasOwn(guild,k)&&nat(n)&&n<=5))return false
  if(p.discovered8!=null&&(!Array.isArray(p.discovered8)||p.discovered8.length>12||!p.discovered8.every(id=>Object.hasOwn(cuts,id))))return false
  if(!Chronicle.valid(p))return false
  if(p.pinned8!=null&&!p.discovered8?.includes(p.pinned8))return false
  if(p.display8!=null&&(!nat(p.display8)||p.display8>=5))return false
  if(p.focus8!=null&&!['','W','A','R','G','S','T'].includes(p.focus8))return false
  if(p.pity!==undefined&&!pairs(p.pity,([k,v])=>nat(v)&&v<=2))return false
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
 function arrange(ids,p=profile,showcase=false){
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
   if(i===ids.length){
    if(!showcase)return true
    const [arm,spell]=placed
    if(!edge(arm,spell))return false
    // A single swap can move a support from the starting spell to the
    // weapon. Reserve both edges in the *next* bag, never a saved layout.
    const [left,top,width,height]=steps[Math.max(1,rank(p))]
    let a=false,b=false
    for(let y=top;y<top+height;y++)for(let x=left;x<left+width;x++){
     if(used.has(x+y*8))continue
     const pin={id:'S01',x,y,r:0}
     if(edge(pin,spell))b=true
     else if(edge(pin,arm))a=true
     if(a&&b)return true
    }
    return false
   }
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
  // The second expansion adds a column on the left. Reserve its corner for
  // the 2×2 shortbow in either split layout, without moving saved gear.
  if(k==='ranger'&&n===0&&rank(p)<2)return [
   {id:'W19',x:2,y:3,r:1},{id:'G22',x:3,y:2,r:0},{id:'C01',x:5,y:4,r:0}
  ]
  const group=guild[k].signature
  const primary=k==='knight'?[0,2,1][n]:n
  for(const id of new Set([group[primary],...group])){
   const ids=[arm(k,n),id,'C01']
   const pack=arrange(ids,p,true)||arrange(ids,p)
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
 const unlock=n=>n<=2?'累計通過 '+n+' 區':'完成第 '+(n-2)+' 章'
 return {steps,unlock,slot,growth,has,promote,rank,allow,ready,stance,set,stock,valid,validProfile,layout,standard,arm,plant,commit,arrange,copy}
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

