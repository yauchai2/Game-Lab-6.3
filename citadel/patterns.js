'use strict'
// Each pattern is packed with the same four rotations as a live inventory.
// Reserve touching edges for the bond and the path before adding secondary items.
function weaveStudy(k,role=job,wish){
 const [,tag,match,blurb]=paths[k]
 const slots=guild[role].skills.filter(id=>db[id].tags.includes(tag))
 const pairs=skillPairs.filter(p=>usableRule(p,role))
 const pair=wish||pairs.find(p=>slots.includes(p.a)||slots.includes(p.b))
 const first=pair?(slots.includes(pair.a)?pair.a:pair.b):slots[0]
 const second=pair?(first===pair.a?pair.b:pair.a):guild[role].signature[0]
 const weapons=match.split(' ').filter(id=>canWear(id,role))
 const side=weapons.find(id=>branchOf(id,role))||weapons[0]
 const arm=branchOf(side,role)?side:discipline(role,0).items[0]
 const form=(id,types)=>types.find(t=>accepts(t,{id}))
 const bag=[]
 function put(id,touch=[],cut,x=3,y=2,must=false){
  const candidates=[]
  for(let r=0;r<4;r++)for(let b=0;b<rows;b++)for(let a=0;a<columns;a++){
   const piece={id,x:a,y:b,r,l:1,cut}
   if(!cells(piece).every(([u,v])=>inBag(u,v)&&!at(u,v,null,bag)))continue
   const score=touch.filter(i=>i&&edge(i,piece)).length
   if(must&&score<touch.length)continue
   candidates.push([score*500-6*Math.abs(x-a)-6*Math.abs(y-b)-r,piece])
  }
  const best=candidates.sort((a,b)=>b[0]-a[0])[0]?.[1]
  if(best)bag.push(best)
  return best
 }
 const host=put(first,[],form(first,['T01','T09','T06','T03','T05']),2,2)
 const mate=put(second,[host],form(second,['T04','T02','T05','T03']),4,3,!!pair)
 const tool=put(side,[host],form(side,['T07','T08','T10']),2,1,true)
 if(!tool||!mate)throw Error('Missing combination '+role+'/'+k+' '+first+' '+second)
 if(side!==arm)put(arm,[mate,host],'T07',6,1)
 const help=['S01','S05','S09','S08','S03','S10','S04','S12','S07','S02'].filter(id=>compatible(id,{},host,[])||compatible(id,{},mate,[]))
 for(const id of [...new Set(help)].slice(0,4))put(id,[host,mate].filter(h=>compatible(id,{},h,[])),null,4,2)
 if(!bag.some(o=>o.id==='A05'))put('A05',[],'T12',0,4)
 const hint=(pair?pair.name+'　·　':'')+blurb
 const reserve=form(first,['T02','T04','T05','T03'])||'S04'
 return {role,id:first,mate:pair?.key,stance:branchOf(arm,role)?.n||0,title:pair?.name||paths[k][0],hint,reserve,list:bag.map(o=>[o.id,o.x,o.y,o.cut,o.r])}
}
const designs={}
function patternSet(role=job){
 if(designs[role])return designs[role]
 const all={},pathIds=eligiblePaths(role)
 for(const k of pathIds)all[k]=weaveStudy(k,role)
 const own=pathIds.at(-1),p=skillPairs.find(b=>b.a===guild[role].signature[0]&&b.b===guild[role].signature[2])
 const test=weaveStudy(own,role,p)
 return designs[role]={byPath:all,shortcuts:[all[own],test,...pathIds.slice(0,2).map(k=>all[k])]}
}
function workshopCatalogue(){
 const index={}
 for(const role of jobs)for(const [key,plan] of Object.entries(patternSet(role).byPath)){
  const id=role==='knight'?key:role+'~'+key
  index[id]={...plan,key}
 }
 return index
}
function recipePattern(key){
 const role=jobs.find(j=>eligiblePaths(j).includes(key))
 return patternSet(role).byPath[key]
}
function borrowPattern(j,k){
 const pattern=k?patternSet().byPath[k]:patternSet().shortcuts[j]
 if(!pattern)return
 inventory=pattern.list.map(([id,x,y,cut,r])=>Object.assign(make(id,x,y),{r},cut?{cut}:{}))
 if(pattern.mate){inventory[0].mate=inventory[1].uid;inventory[1].mate=inventory[0].uid}
 run.stance=pattern.stance
 stash[0]=make(pattern.reserve)
}
