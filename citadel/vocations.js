'use strict'
const discipline=(k=job,n=run?.stance||0)=>guild[k].kit[n]||guild[k].kit[0]
const branchOf=(id,k=job)=>guild[k].kit.find(b=>b.items.includes(id))
const ownerOf=id=>jobs.filter(k=>canWear(id,k))
function canWear(id,k=job){
 if(!Object.hasOwn(guild,k)||!Object.hasOwn(db,id))return false
 if(id[0]==='W'||id==='R07')return guild[k].arms.includes(id)
 if(id[0]==='G')return guild[k].skills.includes(id)
 return true
}
const usableRule=(p,k=job,n,modern)=>!p.key.includes('+')||(
 (!p.stance||(modern??(run?.rules16===1))&&p.stance===discipline(k,n).id)&&
 [p.a,p.b,p.out].filter(Boolean).every(id=>canWear(id,k)))
const eligiblePaths=(k=job)=>Object.keys(paths).filter(a=>{
 const p=paths[a]
 return p[2].split(' ').some(id=>canWear(id,k))&&guild[k].skills.some(id=>db[id].tags.includes(p[1]))
})
function handPiece(bag=inventory,k=job,n=run?.stance||0){
 const type=discipline(k,n)
 return bag.filter(i=>type.items.includes(i.id)).sort((a,b)=>(weaponRules[b.id]?.[0]||0)*factor(b)-(weaponRules[a.id]?.[0]||0)*factor(a)||b.l-a.l)[0]
}
const handName=()=>db[handPiece()?.id||discipline().items[0]].name
const classAbilities={
 G13:['星芒盾擊','11/01','傷害 飛射 奧術 星誓',{v:45,c:2.1,b:1},'飛盾命中後彈向附近一名敵人，每次命中獲得 4 點短暫護盾。','#2789e2','ward'],
 G14:['守誓聖印','010/111','傷害 範圍 持續 奧術 星誓',{v:25,c:5.5,r:2.4,t:4},'在準星下留下四秒聖印。每次脈衝命中時，圈內的你獲得 6 點護盾。','#f7a923','sun'],
 G15:['破曉槍陣','1/1/1','傷害 飛射 奧術 星誓',{v:52,c:3,p:2},'射出兩道穿透槍芒，擊退非首領敵人。','#46c7ec','spear'],
 G16:['地裂','11/10','傷害 範圍 火焰 怒火',{v:39,c:3.8,r:1.65},'向準星延伸三道地裂，範圍交錯處可重複命中。','#ef6932','crack'],
 G17:['戰吼','111','傷害 範圍 雷電 怒火',{v:37,c:5.6,r:3},'震暈周圍小怪並積兩層怒火。','#f39827','cry'],
 G18:['烈火飛輪','11/11','傷害 飛射 火焰 怒火',{v:48,c:2.6},'飛輪穿過敵陣後折返，回程再次命中。','#e74933','wheel'],
 G19:['棱晶散射','11/10','傷害 飛射 寒冰 符文',{v:25,c:1.9,p:3},'同時發射三枚寒晶，命中減速。近距離可多次命中。','#a566ee','prism'],
 G20:['秘法渦心','11/01','傷害 範圍 持續 奧術 符文',{v:22,c:5.5,r:2.15,t:4},'在準星下打開渦心，每次脈衝吸引附近的小怪。','#625edb','galaxy'],
 G21:['折光移形','01/11','傷害 範圍 雷電 符文',{v:52,c:4.5,r:1.9},'朝準星瞬移最多四米，分別在起點與落點放電。','#6d8ff7','shift'],
 G22:['穿林箭','111','傷害 飛射 風 鷹眼',{v:46,c:1.8},'射出一道貫穿敵陣的風箭，每穿過一名敵人便增強 15%，最多三層。','#1faa78','feather'],
 G23:['棘網','10/11','傷害 範圍 持續 自然 鷹眼',{v:19,c:5.5,r:2.5,t:4},'在準星處展開荊棘，令敵人減速 48%，小怪首次踏入會被定住。','#79b53b','web'],
 G24:['疾風箭雨','010/111','傷害 範圍 奧術 鷹眼',{v:32,c:4.8,r:2.6},'準星位置連下三陣箭雨，鎖定區域，毋須持續站定。','#169fba','rain'],
 G25:['蝕月毒鏢','11/10','傷害 飛射 自然 潛影',{v:34,c:1.8},'命中後再造成三次各 35% 的毒傷，雙刃可乘隙追擊。','#b346b1','toxin'],
 G26:['暮色煙幕','11/01','傷害 範圍 持續 風 潛影',{v:19,c:5.8,r:2.4,t:4},'在腳下留下煙幕，敵人減速 45%，留在煙幕內承受的傷害減半。','#7362b5','mist'],
 G27:['鏡影步','10/11','傷害 範圍 奧術 潛影',{v:47,c:3.8,r:2.2},'穿到準星方向四米內，原地和落點先後斬擊，啟動影襲。','#d6588f','twin']
}
const foundry={
 W25:['鷹翼長弓','11/10/10/11',[31,'飛射','v',.38],'longbow','#e29a1d'],
 W26:['青芽短弓','11/11',[11,'風','c',.22],'shortbow','#52b44b'],
 W27:['熔岩巨斧','111/010/010',[35,'火焰','r',.3],'axe','#e74c29'],
 W28:['曙光銀槍','1/1/1/1',[29,'奧術','v',.38],'lance','#449ade'],
 W29:['月虹法典','11/11',[14,'傷害','c',.22],'codex','#854cce'],
 W30:['蜂羽短弓','11/10/11',[22,'自然','v',.34],'shortbow','#ff9a21'],
 W31:['雷鷹重弩','111/010/010',[33,'範圍','r',.3],'crossbow','#6189dc'],
 W32:['夜幕鉤鐮','111/100/100',[29,'風','v',.35],'crescent','#9152c4'],
 W33:['熔核拳套','11/11',[26,'通用','c',.16],'fist','#e4552b'],
 R07:['守誓典籍','11/11',[0,'奧術','v',.24],'codex','#9066d4']
}
function newEntry(id,name,layout,tags,stats,effect,category){
 let m=layout.split('/')
 const mask=m.slice(),rotations=[]
 for(let i=0;i<4;i++){
  rotations.push(m);m=Array.from(m[0],(_,k)=>m.map(s=>s[k]).reverse().join(''))
 }
 return db[id]={id,name,category,shape:layout,tags:tags.split(' '),width:mask[0].length,height:mask.length,area:mask.join('').split('1').length-1,mask,rotations,stats,effect}
}
for(const [id,[n,layout,tags,stats,effect,c,sign]] of Object.entries(classAbilities)){
 const i=newEntry(id,n,layout,tags,stats,effect,'職業技能')
}
for(const [id,[n,layout,rule,type,c]] of Object.entries(foundry)){
 const i=newEntry(id,n,layout,type,{},'',id==='R07'?'飾物':'武器')
 weaponRules[id]=rule
}
variants.book[0]='R07'
for(const id of ['T01','T02','T09'])cuts[id][1]+=' G13 G15 G18 G19 G22 G25'
cuts.T03[1]+=' G14 G16 G17 G20 G23 G24 G26'
cuts.T04[1]+=' G14 G20 G23 G26'
// One non-tradable keepsake per chapter. These use the accessory allowance
// and real bag cells. Never include them in a drop, craft or prize pool.
const letters18=[
 ['蜜蠟花','1','翻滾時留下蜜花，引爆附近敵人。貼武器擴大範圍，貼技能會震暈。'],
 ['迴潮珠','11','施法命中後，下一次主攻在兩處之間捲起潮水。貼武器擴闊水路，貼技能減速。'],
 ['螢燈籠','1/1','擊倒敵人收集螢火，下次主攻放出追光。貼武器可多儲一枚，貼技能追光會跳躍。'],
 ['暖心郵封','11','翻滾穿過危險區，或挨打後，釋放冰環。貼武器凍結小怪，貼技能為隊伍補盾。'],
 ['歸航鐘','01/11','主攻和施法交替命中三次，敲出環形音波。貼武器再響一聲，貼技能縮短冷卻。']
]
letters18.forEach(([name,layout,effect],j)=>newEntry('H0'+(j+1),name,layout,'旅途 信物',{},effect,'信物'))
const guildBonds=[
 ['G13','G14','守望光輪','盾擊與聖印交替，在身邊展開光環，補 22 護盾並震開敵群。','ring'],
 ['G13','G15','銀河營壘','飛盾銜接槍陣，從左右再射出兩道穿透槍芒。','fork'],
 ['G16','G17','山鳴','地裂交織戰吼，立刻再震三次，並蓄滿怒火。','quake'],
 ['G16','G18','熔岩風車','飛輪與地裂令腳下迸出六片穿透火刃。','nova'],
 ['G19','G20','冰霜共振','向渦心釋放冰爆，凍結圈內小怪並造成範圍傷害。','ice'],
 ['G19','G21','千面棱鏡','折射出三道追擊寒晶，優先分散到附近敵人。','prism'],
 ['G22','G23','風棘獵場','穿林箭織成棘網後，在棘網中心追加三輪箭雨。','rain'],
 ['G22','G24','萬箭齊發','引導四支風箭，分別追擊附近敵人。','hunt'],
 ['G25','G26','紫霧繚繞','煙幕爆開，範圍內所有敵人中毒，並獲得影襲。','venom'],
 ['G25','G27','夜幕分身','殘影在敵陣中心連斬三次，重置閃避冷卻。','shade']
].map(([a,b,name,effect,weave])=>({a,b,name,weave,key:pairKey(a,b),effect:'共邊合成後，4 秒內各施放一次。'+effect}))
skillPairs.push(...guildBonds)
Object.assign(paths,{
 oath:['不落軍旗','星誓','W03 W09 W04 R07','施放星誓技能時，下一次主攻也能觸發完美格擋的星芒。','#ffdc58'],
 furnace:['熔爐心臟','怒火','W05 W14 W11 W12','每次施放怒火技能額外積一層怒火。','#ffa964'],
 glyph:['符文迴路','符文','W16 W01 W10','符文技能觸發追加隕石後，所有技能冷卻縮短一秒。','#da99fb'],
 canopy:['風林獵手','鷹眼','W19 W26 W07','施放鷹眼技能後，下一次主攻必定分出側箭。','#6aedb9'],
 duskfall:['月下雙生','潛影','W02 W13 W15','施放潛影技能令殘影就緒，同時縮短閃避冷卻一秒。','#f297da']
})
// A forged class weapon retains the signature link of its original branch.
for(const [n,key] of ['oath','furnace','glyph','canopy','duskfall'].entries()){
 const arms=guild[jobs[n]].kit.flatMap(kit=>kit.items)
 paths[key][2]=[...new Set([...paths[key][2].split(' '),...arms])].join(' ')
}
const signaturePath=()=>['oath','furnace','glyph','canopy','duskfall'][jobs.indexOf(job)]
const brassKey=newEntry('C07','寶箱銅匙','1','補給',{},'靠近寶箱自動用掉一把。放在暫存格無效。','補給')
function applyStance(n){
 if(!prep()||trial||drag||!profession().kit[n]||run.stance===n)return
 if(atHome())return moveToRole(job,n)
 checkpoint();run.stance=n
 resetChoice();changed();sound('socket')
 say(profession().name+'　·　'+handName()+(handPiece()?'':'　·　借用'))
}
