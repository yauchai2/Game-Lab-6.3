'use strict'
const {$,icon,el,div,span,button,tool,pick,input,field,tag,img,toast,get}=UI,F=Feedback
const S={
 tab:'maps',id:'town',cat:null,byId:new Map(),doc:null,db:{rev:-1,notes:[]},note:null,edit:null,dirty:false,
 zoom:1,pan:false,x:0,y:0,filter:'',query:'',selected:new Set(),status:'pending',priority:'',section:'',sort:'new',
 drawer:false,hasPreview:false,compact:matchMedia('(max-width: 960px)'),draftKey:null,hidden:false,
 clip:null,draftFail:false,online:true,masters:[],device:null,views:null,playing:null,notice:null
}
const stamp=()=>S.cat.stamp
const current=()=>S.byId.get(S.id)
const check=n=>F.compare(n,S.byId.get(n.target.id),stamp())
const resetZoom=()=>{S.zoom=1;S.x=S.y=0;S.pan=false}
const activeNotes=id=>S.db.notes.filter(n=>n.target.id===id&&F.pending(n.state))
const byTime=(a,b)=>b.updated.localeCompare(a.updated)
const findNote=id=>S.db.notes.find(n=>n.id===id)
const fmtDate=t=>new Date(t).toLocaleString('zh-HK',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})
const DRAFT='farbound.studio.draft.'
function drafts(){
 try{
  return Object.keys(localStorage).filter(k=>k.startsWith(DRAFT)).map(key=>{const raw=localStorage.getItem(key);return {...JSON.parse(raw),key,raw}}).filter(d=>d.doc?.target).sort((a,b)=>b.at-a.at)
 }catch{return []}
}
function saveDraft(){
 if(!S.dirty||!S.doc)return
 try{
  const payload=JSON.stringify({doc:S.doc,edit:S.edit})
  if(S.draftKey&&payload===S.draftSaved)return
  if(S.draftKey&&S.draftToken!==localStorage.getItem(S.draftKey)){
   // A second tab kept working on the same draft. Fork rather than overwrite.
   S.draftKey=null
   toast('另一個視窗已更新此草稿，兩份內容都已保留。')
  }
  S.draftKey??=DRAFT+crypto.randomUUID()
  const record=JSON.stringify({doc:S.doc,edit:S.edit,at:Date.now()})
  localStorage.setItem(S.draftKey,record)
  S.draftToken=record;S.draftSaved=payload
  S.draftFail=false
 }catch{S.draftFail=true}
}
function dirty(){
 S.dirty=true
 saveDraft();syncLabel()
 const counter=$('draft-count');if(counter)counter.textContent=drafts().length||''
}
function resetDraft(){
 S.draftKey=S.draftToken=S.draftSaved=null;S.edit=null;S.dirty=false;S.draftFail=false
}
function clearDraft(){
 if(S.draftKey)try{if(S.draftToken===localStorage.getItem(S.draftKey))localStorage.removeItem(S.draftKey)}catch{}
 resetDraft()
}
function syncLabel(){
 const n=$('sync')
 const problem=!S.online||S.draftFail||S.error
 const value=!S.online?'離線':S.draftFail?'草稿未儲存':S.error?'同步失敗':S.busy?'正在同步':S.dirty?'草稿已存':S.cat?'已同步':'正在讀取'
 n.textContent=value;n.className='sync'+(problem?' warn':S.busy?' pending':'')
 n.title=S.cat?'本機遊戲 '+S.cat.version+' · '+stamp().slice(0,8):''
}
function showError(e){console.warn(e.message);toast(e.status?e.message:'暫時無法連到本機 Studio，請檢查啟動視窗。',5600)}
function menu(on=!document.body.classList.contains('menu')){
 document.body.classList.toggle('menu',on);$('shade').hidden=!on
}
function rail(){
 menu(false)
 const node=$('rail'),count=S.db.notes.filter(n=>F.pending(n.state)).length
 const nav=(id,name,num)=>{
  const b=button(name,()=>goTab(id),'navitem',id)
  b.ariaLabel=name
  b.ariaCurrent=S.tab===id?'page':'false'
  if(num)b.append(span('count',num))
  return b
 }
 const v=button('v'+S.cat.version,openVersions,'version','reload')
 v.title='本機版本、更新差異及備份'
 node.replaceChildren(...Object.entries(F.groups).map(([k,n])=>nav(k,n)),el('hr'),nav('inbox','意見清單',count),
  div('spacer'),button('草稿',openDrafts,'subnav','edit'),button('使用說明',openHelp,'subnav','help'),v)
 const c=span('count',drafts().length||'');c.id='draft-count'
 node.querySelector('.subnav').ariaLabel='草稿'
 node.querySelector('.subnav').append(c)
}
function syncUrl(){
 const url=new URL(location.href);url.search=''
 if(S.note)url.searchParams.set('note',S.note)
 else if(S.tab==='inbox')url.searchParams.set('list','1')
 else if(S.id!=='town')url.searchParams.set('target',S.id)
 if(url.href!==location.href)history.replaceState(null,'',url)
}
function blank(r){
 return {target:F.ref(r,S.cat.version,stamp()),point:null,kind:r.group==='maps'?'location':'comment',priority:'normal',text:'',steps:'',accept:'',owner:'',tags:'',values:[],context:null,media:[]}
}
function choose(id,{note=null,draft=null,fromList=false,open=true,fresh=false}={}){
 const n=findNote(note),r=S.byId.get(id)
 if(!r&&!n&&!draft)return
 saveDraft()
 if(!note&&!draft&&!fresh)draft=drafts().find(d=>!d.edit&&d.doc.target.id===id)
 if(S.playing&&id!==S.id)stopAudio()
 const tab=fromList||!r?'inbox':r.group
 if(tab!==S.tab){S.query='';S.filter='';S.selected.clear()}
 if(id!==S.id)resetZoom()
 if(r&&tab!=='maps'&&tab!=='inbox'){
  if(S.filter&&S.filter!==r.kind)S.filter=''
  if(S.query&&!matchRow(r,S.query))S.query=''
 }
 resetDraft();S.tab=tab;S.id=id;S.note=note;S.doc=n?null:r?blank(r):null
 if(draft){
  S.doc=draft.doc;S.draftKey=draft.key;S.edit=draft.edit;S.dirty=true
  S.draftToken=draft.raw;S.draftSaved=JSON.stringify({doc:S.doc,edit:S.edit})
 }
 S.drawer=open;S.hidden=false
 render()
}
function goTab(tab){
 const saved=S.views?.[tab]
 if(tab==='inbox'){
  saveDraft();resetDraft();stopAudio()
  S.tab=tab;S.note=null;S.id=null;S.doc=null;S.query='';S.filter='';S.drawer=false;S.hidden=false
  render();return
 }
 const r=S.byId.get(saved)||[...S.byId.values()].find(q=>q.group===tab)
 if(r)choose(r.id,{open:false})
}
function render(){
 if(!S.cat)return
 if(S.tab!=='inbox')$('handoff').lastChild.textContent='交給 Codex'
 if(S.tab!=='inbox'&&S.id){S.views??={};S.views[S.tab]=S.id}
 rail();syncUrl();syncLabel()
 const main=$('main'),saved=main.scrollTop
 if(S.tab==='maps')drawMapView()
 else if(S.tab==='inbox')drawInbox()
 else drawCatalogue()
 drawInspector()
 main.scrollTop=S.lastTab===S.tab?saved:0
 // A deep link, search or related-item jump must reveal the selected tile.
 const selected=main.querySelector('.tiles .picked')
 if(selected&&(S.lastId!==S.id||S.lastTab!==S.tab)){
  const bar=main.querySelector('.catalogue-head')
  const offset=getComputedStyle(bar).position==='sticky'?bar.offsetHeight:0
  const rect=selected.getBoundingClientRect(),viewport=main.getBoundingClientRect()
  if(rect.top<viewport.top+offset||rect.bottom>viewport.bottom){
   main.scrollTop+=rect.top-viewport.top-offset-12
  }
 }
 S.lastId=S.id;S.lastTab=S.tab
}
function inspectorMode(){
 const hide=S.hidden||(!S.note&&!S.doc)||S.compact.matches&&!S.drawer
 $('inspector').hidden=hide
 document.body.classList.toggle('full',hide)
 document.body.classList.toggle('sheet-on',!hide&&S.compact.matches)
}
function foldEditor(){
 S.hidden=true;S.drawer=false;inspectorMode()
 if(S.compact.matches&&!S.note)$('main').focus({preventScroll:true})
}
function setCat(cat,first){
 S.cat=cat
 for(const m of cat.maps)m.group='maps'
 S.byId=new Map([...cat.maps,...cat.rows].map(r=>[r.id,r]))
 $('play').disabled=$('handoff').disabled=false
 if(first){
  const query=new URLSearchParams(location.search),n=findNote(query.get('note')),t=query.get('target')
  if(n)return choose(n.target.id,{note:n.id})
  if(query.has('list'))return goTab('inbox')
  if(!t&&drafts().length){
   const d=drafts()[0];return choose(d.doc.target.id,{draft:d,open:!S.compact.matches})
  }
  choose(S.byId.has(t)?t:'town',{open:false})
 }else{
  if(S.doc&&!S.dirty&&current()&&!S.edit)S.doc=blank(current())
  if(S.doc&&!S.dirty&&!current()&&!S.edit){S.doc=null;S.id=null}
  if(!current()&&S.tab!=='inbox')S.tab='inbox'
  render()
  toast('遊戲已更新，意見和草稿已保留。',4800)
 }
}
function updateDB(db){
 if(db.rev<S.db.rev)return
 S.db=db
 S.selected=new Set([...S.selected].filter(k=>findNote(k)))
}
let checking=false
async function sync(force=false){
 if(checking)return
 checking=true
 try{
  if(force)await get('/api/refresh',{})
  const info=await get('/api/state')
  S.online=true;S.busy=info.busy;S.error=info.error;S.masters=Array.isArray(info.masters)?info.masters:[];S.project=info.project
  if(info.error){
   $('status').hidden=false;$('status').replaceChildren(info.error,button('重試',()=>sync(true),'text'))
  }else $('status').hidden=true
  const changed=info.rev!==S.db.rev
  if(changed)updateDB(await get('/api/notes'))
  if(info.stamp&&info.stamp!==S.cat?.stamp){
   const cat=await get('/data/'+info.stamp)
   setCat(cat,!S.cat)
  }else if(S.cat&&changed){
   // Do not replace text fields while another window or an agent is replying.
   const replying=$('reply')?.value
   const active=document.activeElement
   if(!S.dirty&&!replying&&!$('sheet').open&&!['INPUT','SELECT','TEXTAREA'].includes(active.tagName))render()
   else{rail();toast('意見清單有更新，已保留你正在輸入的內容。')}
  }
 }catch(e){
  S.online=false
  if(!S.cat||force){$('status').hidden=false;$('status').replaceChildren('未能讀取本機遊戲。',button('重試',()=>sync(true),'text'))}
 }finally{syncLabel();checking=false}
}
function previewCurrent(){
 if(!S.cat||S.busy||S.error||!S.online){
  toast('請等待本機遊戲同步完成，再開啟試玩。')
  return false
 }
 return true
}
function testPlay(){
 if(!previewCurrent())return
 const link='/play/'+stamp()+'/?slot=rookie'
 try{
  if(S.device&&!S.device.closed&&S.device.location.pathname==='/play/'+stamp()+'/'){
   S.device.focus();return
  }
 }catch{}
 S.device=window.open(link,'_blank')
 if(!S.device)toast('請允許本機試玩視窗。')
 else toast('首次開啟需準備遊戲。按 F8 或「回報」帶回場景。',6000)
}
function onReport(event){
 if(!S.cat||event.origin!==location.origin||event.data?.type!=='farbound-report')return
 const {ctx,media,target}=event.data
 if(!/^[0-9a-f]{16}$/.test(ctx?.build)||!Array.isArray(media))return
 // The opener survives a Studio reload. Older play windows may still report.
 try{
  if(event.source?.opener!==window||event.source.location.pathname!=='/play/'+ctx.build+'/')return
  if(ctx.build===stamp()&&!new URL(event.source.location.href).searchParams.has('sample'))S.device=event.source
 }catch{return}
 const r=S.byId.get(target)||S.byId.get('feature:all')
 closeSheet()
 choose(r.id,{fresh:true})
 S.doc.context=ctx;S.doc.kind='issue';S.doc.media=media
 if(r.bounds&&ctx.build===stamp()){
  const [a,b,w,h]=r.bounds,u=(ctx.x-a)/w,v=(ctx.z-b)/h
  if(u>=0&&u<=1&&v>=0&&v<=1)S.doc.point=F.pointAt(r,u,v)
 }
 dirty();render();$('note-text')?.focus()
 toast((ctx.build===stamp()?'已帶回試玩資料':'來自較舊的試玩版本，請重新核對位置')+(media.length?'及場景圖。':'。'))
}
function begin(){
 $('menu').append(icon('menu',23));$('menu').onclick=()=>menu()
 $('shade').onclick=()=>menu(false)
 $('find').append(icon('search',22));$('find').onclick=()=>S.cat&&searchAll()
 $('play').prepend(icon('play',16));$('play').onclick=testPlay
 $('handoff').prepend(icon('next'));$('handoff').onclick=()=>openHandoff()
 $('sheet').addEventListener('click',e=>{if(e.target===$('sheet'))closeSheet()})
 $('attach').onchange=e=>{if(e.target.files.length)attach([...e.target.files]);e.target.value=''}
 $('restore').onchange=e=>{if(e.target.files.length)restoreBackup(e.target.files[0]);e.target.value=''}
 document.addEventListener('paste',e=>{
  if($('sheet').open||!S.doc||$('inspector').hidden)return
  const files=[...e.clipboardData.files].filter(f=>f.type.startsWith('image/'))
  if(files.length){e.preventDefault();attach(files)}
 })
 window.addEventListener('message',onReport)
 window.addEventListener('focus',()=>sync())
 S.compact.addEventListener('change',()=>{menu(false);S.drawer=false;inspectorMode()})
 window.addEventListener('keydown',e=>{
  if(!S.cat||e.isComposing)return
  if(e.key==='Escape'&&document.body.classList.contains('menu'))return menu(false)
  if($('sheet').open)return
  const cmd=e.metaKey||e.ctrlKey
  if(cmd&&e.key.toLowerCase()==='k'){e.preventDefault();searchAll()}
  if(cmd&&e.key==='Enter'){e.preventDefault();if(S.doc)saveNote();else $('send-reply')?.click()}
  if(['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return
  if(e.key==='/'&&!cmd){e.preventDefault();searchAll()}
  if(e.key==='Escape'&&!$('inspector').hidden)foldEditor()
  if(S.tab==='maps'&&!cmd){
   if(e.key==='+'||e.key==='=')zoom(1.25)
   if(e.key==='-')zoom(.8)
   if(e.key==='0')zoom(0)
  }
 })
 window.addEventListener('beforeunload',e=>{if(S.draftFail||$('reply')?.value?.trim()){e.preventDefault();e.returnValue=true}})
 sync()
 setInterval(()=>{if(!document.hidden)sync()},3200)
}
document.addEventListener('DOMContentLoaded',begin)
