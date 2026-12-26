'use strict'
const fs=require('node:fs'),path=require('node:path'),{randomUUID,createHash}=require('node:crypto')
const F=require('./shared.js')
const xml=/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g
const fileRE=/^[a-f0-9]{32}\.(?:png|jpg|webp)$/
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status})}
function str(v='',max=6000){
 if(typeof v!=='string'||v.length>max)fail('文字格式或長度不符')
 return v.replace(xml,'').trim()
}
function choice(v,values){
 if(typeof v!=='string'||!Object.hasOwn(values,v))fail('無效的分類或狀態')
 return v
}
const num=(n,a=-1e9,b=1e9)=>Number.isFinite(n)&&n>=a&&n<=b?n:fail('數字超出範圍')
const val=v=>typeof v==='boolean'||v===null?v:typeof v==='number'?num(v):str(v,320)
const date=v=>Number.isFinite(Date.parse(v))?new Date(v).toISOString():fail('日期格式不符')
const point=p=>({u:num(p.u,0,1),v:num(p.v,0,1)})
const id=v=>typeof v==='string'&&/^S-[0-9A-F]{8}$/.test(v)?v:fail('無效的意見編號')
function target(t){
 if(!t?.id||!t.version||!/^[a-f0-9]{16}$/.test(t.stamp)||!/^[a-f0-9]{16}$/.test(t.signature)||!t.name)fail('請先選取遊戲內容')
 return {id:str(t.id,128),group:choice(t.group,F.groups),name:str(t.name,180),kind:str(t.kind,60),source:str(t.source,180),
  version:str(t.version,65),stamp:str(t.stamp,64),signature:str(t.signature,64)}
}
function context(data){
 if(!data)return null
 const out={}
 for(const k of ['version','build','screen','zone','chapter','area','hero','stance','player','scene','x','z','hp','wave','mode','route','lastSound','music','musicSecond','device','seed','items','section','coop','bond','combo','school','stop','task','reply','mechanic','piece']){
  if(Object.hasOwn(data,k))out[k]=val(data[k])
 }
 return out
}
const many=(array,max)=>Array.isArray(array)&&array.length<=max?array:fail('項目數量過多或格式錯誤')
function fields(items){
 const keys=new Set()
 return many(items||[],16).map(f=>{
  const id=str(f.id,90),label=str(f.label,90),before=val(f.before),after=val(f.after),unit=str(f.unit,16)
  if(!id||!label||!String(after??'').trim()||before===after||keys.has(id==='custom'?label:id))fail('請檢查重複欄位及建議值')
  if(id!=='custom'&&typeof before!==typeof after)fail('建議值格式與原值不符')
  keys.add(id==='custom'?label:id)
  return {id,label,before,after,unit}
 })
}
function clean(d,home){
 const out={target:target(d.target),point:null,kind:choice(d.kind,F.kinds),priority:choice(d.priority,F.priorities),
  text:str(d.text),values:fields(d.values),steps:str(d.steps,3200),accept:str(d.accept,3200),owner:str(d.owner,64),
  tags:str(d.tags,220),context:context(d.context),media:[]}
 if(d.point)out.point={...point(d.point),space:choice(d.point.space,{'旅圖':1,'世界':1}),x:num(d.point.x),z:num(d.point.z),place:str(d.point.place,150)}
 out.media=many(d.media||[],5).map(a=>{
  if(!fileRE.test(a.file)||!fs.existsSync(path.join(home,'media',a.file)))fail('找不到圖片附件')
  return {file:a.file,pin:a.pin?point(a.pin):null}
 })
 if(!out.text&&!out.values.length)fail('請寫下意見或建議值')
 if(out.kind==='tune'&&!out.values.length)fail('請填寫建議值')
 if(out.kind==='location'&&!out.point&&!out.media.some(a=>a.pin))fail('請在地圖或附圖標記位置')
 if(out.point&&out.target.group!=='maps')fail('標記須附在地圖上')
 return out
}
function restore(n,home){
 const thread=many(n.thread||[],3000).map(m=>({at:date(m.at),author:str(m.author,64),text:str(m.text)}))
 return {...clean(n,home),id:id(n.id),created:date(n.created),updated:date(n.updated),rev:num(n.rev,1),state:choice(n.state,F.states),thread}
}
function atomic(file,data){
 const temp=file+'.'+randomUUID()+'.tmp'
 const fd=fs.openSync(temp,'wx',0o600)
 try{fs.writeFileSync(fd,data);fs.fsyncSync(fd)}finally{fs.closeSync(fd)}
 fs.renameSync(temp,file)
}
function attachment(data){
 if(!Buffer.isBuffer(data)||data.length>6*1024*1024||data.length<24)fail('每張圖片以 6 MB 為限')
 const ext=data.subarray(0,8).toString('hex')==='89504e470d0a1a0a'?'png':data.subarray(0,3).toString('hex')==='ffd8ff'?'jpg':
  data.subarray(0,4).toString()==='RIFF'&&data.subarray(8,12).toString()==='WEBP'?'webp':''
 if(!ext)fail('只接受 PNG、JPEG、WebP 圖片')
 return createHash('sha256').update(data).digest('hex').slice(0,32)+'.'+ext
}
function openStore(home,{reference}={}){
 function proposal(data,old){
  const n=clean(data,home)
  if(!reference)return n
  const t=n.target,r=reference(t.stamp,t.id)
  if(!r){
   // Imported history can be annotated without reconstructing an unavailable build.
   if(old&&['target','values','point'].every(k=>JSON.stringify(old[k])===JSON.stringify(n[k])))return n
   fail('原始版本未收錄，請先核對目標。',422)
  }
  if((r.sourceVersion&&t.version!==r.sourceVersion)||t.signature!==r.signature||t.group!==(r.group||'maps'))fail('遊戲項目已更新，請先核對。',422)
  n.target=F.ref(r,t.version,t.stamp)
  for(const v of n.values){
   if(v.id==='custom')continue
   const f=r.fields?.find(a=>a.id===v.id)
   if(!f||f.value!==v.before||v.unit!==f.unit)fail('原值或單位不符合當時版本，請先核對。',422)
   v.label=f.label
  }
  if(n.point){
   if(!r.bounds||r.space!==n.point.space)fail('地圖座標系統不一致。',422)
   n.point=F.pointAt(r,n.point.u,n.point.v)
  }
  return n
 }
 fs.mkdirSync(path.join(home,'media'),{recursive:true,mode:0o700})
 const file=path.join(home,'inbox.json'),report=path.join(home,'inbox.md')
 function read(){
  if(!fs.existsSync(file))return {format:'FARBOUND/1',rev:0,notes:[]}
  const db=JSON.parse(fs.readFileSync(file,'utf8'))
  if(db.format!=='FARBOUND/1'||!Array.isArray(db.notes)||!Number.isInteger(db.rev))fail('清單格式不符，已停止寫入',409)
  return db
 }
 function write(db){
  const rev=read().rev
  if(rev!==db.rev)fail('意見已由其他視窗更新，請先重讀',409)
  db.rev++
  if(fs.existsSync(file))atomic(path.join(home,'previous.json'),fs.readFileSync(file))
  // JSON is the primary store. No note is ever evaluated or used as a path.
  atomic(file,JSON.stringify(db,null,2)+'\n')
  try{atomic(report,F.markdown(db.notes))}catch{console.warn('Studio · 本機 Markdown 未更新，JSON 仍然可用')}
  return db
 }
 function upload(bytes){
  const filename=attachment(bytes),out=path.join(home,'media',filename)
  if(!fs.existsSync(out))atomic(out,bytes)
  return filename
 }
 function post(q){
  if(!q||typeof q!=='object')fail('無效意見')
  const db=read(),at=new Date().toISOString(),author=str(q.author||'Alan',64)
  const msg=text=>({at,author,text})
  if(q.action==='new'){
   let key
   do{key='S-'+randomUUID().slice(0,8).toUpperCase()}while(db.notes.some(n=>n.id===key))
   const n={...proposal(q.data),id:key,rev:1,created:at,updated:at,state:'open',thread:[]}
   db.notes.unshift(n)
   return write(db)
  }
  const arr=q.action==='batch'?many(q.notes,1000):[q]
  if(!arr.length)fail('請選取意見')
  for(const entry of arr){
   const n=db.notes.find(a=>a.id===id(entry.id))
   if(!n)fail('找不到這條意見',404)
   if(n.rev!==entry.rev)fail('此意見已有新版本，已保留輸入。請對照現版後再儲存。',409)
   if(q.action==='edit'){
    const fresh=proposal(q.data,n)
    const diff=[]
    for(const key of Object.keys(fresh))if(JSON.stringify(n[key])!==JSON.stringify(fresh[key])){
     const value=n[key]
     if(key==='target')diff.push('原目標 '+value.name+' ['+value.id+'] '+value.version+' · '+value.stamp)
     else if(key==='point')diff.push(F.where(value))
     else if(key==='values')diff.push(...value.map(v=>v.label+' '+F.display(v.before)+' → '+F.display(v.after)+v.unit))
     else if(key==='media')diff.push(...value.map(a=>'media/'+a.file+(a.pin?' '+a.pin.u+','+a.pin.v:'')))
     else diff.push(({kind:'類型',priority:'優先次序',owner:'負責人',text:'備註',tags:'標籤',steps:'重現',accept:'驗收',context:'試玩'})[key]+' '+(typeof value==='object'?JSON.stringify(value):value))
    }
    if(!diff.length)fail('沒有變更')
    Object.assign(n,fresh)
    for(const line of diff.filter(Boolean))n.thread.push(msg(('編輯前 · '+line).slice(0,6000)))
   }else if(q.action==='reply'||q.action==='batch'){
    const text=str(q.text),state=q.state?choice(q.state,F.states):n.state
    if(!text&&state===n.state)fail('請填寫回覆或更改狀態')
    if(state!==n.state)n.thread.push(msg(F.states[n.state]+' → '+F.states[state]))
    if(text)n.thread.push(msg(text))
    n.state=state
   }else fail('無效操作')
   n.rev++;n.updated=at
  }
  return write(db)
 }
 function backup(){
  const {notes,format}=read(),files={}
  for(const n of notes)for(const {file} of n.media)if(fileRE.test(file)&&!files[file])
   files[file]=fs.readFileSync(path.join(home,'media',file)).toString('base64')
  return {format,notes,files}
 }
 function merge(data){
  if(data?.format!=='FARBOUND/1'||!data.files)fail('請選取 Studio 備份')
  const db=read(),ids=new Set(db.notes.map(n=>n.id)),incoming=[]
  for(const n of many(data.notes,10000)){
   const key=id(n.id)
   if(ids.has(key))continue
   ids.add(key);incoming.push(n)
   for(const a of many(n.media||[],5)){
    if(!fileRE.test(a.file)||typeof data.files[a.file]!=='string')fail('備份缺少附件')
    const buffer=Buffer.from(data.files[a.file],'base64')
    if(attachment(buffer)!==a.file)fail('附件核對失敗')
    upload(buffer)
   }
  }
  if(!incoming.length)return db
  db.notes.push(...incoming.map(n=>restore(n,home)))
  return write(db)
 }
 return {read,post,upload,backup,merge}
}
module.exports={openStore,fail,fileRE,atomic}
