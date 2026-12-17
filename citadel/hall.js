'use strict'
// Five portraits and all of the equipment are rendered from the actual rig.
const GuildHall=(()=>{
 const faces=new Map(),tonic=['#ffb05b','#77d3de','#bd9df0','#ffcb6c','#79d2c0']
 const hue=role=>tonic[jobs.indexOf(role)]
 let section=0,role='knight',branch=0,ability=0,readout=null,rotation=2,drift=0,lastFrame=-1,act=null,hold=null,records={}
 const dirs=['E','SE','S','SW','W','NW','N','NE']
 function portrait(k){
  if(faces.has(k))return faces.get(k)
  const f=Knight.frame('A01','S',3,.5,5,false,undefined,k,discipline(k,0).id,0,true)
  const c=document.createElement('canvas')
  c.width=c.height=228
  const w=({mage:182,ranger:157,warrior:156,knight:147,assassin:167})[k]
  const mid=({mage:162,ranger:155,warrior:166,knight:165,assassin:163})[k]
  const shift=({mage:0,ranger:-12,warrior:17,knight:5,assassin:-5})[k]
  const s=f.image.width/512
  c.getContext('2d').drawImage(f.image,(256+shift-w*.5)*s,(mid-w*.5)*s,w*s,w*s,0,0,c.width,c.height)
  faces.set(k,c)
  return c
 }
 function bust(k,size=100){
  const c=document.createElement('canvas')
  c.width=c.height=size*2;c.getContext('2d').drawImage(portrait(k),0,0,c.width,c.height)
  return c
 }
 function badge(c,k,x,y,r){
  c.save()
  dot(c,x,y+3,r+4,r+4,'#3a221ca6');dot(c,x,y,r+4,r+4,'#ffca74')
  dot(c,x,y,r+2,r+2,'#ffefd1');dot(c,x,y,r-1,r-1,hue(k))
  c.beginPath();c.arc(x,y,r-1,0,TAU);c.clip()
  c.drawImage(portrait(k),x-r,y-r+1,2*r,2*r)
  c.restore()
 }
 function readRecords(){
  records={}
  for(const k of jobs){
   records[k]={chapter:lastChapter(k),stance:Voyage.stance(k)}
  }
 }
 function open(k=job){
  if(!atHome()||drag||!jobs.includes(k))return
  section=0;readRecords();select(k,false)
  openModal('guild')
 }
 function select(k,signal=true){
  role=k;branch=records[k]?.stance||0;ability=0;rotation=2;act=null
  drift=0;lastFrame=-1;hold=null
  if(signal){sound('pick');show();if(prefs.motion)play(({knight:'D01',warrior:'A04',mage:'E01',ranger:'E02',assassin:'E08'})[role])}
 }
 function switchBranch(j){
  if(!guild[role].kit[j])return
  section=0;branch=j;records[role].stance=j
  sound('socket');lastFrame=-1;act=null;rotation=2
  fillInfo();play()
 }
 function turn(steps){act=null;rotation=(rotation+steps+8)%8;lastFrame=-1;draw()}
 function play(id='A04'){
  if(act&&act.id===id&&id==='A04')id='D01'
  act={id,time:0};lastFrame=-1
  if(id==='A04'||id==='D01')sound('pick')
  draw()
 }
 function chooseRole(test){
  if(!atHome()||modal!=='guild')return
  leave()
  if(bagOpen)showBag(false)
  moveToRole(role,branch)
  if(test&&Voyage.allow('lab')){
   enterLab()
   run.stance=branch
   resetChoice();renderUI()
   say('試戰不會改動背包或冒險進度')
  }
 }
 function show(){
  const panel=$('guild')
  panel.replaceChildren()
  const left=node('div',panel,null,'litStage')
  const nav=node('nav',left,null,'portraits')
  for(const key of jobs){
   const k=guild[key]
   const b=button(nav,null,()=>select(key))
   b.dataset.role=key
   b.ariaLabel='預覽'+k.name
   b.style.setProperty('--avatar',hue(key))
   b.setAttribute('aria-pressed',key===role)
   b.append(bust(key,74));node('span',b,k.name)
   if(key===job){const mark=node('i',b,'✓');mark.ariaHidden='true'}
  }
  const frame=node('div',left,null,'podium')
  for(const [x,y,r] of [[13,20,27],[88,29,15],[19,9,11],[81,71,19],[9,63,12],[79,19,7]]){
   const el=node('i',frame);el.style.cssText='left:'+x+'%;top:'+y+'%;width:'+r+'px;height:'+r+'px;--delay:-'+(x%5)*.39+'s'
  }
  const c=node('canvas',frame,null,'heroCanvas')
  c.oncontextmenu=()=>turn(1)
  c.width=856;c.height=840;c.ariaLabel='左右拖動人物以轉身，輕觸試招'
  c.onpointerdown=e=>{
   if(e.button!==0)return
   c.setPointerCapture(e.pointerId);hold={id:e.pointerId,x:e.clientX,start:rotation,moved:false}
  }
  c.onpointermove=e=>{
   if(hold?.id!==e.pointerId)return
   const n=Math.round(8*(e.clientX-hold.x)/c.getBoundingClientRect().width)
   if(n!==0)hold.moved=true
   const j=(hold.start+n+80)%8
   if(j!==rotation)turn(j-rotation)
  }
  c.onpointerup=e=>{
   if(hold?.id===e.pointerId&&!hold.moved)play()
   hold=null
  }
  c.onpointercancel=()=>hold=null
  for(const d of [-1,1]){
   const b=button(frame,d<0?'‹':'›',()=>turn(d),'pivot')
   b.ariaLabel=d<0?'向左轉':'向右轉'
  }
  const peek=button(frame,'試招',()=>play(),'tryMotion')
  peek.title='點一下角色試招，左右拖動可轉身'
  const camera=button(frame,'照相館',()=>StarStudio.open(role,branch),'tryMotion captureHero')
  camera.title='旋轉角色、檢視動作及儲存全身圖'
  readout=node('div',panel,null,'member')
  fillInfo();draw()
 }
 function fillInfo(){
  const root=$('guild'),k=guild[role],kit=k.kit[branch],s=records[role]
  const pack=Voyage.layout(role,branch)
  root.style.setProperty('--accent',k.color);root.style.setProperty('--back',hue(role))
  root.style.setProperty('--spark',k.glow)
  const area=readout
  area.replaceChildren()
  const h=node('header',area)
  const text=node('div',h)
  node('p',text,k.title,'eyebrow')
  const title=node('h2',text,k.name)
  node('span',title,'♥ '+k.life,'heartTag').title='基礎生命'
  closeIcon(h,leave)
  const trait=node('p',area,null,'giftText')
  node('strong',trait,k.trait+'　');trait.append(k.talent)
  const switcher=node('div',area,null,'careerSwitch')
  switcher.setAttribute('role','group')
  switcher.ariaLabel='查看職業資料'
  for(const [n,label] of ['武器','技能','奧義'].entries()){
   const b=button(switcher,label,()=>{
    if(section===n)return
    section=n;sound('pick');fillInfo()
    readout.querySelector('.careerSwitch button[aria-pressed=true]').focus({preventScroll:true})
   })
   b.setAttribute('aria-pressed',section===n)
  }
  const rail=node('div',area,null,'rail')
  rail.hidden=section!==0
  for(const t of k.kit){
   const b=button(rail,null,()=>switchBranch(t.n))
   b.ariaLabel='選用'+t.name
   b.setAttribute('aria-pressed',t.n===branch)
   icon(b,t.items[0]);node('span',b,t.name)
  }
  const info=node('div',area,null,'armText')
  info.hidden=section!==0;info.textContent=kit.desc
  const spells=node('div',area,null,'emblems')
  spells.hidden=section!==1
  for(const [j,id] of k.signature.entries()){
   const b=button(spells,null,()=>{ability=j;sound('pick');fillInfo();play(['E01','E02','E08'][j])})
   b.setAttribute('aria-pressed',j===ability)
   b.ariaLabel='查看'+db[id].name
   icon(b,id);node('span',b,db[id].name)
  }
  const detail=node('p',area,classAbilities[k.signature[ability]][4],'spellInfo')
  detail.hidden=section!==1;detail.setAttribute('aria-live','polite')
  if(section===2){
   const feat=button(area,null,()=>{play('E08');sound('cast')},'finisher')
   glyph(feat,'skills');node('b',feat,k.finisher);node('span',feat,'試招')
   node('p',area,k.technique,'spellInfo')
  }
  const prof=node('div',area,null,'continuity')
  const name=Atlas.chapters[s.chapter]?.name||'花溪遺跡'
  node('span',prof,name+' · 旅裝 '+pack.length+' 件')
  const copy=db[kit.items[0]].name
  node('span',prof,copy).title='可在背包替換同系裝備。各職業與章節的冒險進度分開保留。'
  const ft=node('footer',area)
  if(Voyage.ready('lab'))button(ft,'試裝工坊',()=>chooseRole(true),'testKit')
  const apply=button(ft,role===job&&branch===run.stance?'返回主城':'選用'+k.name,()=>chooseRole(false),'green')
  apply.insertAdjacentHTML('beforeend',symbol('next'))
 }
 function draw(dt=0){
  if(modal!=='guild')return
  const canvas=$('guild').querySelector('.heroCanvas')
  if(!canvas)return
  if(!act&&prefs.motion)drift=(drift+dt*11.6)%24
  if(act){
   act.time+=dt*14.2
   if(act.time>=model.moves[act.id].n)act=null
  }
  const id=act?.id||'A01',t=act?.time??drift,dir=resolveDir(id,dirs[rotation])
  const key=id+dir+role+branch+Math.floor(t*3)
  if(key===lastFrame&&dt>0)return
  lastFrame=key
  const f=Knight.frame(id,dir,Math.floor(t),t%1,5,false,undefined,role,guild[role].kit[branch].id,branch===0?.015:.15)
  const c=canvas.getContext('2d'),W=canvas.width,H=canvas.height
  c.clearRect(0,0,W,H)
  const zoom=(act&&['A04','D01','E08'].includes(id))?1-.117*Math.sin(Math.PI*act.time/model.moves[id].n):1
  const k=H*({knight:1.384,warrior:1.43,mage:1.354,ranger:1.334,assassin:1.428})[role]/512*zoom
  const x=W*.5+f.ox*k,y=H*.847+(f.oy-f.rise)*k
  const intensity=bound(1-f.rise/200,.22,1)
  c.save();c.globalAlpha=intensity
  dot(c,W*.5,H*.854,187*intensity,21*intensity,'#32192a25')
  const b=c.createRadialGradient(0,0,0,0,0,1)
  b.addColorStop(0,'#4522214a');b.addColorStop(1,'#45222100')
  c.translate(W*.5,H*.854);c.scale(159,24);dot(c,0,0,1,1,b)
  c.restore()
  c.drawImage(f.image,x-256*k,y-352*k,k*512,k*512)
 }
 function keydown(e){
  const code=e.code
  if(!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','Space','Enter','KeyY','Digit1','Digit2','Digit3'].includes(code))return
  if(e.target?.tagName==='BUTTON'&&['Space','Enter'].includes(code)&&e.target.matches(':focus-visible'))return
  e.preventDefault();if(e.repeat)return
  if(code==='KeyY')leave()
  if(code==='Enter')chooseRole(false)
  if(code==='Space')play()
  if(code.startsWith('Digit'))switchBranch(+code.slice(-1)-1)
  if(code==='ArrowDown'||code==='ArrowUp')turn(code==='ArrowDown'?1:-1)
  if(code==='ArrowLeft'||code==='ArrowRight')select(jobs[(jobs.indexOf(role)+(code==='ArrowLeft'?4:1))%5])
 }
 return {portrait,bust,badge,open,show,draw,keydown}
})()
