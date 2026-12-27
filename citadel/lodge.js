'use strict'
const Lodge=(()=>{
 function lock(j){
  if(bought||phase!=='shop'||modal||drag||marketRoll>=1)return
  if(Pursuit.lock(j))return
  run.lock=j===run.lock?null:j
  for(const s of historyStack)s.run.lock=run.lock
  saveGame();sound('pick');renderUI()
 }
 function adjacent(i,other){
  for(let y=0;y<rows;y++)for(let x=0;x<columns;x++){
   const pos={...i,x,y}
   if(fits(pos,i)&&edge(pos,other))return pos
  }
 }
 function inspect(box,i){
  if(i!==storeItem||modal||lab||phase!=='shop')return
  const row=node('div',box,null,'pick8')
  const labels=wave>3?['流派','換招','補強','奇遇']:['備戰','換招','配搭','奇遇']
  node('b',row,labels[offer])
  if(!marketRoll)button(row,run.lock===offer?'取消鎖定':'鎖定這件再換批',()=>lock(offer),'soft').id='lock8'
  if(isCut(i)){
   const host=Adventure8.host(i.id)
   if(host){
    const b=button(row,'鑲入'+nameOf(host)+' · 可重選',()=>{if(!drag&&storeItem===i)socketGem(i,host)},'teal')
    b.id='quickSocket';b.title=cuts[i.id][2]
   }
  }
  const p=Adventure8.pair(i.id)
  if(p&&Voyage.ready('cuts')){
   const mate=p.a===i.id?p.b:p.a
   textLine(box,db[mate].name+' ＋ '+db[i.id].name+' → '+p.name,'craftText')
   demoButton(row,box,p.out)
   const other=inventory.find(o=>o.id===mate&&!o.extra)
   const near=other&&adjacent(i,other)
   if(near&&materials.M01>=2){
    button(row,'連接並合成 · 魔晶砂 2',()=>{
     if(drag||!buyAllowed()||!fits(near,i)||!inside(other)||!edge(near,other)||materials.M01<2)return
     const same=storeItem
     const pending={tab:4,rule:p,items:[near,other],fee:['M01',2]}
     Paper.craft(pending,()=>{
      if(same!==storeItem||!inside(other)||!edge(near,other)||materials.M01<2||!commitPlacement(i,near))return
      const e=findCrafts(4).find(e=>e.rule===p&&!e.reason&&e.items.includes(i)&&e.items.includes(other))
      if(e)performCraft(e)
     })
    },'teal').id='pair8'
   }
  }
  if(!isCut(i)&&!vacancy(i)&&stash.includes(null)){
   for(const old of inventory){
    if(old.mate||old.cut||skill(old)||old===handPiece())continue
    const pos=vacancy(i,inventory.filter(v=>v!==old))
    if(!pos)continue
    button(row,'暫存'+nameOf(old)+'並換入',()=>{
     if(drag||!buyAllowed()||!inside(old)||!stash.includes(null)||!fits(pos,null,inventory.filter(v=>v!==old)))return
     checkpoint();pay();detach(old);stash[stash.indexOf(null)]=old
     Object.assign(i,pos);inventory.push(i);finishPlacement(i,true,-1)
    },'teal')
    break
   }
  }
  if(!isCut(i)&&!vacancy(i)){
   button(row,hero.hp<hero.max?'改領整備補給':'改領下區護盾',()=>{
    if(!buyAllowed())return
    checkpoint();pay();run.spareWard=hero.hp>=hero.max;gainHealth(Math.ceil(hero.max*.3));prepareLife()
    resetChoice();changed();say(run.spareWard?'下一區獲得護盾':'整備補給 · 回復 30% 生命')
   })
  }
 }
 function rehearse(proposal=null){
  const trialKit=atHome()&&proposal?.trialBag
  const rehearsal=atHome()&&proposal?.rehearsal18&&Voyage.ready('cuts')&&!Duet.active()
  if(!prep()||lab||trial||modal||drag||home&&!trialKit&&!rehearsal)return
  lab={practice:true,bagOpen,real:snapshot(),history:historyStack,bench:{},tab:'G',sample:-1,held:null,summary:null,original:hero.hp}
  resetField();historyStack=[];run=structuredClone(run);delete run.encounter
  wave=1;hero.hp=hero.max;run.wounds=0;stash=Array(slots).fill(null)
  inventory=structuredClone(trialKit||inventory).filter(i=>i.id[0]!=='C')
  if(trialKit){
   run.flourish=1;run.order=[]
   lab.fitting=true;lab.preview15=proposal.aim
   nextId=Math.max(nextId,...inventory.map(q=>q.uid+1))
   hero.hp=hero.max=maxLife()
  }
  if(rehearsal){
   lab.rehearsal18=true;Resonance.borrow()
   hero.hp=hero.max=maxLife()
  }
  start();remaining=0;mobs=[];landings=[];hazards=[];coins=[]
  const near=skills.some(s=>s.i.id==='G05')?[1.4,-.59]:[2,-1]
  const group=rehearsal?[[1.35,-.64],[3,-1.55],[.3,2.5],[-1.8,.6],[.5,-2.75]]:[near,[3,-2],[4,-3]]
  for(const [dx,dy] of group){
   const p=walkmap.push(hero.x/METRE+dx,hero.y/METRE+dy)
   const m=mob(2,p.x*METRE,p.z*METRE)
   m.stun=1e6;m.hp=m.max=1e8;m.practice=true;mobs.push(m)
  }
  practiceSupport()
  say(rehearsal?'主攻命中三次 · '+Resonance.current()[0]:trialKit?'試裝 · 首區後的招式 · 不耗補給':skills.some(s=>s.i.id==='G08')?'自由試招 · 保留可治療的生命，返回後還原':'自由試招 · 不耗補給，返回後還原')
 }
 // Only in the disposable rehearsal. Wounded allies and shield contacts
 // still go through the normal skill and damage checks.
 function practiceSupport(){
  if(!lab?.practice)return
  for(const s of skills){
   if(s.i.id==='G08'&&s.cd<=0&&!s.mine&&lab.mended!==s.casts){
    if(!canHeal(s))hero.hp=Math.max(1,hero.max-s.v)
    lab.mended=s.casts
   }
   if(s.i.id!=='G07'||hero.shieldFrom!==s||hero.shield<12||hero.guard>s.t-1.26||lab.blocked===s.casts)continue
   const dummy=mobs.find(m=>m.practice&&m.hp>0)
   if(!dummy)continue
   lab.blocked=s.casts
   const room=lab
   missile({x:dummy.x,y:dummy.y-38},hero,'#c5f4ff','G10',()=>{
    if(lab===room&&hero.shieldFrom===s&&hero.shield>=12)attackPlayer(dummy,10)
   })
  }
 }
 function practiceUI(){
  let b=$('endPractice')
  if(!b){b=button(main,'結束試招',exitLab,'green');b.id='endPractice'}
  b.hidden=!lab?.practice||!!lab.tide||!!modal
  b.textContent=lab?.fitting?'返回收藏':lab?.rehearsal18?'返回流派':'結束試招'
 }
 function revisit(row){
  if(!bought||lab||trial||modal||home)return
  button(row,'自由試招',rehearse,'teal').id='try8'
  if(historyStack.some(s=>!s.bought))button(row,'重新選擇',()=>{
   if(drag||modal||!bought)return
   const n=historyStack.findLastIndex(s=>!s.bought)
   if(n<0)return
   applySnapshot(historyStack[n]);historyStack.length=n;saveGame()
   if(window.TrailUI)TrailUI.reopen()
   else renderUI()
  },'soft').id='back8'
 }
 function recap(box){
  if(lab||trial||home)return
  const row=node('div',box,null,'camp8')
  if(Adventure8.routes()){
   Adventure8.names[journey.chapter].forEach((name,j)=>{
    const b=button(row,name+' · '+(j?'精英／武器':'普通／寶石'),()=>Adventure8.select(j),'route8')
    b.setAttribute('aria-pressed',String((run.fork||0)===j))
   })
  }
  Road.camp(row)
  if(bought)revisit(row)
  else if(wave===2&&profile.clears===1&&support({id:offers[2]})){
   button(row,'看看'+db[offers[2]].name+'怎樣改招',()=>{chooseShop(2);renderUI()},'teal')
  }else if(wave===3&&offers.some(id=>cuts[id])){
   const j=offers.findIndex(id=>cuts[id])
   button(row,'改招 · '+cuts[offers[j]][0],()=>{chooseShop(j);renderUI()},'teal').id='show8'
  }
 }
 function cards(row){
  if(report.converted){row.replaceChildren();node('b',row,'重複收藏已換成 '+report.converted+' 琥珀');return}
  if(!report.options||report.claimed)return
  if(report.options.length===1&&!report.repeat[0])return
  const group=node('div',row,null,'prizes8')
  for(const [j,p] of report.options.entries()){
   const cell=node('div',group),b=button(cell,'',()=>Adventure8.claim(j),'soft')
   icon(b,p.id);node('b',b,Foundry.title(p));node('small',b,Foundry.lines(p))
   const old=profile.vault?.find(o=>o.key!==p.key&&o.id===p.id)
   if(old)node('small',cell,'已有 '+Foundry.title(old)+' · '+Foundry.lines(old))
   if(report.repeat[j])button(cell,'改換 '+p.rank+' 琥珀',()=>Adventure8.claim(j,true),'teal')
  }
  node('small',row,'永久收藏選一件，直接離開會保留第一件。')
 }
 function chart(bar,n,size){
  const misses=profile.pity?.[n+'.'+size]||0
  const rate=Math.round(({4:25,6:35,8:40,10:50,12:65})[size]+misses*20)
  if(profile.completed&1<<n){
   const kind=size===4?'單件':size===6?'二選一':'三選一'
   const note=node('small',bar,misses>=2?'下次通關有收藏 · '+kind:'收藏 '+rate+'% · '+kind)
   note.title='同章同長度連續兩次沒有收藏，下次通關必得。收藏可能重複。'
  }
  if(size!==12)return
  const s=node('select',bar);s.ariaLabel='遠征收藏方向'
  for(const [v,t] of [['','不限收藏'],['W','武器'],['A','防具'],['R','飾品'],['G','技能'],['S','輔助'],['T','質變']])s.add(new Option(t,v,false,v===profile.focus8))
  s.onchange=()=>{profile.focus8=s.value;saveGame()}
 }
 function recent(){
  try{return JSON.parse(localStorage.getItem(storageKey+'.journal')||'[]')}catch{return []}
 }
 function record(win){
  if(lab||trial)return
  const list=recent()
  FieldNotes.mark(win?"cleared":"defeat",{taken:stageStats.taken,choice:bought,cuts:inventory.map(o=>o.cut).filter(Boolean),offers:[...offers],movement:run.stance})
  Road.record(win);Chronicle.record();score(win);Retrace.remember()
  const entry={v:9,school:Schools.at(),job,stance:run.stance,seed:journey.seed,c:journey.chapter,w:wave,win,
   ...(run.tide19?{tide19:true,retries19:run.tide19.retries||0}:{}),...(run.tour18?{tour18:true,origin18:run.tour18.origin}:{}),played15:Chronicle.note(stageStats,true),total:Math.round(run.seconds+(win?0:elapsedFight)),seconds:Math.round(elapsedFight),taken:stageStats.taken,
   casts:skills.reduce((n,s)=>n+s.casts,0),cuts:inventory.filter(i=>!i.socket19).map(i=>i.cut).filter(Boolean),
   parries:stageStats.parries,combos:stageStats.combos,kills:stageStats.kills,
   chosen:bought,crafts:run.crafts,returns:run.returns||0,route:journey.route}
  profile.discovered8=[...new Set([...(profile.discovered8||[]),...entry.cuts])].filter(id=>cuts[id])
  try{localStorage.setItem(storageKey+'.journal',JSON.stringify([entry,...list].slice(0,80)))}catch{}
 }
 const tales=['花田又有蜜蜂了。蜂農把新蜜送來旅館。','採珠船剛剛靠岸，船長正在碼頭等你。','蕈農帶來了會發光的菌傘，替旅館照亮夜路。','驛站的雪鴞飛回城了，腳上綁著遠方的信。','五座鐘聲在海風中交會，新的遠征航道已經開通。']
 function travelCode(i){
  if(!i?.route||i.w>i.route.size||i.tour18&&!Number.isInteger(i.origin18))return null
  const {mode,variant}=i.route,level=Dungeons.level()
  const value=[i.tide19?'T19':i.tour18?'F18':'W9',i.tour18?i.origin18:i.c,i.job,i.stance,i.seed,mode,level,variant,i.school??i.stance].join('-')
  return voyageCode(value)?.[0]
 }
 function invitation(page,list){
  const code=node('input',page)
  code.placeholder=code.ariaLabel='旅程碼'
  code.autocapitalize='none';code.autocomplete='off';code.spellcheck=false;code.maxLength=64
  code.value=list.map(travelCode).find(Boolean)||''
  code.onclick=()=>code.select()
  const summary=node('p',page,null,'road18')
  const msg=node('small',page)
  msg.setAttribute('role','status')
  const fallback=node('input',page)
  fallback.readOnly=true;fallback.hidden=true;fallback.ariaLabel='挑戰連結'
  const read=()=>voyageCode(code.value.trim())
  function refresh(){
   msg.textContent=summary.textContent=''
   fallback.hidden=true
   const m=read()
   if(!m)return
   const [,c,k,s,seed,mode,,,school]=m
   const tour=m[0].startsWith('F18-')
   const path=m[0].startsWith('T19-')?'大潮遠征 · 馱燈巨蟹':tour?Longway.order(+c,+seed).map(i=>Longway.names[i]).join(' → '):
    Atlas.chapters[c].name+' · '+Dungeons.modes[mode]
   node('b',summary,path)
   node('small',summary,(tour?'大航路 · ':'')+guild[k].name+' · '+Schools.list[k][school??s][0])
  }
  code.oninput=refresh;refresh()
  function address(m){
   const share=new URL(location.href)
   share.search='';share.hash='';share.username='';share.password=''
   share.searchParams.set('challenge',m[0])
   return share
  }
  const invalid=()=>{msg.textContent='請檢查旅程碼，從 W9、F18 或 T19 開始。';code.focus()}
  async function copy(link){
   const m=read()
   if(!m)return invalid()
   const value=link?address(m).href:m[0]
   fallback.hidden=true
   try{
    await navigator.clipboard.writeText(value)
    msg.textContent='已複製'+(link?'挑戰連結':'旅程碼')
   }catch{
    const field=link?fallback:code
    field.hidden=false;field.value=value;field.focus();field.select()
    msg.textContent='請用系統複製選取的'+(link?'連結':'旅程碼')
   }
  }
  button(page,'複製旅程碼',()=>copy(false),'soft')
  if(['http:','https:'].includes(location.protocol))button(page,'複製挑戰連結',()=>copy(true),'teal')
  const go=button(page,'用此路線啟程',()=>{
   const m=read()
   if(!m)return invalid()
   const [,c,,,,mode]=m,done=profile.completed
   // Going to a challenge is navigation. Keep the current camp intact first.
   if(!saveOK){msg.textContent='請先備份旅程，避免丟失目前的進度。';return}
   if(+c&&!(done&1<<(+c-1))||+mode===1&&!(done&1<<c)||+mode===2&&!(done&16)){
    msg.textContent='尚未解鎖這條路線。';return
   }
   const link=address(m)
   if(rookieSlot)link.searchParams.set('slot','rookie')
   location.assign(link.href)
  },'green')
  code.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)go.click()}
 }
 function open(){
  if(!atHome()||modal||document.querySelector('dialog.inn8'))return
  const d=node('dialog',document.body,null,'inn8')
  d.onclose=()=>d.remove()
  d.onkeydown=e=>e.stopPropagation()
  const head=node('header',d)
  heading(head,'house','旅人小屋')
  if(atHome()&&!lab&&!trial&&(profile.completed&4)&&!Duet.active())
   button(head,'潮音試招',()=>{d.close();TideRoom.menu()},'teal').id='tryHarbour'
  button(head,'×',()=>d.close(),'soft').ariaLabel='關閉'
  const list=recent(),tab=node('nav',d),page=node('article',d)
  function show(index){
   page.replaceChildren()
   Array.from(tab.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(index===i)))
   if(!index){
    Homecoming.journal(page,d)
    Village.panel(page,()=>{show(0);page.querySelector('.village11').open=true})
    const book=profile.mastery9||{}
    const foundPaths=Object.values(book).filter(s=>s.zones).length
    node('h3',page,'流派圖鑑　'+foundPaths+' / 25')
    const paths=node('details',page)
    node('summary',paths,'查看五職業的發現')
    for(const k of Object.keys(Schools.list)){
     node('b',paths,guild[k].name)
     for(const [n,[name,copy]] of Schools.list[k].entries()){
      const m=book[k+'-'+n]
      textLine(paths,name+' · '+(m?m.zones+' 區　'+m.clears+' 趟':'未嘗試')+'　'+copy)
     }
    }
    button(page,'選擇出發流派',()=>{d.close();d.remove();Road.menu()},'teal')
    node('h3',page,'從五境帶回的紀念品')
    const grid=node('div',page,null,'souvenirs8')
    commissions.forEach(([, ,gift],c)=>{
     const got=!!(prefs.crowns&1<<c)
     const b=button(grid,got?gift:'？',()=>{profile.display8=c;saveGame();show(0);sound('path')},'soft')
     b.disabled=!got;b.setAttribute('aria-pressed',String(got&&profile.display8===c))
    })
    textLine(page,tales[profile.display8]||'完成章節後挑一件紀念品，聽聽旅伴的消息。')
    const story={knight:'他把盾面最深的刮痕留下，記住替隊友擋下的第一箭。',warrior:'巨斧今天沒有上戰場。她劈了一整車柴，給旅館煮湯。',ranger:'箭筒裡藏著一張手繪地圖，標記沿途每一個鳥巢。',mage:'屋頂的小燈徹夜不熄。她把第一次成功的火球封在燈裡。',assassin:'窗邊多了一束鮮花。沒有人看見她何時來過。'}
    node('h3',page,guild[job].name+'的旅裝')
    if(profile.completed)textLine(page,story[job])
    else textLine(page,'每完成一章，解鎖一種旅裝染色。')
    const dyes=node('div',page,null,'pick8')
    ;['原色','夕照','海藍','苔綠','藤紫','朝金'].forEach((name,j)=>{
     if(j&&!(profile.completed&1<<(j-1)))return
     const b=button(dyes,name,()=>{profile.thread8??={};profile.thread8[job]=j;saveGame();show(0)},'soft')
     b.setAttribute('aria-pressed',String((profile.thread8?.[job]||0)===j))
    })
    node('h3',page,'旅伴的發現')
    const found=[...new Set([...(profile.discovered8||[]),...list.flatMap(i=>i.cuts)])]
    if(!found.length)textLine(page,'把質變寶石鑲進裝備或招式，通過戰區後在這裏回顧。')
    for(const id of found)if(cuts[id]){const r=node('div',page,null,'pick8');icon(r,id);node('b',r,cuts[id][0]);textLine(r,cuts[id][2])
     button(r,profile.pinned8===id?'取消追蹤':'下趟追蹤',()=>{
      profile.pinned8=profile.pinned8===id?null:id;saveGame();show(0)
     },'soft')}
   }else if(index===1){
    FieldNotes.panel(page)
    if(!list.length)textLine(page,'完成第一區後，這裏會記下你的旅程。')
    for(const s of list.slice(0,20)){
     const r=node('div',page,null,'entry8')
     node('b',r,Atlas.chapters[s.c].name+' · '+s.w+' 區　'+guild[s.job].name+' · '+(Schools.list[s.job]?.[s.school]?.[0]||''))
     if(s.played15)node('small',r,s.played15)
     else if(s.parries||s.combos)node('small',r,s.parries?'精準格擋 '+s.parries+' 次':'連攜 '+s.combos+' 次')
     node('small',r,s.seconds+' 秒　施法 '+s.casts+' 次　承傷 '+Math.round(s.taken)+'　'+(s.chosen?db[s.chosen]?.name||'':''))
    }
   }else if(index===3){
    Chronicle.collection(page,key=>{
     const y=page.scrollTop
     show(3)
     const link=[...page.querySelectorAll('details')].find(d=>d.dataset.recipe===key)
     if(link){link.open=true;link.querySelector('button')?.focus({preventScroll:true})}
     page.scrollTop=y
    })
   }else{
    textLine(page,'固定路線、武器與流派。挑戰獨立存檔，使用基礎旅裝。')
    invitation(page,list)
   }
  }
  ;['收藏','戰記','同路挑戰',...(Techniques.enabled()?['配方']:[])].forEach((t,j)=>button(tab,t,()=>show(j)))
  show(0);d.showModal()
 }
 function challenge(m){
  const [,c,k,s,value,mode,,variant]=m
  job=k;profile=blankSky();profile.clears=2;profile.completed=(1<<Number(c))-1
  if(m[8]!=null)profile.schools9={[k]:+m[8]}
  if(+mode===2)profile.completed=31
  profile.routes={[c]:Dungeons.restore(+c,{mode:+mode,variant:+variant})}
  Voyage.set(k,+s);prefs.selectedChapter=+c
  home=false;pausedJourney=null;nextSeed=+value;reset(false,+s)
  run.seed=Number(value)>>>0;run.challenge15=m[0]
  if(m[0].startsWith('T19-'))run.tide19=Tide.fresh()
  syncWorld()
  if((bridge16||echo16)&&Retrace.resume())return
  start()
  say('同路挑戰 · 基礎旅裝 · 獨立存檔')
 }
 // Same problem, separate scorecard. Stored only under the challenge
 // suffix. A normal trip can never write a score or spend its progress.
 function isolated(){
  return challenge8&&run?.challenge15===challenge8[0]&&journey.seed===+challenge8[4]&&!lab&&!trial
 }
 function exitChallenge(){
  if(!challenge8)return
  const target=new URL(location.href)
  target.searchParams.delete('challenge');target.searchParams.delete('bridge');target.searchParams.delete('echo')
  location.assign(target.href)
 }
 function best(){
  if(!isolated())return null
  try{
   const q=JSON.parse(localStorage.getItem(storageKey+'.score15'))
   if(q&&Number.isInteger(q.zone)&&q.zone>=0&&q.zone<=Dungeons.size()&&Number.isFinite(q.seconds)&&q.seconds>=0&&
      (!Longway.shared()||Number.isInteger(q.marks)&&q.marks>=0&&q.marks<=q.zone))return q
  }catch{}
  return null
 }
 function score(win){
  if(!isolated()||run.tide19?.retries)return
  const old=best(),zone=win?wave:wave-1,seconds=Math.round(run.seconds+(win?0:elapsedFight))
  const marks=Longway.shared()?Math.min(zone,run.postCount18||0):0
  const previous=Longway.shared()?old?.marks:0
  if(!zone||old&&(old.zone>zone||old.zone===zone&&(previous>marks||previous===marks&&old.seconds<=seconds)))return
  try{localStorage.setItem(storageKey+'.score15',JSON.stringify({zone,seconds,...(Longway.shared()?{marks}:{})}))}catch{}
 }
 let nextSeed=null
 function seed(){
  const s=nextSeed;nextSeed=null
  return s??Math.floor(Math.random()*2147483647)
 }
 return {challenge,travelCode,isolated,exitChallenge,best,seed,open,lock,cards,inspect,chart,recap,revisit,practiceUI,practiceSupport,rehearse,record}
})()

// A route choice changes the guide's waypoint, never the walkable mesh.
// The two paths join before the sealed room. A side quest temporarily overrides the guide.
const Crossroads=(()=>{
 function prepare(){
  if(!Adventure8.routes())return
  const start=toMetres(hero),path=walkmap.way.path(start.x,start.z)
  if(path.length<5)return
  const mid=path[Math.min(path.length-2,Math.floor(path.length*.28))]
  const dx=mid.x-start.x,dz=mid.z-start.z,len=Math.hypot(dx,dz)
  if(!len)return
  const lanes=[]
  for(const sign of [-1,1]){
   const point=walkmap.push(mid.x+sign*dz*2.3/len,mid.z-sign*dx*2.3/len)
   const d=walkmap.way.length(point.x,point.z)
   lanes.push(d<0||d>walkmap.way.length(mid.x,mid.z)+5?mid:point)
  }
  const enc=Adventure8.state()
  leg.post8=lanes[enc?.path||0]
  // If the two markers would merge in a narrow pass the player's menu
  // selection stands. Nothing in the fork changes the walkable grid.
  if(!enc?.route15||enc.signed15||Math.hypot(lanes[0].x-lanes[1].x,lanes[0].z-lanes[1].z)<3.6)return
  if(lanes.some(q=>Math.hypot(q.x-start.x,q.z-start.z)<3.2||Math.hypot(q.x-destination().x,q.z-destination().z)<destination().r*.76))return
  leg.options15=lanes
  leg.forkBorn=elapsed
 }
 function cross(p){
  if(!leg.options15||!leg.post8||leg.active||currentDetour())return
  const j=leg.options15.findIndex(q=>Math.hypot(p.x-q.x,p.z-q.z)<1.33)
  if(j<0)return
  const a=Adventure8.state()
  if(!a)return
  a.path=j;a.signed15=true
  delete leg.options15;delete leg.post8
  sound('path')
  if(prefs.motion)sparkle(hero.x,hero.y-23,j?'#ffd161':'#90ffda',8)
 }
 function markers(){
  if(!island?.posts15)return
  const on=phase==='fight'&&!leg.active&&!currentDetour()&&leg.options15&&leg.post8
  for(const [j,token] of island.posts15.entries()){
   const q=on&&leg.options15[j]
   if(token.hidden!==!q){token.hidden=!q;world3D.dirty=true}
   if(!q||!token.matrix||token.ref15===q)continue
   const size=j?.60:.58
   token.ref15=q;token.x=q.x;token.z=q.z;token.y=terrain.height(q.x,q.z);token.unwrapped=leg.forkBorn
   token.matrix.copy(Sculpt.transform(q.x,token.y,q.z,0)).scale(new THREE.Vector3(size,size,size))
   world3D.dirty=true
  }
 }
 function guide(){
  const q=leg.post8
  if(!q||leg.active)return walkmap.way
  const p=toMetres(hero)
  if(Math.hypot(q.x-p.x,q.z-p.z)<(leg.options15?1.25:1.8)||walkmap.way.length(p.x,p.z)<walkmap.way.length(q.x,q.z)-1.2){
   delete leg.options15;delete leg.post8;return walkmap.way
  }
  if(walkmap.guide8?.q!==q){
   const way=walkmap.field();way.find(q.x,q.z);walkmap.guide8={q,way}
  }
  return walkmap.guide8.way
 }
 function draw(){
  if(!leg.post8||leg.active||phase!=='fight'||currentDetour())return
  if(leg.options15){
   ctx.save()
   ctx.globalAlpha=prefs.motion?bound((elapsed-leg.forkBorn)*2,0,1):1
   const h=toMetres(hero)
   leg.options15.forEach((q,j)=>{
    const p=world3D.project(q.x,q.z,j?2.84:1.87)
    if(!p||p.y<12||p.y>618)return
    const near=Math.hypot(q.x-h.x,q.z-h.z)<3.7
    const hue=j?'#ffe099':'#b9ffed'
    label(ctx,j?'精英 · 武器':'平路 · 寶石',p.x,Math.max(p.y,57)+(prefs.motion?Math.sin(elapsed*3)*2:0),near?19:16,hue,'#392916',4)
    for(let t=1;t<5;t++){
     const f=1-t*.64/Math.max(Math.hypot(q.x-leg.start.x,q.z-leg.start.z),4)
     const a=world3D.project(leg.start.x+(q.x-leg.start.x)*f+.09*(t%2?1:-1),leg.start.z+(q.z-leg.start.z)*f,.06)
     if(a)dot(ctx,a.x,a.y,4,2.65,hue)
    }
   })
   ctx.restore()
   return
  }
  const p=world3D.project(leg.post8.x,leg.post8.z,.74)
  if(!p||p.x<64||p.x>1136||p.y<85||p.y>590)return
  const n=Adventure8.state()?.path||0
  ctx.save()
  label(ctx,'◆',p.x,p.y+(prefs.motion?Math.sin(elapsed*4)*4:0),20,n?'#ffbd57':'#8dffd5','#3f351b',3)
  label(ctx,Adventure8.names[journey.chapter][n],p.x,p.y-26,17,'#fff4d9','#3a2b25',4)
  ctx.restore()
 }
 return {prepare,guide,draw,cross,markers}
})()
