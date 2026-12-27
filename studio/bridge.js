'use strict'
// Loaded by localhost Studio only. No listeners or reporting code in distribution files.
;(()=>{
 const tab=document.createElement('button')
 tab.type='button'
 tab.id='studio-capture'
 const sample=new URLSearchParams(location.search).has('sample')
 const label=sample?'試玩片段　·　F8 回報':'F8　回報'
 tab.textContent=label
 tab.title='記錄遊戲場景及位置，回到 Studio 填寫意見'
 tab.style.cssText='position:fixed;top:5px;left:50%;transform:translateX(-50%);z-index:2147483600;font:700 12px system-ui,sans-serif;padding:6px 13px;min-height:0;min-width:0;height:auto;width:auto;border:1px solid #ffffff80;border-radius:22px;background:#0d3a43cd;color:white;box-shadow:0 2px 8px #09312b25;cursor:pointer;line-height:1.4'
 document.body.append(tab)
 const studio=window.opener
 let busy=false,timer
 const round=n=>Math.round(n*100)/100
 async function capture(){
  if(busy)return
  if(!studio||studio.closed){
   tab.textContent='請從 Studio 的「試玩」開啟'
   return
  }
  busy=true;clearTimeout(timer);tab.textContent='記錄中…'
  try{
   const ready=typeof initialized!=='undefined'&&initialized&&hero&&journey
   const ctx={version:document.querySelector('meta[name=application-version]')?.content,
    build:location.pathname.split('/')[2],screen:innerWidth+' × '+innerHeight,device:navigator.maxTouchPoints?'觸控':'桌面'}
   if(sample)ctx.device+=' · 試玩片段'
   // Capture only the playing score and position, never the audio signal.
   const score=ready&&mixer,theme=score&&(score.accent||score.active),track=score&&score.clips[theme]
   const seconds=track?.started&&track.target&&!track.player.paused?track.player.currentTime:window.farbound?.musicTime
   if(Number.isFinite(seconds))Object.assign(ctx,{music:theme||'title',musicSecond:round(seconds)})
   let target='feature:intro',canvas
   if(ready){
    const home=atHome(),r=journey.route,q=home?Town.where:toMetres(hero),c=terrain.chapter,chapter=Atlas.chapters[c]
    Object.assign(ctx,{hero:guild[job]?.name,stance:guild[job]?.kit[run.stance]?.name,chapter:home?'風渡城':chapter.name,
     scene:modal||phase,seed:home?null:String(journey.seed),mode:home?'城鎮':Dungeons.modes[r.mode],route:home?null:r.variant+1,wave:home?null:wave,
     x:round(q.x),z:round(q.z),hp:round(hero.hp),lastSound:mixer?.lastCue?.id,coop:Duet.active(),items:inventory.map(i=>i.id).join(' ').slice(0,315)})
    target=home?'survey':chapter.id+'-'+r.mode+'-'+r.variant
    const school=Schools.info()
    if(school){
     const [name,,cut,support]=school
     ctx.school=name
     ctx.bond='resonance:'+job+':'+cut+':'+support
     ctx.combo=Resonance.current()[0]+(Resonance.ready()?' · 已啟動':' · 未啟動')
    }
    // Report the selected game object, never the JSON in a file picker,
    // private notes, room details or the data in an unseen pack.
    if(home&&modal==='outfit'){
     ctx.mechanic='feature:kit'
     const preview=document.querySelector('[data-peek].showing')
     if(preview)ctx.section='預覽配搭 '+(Number(preview.dataset.peek)+1)
     else if(document.querySelector('#kitRemember,.kitBack'))ctx.section='旅裝配搭'
     else ctx.piece=Outfit.item()?.id
    }else if(!home&&phase==='shop'&&!modal){
     ctx.mechanic=bought?'feature:bag':'feature:loot'
     ctx.piece=(storeItem||selected)?.id
    }
    const book=document.querySelector('dialog[open] #mailbook18[open]')
    if(home&&book){
     const title=book.querySelector('.postTabs [aria-pressed=true] span')?.textContent
     const c=Longway.names.indexOf(title)
     const i=Number(book.querySelector('section:not([hidden]) [aria-pressed=true][data-stop]')?.dataset.stop)
     if(book.querySelector('.lunchNote18[open]')){
      const island=Picnic.next()
      ctx.mechanic=island?'picnic:'+Atlas.chapters[island.pic].id:'feature:picnic'
      ctx.section='野餐邀請'
     }else if(Postroad.layouts[c]?.[i]){
      ctx.stop='post:'+Atlas.chapters[c].id+':'+i
      ctx.zone=Postroad.layouts[c][i][3]
      ctx.section='家書 · '+title
      if(book.querySelector('section:not([hidden]) .mailGift[open]'))ctx.piece='H0'+(c+1)
     }
    }
    if(home&&Homecoming.picnicTime>=0)ctx.mechanic='feature:picnic'
    if(!home&&phase==='fight'&&leg?.post18){
     const post=leg.post18,step=Postroad.chapterPost(post.c,r,wave)
     ctx.zone=post.name
     if(step>=0&&run.return18==null&&Postroad.layouts[post.c][step]?.[3]===post.name)
      ctx.stop='post:'+Atlas.chapters[post.c].id+':'+step
     if(post.kind!==5)ctx.task=Postroad.objects[post.kind]+(post.done?' · 已送達':' · 未送達')
     if(post.relay){
      ctx.mechanic='reply:'+Atlas.chapters[post.relay.kind].id
      ctx.reply=PostRelay.letter(post.relay.kind)[0]+(post.relay.sent==null?' · 未用':' · '+post.relay.by+'P')
     }else if(post.seal18){
      ctx.mechanic='feature:counter'
      ctx.reply=Postroad.present(post)?'等待回信':post.seal18.by?post.seal18.by+'P 回信':'已錯過'
     }else if(Postwhale.active())ctx.mechanic='boss:postwhale'
     else if(post.boat)ctx.mechanic='feature:escort'
    }
    if(!home&&Tide.enabled()&&wave>=9){
     ctx.zone=Tide.title()
     ctx.stop=wave===12?'boss:tide':'tide:port:'+wave
     ctx.mechanic=ctx.stop
     const act=Tide.arena()?.boss?.act
     if(act)ctx.task=TideCrab.acts[act]
    }
    if(modal==='guide'){
     const files=Settings.view==='files'
     ctx.mechanic=files?'feature:save':'feature:interface'
     ctx.section=files?(saveOK?'存檔與旅程':'存檔與旅程 · 無法自動儲存'):'設定'
    }
    if(!db[ctx.piece])delete ctx.piece
    // The game canvas layers only. No screen, microphone or save access.
    if(!window.TownGuide?.active)paintField()
    const base=document.getElementById('mountains')
    if(base?.width){
     canvas=document.createElement('canvas')
     canvas.width=Math.min(1600,base.width)
     canvas.height=Math.max(1,Math.round(base.height/base.width*canvas.width))
     const b=canvas.getContext('2d')
     for(const scene of [base,document.getElementById('field'),document.getElementById('meters')]){
      if(scene?.width&&getComputedStyle(scene).display!=='none')b.drawImage(scene,0,0,canvas.width,canvas.height)
     }
    }
   }
   const media=[]
   if(canvas)try{
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.91))
    if(blob){
     const response=await fetch('/api/media',{method:'POST',headers:{'X-Studio':'1'},body:blob})
     if(response.ok)media.push(await response.json())
    }
   }catch{}
   studio.postMessage({type:'farbound-report',target,ctx,media},location.origin)
   tab.textContent=media.length?'已擷取 · 返回 Studio':'已記錄 · 返回 Studio'
   studio.focus()
  }catch(e){tab.textContent='記錄未完成，重試';console.warn('Studio capture',e.message)}
  finally{busy=false;timer=setTimeout(()=>{tab.textContent=label},3200)}
 }
 tab.onclick=capture
 window.addEventListener('keydown',e=>{
  if(e.code==='F8'&&!e.repeat){e.preventDefault();e.stopImmediatePropagation();capture()}
 },true)
})()
