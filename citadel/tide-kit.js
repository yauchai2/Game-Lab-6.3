'use strict'
// One optional suggestion, using only the existing market and grid rules.
// A loan is identified by its live item or by the socket on its real host.
const TideKit=window.TideKit=(()=>{
 let pane,tab
 const live=()=>window.Tide?.enabled()&&!lab&&!trial
 const loaned=i=>!!(i?.loan19||i?.socket19)
 function query(all=owned()){
  const k=TideRelay.kit(),row=Schools.list?.[job]?.[k.school]||Schools.info()
  const cut=row[2],support=row[3],have=id=>all.find(i=>i.id===id)
  const installed=all.find(i=>i.cut===cut),req=have(support)
  const free=all.filter(i=>!i.cut&&accepts(cut,i)&&!i.loan19)
  const host=installed||free.find(i=>i.id===k.host)||free.find(i=>inside(i))||free[0]
  const socket=have(cut)
  const gem=have(k.skill),pair=have(k.partner)
  const mod=[run.tide19?.mod,k.mod,k.other].filter(id=>id&&id!=='none')
   .map(id=>all.find(i=>parts(i).includes(id))).find(Boolean)
  const need=[]
  if(!host)need.push(k.host)
  if(!installed&&!socket)need.push(cut)
  if(!req)need.push(support)
  if(!gem&&!need.includes(k.skill))need.push(k.skill)
  if(!mod)need.push(k.mod)
  return {need,host,installed,req,gem,pair,mod,cut,support,k,socket,row}
 }
 function seek(pool){
  if(!live())return Resonance.seek(pool)
  const state=run.tide19
  if(state.off||wave<3||wave>9||marketRoll||Schools.at()!==TideRelay.kit().school)return []
  const q=query(),prior=run.lastShelves?.at(-1)||[]
  const list=[...q.need]
  if(!q.pair&&wave>=6)list.push(q.k.partner)
  for(const id of list){
   if(prior.includes(id)||!pool.includes(id))continue
   if(id===q.cut&&!q.host)continue
   return [id]
  }
  return []
 }
 function valid(spec,all,role=job,area=wave){
  const loan=spec?.loan
  const pieces=all.filter(loaned)
  if(!loan)return !pieces.length
  if(pieces.length!==1||!Number.isSafeInteger(loan.uid)||typeof loan.id!=='string')return false
  if(area<9||area>12||spec.finished)return false
  const a=pieces[0],k=TideRelay.kits[role],row=Schools.list[role]?.[k?.school]
  if(!row||![k.skill,k.mod,k.host,row[2],row[3]].includes(loan.id)||a.socket19&&loan.id!==row[2])return false
  return a.uid===loan.uid&&(a.loan19===true&&!a.socket19&&a.id===loan.id&&!a.mate&&!a.cut&&a.l===1&&!a.extra&&!a.origin||
   a.socket19===true&&a.cut===loan.id&&!a.loan19&&!a.socketBonus)
 }
 function release(){
  const state=run.tide19
  if(!state?.loan)return
  const a=owned().find(i=>i.uid===state.loan.uid)
  if(a?.loan19){
   detach(a)
   if(run.order)run.order=run.order.filter(uid=>uid!==a.uid)
   if(selected===a)selected=null
  }else if(a?.socket19){
   delete a.socket19;delete a.cut;delete a.socket11
  }
  delete state.loan
  const missing=missingLife()
  hero.max=maxLife();hero.hp=bound(hero.max-missing,hero.hp>0?1:0,hero.max)
 }
 function candidate(){
  if(!live()||wave!==9||!bought||run.tide19.loan||phase!=='shop'||Schools.at()!==TideRelay.kit().school)return null
  const q=query(),id=q.need[0]
  if(!id||q.need.length!==1||!canWear(id))return null
  if(id===q.cut)return q.host&&inside(q.host)&&!q.host.cut?{id,host:q.host}:null
  if(id===q.k.host&&!q.installed&&!q.host)return null
  const i={id,r:0,x:0,y:0,l:1,uid:nextId,loan19:true}
  if(support(i)&&q.gem&&inside(q.gem)){
   for(let y=0;y<rows;y++)for(let x=0;x<columns;x++){
    const k={...i,x,y}
    if(fits(k)&&edge(k,q.gem))return {id,item:k}
   }
  }
  const item=vacancy(i)
  return item?{id,item}:null
 }
 function borrow(){
  const c=candidate()
  if(!c||drag||modal)return false
  checkpoint()
  const {id,item,host}=c
  if(item){inventory.push(item);nextId++}
  else{host.cut=id;host.socket19=true}
  run.tide19.loan={id,uid:(host||item).uid}
  resetChoice();changed();sound('pick')
  return true
 }
 // Reposition only the requested school pieces. A carried gem is inserted
 // only into an empty compatible socket and retains its original rune.
 function layout(){
  if(!live()||!bought||phase!=='shop'||Schools.at()!==TideRelay.kit().school)return null
  const q=query()
  const board=inventory.map(i=>({...i})),pocket=stash.map(i=>i&&({...i}))
  const find=i=>i&&(byId(i.uid,board)||pocket.find(a=>a?.uid===i.uid))
  const host=find(q.host),stone=find(q.socket),gem=find(q.gem),req=find(q.req),mod=find(q.mod)
  let fitted=false,changes=0
  function take(i){
   if(board.includes(i))board.splice(board.indexOf(i),1)
   if(pocket.includes(i))pocket[pocket.indexOf(i)]=null
  }
  function equip(i){
   if(!i||board.includes(i))return true
   const slot=vacancy(i,board)
   if(!slot)return false
   take(i);Object.assign(i,slot);board.push(i);changes++
   return true
  }
  if(stone&&host&&!host.cut&&accepts(stone.id,host)&&!loaned(host)){
   take(stone);host.cut=stone.id
   if(stone.rune11)host.socket11=stone.rune11
   if(stone.origin)host.socketBonus={origin:stone.origin,mods:[...stone.mods],plus:stone.plus}
   fitted=true;changes++
  }
  if(!equip(host)||!equip(req)||!equip(gem))return null
  if(gem&&mod&&(!board.includes(mod)||!edge(mod,gem))){
   const rest=board.filter(i=>i!==mod)
   let location
   for(const [u,v]of cells(gem)){
    for(const [x,y]of [[u-1,v],[u+1,v],[u,v-1],[u,v+1]]){
     const target={...mod,x,y}
     if(fits(target,mod,rest)&&linksTo(target,gem,rest.concat(target)).length){location=target;break}
    }
    if(location)break
   }
   if(location){take(mod);Object.assign(mod,location);board.push(mod);changes++}
   else if(!equip(mod))return null
  }else if(!equip(mod))return null
  if(!changes||board.some(i=>!fits(i,i,board)))return null
  // Do not break a working paired skill by relocating a support.
  for(const i of inventory)if(i.mate&&fusion(i)&&!fusion(byId(i.uid,board),board))return null
  return {board,pocket,fitted,changes}
 }
 function apply(){
  const plan=layout()
  if(!plan||drag||modal)return false
  checkpoint();inventory=plan.board;stash=plan.pocket
  resetChoice();changed();sound(plan.fitted?'socket':'pick')
  return true
 }
 function toggle(key,v){
  if(!live()||!prep()||drag||modal)return
  checkpoint();run.tide19[key]=v
  resetChoice();changed();sound('tap')
 }
 function option(el,text,fn,on){
  const b=button(el,text,()=>{
   fn()
   if(pane?.open)content()
  })
  if(on!==undefined)b.setAttribute('aria-pressed',!!on)
  return b
 }
 function content(){
  pane.replaceChildren()
  const q=query(),s=TideRelay.setup(),state=run.tide19
  const h=node('header',pane)
  const title=node('div',h)
  node('small',title,'大潮遠征  /  '+guild[job].name)
  node('h2',title,q.k.name)
  option(h,'返回',()=>pane.close())
  const list=node('div',pane,null,'tideInventory')
  const row=(id,name,status,ok)=>{
   const line=node('div',list)
   const img=node('img',line);img.src=images[id]?.src||'';img.alt=''
   node('b',line,db[id].name);node('span',line,name)
   node('b',line,status,ok?'inPort':'missing')
  }
  const where=i=>i?inside(i)?loaned(i)?'借用中':'已裝備':'在暫存區':'待取得'
  row(q.cut,'鑲入可用裝備',q.installed?where(q.installed):q.socket?'待鑲嵌':q.host?'待取得':'先找'+db[q.k.host].name,!!q.installed&&inside(q.installed))
  row(q.support,'觸發'+q.row[0]+'共鳴',where(q.req),!!q.req&&inside(q.req))
  row(q.k.skill,'接力技能',where(q.gem),!!q.gem&&inside(q.gem))
  row(q.mod?.id||q.k.mod,'與技能共邊',s.mods.length?where(q.mod):q.mod&&inside(q.mod)?'待相鄰':where(q.mod),s.mods.length>0)
  row(q.k.partner,'選配融合',s.paired?'已融合':where(q.pair),s.paired)
  node('p',pane,'共鳴的第三次主攻與'+db[q.k.skill].name+'在四秒內命中，便可接力。'+q.k.tip)
  const bar=node('div',pane,null,'tideKitActions')
  if(Schools.at()!==q.k.school)
   option(bar,'選用'+q.row[0]+'流派',()=>{pane.close();Schools.pick(q.k.school);renderUI()})
  else{
   option(bar,state.off?'啟用接力':'關閉接力',()=>toggle('off',!state.off),!state.off)
   for(const id of s.mods)option(bar,db[id].name,()=>toggle('mod',id),s.mod===id)
   if(s.mods.length)option(bar,'直線接力',()=>toggle('mod','none'),state.mod==='none')
  }
  const plan=layout(),lend=candidate()
  if(plan){
   node('p',pane,'可調整 '+plan.changes+' 處。'+(plan.fitted?'將'+db[q.cut].name+'鑲入'+db[q.host.id].name+'的空槽。':'')+'保留其他裝備和已生效的融合。')
   option(bar,'整理接力裝備',apply)
  }
  if(lend){
   node('p',pane,'借裝需佔用空位或空槽，本次遠征結束時自動歸還。')
   option(bar,'借用'+db[lend.id].name,borrow)
  }
  if(state.loan)node('p',pane,'借用中　'+db[state.loan.id].name+'。本次遠征結束時歸還，無法拆解、加工或移走借用的寶石。')
  if(bought&&!Duet.active())option(bar,'借裝試招',()=>{pane.close();TideRoom.menu()})
 }
 function show(){
  if(!live()||phase!=='shop'||modal||drag)return
  if(!pane){
   pane=node('dialog',document.body,null,'tideLocker')
   pane.setAttribute('aria-label','接力裝備')
   pane.onclose=()=>{freeHand();sync()}
  }
  content();pane.showModal()
 }
 function sync(){
  const on=live()&&phase==='shop'&&!modal&&!drag&&!atHome()&&!bagOpen
  if(!on){if(tab)tab.hidden=true;return}
  if(!tab){
   tab=button(document.body,'',show,'tideLatch')
   tab.id='tideEquip'
  }
  const q=query(),s=TideRelay.setup(),id=q.need.find(id=>offers.includes(id))
  tab.hidden=false
  tab.textContent=q.k.name+'  ·  '+(run.tide19.off?'已關閉':Schools.at()!==q.k.school?'轉換流派':!bought&&id?'選'+db[id].name:s.active&&s.mod?'已就緒':candidate()?'可借裝':layout()?'可整理':q.need[0]?'缺'+db[q.need[0]].name:'調整配件')
 }
 return {query,seek,loaned,valid,borrow,release,candidate,layout,apply,show,sync,get open(){return !!pane?.open}}
})()
