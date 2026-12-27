'use strict'
function heading(title,glyph){
 return div('panel-head',el('h2','',title),div('spacer'),glyph,tool('close','收起意見欄',foldEditor))
}
function block(title,body,open=false){
 const d=el('details','fold',el('summary','',title,icon('down',16)),body)
 d.open=open
 return d
}
function relatedRows(r){
 const keys=[...new Set([...(r.links||[]),...S.cat.rows.filter(q=>q.links?.includes(r.id)).map(q=>q.id)])]
 return keys.map(k=>S.byId.get(k)).filter(Boolean)
}
function dependencies(r,expand=false){
 const list=relatedRows(r)
 if(!list.length)return expand?el('p','hint','沒有直接配方或架式引用。移除前仍須檢查掉落、存檔與取得途徑。'):null
 const refs=div('refs')
 for(const a of list){
  const b=button(a.name,()=>choose(a.id),'linkrow')
  b.prepend(picture(a,true));b.append(div('spacer'),span('minor',a.kind),icon('right',15))
  refs.append(b)
 }
 return block((expand?'可能受影響':'相關內容')+' · '+list.length,refs,expand)
}
// A map pin selects the nearest stop. Only trusted catalogue IDs, never
// a proposed value or a note, are used to start a local sample.
function sampleButton(row,point,ctx){
 // A map report keeps its pin. Restore the harbour encounter from the
 // catalogue entry recorded by F8, even on the shared coral map.
 const source=ctx?.build===stamp()?S.byId.get(ctx.stop):null
 const tide=row.tide||(source?.tide&&source.map.split('-')[0]===row.chapterId&&row.mode===2?source.tide:null)
 const tour=row.id==='boss:postwhale'
 const gift=row.id.startsWith('picnic:')
 const linked=['feature:escort','feature:counter'].includes(row.id)||row.id.startsWith('keeper:')
 const anchor=linked?S.cat.rows.find(r=>r.id.startsWith('post:')&&r.links?.includes(row.id)):row
 const map=row.group==='maps'?row:S.byId.get(anchor?.map||(row.id.startsWith('town:')?'survey':''))
 if(!map&&!tour)return null
 const town=map?.chapter===undefined&&!tour
 const open=()=>{
  if(!previewCurrent())return
  const revision=stamp(),heroes=[]
  const allies=[['','單人']]
  for(const role of S.cat.rows.filter(q=>q.id.startsWith('job:'))){
   const id=role.id.slice(4)
   allies.push([id,'同屏 · '+role.name])
   const kits=role.links.filter(k=>k.startsWith('stance:'))
   kits.forEach((k,n)=>heroes.push([id+'.'+n,role.name+'　·　'+S.byId.get(k).name]))
  }
  const recent=ctx?.build===revision
  const first=recent&&heroes.find(([,name])=>name===ctx.hero+'　·　'+ctx.stance)||heroes.find(([v])=>v==='knight.0')||heroes[0]
  const role=pick(heroes,first[0],()=>{},'起手架式')
  const companion=pick(allies,'',()=>{},'同行')
  const spots=tour?[]:tide||map.spots.filter(p=>town||p.id!=='zone-0')
  const zone=recent&&!town&&spots.find(p=>p.id==='zone-'+ctx.wave)
  const start=zone||spots.find(p=>p.id===anchor.site||p.name===point?.place)||spots[0]
  const target=gift||tour?null:pick(spots.map(p=>[p.id,p.name]),start.id,()=>{},town?'地點':'戰區')
  const title=tide?'大潮遠征 · 燈港':tour?'五境大航路 · '+row.name:gift?'風渡城 · '+row.name:
   map.name+'　·　'+map.kind
  const launch=()=>{
   if(!previewCurrent())return
   if(revision!==stamp())return toast('遊戲有更新，請重新選擇試玩位置。')
   const [job,stance]=role.value.split('.')
   const params=new URLSearchParams({sample:tide?'tide':tour?'voyage':town?'town':'route',role:job,stance})
   if(companion.value)params.set('ally',companion.value)
   if(tour)params.set('zone',String(Math.max(...S.cat.maps.filter(m=>m.mode===2).map(m=>m.spots.length-1))))
   else if(gift)params.set('picnic',String(S.cat.chapters.findIndex(c=>'picnic:'+c.id===row.id)))
   else if(town){
    const p=spots.find(q=>q.id===target.value)
    params.set('x',p.x);params.set('z',p.z)
   }else{
    params.set('chapter',map.chapter);params.set('mode',map.mode);params.set('variant',map.variant)
    params.set('zone',target.value.slice(5))
   }
   const popup=window.open('/play/'+revision+'/?'+params,'_blank')
   if(!popup)return toast('請允許本機試玩視窗。')
   closeSheet()
  }
  showSheet('試玩片段',div('dialog-body',el('b','',title),
   target?field(town?'地點':'戰區',target):null,field('起手架式',role),field('同行',companion),
   el('p','hint',(town?'從選定地點附近出發。':'略過前面戰鬥，由 AI 選裝，從入口開始操作。')+
    '進度只在這個視窗有效。重新整理可重試，按 F8 回報。'),
   button('開始試玩',launch,'primary','play')))
 }
 return button('試玩片段',open,'text small','play')
}
function itemCard(r){
 const result=div('inspected')
 const title=div('item-title',picture(r),div('',el('h2','',r.name),span('minor',r.kind+' · '+r.id.replace(/^(fx|bed):/,''))))
 if(r.mask){
  const mask=div('mask')
  for(const line of r.mask)mask.append(div('mask-line',...[...line].map(c=>span(c==='1'?'solid':''))))
  title.append(mask)
 }
 result.append(title)
 if(r.detail)result.append(el('p','description',r.detail))
 const tags=[...r.tags||[],...r.owners||[]].filter(Boolean)
 if(tags.length)result.append(div('tags',...tags.map(label=>tag('',label))))
 if(r.site||r.map){
  result.append(button('在地圖查看',()=>{
   choose(r.map||'survey',{open:false})
   if(r.site){
    const map=current(),spot=map.spots.find(p=>p.id===r.site),[a,b,w,h]=map.bounds
    if(spot)markPoint(F.pointAt(map,(spot.x-a)/w,(spot.z-b)/h))
   }
  },'text','maps'))
 }
 const demo=sampleButton(r)
 if(demo)result.append(demo)
 if(r.samples){
  for(const sample of r.samples){
   const audio=el('audio');audio.controls=true;audio.preload='metadata';audio.src='/fx/'+sample+'.mp3?b='+stamp()
   audio.ariaLabel=sample
   audio.onplay=()=>stopAudio(audio)
   const length=span('minor')
   const context=S.doc?.context
   const seek=r.id==='music:'+context?.music&&context?.build===stamp()?context?.musicSecond:null
   audio.onloadedmetadata=()=>{
    if(!Number.isFinite(audio.duration))return
    length.textContent=audio.duration.toFixed(2)+' 秒'
    // Give the reviewer a short lead-in, only for the exact preview build.
    if(Number.isFinite(seek)&&seek>2&&seek<audio.duration)audio.currentTime=seek-2
   }
   const row=div('row',el('b','minor',sample),length,div('spacer'))
   for(const ext of S.masters.includes(sample)?['wav','mp3']:['mp3']){
    const link=el('a','file',ext.toUpperCase(),icon('download',14))
    link.href='/fx/'+sample+'.'+ext+'?b='+stamp();link.download=sample+'.'+ext;row.append(link)
   }
   result.append(div('listenrow',row,audio))
  }
 }
 if(r.fields?.length){
  const data=div('measurements')
  for(const f of r.fields){
   const b=button('',()=>addValue(f),'stat')
   b.title='建議調整'+f.label;b.ariaLabel='調整'+f.label
   b.append(span('',f.label),el('b','',F.display(f.value)+(f.unit?' '+f.unit:'')),icon('edit',14))
   data.append(b)
  }
  result.append(data)
 }
 if(r.fit)result.append(block('配搭建議',el('p','description',r.fit)))
 const deps=dependencies(r)
 if(deps)result.append(deps)
 return result
}
function coordLine(p){
 return div('at',span('axis',span('','X'),el('b','',p.x)),span('axis',span('',p.space==='旅圖'?'Y':'Z'),el('b','',p.z)))
}
function locationBox(d){
 const p=d.point
 if(!p)return button('在圖上點選位置',()=>{if(S.compact.matches)foldEditor();$('map-viewport')?.focus()},'no-point','pin')
 const r=current()
 const box=div('coords',div('row',span('label',p.space==='旅圖'?'旅圖座標':'世界座標（米）'),div('spacer'),span('minor',p.place)),coordLine(p))
 if(!S.note&&r?.bounds&&d.target.signature===r.signature){
  const fields=box.querySelectorAll('.axis')
  for(const [i,axis] of ['x','z'].entries()){
   const [a,b,w,h]=r.bounds,n=input('座標 '+(i&&p.space==='旅圖'?'Y':axis.toUpperCase()),p[axis],'','number')
   n.step='any';n.min=i?b:a;n.max=i?b+h:a+w
   n.onchange=()=>{
    const raw=n.valueAsNumber
    if(!n.value||!n.validity.valid){n.value=p[axis];toast('座標需落在此圖範圍內。');return}
    markPoint(F.pointAt(r,i?p.u:(raw-a)/w,i?(raw-b)/h:p.v))
   }
   fields[i].lastChild.replaceWith(n)
  }
 }
 return box
}
function previousMap(doc){
 const {stamp:ver,id,name,version}=doc.target
 if(!/^[a-f0-9]{16}$/.test(ver)||!/^[a-z0-9-]+$/.test(id))return
 const art=img('/maps/'+ver+'/'+id+'.webp',name+' 原圖')
 const view=div('picture-view',art)
 const pin=span('map-pin chosen',icon('pin'))
 pin.style.left=doc.point.u*100+'%';pin.style.top=doc.point.v*100+'%'
 view.append(pin);view.style.cursor='default'
 art.onerror=()=>view.replaceChildren(el('p','notice','本機沒有這個版本的圖面。原座標已保留。'))
 const body=div('dialog-body',el('p','hint','v'+version+' · '+ver.slice(0,8)+'　'+F.where(doc.point)),div('photo-space',view))
 showSheet(name+' · 提出時的地圖',body,'wide')
}
function currentCheck(doc){
 const match=check(doc)
 if(!F.warning(match)&&(!doc.context?.build||doc.context.build===stamp()))return null
 const r=S.byId.get(doc.target.id)
 const box=div('notice',el('b','',icon('warning',17),F.warning(match)?F.status[match]:'舊版試玩記錄'))
 for(const f of doc.values){
  const now=r?.fields?.find(v=>v.id===f.id)
  if(now&&now.value!==f.before)box.append(span('',f.label+' '+F.display(f.before)+f.unit+' → 現值 '+F.display(now.value)+now.unit))
 }
 if(match==='missing')box.append(span('','原項目與意見已保留，可以重新指定目標。'))
 if(match==='matched')box.append(span('','請在遊戲驗收操作和實際效果。'))
 if(match==='changed'&&doc.point)box.append(span('','這是舊標記，請核對地圖後再調整。'))
 if(doc.point&&doc.target.group==='maps'&&doc.target.stamp!==stamp())box.append(button('查看原版地圖',()=>previousMap(doc),'text','maps'))
 if(!S.note&&(F.warning(match)||S.edit)){
  if(r&&F.warning(match)&&match!=='matched')box.append(button('核對新版',()=>rebase(r),'text'))
  box.append(button('改到其他項目',()=>searchAll(true),'text'))
 }
 return box
}
function rebase(r){
 const d=S.doc,fields=d.values||[],old=d.target
 const same=old.id===r.id
 const info=div('dialog-body',el('p','description','將「'+old.name+'」的建議對照「'+r.name+'」目前資料。保留文字、試玩記錄和附圖。'))
 const values=[]
 for(const f of fields){
  const now=r.fields?.find(v=>v.id===f.id)
  if(f.id==='custom'){values.push(f);continue}
  const valid=now&&f.unit===now.unit&&typeof f.before===typeof now.value&&now.value!==f.after
  info.append(el('p','notice',f.label+'　'+f.before+f.unit+' → '+f.after+f.unit+(valid?'　原值改為 '+now.value+now.unit:'　欄位已變動或符合建議，將移到備註。')))
  if(valid)values.push({...f,before:now.value,label:now.label})
 }
 const clear=!!d.point&&(!same||old.signature!==r.signature)
 if(clear)info.append(el('p','notice',r.bounds?'原座標會移到備註。請在新版地圖重新標記。':'原座標會保留在備註。'))
 info.append(button('確認對照',()=>{
  const extra=fields.filter(f=>!values.some(n=>n.id===f.id)).map(f=>f.label+' '+f.before+f.unit+' → '+f.after+f.unit)
  if(clear){extra.push(F.where(d.point));d.point=null}
  if(extra.length)d.text=[d.text,'原建議　'+extra.join('，')].filter(Boolean).join('\n')
  if(!same)d.text=[d.text,'原項目　'+old.name+' '+old.id].filter(Boolean).join('\n')
  if((d.kind==='tune'&&!values.length)||(d.kind==='location'&&!r.bounds))d.kind='comment'
  d.target=F.ref(r,S.cat.version,stamp());d.values=values;S.id=r.id;S.tab=r.group;S.filter='';S.query=''
  closeSheet();dirty();resetZoom();render()
 },'primary stretch'))
 showSheet('核對變更',info)
}
function addValue(f){
 const d=S.doc
 if(!d)return
 if(F.warning(check(d))&&check(d)!=='matched')return toast('請先核對新版。')
 if(f&&d.values.some(v=>v.id===f.id))return toast('此欄已在清單中。')
 if(d.values.length>=16)return toast('每條意見最多 16 個欄位。')
 d.kind='tune'
 d.values.push(f?{id:f.id,label:f.label,unit:f.unit,before:f.value,after:typeof f.value==='boolean'?!f.value:''}:{id:'custom',label:'',unit:'',before:'',after:''})
 dirty();drawInspector()
 const nodes=document.querySelectorAll('.proposal input,.proposal select')
 nodes[nodes.length-1]?.focus()
}
function changesBox(doc,r){
 const box=div('changes')
 const available=(r?.fields||[]).filter(f=>!doc.values.some(v=>v.id===f.id))
 for(const [i,f] of doc.values.entries()){
  const edit=f.id==='custom'
  const group=div('proposal')
  if(edit){
   const label=input('欄位名稱',f.label,'自訂欄位，例如爆炸範圍','text',v=>{f.label=v;dirty()})
   label.maxLength=90;group.append(label)
  }
  const before=edit?input('原值',f.before,'原值（選填）','text',v=>{f.before=v;dirty()}):span('before',F.display(f.before)+f.unit)
  const after=typeof f.before==='boolean'?pick({true:'開啟',false:'關閉'},String(f.after),v=>{f.after=v==='true';dirty()},'建議開關'):
   input('建議值 '+f.label,f.after,'建議值',typeof f.before==='number'?'number':'text',v=>{f.after=typeof f.before==='number'&&v!==''?Number(v):v;dirty()})
  if(after.type==='number')after.step='any'
  const line=div('row',before,icon('next',17),after,span('unit',f.unit),tool('close','移除此建議值',()=>{
   doc.values.splice(i,1);dirty();drawInspector()
  }))
  if(!edit)group.append(span('label',f.label))
  group.append(line)
  box.append(group)
 }
 const select=pick([['',doc.values.length?'＋ 再調整一項':'選擇欄位'],...available.map(f=>[f.id,f.label+'　'+F.display(f.value)+f.unit]),['custom','自訂欄位…']],'',key=>{if(key)addValue(available.find(f=>f.id===key))},'選擇欄位')
 box.append(select)
 if(doc.values.some(f=>f.id.startsWith('text.')))box.append(el('p','hint','欄位摘自物品說明，實作時須核對遊戲公式。'))
 return box
}
function contextCard(ctx){
 const labels={screen:'畫面',hero:'角色',stance:'架式',scene:'狀態',chapter:'位置',mode:'模式',route:'路線',x:'X',z:'Z',hp:'生命',wave:'戰區',device:'裝置',version:'版號',build:'版本識別',lastSound:'最近音效',music:'配樂',musicSecond:'播放秒數',seed:'地圖種子',items:'背包',coop:'雙人',school:'流派',zone:'地點',task:'委託',combo:'共鳴',reply:'信封',section:'目前頁面'}
 return block('試玩記錄 · '+(ctx.chapter||'封面'),div('facts',...Object.entries(ctx).filter(([k,v])=>v!=null&&v!==''&&!['stop','bond','mechanic','piece'].includes(k)).map(([k,v])=>div('row',span('minor',labels[k]||k),el('b','',F.display(v))))),false)
}
function mediaList(data,editable=true){
 const container=div('media')
 for(const [i,a] of data.media.entries()){
  const preview=button('',()=>inspectPicture(data,a,editable),'thumb')
  preview.ariaLabel='圖片 '+(i+1)
  preview.append(img('/media/'+a.file,'附件 '+(i+1)))
  if(a.pin)preview.append(span('has-pin',icon('aim',16)))
  container.append(div('thumb-wrap',preview,editable?tool('close','從意見移除圖片',()=>{data.media.splice(i,1);dirty();drawInspector()},'discard'):null))
 }
 return container
}
function inspectPicture(data,attachment,editable){
 const view=div('picture-view',img('/media/'+attachment.file,'遊戲場景'))
 function mark(p){
  view.querySelector('.map-pin')?.remove()
  if(!p)return
  const a=span('map-pin chosen',icon('pin'));a.style.left=p.u*100+'%';a.style.top=p.v*100+'%'
  view.append(a)
 }
 let pin=attachment.pin
 mark(pin)
 if(editable)view.onclick=e=>{
  const rect=view.getBoundingClientRect()
  pin={u:clamp((e.clientX-rect.left)/rect.width,0,1),v:clamp((e.clientY-rect.top)/rect.height,0,1)}
  mark(pin)
 }
 const body=div('dialog-body',div('photo-space',view))
 if(editable)body.append(div('row',button('清除標記',()=>{pin=null;mark(pin)},'text'),div('spacer'),button('完成',()=>{attachment.pin=pin;dirty();closeSheet();drawInspector()},'primary')))
 showSheet(editable?'點圖片標記位置':'場景附件',body,'wide')
}
async function attach(files){
 const d=S.doc
 if(!d)return
 if(files.length+d.media.length>5)return toast('一條意見最多附五張圖片。')
 if(files.some(f=>!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>6*1024*1024))return toast('請選取每張 6 MB 內的 PNG、JPEG 或 WebP 圖片。')
 try{
  S.uploading=true
  for(const file of files){
   const media=await get('/api/media',file)
   if(d!==S.doc)return
   if(!d.media.some(a=>a.file===media.file)){d.media.push(media);dirty()}
  }
  drawInspector();toast('圖片已附上，點選可標記位置。')
 }catch(e){showError(e)}finally{S.uploading=false}
}

function form(d,r){
 const box=div('form')
 const check=currentCheck(d)
 if(check)box.append(check)
 if(d.context){
  box.append(contextCard(d.context))
  const focus=button('指定技能、裝備或其他項目',()=>searchAll(true),'text small','search')
  const shortcuts=div('row wrap',focus)
  for(const [key,name] of [['piece','物品'],['stop','地點'],['mechanic','玩法'],['bond','共鳴']]){
   const row=S.byId.get(d.context[key])
   if(row&&row.id!==d.target.id)shortcuts.append(button(name+' · '+row.name,()=>rebase(row),'text small'))
  }
  const music=S.byId.get('music:'+d.context.music)
  if(music&&music.id!==d.target.id)shortcuts.append(button('配樂 · '+music.name,()=>rebase(music),'text small','audio'))
  const last=S.byId.get('fx:'+d.context.lastSound)
  if(last&&last.id!==d.target.id)shortcuts.append(button('最近音效 · '+last.name,()=>rebase(last),'text small','audio'))
  box.append(shortcuts)
 }
 if(d.target.group==='maps'&&S.tab==='maps'){
  box.append(locationBox(d))
  if(r&&r.signature===d.target.signature)box.append(sampleButton(r,d.point,d.context))
 }
 else if(!r||S.tab==='inbox')box.append(el('b','',d.target.name+' · '+d.target.kind))
 const available=Object.entries(F.kinds).filter(([key])=>key!=='location'||d.target.group==='maps'||d.media.length)
 const category=pick(available,d.kind,k=>{
  d.kind=k
  if(k!=='tune'&&d.values.length)toast('已保留原有數值，如不需要可逐項移除。')
  dirty();drawInspector()
 },'改動類型')
 box.append(field('改動類型',category))
 if(d.kind==='tune'||d.values.length)box.append(changesBox(d,r))
 if(d.kind==='remove'){
  box.append(el('p','notice','這是一項移除建議。遊戲、掉落和玩家收藏均不會被更改。'))
  if(r)box.append(dependencies(r,true))
 }
 const priorities=div('segments')
 for(const [key,name] of Object.entries(F.priorities)){
  const b=button(name,()=>{
   d.priority=key;dirty()
   for(const child of priorities.children)child.ariaPressed=String(child===b)
  })
  b.ariaPressed=String(d.priority===key);priorities.append(b)
 }
 box.append(div('field',span('label','優先次序'),priorities))
 const area=input('備註',d.text,d.kind==='remove'?'移除原因及替代方式…':d.kind==='tune'?'補充原因或預期手感（選填）':d.kind==='location'?'這裡遇到甚麼問題？':'寫下想改動的內容…','area',v=>{d.text=v;dirty()})
 area.id='note-text';area.maxLength=6000
 const label=field('備註',area)
 const prompt=button('附圖',()=>$('attach').click(),'text small','picture')
 prompt.title='貼上、拖入或選擇圖片'
 const line=div('row',label.firstChild,div('spacer'),prompt)
 box.append(line,area)
 if(d.media.length)box.append(mediaList(d))
 const more=div('more')
 for(const [key,title,holder] of [['steps','重現步驟','按了甚麼？實際發生甚麼？'],['accept','驗收條件','怎樣才算修好？'],['owner','負責人','姓名或 AI 角色'],['tags','標籤','以空格分隔']]){
  const node=input(title,d[key],holder,['owner','tags'].includes(key)?'text':'area',v=>{d[key]=v;dirty()})
  node.maxLength=key==='owner'?64:key==='tags'?220:3200
  more.append(field(title,node))
 }
 box.append(block('重現步驟、驗收與分工',more,d.kind==='issue'||!!(d.steps||d.accept||d.owner||d.tags)))
 const b=button(S.edit?'儲存修改':'儲存意見',saveNote,'primary stretch')
 b.id='save-note';b.title='⌘ Enter'
 box.append(b)
 if(S.edit)box.append(button('返回原意見',()=>choose(d.target.id,{note:S.edit.id,fromList:S.tab==='inbox'}),'text'))
 box.ondragover=e=>{if(e.dataTransfer.types.includes('Files')){e.preventDefault();box.classList.add('over')}}
 box.ondragleave=()=>box.classList.remove('over')
 box.ondrop=e=>{e.preventDefault();box.classList.remove('over');attach([...e.dataTransfer.files])}
 return box
}
function notePreview(n,list=false){
 const b=button('',()=>choose(n.target.id,{note:n.id,fromList:list}),'note-line')
 const m=check(n)
 b.append(icon(n.point?'pin':'inbox',18),div('',el('b','',n.target.name+' · '+F.kinds[n.kind]),el('p','',F.noteTitle(n)),
  F.warning(m)?tag('warn',F.status[m]):null))
 return b
}
function noteView(n){
 const r=S.byId.get(n.target.id)
 const box=div('note-view',div('row',tag(n.priority,F.priorities[n.priority]),span('minor',n.id),div('spacer'),tool('edit','編輯意見',()=>editNote(n))))
 box.append(el('h2','',n.target.name),el('p','minor',n.target.kind+' · '+F.kinds[n.kind]+' · '+fmtDate(n.created)))
 box.append(el('p','minor','v'+n.target.version+' · '+n.target.stamp.slice(0,8)))
 const alert=currentCheck(n)
 if(alert)box.append(alert)
 if(n.point)box.append(locationBox(n))
 if(r&&S.tab==='inbox')box.append(button(n.point?'返回標記位置':'查看遊戲項目',()=>choose(r.id,{note:n.id}),'text','next'))
 for(const v of n.values)box.append(div('value-diff',span('',v.label),el('b','',F.display(v.before)+v.unit+' → '+F.display(v.after)+v.unit)))
 if(n.text)box.append(el('p','note-content',n.text))
 for(const [k,name] of [['steps','重現步驟'],['accept','驗收條件'],['owner','負責人'],['tags','標籤']])if(n[k])box.append(el('b','minor',name),el('p','description',n[k]))
 if(n.media.length)box.append(mediaList(n,false))
 if(n.context)box.append(contextCard(n.context))
 if(n.kind==='remove'&&r)box.append(dependencies(r))
 const history=div('thread')
 const old=div('thread')
 for(const item of n.thread){
  const line=div('reply',el('b','',item.author),span('minor',fmtDate(item.at)),el('p','description',item.text))
  ;(item.text.startsWith('編輯前 · ')?old:history).append(line)
 }
 if(old.children.length)box.append(block('編輯紀錄',old))
 if(history.children.length)box.append(history)
 const k='studio.reply.'+n.id
 let cache={}
 try{cache=JSON.parse(sessionStorage.getItem(k))||{}}catch{}
 const status=pick(F.states,cache.rev===n.rev&&cache.state||n.state,()=>saveReply(),'處理狀態')
 const reply=input('回覆',cache.text||'','寫下回覆或驗收結果…','area',()=>saveReply())
 reply.id='reply';reply.maxLength=6000
 function saveReply(){try{sessionStorage.setItem(k,JSON.stringify({rev:n.rev,state:status.value,text:reply.value}))}catch{}}
 const send=button('更新意見',async()=>{
  if(!reply.value.trim()&&n.state===status.value)return toast('請填寫回覆或更改狀態。')
  send.disabled=true
  try{
   updateDB(await get('/api/note',{action:'reply',id:n.id,rev:n.rev,state:status.value,text:reply.value}))
   try{sessionStorage.removeItem(k)}catch{}
   render();toast('意見已更新。')
  }catch(e){if(e.status===409)await conflict(n);else showError(e)}finally{send.disabled=false}
 },'primary stretch')
 send.id='send-reply'
 box.append(el('hr'),field('處理狀態',status),field('回覆',reply),send,
  button('交接這一條',()=>openHandoff([n]),'text','next'))
 return box
}
function editNote(n){
 const {id,rev,state,thread,updated,created,...doc}=n
 resetDraft();S.doc=structuredClone(doc);S.note=null;S.edit={id,rev};S.hidden=false
 render();$('note-text')?.focus()
}
function drawInspector(){
 const panel=$('inspector')
 panel.querySelectorAll('audio').forEach(a=>a.pause())
 const r=current(),n=findNote(S.note)
 inspectorMode()
 panel.replaceChildren()
 if(!S.note&&!S.doc)return
 if(n){
  panel.append(heading('意見詳情',r?tool('plus','新增意見',()=>choose(r.id,{fresh:true})):null),noteView(n))
 }else if(S.doc){
  const d=S.doc
  const center=d.point&&S.tab==='maps'?tool('aim','定位標記',()=>{
   S.zoom=2;S.x=(.5-d.point.u)*2;S.y=(.5-d.point.v)*2;mapPosition();if(S.compact.matches)foldEditor()
  }):null
  panel.append(heading(S.edit?'編輯意見':'新增意見',center))
  if(r&&r.group!=='maps'&&S.tab!=='inbox')panel.append(itemCard(r))
  panel.append(form(d,r))
  const related=activeNotes(d.target.id).filter(n=>n.id!==S.edit?.id)
  if(related.length)panel.append(div('related',el('h3','','相關意見 · '+related.length),...related.slice(0,6).map(n=>notePreview(n))))
 }
 panel.scrollTop=0
}
async function conflict(local){
 const db=await get('/api/notes')
 updateDB(db)
 const latest=findNote(local.id)
 if(!latest)return toast('找不到這條意見，請查看草稿。')
 const info=div('dialog-body',el('p','notice','另一個視窗已更新這條意見，你的輸入仍然保留。'),
  el('h3','','現版意見'),el('p','description',F.noteTitle(latest)),
  el('p','description',latest.thread.at(-1)?.text||''),
  button('重讀現版',()=>{closeSheet();choose(latest.target.id,{note:latest.id,fromList:S.tab==='inbox'})},'primary'))
 if(S.edit)info.append(button('另存為新意見',()=>{closeSheet();S.edit=null;dirty();drawInspector()},'outline'))
 showSheet('需要核對',info)
}
async function saveNote(){
 if(S.uploading)return toast('正在加入圖片，請稍候。')
 if(!S.doc||S.saving)return
 const d=S.doc,edit=S.edit
 if(d.kind==='location'&&!d.point&&!d.media.some(a=>a.pin)){
  if(d.text.trim())d.kind='comment'
  else return toast('請在地圖上標記位置。')
 }
 if(d.kind==='tune'&&!d.values.length)return toast('請選擇要調整的數值。')
 if(d.values.some(v=>!v.label?.trim()||v.after===''||v.after===v.before||v.after==null||typeof v.before==='number'&&!Number.isFinite(v.after)))
  return toast('請填寫不同於原值的建議值。')
 if(!d.text.trim()&&!d.values.length){$('note-text')?.focus();return toast('請先寫下意見。')}
 const b=$('save-note')
 if(b)b.disabled=true
 S.saving=true
 try{
  const payload=edit?{action:'edit',...edit,data:d}:{action:'new',data:d}
  const db=await get('/api/note',payload)
  const id=edit?.id||db.notes[0].id
  updateDB(db)
  if(S.doc===d){clearDraft();choose(d.target.id,{note:id,fromList:S.tab==='inbox'})}
  toast('已儲存 · '+id)
 }catch(e){if(e.status===409&&edit)await conflict(edit);else showError(e)}
 finally{S.saving=false;if(b)b.disabled=false}
}
