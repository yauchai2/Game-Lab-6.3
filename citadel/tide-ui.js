'use strict'
const TidePanel=window.TidePanel=(()=>{
 let root,board,stats,fieldButtons=[],last,config={},open=false,restoreFocus=null
 const active=()=>TideRoom.active()
 const showing=()=>open||!!active()?.ui
 const command=(parent,label,click,cls='')=>{
  const el=button(parent,label,click,cls)
  el.type='button'
  return el
 }
 function view(){
  if(root)return
  root=node('section',document.body,null,'tide19')
  root.id='tideTrial';root.hidden=true
  root.setAttribute('aria-label','潮音試招')
 }
 function clear(){
  if(root){root.replaceChildren();root.hidden=true}
  root?.classList.remove('complete','still')
  open=false;board=null;fieldButtons=[];stats=null
  document.body.classList.remove('inTideTrial','tideDialog')
 }
 function quit(){
  const back=restoreFocus
  clear();TideRoom.close()
  if(window.skillLab)window.skillLab.resume()
  back?.focus?.({preventScroll:true});restoreFocus=null
 }
 function icon(parent,id){
  if(!images[id])return
  const a=node('img',parent)
  a.alt='';a.src=images[id].src
 }
 function choose(parent,options,selected,onchange,role){
  const list=node('div',parent,null,'tideChoice')
  list.role='group';list.ariaLabel=role
  for(const [v,name] of options){
   const b=command(list,name,()=>onchange(v))
   b.setAttribute('aria-pressed',v===selected)
  }
  return list
 }
 function menu(options={}){
  if(trial||lab&&!active()||drag||!window.skillLab&&!active()&&(!prep()||modal||Duet.active()))return
  view()
  const t=active()
  if(!t&&!open){
   restoreFocus=document.activeElement
   config={mode:'boss',layout:'split',drill:0,job,stance:TideRelay.kit().slot,off:false,basic:false,zone:9,...options}
  }
  if(t){t.pause=true;freeHand()}
  open=true;root.hidden=false
  board=null;stats=null
  document.body.classList.add('tideDialog')
  const draw=focus=>{
   root.replaceChildren()
   const card=node('div',root,null,'tideCard')
   card.setAttribute('role','dialog');card.ariaModal=true;card.ariaLabel='潮音試招'
   const top=node('header',card)
   const label=node('div',top)
   node('small',label,'FARBOUND   /   潮音燈港')
   node('h2',label,'潮音試招')
   command(top,t?'返回戰鬥':'返回',()=>t&&!t.result?resume():quit(),'tideClose')
   const modes=choose(card,[['boss','馱燈巨蟹'],['shoal','16 敵試招'],['route','燈港清圖']],config.mode,mode=>{
    config.mode=mode;config.drill=0;draw('mode')
   },'試招場地')
   modes.classList.add('tideMode')
   const roles=node('div',card,null,'tideJobs')
   const pick=k=>{
    config.job=k;config.stance=TideRelay.kits[k].slot;config.mod='';config.orbit=false
    draw('role')
   }
   for(const k of jobs){
    const b=command(roles,'',()=>pick(k))
    b.dataset.role=k;b.setAttribute('aria-pressed',k===config.job)
    b.style.setProperty('--role',guild[k].color)
    b.append(GuildHall.bust(k,58));node('b',b,guild[k].name)
   }
   const k=TideRelay.kits[config.job]
   const info=node('div',card,null,'tideKit')
   const img=node('div',info)
   icon(img,k.partner);icon(img,k.skill)
   const text=node('div',info)
   node('b',text,config.basic?'基礎旅裝':k.name+(config.off?'  ·  接力關閉':''))
   node('p',text,config.basic?'只用出發時的武器和技能，練習走位與破綻。':db[k.partner].name+' ＋ '+db[k.skill].name+'　'+k.tip)
   function line(title,values,selected,cb,key){
    const box=node('div',card,null,'tideRow')
    node('span',box,title)
    const list=choose(box,values,selected,v=>{cb(v);draw(key)},title)
    list.dataset.tide=key
   }
   if(config.mode==='boss')
    line('起點',[[0,'完整戰鬥'],[1,'腕扣'],[2,'背甲'],[3,'港鐘']],config.drill,v=>config.drill=v,'phase')
   else if(config.mode==='shoal')
    line('陣形',[['line','直列'],['split','雙群'],['bend','牆角']],config.layout,v=>config.layout=v,'phase')
   else line('區域',[[9,'引潮堤'],[10,'分流碼頭'],[11,'倒鐘灣']],config.zone,v=>config.zone=v,'phase')
   line('裝備',[[0,'五職接力'],[1,'關閉接力'],[2,'基礎旅裝']],config.basic?2:config.off?1:0,v=>{config.off=v===1;config.basic=v===2},'build')
   line('武器',guild[config.job].kit.map((s,i)=>[i,s.name]),config.stance,v=>config.stance=v,'arm')
   if(!config.basic){
    const extras=config.job==='mage'?[['orbit','環繞雷弧']]:[]
    line('配搭',[['',db[k.mod].name],[k.other,db[k.other].name],...extras],config.orbit?'orbit':config.mod||'',v=>{
     config.mod=v===k.other?v:''
     config.orbit=v==='orbit'
    },'style')
   }
   node('p',card,'WASD 移動　J 主攻　數字鍵施法　空白鍵翻滾　P 暫停','tideHelp')
   const foot=node('footer',card)
   command(foot,'觀看示範',()=>begin(true),'tideWatch')
   command(foot,'親自試招',()=>begin(false),'tideStart')
   node('small',card,'試招使用獨立的借裝，退出時還原旅程。','tideFine')
   if(focus){
    const q=focus==='role'?roles:focus==='mode'?modes:card.querySelector('[data-tide="'+focus+'"]')
    q?.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true})
   }
  }
  draw()
 }
 function begin(auto){
  if(window.skillLab)window.skillLab.sound()
  if(prefs.audio)initSound()
  config.auto=auto
  if(!TideRoom.launch({...config,ui:true}))return
  const t=active();t.ui=true
  if(window.skillLab){prefs.audio=window.skillLab.audio();mixSound()}
  last=performance.now()
  resume()
  frameStep=0;paintField()
 }
 function resume(){
  const t=active()
  if(!t||t.result)return
  t.pause=false;open=false
  root?.classList.remove('complete','still')
  view()
  document.body.classList.remove('tideDialog')
  document.body.classList.add('inTideTrial')
  root.hidden=false;root.replaceChildren();board=node('div',root,null,'tideBoard')
  const top=node('div',board,null,'tideTop')
  command(top,'選招',()=>menu())
  const swap=command(top,t.auto?'接手':'示範',()=>{
   freeHand();t.auto=!t.auto;config.auto=t.auto;resume()
  })
  swap.id='tideSwap'
  command(top,'暫停',pause).id='tidePause'
  command(top,'重試',()=>begin(t.auto))
  command(top,'退出',quit)
  stats=node('div',board,null,'tideTime')
  {
   const life=node('div',board,null,'tideLife')
   life.append(GuildHall.bust(job,48))
   const hp=node('progress',life)
   hp.max=hero.max;hp.value=hero.hp;hp.id='tideHP'
   hp.ariaLabel='生命'
  }
  fieldButtons=[]
  const actions=node('div',board,null,'tideActs')
  const aid=node('div',actions,null,'tideStatus')
  if(t.auto){
   node('span',aid,'示範中　按「接手」操作')
   command(aid,'慢放',()=>{t.slow=!t.slow;resume()}).textContent=t.slow?'正常速度':'慢放'
  }
  function trigger(code,label,key,id){
   const btn=command(actions,'',null,'tideSkill')
   if(id)icon(btn,id)
   const title=node('span',btn,label)
   node('kbd',btn,key)
   btn.ariaLabel=label
   function release(){
    if(typeof code==='string')delete keys[code]
    else delete keys['cast'+code]
   }
   const press=()=>{
    if(t.pause||t.result)return
    if(t.auto){t.auto=false;config.auto=false;resume()}
    if(typeof code==='string')keys[code]=true
    else keys['cast'+code]=true
    action(code,nearbyAim()||manualAim())
   }
   btn.onpointerdown=e=>{
    e.preventDefault();e.stopPropagation()
    btn.setPointerCapture(e.pointerId);press()
   }
   btn.onclick=e=>{if(!e.detail){press();release()}}
   btn.onlostpointercapture=btn.onpointerup=btn.onpointercancel=release
   fieldButtons.push({code,title,label,btn})
  }
  if(!t.auto){
   for(const [j,s]of skills.entries())trigger(j,db[s.i.id].name,j+1,s.i.id)
   trigger('KeyJ','主攻','J');trigger('Space','翻滾','空白');trigger('KeyR','奧義','R')
   const pad=node('div',board,null,'tidePad')
   const thumb=node('i',pad)
   let owner=null
   function dragPad(e){
    if(e.pointerId!==owner)return
    const r=pad.getBoundingClientRect()
    const x=(e.clientX-r.left-r.width*.5)/(.4*r.width),y=(e.clientY-r.top-r.height*.5)/(.4*r.height)
    const k=Math.max(1,Math.hypot(x,y))
    stick={x:x/k,y:y/k}
    thumb.style.transform='translate('+x/k*82+'%,'+y/k*82+'%)'
   }
   pad.onpointerdown=e=>{
    e.preventDefault();pad.setPointerCapture(e.pointerId);owner=e.pointerId;dragPad(e)
   }
   pad.onpointermove=dragPad
   pad.onlostpointercapture=()=>{owner=stick=null;thumb.style.transform=''}
  }
  command(board,'跳過登場',()=>TideCrab.skip(),'tideSkip').id='tideSkip'
  if(window.skillLab){
   command(top,prefs.audio?'有聲':'靜音',()=>{$('trySound').click();resume()})
  }
  if(t.drill||t.mode!=='boss')$('tideSkip').hidden=true
  sync(true)
 }
 function pause(){
  const t=active()
  if(!t||open||t.result)return
  t.pause=!t.pause;freeHand()
  $('tidePause').textContent=t.pause?'繼續':'暫停'
  root.classList.toggle('still',t.pause)
  const existing=$('tideNext')
  if(t.pause&&!existing)command($('tidePause').parentNode,'逐幀',frame).id='tideNext'
  else if(!t.pause&&existing)existing.remove()
 }
 function frame(){
  const t=active()
  if(!t||!t.pause||open||t.result)return
  t.pause=false;frameStep=1/60;update(frameStep);t.pause=true
  paintField();sync(true)
 }
 function result(){
  const t=active()
  if(!t||!t.ui||!t.result||open)return
  const r=TideRelay.state(),b=TideCrab.cur()
  root.replaceChildren()
  const report=node('div',root,null,'tideCard tideReport')
  node('small',report,guild[job].name+' · '+discipline().name+'   /   '+(t.basic?'基礎旅裝':t.off?'關閉接力':TideRelay.kit().name))
  node('h2',report,t.result.clear?b?'港鐘再次響起':'敵群已清除':'再接再厲')
  const row=node('div',report,null,'tideFigures')
  for(const [title,val]of [['戰鬥秒數',t.result.seconds.toFixed(1)],['接力次數',r.count],['最高連破',r.best],[b?'迎浪反擊':'擊倒數',b?b.returns:stageStats.kills]]){
   const a=node('div',row)
   node('b',a,val);node('span',a,title)
  }
  const next=node('footer',report)
  command(next,'退出',quit);command(next,'選招',()=>menu());command(next,'再試一次',()=>begin(t.auto),'tideStart')
  root.classList.add('complete');board=stats=null
 }
 function sync(force=false){
  const t=active()
  if(!t?.ui||open||!board)return
  if(t.result){result();return}
  if(!force&&performance.now()-last<60)return
  last=performance.now()
  if($('tideHP'))$('tideHP').value=hero.hp
  $('tideSkip').hidden=TideCrab.cur()?.state!=='rise'
  if(stats)stats.textContent=elapsedFight.toFixed(1)+' s'
  for(const {code,title,label,btn} of fieldButtons){
   const cd=typeof code==='number'?skills[code]?.cd:code==='Space'?hero.dash:0
   const charging=code==='KeyR'&&!(run.radiance>=maxEnergy)
   const str=charging?(run.radiance||0)+' / '+maxEnergy:cd>0?cd.toFixed(1):label
   if(title.textContent!==str)title.textContent=str
   btn.classList.toggle('waiting',!!charging||cd>0)
  }
 }
 function key(e){
  if(!showing()||e.ctrlKey||e.metaKey||e.altKey)return false
  const t=active(),code=e.code
  if((open||t?.result)&&code==='Tab'){
   const links=[...root.querySelectorAll('button:not([disabled])')].filter(b=>b.offsetWidth)
   const i=links.indexOf(document.activeElement)
   links[i<0?0:(i+(e.shiftKey?-1:1)+links.length)%links.length]?.focus()
   return true
  }
  if(e.target?.closest?.('#tideTrial')&&!e.repeat&&(code==='Enter'||code==='Space'&&(open||t?.result))){e.target.click();return true}
  if(e.repeat&&['Escape','KeyP','Period','KeyT'].includes(code))return true
  if(code==='Escape'){
   if(open&&t&&!t.result)resume()
   else if(open||t?.result)quit()
   else menu()
   return true
  }
  if(open||t?.result)return code!=='Tab'
  if(code==='KeyP'){pause();return true}
  if(code==='Period'){frame();return true}
  if(code==='KeyT'){menu();return true}
  if(t?.pause)return true
  if(t?.auto&&/^(Arrow|Key[ASDWJKLRQEF]|Space|Digit)/.test(code)){
   t.auto=false;config.auto=false;resume()
  }
  return false
 }
 return {menu,begin,resume,pause,quit,key,sync,showing,dialog:()=>open,clear}
})()
