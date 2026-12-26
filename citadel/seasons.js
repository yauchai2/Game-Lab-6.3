'use strict'
// Each tell is built once in the same coordinates used by collision. The
// marks stay on the ground if the knight rolls, dashes or adjusts the lens.
const Seasons=(()=>{
 const profiles=[
  {archer:'蜜鈴蜂',shot:'蜜滴',ink:'#ce471a',light:'#ffbd32',speed:1,tempo:[.98,1,1.04,1,1],elements:['flame','ice','flame'],shouts:['焰心','霜潮','炎冠'],
   tips:['火印鎖定腳下，圈滿前要離開。盾牌擋不住地火。','冰陣橫向展開，往上或往下閃避。冰陣會減速。','炎冠會交替放出火環、三道火印和爆炎。火環中央安全。']},
  {archer:'水手燕鷗',shot:'水珠',ink:'#1061c0',light:'#6bf2ff',speed:1.08,tempo:[1.06,1,.97,1.02,1.03],elements:['surf','surf','surf'],shouts:['雙鉗','巨浪','潮汐'],
   tips:['蟹鉗從左右夾擊，向船長靠近或拉開距離。','浪頭沿巨鯊朝向逐段湧起，往兩側閃開。','潮環和直線巨浪輪流出現。遇到潮環可留在綠色中央。']},
  {archer:'提燈蛾',shot:'螢粉',ink:'#7312ad',light:'#f5a6ff',speed:.89,tempo:[.83,.92,1.09,.91,.96],elements:['spore','spore','spore'],shouts:['紅傘','月翼','幻夢'],
   tips:['毒傘每次散開三枚孢子。趁外圍孢子還沒開花，走出三角形。','月蛾雙翼交替掃過地面。先避開第一道斜線，再回到剛才的位置。','避開花心和花瓣，沿空隙走出去。下一次花瓣會轉向。']},
  {archer:'霜羽梟',shot:'冰晶',ink:'#2751ad',light:'#88edff',speed:1.1,tempo:[1.07,1.02,.95,.99,1],elements:['ice','ice','ice'],shouts:['雪角','冰宮','極光'],
   tips:['雪角在你腳下放出斜排冰錐。垂直於冰錐排列方向閃避。','兩道冰牆會先後合攏。走向兩旁或穿過剛碎裂的冰牆。','極光每次改變角度。閃開交叉的冰道，冰晶命中會減速。']},
  {archer:'雲燕',shot:'日芒',ink:'#ba4310',light:'#ffe239',speed:1.04,tempo:[.99,1.06,1.02,1,1.11],elements:['solar','bolt','solar'],shouts:['晨曦','鳴雷','日輪'],
   tips:['金色光束鎖定你的方向，往光束兩旁移動。','三道落雷依次出現，第一道落下後可走回中央。','日輪在光環和旋轉十字之間切換。趁光束聚滿前移到斜角。']}
 ]
 const palette={
  flame:['#e7380e','#fff3a6','#ff6328'],ice:['#1163d6','#ccffff','#5ac8ff'],
  surf:['#006d97','#d6ffff','#42dff8'],spore:['#9511b5','#ffe2fa','#da6dff'],
  solar:['#d3500b','#fff7af','#ffbb28'],bolt:['#6736c4','#f2ffff','#9ac4ff']
 }
 const profile=(chapter=terrain?.chapter||0)=>profiles[chapter],tier=()=>Dungeons.tier()
 function tell(m,preview=false){
  const b=m.k===3,n=b?tier():0,returns=!preview&&b&&Postwhale.here(m)
  const chapter=returns?Postwhale.send(m):terrain.chapter
  if(chapter===-1)return
  const el=preview?profile().elements[tier()]:b?profiles[chapter].elements[n]:['ice','surf','spore','ice','bolt'][chapter]
  const from=hazards.length
  const count=returns?m.castCount/2:b?++m.castCount:0
  const [tone,rim,color]=palette[el]
  const h=Duet.aim(m),aim=Math.atan2(h.y-m.y,h.x-m.x),alt=count%2===0
  const origin={x:h.x,y:h.y},base={m,ice:el==='ice',el,tone,rim,color,t:0,damage:b?(wave===4?18:wave===12&&chapter===4?49:wave>=12?52+wave:21+wave):8+wave,inner:0}
  function point(a,l){return {x:origin.x+l*Math.cos(a),y:origin.y+l*Math.sin(a)}}
  function spot(p,r,life,inner=0){
   if(p!==origin&&!walkmap.canWalk(p.x/METRE,p.y/METRE,.05))return
   hazards.push({...base,...p,r,life:life+(b&&wave===4?.32:0),inner})
  }
  function lane(a,rad,length,life,shift=0){
   const center=point(a+PI*.5,shift)
   const u=Math.cos(a)*length,v=Math.sin(a)*length
   const start={x:center.x-u,y:center.y-v},end={x:center.x+u,y:center.y+v}
   if(!walkmap.canWalk(center.x/METRE,center.y/METRE,.05))return
   stopAtWall(center,start);stopAtWall(center,end)
   hazards.push({...base,...center,r:rad,start,end,life:life+(b&&wave===4?.32:0)})
  }
  if(preview){
   // A single slower version of the final pattern, with normal elite damage.
   if(chapter===0)tier()===2?spot(origin,174,1.92,65):spot(origin,94,1.76)
   if(chapter===1)spot(origin,193,1.8,78)
   if(chapter===2){
    spot(origin,68,1.45)
    for(let j=0;j<4;j++)spot(point(PI*.5*j+.785,137),70,2)
   }
   if(chapter===3||chapter===4){
    const a=chapter===3?.58:aim
    lane(a,52,213,1.62);lane(a+PI*.5,52,213,chapter===3?1.62:1.96)
   }
   m.cast=4.1;m.sprint=Math.max(2.04,m.sprint);m.chant=.6
   sound(chapter===1?'pulseAlert':'alert',m.x)
   return
  }
  let rest=0
  if(!b)spot(origin,m.elite&&wave>=9?115:60,m.elite&&wave>=9?.89:1.08)
  else if(chapter===0){
   if(n===2&&count%3===1)spot(origin,174,1.65,65)
   else if(n===1&&alt||n===2&&count%3===2)for(const x of [-157,0,157])spot(point(0,x),94+n*8,1.31)
   else spot(origin,94+n*8,1.29)
  }else if(chapter===1){
   if(!n)for(const i of [-1,1])spot(point(aim+PI*.5,75*i),99,1.31)
   else if(n===2&&!alt)spot(origin,193,1.66,78)
   else{
    for(let j=-1;j<=2;j++)spot(point(aim,131*j),84,1.18+(j+1)*.21)
    rest=.33
   }
  }else if(chapter===2){
   if(n===1){
    const l=alt?PI*.28:-PI*.28
    lane(l,57,214,1.19);lane(-l,57,214,1.86);rest=.43
   }else if(n===0){
    for(let j=0;j<3;j++)spot(point(aim+TAU*j/3,57),78,1.34+.168*j)
   }else{
    spot(origin,74,1.19)
    for(let j=0;j<4;j++)spot(point(PI*.5*j+count*.785,137),76,1.74)
    rest=.36
   }
  }else if(chapter===3){
   if(n===0)for(let i of [-1,0,1])spot(point(alt?.72:-.72,i*138),84,1.35)
   else if(n===1){
    const a=alt?PI*.5:0
    lane(a,69,205,1.28,48);lane(a,68,205,1.91,-48);rest=.44
   }else{
    lane(count*.58,52,213,1.45);lane(count*.58+PI*.5,52,213,1.45)
   }
  }else if(!n)lane(aim,75,232,1.18)
  else if(n===1){
   spot(origin,88,1.08)
   for(let i of [1,-1])spot(point(aim+PI*.5,i*155),92,i>0?1.46:1.84)
   rest=.4
  }else if(alt)spot(origin,206,1.58,72)
  else{
   lane(aim,54,249,1.3);lane(aim+PI*.5,54,249,1.58);rest=.28
  }
  // Keep ring centres safe. The final boss counters stationary attackers.
  if(b&&!returns&&(wave>=12||wave>=8&&wave===Dungeons.size())&&!hazards.some(h=>h.m===m&&h.inner)){
   spot({x:m.x,y:m.y},135,2.15)
   if(wave===Dungeons.size()&&!trial&&!lab)spot(origin,98,.83)
   if(m.enraged)spot(origin,109,2.64)
   rest+=.35
  }
  if(b&&!returns&&!lab&&!trial&&m.hp<m.max*.62&&wave>=6){
   // Announce the second phase once. Ring centres stay safe.
   if(!m.echoPhase){
    m.echoPhase=true;sound('stagger',m.x)
    effect('combo',m.x,m.y-140,1.1,{str:['餘火','回潮','孢子雨','碎冰','追光'][chapter],color:rim})
   }
   if(!hazards.some(h=>h.m===m&&h.inner)){
    if(chapter===1)lane(aim,47,185,2.28,alt?89:-89)
    if(chapter===2)for(let i=0;i<3;i++)spot(point(count+i*TAU/3,143),58,2.33)
    if(chapter===3)lane(aim+PI*.5,48,200,2.4)
    if(chapter===4){
     const last=m.lastAim||origin
     spot(last,98,1.95)
     if(wave>=10)lane(aim+PI*.25,52,265,2.62)
    }
   }
   m.lastAim=origin
  }
  if(b&&!lab&&!trial&&!returns&&typeof Postroad!=='undefined')Postroad.offer(m,origin,from)
  const finale=b&&!lab&&!trial&&wave===Dungeons.size()&&wave>=6
  m.cast=b?Math.max(finale?1.94:2.05,4.3-.12*wave-(m.enraged?.67:0)-(finale?.34:0))+rest:5.4
  if(b){m.chant=.53;sound(el==='ice'?'glacial':hazards.at(-1)?.inner?'pulseAlert':'alert',m.x)}
 }
 function erupt(a){
  const {color,ice,r,inner,m}=a
  if(inner)effect('nova',a.x,a.y,.4,{color,r,inner})
  else if(a.start){
   const len=dist(a.start,a.end),n=Math.max(1,Math.round(len/(1.34*r)))
   for(let i=0;i<=n;i++){
    const x=a.start.x+(a.end.x-a.start.x)*i/n,y=a.start.y+(a.end.y-a.start.y)*i/n
    effect('burst',x,y,.36,{color,r});sparkle(x,y,color,5)
   }
  }else{effect('burst',a.x,a.y,.4,{color,r});sparkle(a.x,a.y,color,16)}
  if(m.k===3){
   if(!m.lastBoom||elapsedFight-m.lastBoom>.16)sound(ice?'shatter':'eruption',a.x)
   m.lastBoom=elapsedFight
   if(prefs.motion)cameraKick=Math.max(cameraKick,.47)
  }
 }
 return {profile,tier,tell,erupt,palette}
})()
const bossHint=()=>Postwhale.active()?Postwhale.hint:Seasons.profile().tips[Seasons.tier()]+(wave>=12?' 連擊穿盾，架勢強化時先閃避。':wave>=8?' 法術可穿盾。':'')
