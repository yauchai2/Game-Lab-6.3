'use strict'
// Pairs always consume two actual instances. Skill bonds alone retain both pieces.
const gearPairs=[
 ['W03','R07','W22'],['W09','W03','W24'],['W04','R07','W28'],['W22','W28','W18'],
 ['W05','W11','W06'],['W14','W12','W27'],['W05','W12','W33'],
 ['W01','W16','W08'],['W10','W01','W29'],['W16','W10','W23'],['W01','W08','W20'],
 ['W19','W26','W25'],['W07','W26','W31'],['W07','W19','W30'],
 ['W02','W13','W17'],['W13','W15','W32'],['W02','W15','W21']
].map(([a,b,out])=>({a,b,out,name:db[out].name,key:pairKey(a,b),effect:equipmentText({id:out,l:1})}))
// Preserve the original key and output of every shared recipe. Only the
// matching stance may use this second destination for the same two items.
const direct16=[
 ['fist','W11','W05','W33'],['orb','W01','W16','W23'],['shortbow','W26','W19','W30']
].map(([stance,a,b,out])=>({a,b,out,stance,name:db[out].name,key:pairKey(a,b)+'@'+stance,effect:equipmentText({id:out,l:1})}))
gearPairs.push(...direct16)
const supportPairs=[
 ['S01','S02','散射連鎖'],['S03','S04','疾速增幅'],['S05','S06','永續領域'],
 ['S07','S11','霜之迴響'],['S08','S12','共生共鳴'],['S09','S10','守護滋養']
].map(([a,b,name])=>({a,b,name,key:pairKey(a,b),effect:db[a].effect+' '+db[b].effect}))
const cutPairs=Object.entries(cuts).map(([out,[name,,,,,,a,b]])=>({a,b,out,name,key:pairKey(a,b),effect:db[out].effect+' 適用於'+cutDescription(out)+'。'}))
const singles=[
 {key:'level',name:'同款鍛造',a:'W03',b:'W03',effect:'兩件同款同級裝備合成一件。二階為 1.65 倍，三階為 2.3 倍。'},
 {key:'infuse',name:'魔晶砂淬鍊',a:'M01',b:'G01',effect:'消耗 3 份魔晶砂，令一件技能的主數值提高 10%。每件限一次。'},
 {key:'sew',name:'縫上護符',a:'M04',b:'A01',effect:'消耗 1 軸金線，為一件防具增加 10 點生命上限。每件限一次。'},
 {key:'brew',name:'紅莓藥水',a:'M03',b:'M03',effect:db.C01.effect}
]
const books=[
 {title:'技能',type:'skill',rules:skillPairs,cost:'M02',amount:1},
 {title:'裝備',type:'gear',rules:[singles[0],...gearPairs]},
 {title:'輔助',type:'support',rules:supportPairs,cost:'M01',amount:2},
 {title:'素材',type:'material',rules:singles.slice(1)},
 {title:'質變',type:'cut',rules:cutPairs,cost:'M01',amount:2}
]
const costRules={infuse:['M01',3],sew:['M04',1],brew:['M03',2]}
function findCrafts(tab,focus=null){
 const book=books[tab],list=[]
 for(const original of book.rules){
  if(!usableRule(original))continue
  const rule=original
  let matches=[],reason='',fee=costRules[rule.key]||(book.cost?[book.cost,book.amount]:null)
  if(rule.key==='brew')matches.push([])
  else if(rule.key==='infuse'||rule.key==='sew'){
   const test=rule.key==='infuse'?i=>skill(i)&&!i.infused:i=>i.id[0]==='A'&&!i.star
   matches=inventory.filter(test).map(i=>[i])
   reason=rule.key==='infuse'?'需未淬鍊技能':'需無護符防具'
  }else{
   const leveling=rule.key==='level'
   const ok=i=>tab===0?!i.mate:tab===2||tab===4?!i.extra:true
   const base=inventory.filter(i=>leveling?gear(i)&&i.l<3:i.id===rule.a&&ok(i))
   const other=inventory.filter(i=>leveling?gear(i)&&i.l<3:i.id===rule.b&&ok(i))
   let linked=false
   for(const a of base)for(const b of other){
    if(a===b||leveling&&(a.uid>=b.uid||a.id!==b.id||a.l!==b.l))continue
    linked=true
    if(edge(a,b))matches.push([a,b])
   }
   if(!matches.length){
    if(leveling)reason=linked?'需共邊':'需同款同級'
    else if(tab===0&&inventory.some(i=>[rule.a,rule.b].includes(i.id)&&fusion(i)?.key===rule.key))reason='已連結'
    else if(linked)reason='需共邊'
    else if(tab===0&&inventory.some(i=>[rule.a,rule.b].includes(i.id)&&i.mate))reason='已綁定技能'
    else if(!missingFor(rule).length&&stash.some(i=>i&&[rule.a,rule.b].includes(i.id)))reason='在暫存'
    else if(!base.length&&!other.length)reason='缺兩件'
    else reason='缺'+db[base.length?rule.b:rule.a].name
   }
  }
  if(!matches.length){if(!focus)list.push({tab,rule,reason,fee,items:[]});continue}
  for(const items of matches){
   if(focus&&!items.includes(focus))continue
   let unavailable=fee&&materials[fee[0]]<fee[1]?'缺'+db[fee[0]].name:''
   if(rule.key==='brew'&&!vacancy({id:'C01',r:0})&&!stash.includes(null))unavailable='沒有空位'
   if(items.some(i=>i.loan19||i.socket19))unavailable='借裝不可加工'
   if(tab===1&&items.some(i=>i.cut))unavailable='先取下鑲石'
   if(tab===1&&rule.out&&Techniques.enabled()&&items.includes(handPiece())){
    const rest=inventory.filter(i=>!items.includes(i))
    const product=vacancy({id:rule.out,r:0,l:Math.max(...items.map(i=>i.l))},rest,items[0])
    if(!handPiece(product?rest.concat(product):rest))unavailable=product?'先換武器架式，保留一件主武器':'先騰空間放入新武器'
   }
   if(rule.out&&!vacancy({id:rule.out,r:0},inventory.filter(i=>!items.includes(i)))&&!stash.includes(null))unavailable='沒有空位'
   list.push({tab,rule,items,fee,reason:unavailable})
  }
 }
 return list.sort((a,b)=>Number(!!a.reason)-Number(!!b.reason))
}
const availableCrafts=()=>books.flatMap((_,k)=>findCrafts(k)).filter(e=>!e.reason)
function craftName(e){
 const a=e.items[0]
 if(e.rule.key==='level'&&a)return nameOf(a)+' · '+['','二階','三階'][a.l]
 if(['sew','infuse'].includes(e.rule.key)&&a)return e.rule.name+' · '+nameOf(a)
 return e.rule.name
}
function putCrafted(item,origin){
 const placement=vacancy(item,inventory,origin)
 if(placement){
  Object.assign(item,placement)
  inventory.push(item)
 }else stash[stash.indexOf(null)]=item
 return item
}
function performCraft(e){
 if(e.items?.some(i=>i.loan19||i.socket19))return say('借裝不可加工')
 if(!prep()||atHome()||drag||modal&&modal!=='book'||!Voyage.allow(e.tab===4?'cuts':'craft'))return
 const valid=findCrafts(e.tab).find(k=>k.rule===e.rule&&!k.reason&&k.items.length===e.items.length&&k.items.every((i,j)=>i===e.items[j]))
 if(!valid)return say('請檢查材料和位置')
 checkpoint()
 const [a,b]=e.items
 const name=craftName(e)
 // Keep the rarer stamp, with the first ingredient winning ties.
 const stamp=Relics.rare(b)&&!Relics.rare(a)?b.stamp:a?.stamp||b?.stamp
 if(e.fee)materials[e.fee[0]]-=e.fee[1]
 let result=a
 if(e.rule.key==='level'){
  inventory=inventory.filter(i=>i!==b);a.l++
  if(a.star&&b.star)materials.M04++
  a.star=!!(a.star||b.star)
 }else if(e.rule.key==='infuse')a.infused=true
 else if(e.rule.key==='sew')a.star=true
 else if(e.rule.key==='brew')result=putCrafted(make('C01'))
 else if(e.tab===0){a.mate=b.uid;b.mate=a.uid}
 else if(e.tab===1||e.tab===4){
  inventory=inventory.filter(i=>i!==a&&i!==b)
  result=putCrafted({...make(e.rule.out),l:Math.max(a.l,b.l)},a)
  if(e.rule.stance)result.recipe16=e.rule.key
 }else if(e.tab===2){
  inventory=inventory.filter(i=>i!==b)
  a.skin='';a.r=0;a.extra=b.id;a.combo=name
 }
 // Pass one imprint on to the new instance. The city original stays in the vault.
 if(b&&(e.rule.key==='level'||[1,2,4].includes(e.tab))){
  const source=[a,b].filter(i=>i.origin).sort((x,y)=>y.plus-x.plus||y.mods.length-x.mods.length)[0]
  if(source)Object.assign(result,{origin:source.origin,plus:source.plus,mods:[...source.mods]})
 }
 if(stamp&&gear(result))result.stamp=stamp
 Chronicle.made(e.rule)
 if(run.tracked===e.rule.key)run.tracked=null
 run.crafts++
 FirstSteps.mark('forge')
 bagOpen=true;modal='';resetChoice();selected=result
 shopAction(e.tab===0?'G02':'G01');sound('forge')
 changed();say('合成了 '+name+(inside(result)?'':'，已放入暫存'))
}
function releaseLink(i){
 if(!prep()||!i.mate||!inside(i))return
 checkpoint()
 const partner=byId(i.mate,owned())
 if(partner)delete partner.mate
 delete i.mate
 materials.M02++
 changed();say('已拆開，收回一份虹晶簇')
}
