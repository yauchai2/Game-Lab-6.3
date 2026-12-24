#!/usr/bin/env node
'use strict'
// The only write path is the running local Studio. A reply is scoped to
// an explicit note revision and can never close an owner's acceptance.
const fs=require('node:fs')
const path=require('node:path')
const {home}=require('./server.cjs')
const {root,fingerprinter}=require('./library.cjs')
const {openStore,fileRE}=require('./store.cjs')
const F=require('./shared.js')
const usage=[
 'node studio/inbox.cjs list [pending|open|doing|verify|done|parked|all|stale] [--json]',
 'node studio/inbox.cjs show S-12345678 [S-...] [--json]',
 'node studio/inbox.cjs reply S-12345678 --rev 3 [--state doing|verify] "回覆或驗收方法"'
].join('\n')
const bad=message=>{throw Error(message)}
const notesPath=path.resolve(home)
const project=path.resolve(root)
function cached(){
 const index=path.join(notesPath,'cache','known.json')
 if(!fs.existsSync(index))return null
 const id=JSON.parse(fs.readFileSync(index,'utf8'))[0]
 if(!/^[a-f0-9]{16}$/.test(id))return null
 const data=JSON.parse(fs.readFileSync(path.join(notesPath,'cache',id,'catalogue.json'),'utf8'))
 data.byId=new Map([...data.rows,...data.maps].map(r=>[r.id,r]))
 return data
}
async function main(args){
 const verb=args.shift()||'list'
 if(verb==='help'||verb==='--help'){console.log(usage);return}
 const has=args.includes('--json')
 args=args.filter(k=>k!=='--json')
 if(!['list','show','reply'].includes(verb))bad(usage)
 const {notes}=openStore(notesPath).read()
 const find=id=>notes.find(n=>n.id===id)||bad('找不到指定編號，請先查看 list。')
 if(verb==='reply'){
  const note=find(args.shift())
  const take=name=>{
   const n=args.indexOf(name)
   if(n<0)return
   const [,value]=args.splice(n,2)
   if(!value)bad(usage)
   return value
  }
  const rev=Number(take('--rev')),state=take('--state'),text=args[0]?.trim()
  if(!Number.isInteger(rev)||args.length!==1||!text||state&&!['doing','verify'].includes(state))bad(usage)
  if(rev!==note.rev)bad('版本已變更，請重新 show 並核對。')
  if(state&&!F.pending(note.state))bad('意見已結束或擱置，請由負責人重新開啟。')
  const port=Number(process.env.FARBOUND_STUDIO_PORT||8118)
  if(!Number.isInteger(port)||port<1||port>65535)bad('本機連接埠無效。')
  const origin='http://127.0.0.1:'+port
  const call=(part,body)=>fetch(origin+part,{
   method:body?'POST':'GET',redirect:'error',signal:AbortSignal.timeout(5000),
   headers:{'X-Studio':'1',Origin:origin,'Content-Type':'application/json'},
   body:body&&JSON.stringify(body)
  }).then(async res=>{
   const reply=await res.json()
   if(!res.ok)bad(reply.error||'請重讀後再試。')
   return reply
  })
  const info=await call('/api/state').catch(()=>bad('請先在同一工作區開啟 FARBOUND Studio。'))
  if(info.app!=='FARBOUND Studio'||info.project!==project||info.inbox!==notesPath)bad('Studio 工作區不一致，未送出。')
  const update=await call('/api/note',{action:'reply',id:note.id,rev,author:'Codex',text,state})
  const saved=update.notes.find(n=>n.id===note.id)
  console.log(has?JSON.stringify(saved):saved.id+' · r'+saved.rev+' · '+F.states[saved.state]+' · 已在本機回覆')
  return
 }
 const cat=cached(),live=fingerprinter()()
 const current=live.stamp===cat?.stamp
 const check=n=>current?F.compare(n,cat.byId.get(n.target.id),cat.stamp):'unverified'
 let result
 if(verb==='show'){
  if(!args.length)bad(usage)
  result=[...new Set(args)].map(find)
 }else{
  const filter=args[0]||'pending'
  if(args.length>1||!['all','pending','stale',...Object.keys(F.states)].includes(filter))bad(usage)
  result=notes.filter(n=>filter==='all'||(filter==='pending'?F.pending(n.state):
   filter==='stale'?F.pending(n.state)&&(!current||F.warning(check(n))):n.state===filter))
 }
 const attachments=n=>n.media.filter(a=>fileRE.test(a.file)).map(a=>path.join(notesPath,'media',a.file))
 if(has){
  console.log(JSON.stringify({project,live,current,notes:result.map(n=>({...n,check:check(n),attachments:attachments(n)}))},null,2))
  return
 }
 if(!current)console.log('本機索引與工作區未同步。請重新開啟 Studio 核對，暫勿套用舊值。')
 if(!result.length){console.log('目前沒有符合條件的意見。');return}
 if(verb==='list'){
  for(const n of result)console.log('r'+n.rev+' · '+F.summary(n).slice(0,225)+' · '+(F.status[check(n)]||'等待核對'))
  return
 }
 console.log(F.markdown(result,current?cat:null))
 for(const n of result){
  console.log(n.id+' · r'+n.rev+' · '+n.target.id+' · '+(F.status[check(n)]||'等待核對'))
  for(const a of attachments(n))console.log('  '+a)
  if(n.point&&/^[a-z0-9-]+$/.test(n.target.id)&&/^[a-f0-9]{16}$/.test(n.target.stamp)){
   const map=path.join(notesPath,'cache',n.target.stamp,n.target.id+'.webp')
   if(fs.existsSync(map))console.log('  '+map)
  }
 }
}
module.exports={main}
if(require.main===module)main(process.argv.slice(2)).catch(e=>{console.error(e.message);process.exitCode=1})
