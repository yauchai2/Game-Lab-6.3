'use strict'
const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto')
const {execFile}=require('node:child_process'),{promisify}=require('node:util')
const exec=promisify(execFile)
const root=path.resolve(__dirname,'..'),game=path.join(root,'citadel')
const {atomic,fail}=require('./store.cjs')
const hex=s=>/^[a-f0-9]{16}$/.test(s)
function sourceFiles(){
 const files=['VERSION','items.js','scene/knight.js','grove/score/music.js','studio/extract.cjs','studio/catalogue.cjs','studio/labels.cjs','studio/bridge.js','studio/sample.js']
 for(const f of fs.readdirSync(path.join(root,'scene/layers')))if(/^_7__layer_[23].*\.png$/.test(f))files.push(path.join('scene/layers',f))
 function scan(sub){
  const folder=path.join(game,sub)
  for(const f of fs.readdirSync(folder,{withFileTypes:true})){
   if(f.isDirectory()&&!f.name.startsWith('.')&&!['node_modules','qa','fixtures'].includes(f.name))scan(path.join(sub,f.name))
   if(f.isFile()&&(/\.(js|html|css|png|jpg|mp4|woff2|mp3|webp|json)$/.test(f.name)||/^(?:crew\.cjs|textures\.cjs|web\.py|build\.py|type_assets\.py)$/.test(f.name)))
    files.push(path.join('citadel',sub,f.name))
  }
 }
 scan('')
 return files.filter(f=>fs.existsSync(path.join(root,f))).sort()
}
function fingerprinter(){
 const cache=new Map()
 return function current(){
  const hash=createHash('sha256')
  for(const name of sourceFiles()){
   const file=path.join(root,name),s=fs.statSync(file),key=[s.ino,s.ctimeMs,s.mtimeMs,s.size].join('/')
   if(cache.get(name)?.key!==key)cache.set(name,{key,hash:createHash('sha256').update(fs.readFileSync(file)).digest('hex')})
   hash.update(name+'\0'+cache.get(name).hash+'\n')
  }
  const version=JSON.parse(fs.readFileSync(path.join(game,'package.json'),'utf8')).version
  return {stamp:hash.digest('hex').slice(0,16),version}
 }
}
function library(home){
 const cache=path.join(home,'cache'),current=fingerprinter()
 fs.mkdirSync(cache,{recursive:true,mode:0o700})
 const location=stamp=>path.join(cache,hex(stamp)?stamp:fail('版本不正確'))
 const file=(ver,name)=>path.join(location(ver),name)
 const running=new Map()
 let latest,busy=false,error='',last=0,pending='',previous
 const revisions=path.join(cache,'known.json')
 const known=fs.existsSync(revisions)?JSON.parse(fs.readFileSync(revisions,'utf8')):[]
 function load(stamp){
  if(!fs.existsSync(file(stamp,'catalogue.json')))fail('找不到此版本的地圖資料',404)
  const raw=JSON.parse(fs.readFileSync(file(stamp,'catalogue.json'),'utf8'))
  const list=[...raw.rows,...raw.maps]
  return {...raw,byId:new Map(list.map(q=>[q.id,q]))}
 }
 if(known[0]&&hex(known[0])&&fs.existsSync(file(known[0],'catalogue.json'))){
  latest=load(known[0]);previous=known[1]
 }
 function once(key,fn){
  if(!running.has(key))running.set(key,fn().finally(()=>running.delete(key)))
  return running.get(key)
 }
 // Older Studio processes could export the new catalogue while leaving
 // the recordings in their temporary directory. Repair the current index
 // in place without making its own revision appear to be its predecessor.
 function hasMusic(data){
  return data?.byId.has('music:title')&&data.rows.every(r=>!r.id.startsWith('music:')||
   hex(r.recording)&&fs.existsSync(path.join(cache,r.recording+'.mp3')))
 }
 async function refresh(force=false){
  if(busy||!force&&Date.now()-last<4000)return
  busy=true;last=Date.now()
  try{
   const ver=current()
   const match=latest?.stamp===ver.stamp
   if(match&&hasMusic(latest)){error='';return}
   pending=ver.stamp
   const dir=location(ver.stamp)
   fs.mkdirSync(dir,{recursive:true,mode:0o700})
   if(match||!fs.existsSync(path.join(dir,'catalogue.json'))||!hasMusic(load(ver.stamp))){
    const work=fs.mkdtempSync(path.join(dir,'read-'))
    await exec(process.execPath,[path.join(__dirname,'catalogue.cjs'),work],{timeout:95000,cwd:root})
    if(current().stamp!==ver.stamp){last=0;return}
    const data=JSON.parse(fs.readFileSync(path.join(work,'catalogue.json'),'utf8'))
    const {stdout}=await exec('git',['rev-parse','--short=10','HEAD'],{cwd:root}).catch(()=>({stdout:''}))
    // Identical music is stored once across revisions, including the
    // original embedded chapter arrangements.
    for(const name of fs.readdirSync(work)){
     if(name.endsWith('.webp'))fs.renameSync(path.join(work,name),path.join(dir,name))
     if(/^[0-9a-f]{16}\.mp3$/.test(name))fs.renameSync(path.join(work,name),path.join(cache,name))
    }
    const record=path.join(work,'catalogue.json')
    atomic(record,JSON.stringify({...ver,commit:stdout.trim(),...data}))
    fs.renameSync(record,path.join(dir,'catalogue.json'))
   }
   latest=load(ver.stamp)
   if(known[0]!==ver.stamp){
    previous=known[0]
    known.unshift(ver.stamp)
    atomic(revisions,JSON.stringify(known.slice(0,16)))
   }
   error=''
  }catch(e){
   error='遊戲索引未能更新，請檢查本機遊戲和 Chrome，再重試。'
   console.error('Studio · 索引失敗',String(e.stderr||e.message).slice(0,380))
   last=Date.now()+16000
  }finally{busy=false;pending=''}
 }
 function list(stamp){
  const now=latest?.stamp===stamp?latest:load(stamp)
  const delta=[]
  if(previous&&previous!==stamp&&fs.existsSync(file(previous,'catalogue.json'))){
   const prev=load(previous)
   for(const [id,row] of now.byId){
    const base=prev.byId.get(id)
    if(base?.signature!==row.signature)delta.push({id,name:row.name,type:base?'changed':'new',from:base?.fields})
   }
   for(const [id,row] of prev.byId)if(!now.byId.has(id))delta.push({id,name:row.name,type:'retired'})
  }
  return {...now,byId:undefined,delta,previous}
 }
 async function image(stamp,id){
  const data=latest?.stamp===stamp?latest:load(stamp)
  if(!/^[a-z0-9-]+$/.test(id)||!data.maps.some(m=>m.id===id))fail('未收錄的路線',404)
  const out=file(stamp,id+'.webp')
  if(!fs.existsSync(out))await once(stamp+':'+id,async()=>{
   if(current().stamp!==stamp)fail('路線已更新，請重讀地圖',409)
   const temp=fs.mkdtempSync(file(stamp,'map-'))
   await exec(process.execPath,[path.join(__dirname,'catalogue.cjs'),temp,id],{timeout:75000,cwd:root})
   if(current().stamp!==stamp)fail('路線已更新，請重讀地圖',409)
   fs.renameSync(path.join(temp,id+'.webp'),out)
  })
  return out
 }
 async function play(stamp){
  if(latest?.stamp!==stamp||current().stamp!==stamp)fail('遊戲已更新，請回到 Studio 重讀',409)
  const dir=file(stamp,'preview')
  if(!fs.existsSync(path.join(dir,'index.html')))await once(stamp,async()=>{
   const out=fs.mkdtempSync(file(stamp,'play-'))
   await exec('python3',['-B',path.join(game,'web.py'),'--out',out,'--channel','dev'],{timeout:120000,cwd:root})
   if(current().stamp!==stamp)fail('遊戲已更新，請回到 Studio 重讀',409)
   fs.renameSync(out,dir)
  })
  return dir
 }
 function reference(stamp,id){
  if(!hex(stamp)||!fs.existsSync(file(stamp,'catalogue.json')))return
  const snapshot=latest?.stamp===stamp?latest:load(stamp)
  const row=snapshot.byId.get(id)
  if(row)return {...row,sourceVersion:snapshot.version}
 }
 function recording(sample,build){
  const data=build&&build!==latest?.stamp?load(build):latest
  const r=data?.rows.find(row=>row.recording&&row.samples?.[0]===sample)
  if(!r||!hex(r.recording))fail('找不到這首配樂',404)
  return path.join(cache,r.recording+'.mp3')
 }
 return {refresh,list,image,play,recording,location,reference,get data(){return latest},get state(){return {stamp:latest?.stamp||'',version:latest?.version||'',busy:!!pending,error}}}
}
module.exports={root,game,library,fingerprinter,hex}
