'use strict'
// Remember only observed actions. Damage is still accounted once by hit();
// this log is evidence about the same hits, never a second damage source.
const Chronicle=(()=>{
 const index=new Map([...gearPairs,...skillPairs,...supportPairs,...cutPairs].map(p=>[p.key,p]))
 const product=new Map([...index.values()].filter(p=>p.out&&!p.stance).map(p=>[p.out,p.key]))
 const slot=()=>slotId(job,run.stance)
 const windowFor=rule=>guildBonds.some(b=>b.key===rule.key)
 const condition=rule=>windowFor(rule)?'4 秒內交替施放兩招':rule.effect
 function valid(p){
  const entries=(o,n,ok)=>o==null||typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length<=n&&Object.entries(o).every(ok)
  return entries(p.targets15,15,([k,key])=>{
   const [role,n]=k.split('.')
   return k===role+'.'+n&&Object.hasOwn(guild,role)&&/^[0-2]$/.test(n)&&index.has(key)&&usableRule(index.get(key),role,Number(n),true)
  })&&entries(p.discover15,index.size,([k,a])=>index.has(k)&&a&&[a.parts,a.made,a.used].every(v=>Number.isInteger(v)&&v>=0)&&a.parts<=3&&
    (a.first==null||a.used>0&&Number.isInteger(a.first.c)&&a.first.c>=0&&a.first.c<5&&Number.isInteger(a.first.w)&&a.first.w>0))
 }
 function track(rule){
  if(lab||trial||!Techniques.enabled())return
  profile.targets15??={}
  if(rule&&index.get(rule.key)===rule&&usableRule(rule)){
   profile.targets15[slot()]=rule.key
  }else delete profile.targets15[slot()]
 }
 function resume(){
  if(!Techniques.enabled()||lab||trial||challenge8)return
  const key=profile.targets15?.[slot()]
  if(index.has(key)&&usableRule(index.get(key)))run.tracked=key
 }
 function made(rule){
  if(!Techniques.enabled()||lab||trial||!index.has(rule.key))return
  run.made15??=[]
  if(!run.made15.includes(rule.key))run.made15.push(rule.key)
 }
 function begin(){
  if(!Techniques.enabled()||lab||trial)return
  const t=stageStats.technique,art=hero.steps15.plan,id=handPiece()?.id
  t.gear=id
  if(handPiece()?.recipe16)t.recipe16=handPiece().recipe16
  t.hint=art.tip;t.rank=flourishRank()
  t.item=inventory.find(i=>i.uid===art.from)?.id
  t.matches={};t.brews=0;t.overallExcess=0
  hero.steps15.seen=[...new Set([...owned().flatMap(i=>[i.id,i.extra,i.cut]),...(wave>1?offers:[])].filter(Boolean))]
  t.created=(run.made15||[]).filter(k=>index.has(k))
  delete run.made15
  for(const s of skills){
   if(s.pair)add(s.pair)
   s.built15=[]
   for(const it of inventory){
    if(it.extra&&supports(it,s.i))s.built15.push(pairKey(it.id,it.extra))
   }
   for(const o of s.equipment)if(product.has(o.id))s.built15.push(o.recipe16||product.get(o.id))
   if(product.has(s.i.cut))s.built15.push(product.get(s.i.cut))
   for(const k of s.built15)add(k)
  }
  if(product.has(id))add(t.recipe16||product.get(id))
 }
 function add(key){
  const t=stageStats.technique
  if(!t?.matches||!index.has(key))return
  return t.matches[key]??={count:0,first:null}
 }
 function observe(key){
  const q=add(key)
  if(q){q.count++;q.first??=elapsedFight}
 }
 function cast(s){
  for(const k of new Set(s.built15||[]))observe(k)
  s.firstCast15??=elapsedFight
 }
 function touch(e,s,over){
  const t=stageStats.technique
  if(!t?.matches)return
  t.overallExcess+=Math.max(0,over)
  if(s?.i){s.hits15=(s.hits15||0)+1;s.firstHit15??=elapsedFight}
  if(e?.main&&!e.copy&&!e.gear15&&product.has(t.gear)){
   e.gear15=true;observe(t.recipe16||product.get(t.gear))
  }
 }
 function record(){
  const t=stageStats.technique
  if(!t?.matches||lab||trial)return
  const all=profile.discover15??={}
  const seen=new Set([...hero.steps15.seen,...owned().map(i=>i.id)])
  for(const [key,rule] of index){
   if(!usableRule(rule))continue
   const parts=(seen.has(rule.a)?1:0)|(seen.has(rule.b)?2:0)
   const used=t.matches[key]?.count||0,forged=t.created.includes(key)
   if(!parts&&!used&&!forged)continue
   const page=all[key]??={parts:0,made:0,used:0}
   page.parts|=forged||used?3:parts
   if(forged)page.made++
   if(used){
    page.used+=used
    page.first??={c:journey.chapter,w:wave}
   }
  }
 }
 function note(r,quiet=false){
  const t=r?.technique
  if(!t?.matches)return ''
  const used=Object.entries(t.matches).filter(([k,v])=>v.count&&index.has(k))
  const pair=used.find(([k])=>skillPairs.includes(index.get(k)))
  if(pair)return index.get(pair[0]).name+' · 發動 '+pair[1].count+' 次'
  if(t.targets)return t.name+' · 擊中 '+t.targets+' 名敵人'
  if(t.blocked)return t.name+' · 攔下 '+t.blocked+' 發'
  if(t.rooted)return '棘網 · 定住 '+t.rooted+' 名敵人'
  if(t.form!=='base'&&t.form!=='moon'&&!t.casts&&!quiet)return t.name+' · '+t.hint
  if(t.standardHits&&t.form==='base')return t.name+' · 追擊命中 '+t.standardHits+' 次'
  if(r.gate?.wall)return '引撞 '+r.gate.wall+' 次 · 留下反擊空檔'
  if(t.firstSkill!=null)return '穿林箭 · 三箭齊發'
  const q=r.lines?.find(s=>s.absorbed>0)
  return q?q.name+' · 擋下 '+Math.round(q.absorbed)+' 傷害':''
 }
 function suggestion(){
  const last=run.record?.at(-1),spent=last?.technique
  if(!spent?.matches)return
  const all=profile.discover15||{},set=new Set(owned().map(i=>i.id))
  const ranked=[]
  for(const [key,r] of index){
   if(!usableRule(r)||!all[key]?.parts||all[key].used||!set.has(r.a)&&!set.has(r.b))continue
   const weight=(spent.matches[key]?8:0)+(set.has(r.a)&&set.has(r.b)?3:0)+(windowFor(r)?2:0)
   ranked.push({r,weight})
  }
  return ranked.sort((a,b)=>b.weight-a.weight)[0]?.r
 }
 function pin(where,r){
  const b=button(where,'',()=>{
   const on=profile.targets15?.[slot()]!==r.key
   track(on?r:null);saveGame();sync()
   sound(on?'socket':'drop')
  },'soft')
  function sync(){
   const on=profile.targets15?.[slot()]===r.key
   b.ariaPressed=String(on)
   b.textContent=on?'取消追蹤':'下趟追蹤'
   b.title=on?'取消此武器的下趟線索':'同一武器架式只追蹤一組，合適的自然選物先有一半機會，再次必出'
  }
  sync();return b
 }
 function prompt(where){
  if(!Techniques.enabled()||lab||trial||challenge8)return
  const r=index.get(profile.targets15?.[slot()])||suggestion()
  if(!r)return
  const line=node('div',where,null,'wishTrail')
  const pair=node('span',line)
  for(const id of [r.a,r.b])icon(pair,id).alt=db[id].name
  node('b',line,r.name)
  const btn=pin(line,r)
  node('small',line,db[r.a].name+' ＋ '+db[r.b].name+' · '+condition(r))
  return btn
 }
 function collection(page,again){
  const all=profile.discover15||{}
  const rows=[...index.values()].filter(r=>usableRule(r))
  const held=profile.targets15?.[slot()]
  const known=rows.filter(r=>all[r.key]?.parts)
  node('h3',page,discipline().name+' · 試過 '+known.filter(r=>all[r.key].used).length+' 組')
  Retrace.show(page)
  textLine(page,'只追一組，同架式下趟生效。欠件能放入時，首次一半機會，再次必出。')
  if(!known.length)textLine(page,'帶一件武器或技能去冒險，回來翻開第一頁。')
  const get=r=>all[r.key]||{}
  const missing=r=>[r.a,r.b].filter(id=>!active(id,owned()))
  const rank=r=>held===r.key?-5:get(r).used?2:get(r).made?-2:missing(r).length
  for(const r of known.sort((a,b)=>rank(a)-rank(b))){
   const q=get(r)
   const cell=node('details',page,null,'folio15')
   const head=node('summary',cell)
   const parts=node('span',head)
   for(const id of [r.a,r.b])icon(parts,id).alt=db[id].name
   node('b',head,r.name)
   node('small',head,held===r.key?'追蹤中':q.used?'已用過':q.made?'已合成':'線索')
   const ids=missing(r)
   textLine(cell,db[r.a].name+' ＋ '+db[r.b].name)
   const route=id=>id[0]==='W'?'精英路線':'平穩路線'
   textLine(cell,ids.length?'行前尚欠 '+ids.map(id=>db[id].name).join('、')+' · '+route(ids[0])+'較常見':'兩件齊備，放進背包共邊')
   textLine(cell,condition(r))
   if(q.first)node('small',cell,'第一次用上 · '+Atlas.chapters[q.first.c].name+' 第 '+q.first.w+' 區')
   else if(q.made)node('small',cell,'已合成 · 未記錄實戰觸發')
   if(!challenge8){
    const b=pin(cell,r)
    b.addEventListener('click',()=>again(r.key))
   }
   cell.dataset.recipe=r.key
  }
  const unseen=rows.length-known.length
  if(unseen){
   const strip=node('div',page,null,'undiscovered15')
   strip.ariaLabel='尚未遇見的組合'
   for(const r of rows.filter(r=>!get(r).parts).slice(0,5)){
    const i=icon(strip,r.out||r.a)
    i.alt='';i.title='尚未遇見'
   }
   node('small',strip,'還有 '+unseen+' 組待發現')
  }
 }
 function detail(nodeBox,r){
  const t=r?.technique
  if(!t?.matches)return
  const head=note(r)
  if(head)node('h3',nodeBox,head)
  const area=node('div',nodeBox,null,'evidence15')
  function evidence(iconId,title,summary,detail){
   const q=node('details',area),row=node('summary',q)
   if(iconId&&Object.hasOwn(db,iconId))icon(row,iconId).alt=''
   node('b',row,title);node('small',row,summary)
   textLine(q,detail)
  }
  const chase=r.pursuit
  if(chase?.go&&Object.hasOwn(Scout.patterns,chase.id))
   evidence(chase.id,Pursuit.gearName(chase.id),Retrace.outcome(chase),
    '先拿'+Pursuit.gearName(chase.taken)+' · '+(chase.shots?'飛射或施放 '+chase.shots+' 次 · 命中 '+chase.hits+' 次':'斥候未出招'))
  if(t.rank){
   const extra=t.form!=='base'&&t.form!=='moon'
   const n=extra?t.hits:t.standardHits,first=extra?t.first:t.firstStandard
   const condition=!n?(t.casts?'已出手，未打中':t.hint||'發動普攻'):'首次命中 '+round(first)+' 秒'
   evidence(t.item||t.gear,t.name,(extra?'發動 '+t.casts+' 次 · ':'')+'命中 '+n+' 次',
    condition+' · 實傷 '+Math.round(extra?t.damage:t.standardDamage)+(extra&&t.overkill?' · 其他溢傷 '+Math.round(t.overkill):''))
  }
  for(const [key,q] of Object.entries(t.matches)){
   const rule=index.get(key)
   if(!rule)continue
   const verb=skillPairs.includes(rule)?'發動':gearPairs.includes(rule)?'帶入命中或技能':'施放'
   evidence(rule.out||rule.a,rule.name,q.count?verb+' '+q.count+' 次':'未發動',
    q.count?'首次 '+round(q.first)+' 秒 · 包含在下方來源，沒有另加傷害':condition(rule))
  }
  for(const s of r.lines){
   if(!s.id)continue
   const applied=[s.damage?'傷害 '+Math.round(s.damage):'',s.absorbed?'吸收 '+Math.round(s.absorbed):'',s.healed?'治療 '+Math.round(s.healed):''].filter(Boolean)
   const output=applied.join(' · ')||(s.casts?'尚未記錄命中或回復':'未施放')
   evidence(s.id,s.name,'施放 '+s.casts+' 次'+(s.hits?' · 命中 '+s.hits+' 次':''),output+
    (s.firstHit!=null?' · 首次命中 '+round(s.firstHit)+' 秒':''))
  }
  if(t.overallExcess>0)node('small',area,'溢傷 '+Math.round(t.overallExcess)+'，已從實傷扣除')
  if(t.last)node('small',area,'最後受傷 '+t.last.lost+(t.last.absorbed?' · 護盾擋下 '+t.last.absorbed:'')+
   (t.last.interval!=null?' · 距上次 '+round(t.last.interval)+' 秒':'')+(t.brews?' · 已用補給 '+t.brews+' 件':''))
 }
 return {valid,track,resume,made,begin,observe,cast,touch,record,note,prompt,collection,detail}
})()
