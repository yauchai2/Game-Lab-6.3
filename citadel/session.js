'use strict'
const {suffix:localSlot,rookieSlot,bridge16,challenge8,echo16,classic16}=saveSlot(typeof location==='undefined'?'':location.search)
const saveChannel=document.querySelector('meta[name="farbound-channel"]')?.content
const slotSuffix=(saveChannel==='beta'?'.Beta':saveChannel==='dev'?'.Dev':'')+localSlot
const oldStorageKey='StarKnight.Voyage.v5'+slotSuffix,v7Key='StarKnight.Voyage.v7'+slotSuffix,v8Key='StarKnight.Voyage.v8'+slotSuffix,v9Key='StarKnight.Voyage.v9'+slotSuffix,storageKey='StarKnight.Voyage.v11'+slotSuffix,prefsKey=storageKey+'.Options'
let pausedJourney=null
let home=true
const atHome=()=>home&&prep()&&!lab&&!trial
const slotId=(role,n)=>role+'.'+n
const guildMap=()=>{profile.berths??={};return profile.berths}
const lastChapter=k=>Number.isInteger(guildMap()[k])&&Atlas.chapters[guildMap()[k]]?guildMap()[k]:journey.chapter
let prefs={audio:true,motion:true,best:0,music:.60,effects:.80,ambience:.50,minimal:true,numbers:false,tips:true,touchBar:'auto',zoom:1,detail:'auto',crowns:0,selectedChapter:0},saveOK=true,restarting=false
function readSettings(){
 try{
  if(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches)prefs.motion=false
  const raw=JSON.parse(localStorage.getItem(prefsKey)??(rookieSlot?null:localStorage.getItem(v9Key+".Options")??localStorage.getItem(v8Key+".Options")??localStorage.getItem(v7Key+".Options"))??(rookieSlot?null:localStorage.getItem(oldStorageKey+".Options")))
  if(raw)for(const key of Object.keys(prefs))if(typeof raw[key]===typeof prefs[key])prefs[key]=raw[key]
 }catch{saveOK=false}
 window.Paper?.saveNotice()
}
function saveSettings(){
 try{localStorage.setItem(prefsKey,JSON.stringify(prefs))}catch{saveOK=false}
 window.Paper?.saveNotice()
}
// Keep a validated preparation record under every live checkpoint.
function snapshot(){
 return JSON.parse(JSON.stringify({version:6,job,journey:journeySave(),phase,wave,gold,nextId,inventory,stash,materials,perks,offers,costs,bought,originalDeals,marketRoll,report,run,hp:hero.hp,max:hero.max}))
}
function validate(s){
 if(!s||![5,6].includes(s.version)||!Object.hasOwn(guild,s.job)||!journeyValid(s.journey)||!['ready','shop','blessing','victory','lose'].includes(s.phase))return false
 if(!Number.isSafeInteger(s.nextId)||s.nextId<1||!Number.isFinite(s.hp)||!Number.isFinite(s.max))return false
 if(!(s.wave>=1&&Number.isInteger(s.wave)&&s.gold>=0&&Number.isInteger(s.gold)&&s.hp>=0&&s.max>0))return false
 if(!s.run||!Relics.validRun(s.run,s.job)||!Number.isInteger(s.run.stance)||!guild[s.job].kit[s.run.stance]||!Array.isArray(s.run.choices)||!s.run.choices.every(id=>boons[id])||!s.perks.every(id=>boons[id]))return false
 if(s.run.tide19!==undefined&&(!window.Tide?.valid(s.run.tide19)||s.run.tour18||s.journey?.chapter!==1||s.journey?.route?.mode!==2))return false
 if(s.run.tour18!==undefined&&!Longway.valid(s))return false
 if(s.stash.length!==slots||s.offers.length!==4||new Set(s.offers).size!==4||!s.offers.every(id=>canWear(id,s.job)&&'GWARTSC'.includes(id[0]))||s.costs.length!==4||s.costs.some(v=>!Number.isInteger(v)||v<=0))return false
 if(s.bought&&!s.offers.includes(s.bought))return false
 const all=[...s.inventory,...s.stash.filter(Boolean)],uids=new Set()
 if(window.TideKit&&all.every(Boolean)&&!TideKit.valid(s.run.tide19,all,s.job,s.wave))return false
 for(const i of all){
  if(!canWear(i.id,s.job)||!Relics.markOK(i)||!Number.isInteger(i.uid)||i.uid>=s.nextId||uids.has(i.uid)||![1,2,3].includes(i.l)||![0,1,2,3].includes(i.r))return false
  if(i.cut&&!accepts(i.cut,i))return false
  if(i.recipe16!=null&&!direct16.some(r=>r.key===i.recipe16&&i.id===r.out&&canWear(r.out,s.job)))return false
  if(i.skin&&variants[i.skin]?.[0]!==i.id||!Number.isInteger(i.x)||!Number.isInteger(i.y))return false
  if(i.extra&&!supportPairs.some(p=>p.a===i.id&&p.b===i.extra&&p.name===i.combo)||i.combo&&!i.extra)return false
  if(i.mate&&!(byId(i.mate,all)?.mate===i.uid&&skillPairs.some(p=>p.key===pairKey(i.id,byId(i.mate,all).id))))return false
  uids.add(i.uid)
 }
 // A portable record may unlock different spaces to the current run.
 // Inspect it without ever swapping in an unconfirmed profile.
 if(s.profile){
  if(!goodSky(s.profile)||!s.inventory.every(i=>cells(i).every(([x,y])=>{
   return Voyage.has(x,y,s.profile)&&!at(x,y,i,s.inventory)
  })))return false
 }else if(!s.inventory.every(i=>cells(i).every(([x,y])=>openCell(x,y)&&!at(x,y,i,s.inventory))))return false
 const keeps=all.filter(i=>i.id[0]==='H')
 if(keeps.length>1||keeps.some(i=>i.l!==1||s.profile&&!(s.profile.completed&1<<(+i.id[2]-1))))return false
 const draft=s.run
 if(!Borrow.valid(draft))return false
 if(draft.return18!==undefined){
  const depth=s.wave-Dungeons.restore(s.journey.chapter,s.journey.route).size
  if(depth<1||!Number.isSafeInteger(draft.return18)||draft.return18<0||draft.return18>=depth)return false
 }
 if(draft.postCount18!=null&&(!Number.isInteger(draft.postCount18)||draft.postCount18<0||draft.postCount18>Math.min(12,s.wave)))return false
 if(draft.rules15!=null&&draft.rules15!==1||draft.supply15!=null&&!['C02','C04'].includes(draft.supply15))return false
 if(draft.wish15!=null){
  const {wave,id,key,miss}=draft.wish15
  if(!Number.isInteger(wave)||wave<2||wave>s.wave||!canWear(id,s.job)||typeof key!=='string'||typeof miss!=='boolean')return false
 }
 if(draft.flourish!=null||draft.lastPick!=null){
  if(!Number.isInteger(draft.lastPick)||draft.lastPick<2||draft.lastPick>s.wave||
     !Number.isInteger(draft.flourish)||draft.flourish<1||draft.flourish>Math.min(11,draft.lastPick-1))return false
 }
 if(draft.road9!=null&&(!Number.isInteger(draft.road9.wave)||draft.road9.wave<3||draft.road9.wave>s.wave||!Number.isInteger(draft.road9.kind)||draft.road9.kind<0||draft.road9.kind>6))return false
 if(!Pursuit.valid(s))return false
 if(draft.hunt9!=null&&!['G','S','W'].includes(draft.hunt9))return false
 if(draft.school9!=null&&(!Number.isInteger(draft.school9)||draft.school9<0||draft.school9>4))return false
 if(draft.fork!=null&&![0,1].includes(draft.fork)||draft.lock!=null&&![0,1,2,3].includes(draft.lock))return false
 const shelf=v=>Array.isArray(v)&&v.length<=4&&v.every(id=>Object.hasOwn(db,id))
 if(draft.shelf!=null&&!shelf(draft.shelf))return false
 if(draft.protected15!=null&&(!Array.isArray(draft.protected15)||draft.protected15.length>4||!draft.protected15.every(j=>[0,1,2,3].includes(j))))return false
 if(draft.skipped15!=null&&(!Array.isArray(draft.skipped15)||draft.skipped15.length>4||!draft.skipped15.every(Weave.validDeal)))return false
 if(draft.lastShelves!=null&&(!Array.isArray(draft.lastShelves)||draft.lastShelves.length>2||!draft.lastShelves.every(shelf)))return false
 const tracked=s.run.tracked
 if(tracked!=null&&!(tracked.startsWith?.('path/')?eligiblePaths(s.job).includes(tracked.slice(5)):[...skillPairs,...supportPairs,...gearPairs,...cutPairs].some(p=>p.key===tracked&&usableRule(p,s.job,s.run.stance,s.run.rules16===1))))return false
 return ['M01','M02','M03','M04'].every(id=>Number.isInteger(s.materials[id])&&s.materials[id]>=0)
}
// Only packing is rewindable. Keep a small journal for this clearing, sharing
// its immutable battle report instead of serializing 20 logs on every move.
// Failure to unpack an old/bad edit must never block loading the actual save.
function campSnapshot(){
 const s=snapshot()
 if(!Techniques.enabled()||home||s.phase!=='shop'||!historyStack.length)return s
 s.undo15=historyStack.map(h=>{
  const {report,version,job,wave,phase,gold,marketRoll,run,...rest}=h
  const {record,...draft}=run
  return {...rest,run:draft}
 })
 return s
}
function restoreCamp(s){
 applySnapshot(s)
 historyStack=[]
 if(!Techniques.enabled()||home||s.phase!=='shop'||s.live||
    !Array.isArray(s.undo15)||s.undo15.length>32)return
 try{
  const history=s.undo15.map(edit=>{
   const {journey,nextId,inventory,stash,materials,perks,offers,costs,bought,originalDeals,hp,max}=edit
   const h={version:s.version,job:s.job,phase:s.phase,wave:s.wave,gold:s.gold,
    marketRoll:s.marketRoll,report:s.report,journey,nextId,inventory,stash,materials,perks,
    offers,costs,bought,originalDeals,hp,max,run:{...edit.run,record:s.run.record}}
   if(h.run.rules15!==1||h.run.seed!==s.run.seed||h.journey.seed!==s.journey.seed||
      h.journey.chapter!==s.journey.chapter||h.run.cleared!==s.run.cleared||!validate(h))throw Error()
   return h
  })
  historyStack=history
 }catch{historyStack=[]}
}
function applySnapshot(s){
 if(s.job!==job)throw Error("角色進度不相符")
 ;({phase,wave,gold,nextId,inventory,stash,materials,perks,offers,costs,bought,originalDeals,marketRoll,report,run}=s)
 hero.hp=s.hp;hero.max=s.max;journeyRestore(s.journey);Postwhale.attach()
 resetChoice()
}
function saveGame(){
 if(phase==='fight'||lab||trial)return
 const s=campSnapshot()
 guildMap()[job]=s.journey.chapter
 saveOK=true
 try{
  const record={...s,profile,home,paused:home?pausedJourney:null}
  if(home&&typeof Town!=='undefined')record.city=Town.where
  saveOK=!!Checkpoints.write(record)
 }catch{saveOK=false}
 window.Paper?.saveNotice()
}
function loadGame(settingsReady=false){
 if(!settingsReady)readSettings()
 const saved=Checkpoints.load()
 const state=echo16&&Retrace.restart()?null:saved
 if(state)profile=state.profile
 pausedJourney=state?.home?state.paused||null:null
 if(state){job=state.job;prefs.selectedChapter=state.journey.chapter;home=state.home!==false&&['ready','shop'].includes(state.phase)}
 reset(false)
 if(!state&&challenge8){
  Lodge.challenge(challenge8)
  return
 }
 if(!state){saveGame();renderUI();return}
 if(Checkpoints.reason)say(Checkpoints.reason)
 if(home){
  journey.pin=state.journey.pin
  if(typeof Town!=='undefined')Town.arrive(state.city)
  saveGame()
 }else restoreCamp(state)
 if(phase==='shop'||phase==='blessing')playMove('A01',home?'S':'SE')
 if(phase==='victory')playMove('A08','SE')
 if(phase==='lose')playMove('A07','SE')
 FirstSteps.resume()
 if(phase==='blessing')say('請選擇通關祝福')
 else if(phase==='shop'&&!prefs.minimal)say('已回到'+Dungeons.label()+'營地')
 renderUI()
}
function moveToRole(role,stance){
 if(!atHome()||drag||!Object.hasOwn(guild,role)||!guild[role].kit[stance])return
 const n=lastChapter(role),pin=n===journey.chapter?journey.pin:null
 job=role;prefs.selectedChapter=n
 Voyage.set(job,stance)
 reset(false);journey.pin=pin
 playMove('A01','S')
 saveGame();saveSettings();renderUI()
 sound('path');if(!prefs.minimal)say(profession().name+'　·　'+discipline().name+'　·　'+terrain.book.name)
}
function checkpoint(){
 historyStack.push(snapshot())
 // Never evict the pre-pick snapshot merely because the player is trying builds.
 if(historyStack.length>32){
  const keep=Techniques.enabled()&&bought&&historyStack.findLastIndex(h=>!h.bought)===0
  historyStack.splice(keep?1:0,1)
 }
}
function undo(){
 if(!prep()||!historyStack.length||modal||drag)return
 applySnapshot(historyStack.pop());if(lab)lab.summary=null
 saveGame();renderUI();sound('drop');say('已復原上一步')
}
function resetChoice(){
 selected=offer=storeItem=drag=null
 salePending=null;markItems=[]
}
function changed(){
 if(lab){
  lab.summary=null
  if(run.study&&!pathLinks()[run.study])delete run.study
 }
 // Preserve missing HP across gear changes, so unequipping and equipping cannot heal the player.
 const max=maxLife()
 hero.hp=bound(max-missingLife(),1,max);hero.max=max
 salePending=null;markItems=[]
 saveGame();renderUI()
}
function missingLife(){return run.wounds??Math.max(0,hero.max-hero.hp)}
function prepareLife(){
 run.wounds=Math.max(0,hero.max-hero.hp)
}
function gainHealth(n){
 const before=hero.hp
 hero.hp=Math.min(hero.max,hero.hp+n)
 if(prep())prepareLife()
 return hero.hp-before
}
function buyAllowed(){
 return !atHome()&&phase==='shop'&&Voyage.ready('market')&&!modal&&!bought&&offer!=null&&canWear(offers[offer])&&storeItem?.id===offers[offer]&&gold>=payable(offer)
}
function pay(){
 if(storeItem?.uid===-1)storeItem.uid=nextId++
 bought=offers[offer]
 Pursuit.claim(bought)
 // Award once on the same undoable transaction as the pick (including a socket).
 if(!lab&&!trial&&run.lastPick!==wave){
  Duet.borrow(bought)
  run.flourish=Math.min(11,(run.flourish||0)+1)
  run.lastPick=wave
 }
 FieldNotes.mark('choice',{id:bought,shown:[...offers],held:inventory.map(i=>i.id),roll:marketRoll})
 sound('pick')
}
function detach(i){
 const n=stash.indexOf(i)
 if(n>=0)stash[n]=null
 else inventory=inventory.filter(j=>j!==i)
}
// A proposed exchange is a dry run. Keep both instance IDs, links, rotations
// and sockets. A loose facet dropped on a board item always tries to socket.
// A stale preview must never substitute its item shape or write an invalid slot.
function validPlacement(i,q,slot){
 if(!i||!Number.isInteger(slot)||slot< -1||slot>=slots)return false
 if(!q)return slot>=0
 if(!Number.isInteger(q.r)||q.r<0||q.r>3)return false
 return slot>=0||Number.isInteger(q.x)&&Number.isInteger(q.y)
}
function keepActive(i,swap=null){
 if(!Techniques.enabled()||!inside(i))return ''
 const after=inventory.filter(item=>item!==i).concat(swap?[swap]:[])
 if(handPiece()===i&&!handPiece(after))return '保留一件主武器'
 if(skill(i)&&!after.some(skill))return '保留至少一招'
 return ''
}
function swapPlan(i,q,slot=-1){
 if(!validPlacement(i,q,slot))return null
 if(!prep()||modal||!i||!canWear(i.id)||i===storeItem||!owned().includes(i)||slot>=slots)return null
 const src=stash.indexOf(i),toStash=slot>=0
 if(toStash&&src>=0||!toStash&&(!q||isCut(i)))return null
 const dest=toStash?null:{...i,x:q.x,y:q.y,r:q.r}
 const targets=toStash?[stash[slot]]:[...new Set(cells(dest).map(([x,y])=>at(x,y,i)).filter(Boolean))]
 if(targets.length!==1||!targets[0])return null
 const other=targets[0]
 if(toStash?keepActive(i,other):src>=0&&keepActive(other,i))return null
 const back=src>=0?null:{...other,x:i.x,y:i.y}
 const bag=inventory.filter(o=>o!==other&&o!==i)
 for(const p of [dest,back])if(p){
  if(!fits(p,null,bag))return null
  bag.push(p)
 }
 return {other,src,slot,dest,back,bag}
}
function exchange(i,q,slot,expected){
 const plan=swapPlan(i,q,slot)
 if(!plan||plan.other!==expected)return false
 const {other,src,dest,back}=plan
 checkpoint()
 if(dest)Object.assign(i,dest)
 else{i.r=q?.r??i.r;stash[slot]=i}
 if(back)Object.assign(other,back)
 else stash[src]=other
 if(src>=0)inventory[ inventory.indexOf(other) ]=i
 else if(slot>=0)inventory[ inventory.indexOf(i) ]=other
 resetChoice();selected=i;changed();sound('drop')
 if(typeof ringPlacement==='function')ringPlacement(dest?i:other,true)
 say(nameOf(i)+'　⇄　'+nameOf(other))
 return true
}
function commitPlacement(i,q,slot=-1){
 if(!prep()||modal||atHome()||!i||!canWear(i.id))return false
 if(!validPlacement(i,q,slot))return false
 if(slot<0)q={...i,x:q.x,y:q.y,r:q.r}
 const buy=i===storeItem
 if(buy&&!buyAllowed()){say('每區只能選一件');return false}
 if(!buy&&lab?.held!==i&&!owned().includes(i))return false
 if(slot<0&&isCut(i)&&q&&at(q.x,q.y,i))return socketGem(i,at(q.x,q.y,i))
 if(slot<0&&(!q||!fits(q,i))){say(q&&pocketMessage(cells(q))||'位置重疊或超出棋盤');return false}
 if(slot>=slots)return false
 if(slot>=0&&keepActive(i)){say(keepActive(i));return false}
 if(slot>=0&&stash[slot]&&stash[slot]!==i&&!stash.includes(i)){say('暫存格已佔用');return false}
 if(slot>=0&&stash[slot]===i&&(!q||q.r===i.r))return true
 if(slot<0&&inside(i)&&q.x===i.x&&q.y===i.y&&q.r===i.r)return true
 checkpoint()
 if(buy)pay()
 const oldSlot=stash.indexOf(i)
 detach(i)
 if(slot<0){
  Object.assign(i,{x:q.x,y:q.y,r:q.r})
  inventory.push(i)
 }else{
  if(oldSlot>=0)stash[oldSlot]=stash[slot]
  if(q)i.r=q.r
  stash[slot]=i
 }
 return finishPlacement(i,buy,slot)
}
function finishPlacement(i,buy,slot){
 resetChoice();selected=lab?.held===i?null:i
 const linked=inside(i)&&(Techniques.resolve().from===i.uid||inventory.some(g=>supports(i,g)||supports(g,i)||gearLink(i,g)||gearLink(g,i)||pathHint(i,g)||pathHint(g,i)||i.mate===g.uid&&edge(i,g)))
 if(linked&&(support(i)||skill(i))&&inventory.some(o=>supports(i,o)||supports(o,i)))FirstSteps.mark('join')
 if(buy)shopAction('B07')
 else if(linked)shopAction('G03')
 if(!buy)sound(linked?'drop':'pick')
 changed()
 if(inside(i)&&typeof ringPlacement==='function')ringPlacement(i,linked)
 if(buy&&!window.TrailUI?.active())say('已選取 '+nameOf(i)+(slot>=0?'，暫存中':'，已上陣'))
 return true
}
// A completely full loadout must not block the road. Convert only the
// unclaimed field reward. Nothing the player already owns can be consumed.
function salvageReward(i){
 if(lab||trial||!buyAllowed()||!i||i!==storeItem||stash.includes(null))return false
 const p=TrailUI.plan(offer)
 if(p.host||p.q||p.slot>=0)return false
 checkpoint();pay();materials.M01++
 resetChoice();bagOpen=false;shopAction('B07');changed()
 TrailUI.reopen()
 sound('forge');say(db.M01.name+' +1')
 return true
}
function sendToStash(i){
 const n=stash.indexOf(null)
 if(n===-1)return say('暫存已滿，先放回棋盤或拆解一件')
 commitPlacement(i,null,n)
}
function autoPlace(i){
 const q=planMove([i])?.q
 if(!q)return say('棋盤沒有合適的空位，請先整理')
 // On the tutorial purchase, make room for a shared edge by moving one
 // consumable. Keep this in the same undo step as the purchase.
 if(i===storeItem&&profile.clears===2&&skill(i)&&buyAllowed()&&!modal&&prep()&&!atHome()){
  const partner=inventory.find(g=>!g.mate&&guildBonds.some(r=>r.key===pairKey(g.id,i.id)))
  if(partner&&!edge(q,partner)){
   for(const spare of inventory.filter(g=>g.id[0]==='C')){
    const rest=inventory.filter(g=>g!==spare)
    for(let r=0;r<4;r++)for(let y=0;y<rows;y++)for(let x=0;x<columns;x++){
     const spot={...i,r,x,y}
     if(!fits(spot,i,rest)||!edge(spot,partner))continue
     const move=vacancy(spare,rest.concat(spot))
     if(!move)continue
     checkpoint();pay();Object.assign(spare,{x:move.x,y:move.y,r:move.r})
     Object.assign(i,{x,y,r});inventory.push(i)
     return finishPlacement(i,true,-1)
    }
   }
  }
 }
 commitPlacement(i,q)
}
function sell(i){
 if(i?.loan19||i?.socket19)return say('借裝不可拆解')
 if(!prep()||modal||!owned().includes(i)||i.mate)return
 if(keepActive(i))return say(keepActive(i))
 if(i.cut)return say('先取下質變寶石，再拆解裝備')
 if(salePending!==i){salePending=i;details();return}
 checkpoint();if(!lab)materials.M01++;detach(i);resetChoice();changed();sound('coin');say((lab?'已取下 ':'已拆解 ')+nameOf(i))
}
function eat(i){
 if(!prep()||!inside(i)||i.id!=='C03')return
 if(hero.hp>=hero.max)return say('生命已滿')
 checkpoint();detach(i);const n=gainHealth(Math.round(hero.max*.3))
 resetChoice();shopAction('G07');changed();say('回復 '+round(n)+' 生命')
}
function refresh(){
 if(atHome()||!Voyage.ready('market')||phase!=='shop'||gold<refreshFee()||bought||modal||drag)return
 FieldNotes.mark("redraw",{before:[...offers],lock:run.lock})
 gold-=refreshFee();marketRoll++;historyStack=[]
 resetChoice();roll();sound('drop');changed()
}

function migrateTrip(s,crowns){
 const p=s.profile
 if(!p||s.version!==5)return
 const rank=Math.min(5,p.clears||0)
 p.legacyRank=[0,1,3,4,4,5][rank]
 p.legacyAccess=true
 p.legacyPacks=Object.fromEntries(Object.entries(p.packs||{}).map(([k,list])=>[k,JSON.stringify(Voyage.copy(list))]))
 p.completed=(crowns||0)&31
 p.wallet=Math.max(0,(s.gold||0)-22);s.gold=p.wallet
 p.amber=Math.max(0,Relics.balance(p))
 p.vault=Relics.read(p).kept.map((key,j)=>{
  const {id,stamp}=Relics.fromKey(key),mods=stamp.split('.')
  return {id,key:j+1,mods,rank:mods.length,plus:0}
 })
 p.serial=p.vault.length
 const c=s.journey.chapter
 s.journey.route=Dungeons.restore(c,s.home?{}:{mode:2})
 s.version=6
 // The live graph uses the old collision mesh. Resume at its last safe camp.
 delete s.live
}
function suspendTrip(){
 try{
  let s
  if(phase==='fight'){
   FieldTools.save()
   s=JSON.parse(localStorage.getItem(storageKey))
   if(!s?.live||s.run.seed!==run.seed||s.wave!==wave)throw Error()
   delete s.profile
  }else s=campSnapshot()
  if(!validate(s))throw Error()
  pausedJourney=s
  return true
 }catch{say('暫存失敗，請繼續旅程');return false}
}
function resumeTrip(){
 const s=pausedJourney
 if(!s||!validate(s))return say('旅程無法載入')
 pausedJourney=null;home=false;job=s.job;prefs.selectedChapter=s.journey.chapter
 reset(false,s.run.stance);restoreCamp(s)
 gold=profile.wallet||0
 for(const h of historyStack)h.gold=gold
 bagOpen=phase==='shop'&&!bought
 saveGame();renderUI();syncWorld()
 if(s.live)FieldTools.restore(s)
 else say('繼續旅程　·　'+Dungeons.label())
}
