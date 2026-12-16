'use strict'
// Campaign, merchant, guild, workshop and field all ask this same catalogue.
// The three branches have a free practice implement. Found pieces keep their own
// grid cells, sockets and links, even if a different type is currently in hand.
let job='knight'
const guild={
 knight:{
  finisher:'星盾誓約',technique:'震退身邊的敵人，獲得 24 點護盾，持續 4 秒。',
  name:'騎士',title:'星盾近衛',color:'#2185c5',glow:'#ffce47',life:190,speed:1,armour:2,dash:1.8,
  art:'赤羽',trait:'星誓',talent:'精準格擋後，下一次主攻會放出星芒，擊退前方敵人並回復 12 點護盾。',
  skills:'G01 G02 G04 G07 G08 G10 G11 G13 G14 G15',
  signature:['G13','G14','G15'],utility:['盾躍','旋斬','突刺'],extras:'R07',
  kit:[
   ['sword','劍盾','W03 W22 W18','三段連斬，第三劍橫掃。蓄力重斬可打出更闊的劍光。'],
   ['lance','長槍','W04 W28','瞄準直線刺穿整排敵人。槍尖命中超過兩米外的目標，額外造成 35% 傷害。'],
   ['buckler','飛盾','W09 W24','飛盾往返各命中一次。回程接盾時補充護盾，可一邊移動一邊改變路線。']
  ]
 },
 warrior:{
  finisher:'裂地怒吼',technique:'震裂大地，震暈小怪 1.2 秒。命中時蓄滿怒火。',
  name:'戰士',title:'赤銅先鋒',color:'#bc5031',glow:'#ff9441',life:235,speed:.92,armour:1,dash:2,
  art:'赤銅',trait:'怒火',talent:'每次主攻命中或受傷積一層怒火。三層後下次主攻震裂地面，回復 7 點生命。',
  skills:'G02 G04 G05 G06 G07 G10 G16 G17 G18',signature:['G16','G17','G18'],utility:['撼地','風車','撞陣'],extras:'W12',
  kit:[
   ['axe','巨斧','W14 W27','大弧橫掃。命中後留下三次流血，第三擊能掃到身後。'],
   ['maul','戰鎚','W05 W06','砸向準星方向，落點產生圓形震波。蓄力後範圍加大，震暈小怪。'],
   ['fist','拳套','W11 W33','每次出拳連擊兩段並向前踏步，貼身迅速積聚怒火。']
  ]
 },
 mage:{
  finisher:'霜月結界',technique:'凍結附近小怪 1.6 秒。法陣命中時獲得一枚符文。',
  name:'法師',title:'秘法學者',color:'#8455c4',glow:'#d3a3ff',life:150,speed:1,armour:0,dash:1.55,
  art:'秘法',trait:'祕法輪轉',talent:'每次主攻命中積一枚符文。三枚時施放傷害技能，消耗符文並在落點追加隕石。',
  skills:'G01 G02 G03 G04 G05 G06 G11 G12 G19 G20 G21',signature:['G19','G20','G21'],utility:['隕落','環爆','移形'],
  kit:[
   ['wand','法杖','W16 W08 W20','向前送出擴散魔彈，在第一個命中點爆開。蓄力時爆風擴大。'],
   ['orb','法珠','W01 W23','射出電珠，命中後跳往附近另一名敵人。蓄力可多跳兩次。'],
   ['codex','魔導書','W10 W29','在準星處寫下法印，短暫延遲後接連兩次落雷，可越過前排敵人。']
  ]
 },
 ranger:{
  finisher:'千羽風暴',technique:'向四周射出大範圍箭雨，令敵人減速 45%，持續 2 秒。',
  name:'遊俠',title:'翠羽巡林者',color:'#108765',glow:'#bcf868',life:165,speed:1.1,armour:0,dash:1.5,
  art:'翠羽',trait:'鷹眼',talent:'連續兩次主攻命中後，下一箭分出兩枚側箭。閃避後立即獲得一次鷹眼。',
  skills:'G03 G05 G08 G09 G10 G12 G22 G23 G24',signature:['G22','G23','G24'],utility:['躍射','環射','疾行'],
  kit:[
   ['longbow','長弓','W19 W25','遠距離穿透直線上的敵人。按住 K 蓄力，再鬆開射出更寬的貫穿箭。'],
   ['shortbow','短弓','W26 W30','移動中每次主攻連發兩箭。按住左鍵走射，蓄力可扇形散射。'],
   ['crossbow','十字弓','W07 W31','射出爆裂弩矢，命中帶範圍震退。射擊後需回氣，蓄力可連爆兩次。']
  ]
 },
 assassin:{
  finisher:'朧月連斬',technique:'連斬兩次，重置翻滾冷卻並取得一次影襲。',
  name:'刺客',title:'暮影行者',color:'#564886',glow:'#ff8acc',life:155,speed:1.16,armour:0,dash:1.25,
  art:'暮影',trait:'影襲',talent:'每次閃避或突進後 1.8 秒內，下一次主攻由殘影重演，並縮短閃避冷卻。',
  skills:'G03 G04 G05 G06 G11 G12 G25 G26 G27',signature:['G25','G26','G27'],utility:['影落','月舞','穿影'],
  kit:[
   ['daggers','雙刃','W02 W21','貼近敵人快速交叉連擊。已中毒或生命低於三成的敵人會受額外傷害。'],
   ['stars','飛鏢','W13 W17','向前擲出三枚飛鏢。蓄力可增加至五枚，近距離能集中命中同一目標。'],
   ['crescent','月鐮','W15 W32','拖回弧線內的敵人，第三擊收割整圈。蓄力時捕捉距離更遠。']
  ]
 }
}
const jobs=Object.keys(guild)
for(const [key,k] of Object.entries(guild)){
 k.key=key;k.skills=k.skills.split(' ')
 k.kit=k.kit.map(([id,name,items,desc],n)=>({id,name,items:items.split(' '),desc,n,job:key}))
 k.arms=k.kit.flatMap(b=>b.items).concat(k.extras?k.extras.split(' '):[])
}
const profession=(key=job)=>guild[key]
// The timestamps and motion ids retain their original meaning, while the
// names on the contact sheet describe the implement that is now in hand.
const actionGroupNames=['戰鬥','防守與商店','移動','進階招式','施法','受擊與復原','合成與獎勵','角色演出']
function actionName(code,key,kit){
 if(kit==='sword')return model.moves[code].name
 const role=guild[key],tool=role.kit.find(b=>b.id===kit).name
 const ranged=key==='ranger'||key==='mage'||['buckler','stars'].includes(kit)
 return ({
  A03:ranged?'瞄準出招':'踏前突擊', A04:tool+'主攻',A05:tool+'連擊',
  A08:'勝利歡呼',B01:'抬手防禦',B02:'戒備',B04:'解除防禦',D01:'第三段強攻',
  D06:'震退',D08:role.utility[1],E01:'遠距施放',E03:'魔法護罩',H03:'整理裝束'
 })[code]||model.moves[code].name
}
