'use strict'
// Reference illustration variants use their own masks. Generic drops retain the
// original 72-item catalogue's four discrete orientations and transparent holes.
const variants={
 blade:['W03',['001','010','100'],[12,47,149,144],5,-4],
 emerald:['S03',['1'],[66,0,39,50],6,1],
 jewel:['S04',['1'],[324,0,54,52],-1,1],
 fire:['G02',['11','01'],[247,99,72,80],28,-5],
 lightning:['G04',['1','1','1'],[324,107,49,75],-1,56],
 ring:['R02',['1'],[117,200,47,57],4,-7],
 boots:['A05',['11','11'],[5,245,111,85],-2,-15],
 book:['W10',['11','11'],[166,260,104,100],0,1]
}
// The supplied 72-piece pack also serves the older prototypes. Localise it
// here, before recipes, the codex and passive rules read the same item records.
const travelItems={
 W01:['潮汐法珠','金圈包住透明的海藍法珠。','放入晶輪中央，正好填滿一格缺口。'],
 W07:['海風翼弩','薄荷色的弓臂向兩側展開，中央鑲著海藍寶石。'],
 W12:['咚咚戰鼓','紅鼓纏著交叉的米白綁繩，收納時鼓槌放在下方。'],
 W03:['晨曦長劍','象牙銀劍刃，金色護手和紅色圓尾。'],W04:['藍鋼長槍','藍晶槍尖，細長握柄。'],W09:['橡木飛盾'],
 W10:['紫晶魔導書','書頁以黃金包角，封面鑲著寶石。'],
 W13:['旋葉飛刃','兩片嫩葉以綠寶石相接。'],
 W17:['日耀飛鏢'],W20:['雙音叉'],W23:['熔火鎖鏈','五枚紅橙色鏈節連成兩次轉折。'],
 W24:['黎明晶輪','深藍晶輪繞過八格，中央鏤空。','中央可放進一顆法珠。'],
 A01:['赤羽頭盔'],A03:['鎖甲背心','凸出的肩甲保護左肩。'],A07:['緋紅披風','金扣繫著紅布，右側較長。'],
 R03:['琥珀吊墜','金鏈垂下一顆切面琥珀。'],
 C02:['魔力藥水','水滴形瓶子，裝著清澈藍液。'],M01:['魔晶砂','裝滿晶砂的小布袋。'],
 G06:['隕石','帶著焰尾的隕石。'],G07:['護壁','琉璃結界。'],G10:['石衛'],
 S09:['厚壁','深藍底上鑲著銀色護壁。'],S07:['迴響','粉晶與波紋。'],S12:['共鳴','四枚共鳴晶片。']
}
for(const [id,[name,art,fit]] of Object.entries(travelItems)){
 const item=db[id]
 item.name=name
 if(art)item.art=art
 if(fit)item.fit=fit
}
for(const id of ['G06','G07','G10'])db[id].tags=db[id].tags.map((tag,j)=>j===2?'奧術':tag)
db.G10.effect='召喚 1 名石衛，每秒造成 25 傷害，持續 9 秒。重新召喚會替換原有石衛。'
db.W15.fit='右下方可放紫晶魔導書或赤熊拳套。'
db.S09.fit='護壁的盾量從 55 提高到 74.25。'
db.A02.fit='可原位替換赤羽頭盔。'
db.C06.name='換物券'
db.C06.effect='放入背包，每區可額外更換一次四選一。'
db.M04.effect='縫上護符，最大生命 +10。每件防具限一次。'
for(const pair of catalog.pairs){
 if(pair.a==='G05'&&pair.b==='G06'){
  pair.name='碎岩風暴'
  pair.effect='隕石落在旋風內，向外濺出 4 顆碎岩，每顆造成 15 傷害。'
 }
 if(pair.a==='G07'&&pair.b==='G08')pair.effect='護壁生效時，回春把溢出的治療轉為護盾。最多補回 20 點，不超過本次盾量上限。'
 if(pair.a==='G09'&&pair.b==='G10')pair.effect='石衛登場時，芽靈攻速提高 25%，持續 4 秒。重複觸發會刷新時間。'
}
// This adventure is manually aimed. Keep the supplied catalogue file intact.
for(const [id,effect] of Object.entries({
 G01:'朝瞄準方向發射火球，基礎傷害 40。',
 G02:'在瞄準處點燃火圈，落地及其後每秒造成 18 傷害，維持 4 秒。',
 G04:'向瞄準方向放電，擊中首名敵人後再跳 2 次，每次造成 35 傷害。',
 G06:'在瞄準處標出落點，0.55 秒後隕石落下，造成 110 傷害。',
 G12:'展開跟隨自己的冰霧，每秒造成 20 傷害及 25% 減速，維持 5 秒。',
 S06:'持續時間 ×1.50。再次施放時，重疊的同源法陣會刷新。'
}))db[id]={...db[id],effect}
const offersDefault=['W09','G01','S03','A04']
const shopArt=[[10,392,86,88],[119,398,86,81],[240,394,70,84],[334,397,94,88]]
const tileArt=[[0,0,114,128],[114,0,113,128],[227,0,108,128],[335,0,112,128]]
const prices=[[0,85,65,32],[114,85,57,32],[224,85,58,32],[334,85,62,32]]
// A uid identifies one instance through rotations, crafting, undo and checkpoint reloads.
let lab=null,nextId=1,inventory,stash,offers,costs,bought,selected,offer,drag,originalDeals,storeItem
let materials,perks,run,historyStack=[],marketRoll=0,report=null
const make=(id,x=0,y=0,skin='')=>({id,x,y,skin,r:0,l:1,uid:nextId++})
const variant=(skin,x,y)=>make(variants[skin][0],x,y,skin)
const skill=i=>i.id[0]==='G',gear=i=>'WAR'.includes(i.id[0]),support=i=>i.id[0]==='S'
const cell=(x,y)=>({x:707+x*53,y:59+y*52})
const columns=8,rows=7,slots=5,finalWave=12
const round=n=>+n.toFixed(2)
function mask(i){
 if(!i.skin)return db[i.id].rotations[i.r]
 let m=variants[i.skin][1]
 for(let j=0;j<i.r;j++)m=Array.from(m[0],(_,k)=>m.map(s=>s[k]).reverse().join(''))
 return m
}
const offsets=i=>mask(i).flatMap((row,y)=>[...row].flatMap((v,x)=>v==='1'?[[x,y]]:[]))
const cells=i=>offsets(i).map(([x,y])=>[i.x+x,i.y+y])
const inBag=(x,y)=>x>=0&&y>=0&&x<columns&&y<rows
const owned=()=>[...inventory,...stash.filter(Boolean)]
const inside=i=>inventory.includes(i)
const tagged=(i,t)=>db[i.id].tags.includes(t)
function at(x,y,except,bag=inventory){
 return bag.find(i=>i!==except&&mask(i)[y-i.y]?.[x-i.x]==='1')
}
function fits(q,except,bag=inventory){
 return canWear(q.id)&&cells(q).every(([x,y])=>openCell(x,y)&&!at(x,y,except,bag))
}
function vacancy(i,bag=inventory,origin){
 const rotations=[0,1,2,3].map(k=>(k+i.r)%4)
 if(origin)for(const r of rotations){
  const q={...i,r,x:origin.x,y:origin.y}
  if(fits(q,i,bag))return q
 }
 for(const r of rotations)for(let y=0;y<rows;y++)for(let x=0;x<columns;x++){
  const q={...i,r,x,y}
  if(fits(q,i,bag))return q
 }
}
function edge(i,j){
 if(i===j)return
 if(typeof Weave!=="undefined"&&Weave.portals(i,j))return cell(4,3)
 const B=cells(j)
 for(let [x,y] of cells(i))for(let [a,b] of B)if(Math.abs(x-a)+Math.abs(y-b)===1)return cell((x+a+1)/2,(y+b+1)/2)
}
const factor=i=>[0,1,1.65,2.3][i.l]*(1+.04*((i.plus||0)+(i.socketBonus?.plus||0)))
const count=(id,bag=inventory)=>bag.reduce((n,i)=>i.id===id?Math.max(n,factor(i)):n,0)
const active=(id,bag=inventory)=>bag.some(i=>i.id===id)
const bonus=id=>perks.includes(id)
const nameOf=i=>i.combo||(i.stamp?Relics.title(i):db[i.id].name)
const parts=i=>[i.id,i.extra].filter(Boolean)
const byId=(uid,bag=inventory)=>bag.find(i=>i.uid===uid)
const pairKey=(a,b)=>[a,b].sort().join('+')
const fusion=(i,bag=inventory)=>{
 const j=i.mate&&byId(i.mate,bag)
 if(j&&j.mate===i.uid&&edge(i,j))return skillPairs.find(p=>p.key===pairKey(i.id,j.id))
}
function compatible(id,s,g,bag){
 if(id==='S12')return bag.filter(i=>skill(i)&&(!s||edge(s,i))).length>=2
 return db[id].tags.some(t=>t==='通用'||tagged(g,t))
}
function linksTo(s,g,bag=inventory){
 if(!support(s)||!skill(g)||!edge(s,g))return []
 return parts(s).filter(id=>compatible(id,s,g,bag))
}
const supports=(s,g,bag=inventory)=>linksTo(s,g,bag).length>0
// Every weapon has a real effect. The second component is applied only along a shared edge.
const weaponRules={
 W01:[0,'奧術','v',.22], W02:[8,'自然','v',.18], W03:[15,'傷害','v',.06],
 W04:[18,'飛射','v',.19], W05:[24,'範圍','r',.16], W06:[31,'雷電','v',.35],
 W07:[12,'飛射','c',.18], W08:[15,'水','v',.42], W09:[0,'守護','v',.25],
 W10:[0,'傷害','v',.24], W11:[21,'守護','c',.12], W12:[10,'召喚','v',.36],
 W13:[13,'風','c',.22], W14:[21,'火焰','v',.16], W15:[24,'持續','t',.24],
 W16:[4,'回復','v',.38], W17:[20,'奧術','v',.38], W18:[36,'寒冰','v',.32],
 W19:[17,'飛射','v',.42], W20:[9,'通用','c',.14], W21:[28,'水','c',.24],
 W22:[26,'雷電','c',.25], W23:[8,'連鎖','v',.48], W24:[16,'通用','v',.36]
}
function gearLink(w,g,bag=inventory){
 if(!gear(w)||!skill(g)||!edge(w,g))return
 if(w.id==='R01'&&tagged(g,'火焰'))return ['v',.1*factor(w)]
 if(w.id==='R02'&&tagged(g,'寒冰'))return ['slow',.05*factor(w)]
 const rule=weaponRules[w.id]
 if(rule&&(rule[1]==='通用'||tagged(g,rule[1])))return [rule[2],rule[3]*factor(w)]
}
function maxLife(bag=inventory){
 return profession().life+Math.round(25*count('A01',bag))+bag.filter(i=>i.star).length*10+(bonus('oak')?45:0)+(Relics.has('heart',bag)?20:0)
}
function build(bag=inventory){
 return {
  power:Math.round((47+bag.reduce((n,i)=>n+(weaponRules[i.id]?.[0]||0)*factor(i)*(handPiece(bag)===i||!branchOf(i.id)?1:.35),0))*(bonus('sword')?1.35:1))+(Relics.has('edge',bag)?8:0),
  defense:profession().armour+Math.round(2*count('W09',bag)+3*count('A03',bag))+(bonus('oak')?2:0)+(Relics.has('shell',bag)?2:0),
  speed:Math.min(1.85,profession().speed+.12*count('A05',bag)+(bonus('breeze')?.15:0)),
  max:maxLife(bag),dash:profession().dash*(bonus('breeze')?2/3:1)-(Relics.has('wind',bag)?.12:0)
 }
}
const skillPairs=[...catalog.pairs,{a:'G02',b:'G04',name:'熾雷風暴',effect:'雷弧命中火圈內的敵人時，觸發半徑 1.8 米的雷爆，造成 48 傷害。每次施放限一次。'}].map(p=>({...p,key:pairKey(p.a,p.b)}))
function stats(i,bag=inventory){
 let {v,c,p=1,b=0,r=0,t=0,n=0}=db[i.id].stats
 const links=[...new Set(bag.filter(support).flatMap(s=>linksTo(s,i,bag)))]
 const has=id=>links.includes(id),equipment=[]
 const mult={v:1,c:1,r:1,t:1,slow:0},linkedIds=new Set()
 for(const w of bag){
  const effect=gearLink(w,i,bag)
  if(!effect||linkedIds.has(w.id))continue
  linkedIds.add(w.id)
  const [k,a]=effect
  mult[k]+=k==='c'?-a:a
  equipment.push(w)
 }
 if(tagged(i,'傷害')&&bonus('arcane'))mult.v+=.18
 if((tagged(i,'水')||tagged(i,'雷電'))&&active('G11',bag)&&active('G04',bag))mult.v+=.08*count('R05',bag)
 if(has('S01')){p+=2;v*=.75}
 if(has('S02'))b+=2
 if(has('S03')){v*=1.3;c*=1.1}
 if(has('S04'))c*=.8
 if(Relics.has('gleam',bag))c*=.92
 if(has('S05'))r*=1.25
 if(has('S06'))t*=1.5
 if(has('S08')){n++;v*=.85}
 if(has('S09'))v*=1.35
 if(has('S10'))v*=1.4
 if(has('S12'))v*=1.15
 if(i.infused)v*=1.1
 v*=1+.04*((i.plus||0)+(i.socketBonus?.plus||0))
 for(const id of links){
  const bonus=Math.max(0,...bag.filter(q=>q.id===id&&linksTo(q,i,bag).includes(id)).map(q=>q.plus||0))
  if(bonus)c*=1-.04*bonus
 }
 v*=mult.v;c*=Math.max(.45,mult.c);r*=mult.r;t*=mult.t
 const slow=Math.min(.65,Math.max(i.id==='G23'?.48:i.id==='G26'?.45:0,has('S11')?.20:0,tagged(i,'寒冰')?.25+mult.slow:0))
 return {i,form:i.cut,v,c,p,b,r:r*47,t,n,links,equipment,slow,echo:has('S07'),pair:fusion(i,bag)?.key,cd:0}
}
function statLine(s){
 const unit=s.i.id==='G07'?'護盾':s.i.id==='G08'?'治療':'傷害'
 const qty=s.form==='T06'?'巨靈每擊 ':s.n?s.n+' 隻 × ':s.p>1?s.p+' 枚 × ':''
 const power=s.v*(s.form==='T06'?s.n*1.25:s.form==='T02'?.78:s.form==='T04'?.55:s.form==='T09'?.65:1)
 return '冷卻 '+round(s.c)+' 秒　'+qty+round(power)+' '+unit+(s.b?' · '+s.b+' 跳':'')
}
function extraLine(s){
 return [s.r?'半徑 '+round(s.r*(s.form==='T04'?.6:1)/47)+' 米':'',s.t?'維持 '+round(s.t)+' 秒':'',s.slow?'減速 '+round(s.slow*100)+'%':'',s.echo?'迴響 40%':'',s.form==='T09'?'引導最多 6 次':''].filter(Boolean).join(' · ')
}
function equipmentText(i){
 const w=weaponRules[i.id],k=factor(i),a=n=>round(n*k)
 if(w){
  const [dmg,tag,mode,amount]=w
  const boost={v:'威力 +',c:'冷卻 −',r:'半徑 +',t:'時長 +'}[mode]+a(amount*100)+'%'
  return [(dmg?'主攻威力 +'+a(dmg):i.id==='W09'?'受傷 −'+a(2):'') || '', '相鄰'+(tag==='通用'?'所有':tag)+'技能'+boost].filter(Boolean).join('。')
 }
 return ({
  A01:'最大生命 +'+a(25),A02:'每區首次受擊後，移速 +'+a(25)+'%，維持 3 秒。',
  A03:'每次受傷減少 '+a(3)+' 點，最低 1 點。',A04:'每區首次施法的該次冷卻縮短 '+Math.min(80,a(40))+'%。',
  A05:'移動速度 +'+a(12)+'%',A06:'每拾取 5 枚金幣，回復 '+a(3)+' 點生命。',
  A07:'每區首次跌至 30% 生命以下，獲得 '+a(30)+' 點護盾 4 秒。',A08:'每區開始獲得 '+a(12)+' 點護盾 6 秒。',
  R01:'相鄰的火焰技能傷害 +'+a(10)+'%',R02:'相鄰的寒冰技能減速額外提高 '+a(5)+' 個百分點。',
  R03:'每區首次回復生命時額外回復 '+a(12)+' 點。',R04:'每區結算額外獲得 '+Math.round(a(2))+' 金幣。',
  R05:'同時攜帶水及雷電技能時，兩類技能傷害 +'+a(8)+'%。',R06:'每區首次施放冷卻至少 5 秒的技能，該次冷卻縮短 '+a(1)+' 秒。'
 })[i.id]||db[i.id].effect
}
const boons={
 sword:['淬鋼之鋒','W18','主攻威力提高 35%。'],
 oak:['古樹之心','A01','生命上限 +45，受傷減少 2 點。'],
 arcane:['魔力湧動','W01','所有傷害技能的威力加成提高 18%。'],
 breeze:['疾風步','A05','移速 +15%，閃避冷卻縮短三分之一。'],
 harvest:['滿載而歸','R04','每區多得 5 金幣，清場額外回復 20 生命。'],
 dawn:['破曉之光','W24','每區首 8 秒獲得 50 護盾。']
}
const pricesByType={G:8,S:6,T:9,W:12,A:10,R:7,M:4,C:5}
const costOf=id=>pricesByType[id[0]]+(['C05','R04','C06'].includes(id)?2:0)
const discount=()=>0
const payable=j=>0
const saleValue=i=>Math.max(1,Math.floor(costOf(i.id)*.4*factor(i)))+(i.extra?2:0)
const refreshFee=()=>marketRoll<(1+Number(talent('barter'))+Number(active('C06')))?0:Infinity
function roll(){
 if(Techniques.enabled()){
  Finds.table()
  costs=offers.map(costOf);originalDeals=false;bought=null;return
 }
 const random=Adventure8.dice(20+marketRoll),pick=pool=>Adventure8.choice(pool,random)
 const all=owned(),ids=all.map(i=>i.id)
 const desired=items=>items.filter(p=>usableRule(p)).flatMap(p=>ids.includes(p.a)&&!ids.includes(p.b)?[p.b]:ids.includes(p.b)&&!ids.includes(p.a)?[p.a]:[])
 const category=types=>Object.keys(db).filter(id=>types.includes(id[0])&&canWear(id))
 const gearIds=category('WAR'),gemIds=category('G'),supportIds=category('S')
 const fresh=pool=>pool.filter(id=>!ids.includes(id))
 const weighted=(pool,priority)=>priority.length&&random()<.42?pick(priority):pick(pool)
 const fav=discipline().items,possible=gearIds.filter(id=>fav.includes(id)||id[0]==='W')
 const equipment=weighted(random()<.43?(random()<.5?fav:possible):gearIds,desired(gearPairs).concat(all.filter(i=>gear(i)&&i.l<3).map(i=>i.id)))
 const gem=weighted(fresh(gemIds).length?fresh(gemIds):gemIds,desired(skillPairs))
 const synergies=supportIds.filter(id=>all.some(g=>skill(g)&&db[id].tags.some(t=>t==='通用'||tagged(g,t))))
 const assist=weighted(supportIds,[...desired(supportPairs),...fresh(synergies)])
 const supply=pick(category('C').filter(id=>id!=='C05'||!run.revived))
 const gems=(Voyage.ready('cuts')?category('T'):[]).filter(id=>all.some(i=>accepts(id,i))&&!all.some(i=>i.cut===id||i.id===id))
 offers=[equipment,gem,assist,gems.length&&(wave%2===0&&!marketRoll||random()<.5)?pick(gems):supply]
 if(!marketRoll&&[2,8].includes(wave)&&!ids.includes('C07'))offers[3]='C07'
 if(!marketRoll&&wave===2){
  // The first shelf should allow learning placement even after a player
  // deliberately spreads their starting kit out in the small inner pocket.
  const fitsNow=id=>vacancy({id,r:0})
  const armour=['A01','A03','A05'].filter(fitsNow)
  offers[0]=armour.length?pick(armour):['R03','R04','R06'].find(fitsNow)||equipment
  const choices=profession().signature.filter(id=>!ids.includes(id))
  offers[1]=choices.find(fitsNow)||fresh(gemIds).find(fitsNow)||choices[0]||gem
  const available=synergies.filter(id=>id!=='S12')
  offers[2]=pick(available.length?available:['S03'])
  // Teach one visible change with the skill actually packed. Other visits
  // and re-rolls keep the normal pool, including tracked recipes.
  if(profile.clears===1){
   const lead=orderedSpells()[0]
   if(lead)offers[2]=['S01','S08','S07','S05','S09','S10','S04'].find(id=>
    available.includes(id)&&compatible(id,null,lead,inventory)&&!ids.includes(id))||offers[2]
  }
 }
 // After the first support and the stamped weapon, demonstrate a real
 // class bond. A manual wish below always wins, and rerolls stay random.
 if(!marketRoll&&wave===3&&profile.clears===2){
  const lead=orderedSpells()[0]
  const mate=guildBonds.filter(r=>usableRule(r)&&[r.a,r.b].includes(lead?.id))
   .flatMap(r=>[r.a,r.b]).find(id=>!ids.includes(id)&&vacancy({id,r:0}))
  if(mate)offers[1]=mate
 }
 if(!marketRoll&&wave===4&&gems.includes('T09'))offers[3]='T09'
 if(!marketRoll&&wave===6&&gems.includes('T10'))offers[3]='T10'
 const wished=wishedId()
 if(wished&&canWear(wished))offers['WAR'.includes(wished[0])?0:wished[0]==='G'?1:2]=wished
 if(!lab&&!trial)Adventure8.curate();else Dungeons.curate();costs=offers.map(costOf);originalDeals=false;bought=null
}
function resetBag(n=Voyage.stance()){
 nextId=1
 materials={M01:0,M02:1,M03:0,M04:0}
 perks=[];run={rules15:1,radiance:0,kills:0,seconds:0,revived:false,crafts:0,damage:0,record:[],choices:[],cleared:0}
 historyStack=[];marketRoll=0;report=null;bought=null;originalDeals=false
 selected=offer=storeItem=drag=null;Voyage.plant(n);Chronicle.resume()
}
// One tracked named pair can guide the NEXT restock without replacing the current four offers.
function trackedRule(){
 if(run.tracked?.startsWith('path/')){
  const id=run.tracked.slice(5)
  if(eligiblePaths().includes(id))return pathPlan(id)
 }
 return run.tracked&&[...gearPairs,...skillPairs,...supportPairs,...cutPairs].find(p=>p.key===run.tracked&&usableRule(p))
}
function missingFor(rule){
 if(rule?.path)return rule.missing
 if(!rule?.key.includes('+'))return []
 const items=owned()
 return [rule.a,rule.b].filter(id=>!items.some(i=>i.id===id&&!i.extra&&!i.mate))
}
function wishedId(){return missingFor(trackedRule())[0]}
function setWish(rule){
 if(!prep()||modal!=='book'||lab||!rule.key.includes('+'))return
 applyWish(rule)
 renderBook(true)
}
function applyWish(rule,automatic=false){
 if(rule?.path?!eligiblePaths().includes(rule.path):!rule||!usableRule(rule))return
 run.tracked=run.tracked===rule.key?null:rule.key
 if(!automatic)Chronicle.track(run.tracked?rule:null)
 delete run.wish15
 // Tracking is a preference, independent from undoing a board edit.
 for(const step of historyStack){step.run.tracked=run.tracked;delete step.run.wish15}
 saveGame();clearPanel()
 const id=wishedId()
 say(!run.tracked?'已取消追蹤':id?(Techniques.enabled()?db[id].name+' · 下次合適時 50%，再下次必出':'下次四選一會提供 '+db[id].name):rule.path?'已集齊流派所需物品':'已集齊這組配方的物品')
}
