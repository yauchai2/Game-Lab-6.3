'use strict'
// Offline portability for file:// and private browsing. A backup contains only
// this game's prepared chapters, shared chart and crowns. Never enumerate
// localStorage or transfer other tabs' or other games' settings.
let pendingArchive=null,readSerial=0,keepLocalKits=false
function makeArchive(){
 if(!prep()||trial||lab)return null
 const realms=[]
 const city=home&&typeof Town!=='undefined'?{x:Town.where.x,z:Town.where.z}:undefined
 return JSON.stringify({format:storageKey,home,city,paused:home?pausedJourney:null,best:prefs.best,crowns:prefs.crowns&31,adventure:{...snapshot(),profile},realms})
}
// Convert a copy only, after structural checks. Never access another game's
// localStorage. A v3 tome becomes an oath relic with the same footprint. Other
// incompatible pieces in a legacy run are credited at full base value.
function legacyKnight(s){
 if(!s||s.version!==3||!Array.isArray(s.inventory)||!Array.isArray(s.stash)||!s.run||!s.offers?.every(id=>db[id]))throw Error('Missing original record')
 const keep=new Set(),all=[...s.inventory,...s.stash.filter(Boolean)]
 let refund=0,converted=0
 for(const i of all){
  if(!Object.hasOwn(db,i.id)||!Number.isInteger(i.l)||i.l<1||i.l>3)throw Error('Invalid piece')
  if(i.id==='W10')i.id='R07'
  if(canWear(i.id,'knight'))keep.add(i.uid)
  else{
   refund+=Math.round(costOf(i.id)*factor(i))+(i.cut?9:0)
   converted++
  }
 }
 s.version=4;s.job='knight';s.run.stance=0;s.run.tracked=null
 s.inventory=s.inventory.filter(i=>keep.has(i.uid))
 s.stash=s.stash.map(i=>i&&keep.has(i.uid)?i:null)
 for(const i of all)if(i.mate&&!keep.has(i.mate)&&keep.has(i.uid)){
  delete i.mate;s.materials.M02++
 }
 s.gold+=refund
 const seen=new Set()
 s.offers=s.offers.map((a,n)=>{
  let id=a==='W10'?'R07':a
  if(!canWear(id,'knight')||seen.has(id)){
   id=Object.keys(db).find(k=>k[0]===a[0]&&canWear(k,'knight')&&!seen.has(k)&&!s.offers.includes(k))
   if(!id)throw Error('No stock')
   s.costs[n]=costOf(id)
  }
  if(s.bought===a)s.bought=id
  seen.add(id);return id
 })
 return {refund,converted}
}
const archiveLimit=3*1024*1024
function inspectArchive(raw){
 try{
  if(typeof raw!=='string'||raw.length>archiveLimit)return null
  const file=JSON.parse(raw),s=file.adventure
  if(!file||!s||typeof s!=='object'||Array.isArray(s))return null
  if(file.format==='StarKnight.Grove.v2'&&s.version===2){
    s.journey=classicPosition(s.wave);s.version=3;file.format='StarKnight.FiveRealms.v3'
  }
  delete file.upgrade
  if(file.format==='StarKnight.FiveRealms.v3'){
   const summary=[s,...(file.realms||[])].map(legacyKnight)
   file.format='StarKnight.Citadel.v4';file.home=true
   file.upgrade=summary.reduce((a,b)=>({refund:a.refund+b.refund,converted:a.converted+b.converted}),{refund:0,converted:0})
  }
  delete file.legacy
  if(file.format==='StarKnight.Citadel.v4'){
   // Import a selected existing campaign at camp. No isolated run loot is
   // converted into city supplies. The original v2/v3/v4 file stays intact.
   if(!s.profile||typeof s.profile!=='object')return null
   const p=s.profile
   p.clears=Math.max(5,file.best);p.stances={};p.packs={}
   for(const a of [...(file.realms||[]),s]){
    if(a?.version!==4||!jobs.includes(a.job))return null
    // The old town had a shop before wave 1. Honour offers and purchases
    // in a ported run without granting them to a new v5 expedition.
    if(a.phase==='ready')a.phase='shop'
    a.version=5;p.stances[a.job]=a.run.stance
   }
   file.format=storageKey;file.legacy=true;file.home=false
  }
  if([v7Key,v8Key,v9Key].includes(file.format)&&s.version===6)file.format=storageKey
  if(file.format===oldStorageKey&&s.version===5)file.format=storageKey
  // A user-selected main archive can be copied into Beta, never the reverse.
  if(slotSuffix==='.Beta'&&file.format==='StarKnight.Voyage.v11'&&s.version===6)file.format=storageKey
  if(file.format!==storageKey||!Number.isSafeInteger(file.best)||file.best<0)return null
  if(file.crowns===undefined)file.crowns=0
  if(!Number.isInteger(file.crowns)||file.crowns<0||file.crowns>=32)return null
  if(s.version===5)migrateTrip(s,file.crowns)
  if(file.paused&&(!file.home||!validate({...file.paused,profile:s.profile})))return null
  if(!checkPreparation(s,s.profile)||typeof file.home!=='boolean')return null
  const seen=new Set([slotId(s.job,s.journey.chapter)])
  if(file.realms===undefined)file.realms=[]
  if(!Array.isArray(file.realms)||file.realms.length>24)return null
  for(const other of file.realms){
   if(!other||'profile' in other||!checkPreparation(other,s.profile)||seen.has(slotId(other.job,other.journey.chapter)))return null
   seen.add(slotId(other.job,other.journey.chapter))
  }
  return file
 }catch{return null}
}
// Validate the entire file without applying a single field to the running game.
function checkPreparation(s,p){
  const r=s.run
  const own=(map,k)=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(map,k)
  const nat=n=>Number.isSafeInteger(n)&&n>=0
  const num=n=>Number.isFinite(n)&&n>=0
  const map=o=>o&&typeof o==='object'&&!Array.isArray(o)
  const list=(a,limit,fn)=>Array.isArray(a)&&a.length<=limit&&a.every(fn)
  const pair=(o,fn)=>map(o)&&Object.entries(o).every(([key,n])=>fn(key,n))
  const item=i=>map(i)&&own(db,i.id)&&(!i.skin||own(variants,i.skin))&&
   nat(i.uid)&&i.uid>0&&nat(i.x)&&nat(i.y)&&(!i.cut||own(cuts,i.cut))&&
   (!i.mate||nat(i.mate))&&(!i.extra||own(db,i.extra))&&
   (i.star==null||typeof i.star==='boolean')&&(i.infused==null||typeof i.infused==='boolean')
  const log=o=>map(o)&&['wave','kills','seconds','damage','taken','combos','gold','heal'].every(k=>num(o[k]))&&
   list(o.lines,56,l=>map(l)&&typeof l.name==='string'&&l.name.length<=42&&(!l.form||own(cuts,l.form))&&
    nat(l.casts)&&num(l.damage)&&num(l.healed)&&num(l.absorbed))&&
   (!o.sources||pair(o.sources,(k,n)=>k.length<50&&num(n)))&&pair(o.drops,(k,n)=>/^M0[1-4]$/.test(k)&&nat(n))
  if(!map(s)||!map(r)||!map(p)||
   !['ready','shop'].includes(s.phase)||!nat(s.wave)||s.wave>1000000||!nat(s.nextId)||!nat(s.gold)||
   !num(s.max)||!num(s.hp)||!s.hp||s.hp>s.max||!nat(s.marketRoll)||s.originalDeals!==false)return null
  if(p.berths!=null&&!pair(p.berths,(k,n)=>jobs.includes(k)&&nat(n)&&n<5))return null
  if(!goodSky(p)||!p.lit.every(k=>own(sky,k))||!nat(p.keys)||!nat(p.stars)||
    p.records!=null&&!pair(p.records,(k,n)=>wings.includes(k)&&num(n)))return null
  if(!list(s.inventory,56,item)||!list(s.stash,5,i=>i===null||item(i))||
   !list(s.offers,4,k=>own(db,k))||!list(s.costs,4,nat)||s.bought!==null&&!own(db,s.bought)||
   !list(s.perks,6,k=>own(boons,k))||!map(s.materials)||!pair(s.materials,(k,n)=>/^M0[1-4]$/.test(k)&&nat(n)))return null
  if(!['kills','seconds','crafts','damage','cleared','radiance'].every(k=>num(r[k]))||
   r.radiance>5||r.wounds!=null&&!num(r.wounds)||!list(r.record,20,log)||!list(r.choices,0,()=>false)||
   s.report!==null&&!log(s.report)||r.order!=null&&!list(r.order,56,nat)||
   r.tracked!=null&&!(typeof r.tracked==='string'&&(/^[GSWAR]\d\d\+[GSWAR]\d\d$/.test(r.tracked)||
    r.rules16===1&&direct16.some(recipe=>recipe.key===r.tracked&&usableRule(recipe,s.job,r.stance,true))||
    r.tracked.startsWith('path/')&&own(paths,r.tracked.slice(5)))))return null
  return validate({...s,profile:p})
}
function archiveAllowed(){
 return modal==='guide'&&Settings.view==='files'&&prep()&&!lab&&!trial&&!restarting
}
function dismissArchive(){
 readSerial++;pendingArchive=null;keepLocalKits=false
}
// A battle travels as a suspended journey in a normal town archive. The
// recipient goes through the same preview, confirmation and resume screens.
// The lobby, paired device and any transport credentials never travel.
function battleArchiveAllowed(){
 return modal==='guide'&&Settings.view==='files'&&phase==='fight'&&!home&&
  !lab&&!trial&&!restarting&&!Lodge.isolated()
}
function battleArchive(){
 if(!battleArchiveAllowed())return null
 const field=Checkpoints.travel()
 if(!field)return null
 const {live,profile:before,home:place,paused,city,undo15,...camp}=field
 const carry=live?profile:before
 const s={format:storageKey,home:true,adventure:{...camp,profile:carry},realms:[],
  paused:{...camp,live},best:prefs.best,crowns:prefs.crowns&31}
 const data=JSON.stringify(s)
 if(!inspectArchive(data))return null
 return {data,live:!!live}
}
function exportArchive(){
 if(archiveAllowed())downloadArchive(makeArchive())
}
function downloadArchive(data){
 if(!inspectArchive(data)){say('無法匯出這個存檔，冒險進度已保留。');return}
 const link=document.createElement('a'),url=URL.createObjectURL(new Blob([data],{type:'application/json'}))
 link.href=url;link.download='FARBOUND-Save-'+(journey.chapter+1)+'-'+wave+'-'+Date.now()+'.json'
 link.hidden=true;document.body.append(link);link.click();link.remove()
 setTimeout(()=>URL.revokeObjectURL(url),60000)
 sound('drop')
}
async function readArchive(file){
 if(!archiveAllowed()||!file)return
 const serial=++readSerial
 let data
 try{if(file.size<=archiveLimit)data=inspectArchive(await file.text())}catch{}
 if(serial!==readSerial||!archiveAllowed())return
 if(!data){say('未能讀取風渡城存檔，原有進度不變。');return}
 clearTimeout(toastTimer);$('toast').hidden=true
 pendingArchive=data
 renderGuide()
}
// An archive restores one economy. Milestones have no spendable balance.
// Re-importing a backup must never erase a discovery or grant a second clear.
function mergeMilestones(p,local){
 for(const k of ['completed','lessonBits','visits18','picnic18'])if(local[k])p[k]=(p[k]||0)|local[k]
 for(const k of ['clears','legacyRank','rounds18','marks18','returnBest18'])if(local[k])p[k]=Math.max(p[k]||0,local[k])
 for(const k of ['expedition','rescue11','legacyAccess','knowsBag','rangBell'])if(local[k]===true)p[k]=true
 if(local.post18)p.post18=local.post18.map((mask,i)=>mask|(p.post18?.[i]||0))
 const faster=(a,b)=>a&&b?Math.min(a,b):a||b||0
 if(local.durations18)p.durations18=local.durations18.map((time,i)=>faster(time,p.durations18?.[i]))
 for(let c=0;c<5;c++){
  if(local.medals?.[c])(p.medals??={})[c]=Math.max(local.medals[c],p.medals?.[c]||0)
  if(local.best11?.[c]>0&&Number.isSafeInteger(local.best11[c])){
   if(!p.best11||typeof p.best11!=='object')p.best11={}
   p.best11[c]=faster(local.best11[c],Number.isSafeInteger(p.best11[c])?p.best11[c]:0)
  }
 }
 for(const [k,row] of Object.entries(local.mastery9||{})){
  const next=(p.mastery9??={})[k]??={}
  for(const n of ['zones','bosses','clears'])next[n]=Math.max(next[n]||0,row[n])
 }
 for(const [k,row] of Object.entries(local.discover15||{})){
  const next=(p.discover15??={})[k]??={}
  next.parts=(next.parts||0)|row.parts
  for(const n of ['made','used'])next[n]=Math.max(next[n]||0,row[n])
  if(row.first&&!next.first)next.first=row.first
 }
 if(local.discovered8)p.discovered8=Array.from(new Set([...(p.discovered8||[]),...local.discovered8])).slice(0,12)
}
function acceptArchive(){
 if(!archiveAllowed()||!pendingArchive)return
 const {adventure,best,crowns,paused,city}=pendingArchive
 const pick=Number($('legacyTrip')?.value||0)
 if(pick>0){
  const alt=pendingArchive.realms[pick-1]
  if(!alt)return
  Object.assign(adventure,alt)
 }
 if(!Checkpoints.authorizeImport())return say('未能安全載入，請保留備份並重新整理')
 const prior=profile,localFirst=keepLocalKits
 home=pendingArchive.home!==false;job=adventure.job
 dismissArchive();prefs.selectedChapter=adventure.journey.chapter;reset(false)
 profile=adventure.profile;pausedJourney=paused||null
 profile.berths={...prior.berths,...profile.berths}
 if(prior.shards){
  const sent=profile.shards||0
  profile.shards=sent|prior.shards
  if(profile.shards===31&&prior.shards!==31&&sent!==31){
   if(wings.every(k=>prior.lit.includes(k)||profile.lit.includes(k)))profile.stars+=3
   else profile.keys++
  }
 }
 // Preserve local city unlocks alongside the imported expedition.
 profile.lit=[...new Set([...profile.lit,...prior.lit])]
 if(prior.records){
  profile.records=profile.records||{}
  for(const key of wings)if(prior.records[key])profile.records[key]=Math.min(prior.records[key],profile.records[key]||Infinity)
 }
 mergeMilestones(profile,prior)
 Relics.merge(profile,prior,localFirst)
 // Keep local layouts only when all their pieces exist in the imported collection.
 for(const [key,list] of Object.entries(prior.packs)){
  const [role,n]=key.split('.')
  if(!profile.packs[key]&&Voyage.valid(list,role,+n,profile))profile.packs[key]=list
 }
 profile.stances={...prior.stances,...profile.stances}
 if(home){reset(false);journey.pin=adventure.journey.pin;Town.arrive(city)}
 else applySnapshot(adventure)
 prefs.crowns|=crowns
 prefs.best=Math.max(prefs.best,best,run.cleared)
 saveGame();saveSettings()
 renderUI();sound('forge')
 say('已載入 '+profession().name+'　·　'+(saveOK?terrain.book.name+' '+Dungeons.label():'無法自動存檔，離開前請匯出'))
}
// A v4 browser held a separate file for each job and land. Only access
// those exact keys, on request. This never writes any v4 state.
const previousCity='StarKnight.Citadel.v4'
function hasPreviousCity(){
 if(slotSuffix)return false
 try{return !!localStorage.getItem(previousCity)}catch{return false}
}
function previewPreviousCity(){
 if(slotSuffix||!archiveAllowed()||pendingArchive)return
 const read=k=>{
  try{
   const raw=localStorage.getItem(previousCity+k)
   if(raw&&raw.length<=archiveLimit)return JSON.parse(raw)
  }catch{}
  return null
 }
 const head=read(''),settings=read('.Options'),realms=[]
 const failed=()=>say('找不到可繼續的舊版整備紀錄，現有進度不變。')
 if(!head?.profile)return failed()
 const file={format:previousCity,home:false,best:settings?.best||0,crowns:settings?.crowns||0,realms}
 const take=s=>{
  if(!s||!['shop','ready'].includes(s.phase))return
  const adventure={...s,profile:head.profile}
  if(!inspectArchive(JSON.stringify({...file,realms:[],adventure})))return
  if(!file.adventure)file.adventure=adventure
  else{
   const entry={...s}
   delete entry.profile
   realms.push(entry)
  }
 }
 take(head)
 for(const k of jobs)for(let n=0;n<Atlas.chapters.length;n++){
  if(head.job===k&&head.journey?.chapter===n)continue
  const save=read('.'+slotId(k,n))
  if(save?.job===k&&save?.journey?.chapter===n)take(save)
 }
 if(!file.adventure)return failed()
 readArchive(new Blob([JSON.stringify(file)],{type:'application/json'}))
}
function archiveButtons(){
 if(battleArchiveAllowed()){
  dismissArchive()
  const bar=$('saveState'),file=battleArchive()
  bar.replaceChildren()
  if(!file){
   node('span',bar,'這場戰鬥暫時無法匯出。清場後可在此備份。')
   return
  }
  const copy=file.live?'載入後從城中繼續這場戰鬥。':'載入後從本區出發前繼續。'
  node('span',bar,(saveOK?'':'無法自動儲存。')+copy)
  button(bar,file.live?'匯出戰況':'備份出發點',()=>{
   if(battleArchiveAllowed())downloadArchive(file.data)
  },'soft').id='exportBattle'
  return
 }
 if(!archiveAllowed()){dismissArchive();return}
 const bar=$('saveState')
 if(pendingArchive){
  const s=pendingArchive.adventure
  const spaces=Voyage.growth(s.profile).count
  bar.replaceChildren()
  const all=[s,...pendingArchive.realms],legacy=pendingArchive.upgrade
  const add=legacy?' 舊版副本轉為騎士，魔導書改為守誓典籍。'+(legacy.converted?legacy.converted+' 件不相容物品折回 '+legacy.refund+' 金幣。':''):''
  const summary=node('span',bar)
  summary.setAttribute('aria-live','polite')
  const describe=a=>{
   const old=pendingArchive.legacy?'舊檔副本　·　':''
   const affected=Object.keys(s.profile.packs).length?'同名旅裝、':''
   const trip=pendingArchive.paused
   const resume=trip?'城中可接續'+guild[trip.job].name+'的'+Atlas.chapters[trip.journey.chapter].name+'第 '+trip.wave+' 區'+(trip.live?'戰況':'旅程')+'。':''
   summary.textContent=old+guild[a.job].name+' · '+Atlas.chapters[a.journey.chapter].name+' 第 '+a.wave+' 區，'+spaces+' 格。'+resume+'將取代冒險、'+affected+'永久收藏和資源。保留已解鎖天賦、章節、郵戳和最佳紀錄。'+add
  }
  describe(s)
  const overflow=TravelKits.conflicts(s.profile,profile)
  if(overflow){
   const label=node('span',bar,'每種架式最多保留 '+TravelKits.capacity+' 套，兩份存檔共多出 '+overflow+' 套。')
   label.id='extraKits'
   const pick=node('select',bar)
   pick.id='kitPriority';pick.ariaLabel='配搭超額時優先保留'
   pick.setAttribute('aria-describedby',label.id)
   node('option',pick,'先保留匯入的配搭').value='file'
   node('option',pick,'先保留本機的配搭').value='local'
   pick.value=keepLocalKits?'local':'file'
   pick.onchange=()=>{keepLocalKits=pick.value==='local'}
  }
  if(all.length>1){
   const sel=node('select',bar);sel.id='legacyTrip';sel.ariaLabel='選擇一趟舊冒險繼續'
   sel.onchange=()=>describe(all[Number(sel.value)])
   all.forEach((a,j)=>node('option',sel,guild[a.job].name+' · '+Atlas.chapters[a.journey.chapter].name+' '+Dungeons.label(a.wave,a)).value=j)
  }
  if(overflow||profile.clears||profile.vault?.length||profile.wallet||!home||pausedJourney){
   button(bar,'備份現況',exportArchive,'soft').id='exportCurrent'
  }
  button(bar,'取消',()=>{dismissArchive();renderGuide()},'soft').id='cancelLoad'
  button(bar,'確認載入',acceptArchive,'danger').id='confirmLoad'
 }else{
  const msg=bar.textContent
  bar.replaceChildren()
  node('span',bar,msg)
  const pick=node('input',bar)
  pick.type='file';pick.accept='application/json,.json';pick.hidden=true;pick.id='saveFile'
  pick.onchange=()=>{const file=pick.files[0];pick.value='';readArchive(file)}
  if(hasPreviousCity())button(bar,'舊版旅程',previewPreviousCity,'soft').id='previousTrip'
  button(bar,'匯出',exportArchive,'soft').id='exportSave'
  button(bar,'載入',()=>pick.click(),'soft').id='importSave'
 }
}
