'use strict'
// The last letter. Present on the live plaza, using the player's job,
// weapon, dye and the four other rigs. No writes are needed to watch it.
const Homecoming=(()=>{
 let skip=null,age=0,pressed=false,holiday=false
 const picnicLines=['今天，沒有急件。','碟子裡藏著海，橘子裡藏著太陽。','這回換我們把麵包送給你。','慢慢吃，小郵差。']
 const photos=[
  '新蜜給了船長。他說，有個小傢伙咬著地圖，在岸邊等了整晚。',
  '收船時，海面忽然亮了。牠像一盞藍色的小燈，帶我們繞過暗礁。',
  '每晚總有一盞菇燈不肯熄。我說，留著吧，有人還在趕路。',
  '驛站撿到一封沒有地址的信。雪融了，才看見信封上小小的紅叉。',
  '給長著兩片嫩葉的你。走丟了，就聽晨鐘。風渡城的門，永遠為你開著。'
 ]
 // Each note belongs to a specific real clearing. A dash is a quiet zone.
 // The player's existing postmarks are the only source of truth.
 const notes=[
  [null,'你引來的第一隻蜂，停在我的鼻子上。','蜂箱底下那封信，終於能送去海邊了。',null],
  ['孩子在船頭畫了一雙眼睛，讓小船認路。','退潮後，我們撿回一袋會唱歌的貝殼。',null,'今晚亮起的第一道光，從森林借來的。','船底擦過珊瑚，珍珠一顆也沒少。','最後一條纜繩解開了。你看，大家都在岸上。'],
  ['你點的那盞燈，照亮了我回家的鞋印。','小菇燈一直跟著你亮到溪邊。','花粉沾滿藥箱，明早會有蝴蝶來敲門。','傘底下不再怕黑，倒是多了兩個小房客。',null,'三盞亮在一起，剛好照見雪山的方向。','老樹開花了。我給你留了一顆種子。','把這盞燈帶走吧，山上天黑得早。'],
  ['第一壺茶煮好了，給清晨上路的人。','冰面映著爐火，遠看像兩個太陽。','雪裡有一條亮著的路。孩子們都看到了。','隔著冰牆，我也聞到麵包香。',null,'村子裡每一戶的煙囪都醒了。','雪還沒停，窗邊倒先開了一朵小花。','我把信貼在爐邊烘乾。紅叉下面，畫著兩片葉子。'],
  ['鐘聲傳得好遠，連雲下的風車都轉了。','山谷回了兩聲。有一聲聽起來像你。','雲上的花田也有蜜蜂。牠們認得你的味道。','今天換我早起，替你敲第一聲鐘。','小船把信送過了雲海，船底卻是乾的。','我數到第三盞燈，就看見了城門。','雷聲停了一下，剛好聽見你敲的鐘。','淋濕的柴也點著了，多謝你護住火種。','第一響給出發的人，第二響給等候的人。','最後一響給你。小郵差，該回家吃飯了。']
 ]
 const lines=['信上沒有地址。','只有一個小小的紅叉。','是我們的家。','歡迎回來。']
 const cuts=[0,2.45,4.96,7.39,10.4]
 const smooth=x=>{x=bound(x,0,1);return x*x*(3-2*x)}
 // Keep one stationary landmark next to the gate. Use the same point for
 // the model, touch target and action key. The fountain stays unobstructed.
 const courier={x:104.235,z:88.73}
 let greeted=-Infinity,watching=false
 function available(){
  return atHome()&&atCamp()&&!modal&&!drag&&!showingPanel()&&!lab&&!trial
 }
 function visit(){
  if(!available())return
  Town.halt()
  greeted=elapsed;watching=false
  if(!profile.completed){
   sound('letter180')
   say('地圖上的紅叉，指向城門外的花溪。')
   return
  }
  sound('leaf')
  Lodge.open()
  const letter=document.querySelector('dialog.inn8 .letters18')
  if(!letter)return
  const dialog=letter.closest('dialog')
  dialog.classList.add('mailVisit')
  dialog.querySelector('h2').lastChild.textContent='家書'
  letter.open=true
  const entry=letter.querySelector('.postTabs [aria-pressed=true]')||letter.querySelector('summary')
  entry.focus({preventScroll:true})
  letter.parentElement.scrollTop=0
 }
 function near(){
  return available()&&Math.hypot(Town.where.x-courier.x,Town.where.z-courier.z)<1.19
 }
 function hit(p,hover=false){
  if(hover)watching=false
  const aim=p&&available()?p:null
  const prop=TownLife.hit(aim,hover),toy=Courtyard.hit(aim,hover)||prop
  if(!p||!available())return
  const a=world3D.project(courier.x,courier.z,.59)
  const dx=(a.x-p.x)/world3D.units,dy=(a.y-p.y)/world3D.units
  if(dx*dx+dy*dy>=(touchMode()?.75:.66)**2)return toy
  if(hover)watching=true
  const mail=profile.completed
  return {title:Postroad.uniform()?'小郵差':'地圖史萊姆',label:mail?'讀家書':'看看地圖',run:visit}
 }
 function tap(pos){
  const command=hit(pos.screen)
  if(command)command.run()
  else Town.tap(pos)
 }
 function greeting(){
  if(!prefs.motion)return 0
  const t=(elapsed-greeted)/.58
  return t>=0&&t<1?Math.sin(t*Math.PI)*.76:watching?.15:0
 }
 function journal(page,dialog){
  if(!profile.completed)return
  const n=Postroad.stops.filter((s,i)=>profile.completed&1<<i).length
  const book=node('details',page,null,'letters18')
  book.id='mailbook18'
  const chapters=Postroad.layouts.map((_,i)=>i).filter(i=>profile.completed&1<<i)
  const stats=Postroad.layouts.map((_,i)=>Postroad.record(i))
  const count=stats.reduce((v,r)=>v+r.count,0),total=stats.reduce((v,r)=>v+r.total,0)
  node('summary',book,'家書　'+n+' / 5')
  const tabs=node('div',book,null,'postTabs')
  const sheets=[]
  const initial=chapters.find(i=>stats[i].missing.length)??chapters.at(-1)
  const select=i=>{
   for(const s of sheets){
    s.tab.setAttribute('aria-pressed',String(s.i===i))
    s.sheet.hidden=s.i!==i
   }
  }
  for(const i of chapters){
   const tab=button(tabs,'',()=>{select(i);sound('leaf')})
   tab.ariaLabel=Atlas.chapters[i].name+'　郵戳 '+stats[i].count+' / '+stats[i].total
   const art=Seals.badge(tab,i,true)
   art.removeAttribute('title');art.setAttribute('aria-hidden','true')
   node('span',tab,Longway.names[i])
   const sheet=node('section',book)
   sheets.push({i,sheet,tab})
   sheet.ariaLabel=Atlas.chapters[i].name
   const {missing}=stats[i],key='H0'+(i+1)
   const head=node('div',sheet,null,'postHead')
   node('strong',head,Postroad.stops[i][0])
   node('span',head,'郵戳 '+stats[i].count+' / '+stats[i].total)
   textLine(sheet,photos[i])
   const marks=node('div',sheet,null,'postMarks')
   const reply=node('div',sheet,null,'postReply')
   reply.setAttribute('aria-live','polite')
   const turn=step=>{
    for(const b of marks.children)b.setAttribute('aria-pressed',String(+b.dataset.stop===step))
    const [kind,,,title]=Postroad.layouts[i][step]
    const got=!missing.includes(step)
    const target=Postroad.routeTo(i,step)
    reply.replaceChildren()
    node('b',reply,title)
    if(got){
     textLine(reply,notes[i][step])
    }else{
     textLine(reply,Postroad.directions[kind]+'，然後清場。')
     if(pausedJourney)node('small',reply,'現有行程結束後，可從這裡選路補寄。')
     else{
      const b=button(reply,(target.short?'短途':'主線')+' · 第 '+target.wave+' 區　›',()=>{
       if(pausedJourney||!atHome())return
       dialog.close();dialog.remove()
       postPreview18(i,step)
      },'post18Go green')
      b.ariaLabel='在旅圖查看'+Atlas.chapters[i].name+'的'+title+'，'+b.textContent
     }
    }
   }
   const road=Postroad.layouts[i]
   for(const [step,[kind,,,title]] of road.entries()){
    if(kind===5)continue
    const got=!missing.includes(step)
    const b=button(marks,'',()=>{turn(step);sound(got?'letter18'+kind:'tap')})
    b.dataset.stop=step
    b.classList.toggle('sent',got)
    b.title=b.ariaLabel='第 '+(step+1)+' 區 · '+title+(got?'，已送達':'，尚未送達')
    const badge=Seals.badge(b,kind,got)
    badge.removeAttribute('title');badge.setAttribute('aria-hidden','true')
    node('span',b,String(step+1))
   }
   turn(missing[0]??+marks.firstChild.dataset.stop)
   const keepsake=node('details',sheet,null,'mailGift')
   const summary=node('summary',keepsake)
   icon(summary,key)
   node('span',summary,db[key].name+'　·　信物')
   textLine(keepsake,db[key].effect)
  }
  select(initial)
  const island=Picnic.next()
  if(!Lodge.isolated()&&(Picnic.ready()||island)){
   const letter=node('details',book,null,'mailGift lunchNote18')
   node('summary',letter,Picnic.ready()?'小郵差的假日':'野餐邀請')
   if(island){
    textLine(letter,'給小郵差的'+island.title+'，放在'+island.clue)
    const go=button(letter,TownSurvey.districts[island.pic].name+'　›',()=>{
     if(!atHome()||modal||drag||!letter.isConnected)return
     dialog.close();dialog.remove()
     openModal('atlas',island.pic)
    },'lunchGo18 green')
    go.ariaLabel='在風渡城地圖查看'+TownSurvey.districts[island.pic].name
   }else{
    textLine(letter,Postroad.uniform()?'他們特地為你的帽子留了一個位子。':'有人在鈴花樹下為你留了一個位子。')
    button(letter,'一起野餐',()=>{dialog.close();dialog.remove();show(true)},'lunchGo18 green').id='picnic18'
   }
  }
  if(profile.completed&16){
   textLine(book,Postroad.uniform()?'郵戳齊了。小傢伙戴上了郵差帽。':'郵戳 '+count+' / '+total+'　集齊後，小傢伙會戴上郵差帽。','postTotal')
   const best=Longway.stamp(profile.durations18?.[Dungeons.level()])
   const log=profile.rounds18?'最多送達 '+(profile.marks18||0)+' / 12':'在旅圖按「冒險」，選五境大航路。帶著同一個背包走遍五境。'
   const end=node('details',book,null,'mailGift')
   node('summary',end,'五境大航路'+(profile.rounds18?'　·　歸航 '+profile.rounds18+' 次':''))
   textLine(end,log)
   textLine(end,'沿途送信，下一區會收到回信。翻滾碰信可用一次，兩人共用。')
   if(profile.returnBest18)textLine(end,'無盡回程 · 最遠 '+profile.returnBest18+' 區')
   if(profile.rounds18)textLine(end,'逆風郵鯨的信，從來沒有寄失。牠只是繞了一大圈，想再看看大家。')
   if(best)node('small',end,'最快回航　'+best)
   button(book,'重看結局',()=>{dialog.close();dialog.remove();show()},'teal').id='replay18'
  }
 }
 function back(){
  // Going home to use a first-clear keepsake should lead to the same
  // destination as continuing straight from the result. Replays keep their
  // selection and a suspended journey always retains its own route.
  const first=phase==='victory'&&report?.first18&&report.home18===journey.chapter
  const next=journey.chapter+1
  if(first&&next<Atlas.chapters.length&&!(profile.completed&1<<next)){
   prefs.selectedChapter=next
   saveSettings()
  }
  const finale=first&&report.home18===4
  Town.back(true)
  if(!atHome())return
  if(profile.lastLetter18){
   delete profile.lastLetter18
   saveGame()
   show()
  }else if(finale)show()
 }
 function pad(){
  try{return Array.from(navigator.getGamepads?.()||[]).some(p=>p&&[0,1,9].some(i=>p.buttons[i]?.pressed))}
  catch{return false}
 }
 function show(lunch=false){
  if(skip||!atHome()||(lunch?!Picnic.ready():!(profile.completed&16))||lab||trial||modal||drag)return
  holiday=lunch
  Town.ensure()
  Town.halt();Pairing.release();freeHand();clearActions()
  modal='homecoming';mixSound()
  age=0;pressed=pad()
  skip=button(main,'',finish,'lastLetter18')
  skip.ariaLabel=holiday?'結束野餐':'略過結局'
  node('span',skip,'略過  ›')
  node('span',skip,'','visuallyHidden18').setAttribute('aria-live','polite')
  main.dataset.homecoming=''
  skip.focus({preventScroll:true})
  world3D.snap=true
  tick(0)
 }
 function finish(){
  if(!skip)return
  delete main.dataset.homecoming
  skip.remove();skip=null;holiday=false
  modal=''
  Pairing.release();freeHand();clearActions()
  world3D.snap=world3D.dirty=true
  renderUI();paintField();mixSound()
 }
 function key(e){
  if(!skip)return false
  if(!e.metaKey&&!e.altKey&&!e.ctrlKey){
   e.preventDefault()
   if(!e.repeat&&['Enter','Space','Escape','NumpadEnter'].includes(e.code))finish()
  }
  return true
 }
 // With reduced motion the same three poses cut on the subtitle changes.
 // Neither branch advances saves or the active combat rig.
 function lunchTime(){
  return prefs.motion?age:age<cuts[2]?3.4:age<cuts[3]?5.091:7.88
 }
 function share(offset){
  const t=lunchTime(),wait=(at,duration)=>smooth((t-at)/duration)
  const beat=(at,length)=>Math.sin(Math.PI*bound((t-at)/length,0,1))
  if(!offset)return {
   offer:.57+.43*wait(4.67,.421)-wait(5.24,.593),
   tuck:beat(4.34,.59),
   lean:wait(4.57,.48)-wait(5.71,.644),
   glance:.72*(1-wait(1.28,1.31))-.31*beat(4.43,1.763),
   nod:.11+beat(5.542,1.127)*.65+.38*beat(7.68,1.214)
  }
  // One friend notices each exchange. A reply never hides the next handoff.
  const look=offset===.52?beat(.68,1.47):offset===.92?beat(2.72,1.63):offset===.26?beat(4.7,1.65):beat(7.38,1.982)
  const side=offset===.52||offset===.26?1:-1
  return {glance:(.21+.67*look)*side,nod:.47*look,smile:offset===.73?beat(7.63,.835):0}
 }
 function pose(offset){
  if(holiday){
   const t=(lunchTime()+offset)%(model.moves.A01.n/20)
   return {id:'A01',dir:'S',t,index:Math.floor(t*20),time:t,leisure:share(offset)}
  }
  const q=prefs.motion?age:0
  const t=q-6.67-offset
  const cheer=t>=0&&t<model.moves.A08.n/20
  const id=cheer?'A08':'A01',s=cheer?t:(q+offset)%(model.moves.A01.n/20)
  return {id,t:s,index:Math.floor(s*20),time:s,dir:resolveDir(id,'S')}
 }
 function tick(dt){
  if(!skip)return
  const next=pad()
  if(next&&!pressed||age+dt>=cuts.at(-1)){finish();return}
  pressed=next
  age+=dt
  const moment=cuts.findLastIndex(t=>t<=age),words=holiday?picnicLines:lines
  if(skip.dataset.moment!==String(moment)){
   skip.dataset.moment=String(moment)
   skip.lastChild.textContent=words[moment]
   sound((holiday?['leaf','orange','oven','plip']:['gateBell','plip','lettersHome','win'])[moment])
  }
  // In portrait the film has two ranks. The horizontal framing preserves
  // everyone's silhouette and the full length of the warrior's axe.
  const w=world3D,t=prefs.motion?age:8,short=narrow
  const scene=short?Math.max(1,innerHeight/(1392*scale)):sceneFit
  const groups=holiday?(short?[[-2.31,1.28,.61],[2.31,1.28,-.61],[-1.42,-1.45,.24],[1.42,-1.45,-.25]]:
   [[-2.682,.21,.67],[2.74,.27,-.56],[-1.628,-.56,.29],[1.628,-.56,-.29]]):short?[[-1.53,1.92,.26],[1.53,1.92,-.26],[-1.28,-1.5,.16],[1.28,-1.5,-.21]]:
   [[-3.28,1.09,.34],[3.28,1.09,-.43],[-1.72,-.12,.22],[1.72,-.12,-.22]]
  const x=holiday?100.64:100
  const z=holiday?(short?114.91:114.64):(short?92.48:91.52)
  const folks=Town.people.slice()
  if(Duet.active()){
   const pos=folks.findIndex(a=>a.role===Duet.role)
   if(pos>0)folks.unshift(folks.splice(pos,1)[0])
  }
  const people=folks.map((p,i)=>{
   const [dx,dz,angle]=groups[i]
   return {...p,...pose([.52,.92,.26,.73][i]),x:x+dx,z:z+dz,angle}
  })
  const approach=smooth(t/6.23),pullback=smooth((t-6.2)/4.2)
  const span=short?(holiday?25.24:22.45):14.75-2.86*approach+1.61*pullback
  const here={x,z,offsetZ:short?.9:1.12,mode:'camp',time:elapsed+(prefs.motion?age:0),
   motion:prefs.motion,span:span*scene,hero:pose(0),city:{van:Town.map.d.van,people},homecoming:holiday?null:{t,short}}
  w.frameAt(here,dt);w.render()
  ctx.clearRect(0,0,1200,676)
  ctx.save()
  ctx.translate(600,338);ctx.scale(1/scene,1/scene)
  const fade=prefs.motion?Math.min(smooth((age-cuts[moment])/.32),smooth((cuts[moment+1]-age)/.32)):1
  const f=ctx.createLinearGradient(0,141,0,338)
  f.addColorStop(0,'#0d242400');f.addColorStop(1,'#052527d1')
  ctx.fillStyle=f;ctx.fillRect(-600*scene,141,1200*scene,338*scene-141)
  ctx.globalAlpha=fade
  const width=short?276:880
  label(ctx,words[moment],0,(short?233:269)+(1-fade)*4,short?16:28,'#fff9df','#123129c0',short?2:4,width)
  ctx.restore()
 }
 return {note:(c,i)=>notes[c]?.[i],journal,back,tick,finish,key,courier,visit,near,hit,tap,greeting,get active(){return !!skip},get picnicTime(){return holiday?lunchTime():-1}}
})()
