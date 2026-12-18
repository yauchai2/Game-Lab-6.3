'use strict'
// Keep the public v11 key compatible with existing clients. The host may
// already prefix keys; always use the same Storage methods as the main save.
const Checkpoints=(()=>{
 let observed,blocked=true,lastBackup=-Infinity,reason=''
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
 function load(){
  blocked=true;reason=''
  try{
   observed=localStorage.getItem(storageKey)
   let raw=observed
   if(raw===null&&!rookieSlot)for(const old of [v9Key,v8Key,v7Key,oldStorageKey]){
    raw=localStorage.getItem(old)
    if(raw!==null)break
   }
   let state=parse(raw)
   if(!state&&raw!==null){
    for(const entry of slots()){
     state=parse(entry.raw)
     if(state)break
    }
    if(!state)return lock('存檔無法讀取，已保留原檔並暫停儲存')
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
   return state
  }catch{return lock('無法讀取或備份存檔，已暫停儲存')}
 }
 function write(record){
  if(blocked)return false
  const conflict=()=>localStorage.getItem(storageKey)!==observed
  const raw=JSON.stringify(record)
  if(conflict())return lock('另一分頁已更新進度，請重新載入')
  if(raw===observed)return true
  if(!parse(raw))return false
  const now=performance.now()
  // Avoid duplicating a large in-combat graph on every autosave.
  const rotate=observed!==null&&(!record.live||now-lastBackup>=10000)
  if(rotate){
   const entries=slots()
   put(key('backup'+entries[2].i),JSON.stringify({order:entries[0].order+1,raw:observed}))
  }
  if(conflict())return lock('另一分頁已更新進度，請重新載入')
  put(storageKey,raw)
  observed=raw
  if(rotate)lastBackup=now
  return true
 }
 return {load,write,get reason(){return reason}}
})()
