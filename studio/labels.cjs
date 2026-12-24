'use strict'
// Display names only. IDs, linked samples, gains and timing come from Foley.
const words={
 '介面': 'hover 指向 tap 點選 wait 未能使用 pick 拿起 drop 放下 turn 旋轉 bag 打開背包 path 路線 focus 專注 socket 鑲嵌 forge 合成 relic 遺物 relicGold 稀有遺物 castRelic 喚醒遺物 myth11 神話裝備 coin 拾取金幣 unlock 開啟寶箱 vault11 開鎖 built 建造 trait 天賦 charged 蓄力完成 start 出發 win 勝利 lose 失敗',
 '城鎮':'pinwheel 風車 orange 採果 oven 烤爐 gateBell 鐘聲 gateLift 升起城門 wake18 浪花 plip 水泡 leaf 樹葉 buzz 蜂鳴 nectar 花蜜 returnBee 蜂群返航 postmark 郵戳 rescue18 救援 lettersHome 寄回家書 keepsake 信物 resonance 共鳴',
 '移動':'step-grass 草地腳步 step-stone 石板腳步 step-wood 木橋腳步 step-snow 雪地腳步 step-grit 砂礫腳步 grassStep 草葉摩擦 dash 翻滾 evade 閃避 leap 跳躍 snap 折斷',
 '戰鬥':'slash 揮斬 reverse 反手斬 thrust 刺擊 heavy 重擊 spin 迴旋 crash 撞擊 shatter 碎裂 topple 倒下 hit 命中 chip 輕觸 hurt 受傷 guard 格擋 parry 完美格擋 stagger 破防 alert 警示 pulseAlert 危險預警',
 '封面':'cover-slime 史萊姆跳躍 cover-knight 騎士伸手 cover-start 點擊開始 cover-audio 聲音開關',
 '技能':'cast 施法起手 skill 技能發動 fireCast 火球釋放 fireDraw 火球蓄力 fireHit 火球命中 fireWall 火牆 emberDraw 引火 ash 餘燼 shardCast 冰箭釋放 shardDraw 冰箭蓄力 crystalBreak 冰晶碎裂 crystalChip 冰晶碰撞 arcCast 釋放雷弧 arcDraw 雷弧蓄力 windDraw 起風 whirlStop 旋風消散 rockHit 落石命中 stoneDraw 引石 fallingRock 隕石落下 rockAfter 碎石落地 wardRise 護壁升起 wardDraw 護壁蓄力 wardTap 護壁受擊 wardPop 護壁破裂 springHarp 回春生效 springDraw 引泉 waveBreak 潮汐拍岸 tideDraw 潮汐起手 waveEcho 潮汐回流 iceOpen 霜環展開 iceDraw 青霜蓄力 glacial 冰川 iceStep 踏冰 iceClose 霜環消散 bowDraw 拉弓 skyBow 向天放箭 mirrorLand 鏡影著地 mirrorDraw 鏡影起手 mirrorSlip 鏡影穿行 mirrorEcho 殘影 ray 光束 moon 月刃 fold 摺疊 eruption 噴發'
}
function label(data){
 const table=new Map()
 for(const [k,pairs] of Object.entries(words)){
  const list=pairs.split(' ')
  for(let i=0;i<list.length;i+=2)table.set(list[i],[k,list[i+1]])
 }
 const byId=new Map(data.rows.map(r=>[r.id,r]))
 for(const row of data.rows){
  if(!row.id.startsWith('fx:'))continue
  const id=row.id.slice(3)
  let entry=table.get(id)
  if(id.startsWith('release-')){
   const weapon=byId.get('stance:'+id.slice(8))
   if(weapon)entry=['武器',weapon.name+'出手']
  }else if(id.startsWith('impact-')){
   const [,kind,strong]=id.split('-')
   entry=['命中',({edge:'刀刃',string:'弓弦',guard:'盾牌',weight:'鈍器',crystal:'結晶'}[kind]||kind)+(strong?'重擊':'命中')]
  }else if(byId.has(id))entry=['技能',byId.get(id).name]
  else{
   const m=id.match(/^(pond|gate|letter18|zap|hearth|whirl|iceRipple|gust)(\d)(!)?$/)
   if(m){
    const town={pond:'水池',gate:'關卡',letter18:'家書'},magic={zap:'雷擊',hearth:'熾焰',whirl:'旋風',iceRipple:'冰紋',gust:'箭風'}
    entry=[town[m[1]]?'城鎮':'技能',(town[m[1]]||magic[m[1]])+' '+(+m[2]+1)+(m[3]?' · 完成':'')]
   }
  }
  if(entry)[row.kind,row.name]=entry
 }
}
module.exports=label
