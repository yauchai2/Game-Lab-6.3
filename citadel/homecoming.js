'use strict'
// The last letter. Present on the live plaza, using the player's job,
// weapon, dye and the four other rigs. No writes are needed to watch it.
const Homecoming=(()=>{
 let skip=null,age=0,pressed=false
 const photos=[
  '新蜜給了船長。他說，有個小傢伙咬著地圖，在岸邊等了整晚。',
  '收船時，海面忽然亮了。牠像一盞藍色的小燈，帶我們繞過暗礁。',
  '每晚總有一盞菇燈不肯熄。我說，留著吧，有人還在趕路。',
  '驛站撿到一封沒有地址的信。雪融了，才看見信封上小小的紅叉。',
  '給長著兩片嫩葉的你。走丟了，就聽晨鐘。風渡城的門，永遠為你開著。'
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
  letter.open=true
  const entry=letter.querySelector('summary')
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
  node('summary',book,'家書　'+n+' / 5')
  if(profile.completed&16){
   const count=Postroad.layouts.reduce((a,_,i)=>a+Postroad.record(i).count,0)
   textLine(book,Postroad.uniform()?'31 枚郵戳集齊了。小傢伙戴上了郵差帽。':'郵戳 '+count+' / 31　集齊後，給小傢伙一頂郵差帽。')
  }
  Postroad.stops.forEach(([title],i)=>{
   if(!(profile.completed&1<<i))return
   const key='H0'+(i+1),entry=node('section',book)
   icon(entry,key)
   node('b',entry,title)
   textLine(entry,photos[i])
   node('small',entry,db[key].name+'　·　'+db[key].effect)
   const {count,total,missing}=Postroad.record(i)
   const line='郵戳 '+count+' / '+total
   if(!missing.length||pausedJourney)node('span',entry,line+(missing.length?'':'　✓'),'post18Done')
   else{
    const step=missing[0],where=Postroad.layouts[i][step][3]
    const b=button(entry,line+'　·　'+where+'　›',()=>{dialog.close();dialog.remove();postPreview18(i,step)},'post18Go')
    b.ariaLabel='在地圖查看'+Atlas.chapters[i].name+'尚未取得的郵戳，'+where
   }
  })
  if(profile.completed&16){
   const best=(profile.durations18||[]).map(Longway.stamp)
   const log=profile.rounds18?'歸航 '+profile.rounds18+' 次 · 最多送達 '+(profile.marks18||0)+' / 12':'在旅圖打開「章節」，選五境大航路。帶著同一個背包走遍五境。'
   if(profile.returnBest18)textLine(book,'無盡回程 · 最遠 '+profile.returnBest18+' 區')
   node('b',book,'五境大航路')
   textLine(book,log)
   if(profile.rounds18)textLine(book,'逆風郵鯨的信，從來沒有寄失。牠只是繞了一大圈，想再看看大家。')
   best.forEach((t,i)=>{if(t)node('small',book,Dungeons.levels[i]+'　'+t)})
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
 function show(){
  if(skip||!atHome()||!(profile.completed&16)||lab||trial||modal||drag)return
  Town.ensure()
  Town.halt();Pairing.release();freeHand();clearActions()
  modal='homecoming'
  age=0;pressed=pad()
  skip=button(main,'',finish,'lastLetter18')
  skip.ariaLabel='略過結局'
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
  skip.remove();skip=null
  modal=''
  Pairing.release();freeHand();clearActions()
  world3D.snap=world3D.dirty=true
  renderUI();paintField()
 }
 function key(e){
  if(!skip)return false
  if(!e.metaKey&&!e.altKey&&!e.ctrlKey){
   e.preventDefault()
   if(!e.repeat&&['Enter','Space','Escape','NumpadEnter'].includes(e.code))finish()
  }
  return true
 }
 function pose(offset){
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
  const moment=cuts.findLastIndex(t=>t<=age)
  if(skip.dataset.moment!==String(moment)){
   skip.dataset.moment=String(moment)
   skip.lastChild.textContent=lines[moment]
   sound(['gateBell','plip','lettersHome','win'][moment])
  }
  // In portrait the film has two ranks. The horizontal framing preserves
  // everyone's silhouette and the full length of the warrior's axe.
  const w=world3D,t=prefs.motion?age:8,short=narrow
  const scene=short?Math.max(1,innerHeight/(1392*scale)):sceneFit
  const groups=short?[[-1.53,1.92,.26],[1.53,1.92,-.26],[-1.28,-1.5,.16],[1.28,-1.5,-.21]]:
   [[-3.28,1.09,.34],[3.28,1.09,-.43],[-1.72,-.12,.22],[1.72,-.12,-.22]]
  const z=short?92.48:91.52
  const folks=Town.people.slice()
  if(Duet.active()){
   const pos=folks.findIndex(a=>a.role===Duet.role)
   if(pos>0)folks.unshift(folks.splice(pos,1)[0])
  }
  const people=folks.map((p,i)=>{
   const [dx,dz,angle]=groups[i]
   return {...p,...pose([.52,.92,.26,.73][i]),x:100+dx,z:z+dz,angle}
  })
  const approach=smooth(t/6.23),pullback=smooth((t-6.2)/4.2)
  const span=short?22.45:14.75-2.86*approach+1.61*pullback
  const here={x:100,z,offsetZ:short?.9:1.12,mode:'camp',time:elapsed+(prefs.motion?age:0),
   motion:prefs.motion,span:span*scene,hero:pose(0),city:{van:Town.map.d.van,people},homecoming:{t,short}}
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
  label(ctx,lines[moment],0,(short?233:269)+(1-fade)*4,short?16:28,'#fff9df','#123129c0',short?2:4,width)
  ctx.restore()
 }
 return {journal,back,tick,finish,key,courier,visit,near,hit,tap,greeting,get active(){return !!skip}}
})()
