'use strict'
// Second player bindings live apart from the leader's grid and combat keys.
// Menus never forward keyboard text to the field or a guest.
const Pairing=(()=>{
 const receiver=document.documentElement.hasAttribute('data-guest')
 const fast=document.querySelector('meta[name="farbound-guest"]')?.content
 const page=node('dialog',document.body,null,'pair18')
 page.id='together';page.setAttribute('aria-label','雙人同行')
 const local={ArrowLeft:1,ArrowRight:2,ArrowUp:4,ArrowDown:8,Comma:16,Period:32,Slash:64,Numpad1:16,Numpad2:32,Numpad3:64}
 const remote={...local,KeyA:1,KeyD:2,KeyW:4,KeyS:8,KeyJ:16,Space:32,KeyK:64,KeyE:64}
 const held=new Set(),pointers=new Map()
 let fieldTone,guest=false,choice=null,stage=0,stick=0,mouse=0,gamepad=0,pausedButtons=0,wasPad=false
 const guestMode=()=>guest&&page.open
 const padList=()=>{
  try{return Array.from(navigator.getGamepads?.()||[]).filter(p=>p?.connected&&p.mapping==='standard')}
  catch{return []}
 }
 function bits(){
  const map=guest?remote:local
  let v=mouse|stick|gamepad
  for(const code of held)v|=map[code]||0
  for(const value of pointers.values())v|=value
  return v
 }
 function flush(){
  if(guest)Ferry.input(bits())
  else if(!receiver&&Duet.mode==='couch')Duet.read(bits())
 }
 function release(){
  held.clear();pointers.clear();mouse=stick=gamepad=0
  if(guest)Ferry.input(0)
  if(!receiver)Duet.resetKeys()
 }
 function pad(dt){
  if(receiver&&!guest)return false
  if(guest&&guestHUD.hidden&&options.hidden)return true
  if(!guest&&Duet.mode!=='couch'){
   CouchPads.clear();pausedButtons=0
   if(wasPad){gamepad=0;wasPad=false;flush()}
   return false
  }
  const list=padList(),p=guest?list[0]:CouchPads.sample(list)
  if(!p){
   pausedButtons=0
   if(wasPad){wasPad=false;gamepad=0;flush()}
   return false
  }
  const on=i=>p.buttons[i]?.pressed
  const [x=0,y=0]=p.axes
  let v=(x<-.34||on(14)?1:0)|(x>.34||on(15)?2:0)|(y<-.34||on(12)?4:0)|(y>.34||on(13)?8:0)|
   (on(2)?16:0)|(on(0)?32:0)|(on(3)||on(7)?64:0)
  if(!guest){
   // A held strike, roll or ability cannot carry through a pause as a new press.
   if(modal||!Duet.active()){
    pausedButtons=v&112
    if(gamepad){gamepad=0;flush()}
    return false
   }
   pausedButtons&=v;v&=~pausedButtons
  }
  if(v!==gamepad){gamepad=v;flush()}
  wasPad=true
  return guest||!CouchPads.primary
 }
 function key(e,pressed){
  if(!receiver&&!initialized||e.isComposing)return false
  const k=e.code
  if(guest){
   if(guestHUD.hidden&&options.hidden){
    if(remote[k])e.preventDefault()
    return true
   }
   if(remote[k]){
    e.preventDefault()
    if(pressed)held.add(k);else held.delete(k)
    flush()
   }
   if(pressed&&!e.repeat&&/^Digit[1-4]$/.test(k))Ferry.choose(+k[5]-1)
   return true
  }
  if(page.open||receiver)return true
  if(held.has(k)&&!pressed){held.delete(k);flush();return true}
  if(modal||trial||lab||drag||e.metaKey||e.altKey||e.ctrlKey)return false
  if(pressed&&k==='KeyO'&&Duet.canInvite()){
   e.preventDefault();if(!e.repeat)open()
   return true
  }
  if(Duet.mode!=='couch'||!Duet.active()||!local[k]||showingPanel()&&!Duet.offering())return false
  e.preventDefault()
  if(pressed)held.add(k);else held.delete(k)
  flush();return true
 }
 function clear(){
  stage++;release()
  clearInterval(fieldTone);fieldTone=null
  page.classList.remove('watching','seeingMap','tallFeed','watchingEnd')
  page.style.removeProperty('--field-width')
  page.style.removeProperty('--map-ratio')
  page.replaceChildren()
  guest=false
 }
 function close(){
  if(guest||receiver||Duet.mode!=='host')Ferry.close()
  clear();page.close()
  if(receiver){mixSound();Pairing.open();return}
  if(modal==='pair')modal=''
  freeHand();simulation.reset();last=performance.now()
  document.activeElement?.blur()
  renderUI();paintField();mixSound()
 }
 page.oncancel=e=>{e.preventDefault();close()}
 page.oncontextmenu=e=>{if(!e.target.closest('textarea,input'))e.preventDefault()}
 function head(title,fn=close){
  clear()
  const h=node('header',page)
  node('h2',h,title)
  if(!receiver||fn!==close&&fn!==sheet)closeIcon(h,fn)
 }
 function info(text,cls=''){
  return node('p',page,text,cls)
 }
 function btn(parent,id,text,action,cls=''){
  const b=button(parent,text,action,cls)
  b.dataset.pair=id
  return b
 }
 function open(partner){
  if(receiver){
   if(!page.open){connect();page.showModal()}
   return
  }
  if(modal||page.open||!Duet.canInvite()||document.querySelector('dialog[open]'))return
  FieldTools.save()
  modal='pair';freeHand();simulation.reset()
  choice=Duet.mode?Duet.role:jobs.includes(partner)?partner:job==='ranger'?'mage':'ranger'
  sheet();page.showModal()
  page.querySelector('.green')?.focus()
 }
 function retry(msg){
  if(receiver){
   head('同行結束')
   info(msg)
   btn(node('footer',page),'retry','重新加入',connect,'green')
   return
  }
  if(Duet.mode==='host')Duet.stop()
  mixSound()
  if(!page.open){
   if(modal||!Duet.canInvite()){say(msg);return}
   modal='pair';freeHand()
  }
  head('同行結束')
  info(msg)
  info('可用原有進度繼續，或重新邀請隊友。','pairQuiet')
  const ft=node('footer',page)
  btn(ft,'retry','重新連線',sheet)
  btn(ft,'continue','繼續',close,'green')
  if(!page.open)page.showModal()
 }
 function guide(host){
  const g=node('details',page)
  node('summary',g,'操作與分工')
  const lines=host?
   ['1P　WASD 移動　J 攻擊　空白鍵翻滾','2P　方向鍵移動　, 攻擊　. 翻滾　/ 招式','手掣　左搖桿移動　X 攻擊　A 翻滾　Y 招式']:
   ['2P　WASD 移動　J 攻擊　空白鍵翻滾　K 招式','亦可用滑鼠左右鍵攻擊和出招。']
  for(const t of lines)node('p',g,t)
  node('p',g,'按住翻滾鍵向前跑，移動鍵轉向。接連擊中同一目標可合擊，靠近倒下的隊友就能救援。')
  node('p',g,'隊長帶路、選一件放進背包並存檔。2P 在四件中借招，方向鍵挑選、攻擊鍵確認。沒選就跟隨隊長。')
  node('p',g,'留住最近兩招。同招兩次會強化。')
  Borrow.names.forEach((name,k)=>node('p',g,name+'　'+Borrow.hints[k]))
 }
 function sheet(){
  if(!Duet.mode)Ferry.close()
  const current=Duet.mode
  head(current?'旅伴':'雙人同行')
  if(current){
   const h=node('div',page,null,'paired')
   for(const [j,r] of [job,Duet.role].entries()){
    const a=node('span',h)
    a.append(GuildHall.bust(r,76))
    node('b',a,(j+1)+'P　'+guild[r].name)
   }
   if(Borrow.summary())info('借招　'+Borrow.summary(),'pairNote')
   info(current==='host'?'兩部裝置已連線，進度保存在這部主機。':'同屏遊玩中，進度保存在本機。')
   guide(true)
   const ft=node('footer',page)
   btn(ft,'stop','改為單人',()=>{Ferry.close();Duet.stop();close()})
   btn(ft,'resume','繼續',close,'green')
   return
  }
  const choices=node('nav',page,null,'partyFaces')
  choices.ariaLabel='二號玩家職業'
  const preview=info('','pairNote')
  function select(k){
   choice=k
   for(const b of choices.children)b.setAttribute('aria-pressed',String(b.dataset.role===k))
   const s=Duet.styles[k]
   preview.textContent='2P　'+s.name+'　·　'+s.note
  }
  for(const k of jobs){
   const b=button(choices,'',()=>{select(k);sound('tap')})
   b.dataset.role=k;b.ariaLabel=guild[k].name
   b.append(GuildHall.bust(k,84));node('span',b,guild[k].name)
  }
  select(choice)
  info('方向鍵移動　, 攻擊　. 翻滾　/ 招式','pairKeys')
  info('可用同一鍵盤、鍵盤加手掣，或兩個手掣。','pairQuiet')
  guide(true)
  const ft=node('footer',page)
  btn(ft,'connect','兩部裝置',connect)
  btn(ft,'couch','同屏出發',()=>{
   if(Duet.start('couch',choice)){close();sound('win')}
  },'green')
 }
 function connect(){
  if(Ferry.lanURL)return network()
  direct()
 }
 function direct(assist=false){
  Ferry.close();head('兩部裝置',sheet)
  if(!Ferry.supported(false)){info('這個瀏覽器未能直連，請用其他瀏覽器開啟。');return}
  if(receiver)info('請隊長在遊戲按 O，選「兩部裝置」建立邀請。','pairNote')
  else if(fast){
   const link=node('a',page,'隊友專用入口　↗','crewLink')
   link.href=fast;link.target='_blank';link.rel='noopener noreferrer'
   link.title='複製網址給隊友，無需載入整套遊戲'
  }
  const routes=node('div',page,null,'pairRoutes')
  routes.role='group';routes.ariaLabel='連線方式'
  const local=btn(routes,'direct','同一網絡',()=>setRoute(false))
  const help=btn(routes,'assist','網絡協助',()=>setRoute(true))
  const hint=info('','pairNote')
  const advanced=node('details',page)
  node('summary',advanced,'自備 STUN 或 TURN')
  node('p',advanced,'填入後只用指定的伺服器。TURN 只經中繼連線，請使用臨時密碼。')
  const inputs=[]
  for(const [name,type] of [['伺服器網址','text'],['用戶名稱','text'],['臨時密碼','password']]){
   const a=node('input',advanced)
   a.placeholder=name;a.ariaLabel=name;a.type=type;a.autocomplete='off';a.spellcheck=false;a.autocapitalize='none'
   inputs.push(a)
  }
  function setRoute(on){
   assist=on
   status.textContent=''
   local.setAttribute('aria-pressed',String(!on));help.setAttribute('aria-pressed',String(on))
   hint.textContent=on?'瀏覽器會向 Cloudflare 查詢網絡位址，遊戲畫面由隊友直傳。':'同一個 Wi-Fi 可直接連線。連不上時，雙方改選「網絡協助」。'
   advanced.open=false
  }
  info('代碼可能含網絡位址，只和信任的隊友交換。存檔留在主機。','pairQuiet')
  const status=info('','pairStatus');status.role='status'
  setRoute(assist===true)
  function next(host){
   const [raw,username,credential]=inputs.map(a=>a.value.trim())
   const urls=advanced.open?raw.replace(/^(?:stun|turn|turns):/i,m=>m.toLowerCase()):''
   if(advanced.open&&(!/^(?:stun|turn|turns):[^\s@/]{1,210}$/.test(urls))){
    status.textContent='請檢查伺服器網址';inputs[0].focus();return
   }
   if(urls.startsWith('turn')&&(!username||!credential)){
    status.textContent='請填入用戶名稱及臨時密碼';inputs[username?2:1].focus();return
   }
   // An invitation can never pick a server on behalf of its recipient.
   const ice=urls?[urls.startsWith('stun:')?{urls}:{urls,username,credential}]:
    assist?[{urls:'stun:stun.cloudflare.com:3478'}]:[]
   for(const a of inputs)a.value=''
   exchange(host,ice)
  }
  const ft=node('footer',page)
  btn(ft,'join','加入隊友',()=>next(false),receiver?'green':'')
  if(!receiver&&Ferry.supported())btn(ft,'host','邀請 '+guild[choice].name,()=>next(true),'green')
 }
 function network(){
  Ferry.close();head('同一個 Wi-Fi',sheet)
  if(!receiver){
   info('隊友開啟以下網址，再輸入隊長的房號。','pairQuiet')
   const url=fast?new URL(fast,Ferry.lanURL).href:Ferry.lanURL
   const address=info(url,'pairNote')
   address.style.userSelect=address.style.webkitUserSelect='text'
  }else info('向隊長取得 6 位房號。','pairQuiet')
  const join=node('input',page)
  join.inputMode='numeric';join.maxLength=6;join.autocomplete='off';join.ariaLabel=join.placeholder='輸入 6 位房號'
  const invite=receiver&&/^#r(\d{6})$/.exec(location.hash)
  if(invite){
   history.replaceState(null,'',location.pathname+location.search)
   join.value=invite[1]
   page.querySelector('.pairQuiet').textContent='已讀取房號，確認後加入隊伍。'
  }
  const status=info('','pairStatus')
  const ft=node('footer',page)
  function click(host){
   const code=join.value.trim()
   if(!host&&!/^\d{6}$/.test(code)){status.textContent='房號由 6 個數字組成';join.focus();return}
   ft.hidden=join.hidden=true;status.textContent='正在連線…'
   Ferry.room(host,choice,{
    ready(isHost,role){
     if(isHost){
      if(!Duet.start('host',role)){Ferry.close();return retry('未能加入隊伍')}
      close();sound('win')
     }else watch(role)
    },scene,ended:retry
   },code,(val,src)=>{
    status.textContent='房號限時 3 分鐘，只給一位朋友。'
    const alt=page.querySelector('.pairAlt')
    if(alt)alt.hidden=true
    const row=node('div',page,null,'pairInvite')
    if(src){
     page.querySelector('.pairQuiet').textContent='請隊友掃碼，或在以下網址輸入房號。'
     const qr=node('img',row)
     qr.alt='掃碼開啟隊友頁，預填一次性房號';qr.src=src
    }
    const room=node('strong',row,val,'pairRoom')
    room.ariaLabel='房號'
   })
  }
  join.onkeydown=e=>{if(e.code==='Enter'||e.code==='NumpadEnter'){e.preventDefault();click(false)}}
  btn(ft,'roomJoin','加入房間',()=>click(false),receiver?'green':'')
  if(!receiver)btn(ft,'roomNew','建立房間',()=>click(true),'green')
  btn(page,'advanced','其他連線方式',()=>{Ferry.close();direct()},'pairAlt')
 }
 function exchange(host,ice){
  Ferry.close();head(host?'邀請隊友':'加入隊友',()=>{Ferry.close();connect()})
  const id=stage
  const note=info(host?'把邀請碼私下傳給隊友，再貼上對方的回覆碼。':'貼上隊長的邀請碼，建立回覆碼後傳給隊長。','pairNote')
  function box(label,read){
   const a=node('textarea',page,null,'codeBox')
   a.placeholder=label;a.ariaLabel=label;a.readOnly=read;a.maxLength=65536
   a.rows=2;a.spellcheck=false;a.autocapitalize='none';a.autocomplete='off'
   if(read)a.onclick=()=>a.select()
   return a
  }
  const incoming=box(host?'隊友的回覆碼':'隊長的邀請碼',false)
  const outgoing=box(host?'正在建立邀請…':'你的回覆碼',true)
  if(host)page.insertBefore(outgoing,incoming)
  else outgoing.hidden=true
  const status=info('','pairStatus');status.role='status'
  if(!host)guide(false)
  const ft=node('footer',page)
  const copy=btn(ft,'copy',host?'複製邀請碼':'複製回覆碼',async()=>{
   outgoing.select()
   try{
    await navigator.clipboard.writeText(outgoing.value)
    copy.textContent='已複製'
   }catch{status.textContent='已選取代碼，請手動複製'}
  })
  copy.disabled=true;copy.hidden=!host
  let busy=false
  const relay=ice.some(i=>i.urls.startsWith('turn'))
  const hooks={
   current:()=>id===stage,
   waiting(){
    if(id!==stage)return
    status.textContent=relay?'正在等候中繼回應…':ice.length?'仍在連線…　連不上可改用中繼。':'仍在連線…　可改用網絡協助。'
    // A slow attempt can finish until the player explicitly switches.
    // Switching only opens the settings, it never contacts a server.
    if(!ice.length)btn(node('footer',page),'useAssist','改用網絡協助',()=>direct(true))
   },
   ready(isHost,role){
    if(stage!==id){Ferry.close();return}
    if(isHost){
     if(!Duet.start('host',role)){Ferry.close();return retry('請回到城鎮或戰場再邀請')}
     close();sound('win')
    }else watch(role)
   },
   scene,
   ended(msg,early){
    if(!early)return retry(msg)
    if(stage!==id)return
    head(msg,connect)
    const expired=msg.includes('已過期')
    info(expired?'請隊長重新建立邀請，雙方再交換新代碼。':relay?'請確認中繼網址、用戶名稱和臨時密碼。':ice.length?'請確認雙方網絡，或改用自備的 TURN 中繼。':'請雙方改用「網絡協助」，再交換一次新代碼。','pairNote')
    const f=node('footer',page)
    btn(f,'retry','重新連線',connect,ice.length||expired?'green':'')
    if(!ice.length&&!expired)btn(f,'useAssist','網絡協助',()=>direct(true),'green')
   }
  }
  const send=btn(ft,'send',host?'連線':'建立回覆碼',()=>go(false),'green')
  send.disabled=true
  incoming.oninput=()=>{send.disabled=busy||!incoming.value.trim()||host&&!outgoing.value}
  incoming.onkeydown=e=>{
   if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();if(!send.disabled)go(false)}
  }
  async function go(first){
   if(busy||id!==stage)return
   busy=true;send.disabled=true;incoming.disabled=true
   status.textContent=first?'正在準備…':host?'正在連線…':'正在準備回覆…'
   try{
    if(!first&&host){
     await Ferry.accept(incoming.value)
     if(stage===id){
      incoming.value=outgoing.value=''
      incoming.hidden=outgoing.hidden=ft.hidden=true
      note.textContent='已收到回覆，等候隊友加入。'
     }
     return
    }
    const text=first?await Ferry.invite(choice,hooks,ice):await Ferry.answer(incoming.value,hooks,ice)
    if(id!==stage)return
    outgoing.hidden=false;outgoing.value=text;copy.disabled=copy.hidden=false
    if(!host){
     send.hidden=incoming.hidden=true;incoming.value=''
     note.textContent='將回覆碼私下傳給隊長。連上後會自動進場。'
    }else{busy=false;incoming.disabled=false;incoming.oninput();incoming.focus()}
    status.textContent=Ferry.hostOnly&&ice.length?'未取得外網位址，仍可在同一網絡試用。':'代碼 3 分鐘內有效'
   }catch(e){
    if(stage!==id)return
    busy=false;incoming.disabled=false
    if(first||['network','relay','unsupported','server'].includes(e.message)||e.name==='InvalidAccessError'){
     Ferry.close()
     const problems={relay:'未能連上中繼',unsupported:'瀏覽器無法建立連線',server:'請檢查伺服器網址'}
     return hooks.ended(problems[e.message]||'未能取得連線位址',true)
    }
    status.textContent=e.message==='stale'?'這是另一個邀請的回覆，請貼上最新回覆碼。':'代碼不符或已過期，請重新貼上。'
    incoming.oninput();incoming.select()
   }
  }
  if(host)go(true)
  else incoming.focus()
 }
 let notice,options,guestHUD
 function scene(name,offers,index,yes,last=-1){
  if(!guest)return
  const pick=name==='pick',map=name==='map',film=name==='film'
  page.classList.toggle('watchingEnd',film)
  if(name==='town'||name==='play')page.style.setProperty('--field-width',String((offers||836)/1000))
  page.classList.toggle('seeingMap',map)
  page.classList.toggle('tallFeed',map&&index<0)
  if(map){
   page.style.setProperty('--map-ratio',String(Math.abs(index)/1000))
   notice.style.setProperty('--towards',String(yes/1000-.5))
   notice.style.setProperty('--above',String(last/1000-.5))
   notice.classList.toggle('nearCorner',yes<220||yes>790)
  }
  const town=name==='town',game=town&&['吹風','拍手','搖樹','搖鈴','奏樂'][index]
  const [cast,roll,hit]=guestHUD.querySelectorAll('.guestKey')
  cast.hidden=town
  roll.textContent=town?'跑':'閃'
  hit.hidden=town&&!game
  hit.textContent=game||'擊'
  const text={map:map?offers:'',pause:'隊長暫停中',pack:'隊長正在整備',victory:'旅途完成',lose:'這趟旅程結束',pick:'2P 借招　·　選一件，不佔背包'}
  const cue=game&&!matchMedia('(any-pointer: coarse)').matches
  notice.textContent=cue?(wasPad?'X':'J')+'　'+game:text[name]||''
  notice.hidden=!text[name]&&!cue;options.hidden=!pick
  guestHUD.hidden=film||!!text[name]
  if(guestHUD.hidden&&!pick)release()
  if(!pick){options.replaceChildren();return}
  function hint(i){
   notice.textContent=i<0?text.pick:(yes===i?'✓ ':'')+Borrow.describe(offers[i],last)
  }
  hint(index)
  for(let i=0;i<4;i++){
   let b=options.children[i]
   if(!b)b=button(options,'',()=>Ferry.choose(i))
   const k=Borrow.letters(offers[i])
   b.textContent=(i===yes?'✓ ':i+1+'  ')+Borrow.labelFor(offers[i],k===last)
   node('small',b,db[offers[i]].name)
   b.setAttribute('aria-description',Borrow.describe(offers[i],last))
   b.onfocus=()=>hint(i)
   b.onblur=()=>hint(index)
   b.onpointerenter=e=>{if(e.pointerType!=='touch')hint(i)}
   b.onpointerleave=()=>hint(index)
   b.setAttribute('aria-pressed',String(index===i))
  }
 }
 function watch(role){
  clear();guest=true;page.classList.add('watching')
  const video=Ferry.display
  // Continue the local colours under the controls when the actors need
  // a wider shot. A tiny, transient wash avoids a second video decoder.
  const ground=node('canvas',page,null,'fieldTone')
  ground.width=18;ground.height=12;ground.ariaHidden='true'
  const sky=ground.getContext('2d',{alpha:false})
  function tint(){
   if(!sky||document.hidden||page.classList.contains('seeingMap')||!(Ferry.pictures||video.readyState>=2))return
   sky.drawImage(video,0,0,18,12)
  }
  fieldTone=setInterval(tint,208)
  page.append(video)
  video.play?.().catch(()=>{})
  const back=btn(page,'hangup','離開',close,'guestExit')
  back.ariaLabel='結束連線'
  const audio=btn(page,'voice',prefs.audio?'靜音':'開啟聲音',()=>{
   prefs.audio=!prefs.audio
   if(prefs.audio)initSound()
   if(!receiver)saveSettings()
   mixSound()
   audio.textContent=prefs.audio?'靜音':'開啟聲音'
  },'guestExit left')
  audio.ariaLabel='切換遊戲聲音'
  notice=node('p',page,'2P　'+guild[role].name,'guestNotice')
  notice.role='status'
  options=node('nav',page,null,'suggestions');options.hidden=true
  guestHUD=node('div',page,null,'guestHUD')
  const joy=node('div',guestHUD,null,'pairStick')
  let pointer=null
  function move(e){
   if(e.pointerId!==pointer)return
   const box=joy.getBoundingClientRect(),x=(e.clientX-box.x)/box.width-.5,y=(e.clientY-box.y)/box.height-.5
   stick=(x<-.12?1:x>.12?2:0)|(y<-.12?4:y>.12?8:0)
   joy.style.setProperty('--dx',bound(x*120,-48,48)+'%');joy.style.setProperty('--dy',bound(y*120,-48,48)+'%')
   flush()
  }
  joy.onpointerdown=e=>{pointer=e.pointerId;joy.setPointerCapture(pointer);move(e)}
  joy.onpointermove=move
  joy.onlostpointercapture=e=>{
   if(e.pointerId!==pointer)return
   pointer=null;stick=0;joy.removeAttribute('style');flush()
  }
  for(const [n,t] of [[64,'招'],[32,'閃'],[16,'擊']]){
   const b=button(guestHUD,t,null,'guestKey')
   b.type='button'
   b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);pointers.set(e.pointerId,n);flush()}
   b.onlostpointercapture=e=>{pointers.delete(e.pointerId);flush()}
  }
  video.onpointerdown=e=>{
   if(e.pointerType==='touch'||guestHUD.hidden)return
   e.preventDefault();video.play?.().catch(()=>{});video.setPointerCapture(e.pointerId);mouse=e.button===2?64:16;flush()
  }
  video.onlostpointercapture=()=>{mouse=0;flush()}
 }
 // History can restore the DOM even though the transport was explicitly
 // closed. Retire pending callbacks and private codes before caching; on
 // return show the normal reconnect flow, never a frozen guest frame.
 let leftPair=false
 window.addEventListener('pagehide',e=>{
  release()
  leftPair=e.persisted&&(guest||Ferry.online||Ferry.pending||!!page.querySelector('textarea'))
  if(e.persisted)for(const field of page.querySelectorAll('input'))field.value=''
  Ferry.close()
  if(leftPair)clear()
 })
 window.addEventListener('pageshow',e=>{
  if(!e.persisted||!leftPair)return
  leftPair=false
  retry('請重新連線')
 })
 return {open,key,pad,release,get guest(){return guestMode()}}
})()
