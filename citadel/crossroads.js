'use strict'
const Road=(()=>{
 const events=[
  ['流浪鍛造師','用一件備用裝備，把主武器升一階。只影響這一趟。','W01'],
  ['受傷的旅人','送出一瓶生命藥，旅人將在每個戰區為你撐起短暫護盾。','C01'],
  ['餘燼祭壇','下一區敵我的攻擊都加強。你多造成 18% 傷害，承受多 12%。','T02'],
  ['藏寶洞穴','使用一把鑰匙，獲得魔晶砂 4 份和護盾。沿路靠近洞穴可再探索寶庫。','C07'],
  ['精英狩獵','第一隻敵人變為精英，通過後優先出現所選類別。','W02'],
  ['時光泉水','把上次錯過的一件物品換進本次四選一的最後一格。','T12'],
  ['林間樹洞','留下一件裝備，取出一顆相容的輔助寶石。','S03']
 ]
 const archive=()=>profile.mastery9??={}
 function event(){
  if(lab||trial||bridge16||Pursuit.invite()||phase!=='shop'||bought||wave<3||run.road9?.wave===wave)return -1
  const r=Adventure8.dice(819)
  if(wave!==3&&(wave%2===0||r()>.73))return -1
  const pool=[0,1,2,3,4,5,6].filter(n=>n!==run.road9?.kind&&(!isBoss()||n!==4))
  const valid=pool.filter(j=>plans(j).length)
  return valid.length?Adventure8.choice(valid,r):-1
 }
 function plans(j){
  const trade=owned().filter(i=>gear(i)&&i!==handPiece()&&!i.cut&&!i.mate&&!i.extra)
  const weapon=handPiece(),a=[]
  if(j===0&&weapon?.l<3)for(const i of trade)a.push(['熔掉'+nameOf(i),()=>{detach(i);weapon.l++}])
  if(j===1&&!run.friend9&&active('C01'))a.push(['贈藥同行',()=>{consumeItem('C01');run.friend9=true}])
  if(j===2)a.push(['接受試煉',()=>{}])
  if(j===3&&active('C07'))a.push(['用鑰匙開門',()=>{consumeItem('C07');materials.M01+=4;run.spareWard=true}])
  if(j===4)for(const [family,label] of [['W','武器'],['S','輔助寶石'],['G','技能']])a.push(['追尋'+label,()=>{run.hunt9=family}])
  if(j===5&&Techniques.enabled()){
   const old=run.roll11||[]
   const to=old[3]
   if(run.lock!==3&&!run.protected15?.includes(3)&&to&&!bought){
    for(const q of run.skipped15||[]){
     const id=q.id
     if(!Weave.validDeal(q)||offers.includes(id)||!canWear(id)||!Finds.usable(id))continue
     if(id==='C05'&&run.revived||id==='C07'&&(!Finds.chestAhead()||active(id,owned())))continue
     if(id[0]==='T'&&(!Voyage.ready('cuts')||equippedCut(id)))continue
     if(to.grade>=3&&q.grade<3&&!old.slice(0,3).some(v=>v.grade>=3))continue
     a.push([db[to.id].name+' → '+db[id].name+(q.grade?' · '+Weave.grades[q.grade]:''),()=>{
      offers[3]=id;costs[3]=costOf(id);old[3]={...q};run.shelf=[...offers]
     }])
    }
   }
  }else if(j===5&&run.lock!==3)for(const id of new Set((run.lastShelves||[]).flat().reverse())){
   if(!offers.includes(id)&&canWear(id)&&(cuts[id]?Adventure8.host(id):vacancy({id,r:0})))a.push([db[id].name,()=>{offers[3]=id;costs[3]=costOf(id);run.shelf=[...offers];if(run.roll11?.[3])run.roll11[3].id=id}])
  }
  if(j===6){
   const id=Object.keys(db).filter(id=>id[0]==='S'&&canWear(id)&&orderedSpells().some(g=>compatible(id,null,g,inventory))).sort((a,b)=>Number(b===Schools.info()[3])-Number(a===Schools.info()[3]))[0]
   if(id)for(const i of trade){
    const pos=vacancy({id,r:0},inventory.filter(o=>o!==i),inside(i)?i:null)
    if(pos||stash.includes(null)||stash.includes(i))a.push([nameOf(i)+' → '+db[id].name,()=>{
     detach(i);const item=make(id)
     if(pos)inventory.push(Object.assign(item,pos));else stash[stash.indexOf(null)]=item
    }])
   }
  }
  return a
 }
 function take(j,k){
  if(j<0||j!==event()||drag||modal||!plans(j)[k])return false
  checkpoint();plans(j)[k][1]()
  run.road9={wave,kind:j};resetChoice();prepareLife();changed();sound('forge')
  FieldNotes.mark('encounter',{j,k});return true
 }
 const activeRoad=j=>run.road9?.wave===wave&&run.road9.kind===j
 function chooseAI(){
  const j=event()
  if(j===4||j===3||j===0&&owned().some(o=>stash.includes(o)&&gear(o))||j===2&&hero.hp>hero.max*.92)take(j,0)
 }
 function record(win){
  const id=job+'-'+Schools.at(),book=archive(),m=book[id]??={zones:0,bosses:0,clears:0}
  if(win){m.zones++;if(isBoss())m.bosses++;if(wave===Dungeons.size())m.clears++}
 }
 function discover(){
  const j=event()
  if(j<0||modal||drag||document.querySelector('dialog[open]'))return
  const [name,copy,id]=events[j]
  const d=node('dialog',document.body,null,'inn8 encounter')
  const head=node('header',d)
  icon(head,id);node('h2',head,name)
  const leave=()=>d.close()
  closeIcon(head,leave);textLine(d,copy)
  const choices=node('div',d,null,'choices')
  plans(j).forEach(([label],k)=>button(choices,label,()=>{
   if(take(j,k))leave()
  },'teal'))
  button(d,'離開',leave,'soft')
  d.onclose=()=>d.remove();d.onkeydown=e=>e.stopPropagation()
  d.ariaLabel=name;d.showModal()
 }
 function menu(){
  if(!prep()||modal||drag||trial||lab||document.querySelector('dialog.inn8'))return
  const d=node('dialog',document.body,null,'inn8 road9')
  d.onclose=()=>d.remove();d.onkeydown=e=>e.stopPropagation()
  const header=node('header',d);heading(header,'skills',guild[job].name+'流派')
  button(header,'×',()=>d.close(),'soft').ariaLabel='關閉'
  const body=node('article',d)
  let expanded=!Techniques.enabled()
  function render(){
   body.replaceChildren()
   const j=event()
   if(j>=0){
    const [title,copy,id]=events[j],e=node('section',body,null,'chance9')
    icon(e,id);node('b',e,title);textLine(e,copy)
    const actions=node('div',e,null,'pick8')
    plans(j).forEach(([label],n)=>button(actions,label,()=>{if(take(j,n))render()},'teal'))
    node('small',e,'可直接離開，保留原來的裝備。')
   }
   if(run.road9?.wave===wave&&!home)textLine(body,'已完成 · '+events[run.road9.kind][0])
   const current=Schools.at(),recommended=Schools.fit().find(k=>k!==current)
   if(pausedJourney&&home)node('small',body,'暫存的旅程會保留原來流派。')
   const grid=node('div',body,null,'schools9')
   grid.id='paths15'
   Schools.list[job].forEach(([name,copy,cut],i)=>{
    if(!expanded&&i!==current&&i!==recommended)return
    const m=profile.mastery9?.[job+'-'+i]
    const b=button(grid,'',()=>{
     Schools.pick(i);render();renderUI()
     body.querySelector('.school9[aria-pressed="true"]')?.focus({preventScroll:true})
    },'school9')
    b.dataset.school=i
    b.setAttribute('aria-pressed',String(Schools.at()===i))
    icon(b,cut);node('b',b,name+(Schools.at()===i?'  ✓':''));node('small',b,m?.clears?'通關 '+m.clears+' 趟':m?.zones?'完成 '+m.zones+' 區':'')
    textLine(b,copy)
   })
   if(Techniques.enabled()){
    const more=button(body,expanded?'收起其他流派':'其他流派 · 3',()=>{
     expanded=!expanded;render()
     body.querySelector(expanded?'.school9':'#moreSchools')?.focus({preventScroll:true})
    },'soft')
    more.id='moreSchools';more.setAttribute('aria-controls',grid.id)
    more.setAttribute('aria-expanded',String(expanded))
   }
   Weave.guide(body)
   const [, ,cut,support]=Schools.info()
   const power=Object.keys(Relics.gifts).find(tag=>inventory.some(i=>i.mods?.includes(tag)||i.socketBonus?.mods?.includes(tag)))
   if(power)textLine(body,'傳奇 · '+Relics.gifts[power][0]+'　每三次命中'+({sun:'落下隕石',rime:'釋放冰環',leaf:'恢復生命',tide:'反擊回潮',moon:'縮短冷卻'})[power]+'，間隔四秒。')
   const tip=node('details',body,null,'bond9')
   const [name,move]=Resonance.current(),[set,carried]=Resonance.parts()
   node('summary',tip,(set&&carried?'已共鳴':'共鳴')+' · '+name+'　'+db[cut].name+' ＋ '+db[support].name)
   textLine(tip,'每三次主攻命中，'+move)
   if(!set){
    const holder=Adventure8.host(cut)
    textLine(tip,'把'+db[cut].name+'鑲在'+(holder?nameOf(holder):cutDescription(cut,job))+(carried?'。':'，再帶上'+db[support].name+'。'))
   }else if(!carried)textLine(tip,'在背包放入'+db[support].name+'。')
   if(atHome()&&Voyage.ready('cuts')&&!Duet.active()){
    const practice=button(tip,'借裝試招',()=>{
     d.close();d.remove();Lodge.rehearse({rehearsal18:true})
    },'teal')
    practice.id='tryResonance'
   }
  }
  render();button(d,'確定',()=>d.close(),'green');d.showModal()
 }
 const expedition=()=>!lab&&!trial&&journey?.route?.mode===2?Math.min(2,Math.floor((wave-1)/4)):-1
 function camp(row){
  if(expedition()>=0&&run.oath11)node('small',row,Village.oaths[run.oath11]+' · '+Math.ceil(run.clock11||0)+' 秒')
  if(expedition()>=0)node('small',row,['先鋒 · 每區獲得 20 護盾','險路 · 精英先鋒，造成額外 12% 傷害','決戰 · 敵我增傷 15%，隱泉補給'][expedition()])
  const j=event()
  const b=button(row,j>=0?'奇遇 · '+events[j][0]:Schools.info()[0]+' · 換流派',menu,j>=0?'teal':'soft')
  b.id='school9';b.title=Schools.info()[1]
 }
 return {expedition,event,discover,events,plans,take,activeRoad,chooseAI,record,menu,camp}
})()
