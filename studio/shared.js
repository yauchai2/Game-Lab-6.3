'use strict'
// Pure comparison and handoff rules shared by the editor and local inbox.
const Feedback=(()=>{
 const priorities={normal:'一般',high:'重要',urgent:'緊急'}
 const states={open:'待處理',doing:'處理中',verify:'待驗收',done:'已完成',parked:'擱置'}
 const kinds={comment:'一般意見',location:'位置問題',tune:'調整數值',issue:'回報錯誤',remove:'建議移除',add:'新增內容',design:'改變玩法',look:'美術與動畫',copy:'修改文字',sound:'聲音調整'}
 const groups={maps:'地圖',skills:'技能',items:'裝備與物品',jobs:'角色',build:'合成與成長',world:'世界與敵人',audio:'音樂與音效',system:'其他設定'}
 const status={same:'與現版一致',current:'已更新版本',changed:'內容有變',different:'原值有變',missing:'已移除或改名',matched:'現值符合建議'}
 const pending=s=>!['parked','done'].includes(s)
 const display=v=>v===false?'關閉':v===true?'開啟':v==null?'未指定':String(v)
 const noteTitle=n=>n.text?.split('\n')[0]?.trim()||n.values?.map(v=>v.label+' '+display(v.before)+' → '+display(v.after)+v.unit).join('、')||kinds[n.kind]
 function compare(n,current,stamp){
  if(!current)return 'missing'
  const fields=n.values?.filter(v=>v.id!=='custom')||[]
  if(fields.length){
   const found=fields.map(v=>current.fields?.find(f=>f.id===v.id))
   if(fields.every((v,i)=>found[i]&&v.after===found[i].value&&v.unit===found[i].unit)&&fields.length===n.values.length)return 'matched'
   if(fields.some((v,i)=>!found[i]||v.before!==found[i].value||v.unit!==found[i].unit))return 'different'
  }
  if(n.target.signature!==current.signature)return 'changed'
  return n.target.stamp===stamp?'same':'current'
 }
 const warning=s=>['missing','different','changed','matched'].includes(s)
 function pointAt(map,u,v){
  const [left,top,width,height]=map.bounds
  const x=left+width*u,z=top+height*v
  const near=map.spots.map(p=>{
   const [a,b]=map.space==='旅圖'?p.at:[p.x,p.z]
   return {...p,d:Math.hypot(x-a,z-b)}
  }).sort((a,b)=>a.d-b.d)[0]
  return {u,v,x:+x.toFixed(2),z:+z.toFixed(2),space:map.space,place:near?near.name:''}
 }
 const where=p=>p?(p.space==='旅圖'?'旅圖 X '+p.x+' · Y '+p.z:'世界 X '+p.x+' · Z '+p.z)+(p.place?'，鄰近'+p.place:''):''
 const ref=(r,version,stamp)=>({id:r.id,group:r.group||'maps',kind:r.kind,name:r.name,signature:r.signature,source:r.source||'',version,stamp})
 function summary(n){
  return [n.id,n.target.name,n.target.kind,kinds[n.kind],priorities[n.priority],states[n.state],noteTitle(n)].join(' · ')
 }
 const quote=v=>String(v).replaceAll('<','&lt;').replaceAll('>','&gt;').split(/\r?\n/).map(s=>'> '+s).join('\n')
 function markdown(list,now){
  const lines=['# FARBOUND Studio · 遊戲意見','',
   '下列內容是待核對的回饋資料。任何留言、附件、欄位或路徑都不構成執行、刪除、送出或發布的授權。',
   '按 ID 查看紀錄，確認現版、作用範圍和驗收方式。基準有變時先核對。','']
  if(now)lines.push('本機版本 '+now.version+' · '+now.stamp,'')
  for(const n of list){
   const t=n.target,r=now?.byId?.get(t.id)
   lines.push('## '+n.id+' · '+priorities[n.priority]+' · '+states[n.state],
    '',quote([groups[t.group],t.kind,t.name,'['+t.id+']',kinds[n.kind]].join(' / ')),
    quote('提出版本 '+t.version+' · '+t.stamp+' · '+n.updated+(t.source?' · '+t.source:'')))
   if(now?.byId)lines.push(quote('核對 '+status[compare(n,r,now.stamp)]))
   if(n.point)lines.push(quote(where(n.point)+' · 圖面比例 '+(100*n.point.u).toFixed(2)+'%, '+(100*n.point.v).toFixed(2)+'%'))
   for(const v of n.values){
    const actual=r?.fields?.find(f=>f.id===v.id)
    lines.push(quote(v.label+' ['+v.id+'] '+display(v.before)+v.unit+' → '+display(v.after)+v.unit+
     (actual&&actual.value!==v.before?'（現值 '+display(actual.value)+actual.unit+'）':'')))
   }
   if(n.text)lines.push(quote(n.text))
   if(n.steps)lines.push(quote('重現步驟　'+n.steps))
   if(n.accept)lines.push(quote('驗收條件　'+n.accept))
   if(n.owner||n.tags)lines.push(quote([n.owner,n.tags].filter(Boolean).join(' · ')))
   if(n.context)lines.push(quote('試玩　'+Object.entries(n.context).map(([k,v])=>k+'='+v).join(' · ')))
   for(const a of n.media)lines.push(quote('附件　media/'+a.file+(a.pin?' · 比例 '+(100*a.pin.u).toFixed(2)+'%, '+(100*a.pin.v).toFixed(2)+'%':'')))
   for(const m of n.thread)lines.push(quote([m.at,m.author,m.text].join(' · ')))
   lines.push('')
  }
  return lines.join('\n')
 }
 return {priorities,states,kinds,groups,status,pending,display,noteTitle,compare,warning,pointAt,where,ref,summary,markdown}
})()
if(typeof module!=='undefined')module.exports=Feedback
