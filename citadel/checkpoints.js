'use strict'
// Keep the public v11 key compatible with existing clients. The host may
// already prefix keys; always use the same Storage methods as the main save.
const Checkpoints=(()=>{
 let damaged=false,observed,blocked=true,lastBackup=-Infinity,reason=''
 // Retain only this tab's last outbound checkpoint, even when the disk is
 // full. Never adopt a live graph from a newer tab after a conflict.
 let own=null,at=-1
 function travel(){
  if(!own||phase!=='fight'||home)return null
  const s=JSON.parse(own)
  if(s.home||s.job!==job||s.wave!==wave||s.run?.seed!==run.seed||
     s.journey?.seed!==journey.seed||!['ready','shop'].includes(s.phase))return null
  if(at!==elapsedFight)delete s.live
  return s
 }
 const key=s=>storageKey+'.'+s
 function put(k,raw){
  localStorage.setItem(k,raw)
  if(localStorage.getItem(k)!==raw)throw Error('Storage verification failed')
 }
 function lock(message){
  blocked=true;reason=message;saveOK=false
  return null
 }
 function parse(raw){
  try{
   const s=JSON.parse(raw)
   if(!s)return null
   if(s.version===5)migrateTrip(s,prefs.crowns)
   if(!goodSky(s.profile)||!validate(s))return null
   if(s.paused&&!validate({...s.paused,profile:s.profile}))return null
   return s
  }catch{return null}
 }
 function slots(){
  return [0,1,2].map(i=>{
   const raw=localStorage.getItem(key('backup'+i))
   try{
    const entry=JSON.parse(raw)
    if(Number.isSafeInteger(entry?.order)&&typeof entry.raw==='string')return {...entry,i}
   }catch{}
   return {order:0,i}
  }).sort((a,b)=>b.order-a.order)
 }
 // A previous save is only consulted at first launch of the main play slot.
 function oldRecords(){
  if(slotSuffix)return []
  const found=[]
  for(const name of [v9Key,v8Key,v7Key,oldStorageKey]){
   const raw=localStorage.getItem(name)
   if(raw===null||found.some(x=>x.raw===raw))continue
   found.push({name,raw,state:parse(raw)})
  }
  return found
 }
 let chosen
 async function chooseLegacy(){
  let choices
  try{
   if(slotSuffix||localStorage.getItem(storageKey)!==null)return
   choices=oldRecords().filter(x=>x.state)
  }catch{return}
  if(choices.length<2)return
  const box=document.createElement('dialog')
  box.id='chooseLegacy'
  document.body.append(box)
  node('h2',box,'選擇要延續的旅程')
  node('p',box,'只會複製所選進度，原有存檔會保留。')
  await new Promise(resolve=>{
   box.oncancel=e=>e.preventDefault()
   for(const entry of choices){
    const s=entry.state
    const label=[entry.name.split('.').pop(),guild[s.job].name,Atlas.chapters[s.journey.chapter].name,Dungeons.label(s.wave,s),(s.profile.wallet||0)+' 金幣'].join(' · ')
    button(box,label,()=>{chosen=entry;box.close();box.remove();resolve()},'soft')
   }
   box.showModal()
  })
 }
 function load(){
  damaged=false;blocked=true;reason='';own=null;at=-1
  try{
   observed=localStorage.getItem(storageKey)
   let raw=observed
   if(raw===null&&!slotSuffix){
    const records=oldRecords()
    raw=(chosen||records.find(r=>r.state)||records[0])?.raw??null
    chosen=null
   }
   let state=parse(raw)
   if(!state&&raw!==null){
    for(const entry of slots()){
     state=parse(entry.raw)
     if(state)break
    }
    if(!state){damaged=true;return lock('存檔無法讀取，已保留原檔並暫停儲存')}
    if(observed!==null){
     const previous=localStorage.getItem(key('damaged'))
     if(previous!==null&&previous!==observed)return lock('存檔異常，已保留原檔及備份')
     put(key('damaged'),observed)
    }
    if(localStorage.getItem(storageKey)!==observed)return lock('另一分頁已更新進度，請重新載入')
    const restored=JSON.stringify(state)
    put(storageKey,restored);observed=restored
    reason='已從備份恢復進度'
   }
   if(raw!==null&&state&&JSON.parse(observed??raw)?.version===5&&!localStorage.getItem(key('before7')))put(key('before7'),raw)
   blocked=false
   if(state&&!state.home)own=JSON.stringify(state)
   return state
  }catch{return lock('無法讀取或備份存檔，已暫停儲存')}
 }
 // Called only after a validated archive has been explicitly confirmed.
 function authorizeImport(){
  try{
   if(localStorage.getItem(storageKey)!==observed)return lock('另一分頁已更新進度，請重新載入')
   if(!blocked)return true
   if(!damaged)return false
   if(observed!==null){
    const saved=localStorage.getItem(key('damaged'))
    if(saved!==null&&saved!==observed)return false
    put(key('damaged'),observed)
   }
   blocked=false;reason=''
   return true
  }catch{return false}
 }
 function write(record){
  const raw=JSON.stringify(record)
  if(!record.live){own=record.home?null:raw;at=-1}
  if(blocked)return false
  const conflict=()=>localStorage.getItem(storageKey)!==observed
  if(conflict())return lock('另一分頁已更新進度，請重新載入')
  if(raw!==observed&&!parse(raw))return false
  if(record.live){own=raw;at=elapsedFight}
  if(raw===observed)return true
  const now=performance.now()
  // Avoid duplicating a large in-combat graph on every autosave.
  const rotate=!damaged&&observed!==null&&(!record.live||now-lastBackup>=10000)
  if(rotate){
   const entries=slots()
   put(key('backup'+entries[2].i),JSON.stringify({order:entries[0].order+1,raw:observed}))
  }
  if(conflict())return lock('另一分頁已更新進度，請重新載入')
  // Verify staging for migrations and camp transitions. Frequent live snapshots
  // already have a validated camp and use atomic single-key replacement.
  if(!record.live){
   put(key('pending'),raw)
   try{
    if(conflict())return lock('另一分頁已更新進度，請重新載入')
    put(storageKey,raw)
   }finally{
    if(localStorage.getItem(key('pending'))===raw)localStorage.removeItem(key('pending'))
   }
  }else put(storageKey,raw)
  damaged=false;observed=raw
  if(rotate)lastBackup=now
  return true
 }
 return {load,write,travel,chooseLegacy,authorizeImport,get reason(){return !saveOK&&!blocked?'':reason}}
})()
