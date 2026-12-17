'use strict'
// This ledger is intentionally local, bounded and independent of character saves.
const FieldNotes=(()=>{
 const key=storageKey+'.field-notes'
 const read=()=>{try{const a=JSON.parse(localStorage.getItem(key));return Array.isArray(a)?a:[]}catch{return []}}
 let rec,last=performance.now(),active=last,stamp='',dirty=false
 function save(){
  if(!rec||!dirty)return
  try{localStorage.setItem(key,JSON.stringify([...read().filter(e=>e?.id!==rec.id).slice(-299),rec]));dirty=false}catch{}
 }
 function mark(kind,data={}){
  if(!rec||FieldTools.playing)return
  rec.events.push({kind,at:Date.now(),...data})
  rec.events=rec.events.slice(-80);dirty=true;save()
 }
 function frame(now){
  if(!document.hasFocus()||document.hidden){last=now;return}
  const dt=Math.max(0,Math.min(1,(now-last)/1000));last=now
  if(trial||FieldTools.playing||lab&&!lab.practice)return
  const mode=lab?.practice?'practice':modal?'menu':home?'town':ended()?'results':phase==='fight'?leg?.active?'fight':'travel':'camp'
  const id=lab?.practice?stamp:home?'town':journey.seed+'-'+wave
  if(id!==stamp||!rec){
   save();stamp=id
   rec={id:Date.now()+'-'+id,started:Date.now(),job,zone:home?0:wave,chapter:journey.chapter,seed:journey.seed,events:[],time:{}}
   dirty=true;save()
  }
  const k=now-active>30000?'idle':mode
  rec.time[k]=(rec.time[k]||0)+dt;dirty=true
  if(now-(rec.flush||0)>5000){rec.flush=now;save()}
 }
 for(const event of ['keydown','pointerdown','pointermove','wheel'])window.addEventListener(event,()=>active=performance.now(),{passive:true})
 window.addEventListener('pagehide',()=>mark('pagehide'))
 document.addEventListener('visibilitychange',()=>mark(document.hidden?'hidden':'visible'))
 function panel(el){
  const d=node('details',el);node('summary',d,'試玩回饋與本機紀錄')
  textLine(d,'只存最近 300 段。切換分頁、閒置與主動離場分開記錄，不會上傳。')
  for(const [q,choices] of [['這趟玩得開心嗎？',['開心','一般','有點累']],['下一趟想試甚麼？',['改招','換職業','新章節','先休息']],['選裝備時看得懂嗎？',['清楚','需要試招','不太明白']]]){
   textLine(d,q);const row=node('div',d,null,'pick8')
   for(const answer of choices)button(row,answer,()=>{mark('answer',{q,answer});row.textContent='已記下「'+answer+'」'},'soft')
  }
  button(d,'下載本機紀錄',()=>{
   save();const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob([JSON.stringify(read(),null,2)],{type:'application/json'}))
   a.download='Wanderers-playtest.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  },'soft')
 }
 return {mark,frame,panel}
})()
